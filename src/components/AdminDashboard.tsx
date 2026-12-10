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
  Layers
} from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useCampusStore } from './CampusStoreProvider';
import { ConfidenceRing, PrivacyBlurImage, ToastBanner } from './MotionWidgets';
import { SubmitItemModal } from './SubmitItemModal';
import {
  DashboardAnimatedBanner,
  DashboardSidebarShell,
  ItemSummaryCard,
  MetricCard,
  SidebarNavItem
} from './DashboardShared';

const ADMIN_PROMPT_WORDS = [
  'Central Library',
  'Innovation Lab',
  'Main Cafeteria',
  'Sony earbuds',
  'Campus ID'
];

/**
 * Campus Security Desk / Admin dashboard with a persistent left sidebar
 * for managing found inventory, approving claims, confirming PIN handovers,
 * and auditing AI agent logs.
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
        if (!query) return true;
        const lost = itemsMap.get(m.lostItemId);
        const found = itemsMap.get(m.foundItemId);
        return `${m.id} ${lost?.title || ''} ${found?.title || ''} ${found?.zone || ''} ${m.handoffPass?.pin || ''}`
          .toLowerCase()
          .includes(query);
      }),
    [matches, itemsMap, query]
  );

  const navItems: SidebarNavItem[] = [
    {
      id: 'queue',
      label: 'Match Queue & Handovers',
      icon: <PackageCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
      badge: matches.length
    },
    {
      id: 'inventory',
      label: 'Desk Inventory',
      icon: <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />,
      badge: items.length
    },
    {
      id: 'logs',
      label: 'AI Agent Audit Log',
      icon: <Terminal className="h-4 w-4 shrink-0" aria-hidden="true" />,
      badge: logs.length
    }
  ];

  return (
    <>
      <DashboardSidebarShell
        mainId="admin-main"
        brandIcon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
        brandIconBgClass="bg-volty-teal text-volty-ink"
        roleLabel="SECURITY DESK"
        roleBadgeClass="bg-volty-teal text-volty-ink"
        navItems={navItems}
        activeNavId={tab}
        onSelectNav={(id) => setTab(id as 'queue' | 'inventory' | 'logs')}
        user={user}
        onSignOut={signOut}
        sidebarActions={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="volty-btn group relative flex w-full items-center justify-center gap-1.5 overflow-hidden rounded-xl bg-volty-accent px-3 py-2.5 text-xs font-extrabold text-white"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 -left-[60%] w-[40%] skew-x-[-20deg] animate-button-sweep bg-gradient-to-r from-transparent via-white/45 to-transparent"
              />
              <Plus className="relative h-3.5 w-3.5" aria-hidden="true" />
              <span className="relative">Log Found Item</span>
            </button>
            <button
              type="button"
              onClick={() => runMatchScan()}
              className="volty-btn flex w-full items-center justify-center gap-1.5 rounded-xl bg-volty-yellow px-3 py-2 text-xs font-extrabold text-volty-ink"
            >
              <Scan className="h-3.5 w-3.5" aria-hidden="true" />
              Run AI Match Scan
            </button>
            <button
              type="button"
              onClick={() => resetDemoData()}
              aria-label="Reset Demo Data"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-volty-ink bg-volty-paper px-3 py-2 text-xs font-bold hover:bg-volty-shell"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Demo Data
            </button>
          </>
        }
        topBarRight={
          <label className="relative block">
            <span className="sr-only">Search items, zones, or PINs</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-volty-muted" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item, zone, or PIN..."
              aria-label="Search item, zone, or PIN"
              className="w-48 rounded-xl border-2 border-volty-ink/30 bg-volty-paper py-1.5 pl-8 pr-3 text-xs font-semibold outline-none focus:border-volty-ink sm:w-64"
            />
          </label>
        }
      >
        <DashboardAnimatedBanner
          headlinePrefix="Coordinate campus"
          headlineHighlight="recoveries fast."
          subtext="Review AI-matched pairs, verify claimants in person, and confirm 6-digit PIN handovers."
          promptPrefix="Quick lookup:"
          promptWords={ADMIN_PROMPT_WORDS}
          onPromptSelect={(word) => {
            setSearchQuery(word);
            setTab('queue');
          }}
          ctaLabel="+ Log Found"
          onCtaClick={() => setModalOpen(true)}
        />

        <section aria-label="Admin Desk Metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <MetricCard label="Student Lost Reports" value={lostItems.length} />
          <MetricCard label="Found Desk Inventory" value={foundItems.length} />
          <MetricCard label="Awaiting Verification" value={pendingCount} valueClass="text-volty-accentDeep" />
          <MetricCard label="Completed Handovers" value={handedOverCount} />
        </section>

        {tab === 'queue' && (
          <section aria-label="Match Queue and Handovers" className="space-y-3">
            {filteredMatches.map((match) => {
              const lost = itemsMap.get(match.lostItemId);
              const found = itemsMap.get(match.foundItemId);
              if (!lost || !found) return null;
              const isVerified = match.status === 'verified_handoff';
              const isDone = Boolean(match.handedOverAt);

              return (
                <div
                  key={match.id}
                  className="volty-card flex flex-col justify-between gap-4 rounded-2xl p-4 md:flex-row md:items-center"
                >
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
                        <span className="rounded bg-volty-ink px-1.5 py-0.5 font-mono text-[10px] font-bold text-volty-shell">
                          {match.id}
                        </span>
                        <span className="text-xs font-bold text-volty-muted">
                          {found.zone} · {match.timeDeltaLabel}
                        </span>
                      </div>
                      <div className="mt-1 truncate text-sm font-extrabold">{found.title}</div>
                      <div className="text-xs font-medium text-volty-muted">
                        Claimant: <strong className="text-volty-ink">{lost.reporterName}</strong> ({lost.id})
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {match.handoffPass && (
                      <div className="flex items-center gap-2 rounded-xl border-2 border-volty-ink bg-volty-paper px-3 py-1.5">
                        <KeyRound className="h-3.5 w-3.5 text-volty-accent" aria-hidden="true" />
                        <span className="text-[11px] font-bold text-volty-muted">PIN:</span>
                        <span className="font-mono text-sm font-extrabold tracking-wider">
                          {match.handoffPass.pin}
                        </span>
                      </div>
                    )}

                    {isDone ? (
                      <span className="flex items-center gap-1.5 rounded-xl border-2 border-volty-ink bg-volty-teal px-3.5 py-2 text-xs font-extrabold">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Handover Complete
                      </span>
                    ) : isVerified ? (
                      <button
                        type="button"
                        onClick={() => adminConfirmHandover(match.id)}
                        className="volty-btn flex items-center gap-1.5 rounded-xl bg-volty-teal px-4 py-2 text-xs font-extrabold text-volty-ink"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Confirm Handover
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => adminApproveMatch(match.id)}
                        className="volty-btn flex items-center gap-1.5 rounded-xl bg-volty-yellow px-4 py-2 text-xs font-extrabold text-volty-ink"
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        Approve &amp; Issue PIN
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {tab === 'inventory' && (
          <section aria-label="Desk Inventory" className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-volty-ink">
                Found at Campus ({foundItems.length})
              </h2>
              {foundItems.map((item) => (
                <ItemSummaryCard key={item.id} item={item} />
              ))}
            </div>

            <div className="space-y-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-volty-accentDeep">
                Student Lost Reports ({lostItems.length})
              </h2>
              {lostItems.map((item) => (
                <ItemSummaryCard
                  key={item.id}
                  item={item}
                  idClass="text-volty-accentDeep"
                  subtitle={`By ${item.reporterName}`}
                />
              ))}
            </div>
          </section>
        )}

        {tab === 'logs' && (
          <section aria-label="AI Agent Audit Log" className="space-y-2.5">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-volty-ink bg-volty-shell p-3.5 text-xs shadow-ink-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span className="rounded border border-volty-ink bg-volty-yellow px-2 py-0.5 font-mono text-[10px] font-extrabold">
                    {log.agent}
                  </span>
                  <span className="font-medium text-volty-ink">{log.message}</span>
                </div>
                <span className="font-mono text-[10px] font-bold text-volty-muted">
                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </section>
        )}
      </DashboardSidebarShell>

      <SubmitItemModal
        open={modalOpen}
        defaultType="found"
        onClose={() => setModalOpen(false)}
        onSubmit={async (payload) => {
          await submitItem(payload);
        }}
      />

      <ToastBanner message={toast} onDismiss={dismissToast} />
    </>
  );
}
