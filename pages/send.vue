<template>
  <div class="fm-wrap fm-app-main">
    <h1 class="fm-page-title">Send</h1>
    <ModeTabs v-model="via" label="Where to send" :options="viaOptions" />

    <BankSend v-if="via === 'bank'" />

    <p v-else-if="loading" role="status" class="fm-balance-label">Loading…</p>

    <div v-else-if="!wallet" class="fm-list">
      <div class="fm-empty">
        <h3>Create your wallet first</h3>
        <p class="mb-4">You need a wallet before you can send money.</p>
        <v-btn to="/wallet" color="primary" variant="flat">Go to my wallet</v-btn>
      </div>
    </div>

    <div v-else-if="result" class="fm-list">
      <div class="fm-empty">
        <h3>Transfer started</h3>
        <p class="mb-4">
          {{ formatUsdc(sentAmount) }} USDC is on its way to
          {{ shortAddress(sentTo) }}. It can take a minute to complete.
        </p>
        <v-btn to="/activity" color="primary" variant="flat" class="mr-2">
          See activity
        </v-btn>
        <v-btn variant="tonal" color="primary" class="mr-2" prepend-icon="mdi-share-variant-outline" @click="shareOpen = true">
          Share
        </v-btn>
        <v-btn variant="outlined" color="secondary" @click="again">
          Send another
        </v-btn>
      </div>
    </div>

    <template v-else>
      <label v-if="sources.length > 1" class="mo-send-from">
        <span>Send from</span>
        <select v-model="from">
          <option v-for="w in sources" :key="w.blockchain" :value="w.blockchain">
            {{ w.label }} — {{ formatUsdc(w.usdc) }} USDC
          </option>
        </select>
      </label>
      <p v-if="selected && sources.length > 1" class="fm-balance-label">On {{ selected.label }}</p>

      <v-alert
        v-if="error"
        type="error"
        variant="tonal"
        class="my-4"
        role="alert"
      >
        {{ error }}
      </v-alert>

      <p v-if="limits && limits.tracked" class="mo-limit" :class="{ low: dayLeft < 10 }">
        <span>
          You can send <b>{{ formatUsdc(String(dayLeft)) }} USDC</b> more today
          <small>(limit {{ formatUsdc(String(limits.daily)) }} a day, {{ formatUsdc(String(limits.monthly)) }} over 30 days)</small>
        </span>
        <NuxtLink v-if="limits.tier === 'basic'" to="/bank" class="mo-limit-link">Raise my limits</NuxtLink>
      </p>

      <div v-if="recipients.length" class="mo-rec" role="group" aria-label="Saved recipients">
        <button
          v-for="r in recipients"
          :key="r.id"
          type="button"
          class="mo-rec-chip"
          :class="{ on: to.trim().toLowerCase() === r.address.toLowerCase() }"
          @click="to = r.address"
        >
          <span class="mo-rec-av">{{ r.label.slice(0, 1).toUpperCase() }}</span>
          <span>{{ r.label }}<small>{{ shortAddress(r.address) }}</small></span>
        </button>
      </div>

      <v-form class="fm-form mt-4" @submit.prevent="review">
        <v-text-field
          v-model="to"
          label="Recipient wallet address"
          placeholder="0x…"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
        <AmountField v-model="amount" label="How much?" unit="USDC" :hint="`Available ${formatUsdc(availableUsdc)} USDC`" :decimals="6" />
        <v-btn
          type="submit"
          size="x-large"
          color="primary"
          variant="flat"
          class="mt-2"
        >
          Review
        </v-btn>
      </v-form>
    </template>

    <v-dialog v-model="confirming" max-width="440" :persistent="sending">
      <v-card class="pa-4">
        <h2 class="fm-display" style="font-size: 1.5rem">Confirm transfer</h2>
        <div class="mt-4">
          <div class="fm-slip-row">
            <span>Amount</span>
            <span>{{ formatUsdc(amount) }} USDC</span>
          </div>
          <div class="fm-slip-row">
            <span>To</span>
            <span>{{ to.trim() }}</span>
          </div>
          <div class="fm-slip-row">
            <span>Network</span>
            <span>{{ selected ? selected.label : wallet ? networkName(wallet.blockchain) : '' }}</span>
          </div>
          <div class="fm-slip-row">
            <span>Network fee</span>
            <span>{{ gasSponsored ? 'Covered by Mondo' : 'Paid from your wallet' }}</span>
          </div>
          <div class="fm-slip-row">
            <span>Expected arrival</span>
            <span>Usually within a minute</span>
          </div>
          <div class="fm-slip-row">
            <span>Tracking</span>
            <span>Follow it in Activity</span>
          </div>
        </div>
        <label v-if="!isSaved" class="mo-save">
          <input v-model="saveIt" type="checkbox" />
          <span>Save this recipient</span>
        </label>
        <v-text-field
          v-if="!isSaved && saveIt"
          v-model="saveName"
          label="Name for this recipient"
          maxlength="40"
          density="compact"
          autocomplete="off"
        />
        <p class="fm-notice">
          Transfers cannot be undone. We check the address against sanctions lists before sending, and
          your limits apply.
          {{
            mode.live
              ? 'This sends real money, so check the address and network carefully.'
              : 'Check the address carefully.'
          }}
        </p>
        <v-alert
          v-if="confirmError"
          type="error"
          variant="tonal"
          class="mt-3"
          role="alert"
        >
          {{ confirmError }}
        </v-alert>
        <div class="d-flex justify-end ga-2 mt-4">
          <v-btn variant="text" color="secondary" :disabled="sending" @click="confirming = false">
            Cancel
          </v-btn>
          <v-btn color="primary" variant="flat" :loading="sending" @click="send">
            Send now
          </v-btn>
        </div>
      </v-card>
    </v-dialog>

    <ShareSheet
      v-model="shareOpen" kind="send" :ref-id="sentRef" :meta="{ amount: Number(sentAmount) }"
      @setup="$router.push('/feed?setup=1')"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dash', middleware: 'auth' })
useHead({ title: 'Send' })

const route = useRoute()
const via = ref<string>(route.query.via === 'bank' ? 'bank' : 'wallet')
const viaOptions = [
  { id: 'wallet', label: 'To a wallet', icon: 'mdi-wallet-outline' },
  { id: 'bank', label: 'To a bank', icon: 'mdi-bank-outline' },
  { id: 'phone', label: 'To a phone', icon: 'mdi-cellphone-message' },
]
watch(via, (v) => v === 'phone' ? navigateTo('/cashout') : navigateTo({ path: '/send', query: v === 'bank' ? { via: 'bank' } : {} }, { replace: true }))

const { api } = useAuth()
const { mode, loadMode } = useAppMode()
loadMode()
const { wallet, mainUsdc, balances, loadWallet, loadBalance } = useWallet()

const loading = ref(true)
interface Limits { tier: string; daily: number; monthly: number; dayUsed: number; monthUsed: number; tracked: boolean }
interface Recipient { id: string; label: string; address: string }
const limits = ref<Limits | null>(null)
const recipients = ref<Recipient[]>([])
const saveIt = ref(false)
const saveName = ref('')
const dayLeft = computed(() =>
  limits.value ? Math.max(0, Math.min(limits.value.daily - limits.value.dayUsed, limits.value.monthly - limits.value.monthUsed)) : 0,
)
const isSaved = computed(() => recipients.value.some((r) => r.address.toLowerCase() === to.value.trim().toLowerCase()))
async function loadLimitsAndRecipients() {
  try { limits.value = await api<Limits>('/api/limits') } catch { limits.value = null }
  try { recipients.value = (await api<{ recipients: Recipient[] }>('/api/recipients')).recipients } catch { recipients.value = [] }
}

const to = ref('')
const amount = ref('')
const error = ref('')
const confirmError = ref('')
const confirming = ref(false)
const sending = ref(false)
const result = ref(false)
const sentTo = ref('')
const sentAmount = ref('')
const sentRef = ref('')
const shareOpen = ref(false)
const passkey = usePasskey()
const requestCode = ref('')
const gasSponsored = ref(false)

// One id per transfer attempt. If a request is retried, Circle sees the same
// id and does not send the money twice. It changes when the details change.
const requestId = ref(crypto.randomUUID())

// Which of the user's wallets to send from (a Circle blockchain id).
const from = ref('')
const sources = computed(() => balances.value.filter((b) => b.address))
const selected = computed(
  () => sources.value.find((w) => w.blockchain === from.value) || null,
)
const availableUsdc = computed(() => (selected.value ? selected.value.usdc : mainUsdc.value))

// Start with the main wallet, or the fullest one if the main wallet is empty.
watch(
  sources,
  (list) => {
    if (list.some((w) => w.blockchain === from.value)) return
    const main = wallet.value ? list.find((w) => w.blockchain === wallet.value!.blockchain) : null
    const fullest = [...list].sort((a, b) => Number(b.usdc) - Number(a.usdc))[0]
    from.value = (main && Number(main.usdc) > 0 ? main : fullest || main)?.blockchain || ''
  },
  { immediate: true },
)

watch([to, amount, from], () => {
  requestId.value = crypto.randomUUID()
})

function review() {
  error.value = ''
  const address = to.value.trim()
  const value = amount.value.trim()

  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
    error.value = 'Enter a valid wallet address. It starts with 0x and is 42 characters long.'
    return
  }
  if (wallet.value && address.toLowerCase() === wallet.value.address.toLowerCase()) {
    error.value = 'That is your own wallet address.'
    return
  }
  if (!/^\d+(\.\d{1,6})?$/.test(value) || Number(value) <= 0) {
    error.value = 'Enter an amount greater than 0, with up to 6 decimals.'
    return
  }
  if (Number(value) > Number(availableUsdc.value)) {
    error.value = 'Your balance is too low for this amount.'
    return
  }

  confirmError.value = ''
  confirming.value = true
}

async function send() {
  confirmError.value = ''
  sending.value = true
  try {
    // When the person has a passkey, the phone asks for a fingerprint, face or screen lock.
    const approvalId = await passkey.confirm('send', { to: to.value.trim(), amount: amount.value.trim() })
    await api('/api/transfer', {
      method: 'POST',
      body: {
        to: to.value.trim(),
        amount: amount.value.trim(),
        requestId: requestId.value,
        from: from.value || undefined,
        approvalId: approvalId || undefined,
        requestCode: requestCode.value || undefined,
      },
    })
    sentTo.value = to.value.trim()
    sentAmount.value = amount.value.trim()
    sentRef.value = requestId.value
    if (saveIt.value && saveName.value.trim() && !isSaved.value) {
      // A failed save must never hide that the money was sent.
      api('/api/recipients', { method: 'POST', body: { label: saveName.value.trim(), address: sentTo.value } }).catch(() => undefined)
    }
    loadLimitsAndRecipients()
    confirming.value = false
    result.value = true
    await loadBalance().catch(() => undefined)
  } catch (err: any) {
    confirmError.value = errorText(err)
  } finally {
    sending.value = false
  }
}

function again() {
  saveIt.value = false
  saveName.value = ''
  to.value = ''
  amount.value = ''
  result.value = false
  requestId.value = crypto.randomUUID()
}

onMounted(async () => {
  try {
    await loadWallet()
    await loadBalance()
    loadLimitsAndRecipients()
    // Arrive from the address book with the recipient already filled in.
    const q = useRoute().query.to
    if (typeof q === 'string' && /^0x[a-fA-F0-9]{40}$/.test(q)) to.value = q
    // Arrive from a payment request link with the amount filled in.
    const qa = useRoute().query.amount
    if (typeof qa === 'string' && /^\d+(\.\d{1,6})?$/.test(qa)) amount.value = qa
    const qr = useRoute().query.req
    if (typeof qr === 'string' && /^[A-Z0-9]{8}$/.test(qr)) requestCode.value = qr
    api<{ gasSponsored: boolean }>('/api/security/gas').then((r) => (gasSponsored.value = r.gasSponsored)).catch(() => undefined)
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.mo-limit { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 10px 0 14px; padding: 12px 16px; border-radius: 16px; font-size: 0.9rem; background: rgba(74, 64, 224, 0.08); }
.mo-limit.low { background: rgba(224, 140, 40, 0.14); }
.mo-limit small { display: block; opacity: 0.7; }
.mo-limit-link { flex: none; font-weight: 700; font-size: 0.85rem; text-decoration: none; color: var(--mo-accent-text, #4a40e0); }
.mo-rec { display: flex; gap: 10px; overflow-x: auto; padding: 4px 2px 10px; }
.mo-rec-chip { flex: none; display: flex; align-items: center; gap: 10px; padding: 8px 14px 8px 8px; border: 0; border-radius: 999px; cursor: pointer; font: inherit; font-weight: 700; font-size: 0.88rem; color: inherit; text-align: left; background: rgba(128, 140, 190, 0.14); }
.mo-rec-chip small { display: block; font-weight: 500; font-size: 0.7rem; opacity: 0.65; }
.mo-rec-chip.on { box-shadow: inset 0 0 0 2px var(--mo-accent-text, #4a40e0); }
.mo-rec-chip:focus-visible { outline: 3px solid #5b8cff; outline-offset: 2px; }
.mo-rec-av { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; color: #fff; font-weight: 800; background: linear-gradient(135deg, #ff9a6a, #7a6cff); }
.mo-save { display: flex; align-items: center; gap: 10px; margin-top: 14px; font-size: 0.9rem; cursor: pointer; }
.mo-send-from {
  display: block;
  margin: 8px 0 12px;
}
.mo-send-from span {
  display: block;
  font-size: 0.85rem;
  margin-bottom: 6px;
  opacity: 0.8;
}
.mo-send-from select {
  width: 100%;
  padding: 14px 12px;
  border-radius: 8px;
  border: 1px solid rgba(128, 128, 128, 0.5);
  background: transparent;
  color: inherit;
  font: inherit;
}
.mo-send-from select option {
  color: #111;
}
</style>
