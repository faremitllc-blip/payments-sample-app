<template>
  <div class="fm-wrap fm-app-main">
    <div class="pk">
      <v-alert v-if="error" type="error" variant="tonal" class="my-4" role="alert">{{ error }}</v-alert>
      <p v-else-if="loading" role="status" class="mo-muted">Loading…</p>

      <section v-else-if="d" class="pk-card" :class="{ off: d.status !== 'ready' && !claimed }">
        <p class="pk-from">{{ d.from || 'Someone' }} sent you cash</p>
        <p class="pk-amount">{{ d.payoutUsd.toFixed(2) }} USD</p>
        <p v-if="d.currency !== 'USD'" class="pk-sub">paid in {{ d.currency }} at the counter’s rate on the day</p>

        <template v-if="d.status === 'ready'">
          <p class="pk-k">Your pickup code</p>
          <p class="pk-code" aria-label="Pickup code">{{ showCode(d.code) }}</p>
          <ol class="pk-steps">
            <li>Go to a {{ partnerName(d.partner) }} location{{ d.city ? ` in ${d.city}` : '' }}, {{ d.country }}.</li>
            <li>Show this code and an ID with the name <b>{{ d.payeeName }}</b>.</li>
            <li>Collect your cash. The code works once.</li>
          </ol>
          <v-btn color="primary" variant="flat" size="large" block :prepend-icon="copied ? 'mdi-check' : 'mdi-content-copy'" @click="copy(showCode(d.code))">{{ copied ? 'Copied' : 'Copy code' }}</v-btn>
          <template v-if="d.walletClaim && !claimed">
            <p class="pk-or">or keep it as digital dollars</p>
            <v-btn variant="tonal" size="large" block :loading="busy" prepend-icon="mdi-wallet-outline" @click="claim">
              {{ session ? 'Add to my Mondo account' : 'Sign up and add to my Mondo account' }}
            </v-btn>
            <p class="pk-sub">Your {{ d.payoutUsd.toFixed(2) }} USDC goes straight into your own wallet. You can send it on, or cash it out later. Pick one: cash or account.</p>
            <p v-if="claimError" class="pk-err" role="alert">{{ claimError }}</p>
          </template>
          <p class="pk-foot">Do not share this code with anyone except the counter staff. Only the person named above can collect with their ID.</p>
        </template>
        <template v-else-if="claimed">
          <p class="pk-state" role="status">{{ d.payoutUsd.toFixed(2) }} USDC was added to your Mondo wallet.</p>
          <v-btn variant="flat" size="large" block to="/wallet">Open my wallet</v-btn>
        </template>
        <p v-else-if="d.status === 'claimed'" class="pk-state" role="status">This was added to a Mondo account, so the code no longer works for cash.</p>
        <p v-else-if="d.status === 'paid'" class="pk-state" role="status">This cash has already been collected.</p>
        <p v-else role="status" class="pk-state">This pickup was cancelled by the sender, so the code no longer works.</p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { partnerName, showCode } from '~/utils/cashoutRules'

definePageMeta({ layout: 'app' })
useHead({ title: 'Cash pickup - Mondo' })

const route = useRoute()
const { copied, copy } = useCopy()
const { session, load, api } = useAuth()
const busy = ref(false)
const claimed = ref(false)
const claimError = ref('')
interface Pickup { walletClaim: boolean; code: string; from: string; payoutUsd: number; currency: string; partner: string; country: string; city: string | null; payeeName: string; status: string }
const d = ref<Pickup | null>(null)
const error = ref('')
const loading = ref(true)

async function claim() {
  claimError.value = ''
  if (!session.value) {
    await navigateTo({ path: '/signup', query: { next: `/p?code=${d.value?.code}&claim=1` } })
    return
  }
  busy.value = true
  try {
    await api('/api/cashout/claim', { method: 'POST', body: { code: d.value?.code } })
    claimed.value = true
    d.value = { ...(d.value as Pickup), status: 'claimed' }
  } catch (err: any) {
    claimError.value = errorText(err)
  } finally {
    busy.value = false
  }
}

onMounted(async () => {
  load()
  try {
    d.value = await $fetch<Pickup>('/api/cashout/pickup', { query: { code: String(route.query.code || '') } })
  } catch (err: any) {
    error.value = errorText(err, 'This pickup link is not available.')
  } finally {
    loading.value = false
  }
  // Coming back from sign-up: finish adding the money without another tap.
  if (route.query.claim === '1' && session.value && d.value?.status === 'ready' && d.value.walletClaim) await claim()
})
</script>

<style scoped>
.pk { max-width: 460px; margin: 0 auto; padding: 24px 0 40px; }
.pk-card { padding: 28px 24px; border-radius: 28px; display: grid; gap: 8px; color: #fff; background: linear-gradient(135deg, #3b5cff, #6a3fe0 55%, #b04fd8); box-shadow: 0 24px 40px -24px rgba(80, 60, 220, 0.7); }
.pk-card.off { background: var(--fm-card, #fff); color: inherit; box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2); }
.pk-from { margin: 0; opacity: 0.85; }
.pk-amount { margin: 0; font-family: Outfit, sans-serif; font-size: 2.4rem; font-weight: 700; }
.pk-sub { margin: 0; font-size: 0.92rem; opacity: 0.85; }
.pk-k { margin: 14px 0 0; opacity: 0.85; }
.pk-code { margin: 0; font-family: Outfit, sans-serif; font-size: 2.6rem; font-weight: 700; letter-spacing: 0.06em; }
.pk-steps { margin: 6px 0 10px; padding-left: 20px; display: grid; gap: 4px; }
.pk-card :deep(.v-btn--variant-flat) { background: #fff !important; color: #0c1445 !important; }
.pk-card :deep(.v-btn--variant-tonal) { background: rgba(255, 255, 255, 0.2) !important; color: #fff !important; }
.pk-sub { margin: 4px 0 0; }
.pk-foot { margin: 6px 0 0; font-size: 0.84rem; opacity: 0.8; }
.pk-or { margin: 10px 0 0; text-align: center; opacity: 0.85; }
.pk-err { margin: 0; padding: 8px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.92); color: #b00020; }
.pk-state { margin: 12px 0 0; font-weight: 600; }
@media (max-width: 400px) { .pk-code { font-size: 2.1rem; } }
</style>
