<template>
  <div class="mo-landing">
    <div class="fm-wrap">
      <section class="mo-vhero" aria-label="Mondo">
        <!-- Living background: its colours follow the edge of the film, so the film has no visible border. -->
        <div ref="bg" class="mo-vhero-bg" aria-hidden="true"><i /><i /></div>
        <!-- Background film. Muted and looping so it can start by itself on phones. -->
        <video
          ref="film"
          class="mo-vhero-video"
          muted
          loop
          playsinline
          preload="auto"
          poster="/hero/mondo-hero-poster.jpg"
          aria-hidden="true"
          tabindex="-1"
          disablepictureinpicture
          disableremoteplayback
        >
          <source src="/hero/mondo-hero.webm" type="video/webm" />
          <source src="/hero/mondo-hero.mp4" type="video/mp4" />
        </video>
        <div class="mo-vhero-shade" aria-hidden="true" />

        <div class="mo-vhero-copy">
          <p class="mo-vhero-kicker">Virtual banking · Open banking · Digital dollars</p>
          <h1>Bank accounts and digital dollars, together.</h1>
          <p class="mo-vhero-lede">
            Get US, euro and pound bank details, plus a USDC wallet. Money paid
            into your bank details lands in your wallet, and you can send it on to
            anyone with a wallet address.
          </p>

          <div class="fm-cta-row">
            <template v-if="session">
              <v-btn size="x-large" to="/wallet" color="primary" variant="flat">Open my wallet</v-btn>
              <v-btn size="x-large" to="/bank" variant="outlined" class="mo-vhero-ghost">Bank accounts</v-btn>
            </template>
            <template v-else>
              <v-btn size="x-large" to="/signup" color="primary" variant="flat">Sign up free</v-btn>
              <v-btn size="x-large" to="/login" variant="outlined" class="mo-vhero-ghost">Log in</v-btn>
            </template>
          </div>

          <p v-if="mode.loaded" class="mo-vhero-notice">
            {{
              mode.live
                ? 'Live mode: transfers move real money and cannot be undone.'
                : 'Test mode: this app uses a test network, so no real money moves.'
            }}
          </p>
        </div>
      </section>
    </div>

    <div class="fm-wrap">
      <LazyCoinWorld />
    </div>

    <section class="fm-wrap fm-actions" aria-label="What you can do">
      <NuxtLink :to="bankLink" class="fm-tile fm-tile-bank">
        <div>
          <h3>Bank accounts</h3>
          <p>
            Get your own bank details to be paid by bank transfer. What arrives
            is turned into USDC in your wallet.
          </p>
          <ul class="fm-chips" aria-label="Currencies">
            <li>USD · ACH and wire</li>
            <li>EUR · SEPA</li>
            <li>GBP · Faster Payments</li>
          </ul>
          <p class="fm-tile-fine">
            Needs a quick identity check. Available currencies can depend on it.
          </p>
        </div>
        <v-icon size="28" aria-hidden="true">mdi-bank-outline</v-icon>
      </NuxtLink>

      <NuxtLink :to="walletLink" class="fm-tile fm-tile-wallet">
        <div>
          <h3>Create wallet</h3>
          <p>Get your own USDC wallet and address in one step.</p>
        </div>
        <v-icon size="28" aria-hidden="true">mdi-wallet-outline</v-icon>
      </NuxtLink>

      <NuxtLink to="/send" class="fm-tile fm-tile-send">
        <div>
          <h3>Send USDC</h3>
          <p>Pay anyone with a wallet address. Review before it goes.</p>
        </div>
        <v-icon size="28" aria-hidden="true">mdi-arrow-top-right</v-icon>
      </NuxtLink>

      <NuxtLink to="/receive" class="fm-tile fm-tile-receive">
        <div>
          <h3>Receive</h3>
          <p>Share your wallet address, or your bank details, to get paid.</p>
        </div>
        <v-icon size="28" aria-hidden="true">mdi-arrow-bottom-left</v-icon>
      </NuxtLink>

      <NuxtLink to="/activity" class="fm-tile fm-tile-activity">
        <div>
          <h3>Activity</h3>
          <p>See everything you sent and received, with its status.</p>
        </div>
        <v-icon size="28" aria-hidden="true">mdi-receipt-text-outline</v-icon>
      </NuxtLink>
    </section>

    <section class="fm-band">
      <div class="fm-wrap">
        <h2>Three steps from sign up to sent.</h2>
        <ol class="fm-steps">
          <li>
            <span class="fm-step-number" aria-hidden="true">1</span>
            <h3>Sign up</h3>
            <p>Use your email and a password. It takes under a minute.</p>
          </li>
          <li>
            <span class="fm-step-number" aria-hidden="true">2</span>
            <h3>Create your wallet</h3>
            <p>
              One tap gives you an address that is yours to share. Verify your
              identity to add bank details.
            </p>
          </li>
          <li>
            <span class="fm-step-number" aria-hidden="true">3</span>
            <h3>Get paid and send</h3>
            <p>
              Receive by bank transfer or USDC, then send USDC to any wallet
              address.
            </p>
          </li>
        </ol>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'app' })
useHead({ title: 'Bank accounts and USDC' })

const { session, load } = useAuth()
const { mode, loadMode } = useAppMode()
load()
loadMode()

// Start the film. Skipped for visitors who asked for less motion or have data saver on; they see
// the still picture instead. If the browser refuses to autoplay, the still picture stays.
const film = ref<HTMLVideoElement | null>(null)
const bg = ref<HTMLElement | null>(null)

// Reads the colour along the film's seam (right edge on a laptop, bottom edge on a phone) and
// feeds it to the background, so both blend into one picture. Cheap: a 24x14 pixel snapshot.
function watchEdges(v: HTMLVideoElement) {
  const el = bg.value
  if (!el) return () => {}
  const cv = document.createElement('canvas')
  cv.width = 24; cv.height = 14
  const cx = cv.getContext('2d', { willReadFrequently: true })
  if (!cx) return () => {}
  let cur: number[][] = [[28, 18, 80], [42, 16, 96], [74, 26, 90]]
  const stack = () => window.matchMedia('(max-width: 860px)').matches
  const sample = () => {
    if (v.readyState < 2) return
    try {
      cx.drawImage(v, 0, 0, 24, 14)
      const d = cx.getImageData(0, 0, 24, 14).data
      const px = (x: number, y: number) => { const i = (y * 24 + x) * 4; return [d[i], d[i + 1], d[i + 2]] }
      const avg = (pts: number[][]) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0])
      let next: number[][]
      if (stack()) { // seam along the bottom: left, middle, right
        const row = (x0: number, x1: number) => avg([...Array(x1 - x0)].flatMap((_, i) => [px(x0 + i, 12), px(x0 + i, 13)]))
        next = [row(0, 8), row(8, 16), row(16, 24)]
      } else { // seam down the right: top, middle, bottom (columns around where the fade starts)
        const col = (y0: number, y1: number) => avg([...Array(y1 - y0)].flatMap((_, i) => [px(13, y0 + i), px(14, y0 + i), px(15, y0 + i)]))
        next = [col(0, 5), col(5, 9), col(9, 14)]
      }
      cur = cur.map((c, i) => c.map((n, k) => n + (next[i][k] - n) * 0.22))
      cur.forEach((c, i) => el.style.setProperty(`--c${i + 1}`, `rgb(${c.map((n) => Math.round(n)).join(',')})`))
    } catch { /* a frame that cannot be read is simply skipped */ }
  }
  v.addEventListener('loadeddata', sample)
  const id = window.setInterval(() => { if (!v.paused && !document.hidden) sample() }, 140)
  sample()
  return () => window.clearInterval(id)
}

onMounted(() => {
  const v = film.value
  if (!v) return
  watchEdges(v)
  const saveData = (navigator as any).connection?.saveData === true
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || saveData) {
    v.removeAttribute('autoplay'); v.preload = 'none'; return
  }
  v.muted = true
  const go = () => v.play().catch(() => {})
  go()
  // Pause while the tab is hidden or the film is off screen to save battery.
  document.addEventListener('visibilitychange', () => (document.hidden ? v.pause() : go()))
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? go() : v.pause()))).observe(v)
  }
})

const walletLink = computed(() => (session.value ? '/wallet' : '/signup'))
const bankLink = computed(() => (session.value ? '/bank' : '/signup'))
</script>
