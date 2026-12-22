<template>
  <article class="pc">
    <span class="pc-av" aria-hidden="true">
      <img v-if="author?.avatar" :src="author.avatar" alt="" />
      <template v-else>{{ initial }}</template>
    </span>
    <div class="pc-main">
      <header>
        <b class="pc-name">{{ author?.name || 'A Mondo member' }}</b>
        <span v-if="post.handle && post.handle !== '_me'" class="pc-handle">@{{ post.handle }}</span>
        <span class="pc-time">{{ timeAgo(post.createdAt) }}</span>
        <span v-if="post.mine && post.audience" class="pc-aud">{{ AUDIENCE_LABEL[post.audience] }}</span>
      </header>
      <p v-if="post.headline" class="pc-head">{{ post.headline }}</p>
      <p v-if="post.body" class="pc-body">{{ post.body }}</p>
      <footer>
        <v-btn size="small" variant="text" :color="post.liked ? 'error' : undefined" :prepend-icon="post.liked ? 'mdi-heart' : 'mdi-heart-outline'" :aria-pressed="post.liked" @click="emit('like', post)">
          {{ post.likes || '' }}<span class="mo-sr"> likes</span>
        </v-btn>
        <v-btn size="small" variant="text" icon="mdi-image-outline" aria-label="Share as picture" @click="emit('picture', post)" />
        <template v-if="post.mine">
          <v-btn size="small" variant="text" icon="mdi-pencil-outline" aria-label="Edit post" @click="emit('edit', post)" />
          <v-btn v-if="!confirming" size="small" variant="text" icon="mdi-delete-outline" aria-label="Delete post" @click="confirming = true" />
          <v-btn v-else size="small" variant="flat" color="error" @click="emit('remove', post)">Delete</v-btn>
        </template>
        <v-btn v-else-if="!reported" size="small" variant="text" icon="mdi-flag-outline" aria-label="Report post" @click="report" />
        <span v-else class="pc-rep">Reported</span>
      </footer>
    </div>
  </article>
</template>

<script setup lang="ts">
import { AUDIENCE_LABEL, timeAgo } from '~/utils/socialText'

const props = defineProps<{ post: any; author?: { name: string; avatar: string | null } }>()
const emit = defineEmits<{
  (e: 'like', p: any): void
  (e: 'edit', p: any): void
  (e: 'remove', p: any): void
  (e: 'report', p: any): void
  (e: 'picture', p: any): void
}>()
const confirming = ref(false)
const reported = ref(false)
const initial = computed(() => (props.author?.name?.trim()[0] || 'M').toUpperCase())
function report() {
  reported.value = true
  emit('report', props.post)
}
</script>

<style scoped>
.pc { display: flex; gap: 14px; padding: 16px 0; }
.pc + .pc { border-top: 1px solid rgba(128, 140, 190, 0.18); }
.pc-av { flex: none; width: 46px; height: 46px; border-radius: 50%; overflow: hidden; display: grid; place-items: center; color: #fff; font-weight: 700; font-family: Outfit, sans-serif; background: linear-gradient(135deg, #3b5cff, #6a3fe0 60%, #b04fd8); }
.pc-av img { width: 100%; height: 100%; object-fit: cover; }
.pc-main { min-width: 0; flex: 1; }
header { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; }
.pc-name { font-family: Outfit, sans-serif; }
.pc-handle, .pc-time { font-size: 0.85rem; opacity: 0.6; }
.pc-aud { font-size: 0.72rem; padding: 2px 8px; border-radius: 999px; background: rgba(74, 64, 224, 0.1); color: var(--mo-accent-text, #4a40e0); margin-left: auto; }
.pc-head { margin: 6px 0 0; font-weight: 600; font-size: 1.04rem; }
.pc-body { margin: 6px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; opacity: 0.92; }
footer { display: flex; align-items: center; gap: 2px; margin: 6px 0 -6px -8px; }
.pc-rep { font-size: 0.82rem; opacity: 0.6; padding-left: 8px; }
</style>
