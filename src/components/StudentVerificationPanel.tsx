'use client';

import React, { useState } from 'react';
import {
  MapPin,
  Clock,
  KeyRound,
  Copy,
  Check,
  Send,
  Sparkles,
  ExternalLink,
  CalendarPlus,
  ShieldCheck,
  Download
} from 'lucide-react';
import { CaseItem, MatchCase } from '@/lib/types';
import { ConfidenceRing, PrivacyBlurImage } from './MotionWidgets';
import { QrCodeSvg } from './QrCodeSvg';

interface StudentVerificationPanelProps {
  selectedMatch: MatchCase | null;
  lostItem: CaseItem | null;
  foundItem: CaseItem | null;
  onVerifyAnswer: (matchId: string, answer: string) => Promise<void>;
  onCopyPin: (pin: string) => void;
}

/**
 * Focused 2-step ownership verification chat and Campus Recovery Pass panel
 * for students claiming a matched campus item.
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

  if (!selectedMatch || !lostItem || !foundItem) {
    return (
      <div className="volty-card sticky top-24 rounded-2xl p-8 text-center text-sm font-semibold text-volty-muted">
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

  const handleDownloadPass = () => {
    if (!selectedMatch.handoffPass) return;
    const pass = selectedMatch.handoffPass;
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>CaseTrace Recovery Pass ${esc(pass.passCode)}</title><style>body{font-family:system-ui,sans-serif;background:#faf6ee;color:#141414;padding:32px}.card{max-width:440px;margin:0 auto;background:#fff;border:3px solid #141414;border-radius:18px;padding:24px;box-shadow:6px 6px 0 #141414}.pin{font-family:monospace;font-size:32px;font-weight:800;letter-spacing:6px;background:#ffc53d;border:2px solid #141414;border-radius:12px;padding:10px 14px;text-align:center;margin:14px 0}</style></head><body><div class="card"><h2>CaseTrace Campus Recovery Pass</h2><p><strong>Item:</strong> ${esc(lostItem.title)}</p><p><strong>Pass Code:</strong> ${esc(pass.passCode)}</p><div class="pin">${esc(pass.pin)}</div><p><strong>Pickup Desk:</strong> ${esc(pass.deskLocation)}</p><p><strong>Window:</strong> ${esc(pass.pickupWindow)}</p><p><strong>QR Payload:</strong> <code>${esc(pass.qrPayload || pass.passCode)}</code></p></div></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pass.passCode}-recovery-pass.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="volty-card sticky top-24 rounded-2xl overflow-hidden">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between border-b-2 border-volty-ink/15 pb-3">
          <div>
            <div className="text-xs font-bold text-volty-muted">
              {selectedMatch.status === 'verified_handoff'
                ? 'Verification Complete'
                : `Ownership Check · Step ${currentStep} of 2`}
            </div>
            <div className="text-sm font-extrabold">{lostItem.title}</div>
          </div>
          <ConfidenceRing score={selectedMatch.overallConfidence} size={46} />
        </div>

        <PrivacyBlurImage
          src={foundItem.imageUrl}
          alt={foundItem.title}
          protectedMode={foundItem.isSensitive}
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

            <div className="mt-2.5 flex items-center justify-between gap-2.5 rounded-xl border-2 border-volty-ink bg-volty-shell p-2.5">
              <div className="flex items-center gap-2.5">
                <QrCodeSvg
                  value={
                    selectedMatch.handoffPass.qrPayload ||
                    `CASETRACE|${selectedMatch.handoffPass.passCode}|${selectedMatch.handoffPass.pin}`
                  }
                  size={62}
                  className="shrink-0"
                />
                <div>
                  <div className="flex items-center gap-1 text-[10px] font-bold text-volty-muted">
                    <KeyRound className="h-3 w-3 text-volty-ink" aria-hidden="true" />
                    6-Digit Pickup PIN
                  </div>
                  <div className="font-mono text-xl font-extrabold tracking-widest">
                    {selectedMatch.handoffPass.pin}
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(selectedMatch.handoffPass!.pin)}
                  className="volty-btn flex items-center justify-center gap-1 rounded-lg bg-volty-yellow px-2.5 py-1.5 text-[11px] font-extrabold"
                >
                  {copiedPin ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                  {copiedPin ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPass}
                  aria-label="Download offline Recovery Pass"
                  className="volty-btn flex items-center justify-center gap-1 rounded-lg bg-volty-paper px-2.5 py-1 text-[10px] font-extrabold"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  Save Pass
                </button>
              </div>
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
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{selectedMatch.handoffPass.pickupWindow}</span>
                </span>
                {selectedMatch.handoffPass.calendarUrl && (
                  <a
                    href={selectedMatch.handoffPass.calendarUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-volty-ink bg-volty-yellow px-2 py-0.5 text-[10px] font-extrabold text-volty-ink hover:bg-volty-shell shrink-0"
                  >
                    <CalendarPlus className="h-2.5 w-2.5" aria-hidden="true" />
                    Book Slot
                  </a>
                )}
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
        {/* Chain-of-Custody Audit Trail */}
        <div className="rounded-xl border-2 border-volty-ink bg-volty-shell p-3">
          <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-volty-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-volty-accent" aria-hidden="true" />
            Chain-of-Custody Trail
          </div>
          <ol className="grid grid-cols-2 gap-1.5 text-[11px] font-semibold">
            {[
              { label: '1. Reported', done: true },
              { label: '2. Vision Tagged', done: true },
              { label: '3. AI Matched', done: true },
              {
                label: selectedMatch.handedOverAt
                  ? '4. Desk Signed Off'
                  : selectedMatch.status === 'verified_handoff'
                    ? '4. PIN & QR Issued'
                    : '4. Ownership Check',
                done: selectedMatch.status === 'verified_handoff'
              }
            ].map((step) => (
              <li
                key={step.label}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 ${
                  step.done
                    ? 'border-volty-ink bg-volty-teal/30 text-volty-ink'
                    : 'border-volty-ink/20 bg-volty-paper text-volty-muted'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    step.done ? 'bg-volty-ink' : 'bg-volty-muted/40'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{step.label}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
