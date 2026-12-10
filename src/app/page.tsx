'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { useAuth } from '@/components/AuthProvider';
import { CampusStoreProvider } from '@/components/CampusStoreProvider';
import { LoginScreen } from '@/components/LoginScreen';
import { InkwellScrollComic } from '@/components/ui/inkwell-scroll-comic';

const StudentDashboard = dynamic(
  () => import('@/components/StudentDashboard').then((m) => m.StudentDashboard),
  { ssr: false }
);
const AdminDashboard = dynamic(
  () => import('@/components/AdminDashboard').then((m) => m.AdminDashboard),
  { ssr: false }
);

const CASETRACE_CAPTIONS = [
  'Chapter I. Every campus mystery starts the same way: a misplaced item and a ticking clock.',
  'Across the library, labs, and quad, clues wait to be connected.',
  'Then CaseTrace wakes up—scanning photos, stickers, and timestamps.',
  'Four AI agents—Scanner, Matcher, Verifier, and Handoff—work together for you.',
  'Privacy stays locked behind the shield until true ownership is proven.',
  'Until one verified match unlocks your 6-digit Campus Pickup PIN.',
];

export default function HomePage() {
  const { user, ready } = useAuth();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-volty-paper font-mono text-xs font-bold text-volty-ink">
        WAKING UP VOLTY &amp; CASETRACE DESK...
      </div>
    );
  }

  return (
    <CampusStoreProvider>
      {!user ? (
        <div className="scroll-smooth">
          {/* Hero Section: Inkwell Scroll Comic */}
          <section aria-label="CaseTrace Story Hero" className="relative border-b-2 border-volty-ink">
            <InkwellScrollComic
              height="min(100svh, 820px)"
              name="CaseTrace"
              assets="/comic/"
              captions={CASETRACE_CAPTIONS}
              outro="Every lost item has a trail. Let's find yours."
              cta={{ label: 'Go to Login ↓', href: '#login-section' }}
            />
          </section>

          {/* Login Section directly below Hero */}
          <section id="login-section">
            <LoginScreen />
          </section>
        </div>
      ) : user.role === 'officer' ? (
        <AdminDashboard />
      ) : (
        <StudentDashboard />
      )}
    </CampusStoreProvider>
  );
}
