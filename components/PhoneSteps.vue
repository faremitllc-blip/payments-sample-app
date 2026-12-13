<template>
  <section ref="root" class="ps" aria-labelledby="ps-title">
    <!-- icons used inside the phone screens -->
    <svg width="0" height="0" style="position: absolute" aria-hidden="true" focusable="false">
      <defs>
        <symbol id="pi-send" viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" /></symbol>
        <symbol id="pi-recv" viewBox="0 0 24 24"><path d="M17 7 7 17M15 17H7V9" /></symbol>
        <symbol id="pi-bank" viewBox="0 0 24 24"><path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" /></symbol>
        <symbol id="pi-more" viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18" cy="12" r="1.2" /></symbol>
        <symbol id="pi-bell" viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" /></symbol>
        <symbol id="pi-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></symbol>
        <symbol id="pi-lock" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="3" /><path d="M8 10V8a4 4 0 0 1 8 0v2" /></symbol>
        <symbol id="pi-eye" viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></symbol>
        <symbol id="pi-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></symbol>
        <symbol id="pi-back" viewBox="0 0 24 24"><path d="m15 6-6 6 6 6" /></symbol>
      </defs>
    </svg>

    <header class="ps-head">
      <h2 id="ps-title">Three steps from sign up to sent.</h2>
      <p>Money arrives by bank transfer or USDC, lands in a wallet that is yours, and leaves for any wallet address.</p>
    </header>

    <!-- Phones only: pick the step by tapping, because there is no room to pin the phone while scrolling -->
    <div class="ps-tabs" role="group" aria-label="Choose a step">
      <button v-for="(t, i) in tabs" :key="t" type="button" :aria-current="idx === i ? 'step' : undefined" :class="{ on: idx === i }" @click="idx = i">
        <b>{{ i + 1 }}</b>{{ t }}
      </button>
    </div>

    <div class="ps-body" :style="{ '--fill': ((idx * 2 + 1) / 6) * 100 + '%' }">
      <ol class="ps-steps">
        <li v-for="(s, i) in steps" :key="s.title" :ref="(el) => (stepEls[i] = el as HTMLElement)" class="ps-step" :class="{ 'is-on': idx === i }">
          <div class="ps-step-in">
            <span class="ps-mark" aria-hidden="true">{{ i + 1 }}</span>
            <h3>{{ s.title }}</h3>
            <p>{{ s.body }}</p>
            <ul>
              <li v-for="b in s.points" :key="b"><svg class="ps-tick" aria-hidden="true"><use href="#pi-check" /></svg>{{ b }}</li>
            </ul>
            <NuxtLink :to="s.to" class="ps-cta">{{ s.cta }}</NuxtLink>
          </div>
        </li>
      </ol>

      <div ref="stage" class="ps-stage" @pointermove="tilt" @pointerleave="untilt">
        <div ref="phone" class="ph" aria-hidden="true">
          <span class="ph-btn ph-btn-a" /><span class="ph-btn ph-btn-b" /><span class="ph-btn ph-btn-c" /><span class="ph-btn ph-btn-d" />
          <div class="ph-screen">
            <span class="ph-island"><i /></span>
            <div class="ph-status"><span>9:41</span><span class="ph-sig"><i /><i /><i /><b /></span></div>

            <!-- 1 · Sign up -->
            <div class="ph-view" :class="{ on: idx === 0 }">
              <div class="ph-logo"><span class="ph-logo-mark">M</span>Mondo</div>
              <div class="ph-prog"><i class="on" /><i /><i /></div>
              <h4>Create your account</h4>
              <p class="ph-sub">Email and a password. It takes under a minute.</p>

              <div class="ph-input on a1">
                <svg class="ph-ic"><use href="#pi-mail" /></svg>
                <span><small>Email</small>{{ typed }}<i class="ph-caret" /></span>
              </div>
              <div class="ph-input a2">
                <svg class="ph-ic"><use href="#pi-lock" /></svg>
                <span><small>Password</small>{{ dots }}</span>
                <svg class="ph-ic ph-dim"><use href="#pi-eye" /></svg>
              </div>
              <div class="ph-meter a3"><i /><i /><i /><i class="off" /><em>Strong</em></div>

              <div class="ph-button a4">Create account</div>
              <div class="ph-or a4"><i /><span>or</span><i /></div>
              <div class="ph-button ph-button-ghost a5"><b class="ph-g">G</b>Continue with Google</div>
              <p class="ph-fine a5">Already have an account? <b>Log in</b></p>
            </div>

            <!-- 2 · Wallet -->
            <div class="ph-view" :class="{ on: idx === 1 }">
              <div class="ph-toast"><span class="ph-toast-ic"><svg class="ph-ic"><use href="#pi-recv" /></svg></span><span><b>Bank top-up received</b><small>+250.00 USDC · SEPA</small></span></div>

              <div class="ph-top">
                <span class="ph-avatar">A</span>
                <span class="ph-who"><small>Welcome back</small>Amina</span>
                <span class="ph-bell"><svg class="ph-ic"><use href="#pi-bell" /></svg><i /></span>
              </div>
              <p class="ph-label">Total balance</p>
              <p class="ph-amount"><span>{{ balWhole }}</span><span class="ph-dec">{{ balDec }}</span><em>USDC</em></p>

              <div class="ph-card">
                <span class="ph-card-brand">Mondo wallet</span>
                <span class="ph-card-net">USDC · Polygon</span>
                <span class="ph-card-addr">0x7a3f 4c21 ···· 91c2</span>
                <span class="ph-card-shine" />
              </div>

              <div class="ph-quick">
                <span><i><svg class="ph-ic"><use href="#pi-send" /></svg></i>Send</span>
                <span><i><svg class="ph-ic"><use href="#pi-recv" /></svg></i>Receive</span>
                <span><i><svg class="ph-ic"><use href="#pi-bank" /></svg></i>Bank</span>
                <span><i><svg class="ph-ic"><use href="#pi-more" /></svg></i>More</span>
              </div>

              <div class="ph-sheet">
                <div class="ph-sheet-head"><b>Transactions</b><span>See all</span></div>
                <div class="ph-tx ph-tx-new"><i class="in"><svg class="ph-ic"><use href="#pi-recv" /></svg></i><span>Bank top-up<small>SEPA · Just now</small></span><em><b class="up">+250.00</b><small>Completed</small></em></div>
                <div class="ph-tx"><i class="out"><svg class="ph-ic"><use href="#pi-send" /></svg></i><span>Sent to 0x91…c4<small>USDC · Yesterday</small></span><em><b class="down">−40.00</b><small>Completed</small></em></div>
                <div class="ph-tx"><i class="in"><svg class="ph-ic"><use href="#pi-recv" /></svg></i><span>Bank top-up<small>ACH · 3 days ago</small></span><em><b class="up">+120.00</b><small>Completed</small></em></div>
              </div>
            </div>

            <!-- 3 · Send -->
            <div class="ph-view" :class="{ on: idx === 2 }">
              <div class="ph-nav"><span class="ph-nav-back"><svg class="ph-ic"><use href="#pi-back" /></svg></span><b>Send USDC</b><span class="ph-nav-back ph-nav-ghost" /></div>

              <p class="ph-label ph-center">Amount</p>
              <p class="ph-big"><span>40</span><span class="ph-dec">.00</span><em>USDC</em></p>
              <p class="ph-hint">Balance 1,240.50 USDC</p>

              <div class="ph-to">
                <span class="ph-id" />
                <span><small>To</small>0x91c4 ···· e2a7</span>
                <em>Polygon</em>
              </div>
              <div class="ph-rows">
                <div><span>From</span><b>Mondo wallet</b></div>
                <div><span>Network</span><b>Polygon</b></div>
              </div>

              <div class="ph-send">
                <span class="ph-send-a">Send 40.00 USDC</span>
                <span class="ph-send-b"><svg class="ph-ic"><use href="#pi-check" /></svg>Sent</span>
              </div>

              <div class="ph-status-card">
                <p>Payment status</p>
                <ol>
                  <li class="s1"><i><svg class="ph-ic"><use href="#pi-check" /></svg></i><span>Submitted</span></li>
                  <li class="s2"><i><svg class="ph-ic"><use href="#pi-check" /></svg><u /></i><span>Confirming</span></li>
                  <li class="s3"><i><svg class="ph-ic"><use href="#pi-check" /></svg></i><span>Completed</span></li>
                </ol>
              </div>
            </div>

            <span class="ph-home" />
            <span class="ph-glare" />
          </div>
        </div>
        <p class="ps-note">Example screens with made-up numbers.</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const props = defineProps({
  signup: { type: String, default: '/signup' },
  wallet: { type: String, default: '/signup' },
})

const tabs = ['Sign up', 'Wallet', 'Send']
const steps = computed(() => [
  {
    title: 'Sign up',
    body: 'Use your email and a password, or continue with Google. It takes under a minute.',
    points: ['No card needed to start', 'Identity check only when you add bank details', 'Your account, your wallet, your address'],
    to: props.signup,
    cta: 'Create an account',
  },
  {
    title: 'Create your wallet',
    body: 'One tap gives you a USDC wallet and an address that is yours to share. Verify your identity to add bank details.',
    points: ['Share your address to get paid', 'Bank details in USD, EUR or GBP once verified', 'Everything that arrives shows up as USDC'],
    to: props.wallet,
    cta: 'Open my wallet',
  },
  {
    title: 'Get paid and send',
    body: 'Receive by bank transfer or USDC, then send USDC to any wallet address. Every payment shows its status.',
    points: ['Review before anything leaves', 'Follow each payment from submitted to completed', 'Your history stays in Activity'],
    to: '/send',
    cta: 'Send USDC',
  },
])

const idx = ref(0)
const wide = ref(true)
const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const phone = ref<HTMLElement | null>(null)
const stepEls: HTMLElement[] = []
let io: IntersectionObserver | null = null
let mq: MediaQueryList | null = null
let reduced = false

// Sign-up: the email and password are typed in, one character at a time.
const EMAIL = 'amina@example.com'
const typed = ref('')
const dots = ref('')
let timers: number[] = []
function typeIn() {
  timers.forEach(clearTimeout); timers = []
  if (reduced) { typed.value = EMAIL; dots.value = '••••••••••'; return }
  typed.value = ''; dots.value = ''
  for (let i = 1; i <= EMAIL.length; i++) timers.push(window.setTimeout(() => (typed.value = EMAIL.slice(0, i)), 600 + i * 70))
  for (let i = 1; i <= 10; i++) timers.push(window.setTimeout(() => (dots.value = '•'.repeat(i)), 600 + EMAIL.length * 70 + 250 + i * 60))
}

// The balance counts up each time the wallet screen comes into view.
const bal = ref(1240.5)
let raf = 0
function countUp() {
  cancelAnimationFrame(raf)
  if (reduced) { bal.value = 1240.5; return }
  const start = performance.now()
  bal.value = 0
  const tick = (t: number) => {
    const p = Math.min(1, (t - start - 350) / 1100)
    if (p > 0) bal.value = 1240.5 * (1 - Math.pow(1 - p, 3))
    if (p < 1) raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
}
const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const balWhole = computed(() => fmt(bal.value).split('.')[0])
const balDec = computed(() => '.' + fmt(bal.value).split('.')[1])
watch(idx, (v) => { if (v === 1) countUp(); if (v === 0) typeIn() })

// The phone leans a few degrees toward the pointer.
let frame = 0
function tilt(e: PointerEvent) {
  if (reduced || !phone.value || !stage.value) return
  const r = stage.value.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5
  const y = (e.clientY - r.top) / r.height - 0.5
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    phone.value?.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`)
    phone.value?.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`)
  })
}
function untilt() {
  phone.value?.style.setProperty('--rx', '0deg')
  phone.value?.style.setProperty('--ry', '0deg')
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  typeIn()
  mq = window.matchMedia('(min-width: 960px)')
  wide.value = mq.matches
  mq.addEventListener('change', onMq)
  if ('IntersectionObserver' in window) {
    // The step crossing a band through the middle of the screen is the active one.
    io = new IntersectionObserver(
      (entries) => {
        if (!wide.value) return
        entries.forEach((e) => { if (e.isIntersecting) idx.value = stepEls.indexOf(e.target as HTMLElement) })
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    )
    stepEls.forEach((el) => el && io!.observe(el))
  }
})
function onMq(e: MediaQueryListEvent) { wide.value = e.matches }
onBeforeUnmount(() => {
  io?.disconnect()
  mq?.removeEventListener('change', onMq)
  cancelAnimationFrame(raf)
  cancelAnimationFrame(frame)
  timers.forEach(clearTimeout)
})
</script>

<style scoped>
.ps {
  --ps-ink: #0c1445; --ps-mute: #566090; --ps-line: rgba(40, 70, 160, 0.18); --ps-blue: #3b6bff;
  --ps-grad: linear-gradient(90deg, #ff7a45, #7a6cff 55%, #2f9bff);
  padding: 88px 0 56px;
  position: relative;
}
html[data-mo-theme='dark'] .ps { --ps-ink: #f1f4ff; --ps-mute: #a3aed8; --ps-line: rgba(160, 190, 255, 0.22); }

.ps-head { max-width: 760px; margin: 0 0 40px; }
.ps-head h2 { margin: 0 0 14px; font-family: 'Outfit', sans-serif; font-weight: 800; font-size: clamp(2.2rem, 5vw, 3.6rem); line-height: 1.02; letter-spacing: -0.035em; color: var(--ps-ink); text-wrap: balance; }
.ps-head p { margin: 0; max-width: 52ch; font-size: 1.1rem; line-height: 1.6; color: var(--ps-mute); }

/* ---- steps (left) ---- */
.ps-body { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 56px; align-items: start; }
.ps-steps { list-style: none; margin: 0; padding: 0; position: relative; }
.ps-steps::before, .ps-steps::after { content: ''; position: absolute; left: 15px; top: 0; width: 2px; border-radius: 2px; }
.ps-steps::before { bottom: 0; background: var(--ps-line); }
.ps-steps::after { height: var(--fill); background: linear-gradient(180deg, #ff7a45, #7a6cff 55%, #2f9bff); transition: height 0.6s cubic-bezier(0.3, 0.7, 0.2, 1); }
.ps-step { min-height: 76vh; display: flex; flex-direction: column; justify-content: center; padding-left: 64px; opacity: 0.3; transition: opacity 0.45s ease-out; }
.ps-step.is-on { opacity: 1; }
.ps-step-in { position: relative; max-width: 460px; }
.ps-mark { z-index: 1; position: absolute; left: -64px; top: 6px; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; font: 800 0.9rem/1 'Outfit', sans-serif; color: var(--ps-mute); background: #f3f5fc; box-shadow: inset 0 0 0 2px var(--ps-line); transition: color 0.3s, background 0.3s, box-shadow 0.3s; }
:global(html[data-mo-theme='dark']) .ps-mark { background: #060c24; }
.ps-step.is-on .ps-mark { color: #fff; background: linear-gradient(135deg, #ff7a45, #7a6cff 60%, #3b6bff); box-shadow: none; }
.ps-step h3 { margin: 0 0 12px; font-family: 'Outfit', sans-serif; font-weight: 800; font-size: clamp(1.9rem, 3.4vw, 2.8rem); line-height: 1.04; letter-spacing: -0.03em; color: var(--ps-ink); }
.ps-step p { margin: 0 0 20px; font-size: 1.06rem; line-height: 1.65; color: var(--ps-mute); }
.ps-step ul { list-style: none; margin: 0 0 28px; padding: 0; display: grid; gap: 10px; }
.ps-step li { display: flex; align-items: flex-start; gap: 10px; font-size: 0.98rem; line-height: 1.45; color: var(--ps-ink); }
.ps-tick { flex: none; width: 18px; height: 18px; margin-top: 1px; padding: 3px; border-radius: 50%; fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; background: #2ebe6e; }
.ps-cta { display: inline-flex; align-items: center; height: 48px; padding: 0 24px; border-radius: 999px; font-weight: 700; color: #fff; text-decoration: none; background: linear-gradient(135deg, #5b8cff, #3b55e6); box-shadow: 0 10px 24px rgba(59, 85, 230, 0.35); transition: transform 0.2s, box-shadow 0.2s; }
.ps-cta:hover { transform: translateY(-2px); box-shadow: 0 14px 28px rgba(59, 85, 230, 0.45); }
.ps-cta:focus-visible, .ps-tabs button:focus-visible { outline: 3px solid #5b8cff; outline-offset: 3px; }

/* ---- the phone stage (right) ---- */
.ps-stage { position: sticky; top: max(24px, calc(50vh - 350px)); height: 700px; display: grid; place-items: center; align-content: center; }
.ps-stage::before { content: ''; position: absolute; inset: -10% -18%; z-index: 0; pointer-events: none; -webkit-mask-image: radial-gradient(closest-side, #000 35%, transparent 100%); mask-image: radial-gradient(closest-side, #000 35%, transparent 100%);
  background: radial-gradient(360px 300px at 22% 28%, rgba(255, 140, 90, 0.22), transparent 70%), radial-gradient(400px 340px at 78% 76%, rgba(80, 140, 255, 0.26), transparent 70%); }
html[data-mo-theme='dark'] .ps-stage::before { background: radial-gradient(360px 300px at 22% 28%, rgba(255, 122, 69, 0.16), transparent 70%), radial-gradient(400px 340px at 78% 76%, rgba(60, 120, 255, 0.28), transparent 70%); }
.ps-note { position: relative; margin: 14px 0 0; font-size: 0.8rem; color: var(--ps-mute); }

/* ---- the phone ---- */
.ph { --rx: 0deg; --ry: 0deg; position: relative; z-index: 1; width: 308px; padding: 11px; border-radius: 52px; transform: perspective(1400px) rotateX(var(--rx)) rotateY(var(--ry)); transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.3, 1);
  background: linear-gradient(145deg, #3a4260, #11152b 38%, #2a3150 72%, #0c1022);
  box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.16) inset, 0 2px 0 rgba(255, 255, 255, 0.2) inset, 0 50px 80px -20px rgba(20, 30, 90, 0.55), 0 18px 30px -10px rgba(20, 30, 90, 0.35); }
.ph-btn { position: absolute; width: 3px; border-radius: 2px; background: linear-gradient(90deg, #1b2038, #4a5378); }
.ph-btn-a { left: -3px; top: 96px; height: 24px; } .ph-btn-b { left: -3px; top: 142px; height: 46px; } .ph-btn-c { left: -3px; top: 198px; height: 46px; } .ph-btn-d { right: -3px; top: 160px; height: 76px; }
.ph-screen { position: relative; height: 612px; border-radius: 42px; overflow: hidden; color: #eef1ff; font-size: 12px; -webkit-font-smoothing: antialiased;
  background: radial-gradient(260px 180px at 90% 0%, rgba(90, 110, 255, 0.28), transparent 70%), linear-gradient(180deg, #0b1030, #0f1540 62%, #0b1130); }
.ph-island { position: absolute; z-index: 5; top: 10px; left: 50%; width: 88px; height: 26px; margin-left: -44px; border-radius: 16px; background: #02040b; }
.ph-island i { position: absolute; right: 12px; top: 8px; width: 9px; height: 9px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #2b3a7a, #0a0f24 70%); }
.ph-status { position: absolute; z-index: 4; top: 16px; left: 28px; right: 26px; display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 12px; color: #fff; }
.ph-sig { display: inline-flex; align-items: flex-end; gap: 2px; }
.ph-sig i { width: 3px; border-radius: 1px; background: #fff; } .ph-sig i:nth-child(1) { height: 4px; } .ph-sig i:nth-child(2) { height: 6px; } .ph-sig i:nth-child(3) { height: 8px; }
.ph-sig b { width: 16px; height: 8px; margin-left: 5px; border-radius: 3px; border: 1px solid #fff; background: linear-gradient(90deg, #fff 72%, transparent 72%); }
.ph-home { position: absolute; z-index: 6; left: 50%; bottom: 7px; width: 100px; height: 4px; margin-left: -50px; border-radius: 4px; background: rgba(255, 255, 255, 0.6); }
.ph-glare { position: absolute; inset: 0; z-index: 7; pointer-events: none; background: linear-gradient(115deg, rgba(255, 255, 255, 0.09), transparent 32%); }

/* screens sit on top of each other; the active one fades in */
.ph-view { position: absolute; inset: 0; padding: 56px 20px 24px; opacity: 0; transform: scale(0.985); filter: blur(5px); pointer-events: none; transition: opacity 0.45s ease, transform 0.55s cubic-bezier(0.2, 0.8, 0.3, 1), filter 0.45s ease; }
.ph-view.on { opacity: 1; transform: none; filter: none; }

.ph-ic { width: 18px; height: 18px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.ph-dim { color: #7f8bbf !important; }
.ph h4 { margin: 0 0 6px; font: 800 1.5rem/1.1 'Outfit', sans-serif; letter-spacing: -0.02em; color: #fff; }
.ph-sub { margin: 0 0 18px; font-size: 0.86rem; line-height: 1.45; color: #9aa6d6; }
.ph-label { margin: 0; font-size: 0.78rem; color: #8f9bd0; }
.ph-center { text-align: center; }
.ph-dec { font-size: 0.62em; font-weight: 700; color: #b8c4ee; }

/* 1 · sign up */
.ph-logo { display: flex; align-items: center; gap: 9px; margin-bottom: 16px; font: 800 1.05rem 'Outfit', sans-serif; color: #fff; }
.ph-logo-mark { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 9px; font-size: 0.95rem; color: #fff; background: linear-gradient(135deg, #ff9a6a, #5b8cff); }
.ph-prog { display: flex; gap: 5px; margin-bottom: 18px; }
.ph-prog i { flex: 1; height: 4px; border-radius: 4px; background: rgba(255, 255, 255, 0.14); }
.ph-prog i.on { background: linear-gradient(90deg, #ff9a6a, #5b8cff); }
.ph-input { display: flex; align-items: center; gap: 11px; margin-bottom: 10px; padding: 11px 14px; border-radius: 16px; background: rgba(255, 255, 255, 0.06); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.1); color: #fff; }
.ph-input.on { box-shadow: inset 0 0 0 1.5px #5b8cff, 0 0 0 4px rgba(91, 140, 255, 0.18); }
.ph-input > span { flex: 1; min-width: 0; font-size: 0.9rem; font-weight: 600; }
.ph-input small { display: block; margin-bottom: 2px; font-size: 0.66rem; font-weight: 500; color: #8f9bd0; }
.ph-input em { font-style: normal; }
.ph-input > .ph-ic:first-child { color: #9fb4ff; }
.ph-caret { display: inline-block; width: 2px; height: 1.05em; margin-left: 1px; vertical-align: -2px; background: #7fa2ff; animation: ph-caret 0.9s steps(1) infinite; }
.ph-meter { display: flex; align-items: center; gap: 5px; margin: 2px 2px 18px; }
.ph-meter i { width: 32px; height: 4px; border-radius: 3px; background: #2ebe6e; transform-origin: left; }
.ph-meter i.off { background: rgba(255, 255, 255, 0.14); }
.ph-meter em { margin-left: 8px; font-style: normal; font-weight: 700; font-size: 0.72rem; color: #2ebe6e; }
.ph-button { display: flex; align-items: center; justify-content: center; gap: 9px; height: 46px; border-radius: 16px; font-weight: 700; font-size: 0.92rem; color: #fff; background: linear-gradient(135deg, #5b8cff, #3b55e6); box-shadow: 0 12px 24px rgba(59, 85, 230, 0.45); }
.ph-button-ghost { background: rgba(255, 255, 255, 0.05); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22); }
.ph-g { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: #fff; color: #3b55e6; font-size: 0.78rem; }
.ph-or { display: flex; align-items: center; gap: 10px; margin: 14px 0; color: #7f8bbf; }
.ph-or i { flex: 1; height: 1px; background: rgba(255, 255, 255, 0.14); }
.ph-fine { margin: 16px 0 0; text-align: center; font-size: 0.8rem; color: #8f9bd0; }
.ph-fine b { color: #9fbbff; }

/* 2 · wallet */
.ph-toast { position: absolute; z-index: 4; top: 44px; left: 12px; right: 12px; display: flex; align-items: center; gap: 11px; padding: 10px 12px; border-radius: 20px; opacity: 0; background: rgba(245, 247, 255, 0.96); color: #0c1445; box-shadow: 0 16px 30px rgba(0, 0, 0, 0.4); }
.ph-toast-ic { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: #dff6e6; color: #1f8d4d; }
.ph-toast b { display: block; font-size: 0.82rem; font-weight: 800; }
.ph-toast small { font-size: 0.72rem; font-weight: 600; color: #4c5a86; }
.ph-top { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
.ph-avatar { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; font-weight: 800; background: linear-gradient(135deg, #ff9a6a, #ff5f8d); color: #fff; }
.ph-who { font: 800 0.98rem 'Outfit', sans-serif; color: #fff; line-height: 1.1; }
.ph-who small { display: block; font: 500 0.7rem 'Plus Jakarta Sans', sans-serif; color: #8f9bd0; }
.ph-bell { position: relative; margin-left: auto; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: rgba(255, 255, 255, 0.08); color: #dfe6ff; }
.ph-bell i { position: absolute; top: 7px; right: 8px; width: 8px; height: 8px; border-radius: 50%; background: #ff5f8d; box-shadow: 0 0 0 2px #10163e; }
.ph-amount { margin: 2px 0 14px; font: 800 2.1rem/1.1 'Outfit', sans-serif; letter-spacing: -0.03em; color: #fff; font-variant-numeric: tabular-nums; }
.ph-amount em { margin-left: 8px; padding: 3px 8px; vertical-align: 6px; border-radius: 999px; font: 800 0.66rem 'Plus Jakarta Sans', sans-serif; letter-spacing: 0.04em; font-style: normal; color: #bcd0ff; background: rgba(91, 140, 255, 0.2); }
.ph-card { position: relative; height: 122px; margin-bottom: 16px; padding: 14px 16px; border-radius: 20px; overflow: hidden; color: #fff; display: flex; flex-direction: column; justify-content: space-between;
  background: radial-gradient(130px 100px at 82% 14%, rgba(255, 150, 210, 0.95), transparent 70%), radial-gradient(140px 110px at 18% 96%, rgba(255, 140, 90, 0.9), transparent 70%), linear-gradient(135deg, #3b5cff, #6a3fe0 55%, #b04fd8); box-shadow: 0 16px 30px rgba(70, 60, 220, 0.42); }
.ph-card-brand { font: 800 0.9rem 'Outfit', sans-serif; }
.ph-card-net { position: absolute; top: 14px; right: 16px; font-weight: 700; font-size: 0.68rem; opacity: 0.9; }
.ph-card-addr { font: 700 0.86rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.05em; }
.ph-card-shine { position: absolute; inset: 0; background: linear-gradient(110deg, transparent 35%, rgba(255, 255, 255, 0.35) 50%, transparent 65%); transform: translateX(-120%); }
.ph-quick { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; text-align: center; font-weight: 700; font-size: 0.7rem; color: #cfd8ff; }
.ph-quick span { display: grid; justify-items: center; gap: 6px; }
.ph-quick i { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; color: #fff; background: rgba(255, 255, 255, 0.08); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12); }
.ph-quick span:first-child i { background: linear-gradient(135deg, #5b8cff, #3b55e6); box-shadow: 0 10px 18px rgba(59, 85, 230, 0.45); }
.ph-sheet { position: absolute; left: 0; right: 0; bottom: 0; padding: 14px 18px 26px; border-radius: 26px 26px 0 0; background: #f6f8ff; color: #0c1445; }
.ph-sheet-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.ph-sheet-head b { font: 800 0.9rem 'Outfit', sans-serif; }
.ph-sheet-head span { font-weight: 700; font-size: 0.72rem; color: #3b6bff; }
.ph-tx { display: flex; align-items: center; gap: 11px; padding: 8px 0; border-top: 1px solid rgba(12, 20, 69, 0.07); }
.ph-tx:first-of-type { border-top: 0; }
.ph-tx > i { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; }
.ph-tx > i.in { background: #dff6e6; color: #1f8d4d; } .ph-tx > i.out { background: #ffe3e3; color: #d03c3c; }
.ph-tx > span { flex: 1; font-weight: 700; font-size: 0.82rem; line-height: 1.2; }
.ph-tx small { display: block; font-weight: 500; font-size: 0.68rem; color: #6b7aa3; }
.ph-tx em { font-style: normal; text-align: right; line-height: 1.2; }
.ph-tx em b { display: block; font-weight: 800; font-size: 0.84rem; font-variant-numeric: tabular-nums; }
.ph-tx b.up { color: #1f8d4d; } .ph-tx b.down { color: #d03c3c; }

/* 3 · send */
.ph-nav { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; font: 800 1rem 'Outfit', sans-serif; color: #fff; }
.ph-nav-back { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: rgba(255, 255, 255, 0.08); }
.ph-nav-ghost { background: none; }
.ph-big { margin: 4px 0 2px; text-align: center; font: 800 3.4rem/1 'Outfit', sans-serif; letter-spacing: -0.04em; color: #fff; font-variant-numeric: tabular-nums; }
.ph-big em { margin-left: 8px; vertical-align: 16px; font: 800 0.72rem 'Plus Jakarta Sans', sans-serif; letter-spacing: 0.04em; font-style: normal; color: #bcd0ff; }
.ph-hint { margin: 0 0 20px; text-align: center; font-size: 0.78rem; color: #8f9bd0; }
.ph-to { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; padding: 12px 14px; border-radius: 18px; background: rgba(255, 255, 255, 0.06); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.1); font: 600 0.9rem 'Plus Jakarta Sans', sans-serif; color: #fff; }
.ph-to small { display: block; margin-bottom: 2px; font-size: 0.66rem; font-weight: 500; color: #8f9bd0; }
.ph-to > span:nth-child(2) { flex: 1; }
.ph-to em { font-style: normal; padding: 3px 9px; border-radius: 999px; font-weight: 700; font-size: 0.66rem; color: #cbb8ff; background: rgba(122, 108, 255, 0.22); }
.ph-id { flex: none; width: 34px; height: 34px; border-radius: 12px; background: conic-gradient(from 40deg, #ff9a6a, #ff5f8d, #7a6cff, #3b6bff, #ff9a6a); }
.ph-rows { display: grid; gap: 8px; margin: 0 4px 16px; font-size: 0.8rem; }
.ph-rows div { display: flex; justify-content: space-between; color: #8f9bd0; } .ph-rows b { color: #fff; font-weight: 700; }
.ph-send { position: relative; height: 48px; border-radius: 16px; font-weight: 700; font-size: 0.94rem; color: #fff; background: linear-gradient(135deg, #5b8cff, #3b55e6); box-shadow: 0 12px 24px rgba(59, 85, 230, 0.45); }
.ph-send > span { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 7px; }
.ph-send-b { opacity: 0; }
.ph-status-card { margin-top: 16px; padding: 14px 16px; border-radius: 20px; background: rgba(255, 255, 255, 0.06); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.1); }
.ph-status-card p { margin: 0 0 10px; font: 800 0.8rem 'Outfit', sans-serif; color: #fff; }
.ph-status-card ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; position: relative; }
.ph-status-card ol::before { content: ''; position: absolute; left: 10px; top: 12px; bottom: 12px; width: 2px; background: rgba(255, 255, 255, 0.12); }
.ph-status-card li { position: relative; display: flex; align-items: center; gap: 12px; font-size: 0.84rem; font-weight: 600; color: #fff; }
.ph-status-card li i { position: relative; flex: none; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: #2ebe6e; color: #fff; }
.ph-status-card li i .ph-ic { width: 13px; height: 13px; stroke-width: 3; }
.ph-status-card li i u { position: absolute; inset: -2px; border-radius: 50%; border: 2px solid transparent; border-top-color: #9fbbff; opacity: 0; }


/* airy light screens: pale blue ground, white tiles, one dark-ink hierarchy */
.ph-screen { color: #0c1445; background: linear-gradient(180deg, #f3f6ff, #eaf0ff); }
.ph-status, .ph-nav, .ph h4, .ph-logo, .ph-who, .ph-amount, .ph-big, .ph-rows b, .ph-status-card p, .ph-status-card li { color: #0c1445; }
.ph-sig i { background: #0c1445; } .ph-sig b { border-color: #0c1445; background: linear-gradient(90deg, #0c1445 72%, transparent 72%); }
.ph-home { background: rgba(12, 20, 69, 0.45); }
.ph-glare { background: linear-gradient(115deg, rgba(255, 255, 255, 0.35), transparent 30%); }
.ph-sub, .ph-label, .ph-who small, .ph-input small, .ph-to small, .ph-hint, .ph-fine, .ph-rows div, .ph-input > span small { color: #6b7aa3; }
.ph-dec { color: #5a6ba0; }
.ph-input, .ph-to, .ph-status-card, .ph-button-ghost { background: #fff; box-shadow: 0 1px 0 rgba(12, 20, 69, 0.04), 0 8px 20px -10px rgba(40, 70, 160, 0.25); color: #0c1445; }
.ph-input.on { box-shadow: inset 0 0 0 1.5px #5b8cff, 0 0 0 4px rgba(91, 140, 255, 0.16); }
.ph-input > .ph-ic:first-child { color: #3b6bff; } .ph-dim { color: #9aa6d0 !important; }
.ph-prog i { background: rgba(12, 20, 69, 0.1); } .ph-prog i.on { background: linear-gradient(90deg, #ff9a6a, #5b8cff); }
.ph-meter i.off { background: rgba(12, 20, 69, 0.1); }
.ph-or { color: #8a96bd; } .ph-or i { background: rgba(12, 20, 69, 0.1); }
.ph-fine b { color: #3b6bff; }
.ph-g { background: #eef2ff; }
.ph-caret { background: #3b6bff; }
.ph-bell, .ph-nav-back { background: #fff; color: #0c1445; box-shadow: 0 6px 14px -8px rgba(40, 70, 160, 0.35); } .ph-nav-ghost { background: none; box-shadow: none; }
.ph-bell i { box-shadow: 0 0 0 2px #fff; }
.ph-amount em, .ph-big em { color: #3b6bff; background: rgba(59, 107, 255, 0.12); }
.ph-big em { background: none; }
.ph-quick { color: #3a4678; }
.ph-quick i { color: #3b6bff; background: #fff; box-shadow: 0 8px 16px -10px rgba(40, 70, 160, 0.45); }
.ph-quick span:first-child i { color: #fff; background: linear-gradient(135deg, #5b8cff, #3b55e6); box-shadow: 0 10px 18px rgba(59, 85, 230, 0.4); }
.ph-sheet { background: #fff; box-shadow: 0 -14px 30px -18px rgba(40, 70, 160, 0.4); }
.ph-to em { color: #5a3fe0; background: rgba(122, 108, 255, 0.14); }
.ph-status-card ol::before { background: rgba(12, 20, 69, 0.12); }
.ph-status-card li { color: #0c1445; }
.ph-island { background: #05070f; }
.ph-status { color: #0c1445; }

/* ---- motion: runs only when a screen becomes active, and never with reduced motion ---- */
@media (prefers-reduced-motion: no-preference) {
  .ph-view.on .a1 { animation: ph-rise 0.5s 0.15s both; }
  .ph-view.on .a2 { animation: ph-rise 0.5s 0.3s both; }
  .ph-view.on .a3 { animation: ph-rise 0.5s 0.45s both; }
  .ph-view.on .a4 { animation: ph-rise 0.5s 0.6s both; }
  .ph-view.on .a5 { animation: ph-rise 0.5s 0.75s both; }
  .ph-view.on .ph-meter i:nth-child(1) { animation: ph-fill 0.3s 3.0s both; } .ph-view.on .ph-meter i:nth-child(2) { animation: ph-fill 0.3s 3.15s both; } .ph-view.on .ph-meter i:nth-child(3) { animation: ph-fill 0.3s 3.3s both; }
  .ph-view.on .ph-card-shine { animation: ps-shine 5s 1s ease-in-out infinite; }
  .ph-view.on .ph-toast { animation: ph-toast 4.2s 1.5s both; }
  .ph-view.on .ph-tx-new { animation: ph-flash 2.4s 1.9s both; }
  .ph-view.on .ph-send { animation: ph-press 0.35s 0.9s both; }
  .ph-view.on .ph-send { animation: ph-press 0.35s 0.9s both, ph-green 0.3s 1.1s both; }
  .ph-view.on .ph-send-a { animation: ph-out 0.25s 1.1s both; }
  .ph-view.on .ph-send-b { animation: ph-in 0.3s 1.2s both; }
  .ph-view.on .ph-status-card { animation: ph-rise 0.5s 1.2s both; }
  .ph-view.on .s1 > i, .ph-view.on .s1 > span { animation: ph-pop 0.35s 1.7s both; }
  .ph-view.on .s2 > i { background: rgba(12, 20, 69, 0.12); animation: ph-pop 0.35s 2.1s both, ph-ok 0.01s 3.3s both; }
  .ph-view.on .s2 > span { animation: ph-in 0.3s 2.1s both; }
  .ph-view.on .s2 > i .ph-ic { opacity: 0; animation: ph-in 0.3s 3.3s both; }
  .ph-view.on .s2 > i u { animation: ph-spin 0.6s 2.1s linear 2, ph-show 1.2s 2.1s both; }
  .ph-view.on .s3 > i { background: rgba(12, 20, 69, 0.12); animation: ph-pop 0.35s 3.5s both, ph-ok 0.01s 4.4s both; }
  .ph-view.on .s3 > span { animation: ph-in 0.3s 3.5s both; }
  .ph-view.on .s3 > i .ph-ic { opacity: 0; animation: ph-in 0.3s 4.4s both; }
}
@keyframes ph-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes ph-caret { 50% { opacity: 0; } }
@keyframes ph-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes ph-toast { 0% { opacity: 0; transform: translateY(-130%); } 10%, 82% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(-130%); } }
@keyframes ph-flash { from { background: rgba(46, 190, 110, 0.22); } to { background: transparent; } }
@keyframes ph-press { 50% { transform: scale(0.96); } }
@keyframes ph-out { to { opacity: 0; } }
@keyframes ph-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes ph-green { to { background-image: linear-gradient(135deg, #2ebe6e, #1f9a58); } }
@keyframes ph-pop { from { transform: scale(0.4); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes ph-ok { to { background: #2ebe6e; } }
@keyframes ph-spin { to { transform: rotate(360deg); } }
@keyframes ph-show { 0% { opacity: 0; } 5%, 95% { opacity: 1; } 100% { opacity: 0; } }
@keyframes ps-shine { 0%, 55% { transform: translateX(-120%); } 85%, 100% { transform: translateX(120%); } }

/* ---- phones and small windows: tabs and one step at a time ---- */
.ps-tabs { display: none; }
@media (max-width: 959px) {
  .ps { padding: 56px 0 40px; }
  .ps-head { margin-bottom: 24px; }
  .ps-tabs { display: flex; gap: 8px; margin-bottom: 20px; overflow-x: auto; }
  .ps-tabs button { flex: 1 0 auto; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 44px; padding: 0 16px; border: 0; border-radius: 999px; font: 700 0.9rem 'Plus Jakarta Sans', sans-serif; color: var(--ps-mute); background: transparent; box-shadow: inset 0 0 0 1.5px var(--ps-line); cursor: pointer; }
  .ps-tabs button b { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; font-size: 0.75rem; box-shadow: inset 0 0 0 1.5px currentColor; }
  .ps-tabs button.on { color: #fff; box-shadow: none; background: linear-gradient(135deg, #5b8cff, #3b55e6); }
  .ps-tabs button.on b { box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.7); }
  .ps-body { grid-template-columns: 1fr; gap: 28px; }
  .ps-steps::before, .ps-steps::after, .ps-mark { display: none; }
  .ps-step { display: none; min-height: 0; padding: 0; opacity: 1; }
  .ps-step.is-on { display: flex; }
  .ps-stage { position: relative; top: 0; height: auto; padding: 8px 0 8px; }
  .ps-stage::before { inset: 0; }
  .ph { transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ph, .ph-view, .ps-step, .ps-steps::after { transition: none; }
  .ph-view { filter: none; }
  .ph-toast { display: none; }
  .ph-send-a { opacity: 0; } .ph-send-b { opacity: 1; }
  .ph-send { background-image: linear-gradient(135deg, #2ebe6e, #1f9a58); }
  .ph-status-card li:nth-child(n + 2) span { opacity: 1; }
}
</style>
