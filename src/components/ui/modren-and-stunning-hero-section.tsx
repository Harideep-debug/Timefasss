'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Play, Radar, ShieldCheck } from 'lucide-react';

const PEEPS = [
  '381d6479-f5b5-49ca-82f3-474c87c62996',
  '9df39fca-20db-4273-bf7e-488d04a13321',
  '3c8ee64a-67b3-4a2c-84d5-c665c725e7c5',
  '3ccafa92-f479-4885-a6fb-0af92993b7f6',
  '735686b6-9bd5-4ab1-9fe6-59c50b5e2eb0',
  '3f775475-8920-4f55-b7c1-16bf192a0b1f',
  'b56ceaf5-7fb3-40a2-bb1a-d41c547c71ca',
  '4bd0452d-b321-4488-b57a-0c52dc73ceb1',
  '5d3553c5-a46f-4238-bcb5-02ff60b0f907',
  '6669baf9-e6d8-476b-abd4-e3d52517aee8',
  '2a2fffcb-9e4e-4610-a2ec-c2c334e29001',
  '742a5c0b-c77f-4ab3-96eb-dbca387f5ff8',
  'da0b3073-d6fd-46d2-a1f6-747fbfedf2b1',
  'd9738cd5-9685-47c4-9eab-e004c4d83776',
  '706557e0-8408-4b07-bcab-2968cf4c493e'
].map((id) => `https://floo.design/api/a/${id}.svg`);

interface PersonSprite {
  wrapper: HTMLDivElement;
  element: HTMLDivElement;
  image: HTMLImageElement;
  t: number;
  dir: number;
  speed: number;
  x: number;
  depth: number;
}

export interface ModernHeroProps {
  onQuickStudentDemo?: () => void;
  onQuickOfficerDemo?: () => void;
}

/**
 * Modern glowing Obsidian & Electric Indigo hero section with animated walking
 * campus crowd, rotating gradient composer, and interactive CaseTrace actions.
 */
export const Component = ({ onQuickStudentDemo, onQuickOfficerDemo }: ModernHeroProps) => {
  const crowdRef = useRef<HTMLDivElement>(null);
  const thingRef = useRef<HTMLElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(media.matches);

    const updateMotion = () => setReducedMotion(media.matches);
    media.addEventListener('change', updateMotion);
    return () => media.removeEventListener('change', updateMotion);
  }, []);

  useEffect(() => {
    const crowd = crowdRef.current;
    const output = thingRef.current;
    if (!crowd || !output) return;

    const things = [
      'Sony earbuds in Central Library',
      'MacBook sleeve in Innovation Lab',
      'Campus ID near Main Cafeteria',
      'Hydro Flask at Sports Complex',
      'Dorm keys with LAB-4 tag',
      'Leather wallet in Block-C'
    ];

    let ti = 0;
    let ci = things[0].length;
    let deleting = false;
    output.textContent = things[0];

    let typingInterval: ReturnType<typeof setInterval> | undefined;
    if (!reducedMotion) {
      typingInterval = setInterval(() => {
        const word = things[ti];
        if (!deleting) {
          ci++;
          if (ci > word.length) {
            deleting = true;
            ci = word.length + 10;
          }
        } else {
          ci--;
          if (ci < 0) {
            deleting = false;
            ti = (ti + 1) % things.length;
            ci = 0;
          }
        }
        output.textContent = word.slice(0, Math.max(0, Math.min(ci, word.length)));
      }, 65);
    }

    const people: PersonSprite[] = [];
    let mx = 0;
    let tx = 0;
    let last = performance.now();
    let frame = 0;

    const place = (person: PersonSprite, anywhere = false) => {
      person.t = 31 + Math.random() * 54;
      const width = 146 + (person.t - 31.8) * 2.62;
      person.dir = Math.random() < 0.5 ? 1 : -1;
      person.speed = 108 / (9 + Math.random() * 27);
      person.x = anywhere ? -5 + Math.random() * 110 : person.dir > 0 ? -5 : 104;
      person.depth = (person.t - 31) / 54;

      person.wrapper.style.cssText = `
        top:${person.t.toFixed(2)}%;
        width:${width.toFixed(1)}px;
        height:${(width * 1.35).toFixed(1)}px;
        z-index:${Math.floor(person.t)};
      `;

      person.image.src = PEEPS[Math.floor(Math.random() * PEEPS.length)];
      person.image.style.filter = `blur(${Math.max(0.04, (78 - person.t) * 0.05).toFixed(2)}px)`;
      person.image.style.transform = `scaleX(${person.dir})`;
    };

    for (let i = 0; i < 42; i++) {
      const wrapper = document.createElement('div');
      wrapper.className = 'absolute left-0 will-change-transform';

      const element = document.createElement('div');
      element.className = 'h-full w-full will-change-transform [backface-visibility:hidden]';

      const img = document.createElement('img');
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      img.className = 'block h-full w-full';
      img.onerror = () => {
        img.style.opacity = '0';
      };

      element.appendChild(img);
      wrapper.appendChild(element);
      crowd.appendChild(wrapper);

      const person: PersonSprite = {
        wrapper,
        element,
        image: img,
        t: 40,
        dir: 1,
        speed: 5,
        x: 0,
        depth: 0.5
      };
      place(person, true);
      people.push(person);
    }

    const handlePointerMove = (event: PointerEvent) => {
      tx = event.clientX / window.innerWidth - 0.5;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      mx += (tx - mx) * 0.06;

      for (const person of people) {
        if (!reducedMotion) {
          person.x += person.dir * person.speed * dt;
          if (person.x > 104 || person.x < -6) {
            place(person);
          }
        }
        person.element.style.transform = `translate3d(calc(-50% + ${person.x.toFixed(2)}vw), -50%, 0)`;
        person.wrapper.style.transform = `translate3d(${(-mx * person.depth * 3).toFixed(2)}vw, 0, 0)`;
      }

      if (!reducedMotion) {
        frame = requestAnimationFrame(animate);
      }
    };

    if (!reducedMotion) {
      frame = requestAnimationFrame(animate);
    }

    return () => {
      if (typingInterval) clearInterval(typingInterval);
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', handlePointerMove);
      crowd.innerHTML = '';
    };
  }, [reducedMotion]);

  return (
    <div className="relative isolate min-h-screen w-full overflow-hidden bg-[#000] font-sans text-[#ededef] antialiased">
      {/* Background conic orb */}
      <div className="pointer-events-none absolute left-1/2 top-[-260px] -ml-[450px] h-[760px] w-[900px] animate-orb-spin rounded-full bg-[conic-gradient(from_0deg,#78b8f9,#5667ff,#4d2ff9,#78b8f9)] opacity-[0.28] blur-[150px]" />

      {/* Top Navigation */}
      <header className="absolute left-0 right-0 top-0 z-20 h-20">
        <div className="mx-auto flex h-full max-w-[1220px] items-center justify-between px-6">
          <a href="#" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-[#6b7ef9] to-[#4c60ef] text-white shadow-[0_0_20px_rgba(86,103,255,0.5)]">
              <Radar className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              CaseTrace
            </span>
          </a>

          <nav aria-label="Hero Navigation" className="hidden items-center gap-8 text-sm font-medium text-gray-400 md:flex">
            <a href="#login-section" className="transition-colors hover:text-white">Vision Scan</a>
            <a href="#login-section" className="transition-colors hover:text-white">4-Agent Matcher</a>
            <a href="#login-section" className="transition-colors hover:text-white">Privacy Shield</a>
            <a href="#login-section" className="transition-colors hover:text-white">Pickup PINs</a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="/signup"
              className="hidden h-[38px] items-center gap-2 rounded-lg border border-gray-700 px-4 text-sm font-medium text-gray-300 transition hover:border-gray-500 hover:bg-white/5 hover:text-white sm:flex"
            >
              Create Account
            </a>

            <a
              href="#login-section"
              className="inline-flex h-[38px] items-center rounded-lg bg-white px-4 text-sm font-semibold text-black transition hover:bg-gray-200"
            >
              Sign In
            </a>
          </div>
        </div>
      </header>

      {/* Hero Centerpiece */}
      <main className="relative z-[5] px-5 pb-28 pt-[116px] text-center">
        <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1 text-xs font-medium text-[#78b8f9] backdrop-blur-md">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Autonomous Campus Lost &amp; Found Intelligence
        </div>

        <h1 className="animate-rise text-[clamp(44px,6.2vw,80px)] font-bold leading-[1.0] tracking-[-0.04em] text-white">
          Recover what
          <br />
          <span className="relative inline-block">
            went missing.
            <svg
              viewBox="0 0 520 22"
              preserveAspectRatio="none"
              className="absolute -bottom-[14px] left-[-1%] h-[22px] w-[102%] overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="underline-gradient" x1="0" x2="1">
                  <stop stopColor="#78B8F9" />
                  <stop offset=".55" stopColor="#5667FF" />
                  <stop offset="1" stopColor="#4D2FF9" />
                </linearGradient>
              </defs>
              <path
                pathLength={1}
                d="M6 14C120 4 300 3 514 12"
                className="animate-underline-draw fill-none stroke-[5] [stroke:url(#underline-gradient)] [stroke-linecap:round] [stroke-dasharray:1] [stroke-dashoffset:1]"
              />
            </svg>
          </span>
        </h1>

        <p className="mx-auto mt-[32px] max-w-[700px] animate-rise text-[18px] leading-[1.6] text-gray-400">
          Four collaborative AI agents scan uploaded photos, match campus zones and timestamps,
          protect sensitive items behind a Privacy Blur Shield, and issue verified 6-digit Pickup PINs.
        </p>

        {/* Primary & Secondary CTAs */}
        <div className="mt-[30px] flex animate-rise flex-col justify-center gap-3 sm:flex-row sm:gap-4">
          <a
            href="#login-section"
            className="group relative inline-flex h-14 items-center justify-center gap-2.5 overflow-hidden rounded-xl bg-gradient-to-b from-[#6b7ef9] to-[#4c60ef] px-[32px] text-[16px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_0_0_1px_rgba(91,112,247,.6),0_16px_40px_-12px_rgba(91,112,247,.85)]"
          >
            <span className="absolute inset-y-0 -left-[60%] w-[40%] skew-x-[-20deg] animate-button-sweep bg-gradient-to-r from-transparent via-white/50 to-transparent" />
            <span className="relative">Enter Detective Desk</span>
            <ArrowRight className="relative h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </a>

          {onQuickStudentDemo && (
            <button
              type="button"
              onClick={onQuickStudentDemo}
              className="inline-flex h-14 items-center justify-center gap-2.5 rounded-xl border border-white/[0.14] bg-white/[0.04] px-[26px] text-[16px] font-bold text-white transition hover:bg-white/[0.09]"
            >
              <Play className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
              Try Student Demo
            </button>
          )}

          {onQuickOfficerDemo && (
            <button
              type="button"
              onClick={onQuickOfficerDemo}
              className="inline-flex h-14 items-center justify-center gap-2 rounded-xl border border-white/[0.14] bg-white/[0.04] px-[24px] text-[15px] font-semibold text-gray-200 transition hover:bg-white/[0.09]"
            >
              Admin Desk Demo
            </button>
          )}
        </div>

        {/* Live AI Search Composer */}
        <div className="relative mx-auto mt-[36px] w-full max-w-[660px] animate-rise">
          <div className="absolute -inset-x-[140px] -inset-y-[30px] -z-10 bg-[radial-gradient(closest-side,rgba(0,0,0,.85),transparent)]" />

          <h2 className="font-display text-2xl font-bold tracking-tight text-white">
            Snap a photo. Let the AI agents trace it.
          </h2>

          <p className="mb-4 mt-1.5 text-sm text-gray-400">
            Powered by Gemini 3.5 Flash Lite vision, embeddings, and privacy-first verification.
          </p>

          <div className="relative rounded-2xl bg-[#121215] p-3 pl-[18px] text-left shadow-[0_30px_60px_-20px_rgba(0,0,0,.95)]">
            <div className="pointer-events-none absolute -inset-px rounded-[17px] border-gradient-animated" />

            <div className="flex items-center gap-2.5">
              <div className="min-w-0 flex-1 truncate text-[16px] text-[#8e8e98]">
                Tracing{' '}
                <b ref={thingRef} id="thing" className="font-medium text-white">
                  Sony earbuds in Central Library
                </b>
                <i className="ml-0.5 inline-block h-[18px] w-0.5 animate-caret-blink bg-[#5b70f7] align-[-3px]" />
              </div>

              <a
                href="#login-section"
                className="inline-flex h-[42px] shrink-0 items-center gap-2 rounded-[10px] bg-white px-[18px] text-[14px] font-semibold text-black transition hover:bg-gray-200"
              >
                Start <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* Animated walking campus crowd */}
      <div
        ref={crowdRef}
        className="pointer-events-none absolute bottom-0 left-0 right-0 z-[3] h-[36vh] overflow-hidden opacity-85"
        aria-hidden="true"
      />
    </div>
  );
};

export default Component;
