import { dbRequest } from './db'
import { headlineFor, type Audience } from '../../utils/socialText'

/**
 * The Mondo feed: settings, automatic posts, following, likes and reports.
 *
 * Privacy rules that hold everywhere in this file:
 *  - A post never carries a wallet address, a recipient name or a balance.
 *  - An amount is shown only when the post's own `show_amount` is true.
 *  - Until a person has finished the set-up and chosen an audience, every automatic post is "me" (private).
 *  - Posting is best effort: it can never make a payment fail.
 */

const q = encodeURIComponent

export interface SocialSettings {
  user_id: string
  handle: string | null
  display_name: string | null
  auto_post: boolean
  default_audience: Audience
  show_amounts: boolean
  muted_kinds: string[]
  onboarded: boolean
}

export interface PostRow {
  id: string
  user_id: string
  kind: string
  ref: string | null
  body: string | null
  meta: Record<string, any>
  audience: Audience
  show_amount: boolean
  auto: boolean
  created_at: string
}

function isMissing(err: any): boolean {
  return String(err?.data?.missingTable || '').startsWith('social_')
}

export function defaultSettings(userId: string): SocialSettings {
  return {
    user_id: userId,
    handle: null,
    display_name: null,
    auto_post: true,
    default_audience: 'me',
    show_amounts: false,
    muted_kinds: [],
    onboarded: false,
  }
}

/** `setup` is true while add-social.sql has not been run. */
export async function getSocialSettings(userId: string): Promise<{ row: SocialSettings | null; setup: boolean }> {
  try {
    const rows = await dbRequest<SocialSettings[]>(`social_settings?user_id=eq.${q(userId)}&select=*&limit=1`)
    return { row: rows[0] || null, setup: false }
  } catch (err: any) {
    if (isMissing(err)) return { row: null, setup: true }
    throw err
  }
}

export async function handleTaken(handle: string, exceptUserId: string): Promise<boolean> {
  const rows = await dbRequest<Array<{ user_id: string }>>(
    `social_settings?handle=eq.${q(handle)}&user_id=neq.${q(exceptUserId)}&select=user_id&limit=1`,
  )
  return rows.length > 0
}

export async function saveSocialSettings(userId: string, patch: Partial<SocialSettings>): Promise<SocialSettings> {
  const rows = await dbRequest<SocialSettings[]>('social_settings?on_conflict=user_id', {
    method: 'POST',
    body: { user_id: userId, ...patch, updated_at: new Date().toISOString() },
    prefer: 'resolution=merge-duplicates,return=representation',
  })
  return rows[0]
}

/**
 * Called after something happens in the app. Creates the post for it, if the person has not
 * turned posting off. Never throws, and never delays a payment for more than one quick query.
 */
export async function autoPost(
  userId: string,
  kind: 'send' | 'topup' | 'bridge' | 'pocket',
  data: { ref: string; amount?: number; from?: string; to?: string; currency?: string },
): Promise<void> {
  try {
    const { row, setup } = await getSocialSettings(userId)
    if (setup) return
    if (row && (row.auto_post === false || (row.muted_kinds || []).includes(kind))) return
    const chosen = !!row?.onboarded
    const meta: Record<string, unknown> = {}
    if (Number.isFinite(Number(data.amount))) meta.amount = Math.round(Number(data.amount) * 100) / 100
    if (data.from) meta.from = String(data.from).slice(0, 20)
    if (data.to) meta.to = String(data.to).slice(0, 20)
    if (data.currency) meta.currency = String(data.currency).slice(0, 8)
    await dbRequest('social_posts?on_conflict=user_id,kind,ref', {
      method: 'POST',
      body: {
        user_id: userId,
        kind,
        ref: String(data.ref).slice(0, 80),
        meta,
        audience: chosen ? row!.default_audience : 'me',
        show_amount: chosen && !!row!.show_amounts,
        auto: true,
      },
      prefer: 'resolution=ignore-duplicates,return=minimal',
    })
  } catch (err: any) {
    console.error('Auto-post failed', kind, err?.statusMessage || err?.message)
  }
}

/** Checks that an activity really happened for this person, so nobody can post one that did not. */
export async function verifyActivity(
  userId: string,
  kind: string,
  ref: string,
): Promise<Record<string, any> | null> {
  const u = q(userId)
  const r = q(ref)
  if (kind === 'send') {
    const rows = await dbRequest<any[]>(
      `audit_log?user_id=eq.${u}&action=eq.transfer.sent&detail->>requestId=eq.${r}&select=amount,detail&limit=1`,
    )
    return rows[0] ? { amount: Number(rows[0].amount) || 0, network: rows[0].detail?.network } : null
  }
  if (kind === 'topup') {
    const rows = await dbRequest<any[]>(
      `topups?id=eq.${r}&user_id=eq.${u}&status=eq.credited&select=usdc_amount&limit=1`,
    )
    return rows[0] ? { amount: Number(rows[0].usdc_amount) || 0 } : null
  }
  if (kind === 'bridge') {
    const rows = await dbRequest<any[]>(
      `bridge_transfers?id=eq.${r}&user_id=eq.${u}&status=eq.completed&select=from_chain,to_chain,amount&limit=1`,
    )
    return rows[0] ? { amount: Number(rows[0].amount) || 0, from: rows[0].from_chain, to: rows[0].to_chain } : null
  }
  return null
}

export async function findPost(userId: string, kind: string, ref: string): Promise<PostRow | null> {
  const rows = await dbRequest<PostRow[]>(
    `social_posts?user_id=eq.${q(userId)}&kind=eq.${q(kind)}&ref=eq.${q(ref)}&select=*&limit=1`,
  )
  return rows[0] || null
}

export async function savePost(
  userId: string,
  kind: string,
  ref: string,
  fields: { body: string | null; audience: Audience; show_amount: boolean; meta?: Record<string, any> },
): Promise<string> {
  const existing = await findPost(userId, kind, ref)
  if (existing) {
    await dbRequest(`social_posts?id=eq.${q(existing.id)}&user_id=eq.${q(userId)}`, {
      method: 'PATCH',
      body: { body: fields.body, audience: fields.audience, show_amount: fields.show_amount },
      prefer: 'return=minimal',
    })
    return existing.id
  }
  const rows = await dbRequest<PostRow[]>('social_posts', {
    method: 'POST',
    body: {
      user_id: userId,
      kind,
      ref,
      body: fields.body,
      meta: fields.meta || {},
      audience: fields.audience,
      show_amount: fields.show_amount,
      auto: false,
    },
    prefer: 'return=representation',
  })
  return rows[0].id
}

export async function getPost(id: string): Promise<PostRow | null> {
  const rows = await dbRequest<PostRow[]>(`social_posts?id=eq.${q(id)}&select=*&limit=1`)
  return rows[0] || null
}

async function acceptedFollowIds(userId: string): Promise<string[]> {
  const rows = await dbRequest<Array<{ followee_id: string }>>(
    `social_follows?follower_id=eq.${q(userId)}&status=eq.accepted&select=followee_id&limit=1000`,
  )
  return rows.map((r) => r.followee_id)
}

async function followStatus(followerId: string, followeeId: string): Promise<'accepted' | 'pending' | null> {
  const rows = await dbRequest<Array<{ status: 'accepted' | 'pending' }>>(
    `social_follows?follower_id=eq.${q(followerId)}&followee_id=eq.${q(followeeId)}&select=status&limit=1`,
  )
  return rows[0]?.status || null
}

/** Who may see a post: the owner always; anyone for public; accepted followers for followers. */
export async function canSee(viewerId: string, post: PostRow): Promise<boolean> {
  if (post.user_id === viewerId) return true
  if (post.audience === 'public') return true
  if (post.audience === 'followers') return (await followStatus(viewerId, post.user_id)) === 'accepted'
  return false
}

export interface FeedPost {
  id: string
  mine: boolean
  kind: string
  handle: string | null
  headline: string
  body: string
  amount: number | null
  audience?: Audience
  /** Only the owner gets these, so a post can be edited. */
  ref?: string | null
  meta?: Record<string, any>
  auto: boolean
  createdAt: string
  likes: number
  liked: boolean
}

export interface Author {
  name: string
  avatar: string | null
}

async function authorsFor(userIds: string[]): Promise<Map<string, { handle: string | null; name: string; avatar: string | null }>> {
  const out = new Map<string, { handle: string | null; name: string; avatar: string | null }>()
  if (userIds.length === 0) return out
  const list = `(${userIds.map(q).join(',')})`
  const settings = await dbRequest<Array<{ user_id: string; handle: string | null; display_name: string | null }>>(
    `social_settings?user_id=in.${list}&select=user_id,handle,display_name&limit=200`,
  )
  let profiles: Array<{ user_id: string; display_name: string | null; avatar: string | null }> = []
  try {
    profiles = await dbRequest(`profiles?user_id=in.${list}&select=user_id,display_name,avatar&limit=200`)
  } catch {
    profiles = []
  }
  for (const id of userIds) {
    const s = settings.find((x) => x.user_id === id)
    const p = profiles.find((x) => x.user_id === id)
    const name = (s?.display_name || p?.display_name || s?.handle || 'A Mondo member').trim()
    out.set(id, { handle: s?.handle || null, name, avatar: p?.avatar || null })
  }
  return out
}

export async function feedFor(
  viewerId: string,
  scope: 'following' | 'discover' | 'mine',
  before: string | null,
): Promise<{ posts: FeedPost[]; authors: Record<string, Author>; next: string | null }> {
  const limit = 20
  const time = before ? `&created_at=lt.${q(before)}` : ''
  let filter: string
  if (scope === 'mine') {
    filter = `user_id=eq.${q(viewerId)}`
  } else if (scope === 'discover') {
    filter = `audience=eq.public&user_id=neq.${q(viewerId)}`
  } else {
    const ids = await acceptedFollowIds(viewerId)
    filter =
      ids.length === 0
        ? `user_id=eq.${q(viewerId)}`
        : `or=${q(`(user_id.eq.${viewerId},and(user_id.in.(${ids.join(',')}),audience.in.(public,followers)))`)}`
  }
  const rows = await dbRequest<PostRow[]>(
    `social_posts?${filter}${time}&select=*&order=created_at.desc&limit=${limit + 1}`,
  )
  const page = rows.slice(0, limit)
  const authors = await authorsFor([...new Set(page.map((p) => p.user_id))])

  let likes: Array<{ post_id: string; user_id: string }> = []
  if (page.length > 0) {
    likes = await dbRequest(
      `social_likes?post_id=in.(${page.map((p) => q(p.id)).join(',')})&select=post_id,user_id&limit=5000`,
    )
  }

  const byHandle: Record<string, Author> = {}
  const posts: FeedPost[] = page.map((p) => {
    const a = authors.get(p.user_id)!
    if (a.handle) byHandle[a.handle] = { name: a.name, avatar: a.avatar }
    const mine = p.user_id === viewerId
    const mineLike = likes.some((l) => l.post_id === p.id && l.user_id === viewerId)
    return {
      id: p.id,
      mine,
      kind: p.kind,
      handle: a.handle,
      headline: headlineFor(p.kind, a.name, p.meta || {}, p.show_amount),
      body: p.body || '',
      amount: p.show_amount && Number(p.meta?.amount) > 0 ? Number(p.meta.amount) : null,
      ...(mine ? { audience: p.audience, ref: p.ref, meta: p.meta || {} } : {}),
      auto: p.auto,
      createdAt: p.created_at,
      likes: likes.filter((l) => l.post_id === p.id).length,
      liked: mineLike,
    }
  })
  if (scope === 'mine') {
    // The owner's own posts may have no handle yet; give them a stable key.
    const me = authors.get(viewerId)
    if (me) byHandle[me.handle || '_me'] = { name: me.name, avatar: me.avatar }
    for (const p of posts) if (!p.handle) p.handle = '_me'
  }
  return { posts, authors: byHandle, next: rows.length > limit ? page[page.length - 1].created_at : null }
}

export async function setLike(userId: string, postId: string, on: boolean): Promise<void> {
  if (on) {
    await dbRequest('social_likes?on_conflict=post_id,user_id', {
      method: 'POST',
      body: { post_id: postId, user_id: userId },
      prefer: 'resolution=ignore-duplicates,return=minimal',
    })
  } else {
    await dbRequest(`social_likes?post_id=eq.${q(postId)}&user_id=eq.${q(userId)}`, { method: 'DELETE' })
  }
}

export async function deletePost(userId: string, id: string): Promise<void> {
  await dbRequest(`social_posts?id=eq.${q(id)}&user_id=eq.${q(userId)}`, { method: 'DELETE' })
}

export async function reportPost(userId: string, postId: string, reason: string): Promise<void> {
  await dbRequest('social_reports?on_conflict=post_id,reporter_id', {
    method: 'POST',
    body: { post_id: postId, reporter_id: userId, reason },
    prefer: 'resolution=ignore-duplicates,return=minimal',
  })
}

export async function settingsByHandle(handle: string): Promise<SocialSettings | null> {
  const rows = await dbRequest<SocialSettings[]>(`social_settings?handle=eq.${q(handle)}&select=*&limit=1`)
  return rows[0] || null
}

/** Follows someone. Open accounts accept at once; others wait for approval. Returns the new state. */
export async function follow(userId: string, target: SocialSettings): Promise<'accepted' | 'pending'> {
  const status = target.default_audience === 'public' ? 'accepted' : 'pending'
  await dbRequest('social_follows?on_conflict=follower_id,followee_id', {
    method: 'POST',
    body: { follower_id: userId, followee_id: target.user_id, status },
    prefer: 'resolution=ignore-duplicates,return=minimal',
  })
  return (await followStatus(userId, target.user_id)) || status
}

export async function unfollow(userId: string, targetId: string): Promise<void> {
  await dbRequest(`social_follows?follower_id=eq.${q(userId)}&followee_id=eq.${q(targetId)}`, { method: 'DELETE' })
}

export async function pendingRequests(userId: string): Promise<Array<{ handle: string; name: string; avatar: string | null }>> {
  const rows = await dbRequest<Array<{ follower_id: string }>>(
    `social_follows?followee_id=eq.${q(userId)}&status=eq.pending&select=follower_id&order=created_at.desc&limit=50`,
  )
  const authors = await authorsFor(rows.map((r) => r.follower_id))
  return rows
    .map((r) => authors.get(r.follower_id)!)
    .filter((a) => a && a.handle)
    .map((a) => ({ handle: a.handle as string, name: a.name, avatar: a.avatar }))
}

export async function respondRequest(userId: string, followerId: string, accept: boolean): Promise<void> {
  const path = `social_follows?follower_id=eq.${q(followerId)}&followee_id=eq.${q(userId)}&status=eq.pending`
  if (accept) {
    await dbRequest(path, { method: 'PATCH', body: { status: 'accepted' }, prefer: 'return=minimal' })
  } else {
    await dbRequest(path, { method: 'DELETE' })
  }
}

export async function searchPeople(
  userId: string,
  term: string,
): Promise<Array<{ handle: string; name: string; avatar: string | null; state: 'accepted' | 'pending' | null }>> {
  let rows: SocialSettings[]
  if (term) {
    rows = await dbRequest<SocialSettings[]>(
      `social_settings?handle=like.${q(term + '*')}&onboarded=eq.true&default_audience=neq.me&user_id=neq.${q(userId)}` +
        `&select=*&order=handle.asc&limit=10`,
    )
  } else {
    const ids = await acceptedFollowIds(userId)
    rows = ids.length
      ? await dbRequest<SocialSettings[]>(`social_settings?user_id=in.(${ids.map(q).join(',')})&select=*&limit=50`)
      : []
  }
  const authors = await authorsFor(rows.map((r) => r.user_id))
  const out = []
  for (const r of rows) {
    const a = authors.get(r.user_id)!
    out.push({
      handle: r.handle as string,
      name: a.name,
      avatar: a.avatar,
      state: await followStatus(userId, r.user_id),
    })
  }
  return out
}

export async function counts(userId: string): Promise<{ followers: number; following: number; requests: number }> {
  const n = async (path: string) => {
    const rows = await dbRequest<Array<Record<string, string>>>(path)
    return rows.length
  }
  const [followers, following, requests] = await Promise.all([
    n(`social_follows?followee_id=eq.${q(userId)}&status=eq.accepted&select=follower_id&limit=1000`),
    n(`social_follows?follower_id=eq.${q(userId)}&status=eq.accepted&select=followee_id&limit=1000`),
    n(`social_follows?followee_id=eq.${q(userId)}&status=eq.pending&select=follower_id&limit=1000`),
  ])
  return { followers, following, requests }
}

/** What a stranger may see of a public post: name, handle, words and date. No avatar, no ids. */
export async function publicPost(id: string) {
  const post = await getPost(id)
  if (!post || post.audience !== 'public') return null
  const a = (await authorsFor([post.user_id])).get(post.user_id)
  if (!a || !a.handle) return null
  return {
    handle: a.handle,
    name: a.name,
    headline: headlineFor(post.kind, a.name, post.meta || {}, post.show_amount),
    body: post.body || '',
    createdAt: post.created_at,
  }
}
