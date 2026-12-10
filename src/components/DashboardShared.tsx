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
    <header className="sticky top-0 z-30 border-b border-white/10 bg-black/80 px-4 py-3 backdrop-blur-xl lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 shadow-lg ${iconBgClass}`}>
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-tight text-white">CaseTrace</span>
              <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${badgeBgClass}`}>
                {badgeText}
              </span>
            </div>
            <p className="text-xs font-medium text-gray-400">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {actions}
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#121215] px-2.5 py-1">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-b from-[#6b7ef9] to-[#4c60ef] font-mono text-[10px] font-bold text-white">
              {user?.avatarInitials}
            </div>
            <span className="hidden text-xs font-semibold text-gray-200 sm:inline">{user?.name}</span>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Switch Account or Sign Out"
              title="Switch Account / Sign Out"
              className="rounded-lg p-1 text-gray-400 transition hover:bg-white/10 hover:text-white"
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
  valueClass = 'text-white'
}: {
  label: string;
  value: number | string;
  valueClass?: string;
}) {
  return (
    <div className="obsidian-card rounded-2xl p-4 transition hover:border-white/25">
      <div className="text-xs font-semibold text-gray-400">{label}</div>
      <div className={`mt-1 font-mono text-2xl font-bold ${valueClass}`}>{value}</div>
    </div>
  );
}

export function ItemSummaryCard({
  item,
  idClass = 'text-[#78b8f9]',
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
    <div className="obsidian-card flex gap-3 rounded-2xl p-3.5 transition hover:border-white/25">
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
          className="h-16 w-20 shrink-0 rounded-xl border border-white/12 bg-[#09090d] object-cover"
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className={`font-mono text-[10px] font-bold ${idClass}`}>{item.id}</span>
          <span className="text-[11px] font-medium text-gray-400">{item.zone}</span>
        </div>
        <div className="truncate text-sm font-bold text-white">{item.title}</div>
        <p className="mt-0.5 line-clamp-2 text-xs text-gray-400">
          {subtitle || item.description}
        </p>
      </div>
    </div>
  );
}
