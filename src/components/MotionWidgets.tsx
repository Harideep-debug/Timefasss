'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock,
  Unlock,
  Scan,
  Sparkles,
  Eye,
  GitCompare,
  MessageSquare,
  TicketCheck,
  CheckCircle2
} from 'lucide-react';
import { PipelineStage } from '@/lib/types';

export function ConfidenceRing({ score, size = 56 }: { score: number; size?: number }) {
  const strokeWidth = 4.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;

  const color =
    score >= 85 ? '#2ec4b6' : score >= 70 ? '#78b8f9' : '#5667ff';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="#09090d"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center leading-none">
        <span className="font-mono text-xs font-bold text-white">{score}%</span>
        <span className="text-[7px] font-semibold tracking-wider text-gray-400">MATCH</span>
      </div>
    </div>
  );
}

export function EvidenceScanBeam({ active }: { active: boolean }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-xl bg-indigo-950/30"
        >
          <motion.div
            initial={{ top: '-10%' }}
            animate={{ top: ['0%', '100%', '0%'] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#78b8f9] to-transparent shadow-[0_0_18px_4px_rgba(120,184,249,0.75)]"
          />
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-lg border border-[#78b8f9]/40 bg-black/85 px-2 py-1 font-mono text-[10px] font-semibold text-[#78b8f9]">
            <Scan className="h-3 w-3 animate-pulse" aria-hidden="true" />
            GEMINI SCANNING...
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function PrivacyBlurImage({
  src,
  alt,
  protectedMode,
  unblurred,
  scanning = false,
  className = 'h-32 w-full'
}: {
  src: string;
  alt: string;
  protectedMode?: boolean;
  unblurred?: boolean;
  scanning?: boolean;
  className?: string;
}) {
  const isBlurred = Boolean(protectedMode && !unblurred);

  return (
    <div className={`relative overflow-hidden rounded-xl border border-white/12 bg-[#09090d] ${className}`}>
      <motion.img
        src={src}
        alt={alt}
        animate={{
          filter: isBlurred ? 'blur(12px) brightness(0.65)' : 'blur(0px) brightness(1)',
          scale: isBlurred ? 1.06 : 1
        }}
        transition={{ type: 'spring', stiffness: 180, damping: 22 }}
        className="h-full w-full object-cover"
      />

      <EvidenceScanBeam active={scanning} />

      <AnimatePresence>
        {isBlurred && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 bg-black/45 p-2 text-center backdrop-blur-[2px]"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#78b8f9]/50 bg-[#5667ff]/25 text-[#78b8f9]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <span className="rounded-md border border-white/15 bg-black/85 px-2 py-0.5 text-[10px] font-semibold text-gray-200">
              Hidden Until Verified
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {protectedMode && unblurred && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-1.5 right-1.5 z-10 flex items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-950/90 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300"
        >
          <Unlock className="h-3 w-3" aria-hidden="true" />
          UNLOCKED
        </motion.div>
      )}
    </div>
  );
}

const AGENTS_META = [
  {
    id: 'SCANNING' as PipelineStage,
    title: '1. Photo Scanner',
    desc: 'Gemini vision clue extraction',
    icon: Eye
  },
  {
    id: 'MATCHING' as PipelineStage,
    title: '2. Smart Matcher',
    desc: 'Scores photo, zone & time',
    icon: GitCompare
  },
  {
    id: 'VERIFYING' as PipelineStage,
    title: '3. Ownership Check',
    desc: '2-step secret verification',
    icon: MessageSquare
  },
  {
    id: 'VERIFIED' as PipelineStage,
    title: '4. Pickup Pass',
    desc: 'Issues 6-digit desk PIN',
    icon: TicketCheck
  }
];

const STAGE_ORDER: PipelineStage[] = ['IDLE', 'SCANNING', 'MATCHING', 'VERIFYING', 'VERIFIED'];

export function AgentPipelineStrip({ activeStage }: { activeStage: PipelineStage }) {
  const activeIdx = STAGE_ORDER.indexOf(activeStage);

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {AGENTS_META.map((agent) => {
        const agentIdx = STAGE_ORDER.indexOf(agent.id);
        const isCurrent = activeStage === agent.id;
        const isDone = activeIdx > agentIdx || (activeStage === 'VERIFIED' && agent.id === 'VERIFIED');
        const Icon = agent.icon;

        return (
          <motion.div
            key={agent.id}
            animate={{ y: isCurrent ? -2 : 0 }}
            className={`relative flex items-start gap-2.5 rounded-xl border p-3 transition-colors ${
              isCurrent
                ? agent.id === 'VERIFIED'
                  ? 'border-emerald-400/60 bg-emerald-500/10 shadow-[0_0_24px_-6px_rgba(16,185,129,0.45)]'
                  : 'border-[#78b8f9]/60 bg-[#5667ff]/15 shadow-[0_0_24px_-6px_rgba(86,103,255,0.5)]'
                : isDone
                ? 'border-emerald-500/30 bg-[#121215]'
                : 'border-white/10 bg-[#121215]/85'
            }`}
          >
            <div
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                isCurrent
                  ? agent.id === 'VERIFIED'
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                    : 'border-[#78b8f9]/50 bg-[#5667ff]/25 text-[#78b8f9]'
                  : isDone
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/10 bg-white/5 text-gray-400'
              }`}
            >
              {isDone && !isCurrent ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-xs font-bold text-white">
                  {agent.title}
                </span>
                {isCurrent && (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#78b8f9] animate-pulse shadow-[0_0_8px_#78b8f9]" />
                )}
              </div>
              <div className="truncate text-[10px] font-medium text-gray-400">{agent.desc}</div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export function ToastBanner({
  message,
  onDismiss
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.95 }}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-[#78b8f9]/50 bg-[#121215]/95 px-4 py-3 text-xs font-semibold text-white shadow-[0_18px_40px_-10px_rgba(86,103,255,0.65)] backdrop-blur-xl"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-[#78b8f9]" aria-hidden="true" />
          <span>{message}</span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="ml-2 rounded px-1 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
