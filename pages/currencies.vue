<template>
  <div class="fm-wrap fm-app-main">
    <h1 class="fm-page-title">Currencies</h1>

    <v-alert v-if="error" type="error" variant="tonal" class="my-4" role="alert">{{ error }}</v-alert>
    <p v-if="loading" role="status" class="fm-balance-label">Loading…</p>

    <template v-else>
      <section class="cu-hero">
        <span class="mo-cur-coin-wrap"><span class="mo-cur-coin"><img src="/usdc-coin.png" alt="USDC" class="mo-face" width="64" height="64" /><img src="/usdc-coin.png" alt="" aria-hidden="true" class="mo-face mo-back" width="64" height="64" /></span></span>
        <div class="cu-bal">
          <p>Your USDC balance</p>
          <b>{{ fmt(balance, 2) }}<small>USDC</small></b>
          <span v-if="setAsideAll > 0">{{ fmt(available, 2) }} in your USDC wallet · {{ fmt(setAsideAll, 2) }} in currency wallets</span>
        </div>
        <v-btn to="/topup" variant="flat" class="cu-top" prepend-icon="mdi-plus">Top up</v-btn>
      </section>

      <template v-if="rates">
        <div class="cu-tools">
          <label class="cu-search">
            <v-icon size="20">mdi-magnify</v-icon>
            <input v-model="query" type="search" placeholder="Search a currency" aria-label="Search a currency" />
          </label>
          <div class="cu-chips" role="group" aria-label="Show">
            <button v-for="r in regions" :key="r.id" type="button" :class="{ on: region === r.id }" :aria-pressed="region === r.id" @click="region = r.id">{{ r.label }}</button>
          </div>
        </div>

        <section class="cu-conv" aria-label="Convert">
          <label>
            <span>You send</span>
            <input v-model="convAmt" type="text" inputmode="decimal" placeholder="100" aria-label="Amount in USDC" />
            <i>USDC</i>
          </label>
          <v-icon size="22" aria-hidden="true">mdi-arrow-right</v-icon>
          <label>
            <span>They get about</span>
            <select v-model="convTo" aria-label="Currency">
              <option v-for="c in convOptions" :key="c.code" :value="c.code">{{ c.code }} · {{ c.name }}</option>
            </select>
          </label>
          <output class="cu-out" aria-live="polite">{{ convOut }}</output>
          <v-btn color="primary" variant="flat" to="/cashout">Cash out</v-btn>
        </section>

        <section v-for="g in shownGroups" :key="g.title" class="cu-group">
          <h2>{{ g.title }}</h2>
          <ul class="cu-list">
            <li v-for="c in g.items" :key="c.code" class="cu-row">
              <FlagIcon :code="c.code" :size="48" />
              <div class="cu-name">
                <b>{{ c.code }}</b>
                <span>{{ c.name }}</span>
              </div>
              <div v-if="rates.rates[c.code]" class="cu-val">
                <b>{{ fmt((pockets[c.code] || 0) * rates.rates[c.code], c.decimals) }} <i>{{ c.code }}</i></b>
                <span>1 USDC = {{ fmt(rates.rates[c.code], rateDigits(rates.rates[c.code])) }} {{ c.code }}</span>
                <span v-if="pockets[c.code]" class="cu-held">{{ fmt(pockets[c.code], 2) }} USDC set aside</span>
              </div>
              <div v-else class="cu-val"><span>Rate not available</span></div>
              <v-btn
                v-if="rates.rates[c.code]"
                :to="{ path: '/topup', query: { currency: c.code } }"
                size="small"
                variant="tonal"
                color="primary"
                class="cu-add"
                :aria-label="`Top up ${c.code}`"
                icon="mdi-plus"
              />
            </li>
          </ul>
        </section>
        <p v-if="!shownGroups.length" class="mo-muted mt-6">No currency matches “{{ query }}”.</p>

        <p class="mo-muted mt-6">
          Rates from Frankfurter (central banks and official sources)<template v-if="updated">, for {{ updated }}</template>. They update once a day. 1 USDC is treated as 1 US dollar.
          Reference rates, for information only. Banks and money transfer services charge their own rates and fees.
        </p>
        <v-btn size="small" variant="tonal" class="mt-2" :loading="refreshing" @click="refresh">Refresh rates</v-btn>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { CURRENCIES } from '~/utils/currencies'
import { errorText, useAuth } from '~/composables/useAuth'
import { useWallet } from '~/composables/useWallet'

definePageMeta({ layout: 'dash', middleware: 'auth' })
useHead({ title: 'Currencies' })

const { api } = useAuth()
const { wallet, usdc, loadWallet, loadBalance } = useWallet()

const loading = ref(true)
const refreshing = ref(false)
const error = ref('')
const rates = ref<{ updatedAt: string; rates: Record<string, number> } | null>(null)

const pockets = ref<Record<string, number>>({})
const balance = computed(() => Number(usdc.value) || 0)
const setAsideAll = computed(() => Object.values(pockets.value).reduce((a, b) => a + b, 0))
const available = computed(() => Math.max(0, balance.value - setAsideAll.value))
const query = ref('')
const region = ref<'all' | 'africa' | 'world'>('all')
const regions = [
  { id: 'all' as const, label: 'All' },
  { id: 'africa' as const, label: 'African' },
  { id: 'world' as const, label: 'International' },
]
const groups = computed(() => [
  { title: 'African currencies', items: CURRENCIES.filter((c) => c.region === 'africa') },
  { title: 'International currencies', items: CURRENCIES.filter((c) => c.region === 'world') },
])
const shownGroups = computed(() => {
  const q = query.value.trim().toLowerCase()
  return groups.value
    .filter((g) => region.value === 'all' || (region.value === 'africa') === g.title.startsWith('African'))
    .map((g) => ({
      ...g,
      items: g.items.filter((c) => rates.value?.rates[c.code]).filter((c) => !q || c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)),
    }))
    .filter((g) => g.items.length)
})
const convAmt = ref('100')
const convTo = ref('KES')
const convOptions = computed(() => CURRENCIES.filter((c) => rates.value?.rates[c.code]))
const convOut = computed(() => {
  const r = rates.value?.rates[convTo.value]
  const n = Number(String(convAmt.value).replace(/,/g, ''))
  if (!r || !Number.isFinite(n) || n <= 0) return '—'
  const c = CURRENCIES.find((x) => x.code === convTo.value)
  return `${fmt(n * r, c?.decimals ?? 2)} ${convTo.value}`
})
const updated = computed(() => {
  if (!rates.value) return ''
  const d = new Date(rates.value.updatedAt)
  return Number.isNaN(d.getTime()) ? rates.value.updatedAt : d.toLocaleDateString(undefined, { dateStyle: 'medium' })
})

function fmt(v: number, digits: number) {
  return v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}
function rateDigits(rate: number) {
  return rate >= 100 ? 2 : 4
}

async function loadRates() {
  rates.value = await api('/api/rates')
}
async function loadPockets() {
  try {
    pockets.value = (await api<{ pockets: Record<string, number> }>('/api/pockets')).pockets
  } catch {
    // Before the setup SQL is run no currency wallet holds funds yet.
    pockets.value = {}
  }
}
async function refresh() {
  refreshing.value = true
  try {
    await Promise.all([loadBalance(), loadRates(), loadPockets()])
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    refreshing.value = false
  }
}

onMounted(async () => {
  try {
    await loadWallet()
    // The balance and the rates load at the same time. A missing wallet just shows 0.
    await Promise.all([wallet.value ? loadBalance() : Promise.resolve(), loadRates(), loadPockets()])
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.mo-cur-head { display: flex; align-items: center; gap: 16px; }
/* A half turn (180 degrees), then 10 seconds still. The coin has the same picture on both
   faces, so after the half turn it looks the same and the loop restarts without a jump. */
.mo-cur-coin-wrap { flex: 0 0 auto; perspective: 500px; display: inline-block; }
.mo-cur-coin { position: relative; display: block; width: 64px; height: 64px; transform-style: preserve-3d; animation: mo-coin-flip 11.6s cubic-bezier(0.45, 0, 0.25, 1) infinite; }
.mo-face { position: absolute; inset: 0; width: 64px; height: 64px; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.mo-back { transform: rotateY(180deg); }
@keyframes mo-coin-flip {
  0% { transform: rotateY(0deg); }
  8.6% { transform: rotateY(180deg); }
  100% { transform: rotateY(180deg); }
  /* the loop restarts from 0deg, which looks identical to 180deg */
}
@media (prefers-reduced-motion: reduce) {
  .mo-cur-coin, .mo-cur-coin-wrap { animation: none; }
}
.cu-hero { position: relative; display: flex; align-items: center; gap: 18px; margin-top: 16px; padding: 24px; border-radius: 28px; overflow: hidden; color: #fff;
  background: radial-gradient(260px 180px at 88% 8%, rgba(255, 150, 210, 0.9), transparent 70%), radial-gradient(280px 200px at 8% 100%, rgba(255, 140, 90, 0.85), transparent 70%), linear-gradient(135deg, #3b5cff, #6a3fe0 55%, #b04fd8); box-shadow: 0 26px 40px -20px rgba(70, 60, 220, 0.6); }
.cu-bal { display: grid; gap: 2px; min-width: 0; } .cu-bal p { margin: 0; font-size: 0.85rem; opacity: 0.9; }
.cu-bal b { font: 800 clamp(1.8rem, 5vw, 2.6rem)/1.1 'Outfit', sans-serif; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; } .cu-bal b small { margin-left: 8px; font: 700 0.8rem 'Plus Jakarta Sans', sans-serif; opacity: 0.85; letter-spacing: 0; }
.cu-bal span { font-size: 0.8rem; opacity: 0.85; }
.cu-top { margin-left: auto; color: #3b3fd8 !important; background: #fff !important; font-weight: 700; border-radius: 999px !important; }
.cu-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 22px; }
.cu-search { flex: 1 1 240px; display: flex; align-items: center; gap: 10px; height: 52px; padding: 0 16px; border-radius: 18px; background: rgba(128, 140, 190, 0.14); }
.cu-search input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: none; font: inherit; color: inherit; }
.cu-search:focus-within { box-shadow: 0 0 0 3px #5b8cff; }
.cu-chips { display: flex; gap: 6px; padding: 4px; border-radius: 999px; background: rgba(128, 140, 190, 0.14); }
.cu-chips button { height: 40px; padding: 0 16px; border: 0; border-radius: 999px; font: 700 0.85rem inherit; font-family: inherit; color: inherit; background: none; cursor: pointer; opacity: 0.7; }
.cu-chips button.on { opacity: 1; color: #fff; background: #0d1020; }
.cu-chips button:focus-visible { outline: 3px solid #5b8cff; outline-offset: 2px; }
.cu-group { margin-top: 26px; } .cu-group h2 { margin: 0 0 10px 4px; font: 800 1.15rem 'Outfit', sans-serif; }
.cu-list { list-style: none; margin: 0; padding: 6px 18px; border-radius: 28px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); }
.cu-row { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-top: 1px solid rgba(128, 140, 190, 0.2); }
.cu-row:first-child { border-top: 0; }
.cu-name { display: grid; min-width: 0; line-height: 1.2; } .cu-name b { font: 800 1.15rem 'Outfit', sans-serif; } .cu-name span { font-size: 0.82rem; opacity: 0.65; }
.cu-val { margin-left: auto; display: grid; text-align: right; line-height: 1.3; min-width: 0; }
.cu-val b { font-weight: 800; font-variant-numeric: tabular-nums; } .cu-val b i { font-style: normal; font-size: 0.8rem; font-weight: 600; opacity: 0.6; }
.cu-val span { font-size: 0.78rem; opacity: 0.65; } .cu-val .cu-held { color: #1f8d4d; opacity: 1; font-weight: 600; }
.cu-add { flex: none; }
@media (max-width: 599px) { .cu-hero { flex-wrap: wrap; } .cu-top { margin-left: 0; } .cu-row { gap: 10px; } }
</style>
