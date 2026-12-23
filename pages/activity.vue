<template>
  <div class="fm-wrap fm-app-main">
    <h1 class="fm-page-title">Activity</h1>

    <v-alert
      v-if="error"
      type="error"
      variant="tonal"
      class="my-4"
      role="alert"
    >
      {{ error }}
    </v-alert>

    <p v-if="loading" role="status" class="fm-balance-label">Loading activity…</p>

    <div v-else-if="!wallet" class="fm-list">
      <div class="fm-empty">
        <h3>No wallet yet</h3>
        <p class="mb-4">Create a wallet to start sending and receiving.</p>
        <v-btn to="/wallet" color="primary" variant="flat">Go to my wallet</v-btn>
      </div>
    </div>

    <template v-else>
      <div class="act-tools">
        <div class="act-chips" role="group" aria-label="Show">
          <button v-for="f in filters" :key="f.id" type="button" :class="{ on: filter === f.id }" :aria-pressed="filter === f.id" @click="filter = f.id">{{ f.label }}</button>
        </div>
        <div class="act-btns">
          <v-btn variant="tonal" size="small" :disabled="!shown.length" @click="downloadCsv">Download CSV</v-btn>
          <v-btn variant="tonal" size="small" :loading="refreshing" @click="refresh">Refresh</v-btn>
        </div>
      </div>
      <p class="act-sum" v-if="activity.length">
        {{ shown.length }} {{ shown.length === 1 ? 'payment' : 'payments' }} · in {{ fmtNum(totalIn) }} USDC · out {{ fmtNum(totalOut) }} USDC
      </p>
      <WalletTxList :items="shown" :names="names" />
    </template>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dash', middleware: 'auth' })
useHead({ title: 'Activity' })

const { wallet, walletLoaded, activity, loadDashboard } = useWallet()

const { say } = useToast()
const { api } = useAuth()
const names = ref<Record<string, string>>({})
const filter = ref<'all' | 'sent' | 'received' | 'bank'>('all')
const filters = [
  { id: 'all' as const, label: 'All' },
  { id: 'received' as const, label: 'Received' },
  { id: 'sent' as const, label: 'Sent' },
  { id: 'bank' as const, label: 'Bank' },
]
const shown = computed(() =>
  activity.value.filter((i: any) =>
    filter.value === 'all' ? true : filter.value === 'bank' ? i.kind === 'ach' : i.kind !== 'ach' && i.direction === filter.value,
  ),
)
const sum = (dir: string) => shown.value.filter((i: any) => i.direction === dir && i.state !== 'FAILED').reduce((n: number, i: any) => n + (Number(i.amount) || 0), 0)
const totalIn = computed(() => sum('received'))
const totalOut = computed(() => sum('sent'))
const fmtNum = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function downloadCsv() {
  const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const rows = [['Date', 'Direction', 'Amount (USDC)', 'Status', 'Counterparty', 'Name', 'Reference']]
  for (const i of shown.value as any[]) {
    const who = i.counterparty || ''
    rows.push([i.date, i.direction, i.amount, i.state, who, names.value[who.toLowerCase()] || '', i.txHash || i.ref || ''])
  }
  const blob = new Blob(['\ufeff' + rows.map((r) => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `mondo-activity-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  say('Activity downloaded')
}

async function loadNames() {
  try {
    const res = await api<{ recipients: { label: string; address: string }[] }>('/api/recipients')
    names.value = Object.fromEntries(res.recipients.map((r) => [r.address.toLowerCase(), r.label]))
  } catch {
    names.value = {}
  }
}

const loading = ref(!walletLoaded.value)
const refreshing = ref(false)
const error = ref('')

async function refresh() {
  error.value = ''
  refreshing.value = true
  try {
    await loadDashboard()
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    refreshing.value = false
  }
}

onMounted(async () => {
  loadNames()
  try {
    await loadDashboard()
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.act-tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.act-chips { display: inline-flex; gap: 4px; padding: 4px; border-radius: 999px; background: rgba(var(--g-w, 128, 140, 190), 0.1); }
.act-chips button { min-height: 40px; padding: 0 16px; border: 0; border-radius: 999px; background: none; color: inherit; font: inherit; font-weight: 600; cursor: pointer; opacity: 0.75; }
.act-chips button.on { opacity: 1; background: rgba(var(--g-w, 128, 140, 190), 0.16); box-shadow: 0 0 0 1px rgba(var(--g-w, 128, 140, 190), 0.25); }
.act-btns { display: flex; gap: 8px; }
.act-sum { margin: 0 4px 12px; font-size: 0.9rem; opacity: 0.75; font-variant-numeric: tabular-nums; }
</style>
