/**
 * Draws a post as a picture (1080 x 1350) that can be sent to WhatsApp, Instagram, X and so on.
 * It is drawn in the browser from the post's own words, so what is in the picture is exactly what
 * the person sees in the preview: no address, no recipient, and an amount only if they showed it.
 */
export interface ShareCardOptions {
  name: string
  handle?: string | null
  headline: string
  body?: string
  when?: string
}

const FONT = "'Plus Jakarta Sans', 'Outfit', system-ui, -apple-system, 'Segoe UI', sans-serif"
const HEAD = "'Outfit', 'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif"

function wrap(g: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const test = line ? `${line} ${word}` : word
      if (g.measureText(test).width > maxWidth && line) {
        lines.push(line)
        line = word
      } else {
        line = test
      }
    }
    lines.push(line)
  }
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines)
    let last = cut[maxLines - 1]
    while (last.length > 1 && g.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1)
    cut[maxLines - 1] = `${last}…`
    return cut
  }
  return lines
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

export async function renderShareCard(o: ShareCardOptions): Promise<Blob> {
  const W = 1080
  const H = 1350
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')!
  try {
    await (document as any).fonts?.ready
  } catch {
    /* fonts are a nicety */
  }

  const bg = g.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#3b5cff')
  bg.addColorStop(0.55, '#6a3fe0')
  bg.addColorStop(1, '#b04fd8')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  const glow = g.createRadialGradient(W * 0.85, H * 0.1, 10, W * 0.85, H * 0.1, 620)
  glow.addColorStop(0, 'rgba(255,255,255,0.34)')
  glow.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, W, H)

  // Brand
  g.fillStyle = '#fff'
  g.font = `700 60px ${HEAD}`
  g.textBaseline = 'alphabetic'
  g.fillText('Mondo', 90, 150)

  // Work out the words first, so the white card fits them.
  const cx = 70
  const cw = W - 140
  const headLines: string[] = []
  const bodyLines: string[] = []
  if (o.headline) {
    g.font = `700 68px ${HEAD}`
    headLines.push(...wrap(g, o.headline, cw - 140, 4))
  }
  if (o.body) {
    g.font = `500 42px ${FONT}`
    bodyLines.push(...wrap(g, o.body, cw - 140, o.headline ? 6 : 10))
  }
  const textH = headLines.length * 84 + (headLines.length && bodyLines.length ? 14 : 0) + bodyLines.length * 58
  const ch = Math.min(860, Math.max(520, 230 + textH + 70))
  const cy = Math.round(230 + (820 - ch) / 2)

  g.save()
  g.shadowColor = 'rgba(20,20,90,0.35)'
  g.shadowBlur = 60
  g.shadowOffsetY = 28
  g.fillStyle = '#fff'
  roundRect(g, cx, cy, cw, ch, 56)
  g.fill()
  g.restore()

  // Avatar
  const ax = cx + 70
  const ay = cy + 70
  const av = g.createLinearGradient(ax, ay, ax + 96, ay + 96)
  av.addColorStop(0, '#3b5cff')
  av.addColorStop(0.6, '#6a3fe0')
  av.addColorStop(1, '#b04fd8')
  g.fillStyle = av
  g.beginPath()
  g.arc(ax + 48, ay + 48, 48, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#fff'
  g.font = `700 46px ${HEAD}`
  g.textAlign = 'center'
  g.fillText((o.name.trim()[0] || 'M').toUpperCase(), ax + 48, ay + 64)
  g.textAlign = 'left'

  g.fillStyle = '#0c1445'
  g.font = `700 42px ${HEAD}`
  g.fillText(wrap(g, o.name, cw - 280, 1)[0] || '', ax + 120, ay + 42)
  g.fillStyle = '#6b7090'
  g.font = `500 30px ${FONT}`
  g.fillText([o.handle ? `@${o.handle}` : '', o.when || ''].filter(Boolean).join('  ·  '), ax + 120, ay + 86)

  // Words
  let y = cy + 260
  g.fillStyle = '#0c1445'
  g.font = `700 68px ${HEAD}`
  for (const l of headLines) {
    g.fillText(l, cx + 70, y)
    y += 84
  }
  if (headLines.length && bodyLines.length) y += 14
  g.fillStyle = '#323a66'
  g.font = `500 42px ${FONT}`
  for (const l of bodyLines) {
    g.fillText(l, cx + 70, y)
    y += 58
  }

  // Footer
  g.fillStyle = '#fff'
  g.font = `700 46px ${HEAD}`
  g.fillText('Send money. Spend anywhere.', 90, 1150)
  g.fillStyle = 'rgba(255,255,255,0.82)'
  g.font = `500 34px ${FONT}`
  g.fillText('getmondo.vercel.app', 90, 1210)

  return await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the picture'))), 'image/png'),
  )
}

/** Opens the phone's share sheet with the picture, or downloads it where that is not possible. */
export async function shareOrDownload(blob: Blob, text: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], 'mondo-post.png', { type: 'image/png' })
  const nav: any = navigator
  if (nav.canShare && nav.canShare({ files: [file] })) {
    try {
      await nav.share({ files: [file], text })
      return 'shared'
    } catch (err: any) {
      if (err?.name === 'AbortError') return 'shared'
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'mondo-post.png'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
  return 'downloaded'
}
