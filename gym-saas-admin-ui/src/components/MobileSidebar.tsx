import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/auth-context';

const orgItems: { to: string; labelKey: string }[] = [
  { to: '/dashboard', labelKey: 'sidebar.dashboard' },
  { to: '/athletes', labelKey: 'sidebar.athletes' },
  { to: '/subscriptions', labelKey: 'sidebar.subscriptions' },
  { to: '/attendance', labelKey: 'sidebar.attendance' },
  { to: '/payments', labelKey: 'sidebar.payments' },
  { to: '/badges', labelKey: 'sidebar.badges' },
  { to: '/settings', labelKey: 'sidebar.settings' },
];

const systemItems: { to: string; labelKey: string }[] = [
  { to: '/system/dashboard', labelKey: 'sidebar.dashboard' },
  { to: '/system/organizations', labelKey: 'sidebar.organizations' },
  { to: '/system/categories', labelKey: 'sidebar.categories' },
  { to: '/settings', labelKey: 'sidebar.settings' },
];

export function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const items = user?.role === 'SUPER_ADMIN' ? systemItems : orgItems;
  return (
    <div className={`${open ? 'block' : 'hidden'} md:hidden`}>
      <div
        className="fixed inset-0 z-40 bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="fixed left-0 top-0 z-50 flex h-screen w-72 flex-col border-r border-zinc-800 bg-zinc-950 shadow-xl"
      >
        <div className="px-6 py-5">
          <div className="text-sm font-semibold text-accent">GYM</div>
          <div className="mt-1 text-xs text-zinc-500">SaaS Admin</div>
        </div>

        <nav className="flex-1 overflow-auto px-3 pb-6">
          {items.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                [
                  'group mb-1 flex items-center rounded-lg px-3 py-2 text-sm',
                  'ring-1 ring-transparent',
                  isActive
                    ? 'bg-zinc-900 ring-accent/30 text-zinc-100'
                    : 'text-zinc-300 hover:bg-zinc-900 hover:ring-accent/20',
                ].join(' ')
              }
            >
              <span className="truncate">{t(it.labelKey)}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </div>
  );
}

