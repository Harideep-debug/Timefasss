import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import { CaseItem, MatchCase, UserRole, UserSession } from './types';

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

function ensureFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  return getApps().length > 0 ? getApp() : initializeApp(getFirebaseConfig());
}

export async function signInWithGoogleFirebase(role: UserRole): Promise<UserSession> {
  const app = ensureFirebaseApp();
  if (!app) {
    throw new Error('Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* keys to .env.local.');
  }
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  const displayName = cred.user.displayName || cred.user.email?.split('@')[0] || 'Campus Member';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'CT';

  return {
    id: cred.user.uid,
    name: displayName,
    email: cred.user.email || 'user@university.edu',
    role,
    badgeId: role === 'officer' ? 'DESK-GOOG' : 'STU-GOOG',
    avatarInitials: initials
  };
}

export async function syncCaseToFirestore(item: CaseItem): Promise<void> {
  const app = ensureFirebaseApp();
  if (!app) return;
  try {
    const db = getFirestore(app);
    const { hiddenAnswers: _secret, ...safeClues } = item.clues;
    await setDoc(doc(db, 'cases', item.id), { ...item, clues: safeClues });
  } catch {
    // Non-blocking cloud sync
  }
}

export async function syncMatchToFirestore(match: MatchCase): Promise<void> {
  const app = ensureFirebaseApp();
  if (!app) return;
  try {
    const db = getFirestore(app);
    await setDoc(doc(db, 'matches', match.id), match);
  } catch {
    // Non-blocking cloud sync
  }
}
