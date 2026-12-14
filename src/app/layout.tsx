import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { SaaSProvider } from '@/lib/store';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Shri Ram Centennial Pre School — ERP & Parent Portal',
  description:
    'Shri Ram Centennial Pre School (S.R.C.P. School), Patna — Admissions, Attendance, Daily Diary, INR Fees, Safe Pickup PIN & Parent Portal.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full text-slate-800 font-sans">
        <SaaSProvider>{children}</SaaSProvider>
      </body>
    </html>
  );
}
