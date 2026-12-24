<template>
  <div class="fm-wrap fm-app-main">
    <h1 class="fm-page-title">Receive</h1>
    <ModeTabs v-model="via" label="How to get paid" :options="viaOptions" />

    <BankReceive v-if="via === 'bank'" />

    <template v-else>

    <v-alert
      v-if="error"
      type="error"
      variant="tonal"
      class="my-4"
      role="alert"
    >
      {{ error }}
    </v-alert>

    <p v-if="loading" role="status" class="fm-balance-label">Loading…</p>

    <div v-else-if="!wallet" class="fm-list">
      <div class="fm-empty">
        <h3>Create your wallet first</h3>
        <p class="mb-4">You need a wallet to get an address.</p>
        <v-btn to="/wallet" color="primary" variant="flat">Go to my wallet</v-btn>
      </div>
    </div>

    <template v-else>
      <p class="fm-lede">
        Share this address with the person paying you. Anyone can send USDC to
        it.
      </p>

      <div class="rc-qr" v-if="qr">
        <img :src="qr" alt="QR code of your wallet address" width="220" height="220" />
        <span>Scan to pay this wallet</span>
      </div>

      <div class="fm-address-box">
        <code>{{ wallet.address }}</code>
        <v-btn
          size="small"
          variant="tonal"
          :prepend-icon="copied ? 'mdi-check' : 'mdi-content-copy'"
          @click="copy(wallet.address)"
        >
          {{ copied ? 'Copied' : 'Copy' }}
        </v-btn>
      </div>

      <p class="fm-notice">
        Network: <strong>{{ networkName(wallet.blockchain) }}</strong>. Only
        send USDC on this network to this address, or it may be lost.
      </p>

      <div class="rc-actions">
        <v-btn v-if="canShare" variant="tonal" color="primary" prepend-icon="mdi-share-variant-outline" @click="share">Share</v-btn>
        <v-btn variant="tonal" to="/request" prepend-icon="mdi-qrcode">Ask for a set amount</v-btn>
      </div>
    </template>
    </template>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dash', middleware: 'auth' })
useHead({ title: 'Receive' })

const route = useRoute()
const via = ref<string>(route.query.via === 'bank' ? 'bank' : 'wallet')
const viaOptions = [
  { id: 'wallet', label: 'USDC wallet', icon: 'mdi-wallet-outline' },
  { id: 'bank', label: 'Bank transfer', icon: 'mdi-bank-outline' },
]
watch(via, (v) => navigateTo({ path: '/receive', query: v === 'bank' ? { via: 'bank' } : {} }, { replace: true }))

const { wallet, loadWallet } = useWallet()
const { copied, copy } = useCopy()

import QRCode from 'qrcode'
const qr = ref('')
const canShare = ref(false)
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    await loadWallet()
    canShare.value = typeof navigator !== 'undefined' && !!navigator.share
    if (wallet.value?.address) {
      qr.value = await QRCode.toDataURL(wallet.value.address, { margin: 1, width: 440, color: { dark: '#0c1445', light: '#ffffff' } })
    }
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
})


async function share() {
  try {
    await navigator.share({ title: 'My Mondo wallet', text: `Send USDC (Polygon) to ${wallet.value?.address}` })
  } catch {
    /* closed without sharing */
  }
}
</script>

<style scoped>
.rc-qr { display: inline-flex; flex-direction: column; align-items: center; gap: 8px; margin: 4px 0 18px; padding: 14px; border-radius: 24px; background: #fff; color: #0c1445; box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.3), 0 24px 40px -28px rgba(40, 70, 160, 0.5); font-size: 0.85rem; font-weight: 600; }
.rc-qr img { display: block; border-radius: 12px; }
.rc-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
</style>
