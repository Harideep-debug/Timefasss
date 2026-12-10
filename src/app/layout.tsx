import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';

export const metadata: Metadata = {
  title: 'CaseTrace — The Lost & Found Detective',
  description: 'AI-Powered Campus Lost & Found Coordination Platform guarded by Volty'
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen text-volty-ink antialiased selection:bg-volty-accent/25 selection:text-volty-ink">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
