import React, { useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Topbar } from '../components/Topbar';
import { useAuth } from '../auth/auth-context';
import { MobileSidebar } from '../components/MobileSidebar';
import { useTranslation } from 'react-i18next';

export function AdminLayout() {
  const { organization, user, logout } = useAuth();
  const location = useLocation();
  const { t } = useTranslation();
  const organizationName =
    user?.role === 'SUPER_ADMIN' ? 'System Portal' : organization?.name ?? '—';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const title = useMemo(() => {
    if (
      location.pathname === '/' ||
      location.pathname === '/dashboard' ||
      location.pathname === '/system/dashboard'
    ) {
      return t('sidebar.dashboard');
    }
    if (location.pathname === '/system/organizations') {
      return t('sidebar.organizations');
    }
    if (location.pathname === '/system/categories') {
      return t('sidebar.categories');
    }
    if (location.pathname === '/profile') {
      return t('topbar.profile');
    }
    if (location.pathname === '/settings') {
      return t('sidebar.settings');
    }
    const cleaned = location.pathname
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/-/g, ' ');
    if (!cleaned) return t('sidebar.dashboard');
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }, [location.pathname, t]);

  const hiddenTitleRoutes = new Set([
    '/subscriptions',
    '/attendance',
    '/payments',
    '/badges',
  ]);
  const showPageTitle =
    !location.pathname.startsWith('/org/') &&
    !hiddenTitleRoutes.has(location.pathname);

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="flex">
        <Sidebar />
        <MobileSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            organizationName={organizationName}
            user={user}
            onMenuClick={() => setSidebarOpen(true)}
            onLogout={logout}
          />
          <main className="flex-1 px-6 py-6">
            {showPageTitle ? (
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-semibold text-zinc-100">
                    {title}
                  </h1>
                </div>
                <div className="hidden md:block">
                  <div className="text-xs text-zinc-500">v0.1</div>
                </div>
              </div>
            ) : null}
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

