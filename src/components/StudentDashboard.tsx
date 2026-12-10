'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bot,
  Plus,
  Search,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  KeyRound,
  FileText,
  BellRing,
  BellOff
} from 'lucide-react';
import { CampusZone, ItemCategory, PipelineStage } from '@/lib/types';
import { useAuth } from './AuthProvider';
import { useCampusStore } from './CampusStoreProvider';
import {
  AgentPipelineStrip,
  ConfidenceRing,
  PrivacyBlurImage,
  ToastBanner
} from './MotionWidgets';
import { SubmitItemModal } from './SubmitItemModal';
import {
  DashboardAnimatedBanner,
  DashboardSidebarShell,
  ItemSummaryCard,
  MetricCard,
  SidebarActionItem,
  SidebarNavItem
} from './DashboardShared';
import { StudentVerificationPanel } from './StudentVerificationPanel';

const STUDENT_PROMPT_WORDS = [
  'Sony earbuds',
  'MacBook sleeve',
  'Campus ID',
  'Hydro Flask',
  'Central Library'
];

const BOLO_CATEGORIES: ItemCategory[] = [
  'Audio',
  'Electronics',
  'ID & Cards',
  'Accessories',
  'Books & Notes',
  'Keys'
];

const BOLO_ZONES: CampusZone[] = [
  'Central Library',
  'Innovation Lab',
  'Student Union',
  'Main Cafeteria',
  'Sports Complex',
  'Block-C Auditorium'
];

/**
 * Student Portal dashboard with a persistent left sidebar, animated hero strip,
 * AI match explorer, 2-step ownership verification, and Pickup PIN locker.
 */
export function StudentDashboard() {
  const { user, signOut } = useAuth();
  const {
    items,
    matches,
    toast,
    showToast,
    dismissToast,
    submitItem,
    verifyAnswer
  } = useCampusStore();

  const [view, setView] = useState<'matches' | 'passes' | 'my-reports'>('matches');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(matches[0]?.id || null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'lost' | 'found'>('lost');
  const [boloCategory, setBoloCategory] = useState<ItemCategory>('Audio');
  const [boloZone, setBoloZone] = useState<CampusZone>('Central Library');
  const [boloActive, setBoloActive] = useState(false);

  const boloHits = useMemo(() => {
    if (!boloActive) return [];
    return items.filter(
      (i) => i.type === 'found' && (i.category === boloCategory || i.zone === boloZone)
    );
  }, [items, boloActive, boloCategory, boloZone]);

  const itemsMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const selectedMatch = useMemo(
    () => matches.find((m) => m.id === selectedMatchId) || matches[0] || null,
    [matches, selectedMatchId]
  );

  const query = searchQuery.trim().toLowerCase();
  const filteredMatches = useMemo(
    () =>
      matches.filter((m) => {
        if (!query) return true;
        const lost = itemsMap.get(m.lostItemId);
        const found = itemsMap.get(m.foundItemId);
        return `${lost?.title || ''} ${lost?.zone || ''} ${found?.zone || ''} ${m.id}`
          .toLowerCase()
          .includes(query);
      }),
    [matches, itemsMap, query]
  );

  const verifiedMatches = useMemo(
    () => matches.filter((m) => m.status === 'verified_handoff'),
    [matches]
  );

  const lostItems = useMemo(
    () =>
      items.filter(
        (i) => i.type === 'lost' && (!query || `${i.title} ${i.zone}`.toLowerCase().includes(query))
      ),
    [items, query]
  );

  const readyCount = useMemo(
    () => matches.filter((m) => m.status === 'verified_handoff' && !m.handedOverAt).length,
    [matches]
  );

  const pipelineStage: PipelineStage = useMemo(() => {
    if (!selectedMatch) return 'MATCHING';
    if (selectedMatch.status === 'verified_handoff') return 'VERIFIED';
    if (selectedMatch.status === 'verifying') return 'VERIFYING';
    return 'MATCHING';
  }, [selectedMatch]);

  const navItems: SidebarNavItem[] = [
    {
      id: 'matches',
      label: 'AI Match Cases',
      icon: <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />,
      badge: matches.length
    },
    {
      id: 'passes',
      label: 'Pickup PIN Passes',
      icon: <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />,
      badge: verifiedMatches.length
    },
    {
      id: 'my-reports',
      label: 'All Lost Reports',
      icon: <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />,
      badge: lostItems.length
    }
  ];

  const quickActions: SidebarActionItem[] = [
    {
      id: 'report-lost',
      label: 'Report Lost Item',
      icon: <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />,
      onClick: () => {
        setModalType('lost');
        setModalOpen(true);
      }
    },
    {
      id: 'submit-found',
      label: 'Found Something?',
      icon: <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />,
      onClick: () => {
        setModalType('found');
        setModalOpen(true);
      }
    }
  ];

  return (
    <>
      <DashboardSidebarShell
        mainId="main-content"
        brandIcon={<Bot className="h-5 w-5" aria-hidden="true" />}
        roleLabel="STUDENT PORTAL"
        navItems={navItems}
        activeNavId={view}
        onSelectNav={(id) => setView(id as 'matches' | 'passes' | 'my-reports')}
        quickActions={quickActions}
        user={user}
        onSignOut={signOut}
        topBarRight={
          <label className="relative block">
            <span className="sr-only">Search items or buildings</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-volty-muted" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item or building..."
              aria-label="Search item or building"
              className="w-44 rounded-xl border-2 border-volty-ink/30 bg-volty-paper py-1.5 pl-8 pr-3 text-xs font-semibold outline-none focus:border-volty-ink sm:w-64"
            />
          </label>
        }
      >
        <DashboardAnimatedBanner
          headlinePrefix="Find what you"
          headlineHighlight="left behind."
          subtext="Volty's 4 AI agents match your lost report with found campus clues and protect photos until you verify."
          promptPrefix="Try searching:"
          promptWords={STUDENT_PROMPT_WORDS}
          onPromptSelect={(word) => {
            setSearchQuery(word);
            setView('matches');
          }}
          ctaLabel="+ Report Lost"
          onCtaClick={() => {
            setModalType('lost');
            setModalOpen(true);
          }}
        />

        <section aria-label="Student Summary Metrics" className="grid grid-cols-3 gap-3 sm:gap-4">
          <MetricCard label="Lost Reports" value={lostItems.length} />
          <MetricCard label="AI Matches Found" value={matches.length} valueClass="text-volty-accentDeep" />
          <MetricCard label="Ready for Pickup" value={readyCount} />
        </section>

        <AgentPipelineStrip activeStage={pipelineStage} />

        {/* Smart BOLO ("Be On the Lookout") Watch Strip */}
        <section
          aria-label="Smart BOLO Watch Alerts"
          className="volty-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-volty-ink bg-volty-yellow px-2.5 py-1 text-[11px] font-extrabold">
              <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
              Smart BOLO Alert
            </span>
            <select
              aria-label="BOLO Category"
              value={boloCategory}
              onChange={(e) => setBoloCategory(e.target.value as ItemCategory)}
              className="rounded-lg border-2 border-volty-ink/30 bg-volty-paper px-2.5 py-1 text-xs font-bold outline-none focus:border-volty-ink"
            >
              {BOLO_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              aria-label="BOLO Campus Zone"
              value={boloZone}
              onChange={(e) => setBoloZone(e.target.value as CampusZone)}
              className="rounded-lg border-2 border-volty-ink/30 bg-volty-paper px-2.5 py-1 text-xs font-bold outline-none focus:border-volty-ink"
            >
              {BOLO_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2.5">
            {boloActive && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery(boloZone);
                  setView('matches');
                }}
                className="rounded-lg border-2 border-volty-ink bg-volty-teal/40 px-2.5 py-1 text-xs font-extrabold text-volty-ink hover:bg-volty-teal"
              >
                {boloHits.length} Found Clue{boloHits.length === 1 ? '' : 's'} Watching
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const next = !boloActive;
                setBoloActive(next);
                showToast(
                  next
                    ? `BOLO Watch active for ${boloCategory} near ${boloZone}`
                    : 'BOLO Watch paused'
                );
              }}
              className={`volty-btn flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                boloActive ? 'bg-volty-teal text-volty-ink' : 'bg-volty-shell text-volty-ink'
              }`}
            >
              {boloActive ? (
                <>
                  <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause Watch
                </>
              ) : (
                <>
                  <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                  Enable Watch
                </>
              )}
            </button>
          </div>
        </section>

        {view === 'matches' && (
          <div className="grid gap-6 xl:grid-cols-12">
            <section aria-label="Matched Items" className="space-y-3 xl:col-span-7">
              {filteredMatches.map((match) => {
                const lost = itemsMap.get(match.lostItemId);
                const found = itemsMap.get(match.foundItemId);
                if (!lost || !found) return null;
                const isSelected = selectedMatch?.id === match.id;
                const isVerified = match.status === 'verified_handoff';

                return (
                  <motion.div
                    key={match.id}
                    layout
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-label={`Select match ${lost.title}, ${match.overallConfidence}% match`}
                    onClick={() => setSelectedMatchId(match.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedMatchId(match.id);
                      }
                    }}
                    className={`cursor-pointer rounded-2xl border-2 border-volty-ink p-4 transition focus:outline-none focus:ring-2 focus:ring-volty-accent ${
                      isSelected
                        ? 'bg-volty-shell shadow-ink-lg -translate-y-0.5'
                        : 'bg-volty-shell/85 shadow-ink-sm hover:bg-volty-shell'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {match.handedOverAt ? (
                            <span className="flex items-center gap-1 rounded-full border border-volty-ink bg-volty-teal px-2.5 py-0.5 text-[10px] font-extrabold">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Picked Up
                            </span>
                          ) : isVerified ? (
                            <span className="flex items-center gap-1 rounded-full border border-volty-ink bg-volty-teal px-2.5 py-0.5 text-[10px] font-extrabold">
                              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                              Verified · Ready for Pickup
                            </span>
                          ) : (
                            <span className="rounded-full border border-volty-ink bg-volty-yellow px-2.5 py-0.5 text-[10px] font-extrabold">
                              Step 1: Verify Ownership
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 truncate text-sm font-extrabold">{lost.title}</h3>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-volty-muted">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-volty-accent" aria-hidden="true" />
                            Found at {found.zone}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-volty-ink" aria-hidden="true" />
                            {match.timeDeltaLabel}
                          </span>
                        </div>
                      </div>
                      <ConfidenceRing score={match.overallConfidence} size={52} />
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                      <PrivacyBlurImage
                        src={lost.imageUrl}
                        alt={lost.title}
                        protectedMode={false}
                        className="h-24 w-full"
                      />
                      <PrivacyBlurImage
                        src={found.imageUrl}
                        alt={found.title}
                        protectedMode={found.isSensitive}
                        unblurred={match.unblurred}
                        className="h-24 w-full"
                      />
                    </div>
                  </motion.div>
                );
              })}
            </section>

            <section aria-label="Ownership Verification and Pickup Pass" className="xl:col-span-5">
              <StudentVerificationPanel
                selectedMatch={selectedMatch}
                lostItem={selectedMatch ? itemsMap.get(selectedMatch.lostItemId) || null : null}
                foundItem={selectedMatch ? itemsMap.get(selectedMatch.foundItemId) || null : null}
                onVerifyAnswer={verifyAnswer}
                onCopyPin={(pin) => showToast(`Pickup PIN ${pin} copied!`)}
              />
            </section>
          </div>
        )}

        {view === 'passes' && (
          <section aria-label="Verified Pickup PIN Passes" className="grid gap-4 md:grid-cols-2">
            {verifiedMatches.length === 0 ? (
              <div className="volty-card col-span-full rounded-2xl p-8 text-center text-sm font-semibold text-volty-muted">
                No verified Pickup PINs yet. Select a match in <strong>AI Match Cases</strong> and complete the 2-step ownership check!
              </div>
            ) : (
              verifiedMatches.map((m) => (
                <StudentVerificationPanel
                  key={m.id}
                  selectedMatch={m}
                  lostItem={itemsMap.get(m.lostItemId) || null}
                  foundItem={itemsMap.get(m.foundItemId) || null}
                  onVerifyAnswer={verifyAnswer}
                  onCopyPin={(pin) => showToast(`Pickup PIN ${pin} copied!`)}
                />
              ))
            )}
          </section>
        )}

        {view === 'my-reports' && (
          <section aria-label="All Lost Reports" className="grid gap-3 md:grid-cols-2">
            {lostItems.map((item) => (
              <ItemSummaryCard key={item.id} item={item} idClass="text-volty-accentDeep" />
            ))}
          </section>
        )}
      </DashboardSidebarShell>

      <SubmitItemModal
        open={modalOpen}
        defaultType={modalType}
        onClose={() => setModalOpen(false)}
        onSubmit={async (payload) => {
          const linked = await submitItem(payload);
          if (linked) {
            setSelectedMatchId(linked.id);
            setView('matches');
          }
        }}
      />

      <ToastBanner message={toast} onDismiss={dismissToast} />
    </>
  );
}
