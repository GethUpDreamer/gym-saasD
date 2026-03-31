import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { getAccessToken, getOrganizationId, getUser, setAccessToken, setOrganizationId, setUser, clearAccessToken, clearOrganizationId, clearUser } from './auth-storage';
import type { Organization, User, UserRole } from '../types/api';

type AuthState = {
  token: string | null;
  user: User | null;
  organization: Organization | null;
  loading: boolean;
};

type AuthContextValue = AuthState & {
  login: (
    params: { email: string; password: string; organizationId?: string },
  ) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  hasRole: (role: UserRole) => boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(getAccessToken());
  const [user, setUserState] = useState<User | null>(getUser<User>());
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(false);

  const organizationId = useMemo(() => getOrganizationId(), []);

  async function refreshProfile() {
    if (!token) return;
    setLoading(true);
    try {
      const me = await api.get<User>('/users/me');
      setUserState(me.data);
      setUser(me.data);

      const isSuperAdmin = me.data.role === 'SUPER_ADMIN';
      const orgId = me.data.organizationId ?? organizationId;
      if (!isSuperAdmin && orgId) {
        const org = await api.get<Organization>(`/organizations/${orgId}`);
        setOrganization(org.data);
      } else {
        setOrganization(null);
      }
    } catch {
      // If token is stale/invalid or requests fail, clear local auth and force re-login.
      clearAccessToken();
      clearUser();
      clearOrganizationId();
      setToken(null);
      setUserState(null);
      setOrganization(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      void refreshProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login(params: {
    email: string;
    password: string;
    organizationId?: string;
  }) {
    setLoading(true);
    try {
      const email = params.email.trim().toLowerCase();
      const password = params.password;
      const organizationIdFinal = (
        params.organizationId?.trim() ?? organizationId?.trim()
      )?.trim();

      if (!organizationIdFinal) {
        throw new Error(
          'Organization ID is required for multi-tenant login.',
        );
      }

      const res = await api.post<{ accessToken: string; user: User }>('/auth/login', {
        organizationId: organizationIdFinal,
        email,
        password,
      });
      setAccessToken(res.data.accessToken);
      setUserState(res.data.user);
      setUser(res.data.user);
      setOrganizationId(organizationIdFinal);
      setToken(res.data.accessToken);

      const isSuperAdmin = res.data.user.role === 'SUPER_ADMIN';
      if (!isSuperAdmin) {
        const org = await api.get<Organization>(
          `/organizations/${organizationIdFinal}`,
        );
        setOrganization(org.data);
      } else {
        setOrganization(null);
      }
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    clearAccessToken();
    clearUser();
    clearOrganizationId();
    setToken(null);
    setUserState(null);
    setOrganization(null);
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      organization,
      loading,
      login,
      logout,
      refreshProfile,
      hasRole: (role) => user?.role === role,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [token, user, organization, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

