'use client';

import React from 'react';
import { useAuth } from '@/components/AuthProvider';
import { CampusStoreProvider } from '@/components/CampusStoreProvider';
import { LoginScreen } from '@/components/LoginScreen';
import { StudentDashboard } from '@/components/StudentDashboard';
import { AdminDashboard } from '@/components/AdminDashboard';
import { Component as ModernHeroSection } from '@/components/ui/modren-and-stunning-hero-section';

export default function HomePage() {
  const { user, ready, demoSignIn } = useAuth();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black font-mono text-xs font-bold text-[#78b8f9]">
        INITIALIZING CASETRACE INTELLIGENCE...
      </div>
    );
  }

  return (
    <CampusStoreProvider>
      {!user ? (
        <div className="scroll-smooth bg-black">
          <ModernHeroSection
            onQuickStudentDemo={() => demoSignIn('student')}
            onQuickOfficerDemo={() => demoSignIn('officer')}
          />

          <section id="login-section" className="border-t border-white/10">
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
