<template>
  <button type="button" class="mc" :aria-label="`Mondo wallet card for ${holder}. Tap to copy the address.`" @click="$emit('copy')">
    <span class="mc-lines" aria-hidden="true"></span>
    <span class="mc-glow" aria-hidden="true"></span>
    <span class="mc-top">
      <span class="mc-kind">Mondo wallet</span>
      <img src="/usdc-coin.png" alt="" width="34" height="34" class="mc-coin" />
    </span>
    <span class="mc-chip" aria-hidden="true"></span>
    <span class="mc-num">•••• •••• •••• {{ last4 }}</span>
    <span class="mc-bot">
      <span class="mc-col"><small>Holder</small><b>{{ holder }}</b></span>
      <span class="mc-col mc-right"><small>Network</small><b>{{ network }}</b></span>
    </span>
  </button>
</template>

<script setup lang="ts">
const props = defineProps<{ holder: string; address: string; network: string }>()
defineEmits<{ (e: 'copy'): void }>()
const last4 = computed(() => props.address.replace(/^0x/i, '').slice(-4).toUpperCase())
</script>

<style scoped>
.mc {
  position: relative; display: flex; flex-direction: column; justify-content: space-between;
  width: 100%; max-width: 420px; aspect-ratio: 1.586; padding: 22px 24px; border: 0; border-radius: 26px; overflow: hidden;
  text-align: left; cursor: pointer; color: #fff; font: inherit;
  background: linear-gradient(135deg, #3b5cff 0%, #6a3fe0 48%, #c04fd0 82%, #ff8a6b 118%);
  box-shadow: 0 26px 50px -22px rgba(80, 60, 220, 0.75), inset 0 0 0 1px rgba(255, 255, 255, 0.22);
  transition: transform 0.2s ease;
}
.mc:hover { transform: translateY(-3px) rotate(-0.4deg); }
.mc:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
/* Fine concentric lines, like the grain on a banknote */
.mc-lines { position: absolute; inset: 0; opacity: 0.38; mix-blend-mode: soft-light;
  background: repeating-radial-gradient(circle at 78% 18%, rgba(255, 255, 255, 0.9) 0 1px, transparent 1px 7px); }
.mc-glow { position: absolute; width: 70%; aspect-ratio: 1; right: -22%; top: -30%; border-radius: 50%;
  background: radial-gradient(closest-side, rgba(255, 190, 150, 0.65), rgba(255, 190, 150, 0)); }
.mc > * { position: relative; }
.mc-lines, .mc-glow { position: absolute; }
.mc-top { display: flex; align-items: center; justify-content: space-between; }
.mc-kind { font-family: Outfit, sans-serif; font-weight: 600; font-size: 1.02rem; letter-spacing: 0.01em; }
.mc-coin { border-radius: 50%; box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.5); }
.mc-chip { width: 44px; height: 32px; border-radius: 8px; background: linear-gradient(135deg, #ffe7b8, #e9b86b); box-shadow: inset 0 0 0 1px rgba(90, 50, 0, 0.25); }
.mc-num { font-family: Outfit, sans-serif; font-size: 1.28rem; font-weight: 600; letter-spacing: 0.12em; font-variant-numeric: tabular-nums; text-shadow: 0 1px 8px rgba(30, 10, 90, 0.35); }
.mc-bot { display: flex; justify-content: space-between; gap: 12px; }
.mc-col { display: flex; flex-direction: column; min-width: 0; }
.mc-col small { font-size: 0.7rem; opacity: 0.8; }
.mc-col b { font-size: 0.95rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mc-right { text-align: right; }
@media (prefers-reduced-motion: reduce) { .mc { transition: none; } .mc:hover { transform: none; } }
</style>
