'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useAuth } from '@/lib/auth-context';
import { appConfig } from '@/lib/config';

const links = [
  { href: '/dashboard', key: 'dashboard' },
  { href: '/roster', key: 'roster' },
  { href: '/guards', key: 'guards' },
  { href: '/sites', key: 'sites' },
  { href: '/shifts', key: 'shifts' },
  { href: '/standby', key: 'standby' },
  { href: '/reports', key: 'reports' },
] as const;

const adminLinks = [{ href: '/users', key: 'users' }] as const;

export function Sidebar() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const locale = useLocale();
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const allLinks = isAdmin ? [...links, ...adminLinks] : links;

  return (
    <aside className="w-64 min-h-screen bg-mra-primary text-white flex flex-col">
      <div className="p-6 border-b border-white/10">
        <h1 className="font-bold text-lg">MRA</h1>
        <p className="text-sm text-white/70">{appConfig.appName}</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {allLinks.map((l) => {
          const href = `/${locale}${l.href}`;
          const active = pathname.includes(l.href);
          return (
            <Link
              key={l.href}
              href={href}
              className={`block px-4 py-2 rounded-lg text-sm ${
                active ? 'bg-white/20 font-medium' : 'hover:bg-white/10'
              }`}
            >
              {t(l.key)}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-white/10 space-y-2">
        {user && (
          <p className="px-4 text-xs text-white/60 truncate">
            {user.name} · {user.role}
          </p>
        )}
        <LocaleSwitcher />
        <button
          onClick={logout}
          className="w-full text-left px-4 py-2 text-sm rounded-lg hover:bg-white/10"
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
      className="block px-4 py-2 text-sm rounded-lg bg-white/10 hover:bg-white/20 text-center"
    >
      {locale === 'sw' ? 'English' : 'Kiswahili'}
    </Link>
  );
}
