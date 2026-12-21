<template>
  <div class="fm-wrap fm-app-main">
    <h1 class="fm-page-title">Cash-out desk</h1>
    <p class="op-intro">For counter staff and the Mondo team. Look up a code, check the ID, then mark it paid.</p>

    <section class="op-card">
      <label class="mo-field"><span>Desk key</span><input v-model="key" type="password" autocomplete="off" @change="keep" /></label>
      <div class="op-row">
        <label class="mo-field op-grow"><span>Cash-out code</span><input v-model="code" placeholder="MD7K-3QX9" autocapitalize="characters" @keyup.enter="lookup" /></label>
        <v-btn color="primary" variant="flat" :loading="busy" @click="lookup">Look up</v-btn>
        <v-btn variant="tonal" @click="queue">Needs action</v-btn>
      </div>
      <p v-if="error" class="op-err" role="alert">{{ error }}</p>
      <p v-if="ok" class="op-ok" role="status">{{ ok }}</p>
    </section>

    <ul v-if="rows.length" class="op-list">
      <li v-for="r in rows" :key="r.code" class="op-item">
        <div class="op-top">
          <b class="op-code">{{ showCode(r.code) }}</b>
          <span class="op-pill" :class="r.status">{{ CASHOUT_STATUS_LABEL[r.status] || r.status }}</span>
        </div>
        <dl>
          <div><dt>Pay out</dt><dd>{{ Number(r.payout_usd).toFixed(2) }} USD<template v-if="r.currency !== 'USD'"> (customer wants {{ r.currency }})</template></dd></div>
          <div><dt>Name on ID</dt><dd>{{ r.payee_name }}</dd></div>
          <div v-if="r.payee_phone"><dt>Phone</dt><dd>{{ r.payee_phone }}</dd></div>
          <div><dt>Where</dt><dd>{{ partnerName(r.partner) }}, {{ r.city ? r.city + ', ' : '' }}{{ r.country }}</dd></div>
          <div v-if="r.paid_by"><dt>Paid by</dt><dd>{{ r.paid_by }}</dd></div>
        </dl>
        <div v-if="r.status === 'ready'" class="op-row">
          <label class="mo-field op-grow"><span>Your name (the person paying out)</span><input v-model="by" /></label>
          <v-btn color="primary" variant="flat" :disabled="!by.trim()" @click="act(r.code, 'paid')">Mark paid</v-btn>
        </div>
        <div v-if="['cancel_requested', 'failed'].includes(r.status)" class="op-row">
          <p class="op-note">Send {{ Number(r.amount).toFixed(2) }} USDC back to the customer, then mark it refunded.</p>
          <v-btn variant="flat" color="primary" @click="act(r.code, 'refunded')">Mark refunded</v-btn>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { CASHOUT_STATUS_LABEL, partnerName, showCode } from '~/utils/cashoutRules'

definePageMeta({ layout: 'app' })
useHead({ title: 'Cash-out desk - Mondo', meta: [{ name: 'robots', content: 'noindex' }] })

const key = ref('')
const code = ref('')
const by = ref('')
const rows = ref<any[]>([])
const error = ref('')
const ok = ref('')
const busy = ref(false)

const headers = () => ({ 'x-ops-key': key.value })
function keep() { try { sessionStorage.setItem('mo.ops', key.value) } catch { /* private mode */ } }

async function run(fn: () => Promise<void>) {
  error.value = ''
  ok.value = ''
  busy.value = true
  try { await fn() } catch (err: any) { error.value = errorText(err) } finally { busy.value = false }
}
const lookup = () =>
  run(async () => {
    const res = await $fetch<{ cashouts: any[] }>('/api/cashout/ops', { headers: headers(), query: { code: code.value } })
    rows.value = res.cashouts
    if (!res.cashouts.length) error.value = 'No cash-out with that code.'
  })
const queue = () =>
  run(async () => {
    rows.value = (await $fetch<{ cashouts: any[] }>('/api/cashout/ops', { headers: headers() })).cashouts
    if (!rows.value.length) ok.value = 'Nothing is waiting.'
  })
const act = (c: string, action: string) =>
  run(async () => {
    await $fetch('/api/cashout/ops', { method: 'POST', headers: headers(), body: { code: c, action, by: by.value } })
    ok.value = action === 'paid' ? 'Marked paid. Hand over the cash.' : 'Marked refunded.'
    const res = await $fetch<{ cashouts: any[] }>('/api/cashout/ops', { headers: headers(), query: { code: c } })
    rows.value = res.cashouts
  })

onMounted(() => { try { key.value = sessionStorage.getItem('mo.ops') || '' } catch { /* ignore */ } })
</script>

<style scoped>
.op-intro { margin: 6px 0 18px; opacity: 0.75; }
.op-card, .op-item { display: grid; gap: 14px; padding: 20px; margin-top: 16px; max-width: 680px; border-radius: 24px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2); }
.op-card input, .op-item input { width: 100%; height: 46px; padding: 0 14px; border-radius: 14px; border: 1px solid rgba(128, 140, 190, 0.45); background: transparent; color: inherit; font: inherit; }
.op-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
.op-grow { flex: 1 1 200px; }
.op-list { list-style: none; padding: 0; margin: 0; }
.op-top { display: flex; align-items: center; justify-content: space-between; }
.op-code { font-family: Outfit, sans-serif; font-size: 1.6rem; letter-spacing: 0.06em; }
.op-pill { padding: 4px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 600; background: rgba(74, 64, 224, 0.12); color: #4a40e0; }
.op-pill.paid { background: rgba(10, 125, 79, 0.14); color: #0a7d4f; }
dl { margin: 0; display: grid; gap: 6px; }
dl div { display: flex; gap: 12px; }
dt { width: 96px; flex: none; opacity: 0.65; }
dd { margin: 0; font-weight: 600; }
.op-err { color: rgb(var(--v-theme-error)); margin: 0; }
.op-ok { color: #0a7d4f; font-weight: 600; margin: 0; }
.op-note { margin: 0; flex: 1 1 200px; }
</style>
