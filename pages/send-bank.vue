<template>
  <div class="fm-wrap fm-app-main">
    <h1 class="fm-page-title">Send to a bank</h1>
    <p class="sb-intro">Turn USDC into dollars or euros and pay it straight into a bank account. Dollars go by ACH or wire, euros by SEPA.</p>

    <v-alert v-if="error" type="error" variant="tonal" class="my-4" role="alert">{{ error }}</v-alert>
    <v-alert v-if="info?.setup" type="info" variant="tonal" class="my-4">Bank payouts are coming soon. Please check back shortly.</v-alert>
    <v-alert v-else-if="info && !info.enabled" type="info" variant="tonal" class="my-4">Bank payouts are not open yet. Please check back soon.</v-alert>
    <v-alert v-else-if="info && !info.approved" type="warning" variant="tonal" class="my-4">
      Bank payouts need a completed identity check. <NuxtLink to="/bank">Finish it on the Bank page</NuxtLink>.
    </v-alert>

    <!-- Result -->
    <section v-if="done" class="sb-card sb-done" aria-live="polite">
      <p class="sb-k">On its way</p>
      <p class="sb-big">{{ amt(done.amount) }} {{ done.currency === 'eur' ? 'to EUR' : 'to USD' }}</p>
      <p>Paying <b>{{ done.payee }}</b> (account ending {{ done.last4 }}) by {{ railName(done.rail) }}. {{ railNote(done.currency, done.rail) }}. The status updates below.</p>
      <v-btn variant="tonal" @click="done = null">Send another</v-btn>
    </section>

    <template v-else-if="info?.enabled && info.approved && !info.setup">
      <!-- Pick account -->
      <section class="sb-card" aria-label="Choose a bank account">
        <div class="sb-head">
          <h2>Pay into</h2>
          <v-btn size="small" variant="tonal" @click="adding = !adding">{{ adding ? 'Close' : 'Add a bank account' }}</v-btn>
        </div>

        <p v-if="!info.payees.length && !adding" class="sb-empty">No bank account saved yet. Add one to start.</p>

        <div v-if="info.payees.length" class="sb-payees" role="radiogroup" aria-label="Saved bank accounts">
          <label v-for="p in info.payees" :key="p.id" class="sb-opt" :class="{ on: payeeId === p.id }">
            <input v-model="payeeId" type="radio" name="payee" :value="p.id" />
            <span class="sb-opt-main"><b>{{ p.label }}</b><small>{{ p.bankName || (p.currency === 'eur' ? 'Euro account' : 'US dollar account') }} · ends {{ p.last4 }}</small></span>
            <span class="sb-cur">{{ p.currency.toUpperCase() }}</span>
            <button type="button" class="sb-x" :aria-label="`Remove ${p.label}`" @click.prevent="remove(p)">Remove</button>
          </label>
        </div>

        <form v-if="adding" class="sb-form" @submit.prevent="addPayee">
          <label class="mo-field">
            <span>Currency</span>
            <select v-model="f.currency"><option value="usd">US dollar (USD)</option><option value="eur">Euro (EUR)</option></select>
          </label>
          <div class="sb-two">
            <label class="mo-field"><span>Name for this account</span><input v-model="f.label" autocomplete="off" placeholder="e.g. Mum’s account" /></label>
            <label class="mo-field"><span>Account holder’s full name</span><input v-model="f.ownerName" autocomplete="off" placeholder="As the bank has it" /></label>
          </div>
          <template v-if="f.currency === 'usd'">
            <div class="sb-two">
              <label class="mo-field"><span>Routing number</span><input v-model="f.routingNumber" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="9 digits" /></label>
              <label class="mo-field"><span>Account number</span><input v-model="f.accountNumber" inputmode="numeric" autocomplete="off" maxlength="17" /></label>
            </div>
            <label class="mo-field"><span>Account type</span><select v-model="f.kind"><option value="checking">Checking</option><option value="savings">Savings</option></select></label>
          </template>
          <template v-else>
            <label class="mo-field"><span>Country of the account</span><select v-model="f.country"><option value="">Choose…</option><option v-for="c in SEPA_COUNTRIES" :key="c.code" :value="c.code">{{ c.name }}</option></select></label>
            <label class="mo-field"><span>IBAN</span><input v-model="f.iban" autocomplete="off" placeholder="e.g. DE89 3704 0044 0532 0130 00" /></label>
            <label class="mo-field"><span>Bank BIC (SWIFT code)</span><input v-model="f.bic" autocomplete="off" placeholder="e.g. COBADEFFXXX" /></label>
          </template>
          <p class="sb-sub">The holder’s address, as the bank has it</p>
          <label class="mo-field"><span>Street</span><input v-model="f.street" autocomplete="off" /></label>
          <div class="sb-two">
            <label class="mo-field"><span>City</span><input v-model="f.city" autocomplete="off" /></label>
            <label class="mo-field"><span>Postal code</span><input v-model="f.postalCode" autocomplete="off" /></label>
          </div>
          <label v-if="f.currency === 'usd'" class="mo-field"><span>State</span><input v-model="f.state" autocomplete="off" placeholder="e.g. MN" /></label>
          <p v-if="addError" class="sb-err" role="alert">{{ addError }}</p>
          <v-btn type="submit" color="primary" variant="flat" :loading="addBusy">Save bank account</v-btn>
        </form>
      </section>

      <!-- Amount -->
      <section v-if="payee" class="sb-card" aria-label="New payout">
        <AmountField v-model="amount" label="How much to send?" unit="USDC" :hint="`Between ${info.min} and ${info.max} USDC`" :decimals="2" />

        <fieldset v-if="rails.length > 1" class="sb-set">
          <legend>How to send</legend>
          <label v-for="r in rails" :key="r.id" class="sb-opt" :class="{ on: rail === r.id }">
            <input v-model="rail" type="radio" name="rail" :value="r.id" />
            <span class="sb-opt-main"><b>{{ r.name }}</b><small>{{ r.note }}</small></span>
          </label>
        </fieldset>

        <div class="sb-sum">
          <div><span>You send</span><b>{{ amountNum ? amt(amountNum) : '—' }} USDC</b></div>
          <div><span>They get about</span><b>{{ amountNum ? amt(amountNum) : '—' }} {{ payee.currency.toUpperCase() }}</b></div>
          <p>Bank and network fees may be taken from the amount. You see the final figure in your activity once it is paid.</p>
        </div>

        <p v-if="formError" class="sb-err" role="alert">{{ formError }}</p>
        <v-btn color="primary" variant="flat" size="large" block :disabled="!canSubmit" :loading="busy" @click="submit">Send {{ amountNum ? amt(amountNum) + ' USDC' : '' }}</v-btn>
      </section>
    </template>

    <!-- History -->
    <template v-if="items.length">
      <h2 class="sb-h">Your bank payouts</h2>
      <ul class="sb-list">
        <li v-for="p in items" :key="p.id">
          <span class="sb-li-main"><b>{{ p.payee }}</b><small>{{ day(p.createdAt) }} · {{ railName(p.rail) }} · ends {{ p.last4 }}</small></span>
          <span class="sb-li-amt"><b>{{ amt(p.amount) }} {{ p.currency.toUpperCase() }}</b><small :class="stateClass(p.status)">{{ PAYOUT_STATE_LABEL[p.status] || p.status }}</small></span>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup lang="ts">
import { PAYOUT_RAILS, PAYOUT_STATE_LABEL, SEPA_COUNTRIES, isFinalPayout, type PayoutCurrency } from '~/utils/bankPayoutRules'

definePageMeta({ layout: 'dash', middleware: 'auth' })
useHead({ title: 'Send to a bank - Mondo' })

const { api } = useAuth()
const pk = usePasskey()
const { say } = useToast()

const info = ref<any>(null)
const items = ref<any[]>([])
const error = ref('')
const formError = ref('')
const busy = ref(false)
const done = ref<any>(null)
const adding = ref(false)
const addBusy = ref(false)
const addError = ref('')

const payeeId = ref('')
const amount = ref('')
const rail = ref('')
const requestId = ref(crypto.randomUUID())
watch([payeeId, amount, rail], () => (requestId.value = crypto.randomUUID()))

const blank = () => ({ currency: 'usd', label: '', ownerName: '', routingNumber: '', accountNumber: '', kind: 'checking', country: '', iban: '', bic: '', street: '', city: '', postalCode: '', state: '' })
const f = reactive(blank())

const payee = computed(() => info.value?.payees.find((p: any) => p.id === payeeId.value))
const rails = computed(() => PAYOUT_RAILS[(payee.value?.currency || 'usd') as PayoutCurrency])
watch(payee, (p) => { if (p) rail.value = PAYOUT_RAILS[p.currency as PayoutCurrency][0].id }, { immediate: true })

const amountNum = computed(() => (/^\d+(\.\d{1,2})?$/.test(amount.value.trim()) ? Number(amount.value) : 0))
const canSubmit = computed(() => !!payee.value && !!rail.value && amountNum.value >= (info.value?.min || 0) && amountNum.value <= (info.value?.max || 0) && !busy.value)

const amt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const day = (s: string) => new Date(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
const railName = (id: string) => ({ ach: 'ACH', wire: 'wire', sepa: 'SEPA' } as Record<string, string>)[id] || id
const railNote = (cur: string, id: string) => PAYOUT_RAILS[cur as PayoutCurrency]?.find((r) => r.id === id)?.note || ''
const stateClass = (s: string) => (s === 'payment_processed' ? 'ok' : isFinalPayout(s) ? 'bad' : '')

async function loadPayees() {
  info.value = await api('/api/bank/payees')
  if (!payeeId.value || !info.value.payees.some((p: any) => p.id === payeeId.value)) payeeId.value = info.value.payees[0]?.id || ''
}
async function loadPayouts() {
  const res = await api<{ payouts: any[] }>('/api/bank/payouts')
  items.value = res.payouts
}
async function load() {
  try {
    await loadPayees()
    await loadPayouts()
  } catch (err: any) {
    error.value = errorText(err)
  }
}

async function addPayee() {
  addError.value = ''
  addBusy.value = true
  try {
    const res = await api<{ payee: any }>('/api/bank/payees', { method: 'POST', body: { ...f } })
    Object.assign(f, blank())
    adding.value = false
    await loadPayees()
    payeeId.value = res.payee.id
    say('Bank account saved')
  } catch (err: any) {
    addError.value = errorText(err)
  } finally {
    addBusy.value = false
  }
}

async function remove(p: any) {
  try {
    await api('/api/bank/payees', { method: 'POST', body: { action: 'delete', id: p.id } })
    await loadPayees()
    say('Bank account removed')
  } catch (err: any) {
    error.value = errorText(err)
  }
}

async function submit() {
  formError.value = ''
  busy.value = true
  try {
    const approvalId = await pk.confirm('cashout', { amount: amount.value.trim() })
    const res = await api<{ payout: any }>('/api/bank/payout', {
      method: 'POST',
      body: { payeeId: payeeId.value, rail: rail.value, amount: amount.value.trim(), requestId: requestId.value, approvalId: approvalId || undefined },
    })
    done.value = res.payout
    amount.value = ''
    requestId.value = crypto.randomUUID()
    await loadPayouts()
  } catch (err: any) {
    formError.value = errorText(err)
  } finally {
    busy.value = false
  }
}

let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  load()
  timer = setInterval(() => {
    if (items.value.some((p) => !isFinalPayout(p.status))) loadPayouts().catch(() => undefined)
  }, 20000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<style scoped>
.sb-intro { margin: 6px 0 18px; max-width: 64ch; opacity: 0.78; }
.sb-card { display: grid; gap: 16px; padding: 22px; margin-top: 16px; max-width: 680px; border-radius: 24px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); }
.sb-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.sb-head h2, .sb-h { font-family: Outfit, sans-serif; font-size: 1.2rem; margin: 0; }
.sb-h { margin: 28px 0 10px; }
.sb-empty { margin: 0; opacity: 0.7; }
.sb-payees, .sb-set { display: grid; gap: 8px; border: 0; padding: 0; margin: 0; }
.sb-set legend { font-size: 0.85rem; opacity: 0.75; margin-bottom: 4px; }
.sb-opt { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 14px; cursor: pointer; border: 1px solid rgba(128, 140, 190, 0.45); }
.sb-opt.on { border-color: var(--mo-accent-text, #4a40e0); background: rgba(74, 64, 224, 0.08); }
.sb-opt input { accent-color: var(--mo-accent-text, #4a40e0); }
.sb-opt-main { display: grid; flex: 1; min-width: 0; }
.sb-opt-main small, .sb-li-main small, .sb-li-amt small { opacity: 0.7; font-size: 0.82rem; }
.sb-cur { font-weight: 700; font-size: 0.8rem; padding: 3px 8px; border-radius: 99px; background: rgba(128, 140, 190, 0.22); }
.sb-x { border: 0; background: none; color: inherit; font: inherit; font-size: 0.82rem; text-decoration: underline; opacity: 0.7; cursor: pointer; min-height: 40px; padding: 0 6px; }
.sb-form { display: grid; gap: 14px; padding-top: 6px; border-top: 1px solid rgba(128, 140, 190, 0.25); }
.sb-form .mo-field input, .sb-form .mo-field select { width: 100%; height: 48px; padding: 0 14px; border-radius: 14px; border: 1px solid rgba(128, 140, 190, 0.45); background: transparent; color: inherit; font: inherit; }
.sb-form .mo-field select option { color: #0c1445; }
.sb-form .mo-field input:focus-visible, .sb-form .mo-field select:focus-visible { outline: 3px solid var(--mo-accent-text, #4a40e0); outline-offset: 2px; }
.sb-two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.sb-sub { margin: 4px 0 0; font-weight: 600; }
.sb-sum { display: grid; gap: 6px; padding: 14px 16px; border-radius: 16px; background: rgba(74, 64, 224, 0.08); }
.sb-sum div { display: flex; justify-content: space-between; gap: 12px; }
.sb-sum p { margin: 4px 0 0; font-size: 0.85rem; opacity: 0.7; }
.sb-err { margin: 0; color: rgb(var(--v-theme-error)); }
.sb-done { background: linear-gradient(135deg, #3b5cff, #6a3fe0 55%, #b04fd8); color: #fff; }
.sb-done .sb-k { margin: 0; opacity: 0.85; }
.sb-big { margin: 0; font-family: Outfit, sans-serif; font-size: 2rem; font-weight: 700; }
.sb-done :deep(.v-btn--variant-tonal) { background: rgba(255, 255, 255, 0.2) !important; color: #fff !important; width: fit-content; }
.sb-list { list-style: none; margin: 0 0 10px; padding: 6px 18px; max-width: 760px; border-radius: 28px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); }
.sb-list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 0; }
.sb-list li + li { border-top: 1px solid rgba(128, 140, 190, 0.18); }
.sb-li-main, .sb-li-amt { display: grid; }
.sb-li-amt { text-align: right; }
.sb-li-amt .ok { color: var(--mo-good, #0a7d4f); opacity: 1; font-weight: 600; }
.sb-li-amt .bad { color: var(--mo-bad, #b3261e); opacity: 1; font-weight: 600; }
@media (max-width: 560px) { .sb-two { grid-template-columns: 1fr; } }
</style>
