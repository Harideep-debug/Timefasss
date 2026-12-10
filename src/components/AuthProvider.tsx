'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserRole, UserSession } from '@/lib/types';
import { checkGoogleRedirectResult, isFirebaseConfigured, signInWithGoogleFirebase } from '@/lib/firebase';

interface AuthContextValue {
  user: UserSession | null;
  ready: boolean;
  firebaseEnabled: boolean;
  signIn: (email: string, password: string, role?: UserRole) => { ok: boolean; error?: string };
  signUp: (name: string, email: string, password: string, role: UserRole) => { ok: boolean; error?: string };
  googleSignIn: (role: UserRole) => Promise<{ ok: boolean; error?: string }>;
  demoSignIn: (preset: 'student' | 'officer') => void;
  signOut: () => void;
}

const SESSION_KEY = 'casetrace_session_v1';
const USERS_KEY = 'casetrace_users_v2';

const DEMO_ACCOUNTS: Record<'student' | 'officer', UserSession> = {
  student: {
    id: 'usr-student-1',
    name: 'Aarav Mehta',
    email: 'aarav.mehta@university.edu',
    role: 'student',
    badgeId: 'CASE-USER',
    avatarInitials: 'AM'
  },
  officer: {
    id: 'usr-officer-1',
    name: 'Officer Elena Vance',
    email: 'desk.officer@university.edu',
    role: 'officer',
    badgeId: 'DESK-02',
    avatarInitials: 'EV'
  }
};

const AuthContext = createContext<AuthContextValue | null>(null);

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || 'CT';
}

function hashCredential(email: string, password: string): string {
  const input = `${email.toLowerCase()}::${password}::casetrace_salt_2026`;
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `h_${(h1 >>> 0).toString(16)}`;
}

function syncServerSession(session: UserSession | null) {
  fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(session ? { user: session } : { action: 'signout' })
  }).catch(() => {});
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const redirectSession = await checkGoogleRedirectResult();
        if (redirectSession && active) {
          setUser(redirectSession);
          syncServerSession(redirectSession);
          try {
            localStorage.setItem(SESSION_KEY, JSON.stringify(redirectSession));
          } catch {
            // ignore
          }
          return;
        }

        const saved = localStorage.getItem(SESSION_KEY);
        if (saved && active) {
          const parsed = JSON.parse(saved) as UserSession;
          setUser(parsed);
          // Only sync cookie if server doesn't already hold a valid signed session
          fetch('/api/auth/session')
            .then((r) => r.json())
            .then((data) => {
              if (!data.ok) syncServerSession(parsed);
            })
            .catch(() => {});
        }
      } catch {
        // ignore storage errors
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const persistSession = (session: UserSession | null) => {
    setUser(session);
    syncServerSession(session);
    try {
      if (session) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore
    }
  };

  const signIn = (email: string, password: string, role: UserRole = 'student') => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password.trim()) {
      return { ok: false, error: 'Please enter both campus email and password.' };
    }

    if (cleanEmail === DEMO_ACCOUNTS.student.email) {
      persistSession(DEMO_ACCOUNTS.student);
      return { ok: true };
    }
    if (cleanEmail === DEMO_ACCOUNTS.officer.email) {
      persistSession(DEMO_ACCOUNTS.officer);
      return { ok: true };
    }

    try {
      const raw = localStorage.getItem(USERS_KEY);
      const users: Array<UserSession & { passHash: string }> = raw ? JSON.parse(raw) : [];
      const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
      const candidateHash = hashCredential(cleanEmail, password);
      if (found) {
        if (found.passHash !== candidateHash) {
          return { ok: false, error: 'Incorrect password for this campus account.' };
        }
        const { passHash: _p, ...session } = found;
        persistSession(session);
        return { ok: true };
      }
    } catch {
      // ignore
    }

    const inferredName = cleanEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const session: UserSession = {
      id: `usr-${Date.now()}`,
      name: inferredName || 'Campus Member',
      email: cleanEmail,
      role,
      badgeId: role === 'officer' ? 'DESK-09' : 'CASE-USER',
      avatarInitials: makeInitials(inferredName || 'CM')
    };
    persistSession(session);
    return { ok: true };
  };

  const signUp = (name: string, email: string, password: string, role: UserRole) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !cleanEmail || password.trim().length < 4) {
      return { ok: false, error: 'Enter full name, valid email, and password (4+ chars).' };
    }

    const session: UserSession = {
      id: `usr-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      role,
      badgeId: role === 'officer' ? `DESK-${Math.floor(10 + Math.random() * 89)}` : `STU-${Math.floor(100 + Math.random() * 899)}`,
      avatarInitials: makeInitials(cleanName)
    };

    try {
      const raw = localStorage.getItem(USERS_KEY);
      const users: Array<UserSession & { passHash: string }> = raw ? JSON.parse(raw) : [];
      const passHash = hashCredential(cleanEmail, password);
      const filtered = users.filter((u) => u.email.toLowerCase() !== cleanEmail);
      filtered.push({ ...session, passHash });
      localStorage.setItem(USERS_KEY, JSON.stringify(filtered));
    } catch {
      // ignore
    }

    persistSession(session);
    return { ok: true };
  };

  const googleSignIn = async (role: UserRole) => {
    try {
      const session = await signInWithGoogleFirebase(role);
      if (!session) {
        // Redirect flow initiated
        return { ok: true };
      }
      persistSession(session);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Google Sign-In failed'
      };
    }
  };

  const demoSignIn = (preset: 'student' | 'officer') => {
    persistSession(DEMO_ACCOUNTS[preset]);
  };

  const signOut = () => {
    persistSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        ready,
        firebaseEnabled: isFirebaseConfigured(),
        signIn,
        signUp,
        googleSignIn,
        demoSignIn,
        signOut
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
