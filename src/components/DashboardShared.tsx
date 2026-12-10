'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, LogOut } from 'lucide-react';
import { CaseItem, UserSession } from '@/lib/types';
import { PrivacyBlurImage } from './MotionWidgets';

export function DashboardTopBar({
  icon,
  iconBgClass,
  badgeText,
  badgeBgClass,
  subtitle,
  user,
  onSignOut,
  actions
}: {
  icon: React.ReactNode;
  iconBgClass: string;
  badgeText: string;
  badgeBgClass: string;
  subtitle: string;
  user: UserSession | null;
  onSignOut: () => void;
  actions: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-volty-ink bg-volty-shell/95 px-4 py-3 backdrop-blur-md lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 border-volty-ink shadow-ink-sm ${iconBgClass}`}>
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight">CaseTrace</span>
              <span className={`rounded-md border border-volty-ink px-2 py-0.5 font-mono text-[10px] font-extrabold ${badgeBgClass}`}>
                {badgeText}
              </span>
            </div>
            <p className="text-xs font-medium text-volty-muted">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {actions}
          <div className="flex items-center gap-2 rounded-xl border-2 border-volty-ink bg-volty-paper px-2.5 py-1">
            <div className="flex h-6 w-6 items-center justify-center rounded-full border border-volty-ink bg-volty-yellow font-mono text-[10px] font-extrabold">
              {user?.avatarInitials}
            </div>
            <span className="hidden text-xs font-extrabold sm:inline">{user?.name}</span>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Switch Account or Sign Out"
              title="Switch Account / Sign Out"
              className="rounded-lg p-1 text-volty-ink hover:bg-volty-accent hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

/**
 * Volty-themed animated dashboard hero strip incorporating underline draw,
 * spinning orb backdrop, animated gradient border composer, and typing prompt.
 */
export function DashboardAnimatedBanner({
  headlinePrefix,
  headlineHighlight,
  subtext,
  promptPrefix,
  promptWords,
  onPromptSelect,
  ctaLabel,
  onCtaClick
}: {
  headlinePrefix: string;
  headlineHighlight: string;
  subtext: string;
  promptPrefix: string;
  promptWords: string[];
  onPromptSelect: (word: string) => void;
  ctaLabel: string;
  onCtaClick: () => void;
}) {
  const typingRef = useRef<HTMLElement>(null);
  const [currentWord, setCurrentWord] = useState(promptWords[0] || '');

  useEffect(() => {
    const output = typingRef.current;
    if (!output || promptWords.length === 0) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let ti = 0;
    let ci = promptWords[0].length;
    let deleting = false;
    output.textContent = promptWords[0];
    setCurrentWord(promptWords[0]);

    if (reducedMotion) return;

    const timer = setInterval(() => {
      const word = promptWords[ti];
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
          ti = (ti + 1) % promptWords.length;
          ci = 0;
          setCurrentWord(promptWords[ti]);
        }
      }
      output.textContent = word.slice(0, Math.max(0, Math.min(ci, word.length)));
    }, 75);

    return () => clearInterval(timer);
  }, [promptWords]);

  return (
    <section
      aria-label="Dashboard Quick Intelligence Banner"
      className="volty-card relative overflow-hidden rounded-2xl p-5 sm:p-6"
    >
      {/* Subtle ambient rotating Volty orb */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 animate-orb-spin rounded-full bg-[conic-gradient(from_0deg,#ff6b4b,#ffc53d,#2ec4b6,#ff6b4b)] opacity-25 blur-3xl"
      />

      <div className="relative z-10 grid items-center gap-5 lg:grid-cols-12">
        <div className="animate-rise lg:col-span-6">
          <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-volty-ink sm:text-3xl">
            {headlinePrefix}{' '}
            <span className="relative inline-block">
              {headlineHighlight}
              <svg
                viewBox="0 0 320 18"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute -bottom-2 left-0 h-3.5 w-full overflow-visible"
              >
                <defs>
                  <linearGradient id="volty-underline-grad" x1="0" x2="1">
                    <stop stopColor="#ff6b4b" />
                    <stop offset="0.5" stopColor="#ffc53d" />
                    <stop offset="1" stopColor="#2ec4b6" />
                  </linearGradient>
                </defs>
                <path
                  pathLength={1}
                  d="M4 12C85 3 210 3 316 11"
                  className="animate-underline-draw fill-none stroke-[4.5] [stroke:url(#volty-underline-grad)] [stroke-linecap:round] [stroke-dasharray:1] [stroke-dashoffset:1]"
                />
              </svg>
            </span>
          </h1>
          <p className="mt-3 text-xs font-medium leading-relaxed text-volty-muted sm:text-sm">
            {subtext}
          </p>
        </div>

        {/* Animated Gradient Border Composer + Sweep CTA */}
        <div className="animate-rise lg:col-span-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 rounded-2xl bg-volty-shell p-2.5 pl-4 shadow-ink-sm">
            <div className="pointer-events-none absolute -inset-px rounded-[17px] border-gradient-animated" />
            <div className="relative flex items-center justify-between gap-2">
              <div className="min-w-0 truncate text-xs font-semibold text-volty-muted sm:text-sm">
                {promptPrefix}{' '}
                <strong ref={typingRef} className="font-extrabold text-volty-ink">
                  {promptWords[0]}
                </strong>
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-block h-4 w-0.5 animate-caret-blink bg-volty-accent align-[-2px]"
                />
              </div>
              <button
                type="button"
                onClick={() => onPromptSelect(currentWord)}
                className="volty-btn inline-flex shrink-0 items-center gap-1 rounded-xl bg-volty-yellow px-3 py-1.5 text-xs font-extrabold text-volty-ink"
              >
                Filter <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onCtaClick}
            className="volty-btn group relative inline-flex shrink-0 items-center justify-center gap-2 overflow-hidden rounded-xl bg-volty-accent px-4 py-3 text-xs font-extrabold text-white"
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 -left-[60%] w-[40%] skew-x-[-20deg] animate-button-sweep bg-gradient-to-r from-transparent via-white/45 to-transparent"
            />
            <span className="relative">{ctaLabel}</span>
            <ArrowRight className="relative h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

export function MetricCard({
  label,
  value,
  valueClass = 'text-volty-ink'
}: {
  label: string;
  value: number | string;
  valueClass?: string;
}) {
  return (
    <div className="volty-card animate-rise rounded-2xl p-4">
      <div className="text-xs font-bold text-volty-muted">{label}</div>
      <div className={`mt-1 font-mono text-2xl font-extrabold ${valueClass}`}>{value}</div>
    </div>
  );
}

export function ItemSummaryCard({
  item,
  idClass = 'text-volty-ink',
  protectedMode = false,
  unblurred = false,
  subtitle
}: {
  item: CaseItem;
  idClass?: string;
  protectedMode?: boolean;
  unblurred?: boolean;
  subtitle?: string;
}) {
  return (
    <div className="flex gap-3 rounded-2xl border-2 border-volty-ink bg-volty-shell p-3.5 shadow-ink-sm">
      {protectedMode ? (
        <PrivacyBlurImage
          src={item.imageUrl}
          alt={item.title}
          protectedMode
          unblurred={unblurred}
          className="h-16 w-20 shrink-0"
        />
      ) : (
        <img
          src={item.imageUrl}
          alt={item.title}
          className="h-16 w-20 shrink-0 rounded-xl border-2 border-volty-ink object-cover"
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className={`font-mono text-[10px] font-bold ${idClass}`}>{item.id}</span>
          <span className="text-[11px] font-bold text-volty-muted">{item.zone}</span>
        </div>
        <div className="truncate text-sm font-extrabold">{item.title}</div>
        <p className="mt-0.5 line-clamp-2 text-xs font-medium text-volty-muted">
          {subtitle || item.description}
        </p>
      </div>
    </div>
  );
}
