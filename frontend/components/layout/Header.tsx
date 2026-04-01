'use client'

import { useState } from 'react'
import { Menu, X, Bell } from 'lucide-react'
import Sidebar from './Sidebar'

interface HeaderProps {
  title: string
  subtitle?: string
}

export default function Header({ title, subtitle }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      <header className="sticky top-0 z-10 flex items-center justify-between px-4 md:px-6 py-4 border-b border-surface-border bg-surface/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <button
            className="md:hidden text-slate-400 hover:text-white"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-lg font-semibold text-white">{title}</h1>
            {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="w-9 h-9 rounded-xl border border-surface-border flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
            <Bell className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-72">
            <div className="relative h-full">
              <button
                className="absolute top-4 right-4 text-slate-400 hover:text-white z-10"
                onClick={() => setMobileOpen(false)}
              >
                <X className="w-5 h-5" />
              </button>
              <Sidebar mobile onClose={() => setMobileOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
