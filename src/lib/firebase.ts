import type { FirebaseApp } from 'firebase/app';
import type { User } from 'firebase/auth';
import { CaseItem, MatchCase, UserRole, UserSession } from './types';

const REDIRECT_ROLE_KEY = 'casetrace_google_redirect_role';

function cleanEnv(v: string | undefined): string {
  return (v || '').trim().replace(/[,;]+$/, '').replace(/^['"]|['"]$/g, '');
}

function getFirebaseConfig() {
  return {
    apiKey: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
    authDomain: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
    projectId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
    storageBucket: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET),
    messagingSenderId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID),
    appId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_APP_ID)
  };
}

export function isFirebaseConfigured(): boolean {
  const cfg = getFirebaseConfig();
  return Boolean(cfg.apiKey && cfg.projectId);
}

async function ensureFirebaseApp(): Promise<FirebaseApp | null> {
  if (!isFirebaseConfigured()) return null;
  const { initializeApp, getApps, getApp } = await import('firebase/app');
  return getApps().length > 0 ? getApp() : initializeApp(getFirebaseConfig());
}

function userToSession(fbUser: User, role: UserRole): UserSession {
  const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Campus Member';
  const initials =
    displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'CT';

  return {
    id: fbUser.uid,
    name: displayName,
    email: fbUser.email || 'user@university.edu',
    role,
    badgeId: role === 'officer' ? 'DESK-GOOG' : 'STU-GOOG',
    avatarInitials: initials
  };
}

function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  switch (code) {
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
      return `Domain "${host}" is not authorized in Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    case 'auth/operation-not-allowed':
      return 'Google Sign-In provider is disabled in Firebase Console → Authentication → Sign-in method.';
    case 'auth/popup-closed-by-user':
      return 'Google Sign-In popup was closed before completing sign-in.';
    case 'auth/cancelled-popup-request':
      return 'Sign-In was cancelled because another popup was already open.';
    case 'auth/invalid-api-key':
      return 'Invalid Firebase API key in .env.local (NEXT_PUBLIC_FIREBASE_API_KEY).';
    case 'auth/network-request-failed':
      return 'Network error contacting Google/Firebase Auth. Check your connection or proxy.';
    default:
      return err instanceof Error ? err.message : 'Google Sign-In failed';
  }
}

export async function signInWithGoogleFirebase(role: UserRole): Promise<UserSession | null> {
  const app = await ensureFirebaseApp();
  if (!app) {
    throw new Error('Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* keys to .env.local.');
  }
  const { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect } = await import(
    'firebase/auth'
  );
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const cred = await signInWithPopup(auth, provider);
    return userToSession(cred.user, role);
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';

    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      if (typeof window !== 'undefined') {
        try {
          sessionStorage.setItem(REDIRECT_ROLE_KEY, role);
        } catch {
          // ignore
        }
      }
      await signInWithRedirect(auth, provider);
      return null;
    }

    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function checkGoogleRedirectResult(): Promise<UserSession | null> {
  if (typeof window === 'undefined') return null;
  let pendingRole: string | null = null;
  try {
    pendingRole = sessionStorage.getItem(REDIRECT_ROLE_KEY);
  } catch {
    return null;
  }
  if (!pendingRole) return null;

  const app = await ensureFirebaseApp();
  if (!app) return null;
  try {
    const { getAuth, getRedirectResult } = await import('firebase/auth');
    const auth = getAuth(app);
    const result = await getRedirectResult(auth);
    if (!result?.user) return null;

    const role: UserRole = pendingRole === 'officer' ? 'officer' : 'student';
    try {
      sessionStorage.removeItem(REDIRECT_ROLE_KEY);
    } catch {
      // ignore
    }
    return userToSession(result.user, role);
  } catch {
    return null;
  }
}

export async function syncCaseToFirestore(item: CaseItem): Promise<void> {
  const app = await ensureFirebaseApp();
  if (!app) return;
  try {
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const { hiddenAnswers: _secret, ...safeClues } = item.clues;
    await setDoc(doc(db, 'cases', item.id), { ...item, clues: safeClues });
  } catch {
    // Non-blocking cloud sync
  }
}

export async function syncMatchToFirestore(match: MatchCase): Promise<void> {
  const app = await ensureFirebaseApp();
  if (!app) return;
  try {
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await setDoc(doc(db, 'matches', match.id), match);
  } catch {
    // Non-blocking cloud sync
  }
}
