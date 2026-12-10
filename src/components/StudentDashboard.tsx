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
  KeyRound,
  Copy,
  Check,
  Send,
  Sparkles,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useCampusStore } from './CampusStoreProvider';
import { ConfidenceRing, PrivacyBlurImage, ToastBanner } from './MotionWidgets';
import { SubmitItemModal } from './SubmitItemModal';
import { DashboardTopBar, ItemSummaryCard, MetricCard } from './DashboardShared';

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
  const [answerInput, setAnswerInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'lost' | 'found'>('lost');

  const itemsMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const selectedMatch = useMemo(
    () => matches.find((m) => m.id === selectedMatchId) || matches[0] || null,
    [matches, selectedMatchId]
  );

  const selectedLost = selectedMatch ? itemsMap.get(selectedMatch.lostItemId) || null : null;
  const selectedFound = selectedMatch ? itemsMap.get(selectedMatch.foundItemId) || null : null;

  const query = searchQuery.trim().toLowerCase();
  const filteredMatches = matches.filter((m) => {
    if (!query) return true;
    const lost = itemsMap.get(m.lostItemId);
    const found = itemsMap.get(m.foundItemId);
    return `${lost?.title || ''} ${lost?.zone || ''} ${found?.zone || ''} ${m.id}`
      .toLowerCase()
      .includes(query);
  });

  const lostItems = items.filter(
    (i) => i.type === 'lost' && (!query || `${i.title} ${i.zone}`.toLowerCase().includes(query))
  );

  const readyCount = matches.filter((m) => m.status === 'verified_handoff' && !m.handedOverAt).length;

  const claimantAnswersCount = selectedMatch
    ? selectedMatch.verificationChat.filter((m) => m.sender === 'claimant').length
    : 0;
  const currentStep =
    selectedMatch?.status === 'verified_handoff' ? 2 : Math.min(2, claimantAnswersCount + 1);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMatch || !answerInput.trim() || submitting) return;
    setSubmitting(true);
    const val = answerInput.trim();
    setAnswerInput('');
    await verifyAnswer(selectedMatch.id, val);
    setSubmitting(false);
  };

  const handleCopyPin = (pin: string) => {
    navigator.clipboard?.writeText(pin).catch(() => {});
    setCopiedPin(true);
    showToast(`Pickup PIN ${pin} copied!`);
    setTimeout(() => setCopiedPin(false), 2000);
  };

  return (
    <div className="min-h-screen text-volty-ink">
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

      <main className="mx-auto max-w-7xl space-y-5 p-4 lg:p-8">
        <section aria-label="Student Summary Metrics" className="grid grid-cols-3 gap-3 sm:gap-4">
          <MetricCard label="Lost Reports" value={lostItems.length} />
          <MetricCard label="AI Matches Found" value={matches.length} valueClass="text-volty-accentDeep" />
          <MetricCard label="Ready for Pickup" value={readyCount} />
        </section>

        <div className="grid gap-6 lg:grid-cols-12">
          <section aria-label="Matched Items and Lost Reports" className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2" role="tablist" aria-label="Student Views">
                <button
                  type="button"
                  role="tab"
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
          </section>

          <section aria-label="Ownership Verification and Pickup Pass" className="lg:col-span-5">
            <div className="volty-card sticky top-24 rounded-2xl overflow-hidden">
              {!selectedMatch || !selectedLost || !selectedFound ? (
                <div className="p-8 text-center text-sm font-semibold text-volty-muted">
                  Select a match on the left to verify ownership and get your Pickup PIN.
                </div>
              ) : (
                <div className="p-4 space-y-4">
                  <div className="flex items-center justify-between border-b-2 border-volty-ink/15 pb-3">
                    <div>
                      <div className="text-xs font-bold text-volty-muted">
                        {selectedMatch.status === 'verified_handoff'
                          ? 'Verification Complete'
                          : `Ownership Check · Step ${currentStep} of 2`}
                      </div>
                      <div className="text-sm font-extrabold">{selectedLost.title}</div>
                    </div>
                    <ConfidenceRing score={selectedMatch.overallConfidence} size={46} />
                  </div>

                  <PrivacyBlurImage
                    src={selectedFound.imageUrl}
                    alt={selectedFound.title}
                    protectedMode={selectedFound.isSensitive}
                    unblurred={selectedMatch.unblurred}
                    className="h-32 w-full"
                  />

                  {selectedMatch.handoffPass && (
                    <div className="rounded-xl border-2 border-volty-ink bg-volty-teal/25 p-3.5 shadow-ink-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold uppercase">
                          {selectedMatch.handedOverAt ? 'Handover Complete ✓' : 'Ready for Pickup!'}
                        </span>
                        <span className="rounded border border-volty-ink bg-volty-shell px-1.5 py-0.5 font-mono text-[10px] font-bold">
                          {selectedMatch.handoffPass.passCode}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between rounded-xl border-2 border-volty-ink bg-volty-shell px-3 py-2">
                        <div>
                          <div className="flex items-center gap-1 text-[10px] font-bold text-volty-muted">
                            <KeyRound className="h-3 w-3 text-volty-ink" aria-hidden="true" />
                            6-Digit Pickup PIN
                          </div>
                          <div className="font-mono text-xl font-extrabold tracking-widest">
                            {selectedMatch.handoffPass.pin}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyPin(selectedMatch.handoffPass!.pin)}
                          className="volty-btn flex items-center gap-1 rounded-lg bg-volty-yellow px-2.5 py-1.5 text-[11px] font-extrabold"
                        >
                          {copiedPin ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                          {copiedPin ? 'Copied' : 'Copy'}
                        </button>
                      </div>

                      <div className="mt-2.5 space-y-1.5 text-xs font-semibold">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-volty-accent shrink-0" aria-hidden="true" />
                            <span>{selectedMatch.handoffPass.deskLocation}</span>
                          </span>
                          {selectedMatch.handoffPass.mapsUrl && (
                            <a
                              href={selectedMatch.handoffPass.mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-volty-ink bg-volty-shell px-2 py-0.5 text-[10px] font-extrabold text-volty-ink hover:bg-volty-yellow shrink-0"
                            >
                              Maps <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{selectedMatch.handoffPass.pickupWindow}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border-2 border-volty-ink bg-volty-field overflow-hidden">
                    <div className="max-h-44 space-y-2 overflow-y-auto p-3" aria-live="polite">
                      {selectedMatch.verificationChat.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-xl border-2 border-volty-ink px-3 py-2 text-xs ${
                            msg.sender === 'claimant'
                              ? 'ml-6 bg-volty-yellow/45 font-semibold'
                              : 'mr-3 bg-volty-shell font-medium'
                          }`}
                        >
                          <div className="mb-0.5 font-mono text-[9px] font-bold uppercase text-volty-muted">
                            {msg.sender === 'claimant' ? 'You' : 'Volty AI'}
                          </div>
                          {msg.text}
                        </div>
                      ))}
                    </div>

                    {selectedMatch.status !== 'verified_handoff' && (
                      <div className="border-t-2 border-volty-ink bg-volty-shell p-2.5 space-y-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-volty-muted">
                          <Sparkles className="h-3 w-3 text-volty-accent shrink-0" aria-hidden="true" />
                          <span>Describe a sticker, color, course label, or spot where you lost it.</span>
                        </div>

                        <form onSubmit={handleSend} className="flex gap-1.5">
                          <input
                            type="text"
                            value={answerInput}
                            onChange={(e) => setAnswerInput(e.target.value)}
                            placeholder="Type your ownership detail..."
                            aria-label="Type your ownership verification answer"
                            className="flex-1 rounded-xl border-2 border-volty-ink/30 bg-volty-field px-3 py-2 text-xs font-semibold outline-none focus:border-volty-ink"
                          />
                          <button
                            type="submit"
                            disabled={submitting || !answerInput.trim()}
                            aria-label="Submit verification answer"
                            className="volty-btn rounded-xl bg-volty-accent px-3.5 py-2 text-white disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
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
