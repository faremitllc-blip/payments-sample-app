<template>
  <div class="fm-wrap fm-app-main">
    <div class="pk">
      <v-alert v-if="error" type="error" variant="tonal" class="my-4" role="alert">{{ error }}</v-alert>
      <p v-else-if="loading" role="status" class="mo-muted">Loading…</p>

      <section v-else-if="d" class="pk-card" :class="{ off: d.status !== 'ready' && !claimed }">
        <template v-if="claimed">
          <p class="pk-from">All done</p>
          <p class="pk-amount">{{ d.payoutUsd.toFixed(2) }} USDC</p>
          <p class="pk-sub" role="status">It is now in your Mondo wallet. You can send it to family, or cash it out later.</p>
          <v-btn variant="flat" size="large" block to="/wallet">Open my wallet</v-btn>
        </template>

        <template v-else-if="d.status === 'ready'">
          <p class="pk-from">{{ d.from || 'Someone' }} sent you money</p>
          <p class="pk-amount">{{ d.payoutUsd.toFixed(2) }} USD</p>
          <template v-if="d.walletClaim">
            <p class="pk-sub">Join Mondo to receive it. It goes straight into your own wallet as digital dollars (USDC).</p>
            <v-btn variant="flat" size="large" block :loading="busy" prepend-icon="mdi-wallet-outline" @click="claim">
              {{ session ? 'Add to my Mondo account' : 'Join Mondo and receive it' }}
            </v-btn>
            <p v-if="claimError" class="pk-err" role="alert">{{ claimError }}</p>
            <ul class="pk-list">
              <li>Free to join. It takes a few minutes.</li>
              <li>Send it on to family anywhere, instantly.</li>
              <li>Cash out to local money when you need it.</li>
            </ul>
          </template>
          <p v-else class="pk-sub" role="status">This cannot be added to an account yet. Please ask {{ d.from || 'the sender' }} to try again later.</p>
        </template>

        <p v-else-if="d.status === 'claimed'" class="pk-state" role="status">This was already added to a Mondo account.</p>
        <p v-else class="pk-state" role="status">This link is no longer active. The sender cancelled it or it has been used.</p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'app' })
useHead({ title: 'You received money - Mondo' })

const route = useRoute()
const { session, load, api } = useAuth()
interface Pickup { walletClaim: boolean; code: string; from: string; payoutUsd: number; status: string }
const d = ref<Pickup | null>(null)
const error = ref('')
const loading = ref(true)
const busy = ref(false)
const claimed = ref(false)
const claimError = ref('')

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
    error.value = errorText(err, 'This link is not available.')
  } finally {
    loading.value = false
  }
  // Coming back from sign-up: finish adding the money without another tap.
  if (route.query.claim === '1' && session.value && d.value?.status === 'ready' && d.value.walletClaim) await claim()
})
</script>

<style scoped>
.pk { max-width: 460px; margin: 0 auto; padding: 24px 0 40px; }
.pk-card { padding: 28px 24px; border-radius: 28px; display: grid; gap: 10px; color: #fff; background: linear-gradient(135deg, #3b5cff, #6a3fe0 55%, #b04fd8); box-shadow: 0 24px 40px -24px rgba(80, 60, 220, 0.7); }
.pk-card.off { background: var(--fm-card, #fff); color: inherit; box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2); }
.pk-from { margin: 0; opacity: 0.85; }
.pk-amount { margin: 0; font-family: Outfit, sans-serif; font-size: 2.6rem; font-weight: 700; }
.pk-sub { margin: 0; opacity: 0.92; }
.pk-list { margin: 6px 0 0; padding-left: 20px; display: grid; gap: 4px; opacity: 0.92; }
.pk-card :deep(.v-btn--variant-flat) { background: #fff !important; color: #0c1445 !important; }
.pk-err { margin: 0; padding: 8px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.92); color: #b00020; }
.pk-state { margin: 4px 0 0; font-weight: 600; }
</style>
