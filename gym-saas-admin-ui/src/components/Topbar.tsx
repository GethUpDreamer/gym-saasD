import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { User } from '../types/api';

type LangCode = 'fr' | 'en' | 'ar';

const LANGUAGES: { code: LangCode; flag: string; label: string }[] = [
  { code: 'fr', flag: '🇫🇷', label: 'FR' },
  { code: 'en', flag: '🇬🇧', label: 'EN' },
  { code: 'ar', flag: '🇲🇦', label: 'AR' },
];

function useClickOutside(
  ref: React.RefObject<HTMLElement | null>,
  onOutside: () => void,
  enabled: boolean,
) {
  const onOutsideRef = useRef(onOutside);
  onOutsideRef.current = onOutside;
  useEffect(() => {
    if (!enabled) return;
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onOutsideRef.current();
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [ref, enabled]);
}

function userInitials(user: User | null): string {
  if (!user?.email) return '?';
  const local = user.email.split('@')[0] ?? '';
  const parts = local.split(/[._-]/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase().slice(0, 2);
  }
  return local.slice(0, 2).toUpperCase() || '?';
}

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
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [langOpen, setLangOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useClickOutside(langRef, () => setLangOpen(false), langOpen);
  useClickOutside(userRef, () => setUserOpen(false), userOpen);

  const currentLang = useMemo(() => {
    const lng = (i18n.language || 'fr').split('-')[0] as LangCode;
    return LANGUAGES.find((l) => l.code === lng) ?? LANGUAGES[0];
  }, [i18n.language]);

  const displayName = useMemo(() => {
    if (!user?.email) return t('topbar.userFallback');
    return user.email.split('@')[0] ?? user.email;
  }, [user?.email, t]);

  function handleLogout() {
    setUserOpen(false);
    onLogout?.();
    navigate('/login', { replace: true });
  }

  return (
    <div className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800 bg-zinc-950/90 px-4 py-3 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {onMenuClick ? (
          <button
            type="button"
            onClick={onMenuClick}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 md:hidden"
            aria-label={t('topbar.openMenu')}
          >
            <span className="text-base text-zinc-200">☰</span>
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="text-xs text-zinc-500">{t('topbar.organizationLabel')}</div>
          <div className="truncate text-base font-semibold text-zinc-100 sm:text-lg">
            {organizationName}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* 1) Language — first control on the right */}
        <div className="relative" ref={langRef}>
          <button
            type="button"
            onClick={() => {
              setLangOpen((o) => !o);
              setUserOpen(false);
            }}
            className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100 shadow-sm transition hover:border-zinc-700 hover:bg-zinc-900"
            aria-expanded={langOpen}
            aria-haspopup="listbox"
            aria-label={t('topbar.language')}
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-base leading-none"
              aria-hidden
            >
              {currentLang.flag}
            </span>
            <span className="hidden font-medium sm:inline">{currentLang.label}</span>
            <span className="text-zinc-500">▾</span>
          </button>
          {langOpen ? (
            <ul
              role="listbox"
              className="absolute right-0 top-full z-50 mt-1.5 min-w-[11rem] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 py-1 shadow-xl shadow-black/40"
            >
              {LANGUAGES.map((lang) => (
                <li key={lang.code} role="option" aria-selected={currentLang.code === lang.code}>
                  <button
                    type="button"
                    className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition hover:bg-zinc-900 ${
                      currentLang.code === lang.code ? 'text-accent' : 'text-zinc-200'
                    }`}
                    onClick={() => {
                      void i18n.changeLanguage(lang.code);
                      setLangOpen(false);
                    }}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-base">
                      {lang.flag}
                    </span>
                    <span className="font-medium">{lang.label}</span>
                    <span className="ml-auto text-xs text-zinc-500">
                      {lang.code === 'fr'
                        ? 'Français'
                        : lang.code === 'en'
                          ? 'English'
                          : 'العربية'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {/* Future: notifications */}
        <button
          type="button"
          disabled
          title={t('topbar.notificationsSoon')}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800/80 bg-zinc-950/80 text-zinc-500 shadow-sm"
          aria-label={t('topbar.notifications')}
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
            />
          </svg>
        </button>

        {/* Future: theme toggle */}
        <button
          type="button"
          disabled
          title={t('topbar.themeSoon')}
          className="hidden h-10 w-10 items-center justify-center rounded-xl border border-zinc-800/80 bg-zinc-950/80 text-zinc-500 shadow-sm md:inline-flex"
          aria-label={t('topbar.themeToggle')}
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
            />
          </svg>
        </button>

        {/* User menu */}
        <div className="relative ml-0.5" ref={userRef}>
          <button
            type="button"
            onClick={() => {
              setUserOpen((o) => !o);
              setLangOpen(false);
            }}
            className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 py-1.5 pl-1.5 pr-2 shadow-sm transition hover:border-zinc-700 hover:bg-zinc-900 sm:pr-3"
            aria-expanded={userOpen}
            aria-haspopup="menu"
            aria-label={t('topbar.userMenu')}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-zinc-700 to-zinc-900 text-xs font-semibold text-zinc-100 ring-1 ring-zinc-700">
              {userInitials(user)}
            </span>
            <span className="hidden max-w-[8rem] truncate text-sm font-medium text-zinc-200 sm:block">
              {displayName}
            </span>
            <span className="text-zinc-500">▾</span>
          </button>
          {userOpen ? (
            <div
              role="menu"
              className="absolute right-0 top-full z-50 mt-1.5 min-w-[12rem] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 py-1 shadow-xl shadow-black/40"
            >
              <div className="border-b border-zinc-800 px-3 py-2 sm:hidden">
                <div className="truncate text-sm font-medium text-zinc-100">{user?.email}</div>
                <div className="text-xs text-zinc-500">{user?.role}</div>
              </div>
              <button
                type="button"
                role="menuitem"
                className="block w-full px-3 py-2.5 text-left text-sm text-zinc-200 transition hover:bg-zinc-900"
                onClick={() => {
                  setUserOpen(false);
                  navigate('/profile');
                }}
              >
                {t('topbar.profile')}
              </button>
              <button
                type="button"
                role="menuitem"
                className="block w-full px-3 py-2.5 text-left text-sm text-zinc-200 transition hover:bg-zinc-900"
                onClick={() => {
                  setUserOpen(false);
                  navigate('/settings');
                }}
              >
                {t('topbar.settings')}
              </button>
              <div className="my-1 border-t border-zinc-800" />
              <button
                type="button"
                role="menuitem"
                className="block w-full px-3 py-2.5 text-left text-sm text-red-300 transition hover:bg-zinc-900"
                onClick={handleLogout}
              >
                {t('topbar.logout')}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
