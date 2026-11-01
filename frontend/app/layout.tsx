import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import { CompareProvider } from '../context/CompareContext';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { CompareFloatingBar } from '../components/products/CompareFloatingBar';

export const metadata: Metadata = {
  title: 'Retail Counter & Cash Handling Supplies | B2B Wholesale Catalogue',
  description:
    'Dedicated B2B platform for Counterfeit Note Detector Pens, Money-Counting Bands, Duplicate Credit Card Slip Books, and Numbered Tamper-Evident Bank Deposit Bags.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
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
