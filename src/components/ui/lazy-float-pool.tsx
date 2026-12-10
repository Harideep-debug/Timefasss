"use client"

import * as React from "react"
import {
  ART,
  ATLAS,
  PIECE,
  MAX_DROPS,
  MAX_FOAM,
  TAU,
  FROG_PERIOD,
  VERT,
  UPDATE,
  RENDER,
  SPRITE_VERT,
  SPRITE_FRAG,
  CAST,
  poolLayout,
  lapPoint,
  stroke,
  castPoses,
  brushStrength,
  partsFor,
  type Layout,
  type Pose,
} from "./lazy-float-pool-engine"

export { poolLayout, CAST, lapPoint, stroke, castPoses, brushStrength, type Layout, type Pose }

export type LazyFloatPoolProps = {
  /**
   * Explicit height. The canvas fills this box, so it must be a definite
   * length — "100%" only works if every ancestor has one too.
   */
  height?: string
  /** Simulation grid. 512 is crisp full-bleed; 256 is plenty in a card. */
  resolution?: 256 | 512
  /** Pointer stirs the water. */
  interactive?: boolean
  /** "scroll" keeps vertical page scrolling on touch; "draw" takes the gesture. */
  touch?: "scroll" | "draw"
  /** The cast atlas. Point it at your own copy if you host the art yourself. */
  castSrc?: string
  className?: string
}

export default function LazyFloatPool({
  height = "100svh",
  resolution = 512,
  interactive = true,
  touch = "scroll",
  castSrc = ART,
  className = "",
}: LazyFloatPoolProps) {
  const canvasRef = React.useRef(null as HTMLCanvasElement | null)
  const [failed, setFailed] = React.useState(false)
  const [generation, setGeneration] = React.useState(0)
  const [reduced, setReduced] = React.useState(false)

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, premultipliedAlpha: true })
    if (!gl) { setFailed(true); return }
    const float = gl.getExtension("EXT_color_buffer_float")
    const half = gl.getExtension("EXT_color_buffer_half_float")
    if (!float && !half) { setFailed(true); return }
    gl.getExtension("OES_texture_half_float_linear")

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)
      if (!s) return null
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error("lazy-float-pool:", gl.getShaderInfoLog(s))
        return null
      }
      return s
    }
    const link = (vs: string, fs: string) => {
      const v = compile(gl.VERTEX_SHADER, vs)
      const f = compile(gl.FRAGMENT_SHADER, fs)
      const p = v && f ? gl.createProgram() : null
      if (!p || !v || !f) return null
      gl.attachShader(p, v)
      gl.attachShader(p, f)
      gl.linkProgram(p)
      gl.deleteShader(v)
      gl.deleteShader(f)
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.error("lazy-float-pool:", gl.getProgramInfoLog(p))
        return null
      }
      return p
    }
    const stepProgram = link(VERT, UPDATE)
    const drawProgram = link(VERT, RENDER)
    const spriteProgram = link(SPRITE_VERT, SPRITE_FRAG)
    if (!stepProgram || !drawProgram || !spriteProgram) { setFailed(true); return }

    const where = (p: WebGLProgram, names: string[]) => {
      const out: Record<string, WebGLUniformLocation | null> = {}
      for (const n of names) out[n] = gl.getUniformLocation(p, n)
      return out
    }
    const stepU = where(stepProgram, ["uState", "uTexel", "uAspect", "uDropCount", "uDrops", "uFoamCount", "uFoam"])
    const drawU = where(drawProgram, ["uState", "uShadow", "uTexel", "uPx", "uResolution", "uTime", "uInset", "uTile", "uShadowOff", "uHasShadow"])
    const spriteU = where(spriteProgram, ["uState", "uTexel", "uPx", "uChar", "uLocal", "uSize", "uPivot", "uRect", "uAtlas", "uCanvas", "uSub", "uShadowPass"])

    // ---- ping-pong water and the shadow mask --------------------------------
    const grid = resolution
    const makeTarget = (w: number, h: number, half16: boolean) => {
      const tex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex)
      if (half16) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      const fbo = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
      return { tex, fbo, w, h }
    }
    const targets = [makeTarget(grid, grid, true), makeTarget(grid, grid, true)]
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { setFailed(true); return }
    for (const t of targets) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo)
      gl.viewport(0, 0, grid, grid)
      gl.clearColor(0, 0, 0, 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
    }
    let shadow = makeTarget(4, 4, false)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    let read = 0
    const vao = gl.createVertexArray()

    // ---- the cast atlas ------------------------------------------------------
    const atlas = gl.createTexture()
    let atlasReady = false
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.decoding = "async"
    img.onload = () => {
      if (disposed) return
      gl.bindTexture(gl.TEXTURE_2D, atlas)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      atlasReady = true
      // A still frame was painted before the art arrived: paint it again.
      if (!raf) paint()
    }
    // No art is not a broken pool: the water carries on without a cast.
    img.onerror = () => {}
    img.src = castSrc

    // ---- sizing, from the element ------------------------------------------
    let cssW = 1
    let cssH = 1
    let layout = poolLayout(1, 1)
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      cssW = Math.max(canvas.clientWidth, 1)
      cssH = Math.max(canvas.clientHeight, 1)
      const w = Math.floor(cssW * dpr)
      const h = Math.floor(cssH * dpr)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      layout = poolLayout(cssW, cssH)
      const sw = Math.max(Math.round(cssW / 3), 4), sh = Math.max(Math.round(cssH / 3), 4)
      if (shadow.w !== sw || shadow.h !== sh) {
        gl.deleteFramebuffer(shadow.fbo)
        gl.deleteTexture(shadow.tex)
        shadow = makeTarget(sw, sh, false)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      }
      if (!raf) paint()
    }

    // ---- drops and foam ----------------------------------------------------
    const dropData = new Float32Array(MAX_DROPS * 4)
    const foamData = new Float32Array(MAX_FOAM * 4)
    let drops: number[][] = []
    let foams: number[][] = []
    /** x, y and radius in CSS px. */
    const drop = (x: number, y: number, strength: number, radius: number) => {
      if (drops.length < MAX_DROPS) drops.push([x / cssW, 1 - y / cssH, strength, radius / cssH])
    }
    const foam = (x: number, y: number, amount: number, radius: number) => {
      if (foams.length < MAX_FOAM) foams.push([x / cssW, 1 - y / cssH, amount, radius / cssH])
    }

    // ---- pointer -------------------------------------------------------------
    let pointerX = 0
    let pointerY = 0
    let pointerSeen = false
    let pointerDown = false
    const toPx = (e: PointerEvent): [number, number] => {
      const r = canvas.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const onMove = (e: PointerEvent) => {
      if (!interactive) return
      const [x, y] = toPx(e)
      if (pointerSeen && (pointerDown || e.pointerType === "mouse")) {
        const dist = Math.hypot((x - pointerX) / cssH, (y - pointerY) / cssH)
        drop(x, y, brushStrength(dist), 0.032 * cssH)
      }
      pointerX = x
      pointerY = y
      pointerSeen = true
    }
    const onDown = (e: PointerEvent) => {
      if (!interactive) return
      const [x, y] = toPx(e)
      pointerDown = true
      drop(x, y, 0.22, 0.05 * cssH)
      pointerX = x
      pointerY = y
      pointerSeen = true
    }
    const onUp = () => { pointerDown = false }
    const onLeave = () => { pointerDown = false; pointerSeen = false }
    canvas.addEventListener("pointermove", onMove)
    canvas.addEventListener("pointerdown", onDown)
    canvas.addEventListener("pointerup", onUp)
    canvas.addEventListener("pointercancel", onUp)
    canvas.addEventListener("pointerleave", onLeave)

    const onLost = (e: Event) => {
      e.preventDefault()
      cancelAnimationFrame(raf)
      raf = 0
    }
    const onRestored = () => setGeneration((g) => g + 1)
    canvas.addEventListener("webglcontextlost", onLost)
    canvas.addEventListener("webglcontextrestored", onRestored)

    // ---- the cast's effect on the water ------------------------------------
    // Everything runs on simulation time, so a paused pool resumes where it was.
    let simT = 7.3
    let poses = castPoses(simT, layout)
    let prevPh = -1
    let nextRain = 0
    let nextOtter = 0.4
    let nextBear = 1.1
    let nextFrog = 0.2
    let prevFrogTau = -1

    const stirCast = (step: number) => {
      const L = layout
      const u = L.u
      poses = castPoses(simT, L)
      const pg = poses.find((p) => p.id === "penguin")
      if (pg && pg.hx !== undefined && pg.hy !== undefined) {
        const hx = pg.hx, hy = pg.hy
        const len = CAST.penguin.len * u
        // kick: churn behind the feet, every step
        const kx = pg.x - hx * len * 0.55 + (Math.random() - 0.5) * len * 0.25
        const ky = pg.y - hy * len * 0.55 + (Math.random() - 0.5) * len * 0.25
        drop(kx, ky, 0.012 + 0.01 * Math.random(), len * 0.12)
        foam(kx, ky, 0.07, len * 0.16)
        // bow: the head pushes the water ahead of it
        drop(pg.x + hx * len * 0.42, pg.y + hy * len * 0.42, 0.006, len * 0.14)
        foam(pg.x - hx * len * 0.1, pg.y - hy * len * 0.1, 0.02, len * 0.32)
        // a flipper entering the water: a splash at the hand
        const ph = (simT * CAST.penguin.strokeHz) % 0.5
        if (prevPh >= 0 && ph < prevPh) {
          const left = Math.floor(simT * CAST.penguin.strokeHz * 2) % 2 === 0
          const side = left ? -1 : 1
          const px = -hy, py = hx
          const sx = pg.x + px * side * len * 0.36 + hx * len * 0.55
          const sy = pg.y + py * side * len * 0.36 + hy * len * 0.55
          drop(sx, sy, 0.07, len * 0.13)
          foam(sx, sy, 0.55, len * 0.17)
        }
        prevPh = ph
      }

      const otter = poses.find((p) => p.id === "otter")
      if (otter) {
        nextOtter -= step
        if (nextOtter <= 0) {
          nextOtter = 1.5 + Math.random() * 0.6
          const R = CAST.otter.r * u * 0.95
          for (let i = 0; i < 3; i++) {
            const a = Math.random() * TAU
            drop(otter.x + Math.cos(a) * R, otter.y + Math.sin(a) * R, 0.012, R * 0.22)
          }
        }
      }
      const bear = poses.find((p) => p.id === "bear")
      if (bear) {
        nextBear -= step
        if (nextBear <= 0) {
          nextBear = 2.2 + Math.random()
          const R = CAST.bear.r * u * 0.85
          const a = bear.rot + Math.PI / 2
          drop(bear.x + Math.cos(a) * R, bear.y + Math.sin(a) * R, 0.012, R * 0.2)
        }
      }
      const frog = poses.find((p) => p.id === "frog")
      if (frog) {
        const tau = simT % FROG_PERIOD
        const R = CAST.frog.r * u
        if (prevFrogTau >= 0) {
          if (prevFrogTau < 4.45 && tau >= 4.45) { drop(frog.x, frog.y, -0.05, R * 0.7); foam(frog.x, frog.y, 0.3, R * 0.7) }
          if (prevFrogTau < 7.0 && tau >= 7.0) { drop(frog.x, frog.y, 0.09, R * 0.75); foam(frog.x, frog.y, 0.75, R * 0.9) }
        }
        prevFrogTau = tau
        if (frog.sub === 0) {
          nextFrog -= step
          if (nextFrog <= 0) { nextFrog = 0.7; drop(frog.x, frog.y, 0.008, R * 0.5) }
        }
      }

      // Rain: a few rings anywhere on the water.
      nextRain -= step
      if (nextRain <= 0) {
        nextRain = 0.35 + Math.random() * 0.5
        drop(L.fx + Math.random() * L.fw, L.fy + Math.random() * L.fh, 0.02 + Math.random() * 0.015, 0.012 * cssH)
      }
    }

    // ---- loop ----------------------------------------------------------------
    const stepOnce = (step: number, withCast: boolean) => {
      // No art, no cast: an invisible swimmer churning a wake would read as a bug.
      if (withCast && atlasReady) stirCast(step)
      simT += step
      const n = Math.min(drops.length, MAX_DROPS)
      for (let i = 0; i < n; i++) dropData.set(drops[i], i * 4)
      const m = Math.min(foams.length, MAX_FOAM)
      for (let i = 0; i < m; i++) foamData.set(foams[i], i * 4)
      drops = []
      foams = []
      const src = targets[read]
      const dst = targets[read ^ 1]
      gl.useProgram(stepProgram)
      gl.bindVertexArray(vao)
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo)
      gl.viewport(0, 0, grid, grid)
      gl.disable(gl.BLEND)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, src.tex)
      gl.uniform1i(stepU.uState, 0)
      gl.uniform2f(stepU.uTexel, 1 / grid, 1 / grid)
      gl.uniform1f(stepU.uAspect, cssW / cssH)
      gl.uniform1i(stepU.uDropCount, n)
      gl.uniform4fv(stepU.uDrops, dropData)
      gl.uniform1i(stepU.uFoamCount, m)
      gl.uniform4fv(stepU.uFoam, foamData)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      read ^= 1
    }

    const drawCast = (shadowPass: boolean) => {
      const list = partsFor(poses, layout.u)
      gl.useProgram(spriteProgram)
      gl.bindVertexArray(vao)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, targets[read].tex)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, atlas)
      gl.uniform1i(spriteU.uState, 0)
      gl.uniform1i(spriteU.uAtlas, 1)
      gl.uniform2f(spriteU.uTexel, 1 / grid, 1 / grid)
      gl.uniform2f(spriteU.uPx, cssW, cssH)
      gl.uniform1f(spriteU.uShadowPass, shadowPass ? 1 : 0)
      for (const { pose, part } of list) {
        const r = PIECE[part.piece]
        gl.uniform4f(spriteU.uChar, pose.x, pose.y, pose.rot, pose.s)
        gl.uniform4f(spriteU.uLocal, part.off[0], part.off[1], part.rot, part.rock)
        gl.uniform2f(spriteU.uSize, part.w, part.h)
        gl.uniform2f(spriteU.uPivot, part.pivot[0], part.pivot[1])
        gl.uniform4f(spriteU.uRect, r[0] / ATLAS.w, r[1] / ATLAS.h, (r[0] + r[2]) / ATLAS.w, (r[1] + r[3]) / ATLAS.h)
        gl.uniform1f(spriteU.uSub, Math.max(part.sub, pose.sub))
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
    }

    const paint = () => {
      const L = layout
      const unit = Math.min(cssW, cssH)
      poses = castPoses(simT, L)
      const showCast = atlasReady
      if (showCast) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fbo)
        gl.viewport(0, 0, shadow.w, shadow.h)
        gl.clearColor(0, 0, 0, 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.enable(gl.BLEND)
        gl.blendEquation(gl.MAX)
        gl.blendFunc(gl.ONE, gl.ONE)
        gl.useProgram(spriteProgram)
        gl.uniform2f(spriteU.uCanvas, shadow.w, shadow.h)
        drawCast(true)
        gl.blendEquation(gl.FUNC_ADD)
        gl.disable(gl.BLEND)
      }

      gl.useProgram(drawProgram)
      gl.bindVertexArray(vao)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, targets[read].tex)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, shadow.tex)
      gl.uniform1i(drawU.uState, 0)
      gl.uniform1i(drawU.uShadow, 2)
      gl.uniform2f(drawU.uTexel, 1 / grid, 1 / grid)
      gl.uniform2f(drawU.uPx, cssW, cssH)
      gl.uniform2f(drawU.uResolution, canvas.width, canvas.height)
      gl.uniform1f(drawU.uTime, simT)
      gl.uniform1f(drawU.uInset, L.inset)
      gl.uniform1f(drawU.uTile, Math.max(unit / 15, 14))
      gl.uniform2f(drawU.uShadowOff, unit * 0.045, unit * 0.06)
      gl.uniform1f(drawU.uHasShadow, showCast ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      if (showCast) {
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        gl.useProgram(spriteProgram)
        gl.uniform2f(spriteU.uCanvas, canvas.width, canvas.height)
        drawCast(false)
        gl.disable(gl.BLEND)
      }
      // For the layout audit: where everyone is, in CSS px.
      canvas.dataset.cast = JSON.stringify(poses.map((p) => [p.id, Math.round(p.x), Math.round(p.y), Math.round(p.r), +p.sub.toFixed(2)]))
    }

    let raf = 0
    let disposed = false
    let last = performance.now()
    let accumulated = 0
    const STEP = 1 / 60
    const frame = (now: number) => {
      raf = 0
      let dt = (now - last) / 1000
      if (dt > 0.25) dt = 0.25
      last = now
      accumulated += dt
      let taken = 0
      while (accumulated >= STEP && taken < 4) {
        stepOnce(STEP, true)
        accumulated -= STEP
        taken++
      }
      if (taken === 0 && accumulated > 0) {
        stepOnce(STEP, true)
        accumulated = 0
      }
      paint()
      raf = requestAnimationFrame(frame)
    }

    // Pause when nobody can see it: off-screen or a hidden tab.
    let onScreen = true
    const run = () => {
      const want = !reduced && onScreen && !document.hidden && !disposed
      if (want && !raf) {
        last = performance.now()
        accumulated = 0
        raf = requestAnimationFrame(frame)
      } else if (!want && raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }
    const io = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting
      run()
    })
    io.observe(canvas)
    const onVisibility = () => run()
    document.addEventListener("visibilitychange", onVisibility)

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    // Run the water in before the first paint, so the pool is already alive
    // (and the still frame is lit) the moment anyone sees it.
    for (let i = 0; i < 6; i++) {
      drop(cssW * (0.15 + 0.7 * Math.random()), cssH * (0.15 + 0.7 * Math.random()), 0.04 + 0.04 * Math.random(), cssH * 0.03)
      if (i % 3 === 2) stepOnce(STEP, false)
    }
    for (let i = 0; i < 150; i++) stepOnce(STEP, !reduced)
    paint()
    run()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      raf = 0
      io.disconnect()
      observer.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
      img.onload = null
      canvas.removeEventListener("pointermove", onMove)
      canvas.removeEventListener("pointerdown", onDown)
      canvas.removeEventListener("pointerup", onUp)
      canvas.removeEventListener("pointercancel", onUp)
      canvas.removeEventListener("pointerleave", onLeave)
      canvas.removeEventListener("webglcontextlost", onLost)
      canvas.removeEventListener("webglcontextrestored", onRestored)
      for (const t of [...targets, shadow]) {
        gl.deleteFramebuffer(t.fbo)
        gl.deleteTexture(t.tex)
      }
      gl.deleteTexture(atlas)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(stepProgram)
      gl.deleteProgram(drawProgram)
      gl.deleteProgram(spriteProgram)
    }
  }, [resolution, interactive, reduced, generation, castSrc])

  return (
    <section
      className={"relative w-full overflow-hidden " + className}
      style={{ height, width: "100%", background: "#0d5a66" }}
      aria-label="A pool seen from above: an otter floats on a ring, a penguin swims laps, a bear naps on a lilo and a frog bobs"
    >
      {failed ? (
        // No float targets: a still picture of the same water beats a black box.
        <div
          className="absolute inset-0"
          style={{ background: "radial-gradient(120% 90% at 40% 30%, #6fd3d6 0%, #2aa3b0 40%, #13707d 75%, #0d5a66 100%)" }}
        />
      ) : (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={"absolute inset-0 block " + (interactive ? "cursor-crosshair " : "") + (touch === "draw" ? "touch-none" : "touch-pan-y")}
          style={{ width: "100%", height: "100%", maxWidth: "none" }}
        />
      )}
    </section>
  )
}
