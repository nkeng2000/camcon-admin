'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { MenuIcon, ShieldIcon } from '@/components/icons';

interface Props {
  onToggleSidebar: () => void;
  onOpenMobileMenu: () => void;
}

export default function TopBar({ onToggleSidebar, onOpenMobileMenu }: Props) {
  const { user, profile, signOut, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-white border-b border-gray-100 flex items-center px-3 sm:px-4 gap-3">
      <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">
        <button onClick={onOpenMobileMenu} className="md:hidden p-2 rounded-full hover:bg-gray-100 text-gray-600" aria-label="Open menu">
          <MenuIcon className="w-5 h-5" />
        </button>
        <button onClick={onToggleSidebar} className="hidden md:flex p-2 rounded-full hover:bg-gray-100 text-gray-600" aria-label="Toggle sidebar">
          <MenuIcon className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#008751' }}>
            <span className="text-white font-bold text-sm">C</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5">
            <span className="font-bold text-lg text-gray-900 tracking-tight">CAMCON</span>
            <span className="text-xs font-semibold text-gray-400 border border-gray-200 rounded px-1.5 py-0.5">STUDIO</span>
          </div>
        </div>
      </div>

      <div className="flex-1" />

      {!loading && user && (
        <div className="relative flex-shrink-0">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 p-0.5 rounded-full hover:ring-2 transition-shadow"
            style={{ '--tw-ring-color': '#00875133' } as React.CSSProperties}
            aria-label="Account menu"
          >
            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
              {profile?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-sm font-medium text-gray-600">
                  {(profile?.name || user.email || 'A')[0].toUpperCase()}
                </span>
              )}
            </div>
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50">
                <div className="px-4 py-3 border-b border-gray-100">
                  <p className="text-sm font-medium text-gray-900 truncate">{profile?.name || 'Admin'}</p>
                  <p className="text-xs text-gray-500 truncate">{user.email}</p>
                  <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-xs font-medium text-white" style={{ backgroundColor: '#008751' }}>
                    <ShieldIcon className="w-3 h-3" />
                    Administrator
                  </span>
                </div>
                <button
                  onClick={() => { signOut(); setMenuOpen(false); }}
                  className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  Sign Out
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </header>
  );
}
