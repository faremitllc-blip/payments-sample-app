<template>
  <section ref="root" class="ps" aria-labelledby="ps-title">
    <svg class="ps-wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C180 5 360 5 560 28s420 38 640 12c90-11 170-20 240-26V0H0z" /></svg>
    <header class="ps-head">
      <p class="ps-kicker">How it works</p>
      <h2 id="ps-title">Three steps from sign up to sent.</h2>
      <p class="ps-lede">
        The screens below are examples with made-up numbers, to show what each step looks like inside Mondo.
      </p>
    </header>

    <ol class="ps-list">
      <!-- 1 · Sign up -->
      <li class="ps-row" data-reveal>
        <div class="ps-media">
          <i class="ps-blob ps-blob-a" aria-hidden="true" />
          <div class="ph ph-tilt-l" aria-hidden="true">
            <div class="ph-screen ph-auth">
              <span class="ph-notch" />
              <p class="ph-brand">Mondo</p>
              <h4>Create your account</h4>
              <p class="ph-sub">Email and a password. Under a minute.</p>
              <div class="ph-field"><small>Email</small><span>amina@example.com</span></div>
              <div class="ph-field"><small>Password</small><span>••••••••••</span></div>
              <div class="ph-btn">Continue</div>
              <div class="ph-or"><i /><span>or</span><i /></div>
              <div class="ph-btn ph-btn-ghost">Continue with Google</div>
              <p class="ph-fine">Already have an account? <b>Log in</b></p>
              <div class="ph-trust"><i /><span>Your money stays in your own wallet</span></div>
            </div>
          </div>
        </div>
        <span class="ps-node" aria-hidden="true">1</span>
        <div class="ps-copy">
          <h3>Sign up</h3>
          <p>Use your email and a password. It takes under a minute.</p>
          <NuxtLink :to="signup" class="ps-link">Create an account <span aria-hidden="true">→</span></NuxtLink>
        </div>
      </li>

      <!-- 2 · Wallet -->
      <li class="ps-row ps-flip" data-reveal>
        <div class="ps-media">
          <i class="ps-blob ps-blob-b" aria-hidden="true" />
          <div class="ph ph-tilt-r" aria-hidden="true">
            <div class="ph-screen ph-home">
              <span class="ph-notch" />
              <div class="ph-top">
                <span class="ph-avatar">A</span>
                <span class="ph-hi">Hi, Amina</span>
                <span class="ph-bell" />
              </div>
              <p class="ph-label">Your balance</p>
              <p class="ph-balance">1,240.50 <small>USDC</small></p>
              <div class="ph-card">
                <span class="ph-card-brand">Mondo wallet</span>
                <span class="ph-card-net">USDC · Polygon</span>
                <span class="ph-card-addr">0x7a3f 4c21 ···· 91c2</span>
                <span class="ph-card-shine" />
              </div>
              <div class="ph-actions">
                <span class="ph-btn">Send</span>
                <span class="ph-btn ph-btn-ghost">Receive</span>
              </div>
              <div class="ph-sheet">
                <p>Transactions</p>
                <div class="ph-tx"><i class="in" /><span>Bank top-up<small>SEPA · today</small></span><b class="up">+250.00</b></div>
                <div class="ph-tx"><i class="out" /><span>Sent to 0x91…c4<small>USDC · yesterday</small></span><b class="down">−40.00</b></div>
                <div class="ph-tx"><i class="in" /><span>Bank top-up<small>ACH · 3 days ago</small></span><b class="up">+120.00</b></div>
              </div>
            </div>
          </div>
        </div>
        <span class="ps-node" aria-hidden="true">2</span>
        <div class="ps-copy">
          <h3>Create your wallet</h3>
          <p>
            One tap gives you an address that is yours to share. Verify your identity to add bank details.
          </p>
          <NuxtLink :to="wallet" class="ps-link">Open my wallet <span aria-hidden="true">→</span></NuxtLink>
        </div>
      </li>

      <!-- 3 · Get paid and send -->
      <li class="ps-row" data-reveal>
        <div class="ps-media">
          <i class="ps-blob ps-blob-c" aria-hidden="true" />
          <div class="ph ph-tilt-l" aria-hidden="true">
            <div class="ph-screen ph-chart">
              <span class="ph-notch" />
              <div class="ph-top"><span class="ph-hi">Activity</span></div>
              <div class="ph-tabs"><span>1W</span><span>1M</span><span>3M</span><span class="on">6M</span><span>12M</span></div>
              <p class="ph-label">Moved in the last 6 months</p>
              <p class="ph-balance">4,820.00 <small>USDC</small></p>
              <div class="ph-bars">
                <i style="--h: 38%" /><i style="--h: 56%" /><i style="--h: 46%" /><i class="hot" style="--h: 88%" /><i style="--h: 52%" /><i style="--h: 40%" />
              </div>
              <div class="ph-months"><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div>
              <div class="ph-io">
                <span><i class="up" />Received<b>3,640.00</b></span>
                <span><i class="down" />Sent<b>1,180.00</b></span>
              </div>
            </div>
          </div>
        </div>
        <span class="ps-node" aria-hidden="true">3</span>
        <div class="ps-copy">
          <h3>Get paid and send</h3>
          <p>
            Receive by bank transfer or USDC, then send USDC to any wallet address. Every payment shows its status.
          </p>
          <NuxtLink to="/send" class="ps-link">Send USDC <span aria-hidden="true">→</span></NuxtLink>
        </div>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
defineProps({
  signup: { type: String, default: '/signup' },
  wallet: { type: String, default: '/signup' },
})

// Each step fades in as it scrolls into view. Without scripting or with reduced motion, everything just shows.
const root = ref<HTMLElement | null>(null)
let io: IntersectionObserver | null = null
onMounted(() => {
  const rows = Array.from(root.value?.querySelectorAll<HTMLElement>('[data-reveal]') || [])
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    rows.forEach((r) => r.classList.add('in'))
    return
  }
  io = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io?.unobserve(e.target) } }),
    { threshold: 0.25 },
  )
  rows.forEach((r) => io!.observe(r))
})
onBeforeUnmount(() => io?.disconnect())
</script>

<style scoped>
.ps {
  padding: 72px 0 56px;
  --ps-ink: #0c1445; --ps-sub: #55608a; --ps-line: rgba(40, 70, 160, 0.22); --ps-blue: #3b6bff;
}
html[data-mo-theme='dark'] .ps { --ps-ink: #f1f4ff; --ps-sub: #a3aed8; --ps-line: rgba(160, 190, 255, 0.28); }

.ps-wave { position: absolute; left: 50%; top: 0; width: 100vw; height: 46px; transform: translateX(-50%); fill: var(--ps-wave); pointer-events: none; }
.ps { position: relative; --ps-wave: rgba(59, 107, 255, 0.09); }
html[data-mo-theme='dark'] .ps { --ps-wave: rgba(90, 130, 255, 0.14); }
.ps-head { margin-top: 18px; text-align: center; max-width: 680px; margin: 0 auto 52px; }
.ps-kicker { margin: 0 0 8px; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: var(--ps-blue); }
.ps-head h2 { margin: 0 0 12px; font-size: clamp(1.6rem, 3.4vw, 2.4rem); line-height: 1.15; color: var(--ps-ink); }
.ps-lede { margin: 0; color: var(--ps-sub); font-size: 0.95rem; line-height: 1.5; }

/* The timeline: a thin line down the middle, a numbered dot per step, a phone on one side and words on the other */
.ps-list { list-style: none; margin: 0; padding: 0; position: relative; }
.ps-list::before { content: ''; position: absolute; left: 50%; top: 40px; bottom: 40px; width: 2px; transform: translateX(-50%); background: linear-gradient(180deg, transparent, var(--ps-line) 12%, var(--ps-line) 88%, transparent); }
.ps-row { display: grid; grid-template-columns: 1fr 64px 1fr; align-items: center; padding: 10px 0; }
.ps-media { position: relative; display: flex; justify-content: center; }
.ps-copy { padding: 0 8px 0 18px; max-width: 420px; }
.ps-flip .ps-media { order: 3; }
.ps-flip .ps-copy { order: 1; justify-self: end; text-align: right; padding: 0 18px 0 8px; }
.ps-node { grid-column: 2; grid-row: 1; justify-self: center; z-index: 1; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; color: #fff; font-weight: 800; background: radial-gradient(circle at 32% 28%, #7fa2ff, #3b6bff 60%, #2447d6); box-shadow: 0 0 0 6px rgba(59, 107, 255, 0.16), 0 8px 18px rgba(36, 71, 214, 0.4); }
.ps-media { grid-column: 1; grid-row: 1; }
.ps-copy { grid-column: 3; grid-row: 1; }
.ps-flip .ps-media { grid-column: 3; }
.ps-flip .ps-copy { grid-column: 1; }
.ps-copy h3 { margin: 0 0 8px; font-size: 1.5rem; color: var(--ps-ink); }
.ps-copy p { margin: 0 0 14px; color: var(--ps-sub); line-height: 1.6; }
.ps-link { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; color: var(--ps-blue); text-decoration: none; }
.ps-link:hover { text-decoration: underline; }
.ps-link span { transition: transform 0.2s; }
.ps-link:hover span { transform: translateX(4px); }

/* soft colour behind each phone */
.ps-blob { position: absolute; z-index: 0; width: 320px; height: 320px; border-radius: 46% 54% 58% 42% / 48% 44% 56% 52%; filter: blur(34px); opacity: 0.75; animation: ps-morph 14s ease-in-out infinite alternate; }
.ps-blob-a { background: linear-gradient(135deg, #ffd2bd, #ffb3d1); top: 40px; left: 16%; }
.ps-blob-b { background: linear-gradient(135deg, #cfd6ff, #f0c8ff); top: 30px; left: 22%; }
.ps-blob-c { background: linear-gradient(135deg, #bfe2ff, #d9c8ff); top: 50px; left: 14%; }
html[data-mo-theme='dark'] .ps-blob { opacity: 0.32; }
@keyframes ps-morph { to { border-radius: 58% 42% 44% 56% / 54% 58% 42% 46%; transform: translate(10px, -12px) rotate(8deg); } }

/* the phone */
.ph { position: relative; z-index: 1; width: 252px; padding: 9px; border-radius: 42px; background: linear-gradient(160deg, #2a3150, #0a0e1f 40%); box-shadow: 0 2px 0 rgba(255, 255, 255, 0.18) inset, 0 34px 60px rgba(20, 30, 90, 0.35), 0 10px 20px rgba(20, 30, 90, 0.25); }
.ph { transform-style: preserve-3d; transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.3, 1); }
.ph::before { content: ''; position: absolute; z-index: -1; inset: 6px -11px -8px 12px; border-radius: 44px; background: linear-gradient(160deg, #1c2240, #05070f); box-shadow: 0 30px 50px rgba(20, 30, 90, 0.35); }
.ph-tilt-l { transform: perspective(1400px) rotateY(-12deg) rotateX(4deg) rotateZ(2deg); }
.ph-tilt-r { transform: perspective(1400px) rotateY(12deg) rotateX(4deg) rotateZ(-2deg); }
.ph-tilt-r::before { inset: 6px 12px -8px -11px; }
.ps-row:hover .ph-tilt-l { transform: perspective(1400px) rotateY(-9deg) rotateX(3deg) rotateZ(2deg); }
.ps-row:hover .ph-tilt-r { transform: perspective(1400px) rotateY(9deg) rotateX(3deg) rotateZ(-2deg); }
.ph-screen { position: relative; height: 500px; border-radius: 34px; overflow: hidden; padding: 38px 16px 16px; color: #eef1ff; background: linear-gradient(180deg, #0b1030, #10163e 60%, #0c1233); font-size: 0.72rem; }
.ph-notch { position: absolute; top: 9px; left: 50%; width: 74px; height: 20px; margin-left: -37px; border-radius: 12px; background: #04060f; }
.ph h4 { margin: 0 0 4px; font-size: 1.15rem; color: #fff; }
.ph-sub { margin: 0 0 14px; color: #9aa6d6; }
.ph-brand { margin: 0 0 18px; font-weight: 800; letter-spacing: 0.04em; font-size: 0.95rem; background: linear-gradient(90deg, #ff9a6a, #8fb4ff); -webkit-background-clip: text; background-clip: text; color: transparent; }
.ph-field { margin-bottom: 10px; padding: 9px 12px; border-radius: 13px; background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(255, 255, 255, 0.1); }
.ph-field small { display: block; color: #8f9bd0; font-size: 0.6rem; margin-bottom: 2px; }
.ph-field span { color: #fff; }
.ph-btn { display: grid; place-items: center; height: 38px; margin-top: 6px; border-radius: 14px; font-weight: 700; color: #fff; background: linear-gradient(135deg, #5b8cff, #3b55e6); box-shadow: 0 8px 18px rgba(59, 85, 230, 0.4); }
.ph-btn-ghost { background: transparent; border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: none; }
.ph-fine { margin: 16px 0 0; text-align: center; color: #8f9bd0; }
.ph-fine b { color: #9fbbff; }
.ph-trust { position: absolute; left: 16px; right: 16px; bottom: 18px; display: flex; align-items: center; gap: 9px; padding: 10px 12px; border-radius: 14px; background: rgba(255, 255, 255, 0.06); color: #b8c4ee; font-size: 0.62rem; }
.ph-trust i { flex: none; width: 18px; height: 18px; border-radius: 6px; background: linear-gradient(135deg, #5b8cff, #3b55e6); }
.ph-or { display: flex; align-items: center; gap: 8px; margin: 12px 0 6px; color: #7f8bbf; }
.ph-or i { flex: 1; height: 1px; background: rgba(255, 255, 255, 0.14); }

.ph-top { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
.ph-avatar { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; font-weight: 800; background: linear-gradient(135deg, #ff9a6a, #ff5f8d); color: #fff; }
.ph-hi { font-weight: 700; color: #fff; }
.ph-bell { margin-left: auto; width: 16px; height: 16px; border-radius: 50% 50% 4px 4px; border: 2px solid #9aa6d6; }
.ph-label { margin: 0; color: #8f9bd0; }
.ph-balance { margin: 2px 0 10px; font-size: 1.6rem; font-weight: 800; letter-spacing: -0.02em; color: #fff; }
.ph-balance small { font-size: 0.7rem; font-weight: 700; color: #9aa6d6; }
.ph-card { position: relative; height: 112px; margin-bottom: 10px; padding: 12px 14px; border-radius: 18px; overflow: hidden; color: #fff; display: flex; flex-direction: column; justify-content: space-between;
  background: radial-gradient(120px 90px at 82% 14%, rgba(255, 150, 210, 0.95), transparent 70%), radial-gradient(130px 100px at 18% 96%, rgba(255, 140, 90, 0.9), transparent 70%), linear-gradient(135deg, #3b5cff, #6a3fe0 55%, #b04fd8); box-shadow: 0 14px 26px rgba(70, 60, 220, 0.4); }
.ph-card-brand { font-weight: 800; font-size: 0.78rem; }
.ph-card-net { position: absolute; top: 12px; right: 14px; font-weight: 700; font-size: 0.6rem; opacity: 0.9; }
.ph-card-addr { font: 700 0.76rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.06em; }
.ph-card-shine { position: absolute; inset: 0; background: linear-gradient(110deg, transparent 35%, rgba(255, 255, 255, 0.35) 50%, transparent 65%); transform: translateX(-120%); animation: ps-shine 5s ease-in-out infinite; }
@keyframes ps-shine { 0%, 55% { transform: translateX(-120%); } 85%, 100% { transform: translateX(120%); } }
.ph-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.ph-actions .ph-btn { margin-top: 0; height: 34px; }
.ph-sheet { position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 14px 12px; border-radius: 24px 24px 0 0; background: #f6f8ff; color: #0c1445; }
.ph-sheet > p { margin: 0 0 6px; font-weight: 800; }
.ph-tx { display: flex; align-items: center; gap: 9px; padding: 6px 0; border-top: 1px solid rgba(12, 20, 69, 0.07); }
.ph-tx i { flex: none; width: 24px; height: 24px; border-radius: 8px; }
.ph-tx i.in { background: #dff6e6; box-shadow: inset 0 0 0 6px #dff6e6, inset 0 0 0 8px #2da05a; }
.ph-tx i.out { background: #ffe3e3; box-shadow: inset 0 0 0 6px #ffe3e3, inset 0 0 0 8px #d94a4a; }
.ph-tx span { flex: 1; font-weight: 700; line-height: 1.15; }
.ph-tx small { display: block; font-weight: 500; font-size: 0.58rem; color: #7080a8; }
.ph-tx b.up { color: #1f8d4d; } .ph-tx b.down { color: #d03c3c; }

.ph-tabs { display: flex; gap: 4px; margin: 0 0 14px; padding: 3px; border-radius: 12px; background: rgba(255, 255, 255, 0.07); }
.ph-tabs span { flex: 1; text-align: center; padding: 5px 0; border-radius: 9px; color: #9aa6d6; font-weight: 700; font-size: 0.62rem; }
.ph-tabs span.on { color: #fff; background: linear-gradient(135deg, #5b8cff, #3b55e6); }
.ph-bars { display: flex; align-items: flex-end; gap: 9px; height: 150px; margin-top: 4px; }
.ph-bars i { flex: 1; height: var(--h); border-radius: 12px; background: linear-gradient(180deg, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.09)); transform-origin: bottom; transform: scaleY(0.12); transition: transform 0.9s cubic-bezier(0.2, 0.9, 0.3, 1.1); }
.ph-bars i.hot { background: linear-gradient(180deg, #7fa2ff, #3b55e6); box-shadow: 0 0 18px rgba(80, 120, 255, 0.55); }
[data-reveal].in .ph-bars i { transform: none; }
[data-reveal].in .ph-bars i:nth-child(2) { transition-delay: 0.07s; } [data-reveal].in .ph-bars i:nth-child(3) { transition-delay: 0.14s; }
[data-reveal].in .ph-bars i:nth-child(4) { transition-delay: 0.21s; } [data-reveal].in .ph-bars i:nth-child(5) { transition-delay: 0.28s; } [data-reveal].in .ph-bars i:nth-child(6) { transition-delay: 0.35s; }
.ph-months { display: flex; gap: 9px; margin-top: 7px; color: #7f8bbf; font-size: 0.58rem; }
.ph-months span { flex: 1; text-align: center; }
.ph-io { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 16px; }
.ph-io span { display: grid; grid-template-columns: 22px 1fr; column-gap: 8px; align-items: center; padding: 9px; border-radius: 14px; background: rgba(255, 255, 255, 0.07); color: #9aa6d6; font-size: 0.6rem; }
.ph-io i { grid-row: span 2; width: 22px; height: 22px; border-radius: 50%; }
.ph-io i.up { background: rgba(46, 190, 110, 0.25); box-shadow: inset 0 0 0 7px rgba(46, 190, 110, 0.25), inset 0 0 0 9px #2ebe6e; }
.ph-io i.down { background: rgba(240, 90, 90, 0.25); box-shadow: inset 0 0 0 7px rgba(240, 90, 90, 0.25), inset 0 0 0 9px #f05a5a; }
.ph-io b { color: #fff; font-size: 0.82rem; }

/* each step rises into place as it scrolls into view */
[data-reveal] .ps-media, [data-reveal] .ps-copy, [data-reveal] .ps-node { opacity: 0; transform: translateY(26px); transition: opacity 0.7s ease-out, transform 0.8s cubic-bezier(0.2, 0.8, 0.3, 1); }
[data-reveal] .ps-copy { transition-delay: 0.12s; }
[data-reveal].in .ps-media, [data-reveal].in .ps-copy, [data-reveal].in .ps-node { opacity: 1; transform: none; }

@media (max-width: 820px) {
  .ps { padding: 48px 0 36px; }
  .ps-list::before { left: 19px; transform: none; }
  .ps-row, .ps-flip { grid-template-columns: 38px 1fr; column-gap: 16px; align-items: start; }
  .ps-node { grid-column: 1; grid-row: 1; }
  .ps-copy, .ps-flip .ps-copy { grid-column: 2; grid-row: 1; order: 0; justify-self: start; text-align: left; padding: 0; max-width: none; }
  .ps-media, .ps-flip .ps-media { grid-column: 2; grid-row: 2; order: 0; margin-top: 18px; justify-content: flex-start; }
  .ph { width: min(252px, 100%); }
  .ph-tilt-l, .ph-tilt-r { transform: perspective(1400px) rotateY(-10deg) rotateX(4deg); }
  .ph-tilt-r::before { inset: 6px -11px -8px 12px; }
  .ps-blob { width: 240px; height: 240px; left: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .ps-blob, .ph-card-shine { animation: none; }
  [data-reveal] .ps-media, [data-reveal] .ps-copy, [data-reveal] .ps-node, .ph-bars i { opacity: 1; transform: none; transition: none; }
}
</style>
