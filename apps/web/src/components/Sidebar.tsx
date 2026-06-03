'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useAuth } from '@/lib/auth-context';
import { appConfig } from '@/lib/config';

const tenantLinks = [
  { href: '/dashboard', key: 'dashboard' },
  { href: '/roster', key: 'roster' },
  { href: '/guards', key: 'guards' },
  { href: '/sites', key: 'sites' },
  { href: '/shifts', key: 'shifts' },
  { href: '/standby', key: 'standby' },
  { href: '/reports', key: 'reports' },
] as const;

const tenantAdminLinks = [{ href: '/users', key: 'users' }] as const;

const superAdminLinks = [
  { href: '/super/dashboard', key: 'ownerDashboard' },
  { href: '/super/companies', key: 'companies' },
  { href: '/super/payments', key: 'payments' },
] as const;

export function Sidebar({ onLinkClick }: { onLinkClick?: () => void }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const locale = useLocale();
  const { user, logout } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const isAdmin = user?.role === 'ADMIN';

  const links = isSuperAdmin
    ? superAdminLinks
    : isAdmin
    ? [...tenantLinks, ...tenantAdminLinks]
    : tenantLinks;

  return (
    <aside className="w-64 min-h-screen flex flex-col" style={{ background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)' }}>
      {/* Header */}
      <div className="p-6 border-b border-white/10">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
            style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)' }}>
            M
          </div>
          <h1 className="font-bold text-lg text-white">MindeEN</h1>
        </div>
        <p className="text-xs text-white/50 ml-11">
          {isSuperAdmin ? '⚡ Platform Owner' : appConfig.appName}
        </p>
      </div>

      {/* Nav links */}
      <nav className="flex-1 p-4 space-y-1">
        {isSuperAdmin && (
          <p className="px-4 py-1 text-xs font-semibold text-white/30 uppercase tracking-wider">Owner Panel</p>
        )}
        {links.map((l) => {
          const href = `/${locale}${l.href}`;
          const active = pathname.includes(l.href);
          return (
            <Link
              key={l.href}
              href={href}
              onClick={onLinkClick}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all ${
                active
                  ? 'bg-white/15 text-white font-medium shadow-sm'
                  : 'text-white/60 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-blue-400' : 'bg-transparent'}`} />
              {t(l.key)}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-white/10 space-y-2">
        {user && (
          <div className="px-4 py-2 rounded-lg bg-white/5">
            <p className="text-xs text-white/80 font-medium truncate">{user.name}</p>
            <p className="text-xs text-white/40 truncate">{user.role}</p>
          </div>
        )}
        <LocaleSwitcher />
        <button
          onClick={logout}
          className="w-full text-left px-4 py-2 text-sm rounded-lg text-white/60 hover:bg-white/10 hover:text-white transition-all"
        >
          {t('logout')}
        </button>
      </div>
    </aside>
  );
}

function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const other = locale === 'sw' ? 'en' : 'sw';
  const newPath = pathname.replace(`/${locale}`, `/${other}`);

  return (
    <Link
      href={newPath}
      className="block px-4 py-2 text-sm rounded-lg bg-white/10 hover:bg-white/20 text-center text-white/70 hover:text-white transition-all"
    >
      {locale === 'sw' ? '🇬🇧 English' : '🇹🇿 Kiswahili'}
    </Link>
  );
}

