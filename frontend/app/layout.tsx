import type { Metadata } from 'next';
import { headers } from 'next/headers';
import './globals.css';
import { Suspense } from 'react';
import { AuthProvider } from '../context/AuthContext';
import { CompareProvider } from '../context/CompareContext';
import { Navbar } from '../components/layout/Navbar';
import { EmailVerificationNotice } from '../components/auth/EmailVerificationNotice';
import { Footer } from '../components/layout/Footer';
import { CompareFloatingBar } from '../components/products/CompareFloatingBar';
import { GoogleAnalytics } from '../components/analytics/GoogleAnalytics';
import { AnalyticsPageView } from '../components/analytics/AnalyticsPageView';
import { MARKET_CONFIG } from '../lib/market';

const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NEXT_PUBLIC_VERCEL_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}` : 'http://localhost:3000');
const siteUrl = rawSiteUrl.replace(/\/+$/, '');

export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();
  const pathname = h.get('x-pathname') || '/';
  const canonical = new URL(pathname, siteUrl).toString();
  const isPrivate =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/verify-email');

  return {
    metadataBase: new URL(siteUrl),
    title: 'Retail Counter & Cash Handling Supplies | B2B Wholesale Catalogue',
    description:
      'India-focused B2B catalogue for counter and cash-handling supplies. Indicative prices are displayed in INR; supplier details require confirmation.',
    alternates: { canonical },
    robots: isPrivate ? { index: false, follow: false } : { index: true, follow: true },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang={`${MARKET_CONFIG.defaultLanguage}-IN`}>
      <body className="min-h-screen flex flex-col justify-between selection:bg-navy-900 selection:text-white">
        <GoogleAnalytics />
        <Suspense fallback={null}>
          <AnalyticsPageView />
        </Suspense>
        <AuthProvider>
          <CompareProvider>
            <div className="flex flex-col min-h-screen">
              <Navbar />
              <EmailVerificationNotice />
              <main className="flex-1">{children}</main>
              <CompareFloatingBar />
              <Footer />
            </div>
          </CompareProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
