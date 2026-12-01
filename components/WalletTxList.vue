<template>
  <div class="fm-list">
    <div v-if="items.length === 0" class="fm-empty">
      <h3>No activity yet</h3>
      <p>Money you send or receive will show up here.</p>
    </div>

    <div
      v-for="item in items"
      :key="item.id"
      class="fm-list-item fm-list-click"
      role="button"
      tabindex="0"
      @click="open = item"
      @keydown.enter="open = item"
    >
      <span class="mo-tx-icon" :class="item.direction" aria-hidden="true">
        <v-icon size="20">
          {{
            item.kind === 'ach'
              ? 'mdi-bank-outline'
              : item.direction === 'sent'
                ? 'mdi-arrow-top-right'
                : 'mdi-arrow-bottom-left'
          }}
        </v-icon>
      </span>
      <div class="fm-who">
        <strong v-if="item.kind === 'ach'">{{ item.label || 'Bank transfer (ACH)' }}</strong>
        <strong v-else>
          {{ item.direction === 'sent' ? 'Sent to' : 'Received from' }}
          {{ item.counterparty ? shortAddress(item.counterparty) : 'a wallet' }}
        </strong>
        <span>
          {{ formatDate(item.date) }} · {{ stateLabel(item.state) }}<template v-if="item.kind === 'ach' && item.note"> · {{ item.note }}</template>
        </span>
      </div>
      <span :class="item.direction === 'received' ? 'fm-amount-in' : ''">
        {{ item.direction === 'sent' ? '−' : '+' }}{{ formatUsdc(item.amount) }}
        USDC
      </span>
    </div>

    <v-dialog :model-value="!!open" max-width="460" @update:model-value="open = null">
      <v-card v-if="open" class="pa-5" rounded="xl">
        <div class="d-flex align-center ga-3 mb-4">
          <span class="mo-tx-icon" :class="open.direction" aria-hidden="true">
            <v-icon size="20">{{ open.kind === 'ach' ? 'mdi-bank-outline' : open.direction === 'sent' ? 'mdi-arrow-top-right' : 'mdi-arrow-bottom-left' }}</v-icon>
          </span>
          <div class="flex-grow-1">
            <strong>{{ open.kind === 'ach' ? 'Bank transfer (ACH)' : open.direction === 'sent' ? 'Sent' : 'Received' }}</strong>
            <div class="text-medium-emphasis text-body-2">{{ stateLabel(open.state) }}</div>
          </div>
          <strong :class="open.direction === 'received' ? 'fm-amount-in' : ''">
            {{ open.direction === 'sent' ? '−' : '+' }}{{ formatUsdc(open.amount) }} USDC
          </strong>
        </div>

        <dl class="mo-tx-detail">
          <template v-if="open.kind === 'ach'">
            <dt>Paid from your bank</dt>
            <dd>{{ open.bankAmount }} {{ open.bankCurrency }}</dd>
            <dt>You receive</dt>
            <dd>{{ formatUsdc(open.amount) }} USDC</dd>
            <dt>What is happening</dt>
            <dd>{{ open.problem ? open.problem : open.note }}</dd>
          </template>
          <template v-else>
            <dt>{{ open.direction === 'sent' ? 'To' : 'From' }}</dt>
            <dd class="mo-tx-mono">{{ open.counterparty || 'a wallet' }}</dd>
          </template>
          <dt>Started</dt>
          <dd>{{ formatDate(open.date) }}</dd>
          <template v-if="open.kind === 'ach' && open.updated && open.state !== 'PENDING'">
            <dt>Finished</dt>
            <dd>{{ formatDate(open.updated) }}</dd>
          </template>
          <template v-if="open.txHash">
            <dt>Blockchain receipt</dt>
            <dd class="mo-tx-mono">{{ open.txHash }}</dd>
          </template>
          <template v-if="open.ref">
            <dt>Reference</dt>
            <dd class="mo-tx-mono">{{ open.ref }}</dd>
          </template>
        </dl>

        <div class="d-flex ga-2 mt-5">
          <v-btn v-if="open.txHash || open.ref" variant="tonal" prepend-icon="mdi-content-copy" @click="copy(open.txHash || open.ref || '')">
            {{ copied ? 'Copied' : open.txHash ? 'Copy receipt' : 'Copy reference' }}
          </v-btn>
          <v-spacer />
          <v-btn color="primary" variant="flat" @click="open = null">Close</v-btn>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import {
  formatDate,
  formatUsdc,
  shortAddress,
  stateLabel,
} from '~/composables/useWallet'
import type { ActivityItem } from '~/composables/useWallet'

defineProps({
  items: { type: Array as () => ActivityItem[], required: true },
})

const open = ref<ActivityItem | null>(null)
const copied = ref(false)
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    setTimeout(() => (copied.value = false), 1500)
  } catch {
    /* clipboard not available */
  }
}
</script>
