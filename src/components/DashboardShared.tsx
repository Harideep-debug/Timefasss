'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, LogOut, Menu, X } from 'lucide-react';
import { CaseItem, UserSession } from '@/lib/types';
import { PrivacyBlurImage } from './MotionWidgets';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
}

/**
 * Full-height Volty-themed Sidebar Shell for Student and Admin dashboards.
 * Features a sticky left navigation sidebar on desktop and a slide-over drawer on mobile.
 */
export function DashboardSidebarShell({
  brandIcon,
  brandIconBgClass,
  roleLabel,
  roleBadgeClass,
  navItems,
  activeNavId,
  onSelectNav,
  sidebarActions,
  user,
  onSignOut,
  topBarRight,
  mainId,
  children
}: {
  brandIcon: React.ReactNode;
  brandIconBgClass: string;
  roleLabel: string;
  roleBadgeClass: string;
  navItems: SidebarNavItem[];
  activeNavId: string;
  onSelectNav: (id: string) => void;
  sidebarActions: React.ReactNode;
  user: UserSession | null;
  onSignOut: () => void;
  topBarRight?: React.ReactNode;
  mainId: string;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-volty-ink/15 pb-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-volty-ink shadow-ink-sm ${brandIconBgClass}`}
            >
              {brandIcon}
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-volty-ink">
                CaseTrace
              </div>
              <span
                className={`inline-block rounded border border-volty-ink px-1.5 py-0.5 font-mono text-[9px] font-extrabold ${roleBadgeClass}`}
              >
                {roleLabel}
              </span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg border-2 border-volty-ink p-1 text-volty-ink lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Dashboard Navigation" className="space-y-1.5">
          <div className="px-2 pb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-volty-muted">
            Workspace
          </div>
          {navItems.map((item) => {
            const isActive = item.id === activeNavId;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onSelectNav(item.id);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-xs font-extrabold transition ${
                  isActive
                    ? 'border-volty-ink bg-volty-yellow text-volty-ink shadow-ink-sm'
                    : 'border-transparent text-volty-muted hover:border-volty-ink/25 hover:bg-volty-paper hover:text-volty-ink'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="rounded-md border border-volty-ink bg-volty-shell px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-volty-ink">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Actions */}
        <div className="space-y-2 border-t-2 border-volty-ink/15 pt-4">
          <div className="px-2 font-mono text-[10px] font-bold uppercase tracking-wider text-volty-muted">
            Quick Actions
          </div>
          <div className="space-y-2">{sidebarActions}</div>
        </div>
      </div>

      {/* Bottom Profile & Switch Account */}
      <div className="mt-6 rounded-2xl border-2 border-volty-ink bg-volty-paper p-3 shadow-ink-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-volty-ink bg-volty-yellow font-mono text-xs font-extrabold text-volty-ink">
            {user?.avatarInitials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-extrabold text-volty-ink">{user?.name}</div>
            <div className="truncate font-mono text-[10px] font-bold text-volty-muted">
              {user?.badgeId}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="volty-btn mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-volty-shell px-3 py-1.5 text-xs font-extrabold text-volty-ink hover:bg-volty-accent hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Switch Account / Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen text-volty-ink">
      <a
        href={`#${mainId}`}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border-2 focus:border-volty-ink focus:bg-volty-yellow focus:px-3 focus:py-2 focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r-2 border-volty-ink bg-volty-shell lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-volty-ink/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 h-full w-72 max-w-[85vw] border-r-2 border-volty-ink bg-volty-shell shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Top Strip */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b-2 border-volty-ink bg-volty-shell/95 px-4 py-3 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="volty-btn flex h-9 w-9 items-center justify-center rounded-xl bg-volty-paper text-volty-ink lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="text-xs font-extrabold uppercase tracking-wider text-volty-muted">
              {navItems.find((n) => n.id === activeNavId)?.label || 'Dashboard'}
            </div>
          </div>

          {topBarRight && <div className="flex items-center gap-2">{topBarRight}</div>}
        </header>

        <main id={mainId} className="mx-auto w-full max-w-6xl flex-1 space-y-5 p-4 lg:p-8">
          {children}
        </main>
      </div>
    </div>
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
