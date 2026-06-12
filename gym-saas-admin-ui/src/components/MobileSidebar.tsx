import React, { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/auth-context';
import { ORG_NAV_ITEMS } from '../config/org-nav';

const systemItems: { to: string; labelKey: string }[] = [
  { to: '/system/dashboard', labelKey: 'sidebar.dashboard' },
  { to: '/system/organizations', labelKey: 'sidebar.organizations' },
  { to: '/system/categories', labelKey: 'sidebar.categories' },
  { to: '/settings', labelKey: 'sidebar.settings' },
];

type NavItem = { to: string; labelKey: string };
type NavSection = { title: string; items: NavItem[] };

const ORG_SECTIONS: NavSection[] = [
  {
    title: 'MAIN',
    items: [
      { to: '/dashboard', labelKey: 'sidebar.dashboard' },
      { to: '/org/calendar', labelKey: 'sidebar.calendar' },
      { to: '/org/athletes', labelKey: 'sidebar.athletes' },
    ],
  },
  {
    title: 'MANAGEMENT',
    items: [
      { to: '/subscriptions', labelKey: 'sidebar.subscriptions' },
      { to: '/payments', labelKey: 'sidebar.payments' },
      { to: '/attendance', labelKey: 'sidebar.attendance' },
    ],
  },
  {
    title: 'ADMIN',
    items: [
      { to: '/org/users', labelKey: 'sidebar.users' },
      { to: '/badges', labelKey: 'sidebar.badges' },
      { to: '/settings', labelKey: 'sidebar.settings' },
    ],
  },
];

export function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const { user, hasPermission, permissionsLoading } = useAuth();
  const orgItemsByPath = useMemo(
    () =>
      new Map(
        ORG_NAV_ITEMS.map((it) => [
          it.to,
          !it.permission || (!permissionsLoading && hasPermission(it.permission)),
        ]),
      ),
    [hasPermission, permissionsLoading],
  );
  const orgSections = useMemo(
    () =>
      ORG_SECTIONS.map((section) => ({
        ...section,
        items: section.items.filter((it) => orgItemsByPath.get(it.to)),
      })).filter((section) => section.items.length > 0),
    [orgItemsByPath],
  );

  function renderItem(it: NavItem) {
    const icon = iconForPath(it.to);
    return (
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
        <span className="mr-2 inline-flex h-4 w-4 shrink-0 items-center justify-center text-zinc-400">
          {icon}
        </span>
        <span className="truncate">{t(it.labelKey)}</span>
      </NavLink>
    );
  }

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
          {user?.role === 'SUPER_ADMIN'
            ? systemItems.map(renderItem)
            : orgSections.map((section) => (
                <div key={section.title} className="mb-4">
                  <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    {section.title}
                  </div>
                  {section.items.map(renderItem)}
                </div>
              ))}
        </nav>
      </aside>
    </div>
  );
}

function iconForPath(path: string): React.ReactNode {
  const common = 'h-4 w-4';
  switch (path) {
    case '/dashboard':
    case '/system/dashboard':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path d="M3 13h8V3H3v10Zm10 8h8V11h-8v10ZM3 21h8v-6H3v6Zm10-10h8V3h-8v8Z" fill="currentColor" />
        </svg>
      );
    case '/org/calendar':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path d="M7 2h2v3H7V2Zm8 0h2v3h-2V2ZM4 6h16v14H4V6Zm2 4v8h12v-8H6Z" fill="currentColor" />
        </svg>
      );
    case '/org/athletes':
    case '/org/users':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 1 1 14 0H5Z" fill="currentColor" />
        </svg>
      );
    case '/subscriptions':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path d="M4 5h16v14H4V5Zm3 3v2h10V8H7Zm0 4v2h6v-2H7Z" fill="currentColor" />
        </svg>
      );
    case '/payments':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path d="M3 7h18v10H3V7Zm2 2v6h14V9H5Zm2 1h5v2H7v-2Z" fill="currentColor" />
        </svg>
      );
    case '/attendance':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path d="M10 17 5 12l1.4-1.4 3.6 3.6 7.6-7.6L19 8l-9 9Z" fill="currentColor" />
        </svg>
      );
    case '/badges':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path d="m12 2 2.7 5.4 6 .9-4.3 4.2 1 5.9L12 15.9 6.6 18.4l1-5.9L3.3 8.3l6-.9L12 2Z" fill="currentColor" />
        </svg>
      );
    case '/settings':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path d="m19.1 13 .2-1-.2-1 2-1.6-2-3.5-2.4 1a7.3 7.3 0 0 0-1.7-1l-.4-2.6h-4l-.4 2.6c-.6.2-1.1.5-1.7 1l-2.4-1-2 3.5 2 1.6-.2 1 .2 1-2 1.6 2 3.5 2.4-1c.5.4 1 .8 1.7 1l.4 2.6h4l.4-2.6c.6-.2 1.2-.6 1.7-1l2.4 1 2-3.5-2-1.6ZM12 15a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" fill="currentColor" />
        </svg>
      );
    case '/system/organizations':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path d="M3 21V8l9-5 9 5v13H3Zm2-2h5v-5H5v5Zm7 0h7V8.9l-7-3.9V19Z" fill="currentColor" />
        </svg>
      );
    case '/system/categories':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path d="M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z" fill="currentColor" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <circle cx="12" cy="12" r="4" fill="currentColor" />
        </svg>
      );
  }
}

