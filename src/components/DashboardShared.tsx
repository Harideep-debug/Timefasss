'use client';

import React, { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, Contrast, LogOut, Menu, X } from 'lucide-react';
import { CaseItem, UserSession } from '@/lib/types';
import { PrivacyBlurImage } from './MotionWidgets';
import LiquidGlassExpandableSidebar, {
  type GlassNavGroup,
  type GlassNavItem
} from './ui/liquid-glass-expandable-sidebar';

const LazyFloatPool = dynamic(() => import('./ui/lazy-float-pool'), { ssr: false });

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
}

export interface SidebarActionItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

const VOLTY_GLASS_HOST_VARS = {
  '--color-card': '#fffdf8',
  '--color-card-foreground': '#23252d',
  '--color-foreground': '#23252d',
  '--color-primary': '#ff6b4b',
  '--color-primary-foreground': '#fffdf8',
  '--color-border': 'rgba(35, 37, 45, 0.25)',
  '--color-ring': '#ff6b4b',
  '--color-glass-highlight': '#fffdf8',
  '--color-glass-shadow': '#23252d'
} as CSSProperties;

/**
 * Full-height Volty-themed Sidebar Shell powered by LiquidGlassExpandableSidebar.
 * Supports smooth GSAP Flip collapse/expand, searchable grouped nav, and mobile drawer.
 */
export function DashboardSidebarShell({
  brandIcon,
  roleLabel,
  navItems,
  activeNavId,
  onSelectNav,
  quickActions = [],
  user,
  onSignOut,
  topBarRight,
  mainId,
  children
}: {
  brandIcon: React.ReactNode;
  brandIconBgClass?: string;
  roleLabel: string;
  roleBadgeClass?: string;
  navItems: SidebarNavItem[];
  activeNavId: string;
  onSelectNav: (id: string) => void;
  quickActions?: SidebarActionItem[];
  user: UserSession | null;
  onSignOut: () => void;
  topBarRight?: React.ReactNode;
  mainId: string;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [highContrast, setHighContrast] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem('casetrace_a11y_contrast') === '1') {
        setHighContrast(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleHighContrast = () => {
    setHighContrast((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('casetrace_a11y_contrast', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        const searchEl = document.querySelector<HTMLInputElement>('input[type="search"]');
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
          searchEl.select();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const groups: GlassNavGroup[] = useMemo(() => {
    const workspaceGroup: GlassNavGroup = {
      label: 'Workspace',
      items: navItems.map((item) => ({
        id: item.id,
        label: item.label,
        href: `#${item.id}`,
        icon: item.icon,
        badge: item.badge !== undefined && Number(item.badge) > 0 ? `${item.badge} items` : undefined
      }))
    };

    const actionsGroup: GlassNavGroup = {
      label: 'Quick Actions',
      items: quickActions.map((act) => ({
        id: act.id,
        label: act.label,
        href: `#action-${act.id}`,
        icon: act.icon
      }))
    };

    return quickActions.length > 0 ? [workspaceGroup, actionsGroup] : [workspaceGroup];
  }, [navItems, quickActions]);

  const actionMap = useMemo(
    () => new Map(quickActions.map((a) => [a.id, a.onClick])),
    [quickActions]
  );

  const handleNavigate = (item: GlassNavItem, event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (item.id === 'account-signout') {
      onSignOut();
      return;
    }
    const actionHandler = actionMap.get(item.id);
    if (actionHandler) {
      actionHandler();
      setMobileOpen(false);
      return;
    }
    onSelectNav(item.id);
    setMobileOpen(false);
  };

  const renderGlassSidebar = () => (
    <div style={VOLTY_GLASS_HOST_VARS} className="h-full">
      <LiquidGlassExpandableSidebar
        groups={groups}
        activeId={activeNavId}
        brand="CaseTrace"
        brandDetail={roleLabel}
        brandIcon={brandIcon}
        account={{
          id: 'account-signout',
          name: user?.name || 'Campus User',
          detail: `${user?.badgeId || 'SESSION'} · Sign out`,
          initials: user?.avatarInitials || 'CT',
          href: '#signout'
        }}
        accent="#ff6b4b"
        selectionLight={1.0}
        glass={{
          tint: '#fffdf8',
          blur: 16,
          opacity: 0.24,
          saturation: 1.45,
          edge: 0.95,
          distortion: 18
        }}
        onNavigate={handleNavigate}
      />
    </div>
  );

  return (
    <div
      data-a11y-contrast={highContrast ? 'true' : 'false'}
      className="relative isolate flex min-h-screen text-volty-ink"
    >
      {/* Live WebGL LazyFloatPool Dashboard Background (paused in High-Contrast A11y mode) */}
      <div
        className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${
          highContrast ? 'bg-volty-paper' : ''
        }`}
        aria-hidden="true"
      >
        {!highContrast && (
          <>
            <LazyFloatPool height="100vh" resolution={256} interactive={false} />
            <div className="absolute inset-0 bg-volty-paper/30" />
          </>
        )}
      </div>

      <a
        href={`#${mainId}`}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border-2 focus:border-volty-ink focus:bg-volty-yellow focus:px-3 focus:py-2 focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>

      {/* Desktop Floating Liquid Glass Expandable Sidebar */}
      <aside className="relative z-10 hidden shrink-0 p-3 lg:sticky lg:top-0 lg:block lg:h-screen">
        {renderGlassSidebar()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-volty-ink/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex h-full flex-col p-3">
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
              className="volty-btn mb-2 self-end rounded-xl bg-volty-shell p-1.5 text-volty-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            {renderGlassSidebar()}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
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

          <div className="flex items-center gap-2">
            {topBarRight}
            <button
              type="button"
              onClick={toggleHighContrast}
              aria-pressed={highContrast}
              aria-label="Toggle high contrast and pause background motion"
              title="High Contrast & Pause Motion (/ to search)"
              className={`volty-btn flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-extrabold ${
                highContrast
                  ? 'bg-volty-yellow text-volty-ink'
                  : 'bg-volty-paper text-volty-ink hover:bg-volty-yellow'
              }`}
            >
              <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">{highContrast ? 'Calm UI: ON' : 'Calm UI'}</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Switch Account or Sign Out"
              title="Switch Account / Sign Out"
              className="volty-btn flex items-center gap-1.5 rounded-xl bg-volty-paper px-3 py-1.5 text-xs font-extrabold text-volty-ink hover:bg-volty-accent hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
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
