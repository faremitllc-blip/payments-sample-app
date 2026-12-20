import { rateLimit, requireUser } from '../../utils/auth'
import { getSocialSettings, handleTaken, saveSocialSettings, type SocialSettings } from '../../utils/social'

const RESERVED = ['mondo', 'admin', 'support', 'official', 'help', 'staff', 'team', 'security', 'compliance', 'getmondo']
const KINDS = ['send', 'topup', 'bridge', 'pocket']

// Saves feed settings. Only the fields sent are changed.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  rateLimit(user.id, 'social-settings', 20, 60_000)
  const b = (await readBody<Record<string, unknown>>(event)) || {}
  const { row, setup } = await getSocialSettings(user.id)
  if (setup) {
    throw createError({ statusCode: 503, statusMessage: 'The feed is not switched on yet. Run add-social.sql in Supabase' })
  }

  const patch: Partial<SocialSettings> = {}
  if ('handle' in b) {
    const h = String(b.handle || '').trim().toLowerCase().replace(/^@/, '')
    if (!/^[a-z0-9_]{3,20}$/.test(h)) {
      throw createError({ statusCode: 400, statusMessage: 'Use 3 to 20 letters, numbers or underscores for your handle' })
    }
    if (RESERVED.includes(h) || (await handleTaken(h, user.id))) {
      throw createError({ statusCode: 409, statusMessage: 'That handle is taken. Try another' })
    }
    patch.handle = h
  }
  if ('displayName' in b) {
    // eslint-disable-next-line no-control-regex
    const n = String(b.displayName || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 40)
    patch.display_name = n || null
  }
  if (typeof b.autoPost === 'boolean') patch.auto_post = b.autoPost
  if (typeof b.showAmounts === 'boolean') patch.show_amounts = b.showAmounts
  if (b.defaultAudience === 'public' || b.defaultAudience === 'followers' || b.defaultAudience === 'me') {
    patch.default_audience = b.defaultAudience
  }
  if (Array.isArray(b.mutedKinds)) {
    patch.muted_kinds = [...new Set(b.mutedKinds.map(String).filter((k) => KINDS.includes(k)))]
  }

  const handle = patch.handle ?? row?.handle ?? null
  const audience = patch.default_audience ?? row?.default_audience ?? 'me'
  if ((b.onboarded === true || audience !== 'me') && !handle) {
    throw createError({ statusCode: 400, statusMessage: 'Choose a handle first, so people know who is posting' })
  }
  if (b.onboarded === true) patch.onboarded = true

  const s = await saveSocialSettings(user.id, patch)
  return {
    settings: {
      handle: s.handle,
      displayName: s.display_name,
      autoPost: s.auto_post,
      defaultAudience: s.default_audience,
      showAmounts: s.show_amounts,
      mutedKinds: s.muted_kinds || [],
      onboarded: s.onboarded,
    },
  }
})
