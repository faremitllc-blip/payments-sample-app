<template>
  <section class="mo-cw" aria-labelledby="mo-cw-title">
    <div v-if="mode !== '2d'" class="mo-cw-wrap">
      <div ref="stage" class="mo-cw-stage" role="img"
        aria-label="Glossy coins in many currencies, such as euro, pound, shilling, yuan, rupee and naira, tumble along a glowing path from a bank grid on the left, through a gate, to a blockchain lattice on the right, turning into USDC as they pass.">
        <canvas ref="cv" class="mo-cw-canvas" aria-hidden="true" />
        <div class="mo-cw-copy">
          <p class="mo-cw-kicker">The new era of money</p>
          <h2 id="mo-cw-title">Banks on one side. Blockchain on the other. <span>Mondo in the middle.</span></h2>
        </div>
        <span class="mo-cw-pill mo-cw-pill-off"><i class="mdi mdi-bank-outline" /> OFF-CHAIN <em>SEPA · Faster Payments · ACH</em></span>
        <span class="mo-cw-pill mo-cw-pill-on"><i class="mdi mdi-cube-outline" /> ON-CHAIN <em>USDC · minutes, not days</em></span>
      </div>
    </div>
    <CoinFlow v-if="mode === '2d'" />
  </section>
</template>

<script setup lang="ts">
// A real 3D scene (three.js, loaded only here and only when scrolled into view). Glossy coins
// tumble along a glowing path. A coin enters as euro or pound over a bank grid, changes into USDC
// in the middle gate while it is edge-on, and leaves as the other currency over a blockchain
// lattice. If WebGL is missing, or the visitor prefers reduced motion, the flat version is used.
const mode = ref<'loading' | '3d' | '2d'>('loading')
const stage = ref<HTMLElement | null>(null)
const cv = ref<HTMLCanvasElement | null>(null)

let stop: (() => void) | null = null

onMounted(async () => {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  let gl = false
  try {
    const t = document.createElement('canvas')
    gl = !!(t.getContext('webgl2') || t.getContext('webgl'))
  } catch {}
  if (reduce || !gl) { mode.value = '2d'; return }
  mode.value = '3d'
  await nextTick()
  const host = stage.value
  if (!host) return
  // Load the 3D library only when the section is about to be seen.
  // The address is built at run time so the bundler leaves the file alone.
  const url = ['/vendor', 'three.module.min.js'].join('/')
  const lib: Promise<any> = new Promise((resolve) => {
    const go = () => resolve(import(/* @vite-ignore */ url))
    // Fetch the library quietly once the page is idle, so it is ready before the section is seen.
    ;(window as any).requestIdleCallback ? (window as any).requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 1500)
  })
  const start = async () => {
    try {
      const THREE: any = await lib
      stop = run(THREE, host, cv.value as HTMLCanvasElement)
    } catch (e) {
      console.warn('3D scene unavailable', e)
      mode.value = '2d'
    }
  }
  if ('IntersectionObserver' in window) {
    const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); start() } }, { rootMargin: '300px' })
    o.observe(host)
    stop = () => o.disconnect()
  } else start()
})
onBeforeUnmount(() => stop?.())

type Cur = 'usdc' | 'eur' | 'gbp' | 'kes' | 'cny' | 'inr' | 'ngn' | 'aed' | 'zar'
const SYM: Record<Cur, string> = { usdc: '$', eur: '€', gbp: '£', kes: 'KSh', cny: '¥', inr: '₹', ngn: '₦', aed: 'Dh', zar: 'R' }
const PAL: Record<Cur, { a: string; b: string; rim: number }> = {
  usdc: { a: '#4fc3ff', b: '#1565d8', rim: 0x2f7bff },
  eur: { a: '#ffd966', b: '#d98d12', rim: 0xf0b429 },
  gbp: { a: '#ff8a6b', b: '#cf3322', rim: 0xff5a3c },
  kes: { a: '#9be86a', b: '#2f8f22', rim: 0x5bd13a },
  cny: { a: '#ff6f8e', b: '#b3123f', rim: 0xe0245e },
  inr: { a: '#c49bff', b: '#6a2fd0', rim: 0x8f5bff },
  ngn: { a: '#43e3c4', b: '#0a8f7a', rim: 0x19c9a8 },
  aed: { a: '#ff93d6', b: '#c0287f', rim: 0xff4fb0 },
  zar: { a: '#ffae5c', b: '#d9561a', rim: 0xff7a2a },
}
// Currencies a coin can arrive as or leave as (USDC is always the middle step).
const FIAT: Cur[] = ['eur', 'kes', 'gbp', 'cny', 'inr', 'ngn', 'aed', 'zar']
const KEYS: [number, number][] = [[0, -1.2], [0.4, -0.6], [0.5, 0], [0.6, 1], [0.9, 2], [1, 2.35]]
function halfTurns(p: number) {
  for (let i = 1; i < KEYS.length; i++) if (p <= KEYS[i][0]) {
    const [p0, u0] = KEYS[i - 1], [p1, u1] = KEYS[i]
    return u0 + ((p - p0) / (p1 - p0)) * (u1 - u0)
  }
  return KEYS[KEYS.length - 1][1]
}

function run(THREE: any, host: HTMLElement, canvas: HTMLCanvasElement): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  let dpr = Math.min(window.devicePixelRatio || 1, host.clientWidth < 640 ? 1.5 : 1.75)
  renderer.setPixelRatio(dpr)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  renderer.outputColorSpace = THREE.SRGBColorSpace
  // Light or dark page (the toggle sets data-mo-theme on <html>). Light mode gets a pale scene with darker lines.
  const isLight = () => document.documentElement.dataset.moTheme === 'light'
  let light = isLight()
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(light ? 0xf1f3fb : 0x0a1030, 0.012)
  const camera = new THREE.PerspectiveCamera(34, 2, 0.1, 120)

  // --- reflections: a tiny studio of light panels, baked into an environment map
  const envScene = new THREE.Scene()
  const panel = (w: number, h: number, c: number, k: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m)
  }
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(30, 16, 16), new THREE.MeshBasicMaterial({ color: 0x0b1235, side: THREE.BackSide })))
  panel(14, 3, 0xffffff, 6, 0, 14, 4); panel(4, 10, 0xffb36b, 5, -14, 2, 6); panel(4, 10, 0x6bb8ff, 5, 14, 2, 6)
  panel(16, 2, 0xffffff, 3, 0, -6, 12); panel(6, 6, 0xffffff, 4, 0, 4, 16)
  const pm = new THREE.PMREMGenerator(renderer)
  scene.environment = pm.fromScene(envScene, 0.03).texture

  scene.add(new THREE.HemisphereLight(0x9ec5ff, 0x1a1030, 0.5))
  const key = new THREE.DirectionalLight(0xfff1dd, 2.2); key.position.set(-4, 8, 8); scene.add(key)

  // --- the path
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-9, -0.7, 0.6), new THREE.Vector3(-5.5, 0.35, -0.3), new THREE.Vector3(-2.6, -0.25, 0.5),
    new THREE.Vector3(0, 0.45, 0), new THREE.Vector3(2.6, -0.15, -0.5), new THREE.Vector3(5.5, 0.5, 0.3), new THREE.Vector3(9, -0.45, 0),
  ], false, 'catmullrom', 0.5)
  const N = 420
  const samples = curve.getSpacedPoints(N)
  const colorAt = (t: number, out: any) => {
    const orange = new THREE.Color(light ? 0xf0612a : 0xff7a45), white = new THREE.Color(light ? 0x3b4fb0 : 0xffffff), blue = new THREE.Color(light ? 0x1f7fe0 : 0x35b4ff)
    if (t < 0.5) out.copy(orange).lerp(white, Math.pow(t / 0.5, 3)); else out.copy(white).lerp(blue, 1 - Math.pow(1 - (t - 0.5) / 0.5, 3))
    return out
  }
  const LUT = new Float32Array(257 * 3); { const tc = new THREE.Color(); for (let i = 0; i <= 256; i++) { colorAt(i / 256, tc); LUT[i * 3] = tc.r; LUT[i * 3 + 1] = tc.g; LUT[i * 3 + 2] = tc.b } }
  const tubeGeos: any[] = []
  const tube = (r: number, op: number, add: boolean) => {
    const g = new THREE.TubeGeometry(curve, 300, r, 8, false); tubeGeos.push(g)
    const cols: number[] = []; const c = new THREE.Color(); const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) { const t = (pos.getX(i) + 9) / 18; colorAt(Math.min(1, Math.max(0, t)), c); cols.push(c.r, c.g, c.b) }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, fog: false }))
    scene.add(m)
  }
  tube(0.035, 1, false); tube(0.16, 0.18, true); tube(0.4, 0.07, true)

  // --- ground grid that turns from bank orange to chain blue
  const gp: number[] = [], gc: number[] = []; const c0 = new THREE.Color()
  for (let z = -14; z <= 8; z += 1.1) { gp.push(-90, -1.7, z, 90, -1.7, z) }
  for (let x = -90; x <= 90; x += 1.1) { gp.push(x, -1.7, -14, x, -1.7, 8) }
  for (let i = 0; i < gp.length; i += 3) { colorAt(Math.min(1, Math.max(0, (gp[i] + 12) / 24)), c0); gc.push(c0.r, c0.g, c0.b) }
  const grid = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32 }))
  grid.geometry.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); grid.geometry.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3))
  scene.add(grid)

  // --- chain lattice (right): glowing cubes linked by a line
  const cubes: any[] = []
  const lat = new THREE.Group(); scene.add(lat)
  const linkPts: any[] = []
  for (let i = 0; i < 6; i++) {
    const s = 0.55 - i * 0.03
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s, s, s)), new THREE.LineBasicMaterial({ color: 0x4cc2ff, transparent: true, opacity: 0.85 }))
    e.position.set(3.2 + i * 1.15, 2.1 + Math.sin(i * 1.3) * 0.45, -1.2 - (i % 2) * 0.6)
    const f = new THREE.Mesh(new THREE.BoxGeometry(s * 0.96, s * 0.96, s * 0.96), new THREE.MeshBasicMaterial({ color: 0x2f7bff, transparent: true, opacity: 0.12 }))
    e.add(f); lat.add(e); cubes.push(e); linkPts.push(e.position.clone())
  }
  const link = new THREE.Line(new THREE.BufferGeometry().setFromPoints(linkPts), new THREE.LineBasicMaterial({ color: 0x4cc2ff, transparent: true, opacity: 0.5 }))
  lat.add(link)
  // --- bank columns (left): thin orange pillars of a ledger
  const pillars: any[] = []
  for (let i = 0; i < 7; i++) {
    const h = 0.9 + ((i * 37) % 10) / 10 * 1.4
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.16), new THREE.MeshBasicMaterial({ color: 0xff8a55, transparent: true, opacity: 0.35 }))
    m.position.set(-3.6 - i * 1.0, -1.7 + h / 2, -1.5 - (i % 3) * 0.5); scene.add(m); pillars.push(m)
  }

  // --- soft glow sprite texture
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })()

  // --- particles streaming along the path
  const PN = host.clientWidth < 600 ? 260 : 520
  const pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3)
  const pT = new Float32Array(PN), pSp = new Float32Array(PN), pOff = new Float32Array(PN * 2)
  for (let i = 0; i < PN; i++) { pT[i] = Math.random(); pSp[i] = 0.02 + Math.random() * 0.05; pOff[i * 2] = (Math.random() - 0.5) * 0.9; pOff[i * 2 + 1] = (Math.random() - 0.5) * 0.9 }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pCol, 3))
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.16, map: glowTex, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }))
  scene.add(pts)

  // --- the gate
  const gate = new THREE.Group(); gate.position.set(0, 0.45, 0); scene.add(gate)
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.06, 16, 140), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, fog: false }))
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.04, 16, 140), new THREE.MeshBasicMaterial({ color: 0xffa24a, fog: false }))
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x7fb8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }))
  halo.scale.set(6.6, 6.6, 1)
  gate.add(ringA, ringB, halo)
  gate.rotation.y = Math.PI / 2.3 // ring seen at an angle, coins pass through its opening

  const SN = 90
  const sPos = new Float32Array(SN * 3), sVel = new Float32Array(SN * 3), sLife = new Float32Array(SN).fill(0)
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sPos, 3))
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.2, map: glowTex, color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }))
  sparks.frustumCulled = false; scene.add(sparks)
  let sCursor = 0
  const burst = (x: number, y: number, z: number) => {
    for (let k = 0; k < 24; k++) {
      const i = sCursor++ % SN; const a = Math.random() * Math.PI * 2, v = 1.2 + Math.random() * 2.6
      sPos[i * 3] = x; sPos[i * 3 + 1] = y; sPos[i * 3 + 2] = z
      sVel[i * 3] = Math.cos(a) * v; sVel[i * 3 + 1] = Math.sin(a) * v + 0.8; sVel[i * 3 + 2] = (Math.random() - 0.5) * 1.5; sLife[i] = 1
    }
  }
  const waves: any[] = []
  for (let i = 0; i < 3; i++) {
    const w = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
    w.rotation.y = gate.rotation.y; w.position.copy(gate.position); w.userData.t = 1; scene.add(w); waves.push(w)
  }

  // --- coin faces
  const faceTex: Record<Cur, any> = {} as any
  ;(Object.keys(PAL) as Cur[]).forEach((k) => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d')!; x.scale(2, 2)
    const g = x.createRadialGradient(200, 170, 20, 256, 256, 290); g.addColorStop(0, PAL[k].a); g.addColorStop(1, PAL[k].b)
    x.fillStyle = g; x.fillRect(0, 0, 512, 512)
    x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 22; x.beginPath(); x.arc(256, 256, 190, 0, Math.PI * 2); x.stroke()
    x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 6; x.beginPath(); x.arc(256, 256, 214, 0, Math.PI * 2); x.stroke()
    x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 14; x.shadowOffsetY = 6
    const L = SYM[k].length; x.font = `700 ${L >= 3 ? 124 : L === 2 ? 176 : 280}px system-ui, "Helvetica Neue", Arial, sans-serif`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'
    { const m = x.measureText(SYM[k]); x.fillText(SYM[k], 256 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, 256 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) }
    const sh = x.createLinearGradient(0, 0, 512, 512); sh.addColorStop(0.15, 'rgba(255,255,255,0)'); sh.addColorStop(0.35, 'rgba(255,255,255,0.28)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)')
    x.shadowColor = 'transparent'; x.fillStyle = sh; x.fillRect(0, 0, 512, 512)
    const t = new THREE.CanvasTexture(c); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.colorSpace = THREE.SRGBColorSpace; faceTex[k] = t
  })

  const portrait = host.clientWidth < 640
  const R = portrait ? 0.9 : 0.72
  interface CoinObj { outer: any; mid: any; inner: any; sideM: any; capM: any[]; rim: any; fiat: Cur; other: Cur; offset: number; face: Cur | null }
  const coins: CoinObj[] = []
  const cn = portrait ? 5 : 6
  for (let i = 0; i < cn; i++) {
    const fiat: Cur = FIAT[i % FIAT.length]
    const sideM = new THREE.MeshStandardMaterial({ color: PAL[fiat].rim, metalness: 1, roughness: 0.22 })
    const capM = [0, 1].map(() => new THREE.MeshStandardMaterial({ map: faceTex[fiat], metalness: 0.2, roughness: 0.3, envMapIntensity: 0.9 }))
    const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.16, 72, 1, true), sideM)
    // Faces are separate discs so each glyph stands upright when its face looks at the camera.
    const topFace = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 72), capM[0])
    topFace.rotation.x = -Math.PI / 2; topFace.position.y = 0.081
    const botFace = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 72), capM[1])
    botFace.rotation.x = Math.PI / 2; botFace.position.y = -0.081
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.985, 0.055, 16, 72), new THREE.MeshStandardMaterial({ color: PAL[fiat].rim, metalness: 1, roughness: 0.18 }))
    rim.rotation.x = Math.PI / 2
    const rim2 = rim.clone(); rim.position.y = 0.08; rim2.position.y = -0.08
    const inner = new THREE.Group(); inner.add(body, topFace, botFace, rim, rim2)
    const mid = new THREE.Group(); mid.add(inner)
    const outer = new THREE.Group(); outer.add(mid)
    scene.add(outer)
    const trail = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: PAL[fiat].rim, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }))
    trail.scale.set(3.2, 0.5, 1); scene.add(trail)
    coins.push({ trail, outer, mid, inner, sideM, capM, rim: [rim, rim2], fiat, other: FIAT[(i + 3) % FIAT.length], cycle: 0, offset: i / cn, idx: i, face: null } as any)
  }
  const setFace = (c: any, f: Cur) => {
    c.face = f; c.sideM.color.setHex(PAL[f].rim); c.capM.forEach((m: any) => { m.map = faceTex[f]; m.needsUpdate = true })
    c.rim.forEach((r: any) => r.material.color.setHex(PAL[f].rim))
  }

  // --- DOM chips on every exchange
  const chip = (v: any, from: Cur, to: Cur) => {
    return // exchange labels removed on request
    const p = v.clone().project(camera)
    const d = document.createElement('span'); d.className = 'mo-cw-chip'
    d.textContent = `${SYM[from]} ${NAME[from]} → ${SYM[to]} ${NAME[to]}`
    d.style.left = `${((p.x + 1) / 2) * host.clientWidth}px`; d.style.top = `${((1 - p.y) / 2) * host.clientHeight - 50}px`
    host.appendChild(d); setTimeout(() => d.remove(), 1800)
  }

  const size = () => {
    const w = host.clientWidth, h = host.clientHeight
    // The picture spans the whole page width. The coins keep their size, set by the stage's own width.
    const W = Math.max(w, canvas.clientWidth || w)
    renderer.setSize(W, h, false); camera.aspect = W / h
    const span = w < 640 ? 5.6 : 8.4
    const z = Math.max(11, span / (Math.tan((camera.fov * Math.PI) / 360) * (w / h)))
    camera.position.set(0, 1.9, z); camera.lookAt(0, 1.25, 0); camera.updateProjectionMatrix()
  }
  // --- switch the whole scene between dark and light
  const lights: Array<[any, number, number]> = [] // [material, dark colour, light colour]
  const applyTheme = () => {
    light = isLight()
    scene.fog.color.setHex(light ? 0xf1f3fb : 0x0a1030)
    const tc = new THREE.Color()
    for (let i = 0; i <= 256; i++) { colorAt(i / 256, tc); LUT[i * 3] = tc.r; LUT[i * 3 + 1] = tc.g; LUT[i * 3 + 2] = tc.b }
    tubeGeos.forEach((g: any) => {
      const pos = g.attributes.position, col = g.attributes.color
      for (let i = 0; i < pos.count; i++) { colorAt(Math.min(1, Math.max(0, (pos.getX(i) + 9) / 18)), tc); col.setXYZ(i, tc.r, tc.g, tc.b) }
      col.needsUpdate = true
    })
    { const col = grid.geometry.attributes.color, pos = grid.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) { colorAt(Math.min(1, Math.max(0, (pos.getX(i) + 12) / 24)), tc); col.setXYZ(i, tc.r, tc.g, tc.b) }
      col.needsUpdate = true; grid.material.opacity = light ? 0.5 : 0.32 }
    lights.forEach(([m, d, l]) => m.color.setHex(light ? l : d))
    // Glows add light, which vanishes on a pale page, so in light mode they are painted normally.
    scene.traverse((o: any) => {
      const m = o.material; if (!m) return
      ;(Array.isArray(m) ? m : [m]).forEach((x: any) => {
        if (x.userData.wasAdd === undefined) x.userData.wasAdd = x.blending === THREE.AdditiveBlending
        if (x.userData.wasAdd) { x.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending; x.needsUpdate = true }
      })
    })
  }
  lights.push([ringA.material, 0xbfe6ff, 0x2b3f9e], [halo.material, 0x7fb8ff, 0x5a8cff], [sparks.material, 0xffffff, 0xf0612a])
  cubes.forEach((e: any) => lights.push([e.material, 0x4cc2ff, 0x2f6bd8]))
  lights.push([link.material, 0x4cc2ff, 0x2f6bd8])
  applyTheme()
  const mo = new MutationObserver(applyTheme); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mo-theme'] })

  size()
  const ro = new ResizeObserver(size); ro.observe(host); ro.observe(canvas)

  let mx = 0, my = 0, tx = 0, ty = 0
  const onMove = (e: PointerEvent) => { const r = host.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2 }
  host.addEventListener('pointermove', onMove)

  let raf = 0, visible = true, t0 = 0
  const io = new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting) }); io.observe(host)
  const tmp = new THREE.Vector3(), tan = new THREE.Vector3(), cc = new THREE.Color()
  const at = (t: number, out: any) => {
    const f = Math.min(N - 1e-6, Math.max(0, t * N)); const i = Math.floor(f), k = f - i
    return out.copy(samples[i]).lerp(samples[Math.min(N, i + 1)], k)
  }
  const PERIOD = 7800
  let slowFrames = 0, lastNow = 0
  const tabHidden = () => document.visibilityState === 'hidden'
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!visible || tabHidden()) { lastNow = 0; return }
    // Drop the resolution if the device cannot keep up.
    if (lastNow) {
      if (now - lastNow > 34) slowFrames++; else slowFrames = Math.max(0, slowFrames - 1)
      if (slowFrames > 45 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); renderer.setSize(host.clientWidth, host.clientHeight, false); slowFrames = 0 }
    }
    lastNow = now
    if (!t0) t0 = now
    const time = (now - t0) / 1000
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04
    camera.position.x = mx * 0.9; camera.position.y = 1.9 - my * 0.35; camera.lookAt(0, 1.25, 0)

    coins.forEach((c: any) => {
      const ph = (now - t0) / PERIOD + c.offset
      const cyc = Math.floor(ph)
      if (cyc !== c.cycle) { c.cycle = cyc; const n = FIAT.length; c.fiat = FIAT[(((cyc * 2 + c.idx) % n) + n) % n]; c.other = FIAT[(FIAT.indexOf(c.fiat) + 3 + (cyc % 3)) % n] }
      const p = (((now - t0) / PERIOD + c.offset) % 1 + 1) % 1
      const pp = 0.035 + p * 0.93
      at(pp, tmp); at(Math.min(0.999, pp + 0.004), tan); tan.sub(tmp)
      const u = halfTurns(p)
      const face: Cur = u < 0 ? c.fiat : u < 2 ? 'usdc' : c.other
      if (face !== c.face) {
        const prev = c.face; setFace(c, face)
        if (prev) { chip(tmp, prev, face); burst(tmp.x, tmp.y + R * 0.9, tmp.z); const w = waves.find((x: any) => x.userData.t >= 1); if (w) { w.userData.t = 0; w.userData.tint = PAL[face].rim } }
      }
      const hop = Math.abs(Math.sin(p * Math.PI * 7)) * 0.32
      // Approaching the gate (near = 0..1): the coin settles onto the gate's centre line, stops hopping, shrinks a little and
      // turns to face along its travel, so it slides through the opening instead of brushing the rings.
      const near = 1 - Math.min(1, Math.abs(p - 0.5) / 0.2)
      const ease = near * near * (3 - 2 * near)
      const baseY = tmp.y + R * 0.9 + hop * (1 - ease)
      c.outer.position.set(tmp.x, baseY + (gate.position.y - baseY) * ease * 0.9, tmp.z)
      c.outer.rotation.z = Math.atan2(tan.y, tan.x) * (1 - ease * 0.8)
      c.mid.rotation.y = Math.sin(p * 9) * 0.25 * (1 - ease) + ease * 0.95
      c.inner.rotation.x = Math.PI * u
      c.outer.scale.setScalar(1 - ease * 0.16)
      // motion streak behind the coin
      c.trail.position.set(tmp.x - tan.x * 18, tmp.y + R * 0.9 + hop - tan.y * 18, tmp.z - 0.05)
      c.trail.material.color.setHex(PAL[face].rim); c.trail.material.opacity = 0.5 + ease * 0.35
    })

    for (let i = 0; i < SN; i++) if (sLife[i] > 0) {
      sLife[i] -= 0.022; sVel[i * 3 + 1] -= 0.05
      sPos[i * 3] += sVel[i * 3] * 0.016; sPos[i * 3 + 1] += sVel[i * 3 + 1] * 0.016; sPos[i * 3 + 2] += sVel[i * 3 + 2] * 0.016
      if (sLife[i] <= 0) sPos[i * 3 + 1] = -50
    }
    sg.attributes.position.needsUpdate = true
    waves.forEach((w: any) => {
      if (w.userData.t < 1) {
        w.userData.t = Math.min(1, w.userData.t + 0.03)
        const t = w.userData.t; const s = 1.0 + t * 3.6
        w.scale.setScalar(s); w.material.opacity = (1 - t) * 0.7; w.material.color.setHex(w.userData.tint || 0xffffff)
      } else w.material.opacity = 0
    })
    ringA.rotation.z = time * 0.6; ringB.rotation.z = -time * 0.9
    halo.material.opacity = 0.45 + Math.sin(time * 2.2) * 0.12
    lat.children.forEach((e: any, i: number) => { if (e !== link) { e.rotation.x = time * 0.3 + i; e.rotation.y = time * 0.4 + i * 0.5; e.position.y += Math.sin(time * 1.2 + i) * 0.0015 } })
    pillars.forEach((m: any, i: number) => { m.material.opacity = 0.22 + 0.18 * (0.5 + 0.5 * Math.sin(time * 1.5 + i)) })

    for (let i = 0; i < PN; i++) {
      pT[i] = (pT[i] + pSp[i] * 0.016) % 1
      at(pT[i], tmp)
      pPos[i * 3] = tmp.x; pPos[i * 3 + 1] = tmp.y + 0.45 + pOff[i * 2] * (0.3 + 0.7 * Math.abs(pT[i] - 0.5) * 2) * 0.8; pPos[i * 3 + 2] = tmp.z + pOff[i * 2 + 1] * 0.7
      const li = ((pT[i] * 256) | 0) * 3; pCol[i * 3] = LUT[li]; pCol[i * 3 + 1] = LUT[li + 1]; pCol[i * 3 + 2] = LUT[li + 2]
    }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true
    renderer.render(scene, camera)
  }
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf); mo.disconnect(); ro.disconnect(); io.disconnect(); host.removeEventListener('pointermove', onMove)
    scene.traverse((o: any) => { o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x: any) => x.dispose?.()) })
    renderer.dispose()
  }
}
</script>

<style scoped>
.mo-cw { margin: 28px 0 8px; }
.mo-cw-stage {
  --f: 135px; /* how long the soft edge is at the sides */
  position: relative; height: clamp(420px, 52vw, 600px); isolation: isolate; background: transparent;
}
/* The dark backdrop is its own layer that reaches past the stage and fades to nothing at every edge,
   so the scene melts into the page: no box, no corner, no shadow. Text and pills sit above it, unfaded. */
.mo-cw-stage::before {
  content: ''; position: absolute; inset: -70px auto -50px 50%; width: 100vw; transform: translateX(-50%); z-index: -1; pointer-events: none;
  background:
    radial-gradient(700px 360px at 18% 100%, rgba(255, 122, 69, 0.28), transparent 70%),
    radial-gradient(760px 380px at 86% 100%, rgba(53, 180, 255, 0.35), transparent 70%),
    linear-gradient(180deg, #070b22 0%, #0d1546 100%);
  --mx: linear-gradient(90deg, transparent 0, rgba(0,0,0,.04) calc(var(--f) * .2), rgba(0,0,0,.2) calc(var(--f) * .45), rgba(0,0,0,.58) calc(var(--f) * .75), #000 var(--f), #000 calc(100% - var(--f)), rgba(0,0,0,.58) calc(100% - var(--f) * .75), rgba(0,0,0,.2) calc(100% - var(--f) * .45), rgba(0,0,0,.04) calc(100% - var(--f) * .2), transparent 100%);
  --my: linear-gradient(180deg, transparent 0, rgba(0,0,0,.04) 30px, rgba(0,0,0,.2) 62px, rgba(0,0,0,.58) 105px, #000 150px, #000 calc(100% - 130px), rgba(0,0,0,.5) calc(100% - 92px), rgba(0,0,0,.16) calc(100% - 48px), transparent 100%);
  -webkit-mask-image: var(--my); mask-image: var(--my);
}
.mo-cw-canvas {
  position: absolute; top: 0; left: 50%; width: 100vw; height: 100%; transform: translateX(-50%); display: block; z-index: 0;
  -webkit-mask-image: linear-gradient(180deg, transparent 0, #000 40px, #000 calc(100% - 60px), transparent 100%);
  mask-image: linear-gradient(180deg, transparent 0, #000 40px, #000 calc(100% - 60px), transparent 100%);
}
.mo-cw-copy { position: absolute; z-index: 2; left: clamp(18px, 4vw, 44px); top: clamp(52px, 7vw, 74px); max-width: min(560px, 78%); pointer-events: none; color: #fff; }
.mo-cw-kicker { margin: 0 0 8px; font-size: 0.76rem; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #ffb27a; }
.mo-cw-copy h2 { margin: 0; font-size: clamp(1.5rem, 3.6vw, 2.7rem); line-height: 1.1; letter-spacing: -0.01em; text-shadow: 0 2px 24px rgba(0, 0, 0, 0.5); }
.mo-cw-copy h2 span { background: linear-gradient(90deg, #ff9a62, #ffffff 45%, #5cc4ff); -webkit-background-clip: text; background-clip: text; color: transparent; }
.mo-cw-pill { position: absolute; top: 16px; z-index: 2; display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.1em; color: #fff; backdrop-filter: blur(6px); pointer-events: none; }
.mo-cw-pill em { font-style: normal; font-weight: 500; letter-spacing: 0.02em; opacity: 0.8; }
.mo-cw-pill-off { left: 16px; background: rgba(255, 122, 69, 0.22); border: 1px solid rgba(255, 150, 100, 0.6); }
.mo-cw-pill-on { right: 16px; background: rgba(53, 180, 255, 0.2); border: 1px solid rgba(110, 200, 255, 0.6); }
:deep(.mo-cw-chip) {
  position: absolute; z-index: 3; transform: translate(-50%, 0); padding: 5px 12px; border-radius: 999px; white-space: nowrap;
  font-size: 0.78rem; font-weight: 800; color: #0a1030; background: linear-gradient(90deg, #ffd9b8, #fff, #bfe6ff);
  box-shadow: 0 8px 26px rgba(0, 0, 0, 0.4), 0 0 24px rgba(160, 210, 255, 0.6); pointer-events: none; animation: mo-cw-chip 1.8s ease-out forwards;
}
@keyframes mo-cw-chip { 0% { opacity: 0; margin-top: 10px; scale: 0.8; } 15% { opacity: 1; scale: 1; } 100% { opacity: 0; margin-top: -40px; } }
@media (max-width: 640px) {
  .mo-cw-stage { --f: 70px; height: 480px; }
  .mo-cw-stage::before { inset: -50px auto -40px 50%; }
  .mo-cw-pill em { display: none; }
  .mo-cw-copy { top: 58px; max-width: 92%; }
}
/* Light mode: a pale scene with dark text, so the section melts into the pale page. */
html[data-mo-theme='light'] .mo-cw-stage::before {
  background:
    radial-gradient(700px 360px at 18% 100%, rgba(255, 140, 90, 0.2), transparent 70%),
    radial-gradient(760px 380px at 86% 100%, rgba(80, 160, 255, 0.22), transparent 70%),
    linear-gradient(115deg, #dde8ff 0%, #e6e2ff 50%, #f5e3f4 100%);
}
html[data-mo-theme='light'] .mo-cw-copy { color: #0c1445; }
html[data-mo-theme='light'] .mo-cw-kicker { color: #c75a1c; }
html[data-mo-theme='light'] .mo-cw-copy h2 { text-shadow: none; }
html[data-mo-theme='light'] .mo-cw-copy h2 span { background-image: linear-gradient(90deg, #e0662b, #2a3a8c 50%, #1c7fe0); }
html[data-mo-theme='light'] .mo-cw-pill { color: #0c1445; }
html[data-mo-theme='light'] .mo-cw-pill-off { background: rgba(255, 122, 69, 0.16); border-color: rgba(214, 100, 50, 0.6); }
html[data-mo-theme='light'] .mo-cw-pill-on { background: rgba(53, 140, 255, 0.14); border-color: rgba(40, 110, 220, 0.55); }
</style>
