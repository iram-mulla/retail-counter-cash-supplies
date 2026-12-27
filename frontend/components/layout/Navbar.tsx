'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Search,
  Scale,
  User as UserIcon,
  LogOut,
  LayoutDashboard,
  Menu,
  X,
  Globe2,
  ChevronDown,
  Layers,
  FileText,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCompare } from '../../context/CompareContext';
import { MARKET_CONFIG } from '../../lib/market';

export const Navbar: React.FC = () => {
  const router = useRouter();
  const { user, isAdmin, logout } = useAuth();
  const { compareList } = useCompare();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setMobileMenuOpen(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const categories = [
    {
      name: 'Counterfeit Note Detector Pens',
      slug: 'counterfeit-detector-pens',
      icon: ShieldCheck,
    },
    {
      name: 'Money-Counting Elastic Bands',
      slug: 'money-counting-bands',
      icon: Layers,
    },
    {
      name: 'Duplicate Credit Card Slip Books',
      slug: 'duplicate-slip-books',
      icon: FileText,
    },
    {
      name: 'Numbered Tamper-Evident Cash Bags',
      slug: 'tamper-evident-deposit-bags',
      icon: Lock,
    },
  ];

  return (
    <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
      {/* Top Utility Bar */}
      <div className="bg-navy-950 text-slate-300 text-xs py-2 px-4 sm:px-8 border-b border-navy-900">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Globe2 className="w-3.5 h-3.5 text-sky-400" />
              <strong className="text-white">India B2B Catalogue</strong>
            </span>
            <span className="hidden md:inline text-slate-500">|</span>
            <span className="hidden md:inline text-slate-300">
              Business catalogue for retail counter and cash-handling supplies
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-amber-400 font-medium text-xs bg-navy-900 px-2.5 py-0.5 rounded border border-navy-800">
              Indicative {MARKET_CONFIG.currency} pricing · Details subject to confirmation
            </span>
            <Link
              href="/enquiry"
              className="text-slate-300 hover:text-white transition-colors underline-offset-2 hover:underline font-medium"
            >
              Request Bulk Quote
            </Link>
          </div>
        </div>
      </div>

      {/* Main Branding & Search Header */}
      <div className="max-w-7xl mx-auto px-3 sm:px-8 py-4 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 sm:gap-3.5 group flex-shrink-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-navy-900 text-white flex items-center justify-center shadow-md group-hover:bg-navy-800 transition-colors">
            <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7 text-sky-400" />
          </div>
          <div className="min-w-0">
            <div className="font-extrabold text-navy-950 text-sm sm:text-lg md:text-xl tracking-tight leading-tight whitespace-nowrap">
              Retail Counter & Cash
            </div>
            <div className="text-[10px] sm:text-xs font-bold tracking-wider text-slate-500 uppercase whitespace-nowrap">
              Handling Supplies B2B
            </div>
          </div>
        </Link>

        {/* Search Bar (Desktop) */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl mx-6">
          <div className="relative w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, brands, SKUs (e.g., detector pen, VOID bags, bands)..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-4 pr-12 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-navy-800 focus:bg-white transition-all shadow-inner"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1.5 bottom-1.5 px-3.5 bg-navy-900 text-white rounded-lg hover:bg-navy-800 flex items-center justify-center transition-colors shadow-sm"
              aria-label="Search products"
              title="Search"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Right Navigation Actions */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* Compare Button */}
          <Link
            href="/compare"
            className="relative flex shrink-0 items-center gap-2 px-2 sm:px-3.5 py-2.5 text-sm font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors shadow-sm"
          >
            <Scale className="w-4 h-4 text-navy-800" />
            <span className="hidden sm:inline">Compare</span>
            {compareList.length > 0 && (
              <span className="ml-1 px-2 py-0.5 bg-navy-900 text-white rounded-full text-xs font-bold">
                {compareList.length}
              </span>
            )}
          </Link>

          {/* Authentication State */}
          {user ? (
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Link
                  href="/admin"
                  className="hidden sm:flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-bold text-navy-900 bg-navy-50 hover:bg-navy-100 border border-navy-200 rounded-xl transition-colors shadow-sm"
                >
                  <LayoutDashboard className="w-4 h-4 text-navy-800" />
                  <span>Admin</span>
                </Link>
              )}
              <div className="hidden lg:flex flex-col text-right pl-2">
                <span className="text-sm font-bold text-slate-900 truncate max-w-[140px]">
                  {user.name}
                </span>
                <span className="text-xs text-slate-500 capitalize">{user.role}</span>
              </div>
              <button
                onClick={handleLogout}
                className="p-2.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-xl border border-slate-200 transition-colors"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="flex shrink-0 items-center gap-1.5 px-2 sm:px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:text-navy-900 hover:bg-slate-50 rounded-xl transition-colors"
              >
                <UserIcon className="w-4 h-4" />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
              <Link
                href="/register"
                className="hidden sm:inline-flex items-center px-4 py-2.5 text-sm font-bold text-white bg-navy-900 hover:bg-navy-800 rounded-xl shadow-sm transition-colors"
              >
                Register B2B
              </Link>
            </div>
          )}

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-menu"
            className="md:hidden shrink-0 p-1.5 sm:p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
          >
            {mobileMenuOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <Menu className="w-5 h-5 sm:w-6 sm:h-6" />}
          </button>
        </div>
      </div>

      {/* Category Navigation Bar (Desktop) */}
      <nav className="hidden md:block bg-slate-50 border-t border-slate-200 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-sm">
          <div className="flex items-center space-x-1">
            <Link
              href="/products"
              className="px-4 py-3 font-bold text-slate-700 hover:text-navy-900 hover:bg-white border-b-2 border-transparent hover:border-navy-900 transition-all"
            >
              All Products
            </Link>

            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className="px-4 py-3 font-semibold text-slate-600 hover:text-navy-900 hover:bg-white border-b-2 border-transparent hover:border-navy-900 transition-all flex items-center gap-1.5"
              >
                <span>{cat.name}</span>
              </Link>
            ))}
          </div>

          <div className="flex items-center space-x-4">
            <Link
              href="/enquiry"
              className="font-bold text-navy-800 hover:text-sky-700 py-3 flex items-center gap-1 text-xs uppercase tracking-wider"
            >
              Wholesale Enquiries &rarr;
            </Link>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-menu"
          className="md:hidden bg-white border-t border-slate-200 px-4 pt-3 pb-6 space-y-4"
        >
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-3 pr-10 py-2.5 text-sm"
            />
            <button
              type="submit"
              aria-label="Search products"
              className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-navy-900 text-white rounded-md"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-2 py-1">
              Product Categories
            </div>
            <Link
              href="/products"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100 rounded-lg"
            >
              View Full Product Catalogue
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                <cat.icon className="w-4 h-4 text-navy-800" />
                <span>{cat.name}</span>
              </Link>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-1">
            <Link
              href="/compare"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              <span className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-navy-800" />
                <span>Product Comparison</span>
              </span>
              <span className="px-2 py-0.5 bg-slate-200 text-slate-800 rounded-full text-xs font-bold">
                {compareList.length}
              </span>
            </Link>

            <Link
              href="/enquiry"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm font-bold text-navy-900 hover:bg-navy-50 rounded-lg"
            >
              Submit Commercial Enquiry
            </Link>

            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 text-sm font-bold text-sky-800 bg-sky-50 rounded-lg"
              >
                Admin Management Dashboard
              </Link>
            )}

            {!user && (
              <div className="pt-2 flex flex-col gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 px-4 text-sm font-semibold text-slate-800 border border-slate-300 rounded-lg"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 px-4 text-sm font-bold text-white bg-navy-900 rounded-lg"
                >
                  Register B2B Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
