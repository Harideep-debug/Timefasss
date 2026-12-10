"use client"

import * as React from "react"

/**
 * Inkwell Scroll Comic
 *
 * A comic you read by scrolling. Three hand-inked panels with one ochre spot colour,
 * one camera. The first panel opens like a page, the camera pulls back off the
 * walker, close-up insets slide in from the sides and typewriter captions type
 * themselves as you scroll. The face inset grows into the next panel while the old
 * one tilts away; the moon rises *behind* the monolith of the third panel; and the
 * camera finally pushes into the monolith's red disc, which floods the page and
 * becomes the last screen.
 *
 * DOM + CSS only. No dependencies beyond react.
 */

export type ComicLink = { label: string; href: string }

export type InkwellScrollComicProps = {
  /** Height of the frame. Give it a definite length. */
  height?: number | string
  /** The title inked into the first panel's sky. */
  name?: string
  /** Captions, in reading order (six of them). */
  captions?: string[]
  /** The line on the last, red screen. */
  outro?: string
  /** The one filled call to action, top right. */
  cta?: ComicLink
  /** Base URL of the image set. */
  assets?: string
  className?: string
}

import {
  PAPER,
  INK,
  OCHRE,
  RED,
  CREAM,
  FONT_HREF,
  SERIF,
  TYPE,
  IMG,
  DEFAULT_CAPTIONS,
  WALK,
  FACE,
  STEPS,
  MOON,
  DISC,
  ISC_CSS,
  iscClamp,
  iscSpan,
  iscEaseOut,
  iscEaseInOut,
  iscLerp,
  iscDamp,
  iscTyped,
  ISC_BEATS,
  iscCover,
} from "./inkwell-scroll-comic-styles";

export { iscClamp, iscSpan, iscEaseOut, iscEaseInOut, iscLerp, iscDamp, iscTyped, ISC_BEATS, iscCover };

type Box = { x: number; y: number; w: number; h: number }

export function InkwellScrollComic({
  height = "min(100svh, 900px)",
  name = "Kedhar",
  captions = DEFAULT_CAPTIONS,
  outro = "The next chapter starts with a hello.",
  cta = { label: "Say hello", href: "#contact" },
  assets = IMG,
  className,
}: InkwellScrollComicProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const scrollRef = React.useRef(null as HTMLDivElement | null)
  const trackRef = React.useRef(null as HTMLDivElement | null)
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const aRef = React.useRef(null as HTMLDivElement | null)
  const bRef = React.useRef(null as HTMLDivElement | null)
  const cRef = React.useRef(null as HTMLDivElement | null)
  const capRefs = React.useRef([] as (HTMLParagraphElement | null)[])
  const typedRefs = React.useRef([] as (HTMLSpanElement | null)[])
  const discRef = React.useRef(null as HTMLDivElement | null)
  const outroRef = React.useRef(null as HTMLParagraphElement | null)
  const chRef = React.useRef(null as HTMLSpanElement | null)
  const hintRef = React.useRef(null as HTMLSpanElement | null)

  React.useEffect(() => {
    if (typeof document === "undefined" || document.querySelector("link[data-isc-font]")) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = FONT_HREF
    l.setAttribute("data-isc-font", "")
    document.head.appendChild(l)
  }, [])

  React.useEffect(() => {
    const root = rootRef.current, scroller = scrollRef.current, track = trackRef.current, stage = stageRef.current
    const A = aRef.current, Bp = bRef.current, C = cRef.current, disc = discRef.current, outroEl = outroRef.current
    if (!root || !scroller || !track || !stage || !A || !Bp || !C || !disc || !outroEl) return
    const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const q = (el: Element, s: string) => el.querySelector(s) as HTMLElement
    const aCam = q(A, ".isc-cam"), bCam = q(Bp, ".isc-cam"), cCam = q(C, ".isc-cam")
    const aImg = q(A, ".isc-img"), bImg = q(Bp, ".isc-img"), cImg = q(C, "[data-isc-steps]"), moon = q(C, "[data-isc-moon]")
    const title = q(A, ".isc-title")
    const titleChars = Array.from(title.querySelectorAll(".isc-title-ch")) as HTMLElement[]
    const hand = q(A, "[data-isc-hand]"), boot = q(C, "[data-isc-boot]")
    const handImg = q(hand, "img"), bootImg = q(boot, "img")
    const B = ISC_BEATS

    let W = 0, H = 0, G = 32, portrait = false
    let wide: Box = { x: 0, y: 0, w: 0, h: 0 }, tall: Box = { x: 0, y: 0, w: 0, h: 0 }
    let insetW = 0

    const layout = () => {
      const r = stage.getBoundingClientRect()
      W = r.width
      H = r.height
      G = W < 640 ? 16 : 32
      portrait = W < H * 0.9
      root.style.setProperty("--isc-g", G + "px")
      track.style.height = H * 6.5 + "px"
      const top = 64, bottom = W < 640 ? 44 : 40
      const aw = W - G * 2, ah = H - top - bottom
      let fw = Math.min(aw, ah * 1.5), fh = fw / 1.5
      if (portrait) { fw = aw; fh = Math.min(ah, fw * 1.3) }
      wide = { x: (W - fw) / 2, y: top + (ah - fh) / 2, w: fw, h: fh }
      let tw = Math.min(aw, ah * 0.72), th = tw / 0.72
      if (portrait) { tw = aw; th = Math.min(ah, tw * 1.35) }
      tall = { x: (W - tw) / 2, y: top + (ah - th) / 2, w: tw, h: th }
      insetW = Math.max(92, Math.min(wide.w * (portrait ? 0.3 : 0.2), 230))
      root.style.setProperty("--isc-cap-fs", (W < 640 ? 12 : W < 1100 ? 13 : 14) + "px")
      for (const P of [A, C]) {
        P.style.width = wide.w + "px"
        P.style.height = wide.h + "px"
      }
      for (const [el, im] of [[hand, handImg], [boot, bootImg]] as [HTMLElement, HTMLElement][]) {
        el.style.width = insetW + "px"
        el.style.height = insetW * 1.035 + "px"
        im.style.width = "100%"
        im.style.height = "100%"
        im.style.objectFit = "cover"
      }
      title.style.fontSize = "100px"
      const tw0 = title.getBoundingClientRect().width || 300
      title.style.fontSize = Math.min((wide.w * (portrait ? 0.78 : 0.5) * 100) / tw0, wide.h * 0.3) + "px"
      const ts = parseFloat(title.style.fontSize)
      title.style.transform = "translate3d(" + (wide.w * 0.05).toFixed(1) + "px," + (wide.h * 0.06 + ts * 0.08).toFixed(1) + "px,0)"
      outroEl.style.top = H * 0.36 + "px"
      const ot = q(outroEl, ".isc-outro-t")
      ot.style.fontSize = Math.min(W * (portrait ? 0.1 : 0.062), H * 0.11) + "px"
      placeCaps()
    }

    const capPlace = () => {
      const narrowB = W < tall.w + 2 * 280 + G * 2
      return [
        { p: A, l: null, t: 0.06, r: 0.04, b: null, mw: portrait ? 0.6 : 0.36 },
        { p: A, l: portrait ? 0.08 : 0.3, t: null, r: null, b: 0.06, mw: portrait ? 0.62 : 0.34 },
        narrowB ? { p: Bp, l: 0.05, t: 0.05, r: null, b: null, mw: 0.7 } : { p: Bp, l: -0.04, t: 0.22, r: null, b: null, mw: 0.5, outside: "left" },
        narrowB ? { p: Bp, l: null, t: null, r: 0.05, b: 0.05, mw: 0.8 } : { p: Bp, l: null, t: null, r: -0.04, b: 0.16, mw: 0.62, outside: "right" },
        { p: C, l: 0.04, t: 0.06, r: null, b: null, mw: portrait ? 0.5 : 0.28 },
        { p: C, l: 0.04, t: null, r: null, b: 0.06, mw: portrait ? 0.5 : 0.3 },
      ] as { p: HTMLElement; l: number | null; t: number | null; r: number | null; b: number | null; mw: number; outside?: string }[]
    }
    const placeCaps = () => {
      const pl = capPlace()
      capRefs.current.forEach((el, i) => {
        const c = pl[i]
        if (!el || !c) return
        const pw = c.p === Bp ? tall.w : wide.w, ph = c.p === Bp ? tall.h : wide.h
        const mw = c.outside ? Math.min(300, (W - tall.w) / 2 - G - 12) : pw * c.mw
        el.style.maxWidth = Math.max(150, mw) + "px"
        el.style.width = "max-content"
        const bw = el.offsetWidth, bh = el.offsetHeight
        let x: number, y: number
        if (c.outside === "left") x = -bw - 22
        else if (c.outside === "right") x = pw + 22
        else x = c.l !== null ? c.l * pw : pw - (c.r || 0) * pw - bw
        if (c.t !== null) y = c.t * ph
        else y = ph - (c.b || 0) * ph - bh
        if (i === 0 && portrait) {
          const fs = parseFloat(title.style.fontSize) || 60
          x = pw * 0.05
          y = ph * 0.06 + fs * 0.08 + fs * 1.0 + 10
        }
        el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)"
      })
    }

    const ro = new ResizeObserver(layout)
    ro.observe(stage)
    layout()
    if (document.fonts) document.fonts.ready.then(layout)

    let target = 0, p = 0, t0 = performance.now(), last = t0, raf = 0
    const startRaf = () => {
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    const onScroll = () => {
      const max = scroller.scrollHeight - scroller.clientHeight
      target = max > 0 ? scroller.scrollTop / max : 0
      startRaf()
    }
    scroller.addEventListener("scroll", onScroll, { passive: true })

    const cam = (camEl: HTMLElement, img: HTMLElement, I: { w: number; h: number }, fw: number, fh: number, z: number, fx: number, fy: number) => {
      const c = iscCover(I.w, I.h, fw, fh, z, fx, fy)
      camEl.style.width = c.w + "px"
      camEl.style.height = c.h + "px"
      camEl.style.transform = "translate3d(" + c.x.toFixed(2) + "px," + c.y.toFixed(2) + "px,0)"
      img.style.width = c.w + "px"
      img.style.height = c.h + "px"
      return c
    }
    const place = (el: HTMLElement, x: number, y: number, extra = "") => {
      el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)" + extra
    }

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      p = still ? target : p + (target - p) * iscDamp(dt, 0.18)
      const intro = still ? 1 : iscClamp((now - t0) / 1000 / 2.2)

      const open = iscEaseOut(iscSpan(intro, 0.02, 0.4))
      const aOut = iscEaseInOut(iscSpan(p, B.aOut[0], B.aOut[1]))
      A.style.clipPath = open < 1 ? "inset(0 0 " + ((1 - open) * 100).toFixed(2) + "% 0)" : ""
      place(A, wide.x, wide.y - aOut * (wide.y + wide.h + 40), " rotateX(" + (aOut * 32).toFixed(2) + "deg)")
      A.style.visibility = aOut >= 1 ? "hidden" : "visible"
      const zA = iscLerp(1.3, 1.12, iscEaseOut(iscSpan(intro, 0.05, 0.9))) - 0.12 * iscEaseInOut(iscSpan(p, B.pullBack[0], B.pullBack[1])) + 0.06 * iscSpan(p, B.pullBack[1], B.aOut[1])
      cam(aCam, aImg, WALK, wide.w, wide.h, zA, WALK.fx, WALK.fy)
      titleChars.forEach((ch, i) => {
        const k = iscEaseOut(iscSpan(intro, 0.3 + i * 0.05, 0.6 + i * 0.05))
        ch.style.opacity = String(k)
        ch.style.transform = "translate3d(0," + ((1 - k) * 0.25).toFixed(3) + "em,0)"
      })
      const handK = iscEaseOut(iscSpan(p, B.handIn[0], B.handIn[1]))
      place(hand, -Math.min(insetW * 0.22, wide.x - 8) - (1 - handK) * (wide.x + insetW * 1.2), wide.h * 0.5, " rotate(" + ((1 - handK) * -10 - 2).toFixed(2) + "deg)")
      hand.style.visibility = handK > 0 ? "visible" : "hidden"

      const faceK = iscEaseOut(iscSpan(p, B.faceIn[0], B.faceIn[1]))
      const grow = iscEaseInOut(iscSpan(p, B.faceGrow[0], B.faceGrow[1]))
      const bOut = iscEaseInOut(iscSpan(p, B.bOut[0], B.bOut[1]))
      const iw = insetW * 1.05, ih = iw * 1.25
      const ix = wide.x + wide.w - iw + Math.min(iw * 0.22, W - wide.x - wide.w - 8) + (1 - faceK) * (W - wide.x - wide.w + iw * 1.2)
      const iy = wide.y + wide.h * 0.36
      const bx = iscLerp(ix, tall.x, grow), by = iscLerp(iy, tall.y, grow) - bOut * (tall.y + tall.h + 40)
      const bw = iscLerp(iw, tall.w, grow), bh = iscLerp(ih, tall.h, grow)
      Bp.style.width = bw + "px"
      Bp.style.height = bh + "px"
      place(Bp, bx, by, " rotate(" + ((1 - grow) * 3).toFixed(2) + "deg) rotateX(" + (bOut * 28).toFixed(2) + "deg)")
      Bp.style.visibility = faceK > 0 && bOut < 1 ? "visible" : "hidden"
      const zB = iscLerp(2.1, 1.0, grow) + 0.05 * iscSpan(p, B.faceGrow[1], B.bOut[0])
      cam(bCam, bImg, FACE, bw, bh, zB, iscLerp(0.62, FACE.fx, grow), iscLerp(0.3, FACE.fy, grow))
      Bp.style.setProperty("--isc-cap-show", grow > 0.98 ? "1" : "0")

      const cIn = iscEaseOut(iscSpan(p, B.cIn[0], B.cIn[1]))
      const pushT = iscSpan(p, B.push[0], B.push[1])
      const push = pushT * pushT
      const aim = iscEaseInOut(pushT)
      place(C, wide.x, wide.y + (1 - cIn) * (H - wide.y + 40), " rotateX(" + ((1 - cIn) * -18).toFixed(2) + "deg)")
      C.style.visibility = cIn > 0 ? "visible" : "hidden"
      const zC = 1.0 + 1.6 * push
      const cc = cam(cCam, cImg, STEPS, wide.w, wide.h, zC, iscLerp(STEPS.fx, DISC.x, aim), iscLerp(STEPS.fy, DISC.y, aim))
      const blur = iscSpan(pushT, 0.25, 1) * 9
      cImg.style.filter = blur > 0.05 ? "blur(" + blur.toFixed(2) + "px)" : ""
      moon.style.filter = cImg.style.filter
      const rise = iscEaseOut(iscSpan(p, B.moonRise[0], B.moonRise[1]))
      moon.style.width = cc.w * MOON.s + "px"
      moon.style.height = cc.w * MOON.s + "px"
      place(moon, cc.w * MOON.x, cc.h * MOON.y + (1 - rise) * cc.h * 0.62)
      const bootK = iscEaseOut(iscSpan(p, B.bootIn[0], B.bootIn[1]))
      place(boot, wide.w - insetW + Math.min(insetW * 0.22, W - wide.x - wide.w - 8) + (1 - bootK) * (W - wide.x - wide.w + insetW * 1.3), wide.h * 0.44, " rotate(" + ((1 - bootK) * 10 + 2).toFixed(2) + "deg)")
      boot.style.visibility = bootK > 0 ? "visible" : "hidden"

      const flood = iscEaseInOut(iscSpan(p, B.flood[0], B.flood[1]))
      if (cIn >= 1 && p >= B.flood[0]) {
        const cx = wide.x + cc.x + DISC.x * cc.w, cy = wide.y + cc.y + DISC.y * cc.h
        const r0 = DISC.r * cc.w
        const far = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy)) + 4
        const r = iscLerp(r0, far, flood)
        disc.style.width = r * 2 + "px"
        disc.style.height = r * 2 + "px"
        place(disc, cx - r, cy - r)
        disc.style.visibility = "visible"
      } else disc.style.visibility = "hidden"
      const oi = iscEaseOut(iscSpan(p, B.outro[0], B.outro[1]))
      outroEl.style.opacity = String(oi)
      outroEl.style.transform = "translate3d(0," + ((1 - oi) * 24).toFixed(1) + "px,0)"
      outroEl.style.visibility = oi > 0 ? "visible" : "hidden"
      root.style.setProperty("--isc-ink-ui", flood >= 1 ? CREAM : INK)

      capRefs.current.forEach((el, i) => {
        const span = typedRefs.current[i]
        if (!el || !span) return
        const [a, b] = B.cap[i]
        let t = iscSpan(p, a, b)
        if (i === 0) t = Math.max(t, iscSpan(intro, 0.55, 1))
        if (i === 2 || i === 3) t = grow >= 1 ? t : 0
        const text = captions[i] || ""
        const n = iscTyped(text.length, t)
        if (span.dataset.n !== String(n)) {
          span.dataset.n = String(n)
          span.firstChild ? (span.firstChild.nodeValue = text.slice(0, n)) : span.appendChild(document.createTextNode(text.slice(0, n)))
        }
        const caret = span.nextElementSibling as HTMLElement | null
        if (caret) caret.style.display = t > 0 && t < 1 ? "inline-block" : "none"
        el.style.visibility = t > 0 ? "visible" : "hidden"
      })
      if (chRef.current) {
        const ch = p < B.aOut[1] ? "I" : p < B.cIn[0] ? "II" : "III"
        if (chRef.current.dataset.ch !== ch) { chRef.current.dataset.ch = ch; chRef.current.textContent = "Ch. " + ch + " / III" }
      }
      if (hintRef.current) hintRef.current.style.opacity = String(0.6 * iscSpan(intro, 0.8, 1) * (1 - iscSpan(p, 0.01, 0.05)))
      const settled = intro >= 1 && (still || Math.abs(target - p) < 0.0005)
      if (!settled) {
        raf = requestAnimationFrame(frame)
      } else {
        p = target
        raf = 0
      }
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      scroller.removeEventListener("scroll", onScroll)
    }
  }, [captions, name, assets])

  const cap = (i: number) => (
    <p
      key={i}
      ref={(el) => { capRefs.current[i] = el }}
      className="isc-cap"
      style={{ visibility: "hidden" }}
    >
      <span className="isc-sr">{captions[i]}</span>
      <span className="isc-ghost" aria-hidden="true">{captions[i]}</span>
      <span aria-hidden="true">
        <span ref={(el) => { typedRefs.current[i] = el }} />
        <i className="isc-caret" />
      </span>
    </p>
  )

  return (
    <div
      ref={rootRef}
      className={"isc-root" + (className ? " " + className : "")}
      style={{
        height,
        background: PAPER,
        color: INK,
        ["--isc-paper" as string]: PAPER,
        ["--isc-ink" as string]: INK,
        ["--isc-ochre" as string]: OCHRE,
        ["--isc-red" as string]: RED,
        ["--isc-cream" as string]: CREAM,
        ["--isc-serif" as string]: SERIF,
        ["--isc-type" as string]: TYPE,
      }}
      data-audit-noscroll=""
    >
      <style>{ISC_CSS}</style>
      <div ref={scrollRef} className="isc-scroll" data-isc-scroller="">
        <div ref={trackRef} className="isc-track" style={{ height: "650%" }}>
          <div ref={stageRef} className="isc-stage" style={{ height }}>
            <div className="isc-grain" />

            <div ref={aRef} className="isc-panel" role="img" aria-label="Panel one: a cloaked traveller walks across a cracked plain under a black sky">
              <div className="isc-frame">
                <div className="isc-cam">
                  <img className="isc-img" src={assets + "panel-walk.webp"} alt="" style={{ maxWidth: "none", left: 0, top: 0 }} />
                </div>
                <h2 className="isc-title" aria-label={name}>
                  {Array.from(name).map((c, i) => (
                    <span key={i} className="isc-title-ch" aria-hidden="true" style={{ opacity: 0 }}>{c}</span>
                  ))}
                </h2>
              </div>
              <div className="isc-inset" data-isc-hand="" style={{ visibility: "hidden" }}>
                <img className="isc-img" src={assets + "inset-hand.webp"} alt="" style={{ maxWidth: "none", left: 0, top: 0 }} />
              </div>
              {cap(0)}
              {cap(1)}
            </div>

            <div ref={bRef} className="isc-panel" role="img" aria-label="Panel two: the traveller looks up as the idea arrives" style={{ visibility: "hidden", zIndex: 8 }}>
              <div className="isc-frame" style={{ background: PAPER }}>
                <div className="isc-cam">
                  <img className="isc-img" src={assets + "panel-face.webp"} alt="" style={{ maxWidth: "none", left: 0, top: 0 }} />
                </div>
              </div>
              {cap(2)}
              {cap(3)}
            </div>

            <div ref={cRef} className="isc-panel" role="img" aria-label="Panel three: the traveller climbs stone steps toward a monolith with a red disc, under a full moon" style={{ visibility: "hidden", zIndex: 9 }}>
              <div className="isc-frame">
                <div className="isc-cam">
                  <img className="isc-img" data-isc-moon="" src={assets + "moon.webp"} alt="" style={{ maxWidth: "none", left: 0, top: 0 }} />
                  <img className="isc-img" data-isc-steps="" src={assets + "panel-steps.webp"} alt="" style={{ maxWidth: "none", left: 0, top: 0 }} />
                </div>
              </div>
              <div className="isc-inset" data-isc-boot="" style={{ visibility: "hidden" }}>
                <img className="isc-img" src={assets + "inset-boot.webp"} alt="" style={{ maxWidth: "none", left: 0, top: 0 }} />
              </div>
              {cap(4)}
              {cap(5)}
            </div>

            <div ref={discRef} className="isc-disc" style={{ visibility: "hidden" }} />
            <p ref={outroRef} className="isc-outro" style={{ visibility: "hidden" }}>
              <span className="isc-outro-t">{outro}</span>
              <span className="isc-outro-s">{name} &middot; Campus Lost &amp; Found AI</span>
            </p>

            <nav className="isc-nav" aria-label="Main">
              <span ref={chRef} className="isc-ch" style={{ color: "var(--isc-ink-ui)" }}>Ch. I / III</span>
              <a className="isc-cta" href={cta.href}>{cta.label}</a>
            </nav>
            <span ref={hintRef} className="isc-hint" aria-hidden="true" style={{ opacity: 0 }}>scroll to read</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default InkwellScrollComic
