<template>
  <div class="mt" role="tablist" :aria-label="label">
    <button
      v-for="o in options"
      :key="o.id"
      type="button"
      role="tab"
      :aria-selected="modelValue === o.id"
      :class="{ on: modelValue === o.id }"
      @click="$emit('update:modelValue', o.id)"
    >
      <v-icon size="18" aria-hidden="true">{{ o.icon }}</v-icon>{{ o.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{ modelValue: string; options: { id: string; label: string; icon: string }[]; label: string }>()
defineEmits<{ (e: 'update:modelValue', v: string): void }>()
</script>

<style scoped>
.mt { display: inline-flex; gap: 4px; padding: 4px; margin: 4px 0 8px; max-width: 100%; border-radius: 999px; background: rgba(var(--g-w, 128, 140, 190), 0.1); box-shadow: inset 0 0 0 1px rgba(var(--g-w, 128, 140, 190), 0.16); }
.mt button { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 20px; border: 0; border-radius: 999px; background: none; color: inherit; font: inherit; font-weight: 600; cursor: pointer; opacity: 0.75; white-space: nowrap; }
.mt button:hover { opacity: 1; }
.mt button.on { opacity: 1; color: #fff; background: linear-gradient(135deg, #3b5cff, #6a3fe0 60%, #a548d2); box-shadow: 0 8px 18px -8px rgba(80, 60, 220, 0.9); }
.mt button:focus-visible { outline: 3px solid var(--mo-accent-text, #4a40e0); outline-offset: 2px; }
@media (max-width: 420px) { .mt button { padding: 0 14px; } }
</style>
