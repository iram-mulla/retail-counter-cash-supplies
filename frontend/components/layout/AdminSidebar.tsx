'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Layers,
  Inbox,
  ArrowLeft,
  ShieldCheck,
  User,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const AdminSidebar: React.FC = () => {
  const pathname = usePathname();
  const { user } = useAuth();

  const links = [
    {
      name: 'Overview & Metrics',
      href: '/admin',
      icon: LayoutDashboard,
      exact: true,
    },
    {
      name: 'Product Management',
      href: '/admin/products',
      icon: Package,
    },
    {
      name: 'Category Settings',
      href: '/admin/categories',
      icon: Layers,
    },
    {
      name: 'Commercial Enquiries',
      href: '/admin/enquiries',
      icon: Inbox,
    },
    {
      name: 'Customer Feedback',
      href: '/admin/feedback',
      icon: MessageSquare,
    },
  ];

  const isActive = (href: string, exact: boolean = false) => {
    if (exact) {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  return (
    <aside aria-label="Admin navigation" className="w-64 bg-navy-950 text-slate-300 min-h-[calc(100vh-65px)] flex flex-col justify-between border-r border-navy-900">
      <div>
        {/* Sidebar Brand Header */}
        <div className="p-5 border-b border-navy-900">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-400/20 text-sky-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
            </div>
            <div>
              <div className="font-bold text-white text-sm">Commercial Console</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                Admin Management
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1">
          {links.map((link) => {
            const active = isActive(link.href, link.exact);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-navy-800 text-white font-semibold shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-navy-900'
                }`}
              >
                <link.icon className={`w-4 h-4 ${active ? 'text-sky-400' : 'text-slate-400'}`} />
                <span>{link.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User info and Return button */}
      <div className="p-4 border-t border-navy-900 space-y-3">
        {user && (
          <div className="bg-navy-900/60 rounded-lg p-2.5 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-navy-800 flex items-center justify-center text-sky-400">
              <User className="w-3.5 h-3.5" />
            </div>
            <div className="overflow-hidden">
              <div className="text-xs font-semibold text-white truncate">{user.name}</div>
              <div className="text-[10px] text-slate-400 truncate">{user.email}</div>
            </div>
          </div>
        )}

        <Link
          href="/"
          className="flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white px-2 py-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit to Customer Portal</span>
        </Link>
      </div>
    </aside>
  );
};
