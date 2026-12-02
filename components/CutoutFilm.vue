<template>
  <div class="mo-cutout" aria-hidden="true">
    <!-- Still picture: shown first, and kept for visitors who asked for less motion. -->
    <img v-if="!motion || failed" class="mo-cutout-still" src="/hero/mondo-cutout-poster.png" alt="" />
    <canvas ref="cv" class="mo-cutout-canvas" :class="{ off: !live }" width="960" height="540" />
    <!-- The film holds the picture on the left half and a black-and-white cut-out mask on the right
         half. The page draws them together, so only the objects show and everything behind them is
         the page's own background. -->
    <!-- From 11 seconds on, the film shows our own glass cards instead of the picture's original ones. -->
    <CoinBurst :on="burst" />
    <GlassCards :on="cards" />
    <video
      v-if="motion"
      ref="vid"
      class="mo-cutout-src"
      muted
      loop
      playsinline
      preload="auto"
      tabindex="-1"
      disablepictureinpicture
      disableremoteplayback
    >
      <source src="/hero/mondo-cutout.mp4" type="video/mp4" />
    </video>
  </div>
</template>

<script setup lang="ts">
const cv = ref<HTMLCanvasElement | null>(null)
const vid = ref<HTMLVideoElement | null>(null)
const live = ref(false)
const motion = ref(false)
const cards = ref(false)
const burst = ref(false)
const failed = ref(false)
// The film's own scenes are the pound coin (0 to 3 s) and the euro coin (3 to 7 s). Between 7 and 11 s the page
// shows its own coin burst, and from 10.9 s our glass cards, so every hand-over overlaps a little and fades.
const BURST = [7.0, 11.0]
const CARDS = [10.9, 14.5]
let stop = () => {}

const VERT = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }'
// Left half = colour (already multiplied by the mask), right half = mask. A half pixel is kept
// away from the seam so the two halves never bleed into each other.
const FRAG = `precision mediump float; varying vec2 uv; uniform sampler2D t; uniform float h;
void main(){
  float a = smoothstep(0.04, 0.96, texture2D(t, vec2(min(0.5 + uv.x * 0.5, 1.0 - h), uv.y)).r);
  vec3 c = texture2D(t, vec2(min(uv.x * 0.5, 0.5 - h), uv.y)).rgb;
  gl_FragColor = vec4(min(c, vec3(a)), a);
}`

function start(canvas: HTMLCanvasElement, video: HTMLVideoElement): () => void {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) { failed.value = true; return () => {} }
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { failed.value = true; return () => {} }
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.clearColor(0, 0, 0, 0)
  const hLoc = gl.getUniformLocation(prog, 'h')

  let alive = true
  let raf = 0
  const draw = () => {
    if (!alive || video.readyState < 2 || !video.videoWidth) return
    try {
      gl.uniform1f(hLoc, 0.6 / video.videoWidth)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      live.value = true
      const t = video.currentTime
      const b = t >= BURST[0] && t < BURST[1]
      const c = t >= CARDS[0] && t < CARDS[1]
      if (b !== burst.value) burst.value = b
      if (c !== cards.value) cards.value = c
    } catch {
      alive = false
      live.value = false
      cards.value = false
      burst.value = false
      failed.value = true
    }
  }
  const schedule = () => {
    if (!alive) return
    const tick = () => { draw(); schedule() }
    if ('requestVideoFrameCallback' in video) (video as any).requestVideoFrameCallback(tick)
    else raf = requestAnimationFrame(tick)
  }
  const go = () => { video.muted = true; video.play().catch(() => {}) }
  const onVisible = () => (document.hidden ? video.pause() : go())
  const onLost = (e: Event) => { e.preventDefault(); alive = false; live.value = false; burst.value = false; cards.value = false; failed.value = true }
  video.addEventListener('loadeddata', draw)
  video.addEventListener('seeked', draw)
  canvas.addEventListener('webglcontextlost', onLost)
  document.addEventListener('visibilitychange', onVisible)
  let io: IntersectionObserver | null = null
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? go() : video.pause())))
    io.observe(canvas)
  }
  schedule()
  go()
  return () => {
    alive = false
    cancelAnimationFrame(raf)
    video.pause()
    video.removeEventListener('loadeddata', draw)
    video.removeEventListener('seeked', draw)
    canvas.removeEventListener('webglcontextlost', onLost)
    document.removeEventListener('visibilitychange', onVisible)
    io?.disconnect()
  }
}

onMounted(async () => {
  const saveData = (navigator as any).connection?.saveData === true
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || saveData) return
  motion.value = true
  await nextTick()
  if (cv.value && vid.value) stop = start(cv.value, vid.value)
})
onBeforeUnmount(() => stop())
</script>
