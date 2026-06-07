import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getApiErrorMessage } from '../services/api';
import {
  fetchRoleOptions,
  fetchUsers,
  type RoleOption,
  type TenantUserListItem,
} from '../services/users.service';
import { AddUserModal } from '../components/AddUserModal';

export default function UsersPage() {
  const { t } = useTranslation();
  const [users, setUsers] = useState<TenantUserListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUsers({ page, limit, search: debouncedSearch });
      setUsers(data.items);
      setTotal(data.total);
    } catch (err) {
      setError(getApiErrorMessage(err, t('usersPage.loadError')));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, limit, page, t]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const next = searchInput.trim();
      setDebouncedSearch((prev) => {
        if (prev !== next) setPage(1);
        return next;
      });
    }, 300);
    return () => window.clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void (async () => {
      try {
        const options = await fetchRoleOptions();
        setRoles(options);
      } catch {
        setRoles([]);
      }
    })();
  }, []);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
        <input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none ring-accent/20 focus:ring-2 sm:w-72"
          placeholder={t('usersPage.searchPlaceholder')}
        />
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 hover:brightness-110"
        >
          {t('usersPage.addUser')}
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-red-200">
          {error}
        </div>
      ) : null}

      <div className="overflow-auto rounded-xl border border-zinc-800">
        <table className="min-w-full text-sm">
          <thead className="bg-zinc-900 text-xs uppercase text-zinc-400">
            <tr>
              <th className="px-4 py-3 text-left">{t('usersPage.colName')}</th>
              <th className="px-4 py-3 text-left">{t('usersPage.colEmail')}</th>
              <th className="px-4 py-3 text-left">{t('usersPage.colRoles')}</th>
              <th className="px-4 py-3 text-left">{t('usersPage.colStatus')}</th>
              <th className="px-4 py-3 text-left">{t('usersPage.colCreatedAt')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-zinc-400">
                  {t('usersPage.loading')}
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                  {t('usersPage.empty')}
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="border-t border-zinc-800/60 bg-zinc-950">
                  <td className="px-4 py-3 font-medium text-zinc-100">{u.name}</td>
                  <td className="px-4 py-3 text-zinc-300">{u.email}</td>
                  <td className="px-4 py-3 text-zinc-300">{u.roles.join(', ') || '-'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        u.status === 'active'
                          ? 'rounded-full bg-soft/15 px-2 py-0.5 text-xs font-medium text-soft'
                          : 'rounded-full bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-400'
                      }
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-300">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-zinc-400">
        <span>{t('usersPage.pagination', { page, totalPages, total })}</span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-zinc-200 disabled:opacity-50"
          >
            {t('usersPage.prev')}
          </button>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-zinc-200 disabled:opacity-50"
          >
            {t('usersPage.next')}
          </button>
        </div>
      </div>

      <AddUserModal
        open={createOpen}
        roles={roles}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          setPage(1);
          void load();
        }}
      />
    </div>
  );
}
