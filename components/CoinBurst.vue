<template>
  <div class="cb-wrap" :class="{ on }" aria-hidden="true">
    <div class="cb-stage" :key="run">
      <img class="cb-hero" src="/usdc-coin.png" alt="" />
      <div v-for="c in coins" :key="c.i" class="cb-x" :style="c.style">
        <div class="cb-y">
          <img class="cb-img" :src="c.src" alt="" @error="fallback" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Coins pour out of a spinning USDC coin, mostly USDC with some euro and pound, and fade away. Plain
// pictures moved by CSS, so the edges are always sharp. Every time `on` turns true the burst starts over.
const props = defineProps({ on: { type: Boolean, default: false } })
const run = ref(0)
// If a coin picture is missing, show the USDC coin instead of a broken-image box.
function fallback(e: Event) {
  const img = e.target as HTMLImageElement
  if (!img.src.endsWith('/usdc-coin.png')) img.src = '/usdc-coin.png'
}
watch(() => props.on, (v) => { if (v) run.value++ })

// A fixed "random" sequence so every visit sees the same, well-spaced burst.
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const between = (a: number, b: number) => a + rnd() * (b - a)
const SRC = ['/usdc-coin.png', '/eur-coin.png', '/usdc-coin.png', '/gbp-coin.png', '/usdc-coin.png']

const coins = Array.from({ length: 30 }, (_, i) => {
  const left = rnd() < 0.18
  const sign = rnd() < 0.5 ? -1 : 1
  const dur = between(1.6, 2.1)
  const delay = 0.1 + (i / 29) * 1.9 + between(-0.12, 0.12)   // spread evenly, so coins keep pouring out until the end
  return {
    i,
    src: SRC[i % SRC.length],
    style: {
      '--s': `${between(6.5, 12).toFixed(2)}cqw`,
      '--dx': `${(left ? between(-26, -8) : between(8, 50)).toFixed(1)}cqw`,
      '--up': `${between(-42, -16).toFixed(1)}cqh`,
      '--down': `${between(-6, 28).toFixed(1)}cqh`,
      '--spin': `${sign * Math.round(between(1, 3)) * 360 + sign * 45}deg`,
      '--tilt': `${between(-25, 25).toFixed(0)}deg`,
      '--grow': between(0.9, 1.3).toFixed(2),
      '--d': `${dur.toFixed(2)}s`,
      '--dl': `${delay.toFixed(2)}s`,
    } as Record<string, string>,
  }
})
</script>

<style scoped>
.cb-wrap { position: absolute; inset: 0; container-type: size; overflow: hidden; pointer-events: none; opacity: 0; transition: opacity 0.6s ease; }
.cb-wrap.on { opacity: 1; }
.cb-stage { position: absolute; inset: 0; perspective: 900px; }

/* The big coin in the middle: grows in, then sways and floats. */
.cb-hero {
  position: absolute; left: 40cqw; top: 52cqh; width: min(34cqw, 66cqh); aspect-ratio: 1; margin: calc(min(34cqw, 66cqh) / -2) 0 0 calc(min(34cqw, 66cqh) / -2);
  filter: drop-shadow(0 1.4cqh 2cqh rgba(5, 10, 50, 0.45));
  animation: cb-in 0.8s cubic-bezier(0.2, 0.9, 0.3, 1.2) both, cb-sway 2.6s ease-in-out 0.8s infinite alternate;
}
@keyframes cb-in { from { transform: scale(0.15) rotateY(-120deg); opacity: 0; } to { transform: scale(1) rotateY(0); opacity: 1; } }
@keyframes cb-sway { from { transform: translateY(0) rotateY(-24deg) rotateZ(-3deg); } to { transform: translateY(-2.2cqh) rotateY(24deg) rotateZ(3deg); } }

/* Flying coins: sideways, up-then-down, and spinning are three separate movements so the path curves. */
.cb-x { position: absolute; left: 40cqw; top: 52cqh; width: 0; height: 0; animation: cb-x var(--d) cubic-bezier(0.18, 0.55, 0.4, 1) var(--dl) both; }
.cb-y { animation: cb-y var(--d) linear var(--dl) both; }
.cb-img {
  position: absolute; left: 0; top: 0; width: var(--s); aspect-ratio: 1; margin: calc(var(--s) / -2) 0 0 calc(var(--s) / -2);
  filter: drop-shadow(0 0.8cqh 1.1cqh rgba(5, 10, 50, 0.4));
  animation: cb-img var(--d) linear var(--dl) both;
}
@keyframes cb-x { from { transform: translateX(0); } to { transform: translateX(var(--dx)); } }
@keyframes cb-y {
  0% { transform: translateY(0); animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1); }
  38% { transform: translateY(var(--up)); animation-timing-function: cubic-bezier(0.5, 0, 0.9, 0.7); }
  100% { transform: translateY(var(--down)); }
}
@keyframes cb-img {
  0% { opacity: 0; transform: scale(0.25) rotateY(0) rotateZ(var(--tilt)); }
  12% { opacity: 1; }
  78% { opacity: 1; }
  100% { opacity: 0; transform: scale(var(--grow)) rotateY(var(--spin)) rotateZ(var(--tilt)); }
}
@media (prefers-reduced-motion: reduce) { .cb-hero, .cb-x, .cb-y, .cb-img { animation: none; } .cb-x, .cb-y { display: none; } }
</style>
