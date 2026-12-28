<template>
  <div class="fm-wrap fm-app-main">
    <h1 class="fm-page-title">Request money</h1>
    <p class="rq-intro">Make a link and a QR code that ask for USDC. Anyone can open it, and Mondo users can pay in two taps.</p>

    <v-alert v-if="error" type="error" variant="tonal" class="my-4" role="alert">{{ error }}</v-alert>
    <v-alert v-if="setup" type="info" variant="tonal" class="my-4">
      Payment requests are not switched on yet. Run <b>add-v159.sql</b> in Supabase, then reload this page.
    </v-alert>

    <section class="rq-card" aria-label="New request">
      <div class="rq-amt">
        <label class="mo-field">
          <span>Amount (leave empty to let the payer choose)</span>
          <input v-model="amount" inputmode="decimal" placeholder="e.g. 25" autocomplete="off" />
        </label>
        <label class="mo-field rq-cur">
          <span>Currency</span>
          <select v-model="currency" aria-label="Currency of the amount">
            <option value="USDC">USDC (digital dollars)</option>
            <option value="USD">USD (US dollars)</option>
            <option value="EUR">EUR (euros)</option>
            <option v-for="c in otherOptions" :key="c.code" :value="c.code">{{ c.code }}</option>
          </select>
        </label>
      </div>
      <p v-if="preview" class="rq-preview" aria-live="polite">{{ preview }}</p>
      <label v-if="bankChoice" class="rq-check">
        <input v-model="bankTransfer" type="checkbox" />
        <span>Also let them pay by bank transfer in {{ currency }}. Your {{ currency }} bank details go on the link, and you confirm when the money arrives.</span>
      </label>
      <p v-else-if="currency === 'USD' || currency === 'EUR'" class="rq-preview">To also accept a bank transfer in {{ currency }}, <NuxtLink to="/bank">open a {{ currency }} bank account</NuxtLink> first.</p>
      <label class="mo-field">
        <span>What is it for? (optional)</span>
        <input v-model="note" maxlength="140" placeholder="e.g. Rent share for December" />
      </label>
      <v-btn color="primary" variant="flat" size="large" :loading="creating" @click="create">Create request</v-btn>
      <p v-if="formError" class="rq-err" role="alert">{{ formError }}</p>
    </section>

    <section v-if="fresh" class="rq-card rq-fresh" aria-label="Your new request">
      <img v-if="qr[fresh.code]" :src="qr[fresh.code]" alt="QR code for this payment request" class="rq-qr" width="200" height="200" />
      <div class="rq-fresh-body">
        <h2>{{ fresh.amount ? `${fresh.amount} USDC` : 'Any amount' }}</h2>
        <p v-if="fresh.bankCurrency" class="rq-note">They can also pay by {{ fresh.bankCurrency }} bank transfer. Confirm it from the list below when the money arrives.</p>
        <p v-if="fresh.fiatCurrency" class="rq-note">= {{ fresh.fiatAmount }} {{ fresh.fiatCurrency }} at today’s rate</p>
        <p v-if="fresh.note" class="rq-note">{{ fresh.note }}</p>
        <code class="rq-link">{{ linkFor(fresh.code) }}</code>
        <div class="rq-actions">
          <v-btn size="small" variant="tonal" :prepend-icon="copied ? 'mdi-check' : 'mdi-content-copy'" @click="copy(linkFor(fresh.code))">{{ copied ? 'Copied' : 'Copy link' }}</v-btn>
          <v-btn v-if="canShare" size="small" variant="tonal" prepend-icon="mdi-share-variant-outline" @click="share(fresh)">Share</v-btn>
          <v-btn v-if="nfcWrite" size="small" variant="tonal" prepend-icon="mdi-nfc-tap" :loading="writing" @click="writeTag(fresh)">Write to NFC tag</v-btn>
        </div>
        <p v-if="nfcMsg" class="rq-nfc" role="status">{{ nfcMsg }}</p>
      </div>
    </section>

    <h2 class="rq-h">Your requests</h2>
    <p v-if="loading" role="status" class="fm-balance-label">Loading…</p>
    <div v-else-if="!items.length" class="fm-empty"><h3>No requests yet</h3><p>Create one above and it will show here.</p></div>
    <ul v-else class="rq-list">
      <li v-for="r in items" :key="r.id" class="rq-row">
        <div class="rq-who">
          <b>{{ r.amount ? `${r.amount} USDC` : 'Any amount' }}<template v-if="r.fiatCurrency"> · {{ r.fiatAmount }} {{ r.fiatCurrency }}</template><template v-if="r.bankCurrency"> · bank {{ r.bankCurrency }}</template></b>
          <span>{{ r.note || 'No note' }}</span>
        </div>
        <span class="rq-pill" :class="r.status">{{ statusLabel[r.status] }}</span>
        <div class="rq-act">
          <v-btn v-if="r.status === 'open' && r.bankCurrency" size="small" variant="tonal" @click="markPaid(r)">Mark paid</v-btn>
          <v-btn v-if="r.status === 'open'" size="small" variant="text" icon="mdi-content-copy" :aria-label="`Copy link for request ${r.code}`" @click="copy(linkFor(r.code))" />
          <v-btn v-if="r.status === 'open'" size="small" variant="text" icon="mdi-qrcode" :aria-label="`Show QR for request ${r.code}`" @click="show(r)" />
          <v-btn v-if="r.status === 'open'" size="small" variant="text" icon="mdi-close" :aria-label="`Cancel request ${r.code}`" @click="cancel(r)" />
        </div>
      </li>
    </ul>

    <section v-if="nfcRead" class="rq-card rq-tag" aria-label="Pay by NFC tag">
      <div><h2>Pay a request by tapping</h2><p>Hold your phone to an NFC tag that holds a Mondo request.</p></div>
      <v-btn variant="tonal" color="primary" prepend-icon="mdi-nfc-tap" @click="readTag">Tap to pay</v-btn>
    </section>
    <p v-if="readMsg" class="rq-nfc" role="status">{{ readMsg }}</p>
  </div>
</template>

<script setup lang="ts">
import QRCode from 'qrcode'
import { CURRENCIES } from '~/utils/currencies'
import { depositRows } from '~/utils/bank'

definePageMeta({ layout: 'dash', middleware: 'auth' })
useHead({ title: 'Request money - Mondo' })

const { api } = useAuth()
const { copied, copy } = useCopy()

interface Req { id: string; code: string; amount: number | null; note: string | null; status: 'open' | 'paid' | 'cancelled'; fiatCurrency?: string | null; fiatAmount?: number | null; bankCurrency?: string | null }
const items = ref<Req[]>([])
const fresh = ref<Req | null>(null)
const qr = reactive<Record<string, string>>({})
const loading = ref(true)
const setup = ref(false)
const error = ref('')
const formError = ref('')
const amount = ref('')
const currency = ref('USDC')
const rates = ref<Record<string, number>>({})
const otherOptions = computed(() => CURRENCIES.filter((c) => c.code !== 'USD' && c.code !== 'EUR' && rates.value[c.code]))
const { accounts: bankAccounts, restore: restoreBank, load: loadBank } = useBank()
restoreBank()
const bankTransfer = ref(false)
const bankChoice = computed(
  () =>
    (currency.value === 'USD' || currency.value === 'EUR') &&
    bankAccounts.value.some((a: any) => String(a.currency).toUpperCase() === currency.value && depositRows(a.instructions).length > 0),
)
watch(currency, () => (bankTransfer.value = false))
const preview = computed(() => {
  const n = Number(amount.value.replace(/,/g, ''))
  if (currency.value === 'USDC' || !(n > 0)) return ''
  const r = currency.value === 'USD' ? 1 : rates.value[currency.value]
  if (!r) return ''
  return `You will ask for about ${(Math.round((n / r) * 100) / 100).toFixed(2)} USDC. The rate is fixed when you create the link.`
})
const note = ref('')
const creating = ref(false)
const writing = ref(false)
const nfcMsg = ref('')
const readMsg = ref('')
const statusLabel: Record<string, string> = { open: 'Open', paid: 'Paid', cancelled: 'Cancelled' }

const canShare = computed(() => import.meta.client && typeof navigator !== 'undefined' && !!(navigator as any).share)
// Web NFC works in Chrome on Android. It reads and writes tags; it cannot send to another phone.
const nfcWrite = computed(() => import.meta.client && 'NDEFReader' in window)
const nfcRead = nfcWrite

function linkFor(code: string) {
  return `${location.origin}/r?code=${code}`
}

async function makeQr(code: string) {
  qr[code] = await QRCode.toDataURL(linkFor(code), { margin: 1, width: 400, color: { dark: '#0c1445', light: '#ffffff' } })
}

async function load() {
  try {
    const res = await api<{ setup: boolean; requests: Req[] }>('/api/requests/mine')
    items.value = res.requests
    setup.value = res.setup
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

async function markPaid(r: Req) {
  try {
    await api('/api/requests/markpaid', { method: 'POST', body: { id: r.id } })
    await load()
  } catch (err: any) {
    error.value = errorText(err)
  }
}

async function create() {
  formError.value = ''
  creating.value = true
  try {
    const res = await api<{ request: Req }>('/api/requests/create', { method: 'POST', body: { amount: amount.value.trim(), currency: currency.value, bankTransfer: bankChoice.value && bankTransfer.value, note: note.value.trim() } })
    fresh.value = res.request
    await makeQr(res.request.code)
    amount.value = ''
    currency.value = 'USDC'
    bankTransfer.value = false
    note.value = ''
    nfcMsg.value = ''
    await load()
  } catch (err: any) {
    formError.value = errorText(err)
  } finally {
    creating.value = false
  }
}

async function show(r: Req) {
  await makeQr(r.code)
  fresh.value = r
  nfcMsg.value = ''
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function cancel(r: Req) {
  try {
    await api('/api/requests/cancel', { method: 'POST', body: { id: r.id } })
    if (fresh.value?.id === r.id) fresh.value = null
    await load()
  } catch (err: any) {
    error.value = errorText(err)
  }
}

async function share(r: Req) {
  try {
    await (navigator as any).share({ title: 'Mondo payment request', text: r.note || 'Please pay me with Mondo', url: linkFor(r.code) })
  } catch { /* the person closed the share sheet */ }
}

async function writeTag(r: Req) {
  nfcMsg.value = ''
  writing.value = true
  try {
    const NDEF = (window as any).NDEFReader
    await new NDEF().write({ records: [{ recordType: 'url', data: linkFor(r.code) }] })
    nfcMsg.value = 'Done. Anyone who taps this tag opens your request.'
  } catch {
    nfcMsg.value = 'Could not write to the tag. Hold your phone against a blank NFC tag and try again.'
  } finally {
    writing.value = false
  }
}

async function readTag() {
  readMsg.value = 'Hold your phone against the tag…'
  try {
    const NDEF = (window as any).NDEFReader
    const reader = new NDEF()
    await reader.scan()
    reader.onreading = (e: any) => {
      for (const rec of e.message.records) {
        if (rec.recordType === 'url') {
          const url = new TextDecoder().decode(rec.data)
          // Only follow links that open one of our own request pages.
          if (url.startsWith(`${location.origin}/r?code=`)) {
            navigateTo(url.slice(location.origin.length), { external: false })
            return
          }
        }
      }
      readMsg.value = 'That tag does not hold a Mondo request.'
    }
  } catch {
    readMsg.value = 'Could not read the tag. Check that NFC is on and try again.'
  }
}

onMounted(async () => {
  loadBank().catch(() => undefined)
  try {
    rates.value = (await api<{ rates: Record<string, number> }>('/api/rates')).rates
  } catch {
    rates.value = {}
  }
})
onMounted(load)
</script>

<style scoped>
.rq-intro { margin: 6px 0 18px; max-width: 60ch; opacity: 0.75; }
.rq-card { display: grid; gap: 14px; padding: 20px; margin-top: 16px; border-radius: 24px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); max-width: 640px; }
.rq-card .mo-field input { width: 100%; height: 48px; padding: 0 14px; border-radius: 14px; border: 1px solid rgba(128, 140, 190, 0.45); background: transparent; color: inherit; font: inherit; }
.rq-card .mo-field input:focus-visible { outline: 3px solid var(--mo-accent-text, #4a40e0); outline-offset: 2px; }
.rq-err { color: rgb(var(--v-theme-error)); margin: 0; }
.rq-fresh { grid-template-columns: auto 1fr; align-items: center; gap: 20px; }
.rq-qr { border-radius: 16px; background: #fff; padding: 8px; box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.3); }
.rq-fresh-body h2 { font-family: Outfit, sans-serif; font-size: 1.6rem; margin: 0; }
.rq-note { margin: 4px 0 8px; opacity: 0.8; }
.rq-link { display: block; word-break: break-all; font-size: 0.85rem; opacity: 0.75; margin: 6px 0 12px; }
.rq-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.rq-nfc { margin: 10px 4px 0; font-weight: 600; color: var(--mo-good, #0a7d4f); }
.rq-h { font-family: Outfit, sans-serif; font-size: 1.2rem; margin: 28px 0 10px; }
.rq-list { list-style: none; margin: 0; padding: 6px 18px; border-radius: 28px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); max-width: 760px; }
.rq-row { display: flex; align-items: center; gap: 14px; padding: 14px 0; }
.rq-row + .rq-row { border-top: 1px solid rgba(128, 140, 190, 0.18); }
.rq-who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.rq-who b { font-family: Outfit, sans-serif; }
.rq-who span { font-size: 0.86rem; opacity: 0.65; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rq-pill { flex: none; padding: 4px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 600; background: rgba(74, 64, 224, 0.12); color: var(--mo-accent-text, #4a40e0); }
.rq-pill.paid { background: rgba(10, 125, 79, 0.14); color: var(--mo-good, #0a7d4f); }
.rq-pill.cancelled { background: rgba(128, 140, 190, 0.2); color: inherit; opacity: 0.7; }
.rq-act { display: flex; flex: none; }
.rq-tag { grid-template-columns: 1fr auto; align-items: center; margin-top: 24px; }
.rq-tag h2 { font-family: Outfit, sans-serif; font-size: 1.1rem; margin: 0; }
.rq-tag p { margin: 2px 0 0; opacity: 0.7; font-size: 0.9rem; }
@media (max-width: 640px) { .rq-fresh { grid-template-columns: 1fr; justify-items: start; } .rq-tag { grid-template-columns: 1fr; } }
.rq-amt { display: grid; grid-template-columns: 1fr 130px; gap: 12px; }
.rq-cur select { width: 100%; height: 48px; padding: 0 12px; border-radius: 14px; border: 1px solid rgba(128, 140, 190, 0.45); background: transparent; color: inherit; font: inherit; }
.rq-cur select option { color: #0c1445; }
.rq-preview { margin: -4px 0 0; font-size: 0.9rem; opacity: 0.8; }
.rq-check { display: flex; gap: 10px; align-items: flex-start; font-size: 0.92rem; line-height: 1.4; }
.rq-check input { margin-top: 3px; width: 18px; height: 18px; accent-color: #4a40e0; }
</style>
