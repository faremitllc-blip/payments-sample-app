<template>
  <div class="fm-wrap fm-app-main">
    <div class="rp">
      <div class="rp-brand"><span class="rp-logo">M</span><span>Mondo</span></div>

      <v-alert v-if="error" type="error" variant="tonal" class="my-4" role="alert">{{ error }}</v-alert>
      <p v-else-if="loading" role="status" class="mo-muted">Loading request…</p>

      <section v-else-if="d" class="rp-card">
        <p class="rp-from">{{ d.name }} is asking for</p>
        <p class="rp-amount">{{ d.amount ? `${d.amount} USDC` : 'USDC' }}</p>
        <p v-if="d.fiatCurrency" class="rp-note">about {{ d.fiatAmount }} {{ d.fiatCurrency }}</p>
        <p v-if="d.note" class="rp-note">“{{ d.note }}”</p>

        <p v-if="d.status === 'paid'" class="rp-paid" role="status">This request has been paid.</p>
        <template v-else-if="d.address">
          <v-btn :to="payLink" color="primary" variant="flat" size="large" block>Pay with Mondo</v-btn>

          <details class="rp-other">
            <summary>Pay from another wallet</summary>
            <p>Send USDC on <b>{{ networkName(d.blockchain || '') }}</b> to this address. Other networks may lose your money.</p>
            <img v-if="qr" :src="qr" alt="QR code of the wallet address" width="180" height="180" />
            <code>{{ d.address }}</code>
            <v-btn size="small" variant="tonal" :prepend-icon="copied ? 'mdi-check' : 'mdi-content-copy'" @click="copy(d.address)">{{ copied ? 'Copied' : 'Copy address' }}</v-btn>
          </details>
        </template>
        <details v-if="d.bank && d.status !== 'paid'" class="rp-other" open>
          <summary>Pay by bank transfer in {{ d.bank.currency }}</summary>
          <p v-if="d.bank.amount">Send exactly <b>{{ d.bank.amount }} {{ d.bank.currency }}</b> and put the code <b>{{ d.code }}</b> in the payment reference.</p>
          <p v-else>Send any amount in {{ d.bank.currency }} and put the code <b>{{ d.code }}</b> in the payment reference.</p>
          <dl class="rp-bank">
            <div v-for="row in d.bank.rows" :key="row.key">
              <dt>{{ row.label }}</dt>
              <dd><span>{{ row.value }}</span><button v-if="row.copyable" type="button" class="rp-cp" :aria-label="`Copy ${row.label}`" @click="copy(row.value)">Copy</button></dd>
            </div>
          </dl>
          <p>{{ d.name }} confirms the payment once it arrives. Bank transfers can take up to a few days.</p>
        </details>
        <p class="rp-foot">Check that you know and trust the person who sent you this link.</p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import QRCode from 'qrcode'

definePageMeta({ layout: 'app' })
useHead({ title: 'Payment request - Mondo' })

const route = useRoute()
const { copied, copy } = useCopy()
interface Pub { code: string; name: string; fiatCurrency?: string | null; fiatAmount?: number | null; amount: number | null; note: string | null; status: string; address: string | null; blockchain: string | null; bank?: { currency: string; amount: number | null; rows: { key: string; label: string; value: string; copyable: boolean }[] } | null }
const d = ref<Pub | null>(null)
const error = ref('')
const loading = ref(true)
const qr = ref('')

const payLink = computed(() => {
  if (!d.value?.address) return '/send'
  const p = new URLSearchParams({ to: d.value.address, req: d.value.code })
  if (d.value.amount) p.set('amount', String(d.value.amount))
  return `/send?${p.toString()}`
})

onMounted(async () => {
  try {
    d.value = await $fetch<Pub>('/api/requests/public', { query: { code: String(route.query.code || '') } })
    if (d.value.address) qr.value = await QRCode.toDataURL(d.value.address, { margin: 1, width: 360 })
  } catch (err: any) {
    error.value = errorText(err, 'This request link is not available.')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.rp { max-width: 460px; margin: 0 auto; padding: 24px 0 40px; }
.rp-brand { display: flex; align-items: center; gap: 10px; font-family: Outfit, sans-serif; font-weight: 700; font-size: 1.2rem; margin-bottom: 18px; }
.rp-logo { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; color: #fff; background: linear-gradient(135deg, #3b5cff, #6a3fe0 55%, #b04fd8); }
.rp-card { padding: 28px 24px; border-radius: 28px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); display: grid; gap: 6px; }
.rp-from { margin: 0; opacity: 0.7; }
.rp-amount { margin: 0; font-family: Outfit, sans-serif; font-size: 2.4rem; font-weight: 700; color: #0c1445; }
:global(html[data-mo-theme='dark']) .rp-amount { color: #fff; }
.rp-note { margin: 0 0 14px; font-size: 1.05rem; }
.rp-paid { margin: 12px 0 0; font-weight: 600; color: #0a7d4f; }
.rp-other { margin-top: 16px; }
.rp-other summary { cursor: pointer; font-weight: 600; padding: 8px 0; }
.rp-other p { margin: 6px 0 10px; font-size: 0.92rem; }
.rp-other img { display: block; margin: 8px 0; border-radius: 12px; background: #fff; padding: 6px; }
.rp-other code { display: block; word-break: break-all; margin-bottom: 10px; font-size: 0.82rem; opacity: 0.8; }
.rp-foot { margin: 16px 0 0; font-size: 0.82rem; opacity: 0.6; }
.rp-bank { display: grid; gap: 8px; margin: 8px 0; }
.rp-bank div { display: grid; gap: 2px; }
.rp-bank dt { font-size: 0.8rem; opacity: 0.7; }
.rp-bank dd { margin: 0; display: flex; gap: 8px; align-items: center; word-break: break-all; }
.rp-cp { border: 0; background: rgba(128, 140, 190, 0.2); color: inherit; border-radius: 8px; padding: 2px 8px; font: inherit; font-size: 0.8rem; cursor: pointer; }
</style>
