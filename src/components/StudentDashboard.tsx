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
  CheckCircle2
} from 'lucide-react';
import { PipelineStage } from '@/lib/types';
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
  DashboardTopBar,
  ItemSummaryCard,
  MetricCard
} from './DashboardShared';

const STUDENT_PROMPT_WORDS = [
  'Sony earbuds',
  'MacBook sleeve',
  'Campus ID',
  'Hydro Flask',
  'Central Library'
];
import { StudentVerificationPanel } from './StudentVerificationPanel';

/**
 * Student Portal dashboard for reporting lost items, inspecting AI matches,
 * completing 2-step ownership checks, and retrieving Pickup PINs.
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

  const [view, setView] = useState<'matches' | 'my-reports'>('matches');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(matches[0]?.id || null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'lost' | 'found'>('lost');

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

  return (
    <div className="min-h-screen text-volty-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border-2 focus:border-volty-ink focus:bg-volty-yellow focus:px-3 focus:py-2 focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>

      <DashboardTopBar
        icon={<Bot className="h-5 w-5" aria-hidden="true" />}
        iconBgClass="bg-volty-accent text-white"
        badgeText="STUDENT PORTAL"
        badgeBgClass="bg-volty-yellow"
        subtitle={`Hi ${user?.name?.split(' ')[0]} — Report lost items, verify matches & get your pickup PIN`}
        user={user}
        onSignOut={signOut}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setModalType('lost');
                setModalOpen(true);
              }}
              className="volty-btn flex items-center gap-1.5 rounded-xl bg-volty-accent px-3.5 py-2 text-xs font-extrabold text-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Report Lost Item
            </button>
            <button
              type="button"
              onClick={() => {
                setModalType('found');
                setModalOpen(true);
              }}
              className="volty-btn flex items-center gap-1.5 rounded-xl bg-volty-shell px-3.5 py-2 text-xs font-extrabold text-volty-ink"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Found Something?
            </button>
          </>
        }
      />

      <main id="main-content" className="mx-auto max-w-7xl space-y-5 p-4 lg:p-8">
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

        <div className="grid gap-6 lg:grid-cols-12">
          <section aria-label="Matched Items and Lost Reports" className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2" role="tablist" aria-label="Student Views">
                <button
                  type="button"
                  role="tab"
                  id="tab-student-matches"
                  aria-controls="panel-student-view"
                  aria-selected={view === 'matches'}
                  onClick={() => setView('matches')}
                  className={`rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold transition ${
                    view === 'matches'
                      ? 'border-volty-ink bg-volty-yellow shadow-ink-sm'
                      : 'border-transparent text-volty-muted hover:bg-volty-shell hover:text-volty-ink'
                  }`}
                >
                  My Matches ({filteredMatches.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  id="tab-student-reports"
                  aria-controls="panel-student-view"
                  aria-selected={view === 'my-reports'}
                  onClick={() => setView('my-reports')}
                  className={`rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold transition ${
                    view === 'my-reports'
                      ? 'border-volty-ink bg-volty-teal shadow-ink-sm'
                      : 'border-transparent text-volty-muted hover:bg-volty-shell hover:text-volty-ink'
                  }`}
                >
                  All Lost Reports ({lostItems.length})
                </button>
              </div>

              <label className="relative block">
                <span className="sr-only">Search items or buildings</span>
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-volty-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search item or building..."
                  aria-label="Search item or building"
                  className="w-48 rounded-xl border-2 border-volty-ink/30 bg-volty-shell py-1.5 pl-8 pr-3 text-xs font-semibold outline-none focus:border-volty-ink sm:w-56"
                />
              </label>
            </div>

            <div
              id="panel-student-view"
              role="tabpanel"
              aria-labelledby={view === 'matches' ? 'tab-student-matches' : 'tab-student-reports'}
            >
              {view === 'matches' ? (
                <div className="space-y-3">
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
                </div>
              ) : (
                <div className="space-y-3">
                  {lostItems.map((item) => (
                    <ItemSummaryCard key={item.id} item={item} idClass="text-volty-accentDeep" />
                  ))}
                </div>
              )}
            </div>
          </section>

          <section aria-label="Ownership Verification and Pickup Pass" className="lg:col-span-5">
            <StudentVerificationPanel
              selectedMatch={selectedMatch}
              lostItem={selectedMatch ? itemsMap.get(selectedMatch.lostItemId) || null : null}
              foundItem={selectedMatch ? itemsMap.get(selectedMatch.foundItemId) || null : null}
              onVerifyAnswer={verifyAnswer}
              onCopyPin={(pin) => showToast(`Pickup PIN ${pin} copied!`)}
            />
          </section>
        </div>
      </main>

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
    </div>
  );
}
