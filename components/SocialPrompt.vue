<template>
  <SocialSetup v-model="open" mode="setup" @later="later" />
</template>

<script setup lang="ts">
// Asked once, on the first visit to the home screen after signing in: set up the feed or not now.
// "Not now" keeps every post private, and asks again after a week.
const { api } = useAuth()
const route = useRoute()
const open = ref(false)
const KEY = 'mo.social.later'

function later() {
  try { localStorage.setItem(KEY, String(Date.now())) } catch { /* private mode */ }
}

onMounted(async () => {
  if (route.path.replace(/\/$/, '') !== '/wallet') return
  try {
    const t = Number(localStorage.getItem(KEY) || 0)
    if (t && Date.now() - t < 7 * 86400_000) return
    const res = await api<any>('/api/social/settings')
    if (!res.setup && !res.settings.onboarded) open.value = true
  } catch { /* the prompt is optional */ }
})
</script>
