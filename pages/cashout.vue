<template>
  <div class="fm-wrap fm-app-main">
    <h1 class="fm-page-title">Cash pickup</h1>
    <p class="co-intro">Turn USDC into cash at any Dahabshiil Money Transfer, Dahabshiil Bank International or East Africa Bank location, for yourself or for anyone you choose. They do not need an app or an account: send them the link by SMS or WhatsApp, and they show the code with their ID.</p>

    <v-alert v-if="error" type="error" variant="tonal" class="my-4" role="alert">{{ error }}</v-alert>
    <v-alert v-if="setup" type="info" variant="tonal" class="my-4">
      Cash-out is not switched on yet. Run <b>add-v159.sql</b> in Supabase, then reload this page.
    </v-alert>
    <v-alert v-else-if="opt && !opt.enabled" type="info" variant="tonal" class="my-4">Cash-out is not open yet. Please check back soon.</v-alert>
    <v-alert v-else-if="opt && !opt.verified" type="warning" variant="tonal" class="my-4">
      Cash-out is for verified accounts. <NuxtLink to="/verify">Verify your identity</NuxtLink> first.
    </v-alert>

    <!-- Result -->
    <section v-if="done" class="co-card co-done" aria-live="polite">
      <p class="co-k">Your cash-out code</p>
      <p class="co-code">{{ showCode(done.code) }}</p>
      <p>{{ usd(done.payoutUsd) }} <template v-if="done.currency !== 'USD'">in {{ done.currency }} at the counter’s rate</template> is ready for <b>{{ done.payeeName }}</b> at any {{ partnerName(done.partner) }} location.</p>
      <ol class="co-steps">
        <li>Go to a {{ partnerName(done.partner) }} location{{ done.city ? ` in ${done.city}` : '' }}.</li>
        <li>Show this code and an ID with the name <b>{{ done.payeeName }}</b>.</li>
        <li>Collect your cash. The code works once.</li>
      </ol>
      <div class="co-actions">
        <v-btn color="primary" variant="flat" :prepend-icon="copied ? 'mdi-check' : 'mdi-content-copy'" @click="copy(showCode(done.code))">{{ copied ? 'Copied' : 'Copy code' }}</v-btn>
        <v-btn variant="tonal" prepend-icon="mdi-message-text-outline" @click="sms(done)">Send by SMS</v-btn>
        <v-btn variant="tonal" prepend-icon="mdi-whatsapp" @click="whatsapp(done)">WhatsApp</v-btn>
        <v-btn v-if="canShare" variant="tonal" prepend-icon="mdi-share-variant-outline" @click="share(done)">Share</v-btn>
        <v-btn variant="tonal" @click="done = null">Cash out again</v-btn>
      </div>
    </section>

    <!-- Form -->
    <section v-else-if="opt?.enabled && opt.verified" class="co-card" aria-label="New cash-out">
      <AmountField v-model="amount" label="How much to cash out?" unit="USDC" :hint="opt ? `Between ${opt.min} and ${opt.max} USDC` : ''" :decimals="2" />

      <fieldset class="co-set">
        <legend>Collect at</legend>
        <label v-for="p in CASHOUT_PARTNERS" :key="p.id" class="co-opt" :class="{ on: partner === p.id }">
          <input v-model="partner" type="radio" name="partner" :value="p.id" />
          <span>{{ p.name }}</span>
        </label>
      </fieldset>

      <div class="co-two">
        <label class="mo-field"><span>Country</span><input v-model="country" autocomplete="off" placeholder="e.g. Somalia" /></label>
        <label class="mo-field"><span>City (optional)</span><input v-model="city" autocomplete="off" placeholder="e.g. Hargeisa" /></label>
      </div>

      <label class="mo-field">
        <span>Receive in</span>
        <select v-model="currency">
          <option value="USD">US dollar (USD)</option>
          <option v-for="c in CURRENCIES.filter((x) => x.code !== 'USD')" :key="c.code" :value="c.code">{{ c.name }} ({{ c.code }})</option>
        </select>
      </label>

      <div class="co-two">
        <label class="mo-field"><span>Full name of the person collecting</span><input v-model="payeeName" autocomplete="off" placeholder="Exactly as on their ID" /></label>
        <label class="mo-field"><span>Their phone, with country code (to send them the link)</span><input v-model="payeePhone" inputmode="tel" autocomplete="off" /></label>
      </div>

      <div v-if="amountNum > 0" class="co-sum" aria-live="polite">
        <div><span>Amount</span><b>{{ amountNum.toFixed(2) }} USDC</b></div>
        <div><span>Fee</span><b>{{ fee.toFixed(2) }} USDC</b></div>
        <div class="tot"><span>They receive</span><b>{{ usd(payout) }}<template v-if="estimate"> ≈ {{ estimate }}</template></b></div>
        <p v-if="currency !== 'USD'">The exchange rate at the counter on the day applies, so the local amount can differ a little.</p>
      </div>

      <p class="co-limits">Between {{ opt.min }} and {{ opt.max }} USDC at a time. Cash-out counts toward your daily and monthly send limits.</p>
      <p v-if="formError" class="co-err" role="alert">{{ formError }}</p>
      <v-btn color="primary" variant="flat" size="large" :loading="busy" :disabled="!canSubmit" @click="submit">Get my cash-out code</v-btn>
    </section>

    <!-- History -->
    <h2 v-if="items.length" class="co-h">Your cash-outs</h2>
    <ul v-if="items.length" class="co-list">
      <li v-for="c in items" :key="c.id">
        <div class="co-who">
          <b>{{ showCode(c.code) }} · {{ usd(c.payoutUsd) }}</b>
          <span>{{ partnerName(c.partner) }} · {{ c.payeeName }} · {{ day(c.createdAt) }}</span>
        </div>
        <span class="co-pill" :class="c.status">{{ CASHOUT_STATUS_LABEL[c.status] || c.status }}</span>
        <v-btn v-if="c.status === 'ready'" size="small" variant="text" @click="share(c)">Share</v-btn>
        <v-btn v-if="c.status === 'ready'" size="small" variant="text" @click="cancel(c)">Cancel</v-btn>
      </li>
    </ul>
    <p v-if="items.some((c) => c.status === 'cancel_requested')" class="co-limits">Cancelled cash-outs are refunded to your wallet by the Mondo team.</p>
  </div>
</template>

<script setup lang="ts">
import { CASHOUT_PARTNERS, CASHOUT_STATUS_LABEL, partnerName, showCode } from '~/utils/cashoutRules'
import { CURRENCIES } from '~/utils/currencies'

definePageMeta({ layout: 'dash', middleware: 'auth' })
useHead({ title: 'Cash out - Mondo' })

const { api } = useAuth()
const pk = usePasskey()
const { copied, copy } = useCopy()

const opt = ref<any>(null)
const items = ref<any[]>([])
const rates = ref<Record<string, number>>({})
const setup = ref(false)
const error = ref('')
const formError = ref('')
const busy = ref(false)
const done = ref<any>(null)

const amount = ref('')
const partner = ref('dmt')
const country = ref('')
const city = ref('')
const currency = ref('USD')
const payeeName = ref('')
const payeePhone = ref('')
const requestId = ref(crypto.randomUUID())
watch([amount, partner, country, city, currency, payeeName, payeePhone], () => (requestId.value = crypto.randomUUID()))

const amountNum = computed(() => (/^\d+(\.\d{1,2})?$/.test(amount.value.trim()) ? Number(amount.value) : 0))
const fee = computed(() => (opt.value ? Math.round(Math.max(opt.value.feeMin, (amountNum.value * opt.value.feePercent) / 100) * 100) / 100 : 0))
const payout = computed(() => Math.max(0, Math.round((amountNum.value - fee.value) * 100) / 100))
const estimate = computed(() => {
  const r = rates.value[currency.value]
  if (currency.value === 'USD' || !r) return ''
  const dec = CURRENCIES.find((c) => c.code === currency.value)?.decimals ?? 2
  return `${(payout.value * r).toLocaleString(undefined, { maximumFractionDigits: dec })} ${currency.value}`
})
const canSubmit = computed(
  () => amountNum.value >= (opt.value?.min || 0) && !!country.value.trim() && payeeName.value.trim().split(/\s+/).length >= 2 && !busy.value,
)

const canShare = ref(false)
const link = (c: any) => `${location.origin}/p?code=${c.code}`
const message = (c: any) =>
  `I sent you ${c.payoutUsd.toFixed(2)} USD in cash through Mondo. Collect it at ${partnerName(c.partner)}${c.city ? ` in ${c.city}` : ''} with an ID in the name ${c.payeeName}. Your code is ${showCode(c.code)}. Details: ${link(c)}`
const digits = (v: string) => String(v || '').replace(/[^\d]/g, '')
function sms(c: any) {
  const to = c.payeePhone ? c.payeePhone.replace(/[^\d+]/g, '') : ''
  location.href = `sms:${to}?body=${encodeURIComponent(message(c))}`
}
function whatsapp(c: any) {
  const n = digits(c.payeePhone)
  window.open(`https://wa.me/${n}?text=${encodeURIComponent(message(c))}`, '_blank', 'noopener')
}
async function share(c: any) {
  try {
    if (navigator.share) await navigator.share({ text: message(c) })
    else await copy(message(c))
  } catch { /* the person closed the share sheet */ }
}

const usd = (n: number) => `${n.toFixed(2)} USD`
const day = (s: string) => new Date(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

async function load() {
  try {
    opt.value = await api('/api/cashout/options')
    const res = await api<{ setup: boolean; cashouts: any[] }>('/api/cashout/mine')
    items.value = res.cashouts
    setup.value = res.setup
    api<{ rates: Record<string, number> }>('/api/rates').then((r) => (rates.value = r.rates)).catch(() => undefined)
  } catch (err: any) {
    error.value = errorText(err)
  }
}

async function submit() {
  formError.value = ''
  busy.value = true
  try {
    const approvalId = await pk.confirm('cashout', { amount: amount.value.trim() })
    const res = await api<{ cashout: any }>('/api/cashout/create', {
      method: 'POST',
      body: {
        amount: amount.value.trim(), partner: partner.value, country: country.value, city: city.value, currency: currency.value,
        payeeName: payeeName.value, payeePhone: payeePhone.value, requestId: requestId.value, approvalId: approvalId || undefined,
      },
    })
    done.value = res.cashout
    amount.value = ''
    requestId.value = crypto.randomUUID()
    await load()
  } catch (err: any) {
    formError.value = errorText(err)
  } finally {
    busy.value = false
  }
}

async function cancel(c: any) {
  try {
    await api('/api/cashout/cancel', { method: 'POST', body: { id: c.id } })
    await load()
  } catch (err: any) {
    error.value = errorText(err)
  }
}

onMounted(() => {
  canShare.value = typeof navigator !== 'undefined' && !!navigator.share
  load()
})
</script>

<style scoped>
.co-intro { margin: 6px 0 18px; max-width: 64ch; opacity: 0.78; }
.co-card { display: grid; gap: 16px; padding: 22px; margin-top: 16px; max-width: 680px; border-radius: 24px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); }
.co-card .mo-field input, .co-card .mo-field select { width: 100%; height: 48px; padding: 0 14px; border-radius: 14px; border: 1px solid rgba(128, 140, 190, 0.45); background: transparent; color: inherit; font: inherit; }
.co-card .mo-field input:focus-visible, .co-card .mo-field select:focus-visible { outline: 3px solid var(--mo-accent-text, #4a40e0); outline-offset: 2px; }
.co-two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.co-set { border: 0; padding: 0; margin: 0; display: grid; gap: 8px; }
.co-set legend { font-size: 0.85rem; opacity: 0.75; margin-bottom: 4px; }
.co-opt { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 14px; cursor: pointer; border: 1px solid rgba(128, 140, 190, 0.45); }
.co-opt.on { border-color: var(--mo-accent-text, #4a40e0); background: rgba(74, 64, 224, 0.08); }
.co-opt input { accent-color: var(--mo-accent-text, #4a40e0); }
.co-sum { display: grid; gap: 6px; padding: 14px 16px; border-radius: 16px; background: rgba(74, 64, 224, 0.08); }
.co-sum div { display: flex; justify-content: space-between; gap: 12px; }
.co-sum .tot { font-family: Outfit, sans-serif; font-size: 1.1rem; padding-top: 6px; border-top: 1px solid rgba(128, 140, 190, 0.3); }
.co-sum p { margin: 4px 0 0; font-size: 0.85rem; opacity: 0.7; }
.co-limits { margin: 0; font-size: 0.86rem; opacity: 0.65; }
.co-err { margin: 0; color: rgb(var(--v-theme-error)); }
.co-done { background: linear-gradient(135deg, #3b5cff, #6a3fe0 55%, #b04fd8); color: #fff; }
.co-done .co-k { margin: 0; opacity: 0.85; }
.co-code { margin: 0; font-family: Outfit, sans-serif; font-size: 2.8rem; font-weight: 700; letter-spacing: 0.06em; }
.co-steps { margin: 0; padding-left: 20px; display: grid; gap: 4px; }
.co-actions { display: flex; flex-wrap: wrap; gap: 10px; }
.co-done :deep(.v-btn--variant-flat) { background: #fff !important; color: #0c1445 !important; }
.co-done :deep(.v-btn--variant-tonal) { background: rgba(255, 255, 255, 0.2) !important; color: #fff !important; }
.co-h { font-family: Outfit, sans-serif; font-size: 1.2rem; margin: 28px 0 10px; }
.co-list { list-style: none; margin: 0 0 10px; padding: 6px 18px; max-width: 760px; border-radius: 28px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); }
.co-list li { display: flex; align-items: center; gap: 12px; padding: 14px 0; }
.co-list li + li { border-top: 1px solid rgba(128, 140, 190, 0.18); }
.co-who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.co-who b { font-family: Outfit, sans-serif; }
.co-who span { font-size: 0.84rem; opacity: 0.65; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.co-pill { flex: none; padding: 4px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 600; background: rgba(74, 64, 224, 0.12); color: var(--mo-accent-text, #4a40e0); }
.co-pill.paid { background: rgba(10, 125, 79, 0.14); color: var(--mo-good, #0a7d4f); }
.co-pill.failed, .co-pill.refunded { background: rgba(128, 140, 190, 0.2); color: inherit; }
@media (max-width: 640px) { .co-two { grid-template-columns: 1fr; } .co-code { font-size: 2.2rem; } }
</style>
