<template>
  <div ref="root" class="hs" :class="{ ready, paused, failed }">
    <!-- Shown at once (fast first paint), then handed over to the live scene. -->
    <img class="hs-still" :class="{ gone: ready }" src="/gbp-coin.png" width="256" height="256" alt="" fetchpriority="high" decoding="async" />
    <canvas ref="cv" class="hs-canvas" aria-hidden="true" />
    <GlassCards :on="cards" />
    <span v-if="chip" :key="chip.key" class="hs-chip" aria-hidden="true" :style="{ left: chip.x + '%' }">{{ chip.text }}</span>

    <!-- WCAG 2.2.2: moving content that starts by itself and lasts over 5 seconds needs a pause control. -->
    <button
      type="button"
      class="hs-pause"
      :aria-pressed="paused"
      :aria-label="paused ? 'Play hero animation' : 'Pause hero animation'"
      :title="paused ? 'Play animation' : 'Pause animation'"
      @click="toggle"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path v-if="paused" d="M8 5v14l11-7z" /><path v-else d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
    </button>
  </div>
</template>

<script setup lang="ts">
// One live 3D scene on ONE clock. A coin arrives as pounds, flips to euros, flips to USDC, and USDC coins pour out;
// then glass cards take the stage. Every moment is computed from a single time value, so the coins, the cards and
// the "exchange" labels can never drift apart, and pausing freezes all of them together.
const emit = defineEmits<{ (e: 'paused', v: boolean): void }>()

const root = ref<HTMLElement | null>(null)
const cv = ref<HTMLCanvasElement | null>(null)
const ready = ref(false)
const failed = ref(false)
const paused = ref(false)
const cards = ref(false)
const chip = ref<{ text: string; x: number; key: number } | null>(null)

const PAUSE_KEY = 'mondo-hero-paused'
let api: { setPaused: (v: boolean) => void; stop: () => void } | null = null

let boot: ((startPaused: boolean) => Promise<void>) | null = null
function toggle() {
  paused.value = !paused.value
  if (api) api.setPaused(paused.value)
  else if (!paused.value && boot) boot(false)   // the scene never started: try again when asked to play
  emit('paused', paused.value)
  try { localStorage.setItem(PAUSE_KEY, paused.value ? '1' : '0') } catch { /* private window */ }
}

type Cur = 'eur' | 'usdc' | 'gbp'
const SYM: Record<Cur, string> = { eur: '€', usdc: '$', gbp: '£' }
const NAME: Record<Cur, string> = { eur: 'EUR', usdc: 'USDC', gbp: 'GBP' }
const PAL: Record<Cur, { a: string; b: string; rim: number }> = {
  eur: { a: '#ffd966', b: '#d98d12', rim: 0xf0b429 },
  usdc: { a: '#4fc3ff', b: '#1565d8', rim: 0x2f7bff },
  gbp: { a: '#ff8a6b', b: '#cf3322', rim: 0xff5a3c },
}

// ---- the timeline (seconds) --------------------------------------------------------------------------
const LOOP = 14
const INTRO = 1.1            // the coin arrives
const FLIP = 0.9             // a currency flip
const F1 = 3.6               // pounds -> euros
const F2 = 7.2               // euros -> USDC
const BURST_FROM = 8.2       // coins start pouring out
const BURST_TO = 9.9
const EXIT_FROM = 10.4       // the big coin leaves, the cards take over
const EXIT_TO = 11.1
const CARDS_FROM = 10.9
const CARDS_TO = 13.7
const REST = 9.4             // the still frame for reduced motion and pause-on-load

const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3)
const easeIn = (x: number) => Math.pow(Math.min(1, Math.max(0, x)), 3)
const easeInOut = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2 }
const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }

onMounted(async () => {
  const el = root.value
  const canvas = cv.value
  if (!el || !canvas) return
  let gl = false
  try { const t = document.createElement('canvas'); gl = !!(t.getContext('webgl2') || t.getContext('webgl')) } catch { /* no WebGL */ }
  if (!gl) return // the still coin stays

  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const saveData = (navigator as any).connection?.saveData === true
  let stored: string | null = null
  try { stored = localStorage.getItem(PAUSE_KEY) } catch { /* ignore */ }
  const startPaused = stored !== null ? stored === '1' : !!(reduce || saveData)
  paused.value = startPaused
  emit('paused', startPaused)

  // The 3D library is loaded once the page is idle; its address is built at run time so the bundler leaves it alone.
  const url = ['/vendor', 'three.module.min.js'].join('/')
  const lib: Promise<any> = new Promise((resolve, reject) => {
    const go = () => import(/* @vite-ignore */ url).then(resolve, reject)
    ;(window as any).requestIdleCallback ? (window as any).requestIdleCallback(go, { timeout: 1200 }) : setTimeout(go, 400)
  })
  let THREE: any = null
  boot = async (sp: boolean) => {
    try {
      THREE = THREE || (await lib)
      api?.stop(); api = null
      api = run(THREE, el, canvas, sp)
      failed.value = false
    } catch (e) {
      failed.value = true
      console.error('Mondo hero scene failed to start:', e)
    }
  }
  await boot(startPaused)
})
onBeforeUnmount(() => api?.stop())

function run(THREE: any, host: HTMLElement, canvas: HTMLCanvasElement, startPaused: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  const small = host.clientWidth < 640
  let dpr = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2)
  renderer.setPixelRatio(dpr)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setClearColor(0x000000, 0)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1.4, 0.1, 80)

  // Reflections: a small studio of light panels baked into an environment map.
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
  scene.add(new THREE.HemisphereLight(0x9ec5ff, 0x1a1030, 0.55))
  const key = new THREE.DirectionalLight(0xfff1dd, 2.3); key.position.set(-4, 6, 9); scene.add(key)

  // Soft glow picture, used for sparkles.
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c)
  })()

  // Coin faces are drawn at 1024 px, so they stay sharp on high-resolution screens.
  const faceTex: Record<Cur, any> = {} as any
  ;(['eur', 'usdc', 'gbp'] as Cur[]).forEach((k) => {
    const S = 1024, h = S / 2
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!
    const g = x.createRadialGradient(S * 0.39, S * 0.33, 40, h, h, S * 0.57); g.addColorStop(0, PAL[k].a); g.addColorStop(1, PAL[k].b)
    x.fillStyle = g; x.fillRect(0, 0, S, S)
    x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 44; x.beginPath(); x.arc(h, h, 380, 0, Math.PI * 2); x.stroke()
    x.strokeStyle = 'rgba(0,0,0,0.13)'; x.lineWidth = 12; x.beginPath(); x.arc(h, h, 428, 0, Math.PI * 2); x.stroke()
    x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 6; x.beginPath(); x.arc(h, h, 330, 0, Math.PI * 2); x.stroke()
    x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 28; x.shadowOffsetY = 12
    x.font = '700 560px system-ui, "Helvetica Neue", Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'
    { const m = x.measureText(SYM[k]); x.fillText(SYM[k], h - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, h + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) }
    const sh = x.createLinearGradient(0, 0, S, S); sh.addColorStop(0.15, 'rgba(255,255,255,0)'); sh.addColorStop(0.35, 'rgba(255,255,255,0.3)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)')
    x.shadowColor = 'transparent'; x.fillStyle = sh; x.fillRect(0, 0, S, S)
    const t = new THREE.CanvasTexture(c); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.colorSpace = THREE.SRGBColorSpace; faceTex[k] = t
  })

  // ---- the big coin: two face discs and a metal rim, built facing the camera -----------------------
  const R = 1.18
  const thick = 0.27
  const bigSide = new THREE.MeshStandardMaterial({ color: PAL.gbp.rim, metalness: 1, roughness: 0.2 })
  const bigCap = [0, 1].map(() => new THREE.MeshStandardMaterial({ map: faceTex.gbp, metalness: 0.2, roughness: 0.28, envMapIntensity: 0.95 }))
  const bigRimMat = new THREE.MeshStandardMaterial({ color: PAL.gbp.rim, metalness: 1, roughness: 0.16 })
  const bigBody = new THREE.Mesh(new THREE.CylinderGeometry(R, R, thick, 96, 1, true), bigSide)
  const topFace = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 96), bigCap[0]); topFace.rotation.x = -Math.PI / 2; topFace.position.y = thick / 2 + 0.002
  const botFace = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 96), bigCap[1]); botFace.rotation.x = Math.PI / 2; botFace.position.y = -thick / 2 - 0.002
  const rimA = new THREE.Mesh(new THREE.TorusGeometry(R * 0.985, 0.085, 20, 96), bigRimMat); rimA.rotation.x = Math.PI / 2; rimA.position.y = thick / 2
  const rimB = rimA.clone(); rimB.position.y = -thick / 2
  const coinInner = new THREE.Group(); coinInner.add(bigBody, topFace, botFace, rimA, rimB); coinInner.rotation.x = Math.PI / 2
  const coinFlip = new THREE.Group(); coinFlip.add(coinInner)   // flips around the vertical axis
  const coinTilt = new THREE.Group(); coinTilt.add(coinFlip)    // sway and pointer tilt
  const coinRoot = new THREE.Group(); coinRoot.add(coinTilt); scene.add(coinRoot)
  let shownFace: Cur = 'gbp'
  const setBigFace = (f: Cur) => {
    if (f === shownFace) return
    shownFace = f
    bigCap.forEach((m) => { m.map = faceTex[f]; m.needsUpdate = true })
    bigSide.color.setHex(PAL[f].rim); bigRimMat.color.setHex(PAL[f].rim)
  }
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 96), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }))
  coinRoot.add(wave)

  // ---- sparkles at each flip (positions are worked out from the flip's age, so there is no stored state) ------
  const SPN = 56
  const spPos = new Float32Array(SPN * 3), spDir: number[] = []
  for (let i = 0; i < SPN; i++) { const a = (i / SPN) * Math.PI * 2 + (i % 3) * 0.4, v = 1.3 + ((i * 53) % 10) / 10 * 2.4; spDir.push(Math.cos(a) * v, Math.sin(a) * v + 0.7, ((i * 29) % 10 - 5) / 10 * 1.4) }
  const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3))
  const sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ size: 0.22, map: glowTex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))
  sparks.frustumCulled = false; coinRoot.add(sparks)

  // ---- the pour: small coins, one instanced mesh per currency, every position worked out from its own age -------
  const NB = small ? 14 : 26
  const order: Cur[] = ['usdc', 'eur', 'usdc', 'gbp', 'usdc']
  const groups: Record<Cur, { mesh: any; items: number[] }> = { usdc: null, eur: null, gbp: null } as any
  const bodies: { cur: Cur; idx: number; spawn: number; life: number; vx: number; vy: number; vz: number; ax: number; ay: number; az: number; w: number; s: number }[] = []
  let sd = 11
  const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647)
  const between = (a: number, b: number) => a + rnd() * (b - a)
  const counts: Record<Cur, number> = { usdc: 0, eur: 0, gbp: 0 }
  for (let i = 0; i < NB; i++) {
    const cur = order[i % order.length]
    const left = rnd() < 0.2
    const ax = between(-1, 1), ay = between(-1, 1), az = between(-1, 1), al = Math.hypot(ax, ay, az) || 1
    bodies.push({
      cur, idx: counts[cur]++, spawn: BURST_FROM + (i / (NB - 1)) * (BURST_TO - BURST_FROM) + between(-0.08, 0.08), life: between(1.5, 1.9),
      vx: left ? between(-2.4, -0.8) : between(0.6, 2.4), vy: between(3.4, 6.2), vz: between(-0.8, 2.2),
      ax: ax / al, ay: ay / al, az: az / al, w: between(4, 9) * (rnd() < 0.5 ? -1 : 1), s: between(0.9, 1.4),
    })
  }
  ;(['usdc', 'eur', 'gbp'] as Cur[]).forEach((cur) => {
    const geo = new THREE.CylinderGeometry(0.36, 0.36, 0.08, 48, 1)
    const side = new THREE.MeshStandardMaterial({ color: PAL[cur].rim, metalness: 1, roughness: 0.22 })
    // A cylinder maps each flat end sideways (and the underside the other way round), so each end gets its own turned copy of the
    // picture. That makes the symbol upright and un-mirrored on both faces.
    const turned = (r: number) => { const t = faceTex[cur].clone(); t.center.set(0.5, 0.5); t.rotation = r; t.needsUpdate = true; return t }
    const cap = new THREE.MeshStandardMaterial({ map: turned(Math.PI / 2), metalness: 0.2, roughness: 0.3, envMapIntensity: 0.9 })
    const capB = new THREE.MeshStandardMaterial({ map: turned(-Math.PI / 2), metalness: 0.2, roughness: 0.3, envMapIntensity: 0.9 })
    const mesh = new THREE.InstancedMesh(geo, [side, cap, capB], Math.max(1, counts[cur]))
    mesh.frustumCulled = false; scene.add(mesh)
    groups[cur] = { mesh, items: [] }
  })
  const dummy = new THREE.Object3D()

  // ---- camera and layout -------------------------------------------------------------------------------
  let VH = 7.2, aspect = 1.4, coinX = -0.8, coinY = -0.1
  const size = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1
    renderer.setSize(w, h, false)
    aspect = w / h; camera.aspect = aspect
    VH = Math.max(7.2, 8.6 / aspect)
    const D = (VH / 2) / Math.tan((camera.fov * Math.PI) / 360)
    camera.position.set(0, 0, D); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix()
    coinX = aspect > 1.2 && w >= 640 ? -VH * aspect * 0.1 : 0
    coinY = -VH * 0.02
    dirty = true
  }
  let dirty = true
  size()
  const ro = new ResizeObserver(size); ro.observe(host)

  // ---- one frame, from one time value -----------------------------------------------------------------
  let px = 0, py = 0, tpx = 0, tpy = 0
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    const r = host.getBoundingClientRect(); tpx = ((e.clientX - r.left) / r.width - 0.5) * 2; tpy = ((e.clientY - r.top) / r.height - 0.5) * 2
  }
  host.addEventListener('pointermove', onMove)

  let lastT = -1
  const chipAt = (from: Cur, to: Cur) => {
    chip.value = { text: `${SYM[from]} ${NAME[from]} → ${SYM[to]} ${NAME[to]}`, x: Math.min(78, Math.max(22, 50 + (coinX / (VH * aspect)) * 100)), key: Date.now() }
    setTimeout(() => { chip.value = null }, 1700)
  }

  const draw = (t: number, live: boolean) => {
    // which currency, and how far through a flip
    let face: Cur = 'gbp', flipRot = 0
    if (t >= F2) {
      const k = (t - F2) / FLIP
      if (k < 1) { const phi = easeInOut(k) * Math.PI; if (phi < Math.PI / 2) { face = 'eur'; flipRot = phi } else { face = 'usdc'; flipRot = phi - Math.PI } } else face = 'usdc'
    } else if (t >= F1) {
      const k = (t - F1) / FLIP
      if (k < 1) { const phi = easeInOut(k) * Math.PI; if (phi < Math.PI / 2) { face = 'gbp'; flipRot = phi } else { face = 'eur'; flipRot = phi - Math.PI } } else face = 'eur'
    }
    setBigFace(face)

    // entrance, idle and exit
    const enter = easeOut(t / INTRO)
    const exit = easeIn((t - EXIT_FROM) / (EXIT_TO - EXIT_FROM))
    const visible = t < EXIT_TO
    const scale = (0.35 + 0.65 * enter) * (1 - exit)
    coinRoot.visible = visible
    coinRoot.position.set(coinX - exit * 1.4, coinY + Math.sin(t * 1.4) * 0.07 - exit * 0.5, 0)
    coinRoot.scale.setScalar(Math.max(0.001, scale))
    const sway = Math.sin(t * 0.9) * 0.3
    px += (tpx - px) * 0.05; py += (tpy - py) * 0.05
    coinTilt.rotation.set(py * 0.22 + Math.sin(t * 0.7) * 0.05, px * 0.3 + sway * (1 - Math.min(1, Math.abs(flipRot) * 2)), Math.sin(t * 0.8) * 0.04)
    coinFlip.rotation.y = flipRot + (1 - enter) * -Math.PI * 1.1

    // a ring and sparkles at each flip
    const flipAge = t >= F2 ? t - (F2 + FLIP / 2) : t >= F1 ? t - (F1 + FLIP / 2) : -1
    const flipTo: Cur = t >= F2 ? 'usdc' : 'eur'
    if (flipAge >= 0 && flipAge < 1.1) {
      const a = flipAge / 1.1
      wave.scale.setScalar(1 + a * 2.3); wave.material.opacity = (1 - a) * 0.75; wave.material.color.setHex(PAL[flipTo].rim)
      for (let i = 0; i < SPN; i++) { spPos[i * 3] = spDir[i * 3] * flipAge; spPos[i * 3 + 1] = spDir[i * 3 + 1] * flipAge - 1.6 * flipAge * flipAge; spPos[i * 3 + 2] = spDir[i * 3 + 2] * flipAge }
      spGeo.attributes.position.needsUpdate = true
      sparks.material.opacity = (1 - a) * 0.95; sparks.material.color.setHex(PAL[flipTo].rim)
    } else { wave.material.opacity = 0; sparks.material.opacity = 0 }

    // the pour
    const w = VH * aspect
    ;(['usdc', 'eur', 'gbp'] as Cur[]).forEach((cur) => { groups[cur].items.length = 0 })
    const live2 = bodies.filter(() => true)
    for (const b of live2) {
      const age = t - b.spawn
      const g = groups[b.cur]
      if (age < 0 || age > b.life) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.0001); dummy.rotation.set(0, 0, 0) }
      else {
        const k = (w / 9)
        dummy.position.set(coinX + 0.2 + b.vx * k * age, coinY + 0.3 + b.vy * age - 3 * age * age, b.vz * (0.4 + age * 0.3))
        const s = b.s * smooth(0, 0.18, age) * (1 - smooth(b.life - 0.4, b.life, age))
        dummy.scale.setScalar(Math.max(0.0001, s))
        dummy.quaternion.setFromAxisAngle(new THREE.Vector3(b.ax, b.ay, b.az), b.w * age + b.idx)
      }
      dummy.updateMatrix(); g.mesh.setMatrixAt(b.idx, dummy.matrix)
    }
    ;(['usdc', 'eur', 'gbp'] as Cur[]).forEach((cur) => { groups[cur].mesh.instanceMatrix.needsUpdate = true })

    // cards and labels ride the same clock
    const c = t >= CARDS_FROM && t < CARDS_TO
    if (c !== cards.value) cards.value = c
    if (live) {
      if (lastT >= 0 && lastT < t) {
        
        
      }
    }
    lastT = t
    renderer.render(scene, camera)
  }

  // ---- the loop ---------------------------------------------------------------------------------------
  const dbg = parseFloat(new URLSearchParams(location.search).get('hero') || '')
  let clock = !isNaN(dbg) ? dbg : startPaused ? REST : 0
  let isPaused = startPaused || !isNaN(dbg)
  let raf = 0, last = 0, onScreen = true, slow = 0
  const io = new IntersectionObserver((es) => { onScreen = es.some((e) => e.isIntersecting) }); io.observe(host)
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!onScreen || document.hidden) { last = 0; return }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
    if (last) {
      if (dt > 0.034) slow++; else slow = Math.max(0, slow - 1)
      if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); size(); slow = 0 }   // lower the sharpness if the device struggles
    }
    last = now
    if (isPaused) { if (dirty) { draw(clock % LOOP, false); dirty = false } return }
    clock += dt
    draw(clock % LOOP, true)
  }
  draw(clock % LOOP, false)
  ready.value = true
  raf = requestAnimationFrame(frame)

  return {
    setPaused(v: boolean) {
      isPaused = v
      if (!v) { last = 0 } else dirty = true
    },
    stop() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener('pointermove', onMove)
      scene.traverse((o: any) => { o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x: any) => x.dispose?.()) })
      Object.values(faceTex).forEach((t: any) => t.dispose?.())
      renderer.dispose()
    },
  }
}
</script>

<style scoped>
.hs { container-type: size; overflow: visible; }
.hs-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; opacity: 0; transition: opacity 0.6s ease; }
.hs.ready .hs-canvas { opacity: 1; }
/* The still coin sits where the live coin will be, so the hand-over is a quiet cross-fade. */
.hs-still {
  position: absolute; left: 40%; top: 52%; height: 34%; width: auto; aspect-ratio: 1; transform: translate(-50%, -50%);
  filter: drop-shadow(0 12px 22px rgba(5, 10, 50, 0.45)); transition: opacity 0.6s ease;
}
.hs-still.gone { opacity: 0; }
/* If the 3D scene can't start, the coin still moves a little rather than sitting dead. */
.hs.failed:not(.paused) .hs-still { animation: hs-bob 4s ease-in-out infinite; }
@keyframes hs-bob { 0%,100% { transform: translate(-50%, -50%) rotate(-4deg); } 50% { transform: translate(-50%, -56%) rotate(4deg); } }

/* The "pound to euro" label that appears at each flip. Enters slowly, leaves faster (entering motion gets the longer time). */
.hs-chip {
  position: absolute; top: 9%; transform: translateX(-50%); padding: 6px 14px; border-radius: 999px; white-space: nowrap; z-index: 3;
  font-size: 0.8rem; font-weight: 800; color: #0a1030; background: linear-gradient(90deg, #ffd9b8, #fff, #bfe6ff);
  box-shadow: 0 8px 26px rgba(0, 0, 0, 0.4), 0 0 24px rgba(160, 210, 255, 0.55); pointer-events: none;
  animation: hs-chip 1.7s both;
}
@keyframes hs-chip {
  0% { opacity: 0; translate: 0 12px; scale: 0.85; animation-timing-function: cubic-bezier(0.2, 0.8, 0.3, 1); }
  22% { opacity: 1; translate: 0 0; scale: 1; }
  75% { opacity: 1; translate: 0 -4px; animation-timing-function: cubic-bezier(0.5, 0, 0.9, 0.6); }
  100% { opacity: 0; translate: 0 -22px; scale: 0.96; }
}

.hs-pause {
  position: absolute; left: 14px; bottom: 14px; z-index: 5; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center;
  color: #fff; background: rgba(10, 16, 48, 0.45); border: 1px solid rgba(255, 255, 255, 0.35); cursor: pointer; font-size: 1.15rem;
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); transition: background 0.2s, transform 0.2s;
}
.hs-pause:hover { background: rgba(10, 16, 48, 0.7); transform: scale(1.06); }
.hs-pause:focus-visible { outline: 3px solid #8fc1ff; outline-offset: 3px; }
html[data-mo-theme='light'] .hs-pause { color: #0c1445; background: rgba(255, 255, 255, 0.7); border-color: rgba(12, 20, 69, 0.3); }
@media (prefers-reduced-motion: reduce) { .hs-chip { animation-duration: 0.01s; } }
</style>
