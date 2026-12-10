export const PAPER = "#efe8da"
export const INK = "#0b0a09"
export const OCHRE = "#a07b41"
export const RED = "#711a11"
export const CREAM = "#f6ecd6"

export const FONT_HREF = "https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=Special+Elite&display=swap"
export const SERIF = '"IM Fell English", "Iowan Old Style", Georgia, serif'
export const TYPE = '"Special Elite", "Courier New", Courier, monospace'
export const IMG = "/comic/"

export const DEFAULT_CAPTIONS = [
  "Chapter I. Every project starts the same way: a blank page and bad weather.",
  "So I pick up the pencil and start walking.",
  "Then the idea turns up, usually from the side.",
  "I'm Kedhar. I design and build interfaces for Client 1, Client 2 and Client 3.",
  "Step by step, the work gets made. Mostly at night.",
  "Until one small red dot of an idea is all you can see.",
]

/* Image sizes and the points the camera cares about, in image fractions. */
export const WALK = { w: 1536, h: 1024, fx: 0.52, fy: 0.72 }
export const FACE = { w: 1024, h: 1536, fx: 0.6, fy: 0.34 }
export const STEPS = { w: 1536, h: 1024, fx: 0.5, fy: 0.62 }
/* in panel 3: the moon layer's box, and the red disc (centre and radius) */
export const MOON = { x: 596 / 1536, y: 19 / 1024, s: 341 / 1536 }
export const DISC = { x: 765.3 / 1536, y: 440.8 / 1024, r: 56 / 1536 }

// #region timeline
export const iscClamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** 0 before a, 1 after b, linear between. */
export const iscSpan = (p: number, a: number, b: number) => iscClamp((p - a) / (b - a))
export const iscEaseOut = (t: number) => 1 - Math.pow(1 - t, 3)
export const iscEaseInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const iscLerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Frame-rate independent smoothing factor for a time constant tau (s). */
export const iscDamp = (dt: number, tau: number) => 1 - Math.exp(-dt / tau)
/** How many characters of a caption are typed at progress t. */
export const iscTyped = (len: number, t: number) => Math.round(len * iscClamp(t))

/** Scroll beats, as fractions of the track. Exits finish before the next entrance. */
export const ISC_BEATS = {
  pullBack: [0, 0.1],
  cap: [[0, 0.05], [0.19, 0.25], [0.42, 0.47], [0.47, 0.53], [0.68, 0.73], [0.75, 0.8]],
  handIn: [0.07, 0.13],
  faceIn: [0.14, 0.2],
  aOut: [0.28, 0.38],
  faceGrow: [0.3, 0.42],
  bOut: [0.55, 0.61],
  cIn: [0.6, 0.68],
  moonRise: [0.61, 0.74],
  bootIn: [0.71, 0.77],
  push: [0.8, 0.93],
  flood: [0.88, 0.95],
  outro: [0.94, 0.995],
} as const

/**
 * Camera: where an image of size (iw, ih) sits inside a frame (fw, fh) when it covers
 * the frame at zoom z, with its focal point (fx, fy) as near the frame's centre as the
 * edges allow. Returns the image's box in frame pixels: it is laid out at that size,
 * never scaled up with a transform.
 */
export function iscCover(iw: number, ih: number, fw: number, fh: number, z: number, fx: number, fy: number) {
  const s = Math.max(fw / iw, fh / ih) * z
  const w = iw * s, h = ih * s
  const x = iscClamp(fw / 2 - fx * w, fw - w, 0)
  const y = iscClamp(fh / 2 - fy * h, fh - h, 0)
  return { x, y, w, h }
}
// #endregion

export const ISC_CSS = `
.isc-root { position: relative; width: 100%; overflow: hidden; font-family: var(--isc-type); }
.isc-root *, .isc-root *::before, .isc-root *::after { box-sizing: border-box; }
.isc-scroll { position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; scrollbar-width: none; }
.isc-scroll::-webkit-scrollbar { display: none; }
.isc-track { position: relative; width: 100%; }
.isc-stage { position: sticky; top: 0; width: 100%; overflow: hidden; perspective: 1400px; }
.isc-grain { position: absolute; inset: 0; pointer-events: none; opacity: 0.5; background-image: radial-gradient(rgba(60,40,10,0.06) 1px, transparent 1px); background-size: 3px 3px; }
.isc-nav { position: absolute; left: 0; right: 0; top: 0; height: 64px; display: flex; align-items: center; justify-content: flex-end; gap: 18px; padding: 0 var(--isc-g); z-index: 60; }
.isc-ch { font-size: 12px; letter-spacing: 0.08em; color: var(--isc-ink); opacity: 0.7; transition: color 0.5s; }
.isc-cta { display: inline-flex; align-items: center; gap: 10px; height: 38px; padding: 0 18px; border: 1.5px solid var(--isc-ink); background: var(--isc-ink); color: var(--isc-paper); font-family: var(--isc-type); font-size: 14px; text-decoration: none; border-radius: 2px; box-shadow: 3px 3px 0 rgba(11,10,9,0.25); transition: transform 0.35s cubic-bezier(.2,.8,.2,1), box-shadow 0.35s cubic-bezier(.2,.8,.2,1); }
.isc-cta:hover, .isc-cta:focus-visible { transform: translate(-1px,-1px); box-shadow: 5px 5px 0 rgba(11,10,9,0.3); }
.isc-cta:focus-visible { outline: 2px solid var(--isc-ochre); outline-offset: 3px; }
.isc-panel { position: absolute; left: 0; top: 0; transform-origin: 50% 0%; }
.isc-frame { position: absolute; inset: 0; overflow: hidden; background: var(--isc-ink); border: 2.5px solid var(--isc-ink); box-shadow: 0 1px 0 rgba(0,0,0,0.04), 0 18px 40px -24px rgba(40,25,5,0.35); }
.isc-cam { position: absolute; left: 0; top: 0; }
.isc-img { position: absolute; display: block; max-width: none; user-select: none; -webkit-user-drag: none; pointer-events: none; }
.isc-inset { position: absolute; left: 0; top: 0; overflow: hidden; background: var(--isc-paper); border: 2.5px solid var(--isc-ink); box-shadow: 6px 6px 0 rgba(11,10,9,0.18); z-index: 4; }
.isc-cap { position: absolute; left: 0; top: 0; z-index: 6; display: grid; margin: 0; padding: 9px 12px 10px; background: var(--isc-cream); border: 1.5px solid var(--isc-ink); color: var(--isc-ink); font-size: var(--isc-cap-fs); line-height: 1.45; box-shadow: 3px 3px 0 rgba(11,10,9,0.15); }
.isc-cap > span { grid-area: 1 / 1; }
.isc-cap .isc-ghost { visibility: hidden; }
.isc-caret { display: inline-block; width: 0.55em; height: 1em; margin-left: 1px; vertical-align: -0.12em; background: var(--isc-ink); animation: isc-blink 0.9s steps(1) infinite; }
@keyframes isc-blink { 50% { opacity: 0; } }
.isc-title { position: absolute; left: 0; top: 0; z-index: 5; margin: 0; font-family: var(--isc-serif); font-style: italic; font-weight: 400; line-height: 0.9; letter-spacing: -0.01em; color: var(--isc-cream); white-space: nowrap; }
.isc-title-ch { display: inline-block; }
.isc-disc { position: absolute; left: 0; top: 0; border-radius: 50%; background: var(--isc-red); z-index: 40; pointer-events: none; }
.isc-outro { position: absolute; left: 0; right: 0; z-index: 50; margin: 0; padding: 0 var(--isc-g); text-align: center; color: var(--isc-cream); }
.isc-outro-t { display: block; font-family: var(--isc-serif); font-style: italic; font-weight: 400; line-height: 1.02; letter-spacing: -0.01em; }
.isc-outro-s { display: block; margin-top: 18px; font-family: var(--isc-type); font-size: 14px; opacity: 0.8; }
.isc-hint { position: absolute; left: 50%; bottom: 14px; z-index: 30; transform: translateX(-50%); font-size: 12px; letter-spacing: 0.08em; color: var(--isc-ink); opacity: 0.6; }
.isc-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
@media (prefers-reduced-motion: reduce) { .isc-caret { animation: none; } .isc-cta { transition: none; } }
`

