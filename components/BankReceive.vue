<template>
  <div class="br">
    <p class="br-intro">Share these bank details to get paid in dollars or euros. What arrives is turned into USDC and lands in your Mondo wallet.</p>

    <p v-if="loading" role="status" class="fm-balance-label">Loading…</p>
    <v-alert v-else-if="error" type="error" variant="tonal" role="alert">{{ error }}</v-alert>

    <div v-else-if="!configured" class="br-card">
      <h2>Bank details are coming soon</h2>
      <p>US dollar and euro bank details will appear here.</p>
    </div>

    <template v-else>
      <section v-for="a in shown" :key="a.currency" class="br-card" :aria-label="`${CURRENCY_INFO[a.currency].name} bank details`">
        <div class="br-head">
          <h2>{{ CURRENCY_INFO[a.currency].name }}</h2>
          <span class="br-pill">{{ CURRENCY_INFO[a.currency].how }}</span>
        </div>
        <dl class="br-rows">
          <div v-for="row in depositRows(a.instructions)" :key="row.key" class="br-row">
            <dt>{{ row.label }}</dt>
            <dd>
              <span>{{ row.value }}</span>
              <button v-if="row.copyable" type="button" class="br-copy" :aria-label="`Copy ${row.label}`" @click="copyRow(a.currency + row.key, row.value)">
                <v-icon size="16">{{ copiedKey === a.currency + row.key ? 'mdi-check' : 'mdi-content-copy' }}</v-icon>
              </button>
            </dd>
          </div>
        </dl>
        <p v-if="a.placeholder" class="br-note">Test account. Not connected to a wallet yet.</p>
        <p v-if="CURRENCY_INFO[a.currency].note" class="br-note">{{ CURRENCY_INFO[a.currency].note }}</p>
      </section>

      <section v-if="!shown.length" class="br-card">
        <h2>Get your own bank details</h2>
        <p>Open a US dollar or euro account in a minute. You will need to finish an identity check first.</p>
        <v-btn to="/bank" color="primary" variant="flat">Open a bank account</v-btn>
      </section>
      <p v-else class="br-more">Need another currency, or want to see deposits? <NuxtLink to="/bank">Manage bank accounts</NuxtLink></p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { CURRENCY_INFO, depositRows } from '~/utils/bank'

const { configured, accounts, restore, load } = useBank()
const { say } = useToast()
const hadSaved = restore()
const loading = ref(!hadSaved)
const error = ref('')
const copiedKey = ref('')
const shown = computed(() => accounts.value.filter((a) => depositRows(a.instructions).length > 0))

async function copyRow(key: string, value: string) {
  try {
    await navigator.clipboard.writeText(value)
    copiedKey.value = key
    say('Copied')
    setTimeout(() => (copiedKey.value = ''), 1800)
  } catch {
    /* clipboard not available */
  }
}

onMounted(async () => {
  try {
    await load()
  } catch (err: any) {
    if (!hadSaved) error.value = errorText(err)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.br-intro { margin: 6px 0 16px; max-width: 64ch; opacity: 0.78; }
.br-card { display: grid; gap: 12px; padding: 22px; margin-top: 14px; max-width: 680px; border-radius: 24px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); }
.br-card h2 { margin: 0; font-family: Outfit, sans-serif; font-size: 1.2rem; }
.br-card p { margin: 0; }
.br-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.br-pill { font-size: 0.8rem; font-weight: 600; padding: 4px 10px; border-radius: 99px; background: rgba(128, 140, 190, 0.22); }
.br-rows { margin: 0; display: grid; }
.br-row { display: flex; justify-content: space-between; gap: 16px; padding: 10px 0; border-top: 1px solid rgba(128, 140, 190, 0.2); }
.br-row:first-child { border-top: 0; }
.br-row dt { opacity: 0.7; font-size: 0.9rem; flex: none; }
.br-row dd { margin: 0; display: flex; align-items: center; gap: 8px; text-align: right; font-weight: 600; word-break: break-word; min-width: 0; }
.br-copy { display: grid; place-items: center; width: 40px; height: 40px; flex: none; border: 0; border-radius: 50%; background: rgba(128, 140, 190, 0.2); color: inherit; cursor: pointer; }
.br-copy:focus-visible { outline: 3px solid var(--mo-accent-text, #4a40e0); outline-offset: 2px; }
.br-note { font-size: 0.86rem; opacity: 0.72; }
.br-more { margin: 16px 4px; font-size: 0.92rem; }
.br-more a { color: var(--mo-accent-text, #4a40e0); font-weight: 600; }
</style>
