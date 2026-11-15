import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import { CompareProvider } from '../context/CompareContext';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { CompareFloatingBar } from '../components/products/CompareFloatingBar';
import { MARKET_CONFIG } from '../lib/market';

export const metadata: Metadata = {
  title: 'Retail Counter & Cash Handling Supplies | B2B Wholesale Catalogue',
  description:
    'India-focused B2B catalogue for counter and cash-handling supplies. Indicative prices are displayed in INR; supplier details require confirmation.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang={`${MARKET_CONFIG.defaultLanguage}-IN`}>
      <body className="min-h-screen flex flex-col justify-between selection:bg-navy-900 selection:text-white">
        <AuthProvider>
          <CompareProvider>
            <div className="flex flex-col min-h-screen">
              <Navbar />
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
