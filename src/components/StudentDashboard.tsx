'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Radar,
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
import { DashboardTopBar, ItemSummaryCard, MetricCard } from './DashboardShared';
import { StudentVerificationPanel } from './StudentVerificationPanel';

const CATEGORY_FILTERS = ['ALL', 'Audio', 'Books & Notes', 'ID & Cards', 'Accessories', 'Keys', 'Electronics'] as const;

/**
 * Student Portal dashboard in Obsidian Indigo theme with interactive category filters,
 * animated match selection, and 2-step ownership verification.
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
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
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
        const lost = itemsMap.get(m.lostItemId);
        const found = itemsMap.get(m.foundItemId);
        if (categoryFilter !== 'ALL' && lost?.category !== categoryFilter) return false;
        if (!query) return true;
        return `${lost?.title || ''} ${lost?.zone || ''} ${found?.zone || ''} ${m.id}`
          .toLowerCase()
          .includes(query);
      }),
    [matches, itemsMap, categoryFilter, query]
  );

  const lostItems = useMemo(
    () =>
      items.filter(
        (i) =>
          i.type === 'lost' &&
          (categoryFilter === 'ALL' || i.category === categoryFilter) &&
          (!query || `${i.title} ${i.zone}`.toLowerCase().includes(query))
      ),
    [items, categoryFilter, query]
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
    <div className="relative min-h-screen bg-black text-obsidian-text">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none fixed left-1/2 top-[-280px] -ml-[420px] h-[640px] w-[840px] rounded-full bg-[conic-gradient(from_0deg,#78b8f9,#5667ff,#4d2ff9,#78b8f9)] opacity-[0.14] blur-[150px]" />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-[#78b8f9] focus:bg-[#121215] focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>

      <DashboardTopBar
        icon={<Radar className="h-5 w-5" aria-hidden="true" />}
        iconBgClass="bg-gradient-to-b from-[#6b7ef9] to-[#4c60ef] text-white"
        badgeText="STUDENT PORTAL"
        badgeBgClass="border-[#78b8f9]/40 bg-[#5667ff]/20 text-[#78b8f9]"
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
              className="obsidian-btn-primary flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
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
              className="obsidian-btn-secondary flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Found Something?
            </button>
          </>
        }
      />

      <main id="main-content" className="relative z-10 mx-auto max-w-7xl space-y-5 p-4 lg:p-8">
        <section aria-label="Student Summary Metrics" className="grid grid-cols-3 gap-3 sm:gap-4">
          <MetricCard label="Lost Reports" value={lostItems.length} />
          <MetricCard label="AI Matches Found" value={matches.length} valueClass="text-[#78b8f9]" />
          <MetricCard label="Ready for Pickup" value={readyCount} valueClass="text-emerald-400" />
        </section>

        <AgentPipelineStrip activeStage={pipelineStage} />

        {/* Interactive Category Pills + Search */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by category">
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  categoryFilter === cat
                    ? 'border-[#78b8f9]/60 bg-[#5667ff]/25 text-white shadow-[0_0_16px_-4px_rgba(86,103,255,0.6)]'
                    : 'border-white/10 bg-[#121215] text-gray-400 hover:border-white/25 hover:text-white'
                }`}
              >
                {cat === 'ALL' ? 'All Categories' : cat}
              </button>
            ))}
          </div>

          <label className="relative block">
            <span className="sr-only">Search items or buildings</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item or building..."
              aria-label="Search item or building"
              className="w-48 rounded-xl border border-white/15 bg-[#121215] py-1.5 pl-8 pr-3 text-xs font-medium text-white placeholder-gray-500 outline-none focus:border-[#78b8f9] sm:w-56"
            />
          </label>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <section aria-label="Matched Items and Lost Reports" className="space-y-4 lg:col-span-7">
            <div className="flex gap-2 border-b border-white/10 pb-2.5" role="tablist" aria-label="Student Views">
              <button
                type="button"
                role="tab"
                id="tab-student-matches"
                aria-controls="panel-student-view"
                aria-selected={view === 'matches'}
                onClick={() => setView('matches')}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  view === 'matches'
                    ? 'bg-gradient-to-b from-[#6b7ef9] to-[#4c60ef] text-white shadow'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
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
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  view === 'my-reports'
                    ? 'bg-gradient-to-b from-[#6b7ef9] to-[#4c60ef] text-white shadow'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                All Lost Reports ({lostItems.length})
              </button>
            </div>

            <div
              id="panel-student-view"
              role="tabpanel"
              aria-labelledby={view === 'matches' ? 'tab-student-matches' : 'tab-student-reports'}
            >
              {view === 'matches' ? (
                <div className="space-y-3">
                  {filteredMatches.length === 0 ? (
                    <div className="obsidian-card rounded-2xl p-8 text-center text-sm text-gray-400">
                      No matches for this filter. Try selecting &ldquo;All Categories&rdquo; or clearing search.
                    </div>
                  ) : (
                    filteredMatches.map((match) => {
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
                          className={`relative cursor-pointer rounded-2xl p-4 transition focus:outline-none focus:ring-2 focus:ring-[#78b8f9] ${
                            isSelected
                              ? 'bg-[#14141a] shadow-[0_20px_50px_-15px_rgba(86,103,255,0.4)]'
                              : 'obsidian-card hover:border-white/25'
                          }`}
                        >
                          {isSelected && (
                            <div className="pointer-events-none absolute -inset-px rounded-[17px] border-gradient-animated" />
                          )}

                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                {match.handedOverAt ? (
                                  <span className="flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                    Picked Up
                                  </span>
                                ) : isVerified ? (
                                  <span className="flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                                    Verified · Ready for Pickup
                                  </span>
                                ) : (
                                  <span className="rounded-full border border-[#78b8f9]/40 bg-[#5667ff]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#78b8f9]">
                                    Step 1: Verify Ownership
                                  </span>
                                )}
                                <span className="font-mono text-[10px] text-gray-500">{match.id}</span>
                              </div>
                              <h3 className="mt-2 truncate text-sm font-bold text-white">{lost.title}</h3>
                              <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-medium text-gray-400">
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3 text-[#78b8f9]" aria-hidden="true" />
                                  Found at {found.zone}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3 text-gray-400" aria-hidden="true" />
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
                    })
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {lostItems.map((item) => (
                    <ItemSummaryCard key={item.id} item={item} idClass="text-amber-300" />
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
