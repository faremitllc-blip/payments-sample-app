<template>
  <div class="fm-wrap fm-app-main">
    <h1 class="fm-page-title">Security</h1>
    <p class="sc-intro">Set your own rules for your money, add a passkey, and choose people who can help you get back in.</p>

    <v-alert v-if="error" type="error" variant="tonal" class="my-4" role="alert">{{ error }}</v-alert>
    <v-alert v-if="o?.setup" type="info" variant="tonal" class="my-4">
      Security settings are coming soon. Please check back shortly.
    </v-alert>
    <p v-if="loading" role="status" class="fm-balance-label">Loading…</p>

    <template v-else-if="o">
      <section class="sc-card sc-score" aria-label="Protection level">
        <div class="sc-score-top">
          <h2>{{ score.done }} of 3 protections on</h2>
          <span class="sc-meter" aria-hidden="true"><i :style="{ width: (score.done / 3) * 100 + '%' }"></i></span>
        </div>
        <ul class="sc-checks">
          <li v-for="c in score.items" :key="c.label" :class="{ ok: c.ok }">
            <v-icon size="20" aria-hidden="true">{{ c.ok ? 'mdi-check-circle' : 'mdi-circle-outline' }}</v-icon>
            <span><b>{{ c.label }}</b> <small>{{ c.ok ? 'On' : c.hint }}</small></span>
          </li>
        </ul>
      </section>

      <!-- Freeze -->
      <section class="sc-card sc-freeze" :class="{ on: o.settings.frozen }">
        <div>
          <h2>{{ o.settings.frozen ? 'Your wallet is frozen' : 'Freeze my wallet' }}</h2>
          <p>{{ o.settings.frozen ? 'Nothing can be sent or cashed out until you turn this off.' : 'One tap blocks every send and cash-out. Use it if your phone is lost or you see something odd.' }}</p>
        </div>
        <v-btn :color="o.settings.frozen ? 'primary' : 'error'" variant="flat" :loading="busy === 'freeze'" @click="save({ frozen: !o.settings.frozen }, 'freeze')">
          {{ o.settings.frozen ? 'Unfreeze' : 'Freeze now' }}
        </v-btn>
      </section>

      <!-- Passkeys -->
      <section class="sc-card">
        <h2>Passkeys</h2>
        <p>A passkey uses your fingerprint, face or screen lock to confirm a payment. Nothing to remember and nothing to type.</p>
        <ul v-if="o.passkeys.length" class="sc-list">
          <li v-for="p in o.passkeys" :key="p.id">
            <span><b>{{ p.label || 'Passkey' }}</b> <small>added {{ day(p.createdAt) }}</small></span>
            <v-btn size="small" variant="text" color="error" :loading="busy === p.id" @click="removePasskey(p.id)">Remove</v-btn>
          </li>
        </ul>
        <p v-else class="sc-muted">No passkey yet. Without one, payments are confirmed only by your sign-in.</p>
        <div v-if="pk.supported.value" class="sc-row">
          <label class="mo-field sc-grow"><span>Name this device</span><input v-model="pkLabel" maxlength="40" placeholder="e.g. My iPhone" /></label>
          <v-btn color="primary" variant="flat" :loading="busy === 'pk'" @click="addPasskey">Add a passkey</v-btn>
        </div>
        <p v-else class="sc-muted">This browser does not support passkeys.</p>
        <label v-if="o.passkeys.length" class="mo-toggle">
          <input type="checkbox" :checked="o.settings.passkeyRequired" @change="save({ passkeyRequired: ($event.target as HTMLInputElement).checked })" />
          <span class="mo-track" aria-hidden="true"></span>
          <span>Ask for my passkey when I send or cash out</span>
        </label>
        <label v-if="o.passkeys.length && o.settings.passkeyRequired" class="mo-field sc-small">
          <span>Only for amounts of at least (USDC, 0 = always)</span>
          <input v-model="over" inputmode="decimal" @change="save({ passkeyOver: over || 0 })" />
        </label>
      </section>

      <!-- Spending limits -->
      <section class="sc-card">
        <h2>Spending limits</h2>
        <p>Your own caps, on top of Mondo’s limits. You can lower them any time. Raising or removing them needs your passkey.</p>
        <div class="sc-row">
          <label class="mo-field sc-grow"><span>Most per transfer (USDC)</span><input v-model="perTx" inputmode="decimal" placeholder="No limit" /></label>
          <label class="mo-field sc-grow"><span>Most per day (USDC)</span><input v-model="daily" inputmode="decimal" placeholder="No limit" /></label>
          <v-btn color="primary" variant="flat" :loading="busy === 'limits'" @click="save({ perTx: perTx || null, daily: daily || null }, 'limits')">Save limits</v-btn>
        </div>
        <label class="mo-toggle">
          <input type="checkbox" :checked="o.settings.trustedOnly" @change="save({ trustedOnly: ($event.target as HTMLInputElement).checked })" />
          <span class="mo-track" aria-hidden="true"></span>
          <span>Only send to saved addresses (a new address waits 24 hours)</span>
        </label>
      </section>

      <!-- Guardians -->
      <section class="sc-card">
        <h2>Guardians</h2>
        <p>If you lose your passkey, two guardians can approve a reset. After a waiting time of 48 hours, your old passkeys are removed and you can add a new one. Guardians can never move your money.</p>
        <ul v-if="o.guardians.length" class="sc-list">
          <li v-for="g in o.guardians" :key="g.id">
            <span><b>{{ g.label || g.email }}</b> <small>{{ g.label ? g.email : '' }}</small>
              <em :class="g.status">{{ g.status === 'active' ? 'Accepted' : 'Waiting for them to accept' }}</em></span>
            <v-btn size="small" variant="text" color="error" @click="guardian('remove', { id: g.id })">Remove</v-btn>
          </li>
        </ul>
        <div class="sc-row">
          <label class="mo-field sc-grow"><span>Guardian’s email (they need a Mondo account)</span><input v-model="gEmail" type="email" autocomplete="off" /></label>
          <label class="mo-field sc-grow"><span>Name (optional)</span><input v-model="gLabel" maxlength="40" /></label>
          <v-btn color="primary" variant="flat" :loading="busy === 'g'" :disabled="!gEmail" @click="guardian('add', { email: gEmail, label: gLabel }, 'g')">Add guardian</v-btn>
        </div>
        <p class="sc-muted">Ask them to open Security in Mondo and accept. You need at least 2 who have accepted.</p>

        <div v-if="o.recovery" class="sc-recovery">
          <b>Recovery in progress</b>
          <p>{{ o.recovery.approvals }} of {{ o.recovery.needed }} guardians approved. Earliest finish: {{ when(o.recovery.notBefore) }}.</p>
          <div class="sc-row">
            <v-btn color="primary" variant="flat" :loading="busy === 'rc'" @click="recovery('complete')">Finish recovery</v-btn>
            <v-btn variant="text" @click="recovery('cancel')">Cancel</v-btn>
          </div>
        </div>
        <v-btn v-else-if="o.passkeys.length || o.guardians.length" variant="outlined" color="primary" :loading="busy === 'rc'" @click="recovery('start')">I lost my passkey</v-btn>
      </section>

      <!-- Being a guardian -->
      <section v-if="o.guardianOf.length || o.toApprove.length" class="sc-card">
        <h2>People who trust you</h2>
        <ul class="sc-list">
          <li v-for="g in o.guardianOf" :key="g.id">
            <span><b>{{ g.ownerEmail }}</b> named you a guardian</span>
            <v-btn v-if="g.status !== 'active'" size="small" variant="flat" color="primary" @click="guardian('accept', { id: g.id })">Accept</v-btn>
            <em v-else class="active">Accepted</em>
          </li>
          <li v-for="r in o.toApprove" :key="r.id">
            <span><b>{{ r.ownerEmail }}</b> asked to reset their passkey. Only approve if you spoke to them yourself.</span>
            <v-btn v-if="!r.approved" size="small" variant="flat" color="primary" @click="guardian('approve', { requestId: r.id })">Approve</v-btn>
            <em v-else class="active">You approved</em>
          </li>
        </ul>
      </section>

      <!-- Gas -->
      <section class="sc-card">
        <h2>Network fees</h2>
        <p v-if="o.gasSponsored">Mondo pays the network fee on your USDC sends, so you never need to hold anything else.</p>
        <p v-else>Network fees are not covered yet. They are switched on once Mondo’s fee sponsorship is set up.</p>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dash', middleware: 'auth' })
useHead({ title: 'Security - Mondo' })

const { api } = useAuth()
const pk = usePasskey()

const o = ref<any>(null)
const loading = ref(true)
const score = computed(() => {
  const x = o.value
  const items = [
    { label: 'Passkey', ok: !!x?.passkeys?.length, hint: 'Add one below to confirm payments with your fingerprint or face.' },
    { label: 'Spending limit', ok: !!(x?.settings?.perTx || x?.settings?.daily), hint: 'Set a most-per-transfer or most-per-day cap.' },
    { label: 'Guardians', ok: (x?.guardians || []).filter((g: any) => g.status === 'accepted').length >= 2, hint: 'Ask two people you trust to accept, so you can get back in.' },
  ]
  return { items, done: items.filter((i) => i.ok).length }
})
const error = ref('')
const busy = ref('')
const pkLabel = ref('')
const perTx = ref('')
const daily = ref('')
const over = ref('')
const gEmail = ref('')
const gLabel = ref('')

const day = (s: string) => new Date(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
const when = (s: string) => new Date(s).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

async function load() {
  try {
    o.value = await api('/api/security/overview')
    perTx.value = o.value.settings.perTx ?? ''
    daily.value = o.value.settings.daily ?? ''
    over.value = String(o.value.settings.passkeyOver || 0)
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

async function guard(name: string, fn: () => Promise<void>) {
  error.value = ''
  busy.value = name
  try {
    await fn()
    await load()
  } catch (err: any) {
    error.value = errorText(err)
  } finally {
    busy.value = ''
  }
}

// Making rules looser needs the passkey. The server says so, and we ask once.
async function save(patch: Record<string, unknown>, name = 'save') {
  await guard(name, async () => {
    try {
      await api('/api/security/settings', { method: 'POST', body: patch })
    } catch (err: any) {
      if (!err?.data?.data?.needsPasskey) throw err
      const approvalId = await pk.confirm('settings')
      await api('/api/security/settings', { method: 'POST', body: { ...patch, approvalId } })
    }
  })
}

const addPasskey = () => guard('pk', async () => { await pk.register(pkLabel.value.trim()); pkLabel.value = '' })
const removePasskey = (id: string) =>
  guard(id, async () => {
    const approvalId = await pk.confirm('settings')
    await api('/api/security/passkey', { method: 'POST', body: { action: 'remove', id, approvalId } })
  })
const guardian = (action: string, body: Record<string, unknown>, name = 'g2') =>
  guard(name, async () => {
    await api('/api/security/guardians', { method: 'POST', body: { action, ...body } })
    if (action === 'add') { gEmail.value = ''; gLabel.value = '' }
  })
const recovery = (action: string) => guard('rc', async () => { await api('/api/security/recovery', { method: 'POST', body: { action } }) })

onMounted(load)
</script>

<style scoped>
.sc-intro { margin: 6px 0 18px; max-width: 60ch; opacity: 0.75; }
.sc-card { display: grid; gap: 12px; padding: 22px; margin-top: 16px; max-width: 760px; border-radius: 24px; background: var(--fm-card, #fff); box-shadow: 0 0 0 1px rgba(128, 140, 190, 0.2), 0 24px 40px -28px rgba(40, 70, 160, 0.4); }
.sc-card h2 { font-family: Outfit, sans-serif; font-size: 1.2rem; margin: 0; }
.sc-card p { margin: 0; opacity: 0.8; }
.sc-muted { font-size: 0.9rem; opacity: 0.65 !important; }
.sc-freeze { grid-template-columns: 1fr auto; align-items: center; }
.sc-freeze.on { background: linear-gradient(135deg, rgba(59, 92, 255, 0.12), rgba(176, 79, 216, 0.12)); }
.sc-list { list-style: none; margin: 0; padding: 0; }
.sc-list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; }
.sc-list li + li { border-top: 1px solid rgba(128, 140, 190, 0.18); }
.sc-list small { opacity: 0.6; margin-left: 4px; }
.sc-list em { display: block; font-style: normal; font-size: 0.82rem; opacity: 0.7; }
.sc-list em.active { color: var(--mo-good, #0a7d4f); opacity: 1; font-weight: 600; }
.sc-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
.sc-grow { flex: 1 1 180px; }
.sc-small { max-width: 320px; }
.sc-card .mo-field input { width: 100%; height: 46px; padding: 0 14px; border-radius: 14px; border: 1px solid rgba(128, 140, 190, 0.45); background: transparent; color: inherit; font: inherit; }
.sc-card .mo-field input:focus-visible { outline: 3px solid var(--mo-accent-text, #4a40e0); outline-offset: 2px; }
.sc-recovery { padding: 14px 16px; border-radius: 18px; background: rgba(74, 64, 224, 0.08); display: grid; gap: 8px; }
@media (max-width: 640px) { .sc-freeze { grid-template-columns: 1fr; } }

.sc-score-top { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.sc-score h2 { margin: 0; }
.sc-meter { flex: 1; min-width: 120px; max-width: 260px; height: 10px; border-radius: 99px; background: rgba(128, 140, 190, 0.25); overflow: hidden; }
.sc-meter i { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #3b5cff, #a548d2); transition: width 0.4s; }
.sc-checks { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 10px; }
.sc-checks li { display: flex; gap: 10px; align-items: flex-start; opacity: 0.85; }
.sc-checks li.ok { opacity: 1; color: var(--mo-good, #0a7d4f); }
.sc-checks small { display: block; opacity: 0.8; color: inherit; font-weight: 400; }
</style>
