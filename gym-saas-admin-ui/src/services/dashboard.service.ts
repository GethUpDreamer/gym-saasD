import { api } from './api';
import type {
  DashboardAttendance,
  DashboardOverview,
  DashboardRevenue,
} from '../types/api';

export async function fetchDashboardOverview(): Promise<DashboardOverview> {
  const res = await api.get<DashboardOverview>('/dashboard/overview');
  return res.data;
}

export async function fetchDashboardRevenue(): Promise<DashboardRevenue> {
  const res = await api.get<DashboardRevenue>('/dashboard/revenue');
  return res.data;
}

export async function fetchDashboardAttendance(): Promise<DashboardAttendance> {
  const res = await api.get<DashboardAttendance>('/dashboard/attendance');
  return res.data;
}
