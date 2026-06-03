'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { apiClient, OwnerDashboard, Payment } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function SuperDashboardPage() {
  const t = useTranslations('superAdmin');
  const { user } = useAuth();
  const router = useRouter();
  const locale = useLocale();
  const [data, setData] = useState<OwnerDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.role !== 'SUPER_ADMIN') {
      router.replace(`/${locale}/dashboard`);
      return;
    }
    if (user?.role === 'SUPER_ADMIN') {
      apiClient
        .ownerDashboard()
        .then(setData)
        .finally(() => setLoading(false));
    }
  }, [user, router, locale]);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const statCards = [
    {
      label: t('totalCompanies'),
      value: data.totalCompanies,
      icon: '🏢',
      color: 'from-violet-500 to-purple-600',
      bg: 'bg-violet-50',
      text: 'text-violet-700',
    },
    {
      label: t('activeCompanies'),
      value: data.activeCompanies,
      icon: '✅',
      color: 'from-emerald-400 to-teal-500',
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
    },
    {
      label: t('suspendedCompanies'),
      value: data.suspendedCompanies,
      icon: '🚫',
      color: 'from-red-400 to-rose-500',
      bg: 'bg-red-50',
      text: 'text-red-700',
    },
    {
      label: t('expiringCompanies'),
      value: data.expiringCompanies,
      icon: '⏳',
      color: 'from-amber-400 to-orange-500',
      bg: 'bg-amber-50',
      text: 'text-amber-700',
    },
    {
      label: t('totalRevenue'),
      value: `$${data.totalRevenue.toLocaleString()}`,
      icon: '💰',
      color: 'from-blue-500 to-indigo-600',
      bg: 'bg-blue-50',
      text: 'text-blue-700',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-lg"
          style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
        >
          ⚡
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('dashboardTitle')}</h1>
          <p className="text-sm text-slate-500">Platform-wide overview</p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {statCards.map((c) => (
          <div
            key={c.label}
            className="relative overflow-hidden rounded-2xl p-5 bg-white shadow-sm border border-slate-100 group hover:shadow-md transition-all duration-200"
          >
            <div
              className={`absolute top-0 right-0 w-20 h-20 rounded-full opacity-10 bg-gradient-to-br ${c.color} -translate-y-4 translate-x-4`}
            />
            <div className="text-2xl mb-2">{c.icon}</div>
            <p className="text-2xl font-bold text-slate-900">{c.value}</p>
            <p className={`text-xs font-medium mt-1 ${c.text}`}>{c.label}</p>
          </div>
        ))}
      </div>

      {/* Monthly Revenue Chart */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h2 className="font-semibold text-slate-800 mb-6">{t('monthlyChart')}</h2>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={data.monthlyRevenue} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={(v) => `$${v}`} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
              formatter={(v: number) => [`$${v.toLocaleString()}`, 'Revenue']}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#7c3aed"
              strokeWidth={2.5}
              fill="url(#revenueGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Recent Payments */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">{t('recentPayments')}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50">
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('company')}</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('amount')}</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('billingPeriod')}</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('paymentStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {data.recentPayments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-400 text-sm">
                    {t('noPayments')}
                  </td>
                </tr>
              ) : (
                data.recentPayments.map((p: Payment) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3 font-medium text-slate-800">
                      {p.tenantCompany?.name ?? '—'}
                    </td>
                    <td className="px-6 py-3 text-emerald-600 font-semibold">
                      ${p.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-3 text-slate-600">{p.billingPeriod}</td>
                    <td className="px-6 py-3">
                      <PaymentStatusBadge status={p.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function PaymentStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PAID: 'bg-emerald-100 text-emerald-700',
    PENDING: 'bg-amber-100 text-amber-700',
    FAILED: 'bg-red-100 text-red-700',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] ?? 'bg-slate-100 text-slate-600'}`}>
      {status}
    </span>
  );
}
