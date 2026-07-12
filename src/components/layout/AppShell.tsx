'use client';

import { useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import TopBar from './TopBar';
import Sidebar from './Sidebar';

export default function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  // The login screen renders its own centered, full-bleed layout.
  if (pathname === '/login') return <>{children}</>;

  return (
    <div className="min-h-screen bg-gray-50">
      <TopBar onToggleSidebar={() => setCollapsed((v) => !v)} onOpenMobileMenu={() => setMobileOpen(true)} />
      <Sidebar collapsed={collapsed} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <main className={`pt-14 transition-all duration-200 ${collapsed ? 'md:pl-[72px]' : 'md:pl-60'}`}>
        {children}
      </main>
    </div>
  );
}
