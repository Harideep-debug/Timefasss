import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import Module from 'node:module';
import { NextRequest } from 'next/server';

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

import { parseGeminiJson } from '../src/lib/agents/geminiJson';
import { resetServerStore, verifyServerAnswer } from '../src/lib/serverStore';
import { SESSION_COOKIE_NAME, signSessionToken, verifySessionToken } from '../src/lib/session';

test('parseGeminiJson strips markdown fences and parses valid JSON', () => {
  const fenced = '```json\n{"category":"Audio","confidence":0.95}\n```';
  const parsed = parseGeminiJson<{ category: string; confidence: number }>(fenced);
  assert.equal(parsed.category, 'Audio');
  assert.equal(parsed.confidence, 0.95);

  const plain = '{"matchesClue":true}';
  assert.equal(parseGeminiJson<{ matchesClue: boolean }>(plain).matchesClue, true);
  assert.throws(() => parseGeminiJson('not-json'));
});

test('Session route supports signup, wrong-password 401, valid signin, and signout', async () => {
  process.env.CASETRACE_TEST = '1';
  const sessionRoute = await import('../src/app/api/auth/session/route');

  const signupReq = new NextRequest('http://localhost/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'signup',
      name: 'Riya Sharma',
      email: 'riya@university.edu',
      password: 'Password99!',
      role: 'student'
    })
  });
  const signupRes = await sessionRoute.POST(signupReq);
  assert.equal(signupRes.status, 200);
  const signupData = await signupRes.json();
  assert.equal(signupData.user.email, 'riya@university.edu');

  const badLoginReq = new NextRequest('http://localhost/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'signin',
      email: 'riya@university.edu',
      password: 'wrong-password'
    })
  });
  const badLoginRes = await sessionRoute.POST(badLoginReq);
  assert.equal(badLoginRes.status, 401);

  const goodLoginReq = new NextRequest('http://localhost/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'signin',
      email: 'riya@university.edu',
      password: 'Password99!'
    })
  });
  const goodLoginRes = await sessionRoute.POST(goodLoginReq);
  assert.equal(goodLoginRes.status, 200);
  const cookie = goodLoginRes.cookies.get(SESSION_COOKIE_NAME);
  assert.ok(cookie?.value);

  const getReq = new NextRequest('http://localhost/api/auth/session', {
    headers: { Cookie: `${SESSION_COOKIE_NAME}=${cookie.value}` }
  });
  const getRes = await sessionRoute.GET(getReq);
  const getData = await getRes.json();
  assert.equal(getData.ok, true);
  assert.equal(getData.user.name, 'Riya Sharma');

  const signoutReq = new NextRequest('http://localhost/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'signout' })
  });
  const signoutRes = await sessionRoute.POST(signoutReq);
  assert.equal(signoutRes.status, 200);
});

test('verifyServerAnswer is idempotent after verified_handoff and preserves Pickup PIN', async () => {
  process.env.CASETRACE_TEST = '1';
  delete process.env.GEMINI_API_KEY;
  resetServerStore();

  const step1 = await verifyServerAnswer({
    matchId: 'MATCH-801',
    answer: 'holographic astronaut sticker',
    verifiedBy: 'Aarav'
  });
  assert.equal('error' in step1, false);

  const step2 = await verifyServerAnswer({
    matchId: 'MATCH-801',
    answer: 'matte black finish',
    verifiedBy: 'Aarav'
  });
  assert.equal('error' in step2, false);
  if (!('error' in step2)) {
    assert.equal(step2.passed, true);
    const issuedPin = step2.handoffPass?.pin;
    assert.match(issuedPin || '', /^\d{6}$/);

    // Subsequent call must return the exact same PIN rather than regenerating
    const repeat = await verifyServerAnswer({
      matchId: 'MATCH-801',
      answer: 'matte black finish',
      verifiedBy: 'Aarav'
    });
    assert.equal('error' in repeat, false);
    if (!('error' in repeat)) {
      assert.equal(repeat.handoffPass?.pin, issuedPin);
    }
  }
});

test('Session tokens work with process-ephemeral CSPRNG secret when env vars are unset', () => {
  const prevSecret = process.env.SESSION_SECRET;
  const prevGemini = process.env.GEMINI_API_KEY;
  delete process.env.SESSION_SECRET;
  delete process.env.GEMINI_API_KEY;

  const token = signSessionToken({
    id: 'u-csprng',
    name: 'Test User',
    email: 't@u.edu',
    role: 'student',
    badgeId: 'STU-1',
    avatarInitials: 'TU'
  });
  const verified = verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified?.id, 'u-csprng');

  if (prevSecret) process.env.SESSION_SECRET = prevSecret;
  if (prevGemini) process.env.GEMINI_API_KEY = prevGemini;
});
