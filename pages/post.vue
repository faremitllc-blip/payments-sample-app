<template>
  <div class="pp">
    <div class="pp-card">
      <NuxtLink to="/" class="pp-brand">Mondo</NuxtLink>
      <p v-if="loading" role="status">Loading…</p>
      <template v-else-if="post">
        <div class="pp-who">
          <span class="pp-av" aria-hidden="true">{{ (post.name[0] || 'M').toUpperCase() }}</span>
          <div><b>{{ post.name }}</b><span>@{{ post.handle }} · {{ timeAgo(post.createdAt) }}</span></div>
        </div>
        <h1 v-if="post.headline">{{ post.headline }}</h1>
        <p v-if="post.body" class="pp-body">{{ post.body }}</p>
        <v-btn to="/signup" color="primary" variant="flat" size="large" class="mt-4">Join Mondo</v-btn>
      </template>
      <template v-else>
        <h1>This post is not available</h1>
        <p>It may have been deleted, or it is not public.</p>
        <v-btn to="/" variant="tonal" class="mt-2">Go to Mondo</v-btn>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { timeAgo } from '~/utils/socialText'

definePageMeta({ layout: 'app' })
useHead({ title: 'Mondo post', meta: [{ name: 'robots', content: 'noindex' }] })
const route = useRoute()
const loading = ref(true)
const post = ref<any>(null)

onMounted(async () => {
  try {
    post.value = await $fetch('/api/social/public', { query: { id: String(route.query.id || '') } })
  } catch {
    post.value = null
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.pp { display: grid; place-items: center; padding: 40px 16px; }
.pp-card { width: min(560px, 100%); padding: 32px; border-radius: 32px; background: #fff; color: #0c1445; box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.25), 0 30px 60px -30px rgba(40, 70, 160, 0.45); }
.pp-brand { font-family: Outfit, sans-serif; font-weight: 700; font-size: 1.4rem; color: #4a40e0; text-decoration: none; }
.pp-who { display: flex; align-items: center; gap: 12px; margin: 22px 0 12px; }
.pp-who b { display: block; font-family: Outfit, sans-serif; }
.pp-who span:not(.pp-av) { font-size: 0.88rem; opacity: 0.6; }
.pp-av { width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-weight: 700; font-family: Outfit, sans-serif; background: linear-gradient(135deg, #3b5cff, #6a3fe0 60%, #b04fd8); }
h1 { font-family: Outfit, sans-serif; font-size: 1.7rem; line-height: 1.2; margin: 14px 0 8px; }
.pp-body { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 1.05rem; }
</style>
