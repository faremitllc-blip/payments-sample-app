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

            <!-- 3 · Send: a short film that loops while this step is active -->
            <div class="ph-view ph-film" :class="[{ on: idx === 2 }, 'sc' + scene]">
              <!-- A · send -->
              <div class="sc-a">
                <p class="ph-kick">Mondo transfer</p>
                <h4>Send money</h4>
                <div class="ph-to">
                  <span class="ph-id" />
                  <span><small>To</small>0x91c4 ···· e2a7</span>
                  <em>Polygon</em>
                </div>
                <p class="ph-label ph-center ph-youSend">You send</p>
                <p class="ph-big"><span>{{ fmtW(sendAmt) }}</span><span class="ph-dec">{{ fmtD(sendAmt) }}</span></p>
                <p class="ph-pill"><span>USDC</span> to <span>Polygon</span></p>
                <p class="ph-hint">You see the network fee before anything leaves.</p>
                <div class="ph-from"><span class="ph-from-ic">M</span><span><b>From Mondo wallet</b><small>Balance 1,240.50 USDC</small></span></div>
                <div class="ph-button ph-sendbtn"><span class="lbl-a">Send 500 USDC</span><span class="lbl-b"><u />Sending</span><i class="ph-tap" /></div>
              </div>
              <!-- B · settling -->
              <div class="sc-b">
                <p class="ph-kick ph-center">Polygon network</p>
                <h4 class="ph-center">Settling your payment</h4>
                <p class="ph-chip">500 USDC → 0x91c4…e2a7</p>
                <div class="ph-orbit">
                  <span class="ph-spin"><i /></span><span class="ph-link" /><span class="ph-ring r1" /><span class="ph-ring r2" /><span class="ph-ring r3" />
                  <span class="ph-hub"><b>M</b></span>
                  <span class="ph-end ph-end-l"><i>You</i></span>
                  <span class="ph-end ph-end-r"><i>0x91</i></span>
                  <span class="ph-coin">$</span>
                  <span class="ph-cap ph-cap-l"><b>Your wallet</b>Mondo</span>
                  <span class="ph-cap ph-cap-r"><b>Recipient</b>Any address</span>
                </div>
                <div class="ph-steps3">
                  <span class="t1"><i /> Submitted</span><span class="t2"><i /> Confirming</span><span class="t3"><i /> Completed</span>
                </div>
              </div>
              <!-- C · received -->
              <div class="sc-c">
                <span class="ph-check"><i /><svg class="ph-ic"><use href="#pi-check" /></svg></span>
                <p class="ph-kick ph-center ph-ok">Payment completed</p>
                <p class="ph-big ph-big-c"><span>{{ fmtW(recvAmt) }}</span><span class="ph-dec">{{ fmtD(recvAmt) }}</span><em>USDC</em></p>
                <div class="ph-to ph-to-c"><span class="ph-id" /><span><small>Sent to</small>0x91c4 ···· e2a7</span><em>Just now</em></div>
                <div class="ph-rows ph-rows-c">
                  <div><span>Network</span><b>Polygon</b></div>
                  <div><span>Network fee</span><b>0.01 USDC</b></div>
                  <div><span>Time</span><b>4 seconds</b></div>
                </div>
                <div class="ph-button ph-ghostbtn">View in Activity</div>
              </div>
              <!-- D · splash -->
              <div class="sc-d">
                <span class="ph-logo-mark ph-logo-xl">M</span>
                <p class="ph-splash-t">Mondo</p>
                <p class="ph-splash-s">Send USDC to any wallet address.</p>
              </div>
              <span class="ph-cursor" />
            </div>

            <span class="ph-home" />
            <span class="ph-glare" />
          </div>
        </div>
        <div v-show="idx === 2" class="ps-dots" role="group" aria-label="Scene">
          <button v-for="(n, i) in ['Send', 'Settle', 'Done', 'Mondo']" :key="n" type="button" :class="{ on: scene === i }" :aria-label="n" @click="playFilm(i)"><i /></button>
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

// Step 3 plays as a short loop: send, settle, done, splash.
const scene = ref(0)
const sendAmt = ref(500)
const recvAmt = ref(500)
let film: number[] = []
let raf2 = 0
const FILM = [4400, 3900, 3800, 2200]
const fmtW = (n: number) => Math.floor(n + 1e-6).toLocaleString('en-US', { maximumFractionDigits: 0 })
const fmtD = (n: number) => '.' + (n - Math.floor(n)).toFixed(2).slice(2)
function tween(r: { value: number }, to: number, ms: number, delay: number) {
  const st = performance.now() + delay
  const tick = (t: number) => {
    const p = Math.min(1, Math.max(0, (t - st) / ms))
    r.value = to * (1 - Math.pow(1 - p, 3))
    if (p < 1) raf2 = requestAnimationFrame(tick)
  }
  r.value = 0
  raf2 = requestAnimationFrame(tick)
}
function stopFilm() { film.forEach(clearTimeout); film = []; cancelAnimationFrame(raf2) }
function playFilm(from = 0) {
  stopFilm()
  if (reduced) { scene.value = from === 0 ? 2 : from; return }
  let t = 0
  FILM.forEach((d, i) => {
    if (i < from) return
    film.push(window.setTimeout(() => {
      scene.value = i
      if (i === 0) tween(sendAmt, 500, 900, 250)
      if (i === 2) tween(recvAmt, 500, 1100, 450)
    }, t))
    t += d
  })
  film.push(window.setTimeout(() => playFilm(0), t))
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
watch(idx, (v) => { if (v === 1) countUp(); if (v === 0) typeIn(); if (v === 2) playFilm(0); else stopFilm() })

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
  stopFilm()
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
.ph { --rx: 0deg; --ry: 0deg; position: relative; z-index: 1; width: 308px; padding: 8px; border-radius: 50px; transform: perspective(1400px) rotateX(var(--rx)) rotateY(var(--ry)); transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.3, 1);
  background: linear-gradient(145deg, #1c2033, #07090f 40%, #151a2c 75%, #05070c);
  box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.16) inset, 0 2px 0 rgba(255, 255, 255, 0.2) inset, 0 50px 80px -20px rgba(20, 30, 90, 0.55), 0 18px 30px -10px rgba(20, 30, 90, 0.35); }
.ph-btn { position: absolute; width: 3px; border-radius: 2px; background: linear-gradient(90deg, #1b2038, #4a5378); }
.ph-btn-a { left: -3px; top: 96px; height: 24px; } .ph-btn-b { left: -3px; top: 142px; height: 46px; } .ph-btn-c { left: -3px; top: 198px; height: 46px; } .ph-btn-d { right: -3px; top: 160px; height: 76px; }
.ph-screen { position: relative; height: 620px; border-radius: 42px; overflow: hidden; color: #eef1ff; font-size: 12px; -webkit-font-smoothing: antialiased;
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

/* 3 · send film */
.ph-to { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; padding: 12px 14px; border-radius: 18px; font: 600 0.9rem 'Plus Jakarta Sans', sans-serif; }
.ph-to small { display: block; margin-bottom: 2px; font-size: 0.66rem; font-weight: 500; }
.ph-to > span:nth-child(2) { flex: 1; white-space: nowrap; font-size: 0.84rem; }
.ph-to em { font-style: normal; padding: 3px 9px; border-radius: 999px; font-weight: 700; font-size: 0.66rem; }
.ph-id { flex: none; width: 34px; height: 34px; border-radius: 12px; background: conic-gradient(from 40deg, #ff9a6a, #ff5f8d, #7a6cff, #3b6bff, #ff9a6a); }
.ph-film { padding: 0; }
.ph-film > div { position: absolute; inset: 0; padding: 62px 22px 26px; opacity: 0; transform: translateX(26px); pointer-events: none; transition: opacity 0.4s ease, transform 0.6s cubic-bezier(0.2, 0.8, 0.3, 1); }
.ph-film.sc0 .sc-a, .ph-film.sc1 .sc-b, .ph-film.sc2 .sc-c, .ph-film.sc3 .sc-d { opacity: 1; transform: none; }
.ph-film.sc1 .sc-a, .ph-film.sc2 .sc-a, .ph-film.sc2 .sc-b, .ph-film.sc3 .sc-a, .ph-film.sc3 .sc-b, .ph-film.sc3 .sc-c { transform: translateX(-26px); }
.ph-kick { margin: 0 0 4px; font: 600 0.62rem ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.12em; text-transform: uppercase; color: #5b4fe0; }
.ph-film h4 { font-weight: 700; font-size: 1.45rem; margin-bottom: 16px; }
.ph-youSend { margin-top: 38px; font: 600 0.62rem ui-monospace, Menlo, monospace; letter-spacing: 0.14em; text-transform: uppercase; }
.ph-big { margin: 6px 0 10px; text-align: center; font: 700 3.9rem/1 'Outfit', sans-serif; letter-spacing: -0.045em; font-variant-numeric: tabular-nums; }
.ph-big .ph-dec { font-size: 1em; color: #a9b1cc; font-weight: 700; }
.ph-big-c { font-size: 3rem; margin-top: 18px; } .ph-big-c em { font: 700 0.8rem 'Plus Jakarta Sans', sans-serif; letter-spacing: 0.04em; vertical-align: 18px; margin-left: 6px; font-style: normal; color: #3b6bff; }
.ph-pill { margin: 0 auto 12px; width: max-content; padding: 6px 14px; border-radius: 999px; background: rgba(91, 79, 224, 0.1); font: 600 0.72rem ui-monospace, Menlo, monospace; color: #4a40c8; }
.ph-pill span { font-weight: 700; }
.ph-film .ph-hint { margin: 0; }
.ph-from { position: absolute; left: 22px; right: 22px; bottom: 88px; display: flex; align-items: center; gap: 11px; font-size: 0.8rem; color: #0c1445; }
.ph-from b { display: block; font-weight: 700; } .ph-from small { color: #6b7aa3; font-size: 0.7rem; }
.ph-from-ic { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #0c1445; color: #fff; font: 800 0.9rem 'Outfit', sans-serif; }
.ph-sendbtn { position: absolute; left: 22px; right: 22px; bottom: 28px; height: 52px; border-radius: 16px; background: #4a40e0; box-shadow: 0 14px 26px -8px rgba(74, 64, 224, 0.6); }
.ph-ghostbtn { position: absolute; left: 22px; right: 22px; bottom: 28px; height: 50px; border-radius: 16px; background: #4a40e0; box-shadow: 0 14px 26px -8px rgba(74, 64, 224, 0.6); }
/* settling */
.sc-b .ph-center { text-align: center; }
.ph-chip { margin: 14px auto 0; width: max-content; padding: 7px 14px; border-radius: 12px; background: #0c1445; color: #fff; font: 600 0.72rem ui-monospace, Menlo, monospace; }
.ph-orbit { position: relative; height: 210px; margin-top: 30px; }
.ph-ring { position: absolute; left: 50%; top: 50%; border-radius: 50%; border: 1.5px solid rgba(74, 64, 224, 0.3); transform: translate(-50%, -50%); }
.ph-ring.r1 { width: 112px; height: 112px; } .ph-ring.r2 { width: 164px; height: 164px; border-color: rgba(74, 64, 224, 0.12); } .ph-ring.r3 { width: 214px; height: 214px; border-color: rgba(74, 64, 224, 0.07); }
.ph-hub { position: absolute; left: 50%; top: 50%; display: grid; place-items: center; width: 78px; height: 78px; margin: -39px 0 0 -39px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #6a5cf0, #2b2594); box-shadow: 0 16px 30px -8px rgba(60, 50, 200, 0.6); color: #fff; font: 800 1.9rem 'Outfit', sans-serif; }
.ph-end { position: absolute; top: 50%; display: grid; place-items: center; width: 40px; height: 40px; margin-top: -20px; border-radius: 50%; background: #fff; box-shadow: 0 8px 18px -8px rgba(40, 70, 160, 0.5), inset 0 0 0 1.5px rgba(74, 64, 224, 0.2); font: 700 0.62rem 'Plus Jakarta Sans', sans-serif; font-style: normal; color: #4a40c8; }
.ph-end i { font-style: normal; }
.ph-end-l { left: -2px; } .ph-end-r { right: -2px; }
.ph-cap { position: absolute; top: calc(50% + 28px); font-size: 0.62rem; line-height: 1.25; text-align: center; color: #6b7aa3; width: 64px; }
.ph-cap b { display: block; font: 600 0.58rem ui-monospace, Menlo, monospace; letter-spacing: 0.08em; text-transform: uppercase; color: #0c1445; }
.ph-cap-l { left: -14px; } .ph-cap-r { right: -14px; }
.ph-coin { position: absolute; top: 50%; left: 0; width: 24px; height: 24px; margin: -12px 0 0 8px; display: grid; place-items: center; border-radius: 50%; background: #2ebe6e; color: #fff; font: 800 0.8rem 'Outfit', sans-serif; box-shadow: 0 6px 12px -4px rgba(46, 190, 110, 0.7); opacity: 0; }
.ph-steps3 { display: flex; justify-content: center; gap: 14px; margin-top: 22px; font-size: 0.7rem; font-weight: 600; color: #6b7aa3; }
.ph-steps3 span { display: inline-flex; align-items: center; gap: 6px; }
.ph-steps3 i { width: 12px; height: 12px; border-radius: 50%; background: rgba(12, 20, 69, 0.12); transition: background 0.3s; }
.ph-film.sc1 .t1 i { background: #2ebe6e; }
/* received */
.sc-c { text-align: center; }
.ph-check { position: relative; display: grid; place-items: center; width: 92px; height: 92px; margin: 34px auto 0; border-radius: 50%; background: #4a40e0; color: #fff; box-shadow: 0 18px 34px -8px rgba(74, 64, 224, 0.6); }
.ph-check .ph-ic { width: 40px; height: 40px; stroke-width: 3; }
.ph-check i { position: absolute; inset: -16px; border-radius: 50%; background: rgba(74, 64, 224, 0.12); z-index: -1; }
.ph-ok { margin-top: 26px; color: #1f8d4d; }
.ph-to-c { margin: 14px 0 0; text-align: left; }
/* splash */
.sc-d { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: #fff; background: radial-gradient(260px 200px at 80% 10%, rgba(255, 150, 210, 0.55), transparent 70%), radial-gradient(260px 220px at 10% 95%, rgba(255, 140, 90, 0.5), transparent 70%), linear-gradient(160deg, #3b5cff, #4a2fc8 60%, #7a2fc0); padding: 0 !important; }
.ph-logo-xl { width: 64px; height: 64px; border-radius: 20px; font-size: 2rem; background: rgba(255, 255, 255, 0.2); box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.4); }
.ph-splash-t { margin: 16px 0 6px; font: 800 2rem 'Outfit', sans-serif; letter-spacing: -0.02em; }
.ph-splash-s { margin: 0; font-size: 0.84rem; opacity: 0.85; max-width: 18ch; }
/* the splash is dark, so the status bar goes light with it */
.ph-screen:has(.sc3.on) .ph-status { color: #fff; } .ph-screen:has(.sc3.on) .ph-sig i { background: #fff; } .ph-screen:has(.sc3.on) .ph-sig b { border-color: #fff; background: linear-gradient(90deg, #fff 72%, transparent 72%); }
/* send button: label swaps to a spinner on tap */
.ph-sendbtn { overflow: hidden; }
.ph-sendbtn span { display: flex; align-items: center; justify-content: center; gap: 9px; position: absolute; inset: 0; }
.ph-sendbtn .lbl-b { opacity: 0; } .ph-sendbtn u { width: 16px; height: 16px; border-radius: 50%; border: 2.5px solid rgba(255, 255, 255, 0.35); border-top-color: #fff; }
.ph-tap { position: absolute; left: 50%; top: 50%; width: 14px; height: 14px; margin: -7px; border-radius: 50%; background: rgba(255, 255, 255, 0.7); opacity: 0; }
/* settling extras */
.ph-spin { position: absolute; left: 50%; top: 50%; width: 164px; height: 164px; margin: -82px 0 0 -82px; border-radius: 50%; border: 1.5px dashed rgba(74, 64, 224, 0.3); }
.ph-spin i { position: absolute; top: -5px; left: 50%; width: 9px; height: 9px; margin-left: -4.5px; border-radius: 50%; background: #4a40e0; box-shadow: 0 0 10px 2px rgba(74, 64, 224, 0.6); }
.ph-link { position: absolute; left: 28px; right: 28px; top: 50%; height: 2px; margin-top: -1px; background: linear-gradient(90deg, rgba(74, 64, 224, 0.5), rgba(46, 190, 110, 0.6)); opacity: 0.35; transform-origin: left; }
.ph-coin::before { content: ''; position: absolute; right: 22px; top: 8px; width: 44px; height: 8px; border-radius: 8px; background: linear-gradient(90deg, transparent, rgba(46, 190, 110, 0.55)); }
.ph-end-r.arrived { box-shadow: 0 0 0 4px rgba(46, 190, 110, 0.25), inset 0 0 0 2px #2ebe6e; }
.ph-rows-c div { display: flex; justify-content: space-between; padding: 5px 0; font-size: 0.78rem; color: #6b7aa3; } .ph-rows-c b { color: #0c1445; font-weight: 700; }
.ph-to em { white-space: nowrap; }
.ph-rows-c { position: absolute; left: 22px; right: 22px; bottom: 96px; margin: 0; padding: 14px 16px; border-radius: 18px; background: #fff; box-shadow: 0 8px 20px -10px rgba(40, 70, 160, 0.25); text-align: left; }
.ps-dots { position: relative; z-index: 2; display: flex; justify-content: center; gap: 4px; margin-top: 10px; }
.ps-dots button { width: 28px; height: 24px; padding: 0; border: 0; background: none; cursor: pointer; display: grid; place-items: center; }
.ps-dots i { width: 7px; height: 7px; border-radius: 50%; background: var(--ps-line); transition: width 0.3s, background 0.3s; }
.ps-dots button.on i { width: 20px; border-radius: 4px; background: #4a40e0; }
.ps-dots button:focus-visible { outline: 3px solid #5b8cff; border-radius: 8px; }
/* tap cursor, shared by the screens */
.ph-cursor { position: absolute; z-index: 6; left: 0; top: 0; width: 22px; height: 22px; opacity: 0; pointer-events: none; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 3l14 8-6 1.6L9.6 19z' fill='%23111' stroke='%23fff' stroke-width='1.5' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat center / contain; filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.35)); }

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
  .ph-film.sc0 .ph-cursor { animation: ph-cur 3.4s 0.6s both; }
  .ph-film.sc0 .ph-sendbtn { animation: ph-press 0.3s 3.5s both; }
  .ph-film.sc0 .ph-tap { animation: ph-ripple 0.6s 3.5s both; }
  .ph-film.sc0 .lbl-a { animation: ph-out 0.2s 3.7s both; }
  .ph-film.sc0 .lbl-b { animation: ph-in 0.2s 3.75s both; }
  .ph-film.sc0 .lbl-b u { animation: ph-spin 0.7s 3.75s linear infinite; }
  .ph-film.sc1 .ph-spin { animation: ph-spin 4s linear infinite; }
  .ph-film.sc1 .ph-link { animation: ph-draw 2.4s 0.4s ease-out both; }
  .ph-film.sc1 .ph-coin { animation: ph-fly 2.4s 0.5s cubic-bezier(0.5, 0, 0.3, 1) both; }
  .ph-film.sc1 .ph-hub { animation: ph-breathe 1.6s infinite; }
  .ph-film.sc1 .ph-ring.r1 { animation: ph-pulse 2.4s infinite; } .ph-film.sc1 .ph-ring.r2 { animation: ph-pulse 2.4s 0.5s infinite; } .ph-film.sc1 .ph-ring.r3 { animation: ph-pulse 2.4s 1s infinite; }
  .ph-film.sc1 .t2 i { animation: ph-dot 0.3s 1.3s both; } .ph-film.sc1 .t3 i { animation: ph-dot 0.3s 2.9s both; }
  .ph-film.sc1 .ph-end-r { animation: ph-arrive 0.4s 2.9s both; }
  .ph-film.sc2 .ph-rows-c { animation: ph-rise 0.6s 0.7s both; }
  .ph-film.sc2 .ph-check { animation: ph-pop 0.55s cubic-bezier(0.3, 1.5, 0.5, 1) both; }
  .ph-film.sc2 .ph-check i { animation: ph-halo 1.6s 0.2s ease-out infinite; }
  .ph-film.sc2 .ph-big-c { animation: ph-rise 0.6s 0.3s both; }
  .ph-film.sc2 .ph-to-c { animation: ph-rise 0.6s 0.5s both; }
  .ph-film.sc3 .ph-logo-xl { animation: ph-pop 0.6s cubic-bezier(0.3, 1.5, 0.5, 1) both; }
}
@keyframes ph-cur { 0% { opacity: 0; transform: translate(230px, 360px); } 15% { opacity: 1; } 65%, 90% { opacity: 1; transform: translate(150px, 560px); } 100% { opacity: 0; transform: translate(150px, 560px); } }
@keyframes ph-ripple { 0% { opacity: 0.9; transform: scale(0.4); } 100% { opacity: 0; transform: scale(9); } }
@keyframes ph-draw { from { transform: scaleX(0); opacity: 0.2; } to { transform: scaleX(1); opacity: 0.6; } }
@keyframes ph-breathe { 50% { transform: scale(1.06); } }
@keyframes ph-arrive { to { box-shadow: 0 0 0 5px rgba(46, 190, 110, 0.28), inset 0 0 0 2px #2ebe6e; } }
@keyframes ph-fly { 0% { opacity: 0; transform: translateX(0); } 12% { opacity: 1; } 88% { opacity: 1; } 100% { opacity: 0; transform: translateX(204px); } }
@keyframes ph-pulse { 0% { opacity: 0.9; transform: translate(-50%, -50%) scale(0.92); } 100% { opacity: 0; transform: translate(-50%, -50%) scale(1.12); } }
@keyframes ph-dot { to { background: #2ebe6e; } }
@keyframes ph-halo { 0% { transform: scale(0.85); opacity: 1; } 100% { transform: scale(1.3); opacity: 0; } }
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
  .ph-film .ph-cursor { display: none; }
  .ph-send-a { opacity: 0; } .ph-send-b { opacity: 1; }
  .ph-send { background-image: linear-gradient(135deg, #2ebe6e, #1f9a58); }
  .ph-status-card li:nth-child(n + 2) span { opacity: 1; }
}
</style>
