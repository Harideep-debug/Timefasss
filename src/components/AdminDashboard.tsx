'use client';

import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Plus,
  Scan,
  Search,
  CheckCircle2,
  KeyRound,
  RotateCcw,
  Terminal,
  PackageCheck,
  Layers,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useCampusStore } from './CampusStoreProvider';
import { ConfidenceRing, PrivacyBlurImage, ToastBanner } from './MotionWidgets';
import { SubmitItemModal } from './SubmitItemModal';
import { DashboardTopBar, ItemSummaryCard, MetricCard } from './DashboardShared';

/**
 * Campus Security Desk / Admin dashboard in Obsidian Indigo theme with
 * interactive status filters, expandable AI signal inspector, and PIN handover controls.
 */
export function AdminDashboard() {
  const { user, signOut } = useAuth();
  const {
    items,
    matches,
    logs,
    toast,
    dismissToast,
    submitItem,
    runMatchScan,
    adminApproveMatch,
    adminConfirmHandover,
    resetDemoData
  } = useCampusStore();

  const [tab, setTab] = useState<'queue' | 'inventory' | 'logs'>('queue');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'ready' | 'done'>('all');
  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const itemsMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const lostItems = useMemo(() => items.filter((i) => i.type === 'lost'), [items]);
  const foundItems = useMemo(() => items.filter((i) => i.type === 'found'), [items]);
  const pendingCount = useMemo(
    () => matches.filter((m) => m.status !== 'verified_handoff').length,
    [matches]
  );
  const handedOverCount = useMemo(
    () => matches.filter((m) => Boolean(m.handedOverAt)).length,
    [matches]
  );

  const query = searchQuery.trim().toLowerCase();
  const filteredMatches = useMemo(
    () =>
      matches.filter((m) => {
        if (statusFilter === 'pending' && m.status === 'verified_handoff') return false;
        if (statusFilter === 'ready' && (m.status !== 'verified_handoff' || Boolean(m.handedOverAt))) return false;
        if (statusFilter === 'done' && !m.handedOverAt) return false;
        if (!query) return true;
        const lost = itemsMap.get(m.lostItemId);
        const found = itemsMap.get(m.foundItemId);
        return `${m.id} ${lost?.title || ''} ${found?.title || ''} ${found?.zone || ''} ${m.handoffPass?.pin || ''}`
          .toLowerCase()
          .includes(query);
      }),
    [matches, itemsMap, statusFilter, query]
  );

  return (
    <div className="relative min-h-screen bg-black text-obsidian-text">
      <div className="pointer-events-none fixed left-1/2 top-[-280px] -ml-[420px] h-[640px] w-[840px] rounded-full bg-[conic-gradient(from_0deg,#78b8f9,#5667ff,#4d2ff9,#78b8f9)] opacity-[0.14] blur-[150px]" />

      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-[#78b8f9] focus:bg-[#121215] focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>

      <DashboardTopBar
        icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
        iconBgClass="bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
        badgeText="ADMIN & SECURITY DESK"
        badgeBgClass="border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
        subtitle={`Officer ${user?.name} — Manage found inventory, approve claims & confirm PIN handovers`}
        user={user}
        onSignOut={signOut}
        actions={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="obsidian-btn-primary flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Log Found Item
            </button>
            <button
              type="button"
              onClick={() => runMatchScan()}
              className="obsidian-btn-secondary flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#78b8f9]"
            >
              <Scan className="h-3.5 w-3.5" aria-hidden="true" />
              Run AI Match Scan
            </button>
            <button
              type="button"
              onClick={() => resetDemoData()}
              aria-label="Reset Demo Data"
              title="Reset Demo Data"
              className="obsidian-btn-secondary flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </>
        }
      />

      <main id="admin-main" className="relative z-10 mx-auto max-w-7xl space-y-5 p-4 lg:p-8">
        <section aria-label="Admin Desk Metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <MetricCard label="Student Lost Reports" value={lostItems.length} />
          <MetricCard label="Found Desk Inventory" value={foundItems.length} valueClass="text-[#78b8f9]" />
          <MetricCard label="Awaiting Verification" value={pendingCount} valueClass="text-amber-400" />
          <MetricCard label="Completed Handovers" value={handedOverCount} valueClass="text-emerald-400" />
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Admin Sections">
            <button
              type="button"
              role="tab"
              id="tab-admin-queue"
              aria-controls="panel-admin-content"
              aria-selected={tab === 'queue'}
              onClick={() => setTab('queue')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === 'queue'
                  ? 'bg-gradient-to-b from-[#6b7ef9] to-[#4c60ef] text-white shadow'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Match Queue &amp; Handovers ({matches.length})
            </button>
            <button
              type="button"
              role="tab"
              id="tab-admin-inventory"
              aria-controls="panel-admin-content"
              aria-selected={tab === 'inventory'}
              onClick={() => setTab('inventory')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === 'inventory'
                  ? 'bg-gradient-to-b from-[#6b7ef9] to-[#4c60ef] text-white shadow'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Desk Inventory ({items.length})
            </button>
            <button
              type="button"
              role="tab"
              id="tab-admin-logs"
              aria-controls="panel-admin-content"
              aria-selected={tab === 'logs'}
              onClick={() => setTab('logs')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === 'logs'
                  ? 'bg-gradient-to-b from-[#6b7ef9] to-[#4c60ef] text-white shadow'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              AI Agent Log ({logs.length})
            </button>
          </div>

          <label className="relative block">
            <span className="sr-only">Search items, zones, or PINs</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item, zone, or PIN..."
              aria-label="Search item, zone, or PIN"
              className="w-52 rounded-xl border border-white/15 bg-[#121215] py-1.5 pl-8 pr-3 text-xs font-medium text-white placeholder-gray-500 outline-none focus:border-[#78b8f9] sm:w-64"
            />
          </label>
        </div>

        <div id="panel-admin-content" role="tabpanel" aria-labelledby={`tab-admin-${tab}`}>
          {tab === 'queue' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter queue status">
                {[
                  { id: 'all', label: 'All Cases' },
                  { id: 'pending', label: 'Awaiting Verification' },
                  { id: 'ready', label: 'Ready for Pickup' },
                  { id: 'done', label: 'Completed' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id as 'all' | 'pending' | 'ready' | 'done')}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                      statusFilter === f.id
                        ? 'border-[#78b8f9]/60 bg-[#5667ff]/25 text-white'
                        : 'border-white/10 bg-[#121215] text-gray-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredMatches.map((match) => {
                const lost = itemsMap.get(match.lostItemId);
                const found = itemsMap.get(match.foundItemId);
                if (!lost || !found) return null;
                const isVerified = match.status === 'verified_handoff';
                const isDone = Boolean(match.handedOverAt);
                const isExpanded = expandedMatchId === match.id;

                return (
                  <div key={match.id} className="obsidian-card rounded-2xl p-4 transition hover:border-white/25">
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                      <div className="flex items-center gap-4 min-w-0">
                        <ConfidenceRing score={match.overallConfidence} size={54} />
                        <PrivacyBlurImage
                          src={found.imageUrl}
                          alt={found.title}
                          protectedMode={false}
                          className="h-16 w-20 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-[#5667ff]/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#78b8f9]">
                              {match.id}
                            </span>
                            <span className="text-xs font-medium text-gray-400">
                              {found.zone} · {match.timeDeltaLabel}
                            </span>
                          </div>
                          <div className="mt-1 truncate text-sm font-bold text-white">{found.title}</div>
                          <div className="text-xs text-gray-400">
                            Claimant: <strong className="text-gray-200">{lost.reporterName}</strong> ({lost.id})
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setExpandedMatchId(isExpanded ? null : match.id)}
                          className="obsidian-btn-secondary flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold"
                        >
                          Details
                          {isExpanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
                        </button>

                        {match.handoffPass && (
                          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#09090d] px-3 py-1.5">
                            <KeyRound className="h-3.5 w-3.5 text-[#78b8f9]" aria-hidden="true" />
                            <span className="text-[11px] font-medium text-gray-400">PIN:</span>
                            <span className="font-mono text-sm font-bold tracking-wider text-white">
                              {match.handoffPass.pin}
                            </span>
                          </div>
                        )}

                        {isDone ? (
                          <span className="flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-300">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            Handover Complete
                          </span>
                        ) : isVerified ? (
                          <button
                            type="button"
                            onClick={() => adminConfirmHandover(match.id)}
                            className="flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/25 px-4 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/35"
                          >
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            Confirm Handover
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => adminApproveMatch(match.id)}
                            className="obsidian-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                          >
                            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                            Approve &amp; Issue PIN
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 grid gap-3 border-t border-white/10 pt-3 text-xs text-gray-300 sm:grid-cols-2">
                        <div>
                          <span className="font-mono text-[10px] font-bold uppercase text-[#78b8f9]">
                            AI Match Reasoning
                          </span>
                          <p className="mt-1 text-gray-300">{match.reasoning}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                          <div className="rounded-lg bg-[#09090d] p-2">Visual: {match.breakdown.visualScore}%</div>
                          <div className="rounded-lg bg-[#09090d] p-2">Location: {match.breakdown.locationScore}%</div>
                          <div className="rounded-lg bg-[#09090d] p-2">Time: {match.breakdown.timestampScore}%</div>
                          <div className="rounded-lg bg-[#09090d] p-2">Keywords: {match.breakdown.descriptionScore}%</div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'inventory' && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#78b8f9]">
                  Found at Campus ({foundItems.length})
                </h2>
                {foundItems.map((item) => (
                  <ItemSummaryCard key={item.id} item={item} />
                ))}
              </div>

              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Student Lost Reports ({lostItems.length})
                </h2>
                {lostItems.map((item) => (
                  <ItemSummaryCard
                    key={item.id}
                    item={item}
                    idClass="text-amber-300"
                    subtitle={`By ${item.reporterName}`}
                  />
                ))}
              </div>
            </div>
          )}

          {tab === 'logs' && (
            <div className="space-y-2.5">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="obsidian-card flex flex-wrap items-center justify-between gap-2 rounded-xl p-3.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="rounded border border-[#78b8f9]/40 bg-[#5667ff]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#78b8f9]">
                      {log.agent}
                    </span>
                    <span className="font-medium text-gray-200">{log.message}</span>
                  </div>
                  <span className="font-mono text-[10px] font-medium text-gray-500">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <SubmitItemModal
        open={modalOpen}
        defaultType="found"
        onClose={() => setModalOpen(false)}
        onSubmit={async (payload) => {
          await submitItem(payload);
        }}
      />

      <ToastBanner message={toast} onDismiss={dismissToast} />
    </div>
  );
}
