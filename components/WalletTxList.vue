<template>
  <div class="fm-list">
    <div v-if="items.length === 0" class="fm-empty">
      <h3>Nothing here</h3>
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
          {{ nameOf(item.counterparty) }}
        </strong>
        <span>
          <span class="nw">{{ formatDate(item.date) }}</span> · <span class="nw">{{ stateLabel(item.state) }}</span><template v-if="item.kind === 'ach' && item.note"> · {{ item.note }}</template>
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
            <dd>
              <b v-if="open.counterparty && names[open.counterparty.toLowerCase()]">{{ names[open.counterparty.toLowerCase()] }}<br /></b>
              <span class="mo-tx-mono">{{ open.counterparty || 'a wallet' }}</span>
            </dd>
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

        <div class="mo-rcpt-actions">
          <v-btn variant="tonal" size="small" prepend-icon="mdi-printer-outline" @click="printReceipt(open)">Print</v-btn>
          <v-btn variant="tonal" size="small" prepend-icon="mdi-download-outline" @click="saveReceipt(open)">Save</v-btn>
          <v-btn variant="tonal" size="small" color="success" prepend-icon="mdi-whatsapp" @click="shareReceipt(open)">WhatsApp</v-btn>
        </div>

        <div class="d-flex ga-2 mt-3">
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

const props = defineProps({
  items: { type: Array as () => ActivityItem[], required: true },
  /** Saved names, keyed by lower-case wallet address. */
  names: { type: Object as () => Record<string, string>, default: () => ({}) },
})

function nameOf(addr?: string): string {
  if (!addr) return 'a wallet'
  return props.names[addr.toLowerCase()] || shortAddress(addr)
}

const open = ref<ActivityItem | null>(null)

/** The lines of one receipt, in reading order. Used by print, save and share alike. */
function receiptLines(i: ActivityItem): [string, string][] {
  const out: [string, string][] = []
  const kind = i.kind === 'ach' ? 'Bank transfer (ACH)' : i.direction === 'sent' ? 'Sent' : 'Received'
  out.push(['Type', kind], ['Status', stateLabel(i.state)])
  out.push([i.direction === 'sent' ? 'Amount sent' : 'Amount received', `${formatUsdc(i.amount)} USDC`])
  if (i.kind === 'ach') {
    out.push(['Paid from your bank', `${i.bankAmount} ${i.bankCurrency}`])
    if (i.problem) out.push(['Note', i.problem])
  } else {
    out.push([i.direction === 'sent' ? 'To' : 'From', i.counterparty || 'a wallet'])
  }
  out.push(['Date', formatDate(i.date)])
  if (i.txHash) out.push(['Blockchain receipt', i.txHash])
  if (i.ref) out.push(['Reference', i.ref])
  return out
}

function receiptText(i: ActivityItem): string {
  return ['Mondo receipt', '', ...receiptLines(i).map(([k, v]) => `${k}: ${v}`)].join('\n')
}

function esc(t: string): string {
  return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)
}

function printReceipt(i: ActivityItem) {
  const rows = receiptLines(i)
    .map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`)
    .join('')
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Mondo receipt</title><style>
    body{font-family:-apple-system,Segoe UI,Arial,sans-serif;color:#111;margin:40px auto;max-width:560px;padding:0 16px}
    h1{font-size:22px;margin:0 0 4px}p{color:#666;margin:0 0 24px}
    table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px 0;border-bottom:1px solid #e5e5e5;vertical-align:top;font-size:14px}
    th{width:38%;color:#666;font-weight:500}td{word-break:break-all}
  </style></head><body><h1>Mondo receipt</h1><p>Printed ${esc(new Date().toLocaleString())}</p><table>${rows}</table></body></html>`
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(frame)
  const doc = frame.contentWindow?.document
  if (!doc || !frame.contentWindow) return frame.remove()
  doc.open()
  doc.write(html)
  doc.close()
  setTimeout(() => {
    frame.contentWindow?.focus()
    frame.contentWindow?.print()
    setTimeout(() => frame.remove(), 2000)
  }, 250)
}

/** Saves the receipt as a picture, which can then be kept or sent anywhere. */
function saveReceipt(i: ActivityItem) {
  const lines = receiptLines(i)
  const W = 900
  const wrap = (c: CanvasRenderingContext2D, text: string, max: number): string[] => {
    const out: string[] = []
    let line = ''
    for (const ch of text) {
      if (c.measureText(line + ch).width > max) {
        out.push(line)
        line = ch
      } else line += ch
    }
    out.push(line)
    return out
  }
  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = '26px sans-serif'
  const blocks = lines.map(([k, v]) => ({ k, v: wrap(probe, v, W - 120) }))
  const H = 200 + blocks.reduce((n, b) => n + 40 + b.v.length * 34, 0) + 70
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const c = cv.getContext('2d')!
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, W, H)
  c.fillStyle = '#111111'
  c.font = 'bold 44px sans-serif'
  c.fillText('Mondo receipt', 60, 100)
  c.fillStyle = '#888888'
  c.font = '24px sans-serif'
  c.fillText(new Date().toLocaleString(), 60, 140)
  let y = 200
  for (const b of blocks) {
    c.fillStyle = '#888888'
    c.font = '22px sans-serif'
    c.fillText(b.k, 60, y)
    y += 36
    c.fillStyle = '#111111'
    c.font = '26px sans-serif'
    for (const l of b.v) {
      c.fillText(l, 60, y)
      y += 34
    }
    y += 4
  }
  cv.toBlob((blob) => {
    if (!blob) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `mondo-receipt-${(i.date || '').slice(0, 10) || 'payment'}.png`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }, 'image/png')
}

function shareReceipt(i: ActivityItem) {
  window.open(`https://wa.me/?text=${encodeURIComponent(receiptText(i))}`, '_blank', 'noopener')
}
const { copied, copy } = useCopy()
</script>
