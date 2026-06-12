import { api } from './api';

export type TenantUserListItem = {
  id: string;
  name: string;
  email: string;
  roles: string[];
  status: 'active' | 'inactive';
  createdAt: string;
};

type ListUsersResponse = {
  items: TenantUserListItem[];
  page: number;
  limit: number;
  total: number;
};

export type RoleOption = {
  roleId: string;
  roleName: string;
  permissions: string[];
};

export async function fetchUsers(params?: { page?: number; limit?: number; search?: string }) {
  const res = await api.get<ListUsersResponse>('/users', {
    params: {
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
      search: params?.search?.trim() || undefined,
    },
  });
  return res.data;
}

export async function fetchRoleOptions() {
  const res = await api.get<RoleOption[]>('/roles');
  return res.data;
}

export async function createUser(payload: {
  name: string;
  email: string;
  password: string;
  roles: string[];
}) {
  const res = await api.post('/users', payload);
  return res.data;
}
