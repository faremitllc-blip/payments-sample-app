<template>
  <v-dialog :model-value="modelValue" max-width="520" @update:model-value="close">
    <v-card class="ss-card mo-dlg" rounded="xl">
      <h2 class="ss-title">{{ mode === 'setup' ? 'Set up your Mondo feed' : 'Feed settings' }}</h2>
      <div class="ss-body mo-dlg-body">
        <p class="ss-lead">
          Share what you do with Mondo, only if you want to. Posts never show your wallet address,
          who you paid, or your balance.
        </p>

        <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mb-3" role="alert">{{ error }}</v-alert>
        <p v-if="loading" role="status">Loading…</p>

        <template v-else>
          <v-text-field v-model="displayName" label="Name shown on posts" maxlength="40" variant="outlined" density="comfortable" hide-details="auto" class="mb-3" />
          <v-text-field v-model="handle" label="Handle" prefix="@" maxlength="20" variant="outlined" density="comfortable" hint="3 to 20 letters, numbers or _" persistent-hint spellcheck="false" autocapitalize="off" class="mb-4" />

          <p class="ss-label" id="ss-aud">Who can see your posts</p>
          <div class="ss-aud" role="radiogroup" aria-labelledby="ss-aud">
            <button
              v-for="a in audiences" :key="a.value" type="button" role="radio"
              :aria-checked="audience === a.value" :class="{ on: audience === a.value }" @click="audience = a.value"
            >
              <b>{{ a.label }}</b><span>{{ a.hint }}</span>
            </button>
          </div>

          <label class="mo-toggle mt-3"><input v-model="autoPost" type="checkbox" role="switch" /><span class="mo-track"></span><span>Post my Mondo activity automatically</span></label>
          <div v-if="autoPost" class="ss-kinds">
            <p>What to post</p>
            <label v-for="k in kinds" :key="k.kind" class="mo-check"><input v-model="allowed" type="checkbox" :value="k.kind" /><span>{{ k.label }}</span></label>
          </div>
          <label class="mo-toggle"><input v-model="showAmounts" type="checkbox" role="switch" /><span class="mo-track"></span><span>Show amounts in my posts</span></label>
          <p class="ss-note">Off by default. You can change any single post before or after it goes out.</p>
        </template>
      </div>
      <div class="ss-actions mo-dlg-actions">
        <v-btn variant="text" @click="later">{{ mode === 'setup' ? 'Not now' : 'Cancel' }}</v-btn>
        <span class="mo-sp"></span>
        <v-btn color="primary" variant="flat" size="large" :loading="saving" :disabled="loading" @click="save">
          {{ mode === 'setup' ? 'Save and turn on' : 'Save' }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { AUTO_KINDS, suggestHandle, type Audience } from '~/utils/socialText'

const props = defineProps<{ modelValue: boolean; mode: 'setup' | 'edit' }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'saved'): void; (e: 'later'): void }>()
const { api } = useAuth()

const kinds = AUTO_KINDS
const audiences: Array<{ value: Audience; label: string; hint: string }> = [
  { value: 'me', label: 'Only me', hint: 'Nothing is shared. Posts stay private.' },
  { value: 'followers', label: 'Followers', hint: 'People you approve' },
  { value: 'public', label: 'Public', hint: 'Anyone on Mondo' },
]

const loading = ref(true)
const saving = ref(false)
const error = ref('')
const displayName = ref('')
const handle = ref('')
const audience = ref<Audience>('followers')
const autoPost = ref(true)
const showAmounts = ref(false)
const allowed = ref<string[]>(AUTO_KINDS.map((k) => k.kind))

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await api<any>('/api/social/settings')
    if (res.setup) {
      error.value = 'The feed is not switched on yet. Run add-social.sql in Supabase, then reload.'
      return
    }
    const s = res.settings
    let profileName = ''
    let email = ''
    try {
      const p = await api<any>('/api/profile')
      profileName = p.profile?.displayName || ''
      email = p.profile?.email || ''
    } catch { /* optional */ }
    displayName.value = s.displayName || profileName || ''
    handle.value = s.handle || suggestHandle(displayName.value, email)
    // A new person starts on the safest audience that still lets them be found: they pick.
    audience.value = s.onboarded ? s.defaultAudience : 'followers'
    autoPost.value = s.autoPost
    showAmounts.value = s.showAmounts
    allowed.value = AUTO_KINDS.map((k) => k.kind).filter((k) => !(s.mutedKinds || []).includes(k))
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  error.value = ''
  try {
    await api('/api/social/settings', {
      method: 'POST',
      body: {
        displayName: displayName.value,
        handle: handle.value,
        defaultAudience: audience.value,
        autoPost: autoPost.value,
        showAmounts: showAmounts.value,
        mutedKinds: AUTO_KINDS.map((k) => k.kind).filter((k) => !allowed.value.includes(k)),
        onboarded: true,
      },
    })
    emit('saved')
    emit('update:modelValue', false)
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    saving.value = false
  }
}

function later() {
  emit('later')
  emit('update:modelValue', false)
}
function close(v: boolean) {
  if (!v) emit('later')
  emit('update:modelValue', v)
}

watch(() => props.modelValue, (open) => { if (open) load() }, { immediate: true })
</script>

<style scoped>
.ss-card { background: var(--fm-card, #fff); }
.ss-title { font-family: Outfit, sans-serif; font-weight: 700; font-size: 1.3rem; margin: 0; padding: 22px 24px 4px; }
.ss-body { padding: 8px 24px 4px; }
.ss-lead { opacity: 0.75; margin: 0 0 16px; }
.ss-label { font-weight: 600; margin: 0 0 8px; }
.ss-aud { display: grid; gap: 8px; }
.ss-aud button { text-align: left; padding: 12px 14px; border-radius: 16px; border: 1.5px solid rgba(128, 140, 190, 0.35); background: transparent; color: inherit; cursor: pointer; display: grid; gap: 2px; }
.ss-aud button b { font-family: Outfit, sans-serif; }
.ss-aud button span { font-size: 0.85rem; opacity: 0.7; }
.ss-aud button.on { border-color: var(--mo-accent-text, #4a40e0); background: rgba(74, 64, 224, 0.09); box-shadow: 0 0 0 3px rgba(74, 64, 224, 0.15); }
.ss-aud button:focus-visible { outline: 3px solid var(--mo-accent-text, #4a40e0); outline-offset: 2px; }
.ss-kinds { margin: 0 0 4px 12px; }
.ss-kinds p { margin: 4px 0; font-size: 0.85rem; opacity: 0.7; }
.ss-note { margin: 0 0 8px 52px; font-size: 0.82rem; opacity: 0.65; }
.ss-actions { padding: 8px 24px 20px; }
</style>
