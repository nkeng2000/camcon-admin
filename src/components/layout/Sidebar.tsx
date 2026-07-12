'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayersIcon, ExternalLinkIcon } from '@/components/icons';

interface Props {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const publicSiteUrl = process.env.NEXT_PUBLIC_USER_APP_URL;

export default function Sidebar({ collapsed, mobileOpen, onCloseMobile }: Props) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  const content = (expanded: boolean) => (
    <div className="flex flex-col h-full py-2">
      <nav className="flex-1 px-2">
        <ul className="space-y-0.5">
          <li>
            <Link
              href="/"
              onClick={onCloseMobile}
              className={`group flex items-center rounded-lg text-sm transition-colors ${
                expanded ? 'gap-5 px-3 py-2.5' : 'flex-col gap-1 px-1 py-3'
              } ${isActive('/') ? 'bg-gray-100 font-semibold text-gray-900' : 'text-gray-700 hover:bg-gray-100'}`}
              style={isActive('/') ? { color: '#046241' } : undefined}
            >
              <LayersIcon className={expanded ? 'w-5 h-5 flex-shrink-0' : 'w-6 h-6 flex-shrink-0'} style={isActive('/') ? { color: '#008751' } : undefined} />
              <span className={expanded ? '' : 'text-[10px] leading-none'}>Dashboard</span>
            </Link>
          </li>
        </ul>
      </nav>

      {publicSiteUrl && expanded && (
        <div className="px-3 pb-2">
          <a
            href={publicSiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <ExternalLinkIcon className="w-4 h-4 flex-shrink-0" />
            View public site
          </a>
        </div>
      )}

      {expanded && (
        <div className="px-5 py-3 text-[11px] text-gray-400 leading-relaxed">
          <p>&copy; {new Date().getFullYear()} CAMCON Studio</p>
          <p className="mt-0.5">Content moderation panel</p>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={`hidden md:block fixed left-0 top-14 bottom-0 z-30 bg-white border-r border-gray-100 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        {content(!collapsed)}
      </aside>

      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/40" onClick={onCloseMobile} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-white shadow-xl flex flex-col">
            <div className="flex items-center gap-2 px-4 h-14 border-b border-gray-100">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#008751' }}>
                <span className="text-white font-bold text-sm">C</span>
              </div>
              <span className="font-bold text-lg text-gray-900">CAMCON Studio</span>
            </div>
            <div className="flex-1 overflow-y-auto">{content(true)}</div>
          </aside>
        </div>
      )}
    </>
  );
}
