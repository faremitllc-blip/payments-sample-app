<template>
  <div class="amt">
    <p :id="uid + '-l'" class="amt-label">{{ label }}</p>
    <div class="amt-display" :class="{ empty: !modelValue }">
      <input
        :value="modelValue"
        class="amt-input"
        inputmode="decimal"
        autocomplete="off"
        placeholder="0"
        :readonly="pad"
        :aria-labelledby="uid + '-l'"
        @input="onInput"
      />
      <span class="amt-unit">{{ unit }}</span>
    </div>
    <p v-if="hint" class="amt-hint">{{ hint }}</p>

    <div v-if="pad" class="amt-pad" role="group" aria-label="Number pad">
      <button v-for="k in keys" :key="k" type="button" class="amt-key" :aria-label="k === 'back' ? 'Delete' : k" @click="press(k)">
        <v-icon v-if="k === 'back'" size="26" aria-hidden="true">mdi-backspace-outline</v-icon>
        <template v-else>{{ k }}</template>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{ modelValue: string; label?: string; unit?: string; hint?: string; decimals?: number }>(),
  { label: 'Amount', unit: 'USDC', hint: '', decimals: 2 },
)
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()

const uid = `amt-${Math.random().toString(36).slice(2, 8)}`
const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back']
// Touch screens get the big number pad. Keyboards just type into the field.
const pad = ref(false)
onMounted(() => {
  pad.value = window.matchMedia('(pointer: coarse)').matches
})

function clean(v: string): string {
  let out = v.replace(/[^\d.]/g, '')
  const dot = out.indexOf('.')
  if (dot !== -1) out = out.slice(0, dot + 1) + out.slice(dot + 1).replace(/\./g, '').slice(0, props.decimals)
  if (out.length > 1 && out.startsWith('0') && out[1] !== '.') out = out.replace(/^0+/, '') || '0'
  return out.slice(0, 12)
}
function onInput(e: Event) {
  emit('update:modelValue', clean((e.target as HTMLInputElement).value))
}
function press(k: string) {
  let v = props.modelValue
  if (k === 'back') v = v.slice(0, -1)
  else if (k === '.') v = v.includes('.') ? v : (v || '0') + '.'
  else v = v + k
  emit('update:modelValue', clean(v))
}
</script>

<style scoped>
.amt { display: grid; gap: 6px; }
.amt-label { margin: 0; font-size: 0.85rem; text-align: center; color: var(--fm-muted); }
.amt-display { display: grid; justify-items: center; gap: 2px; padding: 14px 8px 10px; }
.amt-input {
  width: 100%; border: 0; outline: 0; background: transparent; color: var(--fm-ink); text-align: center;
  font-family: Outfit, sans-serif; font-weight: 600; letter-spacing: -0.03em;
  font-size: clamp(3rem, 12vw, 4.4rem); line-height: 1.05; caret-color: var(--g-focus, #9aa7ff);
}
.amt-input::placeholder { color: rgba(var(--g-w, 255, 255, 255), 0.3); }
.amt-input:focus-visible { outline: 0; }
.amt-display:focus-within .amt-unit { color: var(--mo-accent-text, #c9d0ff); }
.amt-unit { padding: 4px 14px; border-radius: 999px; background: rgba(var(--g-w, 255, 255, 255), 0.08); color: var(--fm-muted); font-weight: 600; font-size: 0.85rem; }
.amt-hint { margin: 0; text-align: center; font-size: 0.88rem; color: var(--fm-muted); }
.amt-pad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 10px; }
.amt-key {
  height: 64px; border: 0; border-radius: 22px; cursor: pointer; color: var(--fm-ink);
  font: 500 1.6rem Outfit, sans-serif; background: rgba(var(--g-w, 255, 255, 255), 0.07);
  box-shadow: inset 0 0 0 1px rgba(var(--g-w, 255, 255, 255), 0.08); -webkit-tap-highlight-color: transparent;
  transition: background 0.12s;
}
.amt-key:active { background: rgba(120, 130, 255, 0.3); }
.amt-key:focus-visible { outline: 3px solid var(--g-focus, #9aa7ff); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .amt-key { transition: none; } }
</style>
