'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AgentLogEntry,
  CampusZone,
  CaseItem,
  ItemCategory,
  MatchCase
} from '@/lib/types';
import { createInitialItems, createInitialMatchesAndLogs } from '@/lib/seedData';
import { useAuth } from './AuthProvider';

interface SubmitPayload {
  type: 'lost' | 'found';
  title: string;
  category: ItemCategory;
  zone: CampusZone;
  description: string;
  timestamp: string;
  imageUrl: string;
}

interface CampusStoreContextValue {
  items: CaseItem[];
  matches: MatchCase[];
  logs: AgentLogEntry[];
  toast: string | null;
  showToast: (msg: string) => void;
  dismissToast: () => void;
  submitItem: (payload: SubmitPayload) => Promise<MatchCase | null>;
  runMatchScan: () => Promise<void>;
  verifyAnswer: (matchId: string, answer: string) => Promise<void>;
  adminApproveMatch: (matchId: string) => Promise<void>;
  adminConfirmHandover: (matchId: string) => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const CampusStoreContext = createContext<CampusStoreContextValue | null>(null);

function buildSanitizedInitial() {
  const rawItems = createInitialItems();
  const { matches, logs } = createInitialMatchesAndLogs(rawItems);
  const items = rawItems.map((item) => {
    const { hiddenAnswers: _secret, ...safeClues } = item.clues;
    return { ...item, clues: safeClues };
  });
  return { items, matches, logs };
}

export function CampusStoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [fallback] = useState(buildSanitizedInitial);
  const [items, setItems] = useState<CaseItem[]>(fallback.items);
  const [matches, setMatches] = useState<MatchCase[]>(fallback.matches);
  const [logs, setLogs] = useState<AgentLogEntry[]>(fallback.logs);
  const [toast, setToast] = useState<string | null>(null);

  const applyServerState = (state: {
    items?: CaseItem[];
    matches?: MatchCase[];
    logs?: AgentLogEntry[];
  }) => {
    if (state.items) setItems(state.items);
    if (state.matches) setMatches(state.matches);
    if (state.logs) setLogs(state.logs);
  };

  useEffect(() => {
    fetch('/api/cases')
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) applyServerState(data);
      })
      .catch(() => {});
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3600);
  };

  const dismissToast = () => setToast(null);

  const runMatchScan = async () => {
    const res = await fetch('/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'scan' })
    });
    const data = await res.json();
    if (data.ok && data.state) {
      applyServerState(data.state);
      showToast(`AI Scan complete — ${data.state.matches.length} matches active.`);
    }
  };

  const submitItem = async (payload: SubmitPayload): Promise<MatchCase | null> => {
    const res = await fetch('/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        reporterName: user?.name || 'Campus User',
        reporterEmail: user?.email || 'user@university.edu'
      })
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'Failed to submit item');
      return null;
    }
    if (data.state) applyServerState(data.state);
    if (data.linkedMatch) {
      showToast(`Scanned! Matched with ${data.linkedMatch.overallConfidence}% confidence.`);
      return data.linkedMatch;
    }
    showToast(`"${payload.title}" logged! Volty will notify you on a match.`);
    return null;
  };

  const verifyAnswer = async (matchId: string, answer: string) => {
    const res = await fetch('/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        matchId,
        answer,
        verifiedBy: user?.name || 'Volty Verifier'
      })
    });
    const data = await res.json();
    if (data.state) applyServerState(data.state);
    if (data.passed && data.handoffPass) {
      showToast(`Verified! Your Pickup PIN is ${data.handoffPass.pin}`);
    } else if (data.error) {
      showToast(data.error);
    }
  };

  const adminApproveMatch = async (matchId: string) => {
    const res = await fetch('/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'approve',
        matchId,
        officerName: user?.name || 'Desk Officer'
      })
    });
    const data = await res.json();
    if (data.ok && data.state) {
      applyServerState(data.state);
      showToast(`Approved ${matchId} and issued Pickup PIN.`);
    } else if (data.error) {
      showToast(data.error);
    }
  };

  const adminConfirmHandover = async (matchId: string) => {
    const res = await fetch('/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'handover',
        matchId,
        officerName: user?.name || 'Desk Officer'
      })
    });
    const data = await res.json();
    if (data.ok && data.state) {
      applyServerState(data.state);
      showToast(`Handover confirmed for ${matchId}!`);
    } else if (data.error) {
      showToast(data.error);
    }
  };

  const resetDemoData = async () => {
    const res = await fetch('/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset' })
    });
    const data = await res.json();
    if (data.ok && data.state) {
      applyServerState(data.state);
      showToast('Demo data reset to initial state.');
    }
  };

  return (
    <CampusStoreContext.Provider
      value={{
        items,
        matches,
        logs,
        toast,
        showToast,
        dismissToast,
        submitItem,
        runMatchScan,
        verifyAnswer,
        adminApproveMatch,
        adminConfirmHandover,
        resetDemoData
      }}
    >
      {children}
    </CampusStoreContext.Provider>
  );
}

export function useCampusStore() {
  const ctx = useContext(CampusStoreContext);
  if (!ctx) throw new Error('useCampusStore must be used inside CampusStoreProvider');
  return ctx;
}
