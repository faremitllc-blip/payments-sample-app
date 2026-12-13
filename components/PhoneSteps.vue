<template>
  <section ref="root" class="ps" aria-labelledby="ps-title">
    <svg class="ps-wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C180 5 360 5 560 28s420 38 640 12c90-11 170-20 240-26V0H0z" /></svg>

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
        <symbol id="pi-shield" viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" /><path d="m9 12 2 2 4-4" /></symbol>
        <symbol id="pi-up" viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6" /></symbol>
        <symbol id="pi-down" viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6" /></symbol>
        <symbol id="pi-chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" /></symbol>
      </defs>
    </svg>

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
              <div class="ph-status"><span>9:41</span><span class="ph-sig"><i /><i /><i /><b /></span></div>

              <div class="ph-logo"><span class="ph-logo-mark">M</span><span class="ph-logo-word">Mondo</span></div>
              <div class="ph-steps"><i class="on" /><i /><i /></div>
              <h4>Create your account</h4>
              <p class="ph-sub">Email and a password. It takes under a minute.</p>

              <label class="ph-input on">
                <svg class="ph-ic"><use href="#pi-mail" /></svg>
                <span><small>Email</small>amina@example.com</span>
              </label>
              <label class="ph-input">
                <svg class="ph-ic"><use href="#pi-lock" /></svg>
                <span><small>Password</small>••••••••••</span>
                <svg class="ph-ic ph-ic-end"><use href="#pi-eye" /></svg>
              </label>
              <div class="ph-meter"><i /><i /><i /><i class="off" /><em>Strong</em></div>

              <div class="ph-cta">Create account</div>
              <div class="ph-or"><i /><span>or</span><i /></div>
              <div class="ph-cta ph-cta-ghost"><b class="ph-g">G</b>Continue with Google</div>

              <p class="ph-fine">Already have an account? <b>Log in</b></p>
              <div class="ph-bar" />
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
              <div class="ph-status"><span>9:41</span><span class="ph-sig"><i /><i /><i /><b /></span></div>

              <div class="ph-top">
                <span class="ph-avatar">A</span>
                <span class="ph-who"><small>Welcome back</small>Amina</span>
                <span class="ph-bell"><svg class="ph-ic"><use href="#pi-bell" /></svg><i /></span>
              </div>

              <p class="ph-label">Total balance <svg class="ph-ic ph-ic-sm"><use href="#pi-eye" /></svg></p>
              <p class="ph-amount">1,240<span>.50</span><em>USDC</em></p>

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
                <div class="ph-tx"><i class="in"><svg class="ph-ic"><use href="#pi-recv" /></svg></i><span>Bank top-up<small>SEPA · Today</small></span><em><b class="up">+250.00</b><small>Completed</small></em></div>
                <div class="ph-tx"><i class="out"><svg class="ph-ic"><use href="#pi-send" /></svg></i><span>Sent to 0x91…c4<small>USDC · Yesterday</small></span><em><b class="down">−40.00</b><small>Completed</small></em></div>
                <div class="ph-tx"><i class="in"><svg class="ph-ic"><use href="#pi-recv" /></svg></i><span>Bank top-up<small>ACH · 3 days ago</small></span><em><b class="up">+120.00</b><small>Completed</small></em></div>
              </div>
              <div class="ph-bar ph-bar-dark" />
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
              <div class="ph-status"><span>9:41</span><span class="ph-sig"><i /><i /><i /><b /></span></div>

              <div class="ph-top"><span class="ph-title">Activity</span></div>
              <div class="ph-tabs"><span>1W</span><span>1M</span><span>3M</span><span class="on">6M</span><span>12M</span></div>

              <p class="ph-label">Moved in the last 6 months</p>
              <p class="ph-amount">4,820<span>.00</span><em>USDC</em></p>
              <p class="ph-delta"><svg class="ph-ic ph-ic-sm"><use href="#pi-up" /></svg>12.4% <small>vs the 6 months before</small></p>

              <div class="ph-plot">
                <span class="ph-tip" style="left: 58%; bottom: calc(88% + 10px)">Oct · 1,240</span>
                <div class="ph-bars">
                  <i style="--h: 38%" /><i style="--h: 56%" /><i style="--h: 46%" /><i class="hot" style="--h: 88%" /><i style="--h: 52%" /><i style="--h: 40%" />
                </div>
              </div>
              <div class="ph-months"><span>Jul</span><span>Aug</span><span>Sep</span><span class="on">Oct</span><span>Nov</span><span>Dec</span></div>

              <div class="ph-io">
                <span><i class="up"><svg class="ph-ic"><use href="#pi-down" /></svg></i><small>Received</small><b>3,640.00</b></span>
                <span><i class="down"><svg class="ph-ic"><use href="#pi-up" /></svg></i><small>Sent</small><b>1,180.00</b></span>
              </div>
              <div class="ph-trust"><svg class="ph-ic"><use href="#pi-shield" /></svg><span>Every payment shows its status</span></div>
              <div class="ph-bar" />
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
.ph-tilt-l { transform: perspective(1400px) rotateY(-9deg) rotateX(3deg) rotateZ(1.5deg); }
.ph-tilt-r { transform: perspective(1400px) rotateY(9deg) rotateX(3deg) rotateZ(-1.5deg); }
.ph-tilt-r::before { inset: 6px 12px -8px -11px; }
.ps-row:hover .ph-tilt-l { transform: perspective(1400px) rotateY(-9deg) rotateX(3deg) rotateZ(2deg); }
.ps-row:hover .ph-tilt-r { transform: perspective(1400px) rotateY(9deg) rotateX(3deg) rotateZ(-2deg); }
.ph-screen { position: relative; height: 520px; border-radius: 34px; overflow: hidden; padding: 46px 16px 16px; color: #eef1ff; background: radial-gradient(240px 160px at 90% 0%, rgba(90, 110, 255, 0.28), transparent 70%), linear-gradient(180deg, #0b1030, #0f1540 62%, #0b1130); font-size: 0.72rem; -webkit-font-smoothing: antialiased; backface-visibility: hidden; }
.ph-home { height: 568px; }
.ph-notch { position: absolute; top: 9px; left: 50%; width: 74px; height: 20px; margin-left: -37px; border-radius: 12px; background: #04060f; z-index: 2; }
.ph-status { position: absolute; top: 12px; left: 22px; right: 22px; display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 0.62rem; color: #fff; }
.ph-sig { display: inline-flex; align-items: flex-end; gap: 2px; }
.ph-sig i { width: 3px; border-radius: 1px; background: #fff; } .ph-sig i:nth-child(1) { height: 4px; } .ph-sig i:nth-child(2) { height: 6px; } .ph-sig i:nth-child(3) { height: 8px; }
.ph-sig b { width: 15px; height: 8px; margin-left: 5px; border-radius: 3px; border: 1px solid #fff; background: linear-gradient(90deg, #fff 70%, transparent 70%); }
.ph-bar { position: absolute; left: 50%; bottom: 6px; width: 84px; height: 4px; margin-left: -42px; border-radius: 4px; background: rgba(255, 255, 255, 0.55); }
.ph-bar-dark { background: rgba(12, 20, 69, 0.4); z-index: 3; }
.ph-ic { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.ph-ic-sm { width: 12px; height: 12px; }
.ph h4 { margin: 0 0 4px; font-size: 1.2rem; letter-spacing: -0.01em; color: #fff; }
.ph-sub { margin: 0 0 14px; color: #9aa6d6; line-height: 1.4; }

/* sign up */
.ph-logo { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.ph-logo-mark { display: grid; place-items: center; width: 24px; height: 24px; border-radius: 8px; font-weight: 800; color: #fff; background: linear-gradient(135deg, #ff9a6a, #5b8cff); }
.ph-logo-word { font-weight: 800; font-size: 0.95rem; color: #fff; letter-spacing: 0.01em; }
.ph-steps { display: flex; gap: 5px; margin-bottom: 14px; }
.ph-steps i { flex: 1; height: 4px; border-radius: 4px; background: rgba(255, 255, 255, 0.14); }
.ph-steps i.on { background: linear-gradient(90deg, #ff9a6a, #5b8cff); }
.ph-input { display: flex; align-items: center; gap: 10px; margin-bottom: 9px; padding: 9px 12px; border-radius: 14px; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); color: #fff; }
.ph-input.on { border-color: #5b8cff; box-shadow: 0 0 0 3px rgba(91, 140, 255, 0.2); }
.ph-input span { flex: 1; min-width: 0; }
.ph-input small { display: block; font-size: 0.58rem; color: #8f9bd0; margin-bottom: 1px; }
.ph-input .ph-ic { color: #9fb4ff; }
.ph-ic-end { color: #7f8bbf !important; }
.ph-meter { display: flex; align-items: center; gap: 4px; margin: 0 2px 14px; }
.ph-meter i { width: 26px; height: 4px; border-radius: 3px; background: #2ebe6e; }
.ph-meter i.off { background: rgba(255, 255, 255, 0.14); }
.ph-meter em { margin-left: 6px; font-style: normal; font-weight: 700; font-size: 0.6rem; color: #2ebe6e; }
.ph-cta { display: flex; align-items: center; justify-content: center; gap: 8px; height: 40px; border-radius: 14px; font-weight: 700; color: #fff; background: linear-gradient(135deg, #5b8cff, #3b55e6); box-shadow: 0 10px 22px rgba(59, 85, 230, 0.45); }
.ph-cta-ghost { background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.22); box-shadow: none; }
.ph-g { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: #fff; color: #3b55e6; font-size: 0.7rem; }
.ph-or { display: flex; align-items: center; gap: 8px; margin: 12px 0; color: #7f8bbf; }
.ph-or i { flex: 1; height: 1px; background: rgba(255, 255, 255, 0.14); }
.ph-fine { margin: 14px 0 0; text-align: center; color: #8f9bd0; }
.ph-fine b { color: #9fbbff; }

/* wallet */
.ph-top { display: flex; align-items: center; gap: 9px; margin-bottom: 14px; }
.ph-avatar { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; font-weight: 800; background: linear-gradient(135deg, #ff9a6a, #ff5f8d); color: #fff; }
.ph-who { font-weight: 800; font-size: 0.82rem; color: #fff; line-height: 1.1; }
.ph-who small { display: block; font-weight: 500; font-size: 0.58rem; color: #8f9bd0; }
.ph-bell { position: relative; margin-left: auto; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: rgba(255, 255, 255, 0.08); color: #dfe6ff; }
.ph-bell i { position: absolute; top: 6px; right: 7px; width: 7px; height: 7px; border-radius: 50%; background: #ff5f8d; border: 1.5px solid #10163e; }
.ph-title { font-weight: 800; font-size: 1rem; color: #fff; }
.ph-label { display: flex; align-items: center; gap: 6px; margin: 0; color: #8f9bd0; }
.ph-amount { margin: 2px 0 12px; font-size: 1.85rem; font-weight: 800; letter-spacing: -0.03em; color: #fff; line-height: 1.1; }
.ph-amount span { font-size: 1.1rem; color: #b8c4ee; }
.ph-amount em { margin-left: 7px; padding: 2px 7px; vertical-align: 5px; border-radius: 999px; font-style: normal; font-size: 0.58rem; font-weight: 800; letter-spacing: 0.04em; color: #bcd0ff; background: rgba(91, 140, 255, 0.2); }
.ph-card { position: relative; height: 112px; margin-bottom: 14px; padding: 12px 14px; border-radius: 18px; overflow: hidden; color: #fff; display: flex; flex-direction: column; justify-content: space-between;
  background: radial-gradient(120px 90px at 82% 14%, rgba(255, 150, 210, 0.95), transparent 70%), radial-gradient(130px 100px at 18% 96%, rgba(255, 140, 90, 0.9), transparent 70%), linear-gradient(135deg, #3b5cff, #6a3fe0 55%, #b04fd8); box-shadow: 0 14px 26px rgba(70, 60, 220, 0.4); }
.ph-card-brand { font-weight: 800; font-size: 0.78rem; }
.ph-card-net { position: absolute; top: 12px; right: 14px; font-weight: 700; font-size: 0.6rem; opacity: 0.9; }
.ph-card-addr { font: 700 0.76rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.06em; }
.ph-card-shine { position: absolute; inset: 0; background: linear-gradient(110deg, transparent 35%, rgba(255, 255, 255, 0.35) 50%, transparent 65%); transform: translateX(-120%); animation: ps-shine 5s ease-in-out infinite; }
@keyframes ps-shine { 0%, 55% { transform: translateX(-120%); } 85%, 100% { transform: translateX(120%); } }
.ph-quick { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 14px; text-align: center; font-weight: 700; font-size: 0.6rem; color: #cfd8ff; }
.ph-quick span { display: grid; justify-items: center; gap: 5px; }
.ph-quick i { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; color: #fff; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.12); }
.ph-quick span:first-child i { background: linear-gradient(135deg, #5b8cff, #3b55e6); border-color: transparent; box-shadow: 0 8px 16px rgba(59, 85, 230, 0.45); }
.ph-sheet { position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 14px 22px; border-radius: 24px 24px 0 0; background: #f6f8ff; color: #0c1445; }
.ph-sheet-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.ph-sheet-head b { font-weight: 800; font-size: 0.78rem; }
.ph-sheet-head span { font-weight: 700; font-size: 0.6rem; color: #3b6bff; }
.ph-tx { display: flex; align-items: center; gap: 9px; padding: 7px 0; border-top: 1px solid rgba(12, 20, 69, 0.07); }
.ph-tx:first-of-type { border-top: 0; }
.ph-tx > i { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; }
.ph-tx > i.in { background: #dff6e6; color: #1f8d4d; } .ph-tx > i.out { background: #ffe3e3; color: #d03c3c; }
.ph-tx > span { flex: 1; font-weight: 700; line-height: 1.2; }
.ph-tx small { display: block; font-weight: 500; font-size: 0.58rem; color: #7080a8; }
.ph-tx em { font-style: normal; text-align: right; line-height: 1.2; }
.ph-tx em b { display: block; font-weight: 800; } .ph-tx em small { font-size: 0.54rem; }
.ph-tx b.up { color: #1f8d4d; } .ph-tx b.down { color: #d03c3c; }

/* activity */
.ph-tabs { display: flex; gap: 3px; margin: 0 0 14px; padding: 3px; border-radius: 12px; background: rgba(255, 255, 255, 0.07); }
.ph-tabs span { flex: 1; text-align: center; padding: 6px 0; border-radius: 9px; color: #9aa6d6; font-weight: 700; font-size: 0.62rem; }
.ph-tabs span.on { color: #fff; background: linear-gradient(135deg, #5b8cff, #3b55e6); box-shadow: 0 6px 12px rgba(59, 85, 230, 0.4); }
.ph-delta { display: flex; align-items: center; gap: 4px; margin: 0 0 14px; font-weight: 800; color: #2ebe6e; }
.ph-delta small { font-weight: 500; color: #8f9bd0; margin-left: 2px; }
.ph-plot { position: relative; height: 138px; background: repeating-linear-gradient(180deg, transparent 0 33px, rgba(255, 255, 255, 0.07) 33px 34px); }
.ph-bars { position: absolute; inset: 0; display: flex; align-items: flex-end; gap: 9px; padding: 0 4px; }
.ph-bars i { flex: 1; height: var(--h); border-radius: 12px; background: linear-gradient(180deg, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.09)); transform-origin: bottom; transform: scaleY(0.12); transition: transform 0.9s cubic-bezier(0.2, 0.9, 0.3, 1.1); }
.ph-bars i.hot { background: linear-gradient(180deg, #7fa2ff, #3b55e6); box-shadow: 0 0 18px rgba(80, 120, 255, 0.55); }
.ph-tip { position: absolute; z-index: 1; transform: translateX(-50%); padding: 4px 8px; border-radius: 8px; white-space: nowrap; font-weight: 800; font-size: 0.58rem; color: #0c1445; background: #fff; box-shadow: 0 6px 14px rgba(0, 0, 0, 0.35); }
.ph-tip::after { content: ''; position: absolute; left: 50%; bottom: -3px; width: 7px; height: 7px; margin-left: -3px; background: #fff; transform: rotate(45deg); }
[data-reveal].in .ph-bars i { transform: none; }
[data-reveal].in .ph-bars i:nth-child(2) { transition-delay: 0.07s; } [data-reveal].in .ph-bars i:nth-child(3) { transition-delay: 0.14s; }
[data-reveal].in .ph-bars i:nth-child(4) { transition-delay: 0.21s; } [data-reveal].in .ph-bars i:nth-child(5) { transition-delay: 0.28s; } [data-reveal].in .ph-bars i:nth-child(6) { transition-delay: 0.35s; }
.ph-months { display: flex; gap: 9px; padding: 0 4px; margin-top: 7px; color: #7f8bbf; font-size: 0.58rem; }
.ph-months span { flex: 1; text-align: center; } .ph-months span.on { color: #9fbbff; font-weight: 800; }
.ph-io { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 16px; }
.ph-io span { display: grid; grid-template-columns: 26px 1fr; column-gap: 8px; align-items: center; padding: 9px; border-radius: 14px; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.08); color: #9aa6d6; font-size: 0.6rem; }
.ph-io i { grid-row: span 2; display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; }
.ph-io i.up { color: #2ebe6e; background: rgba(46, 190, 110, 0.18); } .ph-io i.down { color: #f05a5a; background: rgba(240, 90, 90, 0.18); }
.ph-io b { color: #fff; font-size: 0.82rem; }
.ph-trust { display: flex; align-items: center; gap: 8px; margin-top: 12px; padding: 9px 12px; border-radius: 14px; background: rgba(91, 140, 255, 0.12); color: #b8c4ee; font-size: 0.62rem; }
.ph-trust .ph-ic { color: #7fa2ff; }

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
