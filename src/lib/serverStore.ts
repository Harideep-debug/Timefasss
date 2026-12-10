import fs from 'node:fs';
import path from 'node:path';
import {
  AgentLogEntry,
  CampusZone,
  CaseItem,
  ItemCategory,
  MatchCase,
  VisionClues
} from './types';
import { createInitialItems, createInitialMatchesAndLogs } from './seedData';
import { runMatchDetectiveAgent, scorePair } from './agents/matchAgent';
import { runVisionClueAgent } from './agents/visionAgent';
import { runInterrogatorAgent } from './agents/interrogatorAgent';
import { runHandoffCoordinatorAgent } from './agents/handoffAgent';
import { syncCaseToFirestore, syncMatchToFirestore } from './firebase';

interface StoreData {
  items: CaseItem[];
  matches: MatchCase[];
  logs: AgentLogEntry[];
  failedAttempts: Record<string, number>;
}

const MAX_FAILED_ATTEMPTS = 5;
const STORE_FILE = path.join(process.cwd(), '.casetrace-store.json');

const globalForStore = globalThis as typeof globalThis & {
  __casetraceStore?: StoreData;
  __casetraceWriteTimer?: ReturnType<typeof setTimeout>;
};

function createFreshStore(): StoreData {
  const items = createInitialItems();
  const { matches, logs } = createInitialMatchesAndLogs(items);
  return { items, matches, logs, failedAttempts: {} };
}

/** Schedules a non-blocking async disk write so API routes never stall the event loop. */
function saveStoreToDisk(store: StoreData) {
  if (process.env.CASETRACE_TEST === '1') return;
  if (globalForStore.__casetraceWriteTimer) {
    clearTimeout(globalForStore.__casetraceWriteTimer);
  }
  globalForStore.__casetraceWriteTimer = setTimeout(() => {
    void fs.promises.writeFile(STORE_FILE, JSON.stringify(store), 'utf8').catch(() => {});
  }, 50);
}

function loadStoreFromDisk(): StoreData | null {
  if (process.env.CASETRACE_TEST === '1') return null;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as StoreData;
      if (Array.isArray(parsed.items) && Array.isArray(parsed.matches)) {
        return {
          items: parsed.items,
          matches: parsed.matches,
          logs: Array.isArray(parsed.logs) ? parsed.logs : [],
          failedAttempts: parsed.failedAttempts || {}
        };
      }
    }
  } catch {
    // ignore corrupt cache and recreate
  }
  return null;
}

export function getServerStore(): StoreData {
  if (!globalForStore.__casetraceStore) {
    globalForStore.__casetraceStore = loadStoreFromDisk() || createFreshStore();
  }
  return globalForStore.__casetraceStore;
}

export function sanitizeItemForClient(item: CaseItem): CaseItem {
  const { hiddenAnswers: _secret, ...safeClues } = item.clues;
  return {
    ...item,
    clues: safeClues
  };
}

export function getSanitizedState() {
  const store = getServerStore();
  return {
    items: store.items.map(sanitizeItemForClient),
    matches: store.matches,
    logs: store.logs
  };
}

function appendLog(store: StoreData, entry: Omit<AgentLogEntry, 'id' | 'timestamp'>) {
  store.logs.unshift({
    ...entry,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString()
  });
  if (store.logs.length > 100) store.logs.length = 100;
}

export async function addServerItem(input: {
  type: 'lost' | 'found';
  title: string;
  category: ItemCategory;
  zone: CampusZone;
  description: string;
  timestamp: string;
  imageUrl: string;
  reporterName: string;
  reporterEmail: string;
}) {
  const store = getServerStore();
  const clues: VisionClues = await runVisionClueAgent({
    title: input.title,
    description: input.description,
    category: input.category,
    imageUrl: input.imageUrl
  });

  const prefix = input.type === 'lost' ? 'CASE-' : 'CLUE-';
  const baseNum = input.type === 'lost' ? 424 : 129;
  const maxNum = store.items.reduce((max, item) => {
    if (!item.id.startsWith(prefix)) return max;
    const n = Number.parseInt(item.id.slice(prefix.length), 10);
    return Number.isFinite(n) && n > max ? n : max;
  }, baseNum);
  const newId = `${prefix}${maxNum + 1}`;

  const newItem: CaseItem = {
    id: newId,
    type: input.type,
    title: input.title,
    category: clues.category || input.category,
    description: input.description,
    zone: input.zone,
    timestamp: input.timestamp,
    imageUrl: input.imageUrl,
    reporterName: input.reporterName,
    reporterEmail: input.reporterEmail,
    isSensitive: input.type === 'found',
    clues,
    status: 'open'
  };

  store.items.unshift(newItem);

  appendLog(store, {
    agent: 'VISION_AGENT',
    targetAgent: 'MATCH_AGENT',
    level: 'scan',
    caseRef: newId,
    message: `Scanned ${newId} via ${clues.engine} ("${clues.brandOrModel}") and passed clues to Smart Matcher.`
  });

  const counterparts = store.items.filter((i) => i.type !== newItem.type && i.category === newItem.category);
  let bestCounterpart: CaseItem | null = null;
  let bestEval: ReturnType<typeof scorePair> | null = null;

  for (const other of counterparts) {
    const lost = newItem.type === 'lost' ? newItem : other;
    const found = newItem.type === 'found' ? newItem : other;
    const evaluation = scorePair(lost, found);
    if (evaluation.overallConfidence >= 55 && (!bestEval || evaluation.overallConfidence > bestEval.overallConfidence)) {
      bestEval = evaluation;
      bestCounterpart = other;
    }
  }

  let linkedMatch: MatchCase | null = null;
  if (bestCounterpart && bestEval) {
    const lost = newItem.type === 'lost' ? newItem : bestCounterpart;
    const found = newItem.type === 'found' ? newItem : bestCounterpart;
    const exists = store.matches.find((m) => m.lostItemId === lost.id && m.foundItemId === found.id);

    if (!exists) {
      const matchId = `MATCH-${801 + store.matches.length}`;
      linkedMatch = {
        id: matchId,
        lostItemId: lost.id,
        foundItemId: found.id,
        overallConfidence: bestEval.overallConfidence,
        breakdown: bestEval.breakdown,
        reasoning: bestEval.reasoning,
        zoneDistanceLabel: bestEval.zoneDistanceLabel,
        timeDeltaLabel: bestEval.timeDeltaLabel,
        status: 'pending_verification',
        unblurred: false,
        verificationChat: [
          {
            id: `vmsg-${Date.now()}-init`,
            sender: 'interrogator',
            text: `I've matched ${lost.id} with a protected recovery (${found.id}). Before unlocking the photo, please verify: ${found.clues.verificationQuestions[0]}`,
            timestamp: new Date().toISOString()
          }
        ]
      };
      store.matches.unshift(linkedMatch);
      appendLog(store, {
        agent: 'MATCH_AGENT',
        targetAgent: 'INTERROGATOR_AGENT',
        level: 'match',
        caseRef: matchId,
        message: `Matched ${lost.id} ↔ ${found.id} (${bestEval.overallConfidence}%). Ready for ownership check.`
      });
    } else {
      linkedMatch = exists;
    }
  }

  saveStoreToDisk(store);
  void syncCaseToFirestore(newItem);
  if (linkedMatch) void syncMatchToFirestore(linkedMatch);
  return {
    item: sanitizeItemForClient(newItem),
    linkedMatch,
    state: getSanitizedState()
  };
}

export function runServerMatchScan() {
  const store = getServerStore();
  const lost = store.items.filter((i) => i.type === 'lost');
  const found = store.items.filter((i) => i.type === 'found');
  store.matches = runMatchDetectiveAgent(lost, found, store.matches);

  appendLog(store, {
    agent: 'MATCH_AGENT',
    targetAgent: 'INTERROGATOR_AGENT',
    level: 'match',
    message: `Campus AI sweep complete: ${store.matches.length} matches active.`
  });

  saveStoreToDisk(store);
  return getSanitizedState();
}

export async function verifyServerAnswer(input: {
  matchId: string;
  answer: string;
  verifiedBy: string;
}) {
  const store = getServerStore();
  const match = store.matches.find((m) => m.id === input.matchId);
  if (!match) return { error: 'Match not found', status: 404 as const };

  const foundItem = store.items.find((i) => i.id === match.foundItemId);
  if (!foundItem) return { error: 'Found item not found', status: 404 as const };

  if (match.status === 'verified_handoff' && match.handoffPass) {
    return {
      ok: true,
      passed: true,
      score: 100,
      reply: `Already verified! Use Pickup PIN ${match.handoffPass.pin} at ${match.handoffPass.deskLocation}.`,
      handoffPass: match.handoffPass,
      state: getSanitizedState()
    };
  }

  const failures = store.failedAttempts[match.id] || 0;
  if (failures >= MAX_FAILED_ATTEMPTS) {
    return {
      error: 'Too many failed verification attempts. Please visit the Campus Security Desk in person.',
      status: 429 as const
    };
  }

  const questionIndex =
    match.verificationChat.filter((m) => m.sender === 'claimant').length >= 1 ? 1 : 0;

  const result = await runInterrogatorAgent(input.answer, foundItem, questionIndex);

  const claimantMsg = {
    id: `vmsg-${Date.now()}-c`,
    sender: 'claimant' as const,
    text: input.answer,
    timestamp: new Date().toISOString()
  };

  const replyText = result.nextQuestion
    ? `${result.reply} ${result.nextQuestion}`
    : result.reply;

  const agentMsg = {
    id: `vmsg-${Date.now()}-a`,
    sender: 'interrogator' as const,
    text: replyText,
    timestamp: new Date().toISOString()
  };

  match.verificationChat.push(claimantMsg, agentMsg);

  let handoffPass = match.handoffPass;
  if (result.passed) {
    store.failedAttempts[match.id] = 0;
    match.status = 'verified_handoff';
    match.unblurred = true;
    handoffPass = runHandoffCoordinatorAgent(match.id, foundItem.zone, input.verifiedBy);
    match.handoffPass = handoffPass;

    appendLog(store, {
      agent: 'HANDOFF_AGENT',
      level: 'handoff',
      caseRef: handoffPass.passCode,
      message: `Verified ${match.id} and issued Pickup PIN ${handoffPass.pin}.`
    });
  } else {
    if (!result.nextQuestion) {
      store.failedAttempts[match.id] = failures + 1;
    }
    match.status = 'verifying';
    appendLog(store, {
      agent: 'INTERROGATOR_AGENT',
      level: 'verify',
      caseRef: match.id,
      message: `Evaluated verification step for ${match.id} (${result.score}% clue fit).`
    });
  }

  saveStoreToDisk(store);
  void syncMatchToFirestore(match);
  return {
    ok: true,
    ...result,
    handoffPass,
    state: getSanitizedState()
  };
}

export function adminApproveServerMatch(matchId: string, officerName: string) {
  const store = getServerStore();
  const match = store.matches.find((m) => m.id === matchId);
  if (!match) return null;
  const foundItem = store.items.find((i) => i.id === match.foundItemId);
  if (!foundItem) return null;

  const pass =
    match.handoffPass ||
    runHandoffCoordinatorAgent(matchId, foundItem.zone, officerName);

  store.failedAttempts[matchId] = 0;
  match.status = 'verified_handoff';
  match.unblurred = true;
  match.handoffPass = pass;
  match.verificationChat.push({
    id: `vmsg-${Date.now()}-adm`,
    sender: 'system',
    text: `Approved in person by ${officerName}. Pickup PIN ${pass.pin} issued.`,
    timestamp: new Date().toISOString()
  });

  appendLog(store, {
    agent: 'HANDOFF_AGENT',
    level: 'handoff',
    caseRef: pass.passCode,
    message: `Desk Officer approved ${matchId} and issued PIN ${pass.pin}.`
  });

  saveStoreToDisk(store);
  void syncMatchToFirestore(match);
  return getSanitizedState();
}

export function adminConfirmServerHandover(matchId: string, officerName: string) {
  const store = getServerStore();
  const match = store.matches.find((m) => m.id === matchId);
  if (!match || match.status !== 'verified_handoff') return null;

  match.handedOverAt = match.handedOverAt || new Date().toISOString();
  const lostItem = store.items.find((i) => i.id === match.lostItemId);
  const foundItem = store.items.find((i) => i.id === match.foundItemId);
  if (lostItem) lostItem.status = 'verified_handoff';
  if (foundItem) foundItem.status = 'verified_handoff';

  appendLog(store, {
    agent: 'HANDOFF_AGENT',
    level: 'handoff',
    caseRef: matchId,
    message: `Handover completed for ${matchId} by ${officerName}.`
  });

  saveStoreToDisk(store);
  void syncMatchToFirestore(match);
  return getSanitizedState();
}

export function resetServerStore() {
  globalForStore.__casetraceStore = createFreshStore();
  saveStoreToDisk(globalForStore.__casetraceStore);
  return getSanitizedState();
}
