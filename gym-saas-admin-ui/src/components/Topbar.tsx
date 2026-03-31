import React from 'react';
import { useTranslation } from 'react-i18next';
import type { User } from '../types/api';

export function Topbar({
  organizationName,
  user,
  onMenuClick,
  onLogout,
}: {
  organizationName: string;
  user: User | null;
  onMenuClick?: () => void;
  onLogout?: () => void;
}) {
  const { i18n } = useTranslation();

  return (
    <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-800 bg-zinc-950/80 px-6 py-4 backdrop-blur">
      <div className="flex min-w-0 items-start gap-3">
        {onMenuClick ? (
          <button
            type="button"
            onClick={onMenuClick}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 md:hidden"
            aria-label="Open menu"
          >
            <span className="text-base text-zinc-200">☰</span>
          </button>
        ) : null}
        <div className="flex min-w-0 flex-col">
        <div className="text-sm text-zinc-400">Organization</div>
        <div className="truncate text-lg font-semibold text-zinc-100">{organizationName}</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-full bg-zinc-900 ring-1 ring-zinc-800" />
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-zinc-100">{user?.email ?? 'User'}</div>
          <div className="text-xs text-zinc-400">{user?.role ?? ''}</div>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <select
            value={i18n.language}
            onChange={(e) => {
              void i18n.changeLanguage(e.target.value);
            }}
            aria-label="Language"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 outline-none focus:ring-2 focus:ring-accent/30"
          >
            <option value="fr">FR</option>
            <option value="en">EN</option>
            <option value="ar">AR</option>
          </select>
        </div>

        {onLogout ? (
          <button
            type="button"
            onClick={onLogout}
            className="ml-2 hidden rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-100 hover:bg-zinc-900 md:inline-flex"
          >
            Logout
          </button>
        ) : null}
      </div>
    </div>
  );
}

