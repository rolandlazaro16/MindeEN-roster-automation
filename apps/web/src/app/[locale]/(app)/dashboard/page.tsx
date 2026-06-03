'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { io } from 'socket.io-client';
import { apiClient, Alert } from '@/lib/api';
import { appConfig } from '@/lib/config';
import { useAuth } from '@/lib/auth-context';

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const { user } = useAuth();
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof apiClient.dashboardSummary>> | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  const load = () => {
    apiClient.dashboardSummary().then(setSummary);
    apiClient.alerts(true).then(setAlerts);
  };

  useEffect(() => {
    load();
    const socket = io(appConfig.wsUrl);
    if (user?.tenantCompanyId) {
      socket.emit('join', user.tenantCompanyId);
    }
    socket.on('alert:created', () => {
      apiClient.alerts(true).then(setAlerts);
      apiClient.dashboardSummary().then(setSummary);
    });
    socket.on('dashboard:update', load);
    return () => {
      socket.disconnect();
    };
  }, [user]);

  if (!summary) return <p>{tCommon('loading')}</p>;

  const cards = [
    { label: t('onDuty'), value: summary.guardsOnDuty, color: 'bg-green-100 text-green-800' },
    { label: t('sites'), value: summary.activeSites, color: 'bg-blue-100 text-blue-800' },
    { label: t('late'), value: summary.lateCount, color: 'bg-red-100 text-red-800' },
    { label: t('openShifts'), value: summary.openShifts, color: 'bg-yellow-100 text-yellow-800' },
    { label: t('totalGuards'), value: summary.totalGuards, color: 'bg-slate-100 text-slate-800' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">{t('title')}</h1>
      
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Main Content Area (Left) */}
        <div className="flex-1 w-full space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h2 className="font-semibold text-slate-800 mb-6">{t('attendanceChart')}</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={summary.weekAttendance}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                <Bar dataKey="rate" fill="#3b82f6" radius={[4, 4, 0, 0]} name="%" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-800">{t('alerts')}</h2>
              <span className="px-2.5 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-bold">{alerts.length}</span>
            </div>
            {alerts.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-sm">
                <span className="text-3xl block mb-2">🎉</span>
                {t('noAlerts')}
              </div>
            ) : (
              <ul className="space-y-3 max-h-80 overflow-auto pr-2">
                {alerts.map((a) => (
                  <li
                    key={a.id}
                    className="text-sm p-4 rounded-xl bg-amber-50 border border-amber-200/60 flex items-start justify-between gap-3 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-amber-500 mt-0.5">⚠️</span>
                      <span className="text-amber-900 font-medium leading-relaxed">{a.message}</span>
                    </div>
                    <button
                      className="w-8 h-8 rounded-lg bg-white text-amber-600 shadow-sm hover:bg-amber-100 transition-colors shrink-0 flex items-center justify-center font-bold"
                      onClick={() => apiClient.resolveAlert(a.id).then(load)}
                      title="Resolve"
                    >
                      ✓
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Vertical Stats Column (Right) */}
        <div className="w-full lg:w-72 flex flex-col gap-4 shrink-0">
          <h2 className="font-semibold text-slate-800 mb-1 lg:hidden">Overview</h2>
          {cards.map((c) => (
            <div key={c.label} className={`relative overflow-hidden rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center justify-between ${c.color}`}>
              <div className="relative z-10">
                <p className="text-sm font-medium opacity-80 mb-1">{c.label}</p>
                <p className="text-3xl font-bold tracking-tight">{c.value}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-xl shrink-0 z-10 backdrop-blur-sm shadow-sm">
                📊
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
