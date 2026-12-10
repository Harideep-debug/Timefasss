'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  MapPin,
  Clock,
  KeyRound,
  Copy,
  Check,
  Send,
  Sparkles,
  ExternalLink,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { CaseItem, MatchCase } from '@/lib/types';
import { ConfidenceRing, PrivacyBlurImage } from './MotionWidgets';

interface StudentVerificationPanelProps {
  selectedMatch: MatchCase | null;
  lostItem: CaseItem | null;
  foundItem: CaseItem | null;
  onVerifyAnswer: (matchId: string, answer: string) => Promise<void>;
  onCopyPin: (pin: string) => void;
}

/**
 * Interactive 2-step ownership verification chat, expandable AI signal breakdown,
 * and Campus Recovery Pass panel for students claiming a matched item.
 */
export function StudentVerificationPanel({
  selectedMatch,
  lostItem,
  foundItem,
  onVerifyAnswer,
  onCopyPin
}: StudentVerificationPanelProps) {
  const [answerInput, setAnswerInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);
  const [showSignals, setShowSignals] = useState(false);

  if (!selectedMatch || !lostItem || !foundItem) {
    return (
      <div className="obsidian-card sticky top-24 rounded-2xl p-8 text-center text-sm font-medium text-gray-400">
        Select a match on the left to verify ownership and get your Pickup PIN.
      </div>
    );
  }

  const claimantAnswersCount = selectedMatch.verificationChat.filter(
    (m) => m.sender === 'claimant'
  ).length;
  const currentStep =
    selectedMatch.status === 'verified_handoff' ? 2 : Math.min(2, claimantAnswersCount + 1);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerInput.trim() || submitting) return;
    setSubmitting(true);
    const val = answerInput.trim();
    setAnswerInput('');
    await onVerifyAnswer(selectedMatch.id, val);
    setSubmitting(false);
  };

  const handleCopy = (pin: string) => {
    navigator.clipboard?.writeText(pin).catch(() => {});
    setCopiedPin(true);
    onCopyPin(pin);
    setTimeout(() => setCopiedPin(false), 2000);
  };

  const signals = [
    { label: 'Visual & Clues (40%)', value: selectedMatch.breakdown.visualScore, bar: 'bg-[#78b8f9]' },
    { label: 'Campus Zone (25%)', value: selectedMatch.breakdown.locationScore, bar: 'bg-[#5667ff]' },
    { label: 'Timestamp Fit (20%)', value: selectedMatch.breakdown.timestampScore, bar: 'bg-emerald-400' },
    { label: 'Keyword Overlap (15%)', value: selectedMatch.breakdown.descriptionScore, bar: 'bg-amber-400' }
  ];

  return (
    <div className="obsidian-card sticky top-24 rounded-2xl overflow-hidden">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#78b8f9]">
              {selectedMatch.status === 'verified_handoff'
                ? 'Verification Complete'
                : `Ownership Check · Step ${currentStep} of 2`}
            </div>
            <div className="truncate text-sm font-bold text-white">{lostItem.title}</div>
          </div>
          <ConfidenceRing score={selectedMatch.overallConfidence} size={48} />
        </div>

        <PrivacyBlurImage
          src={foundItem.imageUrl}
          alt={foundItem.title}
          protectedMode={foundItem.isSensitive}
          unblurred={selectedMatch.unblurred}
          className="h-32 w-full"
        />

        {selectedMatch.handoffPass && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3.5 shadow-[0_0_24px_-8px_rgba(16,185,129,0.5)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                {selectedMatch.handedOverAt ? 'Handover Complete ✓' : 'Ready for Pickup!'}
              </span>
              <span className="rounded border border-emerald-400/30 bg-black/50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                {selectedMatch.handoffPass.passCode}
              </span>
            </div>

            <div className="mt-2.5 flex items-center justify-between rounded-xl border border-white/15 bg-black/60 px-3 py-2">
              <div>
                <div className="flex items-center gap-1 text-[10px] font-medium text-gray-400">
                  <KeyRound className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                  6-Digit Pickup PIN
                </div>
                <div className="font-mono text-xl font-bold tracking-widest text-white">
                  {selectedMatch.handoffPass.pin}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(selectedMatch.handoffPass!.pin)}
                className="obsidian-btn-secondary flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-emerald-200"
              >
                {copiedPin ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                {copiedPin ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="mt-2.5 space-y-1.5 text-xs font-medium text-gray-200">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#78b8f9] shrink-0" aria-hidden="true" />
                  <span>{selectedMatch.handoffPass.deskLocation}</span>
                </span>
                {selectedMatch.handoffPass.mapsUrl && (
                  <a
                    href={selectedMatch.handoffPass.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-[#78b8f9] hover:bg-white/15 shrink-0"
                  >
                    Maps <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </a>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-gray-400">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{selectedMatch.handoffPass.pickupWindow}</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* Verification Chat */}
        <div className="rounded-xl border border-white/12 bg-[#09090d] overflow-hidden">
          <div className="max-h-44 space-y-2 overflow-y-auto p-3" aria-live="polite">
            {selectedMatch.verificationChat.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                  msg.sender === 'claimant'
                    ? 'ml-6 border-[#5667ff]/40 bg-[#5667ff]/15 text-white'
                    : 'mr-3 border-white/10 bg-[#141419] text-gray-200'
                }`}
              >
                <div className="mb-0.5 font-mono text-[9px] font-bold uppercase text-[#78b8f9]">
                  {msg.sender === 'claimant' ? 'You' : 'Volty AI Verifier'}
                </div>
                {msg.text}
              </div>
            ))}
          </div>

          {selectedMatch.status !== 'verified_handoff' && (
            <div className="border-t border-white/10 bg-[#121215] p-2.5 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-gray-400">
                <Sparkles className="h-3 w-3 text-[#78b8f9] shrink-0" aria-hidden="true" />
                <span>Describe a sticker, color, course label, or spot where you lost it.</span>
              </div>

              <form onSubmit={handleSend} className="flex gap-1.5">
                <input
                  type="text"
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder="Type your ownership detail..."
                  aria-label="Type your ownership verification answer"
                  className="flex-1 rounded-xl border border-white/15 bg-[#09090d] px-3 py-2 text-xs font-medium text-white placeholder-gray-500 outline-none focus:border-[#78b8f9]"
                />
                <button
                  type="submit"
                  disabled={submitting || !answerInput.trim()}
                  aria-label="Submit verification answer"
                  className="obsidian-btn-primary rounded-xl px-3.5 py-2 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Interactive AI Signal Breakdown Toggle */}
        <div className="rounded-xl border border-white/10 bg-[#09090d] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowSignals((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-bold text-gray-300 transition hover:bg-white/5 hover:text-white"
          >
            <span>Inspect AI Signal Breakdown ({selectedMatch.overallConfidence}%)</span>
            {showSignals ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
          {showSignals && (
            <div className="space-y-2.5 border-t border-white/10 p-3">
              {signals.map((sig) => (
                <div key={sig.label} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-gray-300">{sig.label}</span>
                    <span className="font-mono font-bold text-white">{sig.value}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${sig.value}%` }}
                      transition={{ duration: 0.5 }}
                      className={`h-full rounded-full ${sig.bar}`}
                    />
                  </div>
                </div>
              ))}
              <p className="border-t border-white/10 pt-2 text-[11px] leading-relaxed text-gray-400">
                {selectedMatch.reasoning}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
