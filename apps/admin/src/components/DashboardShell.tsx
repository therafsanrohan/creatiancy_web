'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  FileText,
  Globe,
  Users,
  Settings,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  Briefcase,
  ChevronRight,
  ExternalLink
} from 'lucide-react'

interface DashboardShellProps {
  children: React.ReactNode
  user: {
    email?: string | null
  }
}

export function DashboardShell({ children, user }: DashboardShellProps) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  const navGroups = [
    {
      title: 'Document',
      icon: FileText,
      items: [
        { label: 'All Documents', href: '/dashboard/documents', icon: FileText },
        { label: 'Invoices Ledger', href: '/dashboard/invoices', icon: Briefcase },
      ],
    },
    {
      title: 'Live Web',
      icon: Globe,
      items: [
        { label: 'Overview Hub', href: '/dashboard/live-web', icon: Globe },
        { label: 'Projects', href: '/dashboard/projects', icon: Briefcase },
        { label: 'Insights', href: '/dashboard/insights', icon: FileText },
      ],
    },
    {
      title: 'Team',
      icon: Users,
      items: [
        { label: 'Team & Staff', href: '/dashboard/team', icon: Users },
      ],
    },
    {
      title: 'Settings',
      icon: Settings,
      items: [
        { label: 'General Settings', href: '/dashboard/settings', icon: Settings },
        { label: 'Business Entities', href: '/dashboard/settings/entities', icon: Briefcase },
      ],
    },
    {
      title: 'Inbox',
      icon: Inbox,
      items: [
        { label: 'Inbound Leads', href: '/dashboard/inbox', icon: Inbox },
      ],
    },
  ]

  const isLinkActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname === href || pathname.startsWith(href + '/')
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col md:flex-row antialiased">
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* =========================================================================
          DESKTOP SIDEBAR: Fixed on md: and above, slide-in drawer on mobile (< md)
          ========================================================================= */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 flex-shrink-0 flex flex-col transition-transform duration-200 ease-in-out md:static md:translate-x-0 ${mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
          }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-gray-200 flex-shrink-0">
          <Link
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5"
          >
            <img
              src="/creatiancy-logo.svg"
              alt="Creatiancy"
              className="h-6 w-auto object-contain"
            />
          </Link>
          <button
            type="button"
            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-4 flex flex-col gap-1 overflow-y-auto">
          <Link
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${pathname === '/dashboard'
                ? 'bg-red-50 text-[#9B1C22] font-semibold'
                : 'text-gray-700 hover:bg-gray-100'
              }`}
          >
            <div className="flex items-center gap-3">
              <LayoutDashboard className={`w-4 h-4 ${pathname === '/dashboard' ? 'text-[#9B1C22]' : 'text-gray-500'}`} />
              <span>Overview</span>
            </div>
            {pathname === '/dashboard' && (
              <div className="w-1.5 h-1.5 rounded-full bg-[#9B1C22]" />
            )}
          </Link>

          {/* 5 Designated Functional Navigation Groups */}
          {navGroups.map((group) => {
            const GroupIcon = group.icon
            return (
              <div key={group.title} className="pt-2">
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5 mb-1">
                  <GroupIcon className="w-3 h-3 text-gray-400" />
                  <span>{group.title}</span>
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = isLinkActive(item.href)
                    const ItemIcon = item.icon
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${active
                            ? 'bg-red-50 text-[#9B1C22] font-semibold'
                            : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <ItemIcon className={`w-4 h-4 ${active ? 'text-[#9B1C22]' : 'text-gray-400'}`} />
                          <span>{item.label}</span>
                        </div>
                        {active && (
                          <ChevronRight className="w-3.5 h-3.5 text-[#9B1C22]" />
                        )}
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        {/* Footer with Sign Out */}
        <div className="p-4 border-t border-gray-200 bg-gray-50/50 flex-shrink-0">
          <div className="mb-2 px-1 text-xs text-gray-500 truncate">
            {user.email || 'Admin'}
          </div>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 text-red-600 text-sm font-medium border border-gray-200 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* =========================================================================
          MAIN VIEWPORT CONTENT
          ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <header className="h-16 flex items-center justify-between px-4 sm:px-8 bg-white border-b border-gray-200 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <h1 className="font-semibold text-base sm:text-lg text-gray-900 capitalize truncate">
              {pathname === '/dashboard'
                ? 'Overview'
                : pathname.split('/')[2]?.replace('-', ' ') || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <Link
              href="https://creatiancy.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 px-2.5 py-1.5 rounded-md hover:bg-gray-100 transition-colors"
            >
              <span>creatiancy.com</span>
              <ExternalLink className="w-3 h-3 text-gray-400" />
            </Link>

            <div className="w-8 h-8 rounded-full bg-red-100 text-[#9B1C22] flex items-center justify-center font-bold text-xs">
              {user.email?.charAt(0).toUpperCase() || 'A'}
            </div>
            <span className="hidden sm:block text-gray-600 text-xs font-medium max-w-[150px] truncate">
              {user.email}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  )
}
