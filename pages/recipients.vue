<template>
  <div class="fm-wrap fm-app-main">
    <h1 class="fm-page-title">Address book</h1>
    <p class="ab-intro">Save wallet addresses under a name, then send to them in one tap. Every transfer is still checked before it goes out.</p>

    <v-alert v-if="error" type="error" variant="tonal" class="my-4" role="alert">{{ error }}</v-alert>
    <v-alert v-if="setup" type="info" variant="tonal" class="my-4">
      The address book is coming soon. Please check back shortly.
    </v-alert>

    <section class="ab-add" aria-label="Add a recipient">
      <v-text-field v-model="label" label="Name" maxlength="40" variant="outlined" density="comfortable" hide-details="auto" placeholder="e.g. My Binance wallet" />
      <v-text-field v-model="address" label="Wallet address" variant="outlined" density="comfortable" hide-details="auto" placeholder="0x…" spellcheck="false" autocapitalize="off" />
      <v-btn color="primary" variant="flat" size="large" :loading="saving" :disabled="!canSave" @click="add">Save recipient</v-btn>
    </section>
    <p v-if="formError" class="ab-err" role="alert">{{ formError }}</p>

    <p v-if="loading" role="status" class="fm-balance-label mt-6">Loading…</p>
    <div v-else-if="!items.length" class="fm-empty mt-6">
      <h3>No saved recipients yet</h3>
      <p>Add one above, or tick “Save this recipient” the next time you send.</p>
    </div>

    <label v-else-if="items.length > 5" class="ab-search">
      <v-icon size="20" aria-hidden="true">mdi-magnify</v-icon>
      <input v-model="q" type="search" placeholder="Search by name or address" aria-label="Search saved recipients" />
    </label>

    <p v-if="!loading && items.length && !shown.length" class="ab-none">No saved recipient matches “{{ q }}”.</p>
    <ul v-if="!loading && shown.length" class="ab-list">
      <li v-for="r in shown" :key="r.id" class="ab-row">
        <span class="ab-av" aria-hidden="true">{{ initial(r.label) }}</span>
        <div class="ab-who">
          <b>{{ r.label }}</b>
          <span :title="r.address">{{ shortAddress(r.address) }}</span>
        </div>
        <div class="ab-act">
          <v-btn size="small" variant="text" icon="mdi-content-copy" :aria-label="`Copy ${r.label} address`" @click="copy(r)" />
          <v-btn size="small" variant="tonal" color="primary" :to="`/send?to=${r.address}`">Send</v-btn>
          <v-btn
            v-if="confirmId !== r.id"
            size="small" variant="text" icon="mdi-delete-outline" :aria-label="`Remove ${r.label}`" @click="confirmId = r.id"
          />
          <v-btn v-else size="small" variant="flat" color="error" :loading="removing === r.id" @click="remove(r)">Remove</v-btn>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
const { api } = useAuth()
interface Recipient { id: string; label: string; address: string }

const items = ref<Recipient[]>([])
const loading = ref(true)
const setup = ref(false)
const error = ref('')
const formError = ref('')
const label = ref('')
const address = ref('')
const saving = ref(false)
const removing = ref('')
const confirmId = ref('')
const copied = ref(false)
const q = ref('')
const { say } = useToast()
const shown = computed(() => {
  const t = q.value.trim().toLowerCase()
  return t ? items.value.filter((r) => r.label.toLowerCase().includes(t) || r.address.toLowerCase().includes(t)) : items.value
})

const canSave = computed(() => label.value.trim().length > 0 && /^0x[a-fA-F0-9]{40}$/.test(address.value.trim()))
const initial = (s: string) => (s.trim()[0] || '?').toUpperCase()

async function load() {
  try {
    const res = await api<{ recipients: Recipient[]; setup?: boolean }>('/api/recipients')
    items.value = res.recipients
    setup.value = !!res.setup
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

async function add() {
  formError.value = ''
  saving.value = true
  try {
    await api('/api/recipients', { method: 'POST', body: { label: label.value.trim(), address: address.value.trim() } })
    label.value = ''
    address.value = ''
    say('Recipient saved')
    await load()
  } catch (err: any) {
    formError.value = errorText(err)
  } finally {
    saving.value = false
  }
}

async function remove(r: Recipient) {
  removing.value = r.id
  try {
    await api('/api/recipients/remove', { method: 'POST', body: { id: r.id } })
    confirmId.value = ''
    say('Recipient removed')
    await load()
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    removing.value = ''
  }
}

async function copy(r: Recipient) {
  try {
    await navigator.clipboard.writeText(r.address)
    copied.value = true
    say('Address copied')
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    error.value = 'Could not copy. Select the address and copy it by hand.'
  }
}

onMounted(load)
definePageMeta({ layout: 'dash', middleware: 'auth' })
useHead({ title: 'Address book - Mondo' })
</script>

<style scoped>
.ab-intro { margin: 6px 0 18px; max-width: 60ch; opacity: 0.75; }
.ab-add { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) auto; gap: 12px; align-items: start; padding: 18px; border-radius: 24px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); }
.ab-add .v-btn { height: 48px; }
.ab-err { color: rgb(var(--v-theme-error)); margin: 10px 4px 0; }
.ab-ok { margin: 12px 4px 0; color: var(--mo-good, #0a7d4f); font-weight: 600; }
.ab-list { list-style: none; margin: 22px 0 0; padding: 6px 18px; border-radius: 28px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); }
.ab-row { display: flex; align-items: center; gap: 14px; padding: 14px 0; }
.ab-row + .ab-row { border-top: 1px solid rgba(128, 140, 190, 0.18); }
.ab-av { flex: none; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-weight: 700; font-family: Outfit, sans-serif; background: linear-gradient(135deg, #3b5cff, #6a3fe0 60%, #b04fd8); }
.ab-who { min-width: 0; flex: 1; display: flex; flex-direction: column; }
.ab-who b { font-family: Outfit, sans-serif; font-size: 1.02rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ab-who span { font-size: 0.86rem; opacity: 0.65; font-variant-numeric: tabular-nums; }
.ab-act { display: flex; align-items: center; gap: 4px; flex: none; }
@media (max-width: 720px) {
  .ab-add { grid-template-columns: 1fr; }
  .ab-add .v-btn { width: 100%; }
  .ab-row { flex-wrap: wrap; }
  .ab-act { width: 100%; justify-content: flex-end; }
}
.ab-search { display: flex; align-items: center; gap: 10px; margin: 20px 0 0; padding: 0 16px; min-height: 48px; border-radius: 999px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.25); }
.ab-search input { flex: 1; min-height: 46px; border: 0; background: none; color: inherit; font: inherit; outline: 0; }
.ab-none { margin: 16px 4px; opacity: 0.7; }
</style>
