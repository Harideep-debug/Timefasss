'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { LoginScreen } from '@/components/LoginScreen';

export default function SignUpPage() {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && user) {
      router.replace('/');
    }
  }, [ready, user, router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-volty-paper font-mono text-xs font-bold text-volty-ink">
        WAKING UP VOLTY...
      </div>
    );
  }

  return <LoginScreen initialMode="signup" />;
}
