'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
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
  QrCode,
  BarChart3
} from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useCampusStore } from './CampusStoreProvider';
import { ConfidenceRing, PrivacyBlurImage, ToastBanner } from './MotionWidgets';
const SubmitItemModal = dynamic(
  () => import('./SubmitItemModal').then((m) => m.SubmitItemModal),
  { ssr: false }
);
import {
  DashboardAnimatedBanner,
  DashboardSidebarShell,
  ItemSummaryCard,
  MetricCard,
  SidebarActionItem,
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
    showToast,
    dismissToast,
    submitItem,
    runMatchScan,
    adminApproveMatch,
    adminConfirmHandover,
    resetDemoData
  } = useCampusStore();

  const [tab, setTab] = useState<'queue' | 'inventory' | 'logs'>('queue');
  const [searchQuery, setSearchQuery] = useState('');
  const [pinInput, setPinInput] = useState('');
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

  const recoveryRate = useMemo(
    () => (matches.length ? Math.round((handedOverCount / matches.length) * 100) : 0),
    [matches.length, handedOverCount]
  );

  const avgConfidence = useMemo(
    () =>
      matches.length
        ? Math.round(matches.reduce((sum, m) => sum + m.overallConfidence, 0) / matches.length)
        : 0,
    [matches]
  );

  const hotspotZones = useMemo(() => {
    const counts = new Map<string, number>();
    items.forEach((item) => {
      counts.set(item.zone, (counts.get(item.zone) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [items]);

  const handleQuickPinVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = pinInput.trim();
    if (!raw) return;
    const pinToken = raw.startsWith('CASETRACE|') ? raw.split('|')[2] || '' : raw;
    const target = matches.find((m) => m.handoffPass?.pin === pinToken);
    if (!target) {
      showToast(`No verified pass found for PIN "${pinToken}".`);
      return;
    }
    if (target.handedOverAt) {
      showToast(`${target.id} was already handed over.`);
      return;
    }
    await adminConfirmHandover(target.id);
    setPinInput('');
  };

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

  const quickActions: SidebarActionItem[] = [
    {
      id: 'log-found',
      label: 'Log Found Item',
      icon: <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />,
      onClick: () => setModalOpen(true)
    },
    {
      id: 'ai-scan',
      label: 'Run AI Match Scan',
      icon: <Scan className="h-4 w-4 shrink-0" aria-hidden="true" />,
      onClick: () => void runMatchScan()
    },
    {
      id: 'reset-demo',
      label: 'Reset Demo Data',
      icon: <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />,
      onClick: () => void resetDemoData()
    }
  ];

  return (
    <>
      <DashboardSidebarShell
        mainId="admin-main"
        brandIcon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
        roleLabel="SECURITY DESK"
        navItems={navItems}
        activeNavId={tab}
        onSelectNav={(id) => setTab(id as 'queue' | 'inventory' | 'logs')}
        quickActions={quickActions}
        user={user}
        onSignOut={signOut}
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

        {/* Quick Desk QR/PIN Verifier & Campus Hotspot Analytics */}
        <section aria-label="Desk Scanner and Campus Analytics" className="grid gap-4 lg:grid-cols-12">
          <form
            onSubmit={handleQuickPinVerify}
            className="volty-card flex flex-col justify-between gap-3 rounded-2xl p-4 lg:col-span-6"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
                <QrCode className="h-4 w-4 text-volty-accent" aria-hidden="true" />
                Quick Desk PIN / QR Verifier
              </div>
              <span className="rounded-md border border-volty-ink bg-volty-paper px-2 py-0.5 font-mono text-[10px] font-bold">
                1-Tap Sign-Off
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter 6-digit PIN or paste CASETRACE|... QR"
                aria-label="Enter 6-digit Pickup PIN or QR payload"
                className="flex-1 rounded-xl border-2 border-volty-ink/30 bg-volty-paper px-3 py-2 font-mono text-xs font-bold outline-none focus:border-volty-ink"
              />
              <button
                type="submit"
                disabled={!pinInput.trim()}
                className="volty-btn rounded-xl bg-volty-teal px-4 py-2 text-xs font-extrabold text-volty-ink disabled:opacity-50"
              >
                Verify &amp; Release
              </button>
            </div>
          </form>

          <div className="volty-card rounded-2xl p-4 lg:col-span-6">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
                <BarChart3 className="h-4 w-4 text-volty-accent" aria-hidden="true" />
                Campus Hotspot &amp; Recovery Analytics
              </div>
              <span className="font-mono text-[11px] font-extrabold text-volty-accentDeep">
                {recoveryRate}% Recovered · {avgConfidence}% Avg Match
              </span>
            </div>
            <div className="space-y-1.5">
              {hotspotZones.map(([zone, count]) => {
                const pct = Math.min(100, Math.round((count / Math.max(1, items.length)) * 100));
                return (
                  <div key={zone} className="flex items-center gap-2.5 text-xs font-bold">
                    <span className="w-36 truncate">{zone}</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-volty-ink bg-volty-paper">
                      <div
                        className="h-full bg-volty-yellow"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono text-[11px] text-volty-muted">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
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
