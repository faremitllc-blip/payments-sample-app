<template>
  <section ref="root" class="rf" aria-labelledby="rf-title">
    <header class="rf-head">
      <p class="rf-kicker">How money moves</p>
      <h2 id="rf-title">From any bank rail, to any other.</h2>
      <p class="rf-lede">
        Money arrives over a local payment rail, settles as USDC, and leaves as a different currency over the rail people there actually use.
      </p>
    </header>

    <!-- The moving picture is decoration; this sentence carries the meaning for screen readers. -->
    <p class="rf-sr">
      Example: a payment arrives by {{ inn.rail }} as {{ inn.cur }}, is held as USDC, and is paid out as {{ out.cur }} over {{ out.rail }}.
    </p>

    <div class="rf-stage" aria-hidden="true">
      <div class="rf-zones">
        <span>Money in</span>
        <span>Settles as</span>
        <span>Money out</span>
      </div>

      <div class="rf-row">
        <div class="rf-node rf-rail" :class="{ lit: stage >= 0 }">
          <small>Payment rail</small>
          <Transition name="rf-swap" mode="out-in"><b :key="inn.rail">{{ inn.rail }}</b></Transition>
          <Transition name="rf-swap" mode="out-in"><em :key="inn.region">{{ inn.region }}</em></Transition>
        </div>

        <span class="rf-arrow" :class="{ fire: stage === 1 }"><i /></span>

        <div class="rf-node rf-cur" :class="{ lit: stage >= 1 }">
          <small>Received</small>
          <Transition name="rf-swap" mode="out-in"><b :key="inn.cur">{{ inn.cur }}</b></Transition>
          <Transition name="rf-swap" mode="out-in"><em :key="inn.name">{{ inn.name }}</em></Transition>
        </div>

        <span class="rf-arrow" :class="{ fire: stage === 2 }"><i /></span>

        <div class="rf-node rf-usdc" :class="{ lit: stage >= 2 }">
          <small>Stablecoin</small>
          <b>USDC</b>
          <em>onchain settlement</em>
        </div>

        <span class="rf-arrow" :class="{ fire: stage === 3 }"><i /></span>

        <div class="rf-node rf-cur" :class="{ lit: stage >= 3 }">
          <small>Paid out</small>
          <Transition name="rf-swap" mode="out-in"><b :key="out.cur + out.rail">{{ out.cur }}</b></Transition>
          <Transition name="rf-swap" mode="out-in"><em :key="out.name">{{ out.name }}</em></Transition>
        </div>

        <span class="rf-arrow" :class="{ fire: stage === 4 }"><i /></span>

        <div class="rf-node rf-rail" :class="{ lit: stage >= 4 }">
          <small>Payout rail</small>
          <Transition name="rf-swap" mode="out-in"><b :key="out.rail">{{ out.rail }}</b></Transition>
          <Transition name="rf-swap" mode="out-in"><em :key="out.region">{{ out.region }}</em></Transition>
        </div>
      </div>

      <button
        type="button"
        class="rf-pause"
        :aria-pressed="paused"
        :aria-label="paused ? 'Play payment rails animation' : 'Pause payment rails animation'"
        :title="paused ? 'Play' : 'Pause'"
        @click="paused = !paused"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor">
          <path v-if="paused" d="M8 5v14l11-7z" />
          <path v-else d="M6 5h4v14H6zM14 5h4v14h-4z" />
        </svg>
      </button>
    </div>

    <p class="rf-fine">
      An illustration of how a payment can travel. Which rails and currencies you can use depends on your country and on identity checks.
    </p>
  </section>
</template>

<script setup lang="ts">
interface Rail { rail: string; region: string; cur: string; name: string }

// Bank rails money can arrive on, with the currency each one carries.
const IN: Rail[] = [
  { rail: 'SWIFT', region: 'Worldwide', cur: 'USD', name: 'US dollar' },
  { rail: 'SEPA', region: 'Eurozone', cur: 'EUR', name: 'Euro' },
  { rail: 'ACH', region: 'United States', cur: 'USD', name: 'US dollar' },
  { rail: 'UK Faster Payments', region: 'United Kingdom', cur: 'GBP', name: 'Pound sterling' },
  { rail: 'FedNow', region: 'United States', cur: 'USD', name: 'US dollar' },
  { rail: 'UPI', region: 'India', cur: 'INR', name: 'Indian rupee' },
  { rail: 'RTP', region: 'United States', cur: 'USD', name: 'US dollar' },
  { rail: 'Pix', region: 'Brazil', cur: 'BRL', name: 'Brazilian real' },
  { rail: 'Fedwire', region: 'United States', cur: 'USD', name: 'US dollar' },
  { rail: 'CHAPS', region: 'United Kingdom', cur: 'GBP', name: 'Pound sterling' },
  { rail: 'Interac e-Transfer', region: 'Canada', cur: 'CAD', name: 'Canadian dollar' },
  { rail: 'Bacs', region: 'United Kingdom', cur: 'GBP', name: 'Pound sterling' },
  { rail: 'IMPS', region: 'India', cur: 'INR', name: 'Indian rupee' },
]

// Rails money can be paid out on, with the currency each one pays.
const OUT: Rail[] = [
  { rail: 'NPP / Osko', region: 'Australia', cur: 'AUD', name: 'Australian dollar' },
  { rail: 'SEPA', region: 'Eurozone', cur: 'EUR', name: 'Euro' },
  { rail: 'Zengin', region: 'Japan', cur: 'JPY', name: 'Japanese yen' },
  { rail: 'Pix', region: 'Brazil', cur: 'BRL', name: 'Brazilian real' },
  { rail: 'CNAPS / CIPS', region: 'China', cur: 'CNY', name: 'Chinese yuan' },
  { rail: 'UK Faster Payments', region: 'United Kingdom', cur: 'GBP', name: 'Pound sterling' },
  { rail: 'RIX / RIX-INST', region: 'Sweden', cur: 'SEK', name: 'Swedish krona' },
  { rail: 'UPI', region: 'India', cur: 'INR', name: 'Indian rupee' },
  { rail: 'Swish', region: 'Sweden', cur: 'SEK', name: 'Swedish krona' },
  { rail: 'Interac e-Transfer', region: 'Canada', cur: 'CAD', name: 'Canadian dollar' },
  { rail: 'Fedwire', region: 'United States', cur: 'USD', name: 'US dollar' },
  { rail: 'IMPS', region: 'India', cur: 'INR', name: 'Indian rupee' },
]

const root = ref<HTMLElement | null>(null)
const round = ref(0)
const stage = ref(0)            // 0..4: how far the payment has travelled in this round
const paused = ref(false)
const PAUSE_KEY = 'mondo-rails-paused'

// A different pair every round: the two lists move at different speeds, so the combinations keep changing.
const inn = computed(() => IN[round.value % IN.length])
const out = computed(() => {
  const o = OUT[(round.value * 5 + 2) % OUT.length]
  return o.cur === inn.value.cur && o.rail === inn.value.rail ? OUT[(round.value * 5 + 3) % OUT.length] : o
})

let timer: ReturnType<typeof setInterval> | null = null
let onScreen = false
let io: IntersectionObserver | null = null
let phase = 0
const STEP = 520        // ms between stages
const HOLD = 5          // extra beats the finished picture stays before the next round

function tick() {
  if (paused.value || !onScreen || document.hidden) return
  phase++
  if (phase <= 4) stage.value = phase
  else if (phase >= 5 + HOLD) { phase = 0; stage.value = 0; round.value++ }
}

onMounted(() => {
  let stored: string | null = null
  try { stored = localStorage.getItem(PAUSE_KEY) } catch { /* private window */ }
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  paused.value = stored !== null ? stored === '1' : !!reduce
  if (paused.value) { stage.value = 4 }   // a calm, complete picture instead of motion
  io = new IntersectionObserver((es) => { onScreen = es.some((e) => e.isIntersecting) }, { threshold: 0.25 })
  if (root.value) io.observe(root.value)
  timer = setInterval(tick, STEP)
})
watch(paused, (v) => {
  try { localStorage.setItem(PAUSE_KEY, v ? '1' : '0') } catch { /* ignore */ }
  if (v) stage.value = 4
})
onBeforeUnmount(() => { if (timer) clearInterval(timer); io?.disconnect() })
</script>

<style scoped>
.rf { padding: 56px 0 8px; --rf-ink: #0c1445; --rf-sub: #55608a; --rf-line: rgba(12, 20, 69, 0.28); --rf-rail-bg: rgba(255, 255, 255, 0.72); --rf-rail-bd: rgba(12, 20, 69, 0.12); --rf-cur-bg: linear-gradient(180deg, #a9e1f7, #86d0f2); --rf-cur-bd: rgba(40, 140, 210, 0.35); --rf-usdc-bg: linear-gradient(180deg, #5aa8ff, #2f6be0); --rf-stage-bg: linear-gradient(120deg, #d9f3ee 0%, #cfe9f3 55%, #c6e0f7 100%); }
html[data-mo-theme='dark'] .rf { --rf-ink: #f1f4ff; --rf-sub: #a3aed8; --rf-line: rgba(190, 210, 255, 0.35); --rf-rail-bg: rgba(255, 255, 255, 0.07); --rf-rail-bd: rgba(255, 255, 255, 0.16); --rf-cur-bg: linear-gradient(180deg, #2a6f9a, #1d507c); --rf-cur-bd: rgba(120, 200, 255, 0.4); --rf-usdc-bg: linear-gradient(180deg, #3f86ff, #1f4fc4); --rf-stage-bg: linear-gradient(120deg, #0f2236 0%, #11213f 55%, #171c45 100%); }

.rf-head { text-align: center; max-width: 720px; margin: 0 auto 28px; }
.rf-kicker { font-size: 0.72rem; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #e2683c; margin: 0 0 8px; }
.rf-head h2 { font-size: clamp(1.6rem, 3.4vw, 2.4rem); line-height: 1.15; margin: 0 0 12px; color: var(--rf-ink); }
.rf-lede { margin: 0; color: var(--rf-sub); font-size: 1.02rem; line-height: 1.55; }
.rf-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.rf-stage { position: relative; border-radius: 22px; padding: 26px clamp(14px, 3vw, 34px) 30px; background: var(--rf-stage-bg); border: 1px solid var(--rf-rail-bd); overflow: hidden; }
.rf-zones { display: grid; grid-template-columns: 2fr 1fr 2fr; margin-bottom: 18px; }
.rf-zones span { text-align: center; font: 700 0.7rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.18em; text-transform: uppercase; color: var(--rf-sub); position: relative; padding: 4px 0; }
.rf-zones span + span::before { content: ''; position: absolute; left: 0; top: -6px; bottom: -6px; border-left: 1px dotted var(--rf-line); }

.rf-row { display: flex; align-items: stretch; gap: 0; }
.rf-node {
  flex: 1 1 0; min-width: 0; min-height: 104px; border-radius: 14px; padding: 12px 10px; text-align: center; color: var(--rf-ink);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
  background: var(--rf-rail-bg); border: 1px solid var(--rf-rail-bd); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
  opacity: 0.55; transform: scale(0.97); transition: opacity 0.45s ease-out, transform 0.45s ease-out, box-shadow 0.45s ease-out;
}
.rf-node.lit { opacity: 1; transform: none; box-shadow: 0 10px 28px rgba(30, 80, 160, 0.2); }
.rf-cur { background: var(--rf-cur-bg); border-color: var(--rf-cur-bd); }
.rf-usdc { background: var(--rf-usdc-bg); border-color: rgba(255, 255, 255, 0.35); color: #fff; }
.rf-node.rf-usdc small, .rf-node.rf-usdc em { color: rgba(255, 255, 255, 0.92); }
.rf-node small { font: 700 0.62rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.14em; text-transform: uppercase; color: var(--rf-sub); }
.rf-node b { font-size: clamp(0.95rem, 1.7vw, 1.3rem); font-weight: 700; line-height: 1.15; overflow-wrap: anywhere; }
.rf-node em { font-size: 0.74rem; font-style: italic; color: var(--rf-sub); line-height: 1.2; }

/* Text change: the old word leaves quickly (ease-in), the new one arrives a little slower (ease-out). */
.rf-swap-enter-active { transition: opacity 0.32s cubic-bezier(0.2, 0.8, 0.3, 1), transform 0.32s cubic-bezier(0.2, 0.8, 0.3, 1); }
.rf-swap-leave-active { transition: opacity 0.18s cubic-bezier(0.5, 0, 0.9, 0.6), transform 0.18s cubic-bezier(0.5, 0, 0.9, 0.6); }
.rf-swap-enter-from { opacity: 0; transform: translateY(8px); }
.rf-swap-leave-to { opacity: 0; transform: translateY(-8px); }

.rf-arrow { flex: 0 0 clamp(26px, 4vw, 56px); position: relative; align-self: center; height: 10px; }
.rf-arrow::before { content: ''; position: absolute; left: 4px; right: 8px; top: 50%; border-top: 2px dotted var(--rf-line); }
.rf-arrow::after { content: ''; position: absolute; right: 3px; top: 50%; width: 7px; height: 7px; border-top: 2px solid var(--rf-line); border-right: 2px solid var(--rf-line); transform: translateY(-50%) rotate(45deg); }
.rf-arrow i { position: absolute; left: 0; top: 50%; width: 9px; height: 9px; margin-top: -4.5px; border-radius: 50%; background: #2f7bff; box-shadow: 0 0 12px 3px rgba(47, 123, 255, 0.6); opacity: 0; }
.rf-arrow.fire i { animation: rf-dot 0.5s ease-out both; }
@keyframes rf-dot { 0% { opacity: 1; left: 0; } 85% { opacity: 1; } 100% { opacity: 0; left: calc(100% - 9px); } }

.rf-pause {
  position: absolute; right: 10px; top: 8px; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; cursor: pointer;
  color: var(--rf-ink); background: var(--rf-rail-bg); border: 1px solid var(--rf-rail-bd); transition: transform 0.2s, background 0.2s;
}
.rf-pause:hover { transform: scale(1.08); }
.rf-pause:focus-visible { outline: 3px solid #5b8cff; outline-offset: 3px; }
.rf-fine { margin: 14px auto 0; max-width: 640px; text-align: center; font-size: 0.78rem; color: var(--rf-sub); line-height: 1.5; }

/* Phones: the picture runs top to bottom. */
@media (max-width: 760px) {
  .rf-zones { display: none; }
  .rf-row { flex-direction: column; align-items: stretch; }
  .rf-node { min-height: 82px; flex: none; }
  .rf-arrow { flex: none; width: 10px; height: 30px; align-self: center; }
  .rf-arrow::before { left: 50%; right: auto; top: 3px; bottom: 9px; border-top: 0; border-left: 2px dotted var(--rf-line); }
  .rf-arrow::after { right: auto; left: 50%; top: auto; bottom: 3px; transform: translateX(-50%) rotate(135deg); }
  .rf-arrow i { left: 50%; top: 0; margin: 0 0 0 -4.5px; }
  @keyframes rf-dot { 0% { opacity: 1; top: 0; } 85% { opacity: 1; } 100% { opacity: 0; top: calc(100% - 9px); } }
}
@media (prefers-reduced-motion: reduce) {
  .rf-node, .rf-swap-enter-active, .rf-swap-leave-active { transition: none; }
  .rf-arrow.fire i { animation: none; }
}
</style>
