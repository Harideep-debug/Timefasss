import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import Module from 'node:module';
import { NextRequest } from 'next/server';

// Resolve `@/` path aliases to compiled `.test-dist/src/` for API route integration tests
const origResolve = (Module as unknown as { _resolveFilename: (...args: unknown[]) => string })._resolveFilename;
(Module as unknown as { _resolveFilename: (req: string, ...rest: unknown[]) => string })._resolveFilename = function (
  request: string,
  ...rest: unknown[]
) {
  if (request.startsWith('@/')) {
    const mapped = path.join(process.cwd(), '.test-dist', 'src', request.slice(2));
    return origResolve.call(this, mapped, ...rest);
  }
  return origResolve.call(this, request, ...rest);
};

import { extractCluesHeuristic } from '../src/lib/agents/visionAgent';
import {
  scorePair,
  runMatchDetectiveAgent,
  computeSemanticSimilarityWithGemini
} from '../src/lib/agents/matchAgent';
import { runInterrogatorAgent } from '../src/lib/agents/interrogatorAgent';
import { runHandoffCoordinatorAgent } from '../src/lib/agents/handoffAgent';
import { registerServerUser, authenticateServerUser } from '../src/lib/userStore';
import {
  resetServerStore,
  getSanitizedState,
  addServerItem,
  verifyServerAnswer,
  adminApproveServerMatch,
  adminConfirmServerHandover
} from '../src/lib/serverStore';
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken
} from '../src/lib/session';
import { CaseItem } from '../src/lib/types';

test('VisionClueAgent extracts distinguishing marks and 2 verification questions', () => {
  const clues = extractCluesHeuristic({
    title: 'Matte Black Sony WF-1000XM5 Earbuds',
    description: 'Has a holographic astronaut sticker on the lid.',
    category: 'Audio'
  });

  assert.equal(clues.category, 'Audio');
  assert.equal(clues.primaryColor, 'Matte Black');
  assert.equal(clues.brandOrModel, 'Sony WF-1000XM5');
  assert.ok(clues.distinguishingMarks.some((m) => m.toLowerCase().includes('astronaut')));
  assert.equal(clues.verificationQuestions.length, 2);
  assert.ok(clues.hiddenAnswers && clues.hiddenAnswers[0].includes('astronaut'));
});

test('MatchDetectiveAgent scores same-zone matching items higher than mismatched items', () => {
  const lost: CaseItem = {
    id: 'CASE-1',
    type: 'lost',
    title: 'Matte Black Sony Earbuds',
    category: 'Audio',
    description: 'Holographic astronaut sticker on lid',
    zone: 'Central Library',
    timestamp: new Date(Date.now() - 3600_000).toISOString(),
    imageUrl: '',
    reporterName: 'Aarav',
    reporterEmail: 'a@u.edu',
    clues: extractCluesHeuristic({
      title: 'Matte Black Sony Earbuds',
      description: 'Holographic astronaut sticker on lid',
      category: 'Audio'
    }),
    status: 'open'
  };

  const goodFound: CaseItem = {
    ...lost,
    id: 'CLUE-1',
    type: 'found',
    timestamp: new Date(Date.now() - 1800_000).toISOString()
  };

  const badFound: CaseItem = {
    ...lost,
    id: 'CLUE-2',
    type: 'found',
    title: 'White Headphones',
    zone: 'Sports Complex',
    description: 'Plain white headphones',
    clues: extractCluesHeuristic({
      title: 'White Headphones',
      description: 'Plain white headphones',
      category: 'Audio'
    })
  };

  const goodEval = scorePair(lost, goodFound);
  const badEval = scorePair(lost, badFound);

  assert.ok(goodEval.overallConfidence >= 85);
  assert.ok(goodEval.overallConfidence > badEval.overallConfidence);

  const matches = runMatchDetectiveAgent([lost], [goodFound, badFound], []);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].foundItemId, 'CLUE-1');
});

test('InterrogatorAgent rejects wrong clues and passes valid 2-step ownership answers', async () => {
  const foundItem: CaseItem = {
    id: 'CLUE-99',
    type: 'found',
    title: 'Matte Black Sony Earbuds',
    category: 'Audio',
    description: 'Sony WF-1000XM5 with holographic astronaut sticker on lid',
    zone: 'Central Library',
    timestamp: new Date().toISOString(),
    imageUrl: '',
    reporterName: 'Officer',
    reporterEmail: 'o@u.edu',
    clues: extractCluesHeuristic({
      title: 'Matte Black Sony Earbuds',
      description: 'Sony WF-1000XM5 with holographic astronaut sticker on lid',
      category: 'Audio'
    }),
    status: 'open'
  };

  const wrongRes = await runInterrogatorAgent('pink unicorn keychain', foundItem, 0);
  assert.equal(wrongRes.passed, false);
  assert.ok(wrongRes.score < 50);

  const step1 = await runInterrogatorAgent('holographic astronaut sticker', foundItem, 0);
  assert.equal(step1.passed, false);
  assert.ok(step1.nextQuestion, 'Should advance to question 2');

  const step2 = await runInterrogatorAgent('matte black finish', foundItem, 1);
  assert.equal(step2.passed, true);
  assert.ok(step2.score >= 90);
});

test('HandoffCoordinatorAgent generates 6-digit PIN, QR payload, Google Maps & Calendar links', () => {
  const pass = runHandoffCoordinatorAgent('MATCH-801', 'Central Library', 'Aarav Mehta');
  assert.match(pass.pin, /^\d{6}$/);
  assert.ok(pass.deskLocation.includes('Central Library'));
  assert.ok(pass.mapsUrl.startsWith('https://www.google.com/maps/search/'));
  assert.ok(pass.calendarUrl?.startsWith('https://calendar.google.com/calendar/render'));
  assert.ok(pass.qrPayload?.startsWith('CASETRACE|'));
});

test('HMAC session signing rejects tampered tokens and verifies valid tokens', () => {
  const token = signSessionToken({
    id: 'usr-1',
    name: 'Officer Vance',
    email: 'desk.officer@university.edu',
    role: 'officer',
    badgeId: 'DESK-02',
    avatarInitials: 'EV'
  });

  const verified = verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified.role, 'officer');

  const tampered = token.slice(0, -4) + 'XXXX';
  assert.equal(verifySessionToken(tampered), null);
});

test('ServerStore strips hiddenAnswers, enforces 5-attempt lockout, and completes handover', async () => {
  process.env.CASETRACE_TEST = '1';
  const initial = resetServerStore();
  assert.ok(initial.items.length >= 10);
  for (const item of initial.items) {
    assert.equal(item.clues.hiddenAnswers, undefined, 'hiddenAnswers must never leak to client');
  }

  const added = await addServerItem({
    type: 'lost',
    title: 'Brass Dorm & Lab Keyset',
    category: 'Keys',
    zone: 'Innovation Lab',
    description: 'Two brass keys on a red LAB-4 lanyard tag',
    timestamp: new Date(Date.now() - 3600_000).toISOString(),
    imageUrl: '',
    reporterName: 'Test Student',
    reporterEmail: 'test@u.edu'
  });

  assert.ok(added.linkedMatch, 'Adding lost keyset should match pre-seeded CLUE-127');
  assert.equal(added.item.clues.hiddenAnswers, undefined);

  const matchId = added.linkedMatch.id;
  const v1 = await verifyServerAnswer({ matchId, answer: 'red LAB-4 lanyard', verifiedBy: 'Test Student' });
  assert.equal('error' in v1, false);

  const v2 = await verifyServerAnswer({ matchId, answer: 'two keys on split ring', verifiedBy: 'Test Student' });
  assert.equal('error' in v2, false);
  if (!('error' in v2)) {
    assert.equal(v2.passed, true);
    assert.ok(v2.handoffPass?.pin);
  }

  const afterHandover = adminConfirmServerHandover(matchId, 'Officer Vance');
  assert.ok(afterHandover);
  assert.ok(afterHandover.matches.find((m) => m.id === matchId)?.handedOverAt);

  // Test 5-attempt lockout on an unverified match
  const stateNow = getSanitizedState();
  const pending = stateNow.matches.find((m) => m.status !== 'verified_handoff');
  if (pending) {
    for (let i = 0; i < 5; i++) {
      await verifyServerAnswer({ matchId: pending.id, answer: 'completely wrong guess', verifiedBy: 'Test' });
    }
    const locked = await verifyServerAnswer({ matchId: pending.id, answer: 'another guess', verifiedBy: 'Test' });
    assert.equal('error' in locked, true);
    if ('error' in locked) assert.equal(locked.status, 429);

    const approved = adminApproveServerMatch(pending.id, 'Officer Vance');
    assert.ok(approved?.matches.find((m) => m.id === pending.id)?.unblurred);
  }
});

test('API Routes integration: /api/auth/session, /api/cases, /api/analyze, /api/verify', async () => {
  process.env.CASETRACE_TEST = '1';
  resetServerStore();

  const casesRoute = await import('../src/app/api/cases/route');
  const analyzeRoute = await import('../src/app/api/analyze/route');
  const verifyRoute = await import('../src/app/api/verify/route');
  const sessionRoute = await import('../src/app/api/auth/session/route');

  // 1. Unauthorized officer action returns 403
  const unauthApprove = new NextRequest('http://localhost/api/cases', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'approve', matchId: 'MATCH-801' })
  });
  const unauthRes = await casesRoute.POST(unauthApprove);
  assert.equal(unauthRes.status, 403);

  // 2. Session route issues signed cookie for officer
  const loginReq = new NextRequest('http://localhost/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user: {
        id: 'usr-off',
        name: 'Officer Vance',
        email: 'desk.officer@university.edu',
        role: 'officer',
        badgeId: 'DESK-02',
        avatarInitials: 'EV'
      }
    })
  });
  const loginRes = await sessionRoute.POST(loginReq);
  assert.equal(loginRes.status, 200);
  const cookie = loginRes.cookies.get(SESSION_COOKIE_NAME);
  assert.ok(cookie?.value);

  // 3. Authorized officer approve returns 200
  const authApprove = new NextRequest('http://localhost/api/cases', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `${SESSION_COOKIE_NAME}=${cookie.value}`
    },
    body: JSON.stringify({ action: 'approve', matchId: 'MATCH-801' })
  });
  const authRes = await casesRoute.POST(authApprove);
  assert.equal(authRes.status, 200);

  // 4. Analyze route rejects invalid image payload with 400
  const badAnalyze = new NextRequest('http://localhost/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Keys', description: 'Found keys', imageUrl: 'http://evil.example/a.png' })
  });
  const badAnalyzeRes = await analyzeRoute.POST(badAnalyze);
  assert.equal(badAnalyzeRes.status, 400);

  // 5. Verify route returns 404 for unknown matchId
  const missingVerify = new NextRequest('http://localhost/api/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ matchId: 'MATCH-9999', answer: 'test' })
  });
  const missingVerifyRes = await verifyRoute.POST(missingVerify);
  assert.equal(missingVerifyRes.status, 404);

  // 6. Cases route rejects invalid category or zone with 400
  const badZoneReq = new NextRequest('http://localhost/api/cases', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'lost',
      title: 'Blue Pen',
      description: 'Found near quad',
      category: 'Audio',
      zone: 'InvalidZone'
    })
  });
  const badZoneRes = await casesRoute.POST(badZoneReq);
  assert.equal(badZoneRes.status, 400);

  // 7. Handover route rejects unverified matchId
  const unverifiedHandover = new NextRequest('http://localhost/api/cases', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `${SESSION_COOKIE_NAME}=${cookie.value}`
    },
    body: JSON.stringify({ action: 'handover', matchId: 'MATCH-802' })
  });
  const unverifiedHandoverRes = await casesRoute.POST(unverifiedHandover);
  assert.equal(unverifiedHandoverRes.status, 404);
});

test('Semantic similarity helper falls back cleanly when GEMINI_API_KEY is unset', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  const res = await computeSemanticSimilarityWithGemini(
    'black sony earbuds astronaut sticker',
    'matte black sony earbuds with astronaut decal'
  );
  if (prev) process.env.GEMINI_API_KEY = prev;
  assert.ok(res.score > 20);
});

test('MatchDetectiveAgent handles malformed timestamps without returning NaN', () => {
  const lost: CaseItem = {
    id: 'CASE-BAD-TIME',
    type: 'lost',
    title: 'Silver Keychain',
    category: 'Keys',
    description: 'Silver key ring',
    zone: 'Central Library',
    timestamp: 'not-a-valid-date',
    imageUrl: '',
    reporterName: 'Aarav',
    reporterEmail: 'a@u.edu',
    clues: extractCluesHeuristic({
      title: 'Silver Keychain',
      description: 'Silver key ring',
      category: 'Keys'
    }),
    status: 'open'
  };
  const found: CaseItem = { ...lost, id: 'CLUE-BAD-TIME', type: 'found' };
  const result = scorePair(lost, found);
  assert.ok(Number.isFinite(result.overallConfidence));
  assert.equal(result.timeDeltaLabel, 'Timeline unverified');
});

test('Server userStore hashes passwords with scrypt and rejects invalid credentials', () => {
  const created = registerServerUser('Maya Lin', 'maya@university.edu', 'campus2026!', 'student');
  assert.equal(created.email, 'maya@university.edu');

  const bad = authenticateServerUser('maya@university.edu', 'wrongpass');
  assert.equal(bad.ok, false);

  const good = authenticateServerUser('maya@university.edu', 'campus2026!');
  assert.equal(good.ok, true);
  if (good.ok) assert.equal(good.user.name, 'Maya Lin');
});
