<template>
  <div class="fm-wrap fm-app-main">
    <div class="fd-head">
      <h1 class="fm-page-title">Feed</h1>
      <v-btn variant="tonal" prepend-icon="mdi-cog-outline" @click="settingsOpen = true">Feed settings</v-btn>
    </div>

    <v-alert v-if="setup" type="info" variant="tonal" class="my-4">
      The feed is not switched on yet. Run <b>add-social.sql</b> in Supabase, then reload this page.
    </v-alert>
    <v-alert v-if="error" type="error" variant="tonal" class="my-4" role="alert">{{ error }}</v-alert>

    <section v-if="settings && !settings.onboarded && !setup" class="fd-card fd-setup">
      <div>
        <b>Set up your profile</b>
        <p>Choose a handle and who can see your posts. Until then, everything you post stays private.</p>
      </div>
      <v-btn color="primary" variant="flat" @click="settingsOpen = true">Set up</v-btn>
    </section>

    <section class="fd-card fd-compose">
      <button type="button" class="fd-fake" @click="openNote()">What do you want to share?</button>
      <v-btn color="primary" variant="flat" @click="openNote()">Post</v-btn>
    </section>

    <section v-if="requests.length" class="fd-card" aria-label="Follow requests">
      <h2>Follow requests</h2>
      <ul class="fd-people">
        <li v-for="r in requests" :key="r.handle">
          <span class="fd-av" aria-hidden="true">{{ (r.name[0] || 'M').toUpperCase() }}</span>
          <div class="fd-who"><b>{{ r.name }}</b><span>@{{ r.handle }}</span></div>
          <v-btn size="small" color="primary" variant="flat" @click="respond(r.handle, true)">Accept</v-btn>
          <v-btn size="small" variant="text" @click="respond(r.handle, false)">Decline</v-btn>
        </li>
      </ul>
    </section>

    <section class="fd-card" aria-label="Find people">
      <label class="fd-search">
        <v-icon size="20">mdi-magnify</v-icon>
        <input v-model="term" type="search" placeholder="Find people by handle" aria-label="Find people by handle" spellcheck="false" autocapitalize="off" @input="searchSoon" />
      </label>
      <ul v-if="term.length >= 2" class="fd-people">
        <li v-for="p in people" :key="p.handle">
          <span class="fd-av" aria-hidden="true">{{ (p.name[0] || 'M').toUpperCase() }}</span>
          <div class="fd-who"><b>{{ p.name }}</b><span>@{{ p.handle }}</span></div>
          <v-btn size="small" :variant="p.state ? 'tonal' : 'flat'" color="primary" @click="toggleFollow(p)">
            {{ p.state === 'accepted' ? 'Following' : p.state === 'pending' ? 'Requested' : 'Follow' }}
          </v-btn>
        </li>
        <li v-if="searched && !people.length" class="fd-none">No one found. They may have a private profile.</li>
      </ul>
    </section>

    <div class="fd-tabs" role="tablist" aria-label="Feed">
      <button v-for="t in tabs" :key="t.id" type="button" role="tab" :aria-selected="scope === t.id" :class="{ on: scope === t.id }" @click="setScope(t.id)">{{ t.label }}</button>
    </div>

    <p v-if="loading" role="status" class="fm-balance-label">Loading…</p>
    <section v-else class="fd-card fd-list">
      <PostCard
        v-for="p in posts" :key="p.id" :post="p" :author="authors[p.handle || '']"
        @like="like" @edit="openEdit" @remove="remove" @report="report" @picture="picture"
      />
      <div v-if="!posts.length" class="fd-empty">
        <h3>{{ emptyTitle }}</h3>
        <p>{{ emptyText }}</p>
      </div>
      <div v-if="next" class="fd-more"><v-btn variant="tonal" :loading="more" @click="loadMore">Show more</v-btn></div>
    </section>

    <SocialSetup v-model="settingsOpen" :mode="settings && settings.onboarded ? 'edit' : 'setup'" @saved="afterSettings" />
    <ShareSheet v-model="shareOpen" :kind="share.kind" :ref-id="share.ref" :meta="share.meta" :initial="share.initial" @posted="reload" @setup="shareOpen = false; settingsOpen = true" />
    <p v-if="toast" class="fd-toast" role="status">{{ toast }}</p>
  </div>
</template>

<script setup lang="ts">
import { headlineFor } from '~/utils/socialText'
import { renderShareCard, shareOrDownload } from '~/utils/shareCard'

definePageMeta({ layout: 'dash', middleware: 'auth' })
useHead({ title: 'Feed - Mondo' })
const { api } = useAuth()
const route = useRoute()

type Scope = 'following' | 'discover' | 'mine'
const tabs: Array<{ id: Scope; label: string }> = [
  { id: 'following', label: 'Following' },
  { id: 'discover', label: 'Discover' },
  { id: 'mine', label: 'My posts' },
]
const scope = ref<Scope>('following')
const posts = ref<any[]>([])
const authors = ref<Record<string, { name: string; avatar: string | null }>>({})
const next = ref<string | null>(null)
const loading = ref(true)
const more = ref(false)
const setup = ref(false)
const error = ref('')
const settings = ref<any>(null)
const requests = ref<Array<{ handle: string; name: string }>>([])
const settingsOpen = ref(false)
const shareOpen = ref(false)
const share = reactive<{ kind: string; ref?: string; meta?: Record<string, any>; initial?: any }>({ kind: 'note' })
const term = ref('')
const people = ref<any[]>([])
const searched = ref(false)
const toast = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

const emptyTitle = computed(() => (scope.value === 'mine' ? 'Nothing posted yet' : scope.value === 'discover' ? 'Nothing public yet' : 'Your feed is quiet'))
const emptyText = computed(() =>
  scope.value === 'mine'
    ? 'Activity you do in Mondo appears here, privately, until you choose to share it.'
    : scope.value === 'discover'
      ? 'When people post publicly, you will see it here.'
      : 'Follow people to see their posts. Find them with the search above.',
)

function say(text: string) {
  toast.value = text
  setTimeout(() => (toast.value = ''), 2600)
}

async function loadSettings() {
  try {
    const res = await api<any>('/api/social/settings')
    if (res.setup) { setup.value = true; return }
    settings.value = res.settings
    if (res.counts?.requests) {
      requests.value = (await api<any>('/api/social/requests')).requests
    } else {
      requests.value = []
    }
  } catch (err: any) {
    error.value = errorText(err)
  }
}

async function loadPosts(reset: boolean) {
  try {
    const res = await api<any>('/api/social/feed', { query: { scope: scope.value, ...(reset || !next.value ? {} : { before: next.value }) } })
    if (res.setup) setup.value = true
    posts.value = reset ? res.posts : [...posts.value, ...res.posts]
    authors.value = { ...authors.value, ...res.authors }
    next.value = res.next
  } catch (err: any) {
    error.value = errorText(err)
  }
}

async function reload() {
  loading.value = true
  await Promise.all([loadSettings(), loadPosts(true)])
  loading.value = false
}
async function setScope(s: Scope) {
  scope.value = s
  loading.value = true
  await loadPosts(true)
  loading.value = false
}
async function loadMore() {
  more.value = true
  await loadPosts(false)
  more.value = false
}

function openNote() {
  Object.assign(share, { kind: 'note', ref: undefined, meta: undefined, initial: undefined })
  shareOpen.value = true
}
function openEdit(p: any) {
  Object.assign(share, {
    kind: p.kind,
    ref: p.ref || undefined,
    meta: p.meta || {},
    initial: { body: p.body, audience: p.audience, showAmount: p.amount != null },
  })
  shareOpen.value = true
}

async function like(p: any) {
  const on = !p.liked
  p.liked = on
  p.likes += on ? 1 : -1
  try {
    await api('/api/social/like', { method: 'POST', body: { id: p.id, on } })
  } catch (err: any) {
    p.liked = !on
    p.likes += on ? -1 : 1
    error.value = errorText(err)
  }
}
async function remove(p: any) {
  try {
    await api('/api/social/remove', { method: 'POST', body: { id: p.id } })
    posts.value = posts.value.filter((x) => x.id !== p.id)
    say('Post deleted')
  } catch (err: any) {
    error.value = errorText(err)
  }
}
async function report(p: any) {
  try {
    await api('/api/social/report', { method: 'POST', body: { id: p.id } })
    say('Thanks. We will take a look.')
  } catch (err: any) {
    error.value = errorText(err)
  }
}
async function picture(p: any) {
  try {
    const a = authors.value[p.handle || '']
    const blob = await renderShareCard({
      name: a?.name || 'Mondo',
      handle: p.handle && p.handle !== '_me' ? p.handle : null,
      headline: p.headline || headlineFor(p.kind, a?.name || 'Mondo'),
      body: p.body,
    })
    const how = await shareOrDownload(blob, p.headline || p.body || 'Mondo')
    say(how === 'downloaded' ? 'Picture saved' : 'Shared')
  } catch (err: any) {
    error.value = errorText(err)
  }
}

function searchSoon() {
  clearTimeout(timer)
  searched.value = false
  if (term.value.replace(/^@/, '').length < 2) { people.value = []; return }
  timer = setTimeout(async () => {
    try {
      people.value = (await api<any>('/api/social/people', { query: { q: term.value } })).people
    } catch (err: any) {
      error.value = errorText(err)
    } finally {
      searched.value = true
    }
  }, 300)
}
async function toggleFollow(p: any) {
  try {
    const res = await api<any>('/api/social/follow', { method: 'POST', body: { handle: p.handle, on: !p.state } })
    p.state = res.state
    if (scope.value === 'following') await loadPosts(true)
  } catch (err: any) {
    error.value = errorText(err)
  }
}
async function respond(handle: string, accept: boolean) {
  try {
    await api('/api/social/respond', { method: 'POST', body: { handle, accept } })
    requests.value = requests.value.filter((r) => r.handle !== handle)
  } catch (err: any) {
    error.value = errorText(err)
  }
}
async function afterSettings() {
  say('Saved')
  await reload()
}

onMounted(async () => {
  await reload()
  if (route.query.setup && settings.value && !settings.value.onboarded) settingsOpen.value = true
})
</script>

<style scoped>
.fd-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.fd-card { margin-top: 16px; padding: 18px 20px; border-radius: 28px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); }
.fd-card h2 { font-family: Outfit, sans-serif; font-size: 1.05rem; margin: 0 0 8px; }
.fd-setup { display: flex; align-items: center; justify-content: space-between; gap: 16px; background: linear-gradient(135deg, rgba(59, 92, 255, 0.1), rgba(176, 79, 216, 0.12)); }
.fd-setup p { margin: 2px 0 0; opacity: 0.75; }
.fd-compose { display: flex; align-items: center; gap: 12px; }
.fd-fake { flex: 1; text-align: left; padding: 12px 16px; border-radius: 999px; border: 1px solid rgba(128, 140, 190, 0.35); background: transparent; color: inherit; opacity: 0.7; font: inherit; cursor: text; }
.fd-fake:focus-visible { outline: 3px solid var(--mo-accent-text, #4a40e0); outline-offset: 2px; }
.fd-search { display: flex; align-items: center; gap: 10px; padding: 0 14px; border-radius: 999px; border: 1px solid rgba(128, 140, 190, 0.35); }
.fd-search input { flex: 1; min-width: 0; min-height: 44px; border: 0; outline: 0; background: none; color: inherit; font: inherit; }
.fd-search:focus-within { box-shadow: 0 0 0 4px rgba(123, 109, 240, 0.22); }
.fd-people { list-style: none; margin: 10px 0 0; padding: 0; }
.fd-people li { display: flex; align-items: center; gap: 12px; padding: 8px 0; }
.fd-av { flex: none; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-weight: 700; font-family: Outfit, sans-serif; background: linear-gradient(135deg, #3b5cff, #6a3fe0 60%, #b04fd8); }
.fd-who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.fd-who b { font-family: Outfit, sans-serif; }
.fd-who span { font-size: 0.85rem; opacity: 0.6; }
.fd-none { opacity: 0.65; font-size: 0.9rem; }
.fd-tabs { display: flex; gap: 6px; margin-top: 22px; padding: 4px; width: fit-content; max-width: 100%; border-radius: 999px; background: rgba(128, 140, 190, 0.14); overflow-x: auto; }
.fd-tabs button { padding: 8px 18px; border-radius: 999px; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; white-space: nowrap; }
.fd-tabs button.on { background: var(--fm-card, #fff); font-weight: 700; box-shadow: 0 4px 14px -6px rgba(40, 70, 160, 0.45); }
.fd-tabs button:focus-visible { outline: 3px solid var(--mo-accent-text, #4a40e0); outline-offset: 2px; }
.fd-list { padding-top: 6px; padding-bottom: 12px; }
.fd-empty { text-align: center; padding: 30px 10px; }
.fd-empty h3 { font-family: Outfit, sans-serif; }
.fd-empty p { opacity: 0.7; margin: 4px 0 0; }
.fd-more { text-align: center; padding-top: 8px; }
.fd-toast { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); padding: 10px 18px; border-radius: 999px; background: #0c1445; color: #fff; font-weight: 600; z-index: 3000; }
</style>
