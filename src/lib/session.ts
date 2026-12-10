import crypto from 'node:crypto';
import { UserRole, UserSession } from './types';

export const SESSION_COOKIE_NAME = 'casetrace_session';

function getSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.GEMINI_API_KEY ||
    'casetrace_dev_ephemeral_secret_2026'
  );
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
