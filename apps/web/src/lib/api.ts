import { appConfig } from './config';

const API_URL = appConfig.apiUrl;

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('mra_token');
}

export function setToken(token: string) {
  localStorage.setItem('mra_token', token);
}

export function clearToken() {
  localStorage.removeItem('mra_token');
}

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}/api${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new ApiError(err.message || res.statusText || 'Request failed');
  }
  const text = await res.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

export const apiClient = {
  login: (email: string, password: string) =>
    api<{ accessToken: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => api<User>('/auth/me'),
  dashboardSummary: () => api<DashboardSummary>('/dashboard/summary'),
  alerts: (live?: boolean) => api<Alert[]>('/alerts' + (live ? '?live=true' : '')),
  resolveAlert: (id: string) => api(`/alerts/${id}/resolve`, { method: 'PATCH' }),
  guards: () => api<Guard[]>('/guards'),
  createGuard: (data: Partial<Guard>) =>
    api<Guard>('/guards', { method: 'POST', body: JSON.stringify(data) }),
  updateGuard: (id: string, data: Partial<Guard>) =>
    api<Guard>(`/guards/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteGuard: (id: string) => api(`/guards/${id}`, { method: 'DELETE' }),
  sites: () => api<Site[]>('/sites'),
  createSite: (data: Partial<Site>) =>
    api<Site>('/sites', { method: 'POST', body: JSON.stringify(data) }),
  updateSite: (id: string, data: Partial<Site>) =>
    api<Site>(`/sites/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteSite: (id: string) => api(`/sites/${id}`, { method: 'DELETE' }),
  shifts: () => api<Shift[]>('/shifts'),
  createShift: (data: Partial<Shift>) =>
    api<Shift>('/shifts', { method: 'POST', body: JSON.stringify(data) }),
  updateShift: (id: string, data: Partial<Shift>) =>
    api<Shift>(`/shifts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteShift: (id: string) => api(`/shifts/${id}`, { method: 'DELETE' }),
  users: () => api<User[]>('/users'),
  createUser: (data: { email: string; password: string; name: string; role: string }) =>
    api<User>('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (
    id: string,
    data: { email?: string; password?: string; name?: string; role?: string },
  ) => api<User>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteUser: (id: string) => api(`/users/${id}`, { method: 'DELETE' }),
  assignments: (params?: Record<string, string>) => {
    const q = params ? '?' + new URLSearchParams(params).toString() : '';
    return api<Assignment[]>(`/roster/assignments${q}`);
  },
  createAssignment: (data: object) =>
    api<Assignment>('/roster/assignments', { method: 'POST', body: JSON.stringify(data) }),
  updateAssignment: (id: string, data: object) =>
    api<Assignment>(`/roster/assignments/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteAssignment: (id: string) => api(`/roster/assignments/${id}`, { method: 'DELETE' }),
  replaceAssignment: (id: string, standbyGuardId: string) =>
    api<{ guard?: Guard; notification?: { sent: boolean; channel: string } }>(
      `/roster/assignments/${id}/replace`,
      { method: 'POST', body: JSON.stringify({ standbyGuardId }) },
    ),
  standbyNearby: (siteId: string, date?: string, radiusKm?: number) => {
    const params = new URLSearchParams({ siteId });
    if (date) params.set('date', date);
    if (radiusKm != null) params.set('radiusKm', String(radiusKm));
    return api<StandbyNearby[]>(`/standby/nearby?${params}`);
  },
  timesheets: (start: string, end: string) =>
    api<TimesheetRow[]>(`/reports/timesheets?startDate=${start}&endDate=${end}`),
  attendanceReport: (start: string, end: string) =>
    api<AttendanceRow[]>(`/reports/attendance?startDate=${start}&endDate=${end}`),

  // ─── Super-Admin ──────────────────────────────────────────────────────────
  ownerDashboard: () => api<OwnerDashboard>('/super/dashboard'),
  listCompanies: () => api<TenantCompany[]>('/super/companies'),
  createCompany: (data: {
    name: string;
    slug: string;
    plan?: string;
    expiresAt: string;
  }) => api<TenantCompany>('/super/companies', { method: 'POST', body: JSON.stringify(data) }),
  updateCompany: (id: string, data: Partial<TenantCompany>) =>
    api<TenantCompany>(`/super/companies/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  listPayments: () => api<Payment[]>('/super/payments'),
  createPayment: (data: {
    tenantCompanyId: string;
    amount: number;
    status?: string;
    billingPeriod: string;
  }) => api<Payment>('/super/payments', { method: 'POST', body: JSON.stringify(data) }),
};

export function getApiBaseUrl() {
  return API_URL;
}

export type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  tenantCompanyId?: string | null;
};

export type DashboardSummary = {
  guardsOnDuty: number;
  activeSites: number;
  lateCount: number;
  openShifts: number;
  totalGuards: number;
  weekAttendance: { date: string; rate: number; scheduled: number; attended: number }[];
};

export type Guard = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  rank: string;
  status: string;
  qualifications: string[] | unknown;
};

export type Site = {
  id: string;
  clientName: string;
  address?: string;
  lat: number;
  lng: number;
  geofenceRadiusM: number;
  guardsPerShift: number;
};

export type Shift = { id: string; name: string; startTime: string; endTime: string };

export type Assignment = {
  id: string;
  guardId: string | null;
  siteId: string;
  shiftId: string;
  date: string;
  status: string;
  guard?: Guard | null;
  site?: Site;
  shift?: Shift;
  attendance?: { clockIn?: string } | null;
};

export type Alert = {
  id: string;
  type: string;
  severity: string;
  message: string;
  resolved: boolean;
  createdAt: string;
  site?: Site;
};

export type StandbyNearby = {
  guard: Guard;
  distanceKm: number;
};

export type TimesheetRow = {
  guardName: string;
  regularHours: number;
  overtimeHours: number;
  shifts: number;
};

export type AttendanceRow = {
  guardName: string;
  site: string;
  shift: string;
  date: string;
  clockIn?: string;
  clockOut?: string;
  regularHours: number;
  overtimeHours: number;
};

export type TenantCompany = {
  id: string;
  name: string;
  slug: string;
  status: string;
  plan: string;
  expiresAt: string;
  createdAt: string;
  _count?: { users: number; guards: number; sites: number };
  payments?: Payment[];
};

export type Payment = {
  id: string;
  tenantCompanyId: string;
  amount: number;
  status: string;
  billingPeriod: string;
  createdAt: string;
  tenantCompany?: { name: string; slug: string };
};

export type OwnerDashboard = {
  totalCompanies: number;
  activeCompanies: number;
  suspendedCompanies: number;
  expiringCompanies: number;
  totalRevenue: number;
  monthlyRevenue: { month: string; revenue: number }[];
  recentPayments: Payment[];
};
