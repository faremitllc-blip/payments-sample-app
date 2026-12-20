<template>
  <v-dialog :model-value="modelValue" max-width="520" @update:model-value="emit('update:modelValue', $event)">
    <v-card class="sh-card mo-dlg" rounded="xl">
      <h2 class="sh-title">{{ kind === 'note' ? (editing ? 'Edit your post' : 'New post') : editing ? 'Edit your post' : 'Share this' }}</h2>
      <div class="sh-body mo-dlg-body">
        <div v-if="preview" class="sh-preview" aria-label="Preview">
          <span class="sh-av" aria-hidden="true">{{ (name[0] || 'M').toUpperCase() }}</span>
          <div>
            <b>{{ preview }}</b>
            <p v-if="note.trim()">{{ note.trim() }}</p>
          </div>
        </div>

        <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mb-3" role="alert">{{ error }}</v-alert>
        <v-alert v-if="done" type="success" variant="tonal" density="compact" class="mb-3" role="status">{{ done }}</v-alert>

        <label class="mo-field mb-3">
          <span>{{ kind === 'note' ? 'What do you want to say?' : 'Add a few words (optional)' }}</span>
          <textarea v-model="note" maxlength="280" rows="3"></textarea>
          <small>{{ note.length }}/280</small>
        </label>

        <p class="sh-label" id="sh-aud">Who can see it</p>
        <div class="sh-aud" role="radiogroup" aria-labelledby="sh-aud">
          <button
            v-for="a in audiences" :key="a.value" type="button" role="radio" :aria-checked="audience === a.value"
            :class="{ on: audience === a.value }" :disabled="a.value !== 'me' && !handle" @click="audience = a.value"
          >{{ a.label }}</button>
        </div>
        <p v-if="!handle" class="sh-hint">
          To post to the feed, first <a href="#" @click.prevent="emit('setup')">set up your profile</a>. You can still share a picture without it.
        </p>

        <label v-if="hasAmount" class="mo-toggle mt-2"><input v-model="showAmount" type="checkbox" role="switch" /><span class="mo-track"></span><span>Show the amount</span></label>
      </div>
      <div class="sh-actions mo-dlg-actions">
        <v-btn variant="text" @click="emit('update:modelValue', false)">Close</v-btn>
        <span class="mo-sp"></span>
        <v-btn variant="tonal" color="primary" prepend-icon="mdi-image-outline" :loading="imaging" @click="shareImage">Share as picture</v-btn>
        <v-btn color="primary" variant="flat" :loading="saving" :disabled="!handle || (kind === 'note' && !note.trim())" @click="post">
          {{ editing ? 'Save' : 'Post' }}
 </v-btn>
      </div>
      <div v-if="link" class="sh-link">
        <input :value="link" readonly aria-label="Link to your post" @focus="($event.target as HTMLInputElement).select()" />
        <v-btn size="small" variant="tonal" @click="copyLink">Copy link</v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { headlineFor, type Audience } from '~/utils/socialText'
import { renderShareCard, shareOrDownload } from '~/utils/shareCard'

const props = defineProps<{
  modelValue: boolean
  kind: string
  refId?: string
  meta?: Record<string, any>
  initial?: { body?: string; audience?: Audience; showAmount?: boolean }
}>()
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'posted'): void; (e: 'setup'): void }>()
const { api } = useAuth()

const audiences: Array<{ value: Audience; label: string }> = [
  { value: 'me', label: 'Only me' },
  { value: 'followers', label: 'Followers' },
  { value: 'public', label: 'Public' },
]

const name = ref('You')
const handle = ref<string | null>(null)
const note = ref('')
const audience = ref<Audience>('followers')
const showAmount = ref(false)
const error = ref('')
const done = ref('')
const link = ref('')
const saving = ref(false)
const imaging = ref(false)
const postedId = ref('')

const editing = computed(() => !!props.initial)
const hasAmount = computed(() => Number(props.meta?.amount) > 0)
const preview = computed(() => headlineFor(props.kind, name.value, props.meta || {}, showAmount.value))

async function open() {
  error.value = ''
  done.value = ''
  link.value = ''
  postedId.value = ''
  note.value = props.initial?.body || ''
  showAmount.value = props.initial?.showAmount ?? false
  try {
    const res = await api<any>('/api/social/settings')
    if (!res.setup) {
      const s = res.settings
      name.value = s.displayName || s.handle || 'You'
      handle.value = s.handle
      if (props.initial?.audience) audience.value = props.initial.audience
      else audience.value = s.onboarded && s.defaultAudience !== 'me' ? s.defaultAudience : 'followers'
      if (!props.initial) showAmount.value = !!s.showAmounts
    } else {
      error.value = 'The feed is not switched on yet. Run add-social.sql in Supabase.'
    }
  } catch (err: any) {
    error.value = errorText(err)
  }
  if (!handle.value) audience.value = 'me'
}

async function post() {
  saving.value = true
  error.value = ''
  done.value = ''
  try {
    const res = await api<{ id: string }>('/api/social/share', {
      method: 'POST',
      body: { kind: props.kind, ref: props.refId, note: note.value, audience: audience.value, showAmount: showAmount.value },
    })
    postedId.value = res.id
    done.value = audience.value === 'me' ? 'Saved. Only you can see it.' : 'Posted to your feed.'
    link.value = audience.value === 'public' ? `${location.origin}/post?id=${res.id}` : ''
    emit('posted')
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    saving.value = false
  }
}

async function shareImage() {
  imaging.value = true
  error.value = ''
  try {
    const blob = await renderShareCard({
      name: name.value,
      handle: handle.value,
      headline: preview.value,
      body: note.value.trim(),
      when: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    })
    const how = await shareOrDownload(blob, preview.value || note.value.trim() || 'Mondo')
    done.value = how === 'downloaded' ? 'Picture saved. Attach it to a post anywhere.' : 'Shared.'
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    imaging.value = false
  }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(link.value)
    done.value = 'Link copied.'
  } catch {
    error.value = 'Could not copy. Select the link and copy it by hand.'
  }
}

watch(() => props.modelValue, (v) => { if (v) open() }, { immediate: true })
</script>

<style scoped>
.sh-card { background: var(--fm-card, #fff); }
.sh-title { font-family: Outfit, sans-serif; font-weight: 700; font-size: 1.3rem; margin: 0; padding: 22px 24px 4px; }
.sh-body { padding: 8px 24px 4px; }
.sh-preview { display: flex; gap: 12px; padding: 14px; margin-bottom: 14px; border-radius: 18px; background: rgba(74, 64, 224, 0.07); }
.sh-preview b { font-family: Outfit, sans-serif; display: block; }
.sh-preview p { margin: 4px 0 0; white-space: pre-wrap; opacity: 0.85; }
.sh-av { flex: none; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-weight: 700; font-family: Outfit, sans-serif; background: linear-gradient(135deg, #3b5cff, #6a3fe0 60%, #b04fd8); }
.sh-label { font-weight: 600; margin: 0 0 8px; }
.sh-aud { display: flex; gap: 8px; flex-wrap: wrap; }
.sh-aud button { padding: 8px 16px; border-radius: 999px; border: 1.5px solid rgba(128, 140, 190, 0.4); background: transparent; color: inherit; cursor: pointer; font: inherit; }
.sh-aud button.on { border-color: #4a40e0; background: rgba(74, 64, 224, 0.1); font-weight: 600; }
.sh-aud button:disabled { opacity: 0.4; cursor: not-allowed; }
.sh-aud button:focus-visible { outline: 3px solid #4a40e0; outline-offset: 2px; }
.sh-hint { font-size: 0.85rem; opacity: 0.75; margin: 8px 0 0; }
.sh-actions { padding: 12px 24px 18px; flex-wrap: wrap; gap: 6px; }
.sh-link { display: flex; gap: 8px; padding: 0 24px 20px; }
.sh-link input { flex: 1; min-width: 0; padding: 8px 12px; border-radius: 12px; border: 1px solid rgba(128, 140, 190, 0.4); background: transparent; color: inherit; font: inherit; font-size: 0.85rem; }
</style>
