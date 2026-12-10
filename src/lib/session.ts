import crypto from 'node:crypto';
import { UserRole, UserSession } from './types';

export const SESSION_COOKIE_NAME = 'casetrace_session';

const globalForSecret = globalThis as typeof globalThis & {
  __casetraceEphemeralSecret?: string;
};

function getSecret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  if (!globalForSecret.__casetraceEphemeralSecret) {
    globalForSecret.__casetraceEphemeralSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForSecret.__casetraceEphemeralSecret;
}

export interface SignedSessionPayload {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  badgeId: string;
  avatarInitials: string;
  exp: number;
}

export function signSessionToken(user: UserSession): string {
  const payload: SignedSessionPayload = {
    ...user,
    exp: Date.now() + 24 * 60 * 60 * 1000
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SignedSessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SignedSessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    if (parsed.role !== 'student' && parsed.role !== 'officer') return null;
    return parsed;
  } catch {
    return null;
  }
}
