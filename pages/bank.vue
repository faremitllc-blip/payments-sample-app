<template>
  <div class="mo-bank">
    <h1 class="fm-page-title">Bank accounts</h1>
    <p class="fm-lede">
      Get US, euro and pound bank details. Money paid in is turned into USDC
      and lands in your Mondo wallet.
    </p>

    <v-alert
      v-if="error"
      type="error"
      variant="tonal"
      class="my-4"
      role="alert"
    >
      {{ error }}
    </v-alert>

    <p
      v-if="!loading && refreshingQuietly"
      role="status"
      class="fm-balance-label mo-muted"
    >
      Updating…
    </p>

    <p v-if="loading" role="status" class="fm-balance-label">Loading…</p>

    <div v-else-if="!configured" class="mo-card mo-empty-card mt-4">
      <h2>Bank accounts are not switched on yet</h2>
      <p class="mo-muted mt-2">
        The site owner needs to finish setting them up. Please check back soon.
      </p>
    </div>

    <div v-else-if="walletLoaded && !wallet && live" class="mo-card mo-empty-card mt-4">
      <h2>Create your wallet first</h2>
      <p class="mo-muted mt-2 mb-4">
        Bank deposits are delivered to your wallet, so you need one before you
        can open an account.
      </p>
      <v-btn to="/wallet" color="primary" variant="flat">Go to my wallet</v-btn>
    </div>

    <template v-else>
      <v-alert
        v-if="!live"
        type="info"
        variant="tonal"
        class="my-4"
      >
        Test mode: no real bank details or money are involved.
      </v-alert>
      <v-alert
        v-else
        type="warning"
        variant="tonal"
        class="my-4"
      >
        These are real bank details. Money paid in is converted to USDC and sent
        to your wallet, and that cannot be undone. Only pay in from accounts in
        your own name unless the details say otherwise.
      </v-alert>

      <v-alert
        v-if="walletLoaded && !live && !wallet"
        type="info"
        variant="tonal"
        class="mb-4"
      >
        You don't have a wallet yet, so test accounts use a placeholder
        destination. Nothing real is sent. Create your wallet later and press
        "Connect my wallet" to point them at it.
      </v-alert>

      <v-alert
        v-if="wallet && hasPlaceholder"
        type="warning"
        variant="tonal"
        class="mb-4"
      >
        <div class="mo-bank-row">
          <span>Your test accounts are not connected to your wallet yet.</span>
          <v-btn
            size="small"
            color="primary"
            variant="flat"
            :loading="busy"
            @click="connect"
          >
            Connect my wallet
          </v-btn>
        </div>
      </v-alert>

      <!-- Step 1: start verification -->
      <section v-if="!status" class="mo-card mo-empty-card mt-4">
        <h2>First, verify who you are</h2>
        <p class="mo-muted mt-2 mb-4">
          Banks require an identity check before giving you account details.
          It is done with our verification partner, so your ID is never stored by
          Mondo.
        </p>
        <v-form class="fm-form" @submit.prevent="start">
          <v-text-field
            v-model="fullName"
            label="Full legal name"
            autocomplete="name"
            maxlength="100"
          />
          <v-radio-group v-model="type" label="This account is for">
            <v-radio label="Me, personally" value="individual" />
            <v-radio label="A business" value="business" />
          </v-radio-group>
          <v-btn
            type="submit"
            color="primary"
            variant="flat"
            size="large"
            :loading="busy"
            :disabled="fullName.trim().length < 2"
          >
            Start verification
          </v-btn>
        </v-form>
      </section>

      <!-- Step 2: finish verification -->
      <section v-else-if="!status.approved" class="mo-card mo-empty-card mt-4">
        <div class="mo-card-head">
          <h2>Finish verification</h2>
          <span class="mo-muted">{{ headline }}</span>
        </div>

        <ol class="mo-bank-steps">
          <li>
            <div>
              <strong>Accept the terms</strong>
              <span class="mo-muted">
                {{ status.tosStatus === 'approved' ? 'Done' : 'Not done yet' }}
              </span>
            </div>
            <v-btn
              v-if="status.tosStatus !== 'approved' && status.tosLink"
              :href="status.tosLink"
              target="_blank"
              rel="noopener"
              variant="outlined"
              color="secondary"
            >
              Open terms
            </v-btn>
          </li>
          <li>
            <div>
              <strong>Verify your identity</strong>
              <span class="mo-muted">{{ kycText }}</span>
            </div>
            <v-btn
              v-if="status.kycStatus !== 'approved' && status.kycStatus !== 'under_review' && status.kycLink"
              to="/verify"
              variant="outlined"
              color="secondary"
            >
              Continue verification
            </v-btn>
          </li>
        </ol>

        <p v-if="status.kycStatus === 'rejected'" class="fm-notice">
          Your verification was not approved. Please contact support.
        </p>

        <div class="mo-bank-row mt-4">
          <v-btn
            color="primary"
            variant="flat"
            :loading="busy"
            @click="check"
          >
            Check my status
          </v-btn>
          <v-btn
            v-if="!live"
            variant="text"
            color="secondary"
            :loading="busy"
            @click="approveTest"
          >
            Approve test verification
          </v-btn>
        </div>
      </section>

      <!-- Step 3: accounts -->
      <template v-else>
        <!-- Account cards: pick one, its details open underneath -->
        <div class="bk-cards" role="tablist" aria-label="Your bank accounts">
          <button
            v-for="item in currencies"
            :key="item.currency"
            type="button"
            role="tab"
            class="bk-card"
            :class="[`bk-${item.currency}`, { sel: selected === item.currency, off: !item.account }]"
            :aria-selected="selected === item.currency"
            @click="selected = item.currency"
          >
            <span class="bk-top">
              <FlagIcon :code="item.info.code" :size="40" />
              <span class="bk-cur"><b>{{ item.info.code }}</b><small>{{ item.info.name }}</small></span>
              <span v-if="selected === item.currency" class="bk-pill">Selected<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
            </span>
            <span class="bk-mid">
              <small>{{ item.account ? 'Account' : 'Account' }}</small>
              <b>{{ item.account ? last4(item.account) : 'Not opened yet' }}</b>
            </span>
            <span class="bk-bot">
              <span><b>{{ item.account ? holder(item.account) : 'Your name' }}</b><small>{{ item.info.how }}</small></span>
              <span class="bk-partner">{{ partner }}</span>
            </span>
          </button>
        </div>

        <div v-for="item in currencies.filter((c) => c.currency === selected)" :key="item.currency" class="bk-sheet">
          <div class="bk-head">
            <FlagIcon :code="item.info.code" :size="44" />
            <div>
              <h2>{{ item.info.code }} account</h2>
              <p>{{ item.info.name }} · {{ item.info.how }}</p>
            </div>
            <v-btn
              v-if="item.account"
              class="ml-auto"
              size="small"
              variant="tonal"
              color="primary"
              :prepend-icon="copiedKey === item.currency + 'all' ? 'mdi-check' : 'mdi-content-copy'"
              @click="copyRow(item.currency + 'all', allText(item.account))"
            >
              {{ copiedKey === item.currency + 'all' ? 'Copied' : 'Copy all' }}
            </v-btn>
          </div>

          <template v-if="item.account">
            <dl class="bk-rows">
              <div v-for="row in rows(item.account)" :key="row.key" class="bk-row">
                <dt>{{ row.label }}</dt>
                <dd>
                  <span>{{ row.value }}</span>
                  <button
                    v-if="row.copyable"
                    type="button"
                    class="bk-copy"
                    :class="{ done: copiedKey === item.currency + row.key }"
                    :aria-label="`Copy ${row.label}`"
                    @click="copyRow(item.currency + row.key, row.value)"
                  >
                    <v-icon size="16">{{ copiedKey === item.currency + row.key ? 'mdi-check' : 'mdi-content-copy' }}</v-icon>
                  </button>
                </dd>
              </div>
            </dl>
            <p class="bk-note">
              <template v-if="item.account.placeholder">
                Test account. Not connected to a wallet yet.
              </template>
              <template v-else>
                {{ item.info.name }} sent here are converted to USDC and delivered to your Mondo wallet.
              </template>
            </p>
            <p v-if="item.info.note" class="bk-note">{{ item.info.note }}</p>
            <div v-if="!live" class="mo-bank-row mt-3">
              <v-btn
                size="small"
                variant="tonal"
                color="secondary"
                :loading="busyCurrency === item.currency"
                @click="fakeDeposit(item.currency)"
              >
                Simulate a 100 {{ item.info.code }} deposit
              </v-btn>
            </div>
          </template>

          <template v-else>
            <p class="bk-note">Get {{ item.info.name }} bank details of your own.</p>
            <p v-if="item.info.note" class="bk-note">{{ item.info.note }}</p>
            <v-alert
              v-if="item.approval === 'missing'"
              type="warning"
              variant="tonal"
              class="my-3"
            >
              {{ item.info.code }} accounts are not enabled on your profile yet.
              <template v-if="item.currency === 'eur'">
                Euro accounts need a proof of address.
              </template>
              <template v-else>
                Please contact support and we will look into it.
              </template>
            </v-alert>
            <v-btn
              v-if="item.approval === 'missing' && item.currency === 'eur'"
              color="primary"
              variant="flat"
              :loading="busyCurrency === 'eur'"
              @click="euroVerification"
            >
              Complete euro verification
            </v-btn>
            <v-btn
              v-else
              color="primary"
              variant="flat"
              size="large"
              class="mt-3"
              :disabled="item.approval === 'missing'"
              :loading="busyCurrency === item.currency"
              @click="open(item.currency)"
            >
              Open {{ item.info.code }} account
            </v-btn>
          </template>

          <p class="bk-by">In partnership with <b>{{ partner }}</b></p>
        </div>

        <section v-if="deposits.length > 0" class="mo-card mt-5">
          <div class="mo-card-head">
            <h2>Recent deposits</h2>
          </div>
          <div class="fm-list">
            <div v-for="d in deposits" :key="d.id" class="fm-list-item">
              <div class="fm-who">
                <strong>{{ d.currency.toUpperCase() }} deposit</strong>
                <span>{{ formatDate(d.date) }} · {{ d.type.replace(/_/g, ' ') }}</span>
              </div>
              <span class="fm-amount-in">{{ d.amount }} {{ d.currency.toUpperCase() }}</span>
            </div>
          </div>
        </section>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { errorText } from '~/composables/useAuth'
import { formatDate, useWallet } from '~/composables/useWallet'
import {
  CURRENCY_INFO,
  depositRows,
  endorsementState,
  kycHeadline,
  BANK_PARTNER,
  type BankCurrency,
} from '~/utils/bank'

definePageMeta({ layout: 'dash', middleware: 'auth' })
useHead({ title: 'Bank accounts' })

const { wallet, walletLoaded, loadWallet } = useWallet()
const {
  configured,
  live,
  status,
  accounts,
  deposits,
  loaded,
  restore,
  load,
  loadDeposits,
  startVerification,
  openAccount,
  connectWallet,
  euroVerificationLink,
  simulateApproval,
  simulateDeposit,
} = useBank()

// Show the last known details at once (from this session or this device) and
// refresh them in the background. "Loading" only shows when there is nothing yet.
const hadSaved = restore()
const loading = ref(!hadSaved)
const refreshingQuietly = ref(hadSaved)
const busy = ref(false)
const busyCurrency = ref('')
const error = ref('')
const fullName = ref('')
const type = ref<'individual' | 'business'>('individual')
const copiedKey = ref('')
const partner = BANK_PARTNER
const selected = ref<BankCurrency>('usd')

function plain(account: { instructions: Record<string, unknown> }) {
  return depositRows(account.instructions)
}
function last4(account: { instructions: Record<string, unknown> }) {
  const row = plain(account).find((r) => ['bank_account_number', 'account_number', 'iban'].includes(r.key))
  const digits = (row?.value || '').replace(/\s+/g, '')
  return digits ? '•••• ' + digits.slice(-4) : '•••• ••••'
}
function holder(account: { instructions: Record<string, unknown> }) {
  const row = plain(account).find((r) => ['account_holder_name', 'bank_beneficiary_name'].includes(r.key))
  return row?.value || 'Your name'
}
function allText(account: { instructions: Record<string, unknown> }) {
  return plain(account).filter((r) => r.copyable).map((r) => `${r.label}: ${r.value}`).join('\n')
}

const headline = computed(() =>
  status.value
    ? kycHeadline(status.value.kycStatus, status.value.tosStatus, status.value.approved)
    : '',
)

const kycText = computed(() => {
  switch (status.value?.kycStatus) {
    case 'approved':
      return 'Done'
    case 'under_review':
      return 'Being reviewed. This can take a little while.'
    case 'incomplete':
      return 'Some details are missing. Open it to finish.'
    case 'rejected':
      return 'Not approved'
    default:
      return 'Not done yet'
  }
})

const currencies = computed(() =>
  (['usd', 'eur', 'gbp'] as BankCurrency[]).map((currency) => ({
    currency,
    info: CURRENCY_INFO[currency],
    account: accounts.value.find((a) => a.currency === currency) || null,
    approval: endorsementState(status.value?.endorsements, currency),
  })),
)

async function euroVerification() {
  error.value = ''
  busyCurrency.value = 'eur'
  try {
    window.location.href = await euroVerificationLink()
  } catch (err: any) {
    error.value = errorText(err)
    busyCurrency.value = ''
  }
}

function rows(account: { instructions: Record<string, unknown> }) {
  return depositRows(account.instructions)
}

async function run(task: () => Promise<void>) {
  error.value = ''
  busy.value = true
  try {
    await task()
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    busy.value = false
  }
}

const start = () => run(() => startVerification(fullName.value.trim(), type.value))
const check = () => run(load)
const approveTest = () => run(simulateApproval)
const connect = () => run(connectWallet)
const hasPlaceholder = computed(() =>
  accounts.value.some((a) => a.placeholder),
)

async function open(currency: BankCurrency) {
  error.value = ''
  busyCurrency.value = currency
  try {
    await openAccount(currency)
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    busyCurrency.value = ''
  }
}

async function fakeDeposit(currency: BankCurrency) {
  error.value = ''
  busyCurrency.value = currency
  try {
    await simulateDeposit(currency, '100')
    await loadDeposits()
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    busyCurrency.value = ''
  }
}

async function copyRow(key: string, value: string) {
  try {
    await navigator.clipboard.writeText(value)
    copiedKey.value = key
    setTimeout(() => {
      if (copiedKey.value === key) {
        copiedKey.value = ''
      }
    }, 1800)
  } catch {
    // Clipboard can be blocked. The value is still on screen to copy by hand.
  }
}

onMounted(async () => {
  try {
    const wallets = loadWallet()
    await load()
    loading.value = false
    const firstOpen = accounts.value[0]?.currency as BankCurrency | undefined
    if (firstOpen) selected.value = firstOpen
    // The history is not needed to show the details, so it loads after them.
    if (status.value?.approved) {
      loadDeposits().catch(() => undefined)
    }
    await wallets
  } catch (err: any) {
    // With saved details on screen, a failed refresh must not hide them.
    error.value = errorText(err)
  } finally {
    loading.value = false
    refreshingQuietly.value = false
  }
})
</script>

<style scoped>
.bk-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-top: 18px; padding: 8px 4px 18px; }
.bk-card { position: relative; display: grid; grid-template-rows: auto 1fr auto; min-height: 210px; padding: 18px 18px 0; border: 0; border-radius: 26px; overflow: hidden; text-align: left; cursor: pointer; color: #fff; font: inherit; isolation: isolate;
  background: var(--g); box-shadow: 0 22px 36px -18px var(--sh), 0 2px 6px rgba(12, 20, 69, 0.12); transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.3, 1), box-shadow 0.35s; }
.bk-card::before { content: ''; position: absolute; inset: 0; z-index: -1; background: radial-gradient(180px 120px at 85% 0%, rgba(255, 255, 255, 0.35), transparent 70%); }
.bk-card::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 46%; z-index: -1; background: #0d1020; clip-path: polygon(0 34%, 100% 0, 100% 100%, 0 100%); }
.bk-card:hover { transform: translateY(-4px); }
.bk-card.sel { transform: translateY(-6px); box-shadow: 0 30px 44px -18px var(--sh), 0 0 0 3px rgba(255, 255, 255, 0.9), 0 0 0 5px var(--ring); }
.bk-card:focus-visible { outline: 3px solid #5b8cff; outline-offset: 4px; }
.bk-card.off { filter: saturate(0.7); }
.bk-usd { --g: linear-gradient(135deg, #5b3fe0, #3b6bff 55%, #4aa8ff); --sh: rgba(59, 80, 230, 0.6); --ring: #3b6bff; }
.bk-eur { --g: linear-gradient(135deg, #0a2a8f, #1f5bff 55%, #36d1dc); --sh: rgba(20, 70, 200, 0.6); --ring: #1f5bff; }
.bk-gbp { --g: linear-gradient(135deg, #c2255c, #8f3fe0 55%, #5b6bff); --sh: rgba(150, 50, 200, 0.6); --ring: #8f3fe0; }
.bk-top { display: flex; align-items: center; gap: 12px; }
.bk-cur { display: grid; line-height: 1.15; } .bk-cur b { font: 800 1.15rem 'Outfit', sans-serif; } .bk-cur small { font-size: 0.75rem; opacity: 0.85; }
.bk-pill { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px; font-weight: 700; font-size: 0.72rem; background: #0d1020; }
.bk-pill svg { width: 12px; height: 12px; fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.bk-mid { align-self: center; display: grid; gap: 2px; } .bk-mid small { font-size: 0.72rem; opacity: 0.85; } .bk-mid b { font: 800 1.9rem/1.1 'Outfit', sans-serif; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.bk-bot { display: flex; justify-content: space-between; align-items: flex-end; gap: 10px; padding: 0 0 16px; }
.bk-bot > span:first-child { display: grid; line-height: 1.25; } .bk-bot b { font-size: 0.88rem; } .bk-bot small { font-size: 0.72rem; opacity: 0.75; }
.bk-partner { font-weight: 700; font-size: 0.68rem; text-align: right; max-width: 11ch; opacity: 0.9; }

.bk-sheet { margin-top: 6px; padding: 24px; border-radius: 28px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(12, 20, 69, 0.07), 0 24px 40px -24px rgba(40, 70, 160, 0.35); }
.bk-head { display: flex; align-items: center; gap: 14px; margin-bottom: 8px; } .bk-head h2 { margin: 0; font: 800 1.3rem 'Outfit', sans-serif; } .bk-head p { margin: 2px 0 0; font-size: 0.85rem; opacity: 0.65; }
.bk-rows { margin: 0; }
.bk-row { display: grid; grid-template-columns: minmax(110px, 1fr) 2fr; gap: 12px; align-items: center; padding: 14px 0; border-top: 1px solid rgba(128, 140, 190, 0.2); }
.bk-row:first-child { border-top: 0; }
.bk-row dt { font-size: 0.82rem; opacity: 0.65; }
.bk-row dd { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0; font-weight: 700; font-variant-numeric: tabular-nums; word-break: break-word; }
.bk-copy { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border: 0; border-radius: 50%; cursor: pointer; color: #4a40e0; background: rgba(74, 64, 224, 0.1); transition: background 0.2s, color 0.2s; }
.bk-copy:hover { background: rgba(74, 64, 224, 0.18); } .bk-copy.done { color: #fff; background: #2ebe6e; } .bk-copy:focus-visible { outline: 3px solid #5b8cff; outline-offset: 2px; }
.bk-note { margin: 14px 0 0; font-size: 0.88rem; line-height: 1.5; opacity: 0.75; }
.bk-by { margin: 20px 0 0; padding-top: 14px; border-top: 1px solid rgba(128, 140, 190, 0.2); font-size: 0.8rem; opacity: 0.7; }
@media (max-width: 899px) {
  .bk-cards { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: 82%; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 24px; }
  .bk-card { scroll-snap-align: center; }
  .bk-row { grid-template-columns: 1fr; gap: 2px; }
}
@media (prefers-reduced-motion: reduce) { .bk-card { transition: none; } }
</style>
