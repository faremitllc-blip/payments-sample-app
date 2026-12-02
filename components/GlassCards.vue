<template>
  <div class="gc-wrap" :class="{ on }" aria-hidden="true">
    <div class="gc gc-a">
      <span class="gc-word">mondo</span>
      <i class="gc-chip" />
      <svg class="gc-tap" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M6 9c2 2 2 4 0 6M10 6.5c3.5 3.2 3.5 7.8 0 11M14 4c5 4.6 5 11.4 0 16" />
      </svg>
      <span class="gc-num">•••• •••• •••• 2345</span>
      <span class="gc-tag">USDC · EUR · GBP</span>
      <span class="gc-exp">10/30</span>
    </div>
    <div class="gc gc-b">
      <span class="gc-word">mondo</span>
      <i class="gc-chip" />
      <span class="gc-num">•••• •••• •••• 7781</span>
      <span class="gc-tag">virtual account</span>
      <span class="gc-exp">04/29</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps({ on: { type: Boolean, default: false } })
</script>

<style scoped>
.gc-wrap { position: absolute; inset: 0; container-type: size; pointer-events: none; opacity: 0; transform: scale(0.96); transition: opacity 0.7s ease, transform 0.9s ease; }
.gc-wrap.on { opacity: 1; transform: none; }

/* Frosted glass: the living background behind the hero shows through, blurred. */
.gc {
  --w: 52cqw; position: absolute; width: var(--w); aspect-ratio: 1.586; font-size: calc(var(--w) / 26);
  border-radius: 1.4em; color: rgba(255, 255, 255, 0.92); overflow: hidden;
  background:
    radial-gradient(120% 90% at 8% 0%, rgba(255, 255, 255, 0.28), transparent 55%),
    linear-gradient(135deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.04) 50%, rgba(255, 255, 255, 0.12));
  border: 1px solid rgba(255, 255, 255, 0.3);
  -webkit-backdrop-filter: blur(16px) saturate(1.6); backdrop-filter: blur(16px) saturate(1.6);
  box-shadow: 0 2.2em 3.4em rgba(4, 6, 30, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.45), inset 0 -1.2em 2em rgba(120, 140, 255, 0.12);
  will-change: transform;
}
.gc::after { /* a soft highlight that slides across the glass */
  content: ''; position: absolute; inset: -20%; background: linear-gradient(105deg, transparent 40%, rgba(255, 255, 255, 0.22) 50%, transparent 60%);
  transform: translateX(-60%); animation: gc-sheen 6s ease-in-out infinite;
}
.gc-a { left: 5cqw; top: 8cqh; transform: perspective(900px) rotateX(16deg) rotateY(-20deg) rotateZ(-12deg); animation: gc-float-a 7s ease-in-out infinite; }
.gc-b { --w: 40cqw; right: 12cqw; bottom: 7cqh; transform: perspective(900px) rotateX(20deg) rotateY(-14deg) rotateZ(7deg); animation: gc-float-b 8s ease-in-out infinite; z-index: -1; opacity: 0.92; }
.gc > span, .gc > i, .gc > svg { position: absolute; }
.gc-word { left: 6%; top: 9%; font-size: 1.9em; font-weight: 800; letter-spacing: -0.02em; }
.gc-chip {
  left: 7%; top: 36%; width: 14%; aspect-ratio: 1.3; border-radius: 0.5em;
  background: repeating-linear-gradient(90deg, transparent 0 32%, rgba(255, 255, 255, 0.5) 32% 36%), repeating-linear-gradient(0deg, transparent 0 32%, rgba(255, 255, 255, 0.5) 32% 36%), linear-gradient(135deg, rgba(255, 255, 255, 0.45), rgba(255, 255, 255, 0.12));
  border: 1px solid rgba(255, 255, 255, 0.55);
}
.gc-tap { right: 7%; top: 10%; width: 2.2em; height: 2.2em; opacity: 0.8; }
.gc-num { left: 6%; bottom: 25%; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 1.35em; letter-spacing: 0.12em; text-shadow: 0 1px 8px rgba(0, 0, 0, 0.25); }
.gc-tag { left: 6%; bottom: 9%; font-size: 0.95em; letter-spacing: 0.1em; text-transform: uppercase; opacity: 0.75; }
.gc-exp { right: 6%; bottom: 9%; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 1em; opacity: 0.85; }
@keyframes gc-float-a {
  0%, 100% { transform: perspective(900px) rotateX(16deg) rotateY(-20deg) rotateZ(-12deg) translateY(0); }
  50% { transform: perspective(900px) rotateX(12deg) rotateY(-14deg) rotateZ(-9deg) translateY(-3%); }
}
@keyframes gc-float-b {
  0%, 100% { transform: perspective(900px) rotateX(20deg) rotateY(-14deg) rotateZ(7deg) translateY(0); }
  50% { transform: perspective(900px) rotateX(24deg) rotateY(-8deg) rotateZ(10deg) translateY(3%); }
}
@keyframes gc-sheen { 0%, 20% { transform: translateX(-60%); } 70%, 100% { transform: translateX(60%); } }
@media (prefers-reduced-motion: reduce) { .gc, .gc::after { animation: none; } }
</style>
