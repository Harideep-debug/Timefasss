'use client';

import React from 'react';
import { LogOut } from 'lucide-react';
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
    <div className="volty-card rounded-2xl p-4">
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
