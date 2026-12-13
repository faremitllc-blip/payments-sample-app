<template>
  <section ref="root" class="cf" aria-labelledby="cf-title">
    <header class="cf-head">
      <h2 id="cf-title">One wallet. Every way money moves.</h2>
      <p>Pay in from a bank or a card, hold it in dollars, send it across borders, and keep bank details of your own.</p>
    </header>

    <div class="cf-body">
      <div class="cf-copy">
        <ol class="cf-list">
          <li v-for="(c, i) in chapters" :key="c.id" :class="{ on: i === idx }">
            <button type="button" class="cf-tab" :aria-current="i === idx ? 'true' : undefined" @click="go(i)">
              <span class="cf-n">{{ i + 1 }}</span>
              <span class="cf-t">{{ c.title }}</span>
              <i class="cf-bar"><b :style="{ animationDuration: DUR + 'ms' }" :class="{ run: i === idx && playing }" /></i>
            </button>
            <div class="cf-more">
              <div>
                <p>{{ c.body }}</p>
                <ul>
                  <li v-for="b in c.points" :key="b"><svg class="cf-tick" aria-hidden="true"><use href="#cf-check" /></svg>{{ b }}</li>
                </ul>
                <NuxtLink :to="c.to" class="cf-cta">{{ c.cta }}</NuxtLink>
              </div>
            </div>
          </li>
        </ol>
      </div>

      <div class="cf-stage" @pointermove="tilt" @pointerleave="untilt">
        <div ref="phone" class="ph" aria-hidden="true">
          <span class="ph-btn a" /><span class="ph-btn b" /><span class="ph-btn c" /><span class="ph-btn d" />
          <div class="ph-screen">
            <span class="ph-island"><i /></span>
            <div class="ph-status"><span>9:41</span><span class="ph-sig"><i /><i /><i /><b /></span></div>

            <!-- 1 · Euro to shilling -->
            <div class="v" :class="{ on: idx === 0 }">
              <p class="kick">Send abroad</p>
              <h4>Euro to shilling</h4>
              <div class="route">
                <div class="node nl"><FlagIcon code="EUR" :size="68" /><b>€100.00</b><small>Bank transfer</small></div>
                <div class="hub"><span class="coin">$</span><b>USDC</b><small>Polygon</small></div>
                <div class="node nr"><FlagIcon code="KES" :size="68" /><b>KSh {{ kesTxt }}</b><small>Nairobi</small></div>
                <i class="rail rl" /><i class="rail rr" />
                <i class="pk pk1">€100</i><i class="pk pk2">100.0 USDC</i><i class="pk pk3">KSh</i>
              </div>
              <p class="pill">1 EUR ≈ 140.6 KES · example rate</p>
              <ul class="stp">
                <li class="s1"><i><svg class="ic"><use href="#cf-check" /></svg></i>Euros received by bank transfer</li>
                <li class="s2"><i><svg class="ic"><use href="#cf-check" /></svg></i>Held as USDC on Polygon</li>
                <li class="s3"><i><svg class="ic"><use href="#cf-check" /></svg></i>Paid out in shillings</li>
              </ul>
              <div class="btn"><span>Send €100</span><i class="tap" /></div>
            </div>

            <!-- 2 · Card top-up -->
            <div class="v" :class="{ on: idx === 1 }">
              <p class="kick">Top up</p>
              <h4>Dollars in, USDC out</h4>
              <div class="pay">
                <div class="paycard"><span class="chip" /><b>•••• 4242</b><small>Debit card</small><em>VISA</em></div>
                <div class="amt"><FlagIcon code="USD" :size="30" /><span>$250.00</span></div>
              </div>
              <div class="arrow"><i /><svg class="ic"><use href="#cf-down" /></svg></div>
              <div class="wcard">
                <span class="w-brand">Mondo wallet</span><span class="w-net">USDC · Polygon</span>
                <span class="w-bal">{{ balTxt }}<em>USDC</em></span>
                <span class="w-shine" />
              </div>
              <div class="done"><svg class="ic"><use href="#cf-check" /></svg>Added to your wallet</div>
              <div class="btn"><span>Add $250</span><i class="tap" /></div>
            </div>

            <!-- 3 · Multi-currency -->
            <div class="v" :class="{ on: idx === 2 }">
              <p class="kick">Your balances</p>
              <h4>Hold many currencies</h4>
              <p class="total"><small>Total value</small>${{ totTxt }}</p>
              <ul class="cur">
                <li v-for="(c, i) in curs" :key="c.code" :style="{ '--i': i }">
                  <FlagIcon :code="c.code" :size="38" />
                  <span><b>{{ c.name }}</b><small>{{ c.code }}</small></span>
                  <em><b>{{ c.amt }}</b><small>≈ ${{ c.usd }}</small></em>
                </li>
              </ul>
              <div class="swap"><svg class="ic"><use href="#cf-swap" /></svg>Convert between them any time</div>
            </div>

            <!-- 4 · Virtual bank details -->
            <div class="v" :class="{ on: idx === 3 }">
              <p class="kick">Account details</p>
              <h4>Your bank details</h4>
              <div class="seg"><span class="sg1">USD</span><span class="sg2">EUR</span><span class="sg3">GBP</span><i /></div>
              <div class="acct">
                <div class="acct-in a-usd">
                  <FlagIcon code="USD" :size="34" />
                  <p><small>Account holder</small>Amina Yusuf</p>
                  <p><small>Account number</small>0000 0000 4821</p>
                  <p><small>Routing number</small>000 000 192</p>
                </div>
                <div class="acct-in a-eur">
                  <FlagIcon code="EUR" :size="34" />
                  <p><small>Account holder</small>Amina Yusuf</p>
                  <p><small>IBAN</small>XX00 0000 0000 0000 4821</p>
                  <p><small>Reference</small>MONDO-4821</p>
                </div>
                <div class="acct-in a-gbp">
                  <FlagIcon code="GBP" :size="34" />
                  <p><small>Account holder</small>Amina Yusuf</p>
                  <p><small>Account number</small>00004821</p>
                  <p><small>Sort code</small>00-00-00</p>
                </div>
              </div>
              <div class="copy"><span class="c-a"><svg class="ic"><use href="#cf-copy" /></svg>Copy details</span><span class="c-b"><svg class="ic"><use href="#cf-check" /></svg>Copied</span><i class="tap" /></div>
              <p class="fine">Shown after identity verification. Sample numbers.</p>
            </div>

            <span class="ph-home" /><span class="ph-glare" /><span class="cur-ptr" :class="'p' + idx" />
          </div>
        </div>
        <p class="cf-note">Example screens with made-up numbers and rates.</p>
      </div>
    </div>

    <svg width="0" height="0" style="position: absolute" aria-hidden="true" focusable="false">
      <defs>
        <symbol id="cf-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></symbol>
        <symbol id="cf-down" viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6" /></symbol>
        <symbol id="cf-swap" viewBox="0 0 24 24"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" /></symbol>
        <symbol id="cf-copy" viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="3" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></symbol>
      </defs>
    </svg>
  </section>
</template>

<script setup lang="ts">
const props = defineProps({
  signup: { type: String, default: '/signup' },
  wallet: { type: String, default: '/signup' },
})

const DUR = 7200
const chapters = computed(() => [
  {
    id: 'remit', title: 'Send money abroad',
    body: 'Pay from a euro bank account. USDC carries the money across, so there are no slow bank hops in the middle.',
    points: ['Pay in euros by bank transfer', 'Settles as USDC on Polygon', 'Local payout where it is supported'],
    to: '/send', cta: 'Send money',
  },
  {
    id: 'topup', title: 'Top up with a card',
    body: 'Add dollars with a card and they arrive as USDC, a digital dollar you can hold, send or spend.',
    points: ['Card, bank transfer or ACH', 'See the amount before you confirm', 'Balance updates as soon as it lands'],
    to: props.wallet, cta: 'Add money',
  },
  {
    id: 'multi', title: 'Many currencies',
    body: 'Keep dollars, euros, pounds and local currencies side by side, and see everything in one total.',
    points: ['One wallet, many currencies', 'Convert between them in the app', 'One total value across all of them'],
    to: '/currencies', cta: 'See currencies',
  },
  {
    id: 'bank', title: 'Your own bank details',
    body: 'Get account details in USD, EUR and GBP, so people and companies can pay you like any bank account.',
    points: ['Details in USD, EUR and GBP', 'Money in lands in your wallet', 'Available after identity verification'],
    to: '/bank', cta: 'Get bank details',
  },
])

const curs = [
  { code: 'USD', name: 'US dollar', amt: '$1,240.50', usd: '1,240.50' },
  { code: 'EUR', name: 'Euro', amt: '€860.00', usd: '931.40' },
  { code: 'GBP', name: 'Pound', amt: '£310.25', usd: '392.10' },
  { code: 'KES', name: 'Kenyan shilling', amt: 'KSh 42,000', usd: '325.60' },
  { code: 'NGN', name: 'Naira', amt: '₦210,000', usd: '137.20' },
]

const idx = ref(0)
const playing = ref(false)
const root = ref<HTMLElement | null>(null)
const phone = ref<HTMLElement | null>(null)
let reduced = false
let timer = 0
let io: IntersectionObserver | null = null
let raf = 0

const kes = ref(14060)
const bal = ref(250)
const tot = ref(3026.8)
const f0 = (n: number) => Math.round(n).toLocaleString('en-US')
const f2 = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const kesTxt = computed(() => f0(kes.value))
const balTxt = computed(() => '$' + f2(bal.value))
const totTxt = computed(() => f2(tot.value))

function tween(r: { value: number }, to: number, ms: number, delay: number) {
  cancelAnimationFrame(raf)
  if (reduced) { r.value = to; return }
  const st = performance.now() + delay
  r.value = 0
  const tick = (t: number) => {
    const p = Math.min(1, Math.max(0, (t - st) / ms))
    r.value = to * (1 - Math.pow(1 - p, 3))
    if (p < 1) raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
}
function enter(i: number) {
  if (i === 0) tween(kes, 14060, 1100, 3100)
  if (i === 1) tween(bal, 250, 1200, 2400)
  if (i === 2) tween(tot, 3026.8, 1300, 300)
}
function schedule() {
  clearTimeout(timer)
  if (reduced || !playing.value) return
  timer = window.setTimeout(() => go((idx.value + 1) % chapters.value.length), DUR)
}
function go(i: number) {
  idx.value = i
  playing.value = false
  nextTick(() => { playing.value = !reduced && visible; schedule() })
  enter(i)
}
let visible = false

function tilt(e: PointerEvent) {
  if (reduced || !phone.value) return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5
  const y = (e.clientY - r.top) / r.height - 0.5
  phone.value.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`)
  phone.value.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`)
}
function untilt() {
  phone.value?.style.setProperty('--rx', '0deg')
  phone.value?.style.setProperty('--ry', '0deg')
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) { enter(0); return }
  if ('IntersectionObserver' in window && root.value) {
    // The film only plays while it is on screen.
    io = new IntersectionObserver((es) => {
      visible = es[0].isIntersecting
      if (visible) go(idx.value)
      else { playing.value = false; clearTimeout(timer) }
    }, { threshold: 0.35 })
    io.observe(root.value)
  } else { visible = true; go(0) }
})
onBeforeUnmount(() => { io?.disconnect(); clearTimeout(timer); cancelAnimationFrame(raf) })
</script>

<style scoped>
.cf { --ink: #0c1445; --mute: #566090; --line: rgba(40, 70, 160, 0.18); --acc: #4a40e0; padding: 88px 0 56px; position: relative; }
html[data-mo-theme='dark'] .cf { --ink: #f1f4ff; --mute: #a3aed8; --line: rgba(160, 190, 255, 0.22); }
.cf-head { max-width: 760px; margin: 0 0 44px; }
.cf-head h2 { margin: 0 0 14px; font-family: 'Outfit', sans-serif; font-weight: 800; font-size: clamp(2.2rem, 5vw, 3.6rem); line-height: 1.02; letter-spacing: -0.035em; color: var(--ink); text-wrap: balance; }
.cf-head p { margin: 0; max-width: 54ch; font-size: 1.1rem; line-height: 1.6; color: var(--mute); }
.cf-body { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 48px; align-items: center; }

/* chapters */
.cf-list { list-style: none; margin: 0; padding: 0; }
.cf-list > li { border-top: 1px solid var(--line); }
.cf-list > li:last-child { border-bottom: 1px solid var(--line); }
.cf-tab { position: relative; display: flex; align-items: center; gap: 16px; width: 100%; padding: 22px 0; border: 0; background: none; cursor: pointer; text-align: left; font: inherit; color: var(--mute); }
.cf-tab:focus-visible, .ps-x:focus-visible { outline: 3px solid #5b8cff; outline-offset: 2px; border-radius: 8px; }
.cf-n { display: grid; place-items: center; flex: none; width: 30px; height: 30px; border-radius: 50%; font: 800 0.85rem 'Outfit', sans-serif; box-shadow: inset 0 0 0 2px var(--line); transition: all 0.3s; }
.cf-t { font: 800 clamp(1.25rem, 2.2vw, 1.7rem)/1.1 'Outfit', sans-serif; letter-spacing: -0.02em; transition: color 0.3s; }
.cf-list li.on .cf-t { color: var(--ink); }
.cf-list li.on .cf-n { color: #fff; box-shadow: none; background: linear-gradient(135deg, #ff7a45, #7a6cff 60%, #3b6bff); }
.cf-bar { position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: transparent; overflow: hidden; }
.cf-bar b { display: block; height: 100%; width: 100%; transform: scaleX(0); transform-origin: left; background: linear-gradient(90deg, #ff7a45, #7a6cff, #2f9bff); }
.cf-bar b.run { animation: cf-fill linear both; }
@keyframes cf-fill { to { transform: scaleX(1); } }
.cf-more { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.5s cubic-bezier(0.3, 0.7, 0.2, 1); }
.cf-more > div { overflow: hidden; padding-left: 46px; }
.cf-list li.on .cf-more { grid-template-rows: 1fr; }
.cf-more p { margin: 0 0 16px; max-width: 44ch; font-size: 1.04rem; line-height: 1.6; color: var(--mute); }
.cf-more ul { list-style: none; margin: 0 0 22px; padding: 0; display: grid; gap: 9px; }
.cf-more li { display: flex; gap: 10px; align-items: flex-start; font-size: 0.96rem; line-height: 1.45; color: var(--ink); }
.cf-tick { flex: none; width: 18px; height: 18px; margin-top: 1px; padding: 3px; border-radius: 50%; fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; background: #2ebe6e; }
.cf-cta { display: inline-flex; align-items: center; height: 46px; margin-bottom: 24px; padding: 0 22px; border-radius: 999px; font-weight: 700; color: #fff; text-decoration: none; background: linear-gradient(135deg, #5b8cff, #3b55e6); box-shadow: 0 10px 24px rgba(59, 85, 230, 0.35); }
.cf-cta:focus-visible { outline: 3px solid #5b8cff; outline-offset: 3px; }

/* stage */
.cf-stage { position: relative; display: grid; justify-items: center; padding: 10px 0; }
.cf-stage::before { content: ''; position: absolute; inset: -6% -14%; z-index: 0; pointer-events: none; -webkit-mask-image: radial-gradient(closest-side, #000 35%, transparent 100%); mask-image: radial-gradient(closest-side, #000 35%, transparent 100%);
  background: radial-gradient(360px 300px at 24% 28%, rgba(255, 140, 90, 0.24), transparent 70%), radial-gradient(400px 340px at 76% 76%, rgba(80, 140, 255, 0.28), transparent 70%); }
.cf-note { position: relative; margin: 14px 0 0; font-size: 0.8rem; color: var(--mute); }

/* phone */
.ph { --rx: 0deg; --ry: 0deg; position: relative; z-index: 1; width: 316px; padding: 8px; border-radius: 52px; transform: perspective(1400px) rotateX(var(--rx)) rotateY(var(--ry)); transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.3, 1);
  background: linear-gradient(145deg, #1c2033, #07090f 40%, #151a2c 75%, #05070c);
  box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.14) inset, 0 50px 80px -20px rgba(20, 30, 90, 0.55), 0 18px 30px -10px rgba(20, 30, 90, 0.35); }
.ph-btn { position: absolute; width: 3px; border-radius: 2px; background: #2a3150; }
.ph-btn.a { left: -3px; top: 96px; height: 24px; } .ph-btn.b { left: -3px; top: 142px; height: 46px; } .ph-btn.c { left: -3px; top: 198px; height: 46px; } .ph-btn.d { right: -3px; top: 160px; height: 76px; }
.ph-screen { position: relative; height: 640px; border-radius: 44px; overflow: hidden; color: #0c1445; font-size: 12px; -webkit-font-smoothing: antialiased; background: linear-gradient(180deg, #f6f8ff, #eaf0ff); }
.ph-island { position: absolute; z-index: 5; top: 10px; left: 50%; width: 90px; height: 27px; margin-left: -45px; border-radius: 16px; background: #02040b; }
.ph-island i { position: absolute; right: 12px; top: 9px; width: 9px; height: 9px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #2b3a7a, #0a0f24 70%); }
.ph-status { position: absolute; z-index: 4; top: 17px; left: 30px; right: 28px; display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 12px; color: #0c1445; }
.ph-sig { display: inline-flex; align-items: flex-end; gap: 2px; }
.ph-sig i { width: 3px; border-radius: 1px; background: #0c1445; } .ph-sig i:nth-child(1) { height: 4px; } .ph-sig i:nth-child(2) { height: 6px; } .ph-sig i:nth-child(3) { height: 8px; }
.ph-sig b { width: 16px; height: 8px; margin-left: 5px; border-radius: 3px; border: 1px solid #0c1445; background: linear-gradient(90deg, #0c1445 72%, transparent 72%); }
.ph-home { position: absolute; z-index: 6; left: 50%; bottom: 7px; width: 100px; height: 4px; margin-left: -50px; border-radius: 4px; background: rgba(12, 20, 69, 0.45); }
.ph-glare { position: absolute; inset: 0; z-index: 7; pointer-events: none; background: linear-gradient(115deg, rgba(255, 255, 255, 0.3), transparent 30%); }

.v { position: absolute; inset: 0; padding: 62px 22px 28px; opacity: 0; transform: translateX(28px); pointer-events: none; transition: opacity 0.4s ease, transform 0.6s cubic-bezier(0.2, 0.8, 0.3, 1); }
.v.on { opacity: 1; transform: none; }
.ic { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.kick { margin: 0 0 4px; font: 600 0.62rem ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.12em; text-transform: uppercase; color: #5b4fe0; }
.v h4 { margin: 0 0 18px; font: 700 1.5rem/1.1 'Outfit', sans-serif; letter-spacing: -0.02em; color: #0c1445; }
.pill { margin: 0 auto 16px; width: max-content; padding: 6px 14px; border-radius: 999px; background: rgba(91, 79, 224, 0.1); font: 600 0.68rem ui-monospace, Menlo, monospace; color: #4a40c8; }
.btn { position: absolute; left: 22px; right: 22px; bottom: 30px; height: 52px; border-radius: 16px; display: grid; place-items: center; font-weight: 700; font-size: 0.94rem; color: #fff; background: #4a40e0; box-shadow: 0 14px 26px -8px rgba(74, 64, 224, 0.6); }
.tap { position: absolute; left: 50%; top: 50%; width: 14px; height: 14px; margin: -7px; border-radius: 50%; background: rgba(255, 255, 255, 0.75); opacity: 0; }

/* 1 route */
.route { position: relative; display: grid; grid-template-columns: 1fr auto 1fr; align-items: start; gap: 4px; margin: 22px 0 34px; }
.node { position: relative; z-index: 2; display: grid; justify-items: center; gap: 4px; text-align: center; }
.node :deep(.mo-flag) { box-shadow: 0 10px 20px -8px rgba(40, 70, 160, 0.55), 0 0 0 3px #fff; }
.node b { font: 800 0.92rem 'Outfit', sans-serif; font-variant-numeric: tabular-nums; white-space: nowrap; }
.node small, .hub small { font-size: 0.64rem; color: #6b7aa3; }
.hub { position: relative; z-index: 2; display: grid; justify-items: center; gap: 4px; padding-top: 0; }
.hub b { font: 800 0.8rem 'Outfit', sans-serif; }
.coin { display: grid; place-items: center; width: 68px; height: 68px; border-radius: 50%; color: #fff; font: 800 1.8rem 'Outfit', sans-serif; background: radial-gradient(circle at 35% 30%, #4aa8ff, #2775ca); box-shadow: 0 14px 26px -8px rgba(39, 117, 202, 0.7), 0 0 0 3px #fff; }
.rail { position: absolute; top: 33px; height: 3px; border-radius: 3px; background: rgba(74, 64, 224, 0.14); z-index: 1; }
.rl { left: 14%; width: 26%; } .rr { right: 14%; width: 26%; }
.rail::after { content: ''; position: absolute; inset: 0; border-radius: 3px; transform: scaleX(0); transform-origin: left; background: linear-gradient(90deg, #4a40e0, #2ebe6e); }
.pk { position: absolute; z-index: 3; top: 84px; left: 0; padding: 4px 9px; border-radius: 999px; background: #0c1445; color: #fff; font: 600 0.62rem ui-monospace, Menlo, monospace; font-style: normal; white-space: nowrap; opacity: 0; }
.stp { list-style: none; margin: 0; padding: 18px 18px; display: grid; gap: 16px; border-radius: 20px; background: #fff; box-shadow: 0 8px 20px -10px rgba(40, 70, 160, 0.3); }
.stp li { display: flex; align-items: center; gap: 11px; font-weight: 600; font-size: 0.82rem; }
.stp i { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: rgba(12, 20, 69, 0.1); color: #fff; }
.stp i .ic { width: 12px; height: 12px; stroke-width: 3; opacity: 0; }

/* 2 top-up */
.pay { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.paycard { position: relative; width: 168px; height: 104px; padding: 12px 14px; border-radius: 16px; color: #fff; display: grid; align-content: space-between; background: linear-gradient(135deg, #1a2150, #0c1445 60%, #2a2f7a); box-shadow: 0 16px 28px -12px rgba(12, 20, 69, 0.7); }
.chip { width: 26px; height: 19px; border-radius: 5px; background: linear-gradient(135deg, #f5d98a, #c9a54b); }
.paycard b { font: 700 0.86rem ui-monospace, Menlo, monospace; letter-spacing: 0.06em; } .paycard small { font-size: 0.64rem; opacity: 0.7; }
.paycard em { position: absolute; right: 14px; bottom: 12px; font: italic 800 0.95rem 'Outfit', sans-serif; }
.amt { display: grid; justify-items: center; gap: 6px; font: 800 1.05rem 'Outfit', sans-serif; }
.arrow { position: relative; display: grid; place-items: center; height: 76px; color: #4a40e0; }
.arrow i { position: absolute; top: 4px; bottom: 4px; left: 50%; width: 2px; margin-left: -1px; background: linear-gradient(#4a40e0, #2ebe6e); transform-origin: top; transform: scaleY(0); }
.arrow .ic { position: relative; width: 24px; height: 24px; padding: 4px; border-radius: 50%; background: #fff; box-shadow: 0 6px 14px -6px rgba(40, 70, 160, 0.5); stroke-width: 2.6; opacity: 0; }
.wcard { position: relative; height: 166px; padding: 16px 18px; border-radius: 22px; overflow: hidden; color: #fff; display: grid; align-content: space-between;
  background: radial-gradient(150px 110px at 82% 14%, rgba(255, 150, 210, 0.95), transparent 70%), radial-gradient(160px 120px at 18% 96%, rgba(255, 140, 90, 0.9), transparent 70%), linear-gradient(135deg, #3b5cff, #6a3fe0 55%, #b04fd8); box-shadow: 0 18px 32px rgba(70, 60, 220, 0.42); }
.w-brand { font: 800 0.95rem 'Outfit', sans-serif; } .w-net { position: absolute; top: 16px; right: 18px; font-weight: 700; font-size: 0.68rem; opacity: 0.9; }
.w-bal { font: 800 1.9rem 'Outfit', sans-serif; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; } .w-bal em { margin-left: 6px; font: 700 0.7rem 'Plus Jakarta Sans', sans-serif; font-style: normal; opacity: 0.85; }
.w-shine { position: absolute; inset: 0; background: linear-gradient(110deg, transparent 35%, rgba(255, 255, 255, 0.35) 50%, transparent 65%); transform: translateX(-120%); }
.done { display: flex; align-items: center; gap: 9px; width: max-content; margin: 16px auto 0; padding: 9px 16px 9px 10px; border-radius: 999px; font-weight: 700; font-size: 0.8rem; color: #1f8d4d; background: #dff6e6; opacity: 0; }
.done .ic { width: 20px; height: 20px; padding: 4px; border-radius: 50%; color: #fff; background: #2ebe6e; stroke-width: 3; }

/* 3 currencies */
.total { margin: -6px 0 14px; font: 800 2.2rem/1 'Outfit', sans-serif; letter-spacing: -0.035em; font-variant-numeric: tabular-nums; }
.total small { display: block; margin-bottom: 4px; font: 500 0.7rem 'Plus Jakarta Sans', sans-serif; letter-spacing: 0; color: #6b7aa3; }
.cur { list-style: none; margin: 0; padding: 6px 14px; border-radius: 20px; background: #fff; box-shadow: 0 8px 20px -10px rgba(40, 70, 160, 0.3); }
.cur li :deep(.mo-flag) { flex: none; }
.cur li { display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: 1px solid rgba(12, 20, 69, 0.07); }
.cur li:first-child { border-top: 0; }
.cur li > span { flex: 1; font-weight: 700; font-size: 0.86rem; line-height: 1.2; } .cur small { display: block; font-weight: 500; font-size: 0.66rem; color: #6b7aa3; }
.cur em { font-style: normal; text-align: right; line-height: 1.25; } .cur em b { display: block; font-weight: 800; font-size: 0.86rem; font-variant-numeric: tabular-nums; }
.swap { display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 16px; padding: 12px; border-radius: 16px; font-weight: 700; font-size: 0.8rem; color: #4a40e0; background: rgba(74, 64, 224, 0.1); }

/* 4 bank details */
.seg { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); padding: 4px; border-radius: 14px; background: rgba(12, 20, 69, 0.07); text-align: center; font-weight: 700; font-size: 0.78rem; color: #6b7aa3; }
.seg span { position: relative; z-index: 1; padding: 8px 0; }
.seg i { position: absolute; top: 4px; bottom: 4px; left: 4px; width: calc((100% - 8px) / 3); border-radius: 10px; background: #fff; box-shadow: 0 4px 10px -4px rgba(40, 70, 160, 0.4); }
.acct { position: relative; height: 262px; margin-top: 18px; }
.acct-in { position: absolute; inset: 0; display: grid; align-content: start; gap: 20px; padding: 20px 20px; border-radius: 22px; background: #fff; box-shadow: 0 10px 24px -12px rgba(40, 70, 160, 0.4); opacity: 0; }
.acct-in :deep(.mo-flag) { position: absolute; top: 14px; right: 16px; }
.acct-in p { margin: 0; font: 700 1rem 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; } .acct-in small { display: block; margin-bottom: 2px; font-weight: 500; font-size: 0.64rem; color: #6b7aa3; }
.copy { position: relative; display: grid; place-items: center; height: 46px; margin-top: 16px; border-radius: 14px; font-weight: 700; font-size: 0.86rem; color: #fff; background: #4a40e0; box-shadow: 0 12px 22px -8px rgba(74, 64, 224, 0.6); }
.copy span { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 8px; } .copy .c-b { opacity: 0; }
.fine { margin: 12px 0 0; text-align: center; font-size: 0.68rem; color: #6b7aa3; }

/* pointer */
.cur-ptr { position: absolute; z-index: 6; left: 0; top: 0; width: 22px; height: 22px; opacity: 0; pointer-events: none; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 3l14 8-6 1.6L9.6 19z' fill='%23111' stroke='%23fff' stroke-width='1.5' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat center / contain; filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.35)); }

/* ---------- motion (only while a chapter is active) ---------- */
@media (prefers-reduced-motion: no-preference) {
  /* 1 */
  .v.on .node, .v.on .hub { animation: cf-rise 0.6s both; } .v.on .hub { animation-delay: 0.15s; } .v.on .nr { animation-delay: 0.3s; }
  .v.on .rl::after { animation: cf-draw 0.9s 1.2s ease-out both; } .v.on .rr::after { animation: cf-draw 0.9s 2.6s ease-out both; }
  .v.on .pk1 { animation: cf-pk1 1.2s 1.2s cubic-bezier(0.5, 0, 0.3, 1) both; }
  .v.on .pk2 { animation: cf-pk2 1.2s 2.5s cubic-bezier(0.5, 0, 0.3, 1) both; }
  .v.on .coin { animation: cf-pulse 1.2s 2.1s ease-in-out 1; }
  .v.on .s1 i { animation: cf-ok 0.3s 1.9s both; } .v.on .s2 i { animation: cf-ok 0.3s 3.0s both; } .v.on .s3 i { animation: cf-ok 0.3s 4.3s both; }
  .v.on .s1 i .ic { animation: cf-in 0.2s 2s both; } .v.on .s2 i .ic { animation: cf-in 0.2s 3.1s both; } .v.on .s3 i .ic { animation: cf-in 0.2s 4.4s both; }
  .v.on .stp li { animation: cf-rise 0.5s 1s both; }
  .v.on .btn { animation: cf-press 0.3s 0.9s both; } .v.on .btn .tap { animation: cf-ripple 0.6s 0.9s both; }
  .v.on ~ .cur-ptr.p0 { animation: cf-ptr0 1.3s 0.1s both; }
  /* 2 */
  .v.on .paycard { animation: cf-rise 0.6s both; } .v.on .amt { animation: cf-rise 0.6s 0.15s both; }
  .v.on .arrow i { animation: cf-grow 0.7s 0.9s ease-out both; } .v.on .arrow .ic { animation: cf-in 0.3s 1.5s both; }
  .v.on .wcard { animation: cf-rise 0.6s 1.2s both; } .v.on .w-shine { animation: cf-shine 1.4s 3.2s ease-in-out both; }
  .v.on .done { animation: cf-pop 0.5s 3.6s cubic-bezier(0.3, 1.5, 0.5, 1) both; }
  .v.on .btn { animation: cf-press 0.3s 0.4s both; }
  /* 3 */
  .v.on .cur li { animation: cf-rise 0.5s calc(0.25s + var(--i) * 0.15s) both; }
  .v.on .swap { animation: cf-rise 0.5s 1.3s both; }
  .v.on .cur li:nth-child(4) { animation: cf-rise 0.5s 0.85s both, cf-hl 1.8s 2.6s ease-in-out both; }
  /* 4 */
  .v.on .a-usd { animation: cf-card 2.1s 0.2s both; } .v.on .a-eur { animation: cf-card 2.1s 2.3s both; } .v.on .a-gbp { animation: cf-card 2.1s 4.4s both; }
  .v.on .seg i { animation: cf-seg 6.5s 0.2s steps(1) both; }
  .v.on .copy { animation: cf-press 0.3s 5.4s both; } .v.on .copy .tap { animation: cf-ripple 0.6s 5.4s both; }
  .v.on .c-a { animation: cf-out 0.2s 5.6s both; } .v.on .c-b { animation: cf-in 0.2s 5.65s both; }
}
@keyframes cf-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes cf-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes cf-out { to { opacity: 0; } }
@keyframes cf-draw { to { transform: scaleX(1); } }
@keyframes cf-grow { to { transform: scaleY(1); } }
@keyframes cf-ok { to { background: #2ebe6e; } }
@keyframes cf-press { 50% { transform: scale(0.96); } }
@keyframes cf-pulse { 50% { transform: scale(1.14); } }
@keyframes cf-ripple { 0% { opacity: 0.9; transform: scale(0.4); } 100% { opacity: 0; transform: scale(9); } }
@keyframes cf-pop { 0% { opacity: 0; transform: scale(0.6); } 100% { opacity: 1; transform: none; } }
@keyframes cf-shine { to { transform: translateX(120%); } }
@keyframes cf-hl { 0%, 100% { background: transparent; } 40%, 60% { background: rgba(74, 64, 224, 0.08); } }
@keyframes cf-pk1 { 0% { opacity: 0; transform: translate(40px, 0); } 15% { opacity: 1; } 85% { opacity: 1; } 100% { opacity: 0; transform: translate(104px, 0); } }
@keyframes cf-pk2 { 0% { opacity: 0; transform: translate(112px, 0); } 15% { opacity: 1; } 85% { opacity: 1; } 100% { opacity: 0; transform: translate(172px, 0); } }
@keyframes cf-card { 0% { opacity: 0; transform: translateY(14px) scale(0.98); } 12%, 85% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(-10px); } }
@keyframes cf-seg { 0% { transform: translateX(0); } 33% { transform: translateX(100%); } 66% { transform: translateX(200%); } }
@keyframes cf-ptr0 { 0% { opacity: 0; transform: translate(220px, 380px); } 20% { opacity: 1; } 80%, 90% { opacity: 1; transform: translate(150px, 596px); } 100% { opacity: 0; transform: translate(150px, 596px); } }

/* final frames when motion is reduced */
@media (prefers-reduced-motion: reduce) {
  .ph, .v { transition: none; }
  .stp i { background: #2ebe6e; } .stp i .ic { opacity: 1; }
  .rail::after { transform: scaleX(1); }
  .arrow i { transform: none; } .arrow .ic { opacity: 1; } .done { opacity: 1; }
  .a-usd { opacity: 1; }
  .cur-ptr { display: none; }
}

@media (max-width: 959px) {
  .cf { padding: 56px 0 40px; }
  .cf-body { grid-template-columns: 1fr; gap: 28px; }
  .cf-stage { order: -1; }
  .cf-t { font-size: 1.2rem; }
  .ph { transform: none; }
}
</style>
