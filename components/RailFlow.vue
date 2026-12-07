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

    <div class="rf-stage" aria-hidden="true" :data-stage="stage">
      <div class="rf-zones">
        <span>Money in</span>
        <span>Settles as</span>
        <span>Money out</span>
      </div>

      <div class="rf-row">
        <!-- 1. the rail money arrives on -->
        <div class="rf-node rf-rail" :class="{ lit: stage >= 0, now: stage === 0 }">
          <span class="rf-ico"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10 12 4l9 6" /><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" /><path d="M3 20h18" /></svg></span>
          <small>Payment rail</small>
          <Transition name="rf-swap" mode="out-in"><b :key="inn.rail">{{ inn.rail }}</b></Transition>
          <Transition name="rf-swap" mode="out-in"><em :key="inn.region">{{ inn.region }}</em></Transition>
        </div>

        <span class="rf-link" :class="{ done: stage >= 1, go: stage === 1 }"><i /></span>

        <!-- 2. the currency received -->
        <div class="rf-node rf-cur" :class="{ lit: stage >= 1, now: stage === 1 }">
          <Transition name="rf-coin" mode="out-in"><span class="rf-ico rf-sym" :key="inn.cur">{{ sym(inn.cur) }}</span></Transition>
          <small>Received</small>
          <Transition name="rf-swap" mode="out-in"><b :key="inn.cur">{{ inn.cur }}</b></Transition>
          <Transition name="rf-swap" mode="out-in"><em :key="inn.name">{{ inn.name }}</em></Transition>
        </div>

        <span class="rf-link" :class="{ done: stage >= 2, go: stage === 2 }"><i /></span>

        <!-- 3. USDC in the middle -->
        <div class="rf-node rf-usdc" :class="{ lit: stage >= 2, now: stage === 2 }">
          <span class="rf-ico rf-sym rf-usdc-coin">$</span>
          <small>Stablecoin</small>
          <b>USDC</b>
          <em>onchain settlement</em>
        </div>

        <span class="rf-link" :class="{ done: stage >= 3, go: stage === 3 }"><i /></span>

        <!-- 4. the currency paid out -->
        <div class="rf-node rf-cur" :class="{ lit: stage >= 3, now: stage === 3 }">
          <Transition name="rf-coin" mode="out-in"><span class="rf-ico rf-sym" :key="out.cur">{{ sym(out.cur) }}</span></Transition>
          <small>Paid out</small>
          <Transition name="rf-swap" mode="out-in"><b :key="out.cur + out.rail">{{ out.cur }}</b></Transition>
          <Transition name="rf-swap" mode="out-in"><em :key="out.name">{{ out.name }}</em></Transition>
        </div>

        <span class="rf-link" :class="{ done: stage >= 4, go: stage === 4 }"><i /></span>

        <!-- 5. the rail money leaves on -->
        <div class="rf-node rf-rail" :class="{ lit: stage >= 4, now: stage === 4 }">
          <span class="rf-ico"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3 5 14h6l-1 7 8-11h-6z" /></svg></span>
          <small>Payout rail</small>
          <Transition name="rf-swap" mode="out-in"><b :key="out.rail">{{ out.rail }}</b></Transition>
          <Transition name="rf-swap" mode="out-in"><em :key="out.region">{{ out.region }}</em></Transition>
        </div>
      </div>

      <!-- The route in one line, rewritten every round -->
      <Transition name="rf-swap" mode="out-in">
        <p class="rf-route" :key="inn.rail + inn.cur + out.cur + out.rail">
          <span>{{ inn.cur }}</span><i>via {{ inn.rail }}</i>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          <span class="rf-route-usdc">USDC</span>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          <span>{{ out.cur }}</span><i>via {{ out.rail }}</i>
        </p>
      </Transition>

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

// The small symbol shown on each currency badge.
const SYM: Record<string, string> = { USD: '$', EUR: '€', GBP: '£', INR: '₹', BRL: 'R$', CAD: 'C$', AUD: 'A$', JPY: '¥', CNY: '¥', SEK: 'kr' }
const sym = (c: string) => SYM[c] || c.slice(0, 1)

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
.rf {
  padding: 56px 0 8px;
  --rf-ink: #0c1445; --rf-sub: #55608a; --rf-line: rgba(12, 20, 69, 0.16);
  --rf-card: rgba(255, 255, 255, 0.78); --rf-card-bd: rgba(255, 255, 255, 0.9); --rf-shadow: 0 1px 0 rgba(255, 255, 255, 0.9) inset, 0 12px 32px rgba(40, 70, 160, 0.12);
  --rf-stage-bg: radial-gradient(520px 260px at 12% 0%, rgba(255, 150, 100, 0.22), transparent 70%), radial-gradient(560px 280px at 92% 100%, rgba(80, 150, 255, 0.24), transparent 70%), linear-gradient(135deg, #eef2ff, #f6efff 55%, #fdeff3);
  --rf-dot: rgba(12, 20, 69, 0.1); --rf-beam: linear-gradient(90deg, #ff7a45, #7a6cff 55%, #2f9bff); --rf-glow: rgba(70, 110, 255, 0.55);
  --rf-ico-bg: linear-gradient(135deg, #ffffff, #e7ecff); --rf-ico-ink: #2a3a8c; --rf-ico-bd: rgba(40, 60, 140, 0.14);
}
html[data-mo-theme='dark'] .rf {
  --rf-ink: #f1f4ff; --rf-sub: #a3aed8; --rf-line: rgba(190, 210, 255, 0.2);
  --rf-card: rgba(255, 255, 255, 0.06); --rf-card-bd: rgba(255, 255, 255, 0.14); --rf-shadow: 0 1px 0 rgba(255, 255, 255, 0.12) inset, 0 14px 36px rgba(0, 0, 0, 0.4);
  --rf-stage-bg: radial-gradient(520px 260px at 12% 0%, rgba(255, 122, 69, 0.2), transparent 70%), radial-gradient(560px 280px at 92% 100%, rgba(53, 150, 255, 0.26), transparent 70%), linear-gradient(135deg, #0a1030, #0d1546 60%, #130f3a);
  --rf-dot: rgba(190, 210, 255, 0.12); --rf-glow: rgba(90, 160, 255, 0.7);
  --rf-ico-bg: linear-gradient(135deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.05)); --rf-ico-ink: #cfe0ff; --rf-ico-bd: rgba(255, 255, 255, 0.18);
}

.rf-head { text-align: center; max-width: 720px; margin: 0 auto 28px; }
.rf-kicker { font-size: 0.72rem; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #e2683c; margin: 0 0 8px; }
.rf-head h2 { font-size: clamp(1.6rem, 3.4vw, 2.4rem); line-height: 1.15; margin: 0 0 12px; color: var(--rf-ink); }
.rf-lede { margin: 0; color: var(--rf-sub); font-size: 1.02rem; line-height: 1.55; }
.rf-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

/* The board: soft colour, a fine dot grid that fades towards the edges */
.rf-stage { position: relative; border-radius: 28px; padding: 26px clamp(14px, 3vw, 34px) 24px; background: var(--rf-stage-bg); border: 1px solid var(--rf-card-bd); overflow: hidden; isolation: isolate; }
.rf-stage::before {
  content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background-image: radial-gradient(var(--rf-dot) 1px, transparent 1.4px); background-size: 22px 22px;
  -webkit-mask-image: radial-gradient(ellipse at 50% 45%, #000 30%, transparent 78%); mask-image: radial-gradient(ellipse at 50% 45%, #000 30%, transparent 78%);
}

.rf-zones { display: grid; grid-template-columns: 2fr 1fr 2fr; gap: 10px; margin-bottom: 16px; }
.rf-zones span { text-align: center; font: 700 0.66rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.18em; text-transform: uppercase; color: var(--rf-sub); padding-bottom: 9px; position: relative; }
.rf-zones span::after { content: ''; position: absolute; left: 8%; right: 8%; bottom: 0; height: 2px; border-radius: 2px; background: linear-gradient(90deg, transparent, var(--rf-line), transparent); }

.rf-row { display: flex; align-items: stretch; }
.rf-node {
  position: relative; flex: 1 1 0; min-width: 0; min-height: 138px; border-radius: 20px; padding: 14px 10px 12px; text-align: center; color: var(--rf-ink);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
  background: var(--rf-card); border: 1px solid var(--rf-card-bd); box-shadow: var(--rf-shadow);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  opacity: 0.5; transform: translateY(6px) scale(0.97); filter: saturate(0.6);
  transition: opacity 0.5s ease-out, transform 0.55s cubic-bezier(0.2, 0.9, 0.3, 1.2), filter 0.5s ease-out;
}
.rf-node.lit { opacity: 1; transform: none; filter: none; }
/* A ring that opens outward from the box the payment has just reached */
.rf-node::after { content: ''; position: absolute; inset: -1px; border-radius: 20px; border: 2px solid transparent; pointer-events: none; }
.rf-node.now::after { animation: rf-ring 0.9s ease-out; }
@keyframes rf-ring { 0% { border-color: var(--rf-glow); transform: scale(1); opacity: 1; } 100% { border-color: transparent; transform: scale(1.12); opacity: 0; } }

.rf-ico { display: grid; place-items: center; width: 42px; height: 42px; margin-bottom: 4px; border-radius: 14px; color: var(--rf-ico-ink); background: var(--rf-ico-bg); border: 1px solid var(--rf-ico-bd); }
.rf-sym { border-radius: 50%; font: 800 0.95rem/1 system-ui, -apple-system, 'Segoe UI', sans-serif; letter-spacing: -0.02em; }
.rf-cur .rf-sym { color: #fff; background: radial-gradient(circle at 32% 28%, #ffd98a, #f0a43a 60%, #c9791a); border-color: rgba(255, 255, 255, 0.45); text-shadow: 0 1px 2px rgba(120, 60, 0, 0.35); box-shadow: 0 6px 14px rgba(240, 150, 40, 0.35); }
.rf-usdc { border-color: transparent; background: linear-gradient(160deg, #2f7bff, #1c4fd0 60%, #3a2fd0); color: #fff; box-shadow: 0 16px 40px rgba(40, 80, 220, 0.4); }
.rf-usdc::before { content: ''; position: absolute; inset: -2px; z-index: -1; border-radius: 22px; background: conic-gradient(from 0deg, #ff7a45, #7a6cff, #2fd0ff, #ff7a45); filter: blur(10px); opacity: 0; transition: opacity 0.5s; animation: rf-spin 4s linear infinite; }
.rf-usdc.lit::before { opacity: 0.65; }
@keyframes rf-spin { to { transform: rotate(360deg); } }
.rf-usdc-coin { color: #fff; background: radial-gradient(circle at 32% 28%, #7fb8ff, #2a6cf0 62%, #1743b8); border-color: rgba(255, 255, 255, 0.5); box-shadow: 0 6px 16px rgba(10, 30, 120, 0.45); }
.rf-node.rf-usdc small, .rf-node.rf-usdc em { color: rgba(255, 255, 255, 0.9); }
.rf-node small { font: 700 0.6rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.14em; text-transform: uppercase; color: var(--rf-sub); }
.rf-node b { font-size: clamp(0.95rem, 1.6vw, 1.25rem); font-weight: 750; line-height: 1.15; overflow-wrap: anywhere; letter-spacing: -0.01em; }
.rf-node em { font-size: 0.74rem; font-style: normal; color: var(--rf-sub); line-height: 1.2; }

/* Words change with a soft blur: the old one leaves quickly, the new one settles in. */
.rf-swap-enter-active { transition: opacity 0.34s cubic-bezier(0.2, 0.8, 0.3, 1), transform 0.34s cubic-bezier(0.2, 0.8, 0.3, 1), filter 0.34s ease-out; }
.rf-swap-leave-active { transition: opacity 0.16s cubic-bezier(0.5, 0, 0.9, 0.6), transform 0.16s cubic-bezier(0.5, 0, 0.9, 0.6), filter 0.16s ease-in; }
.rf-swap-enter-from { opacity: 0; transform: translateY(10px); filter: blur(4px); }
.rf-swap-leave-to { opacity: 0; transform: translateY(-8px); filter: blur(3px); }
/* Currency badges flip like a coin */
.rf-coin-enter-active { transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.25), opacity 0.3s; }
.rf-coin-leave-active { transition: transform 0.18s ease-in, opacity 0.18s; }
.rf-coin-enter-from { transform: rotateY(-90deg) scale(0.8); opacity: 0; }
.rf-coin-leave-to { transform: rotateY(90deg) scale(0.8); opacity: 0; }

/* Links between boxes: a track that fills with colour as the payment passes, and a bright head that leads it */
.rf-link { flex: 0 0 clamp(26px, 4.2vw, 60px); position: relative; align-self: center; height: 4px; border-radius: 4px; background: var(--rf-line); overflow: visible; }
.rf-link::before { content: ''; position: absolute; inset: 0; border-radius: 4px; background: var(--rf-beam); transform: scaleX(0); transform-origin: left; transition: transform 0.5s cubic-bezier(0.3, 0.6, 0.2, 1); }
.rf-link.done::before { transform: scaleX(1); }
.rf-link i { position: absolute; left: 0; top: 50%; width: 12px; height: 12px; margin-top: -6px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 3px var(--rf-glow), 0 0 18px 6px var(--rf-glow); opacity: 0; }
.rf-link.go i { animation: rf-head 0.52s cubic-bezier(0.3, 0.6, 0.2, 1) both; }
@keyframes rf-head { 0% { opacity: 1; left: 0; } 88% { opacity: 1; } 100% { opacity: 0; left: calc(100% - 12px); } }

.rf-route { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px 10px; margin: 22px auto 0; padding: 9px 16px; width: fit-content; max-width: 100%; border-radius: 999px; background: var(--rf-card); border: 1px solid var(--rf-card-bd); box-shadow: var(--rf-shadow); color: var(--rf-ink); font-size: 0.86rem; }
.rf-route span { font-weight: 800; letter-spacing: 0.02em; }
.rf-route i { font-style: normal; color: var(--rf-sub); font-size: 0.78rem; }
.rf-route svg { color: var(--rf-sub); flex: none; }
.rf-route-usdc { color: #2f7bff; }

.rf-pause {
  position: absolute; right: 12px; top: 10px; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; cursor: pointer;
  color: var(--rf-ink); background: var(--rf-card); border: 1px solid var(--rf-card-bd); transition: transform 0.2s;
}
.rf-pause:hover { transform: scale(1.08); }
.rf-pause:focus-visible { outline: 3px solid #5b8cff; outline-offset: 3px; }
.rf-fine { margin: 14px auto 0; max-width: 640px; text-align: center; font-size: 0.78rem; color: var(--rf-sub); line-height: 1.5; }

/* Phones: the picture runs top to bottom. */
@media (max-width: 760px) {
  .rf-zones { display: none; }
  .rf-row { flex-direction: column; align-items: stretch; }
  .rf-node { min-height: 112px; flex: none; }
  .rf-usdc::before { display: none; }
  .rf-route { border-radius: 18px; font-size: 0.82rem; }
  .rf-link { flex: none; width: 4px; height: 30px; align-self: center; }
  .rf-link::before { transform: scaleY(0); transform-origin: top; }
  .rf-link.done::before { transform: scaleY(1); }
  .rf-link i { left: 50%; top: 0; margin: 0 0 0 -6px; }
  @keyframes rf-head { 0% { opacity: 1; top: 0; } 88% { opacity: 1; } 100% { opacity: 0; top: calc(100% - 12px); } }
}
@media (prefers-reduced-motion: reduce) {
  .rf-node, .rf-swap-enter-active, .rf-swap-leave-active, .rf-coin-enter-active, .rf-coin-leave-active, .rf-link::before { transition: none; }
  .rf-link.go i, .rf-node.now::after, .rf-usdc::before { animation: none; }
}
</style>
