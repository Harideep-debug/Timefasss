import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';

export const metadata: Metadata = {
  title: 'CaseTrace — AI Lost & Found Detective',
  description: 'Autonomous Campus Lost & Found Intelligence powered by collaborative AI agents'
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-black text-obsidian-text antialiased selection:bg-obsidian-indigo/35 selection:text-white">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
