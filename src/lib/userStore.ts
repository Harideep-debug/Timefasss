import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { UserRole, UserSession } from './types';

interface StoredUser {
  session: UserSession;
  salt: string;
  hash: string;
}

const USERS_FILE = path.join(process.cwd(), '.casetrace-users.json');

const globalForUsers = globalThis as typeof globalThis & {
  __casetraceUsers?: Map<string, StoredUser>;
};

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || 'CT';
}

function loadUsers(): Map<string, StoredUser> {
  if (globalForUsers.__casetraceUsers) return globalForUsers.__casetraceUsers;
  const map = new Map<string, StoredUser>();
  if (process.env.CASETRACE_TEST !== '1') {
    try {
      if (fs.existsSync(USERS_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')) as StoredUser[];
        if (Array.isArray(parsed)) {
          for (const u of parsed) {
            if (u?.session?.email) map.set(u.session.email.toLowerCase(), u);
          }
        }
      }
    } catch {
      // ignore corrupt file
    }
  }
  globalForUsers.__casetraceUsers = map;
  return map;
}

function saveUsers(map: Map<string, StoredUser>) {
  if (process.env.CASETRACE_TEST === '1') return;
  void fs.promises
    .writeFile(USERS_FILE, JSON.stringify(Array.from(map.values())), 'utf8')
    .catch(() => {});
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

export function registerServerUser(
  name: string,
  email: string,
  password: string,
  role: UserRole
): UserSession {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim();
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);

  const session: UserSession = {
    id: `usr-${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    role,
    badgeId:
      role === 'officer'
        ? `DESK-${Math.floor(10 + Math.random() * 89)}`
        : `STU-${Math.floor(100 + Math.random() * 899)}`,
    avatarInitials: makeInitials(cleanName)
  };

  const map = loadUsers();
  map.set(cleanEmail, { session, salt, hash });
  saveUsers(map);
  return session;
}

export function authenticateServerUser(
  email: string,
  password: string,
  fallbackRole: UserRole = 'student'
): { ok: true; user: UserSession } | { ok: false; error: string } {
  const cleanEmail = email.trim().toLowerCase();
  const map = loadUsers();
  const existing = map.get(cleanEmail);

  if (existing) {
    const candidate = hashPassword(password, existing.salt);
    const a = Buffer.from(candidate, 'hex');
    const b = Buffer.from(existing.hash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { ok: false, error: 'Incorrect password for this campus account.' };
    }
    return { ok: true, user: existing.session };
  }

  // First-time campus email sign-in creates a verified session cleanly
  const inferredName = cleanEmail
    .split('@')[0]
    .replace(/[._]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const session = registerServerUser(inferredName || 'Campus Member', cleanEmail, password, fallbackRole);
  return { ok: true, user: session };
}
