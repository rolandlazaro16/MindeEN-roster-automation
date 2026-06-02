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

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof apiClient.dashboardSummary>> | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  const load = () => {
    apiClient.dashboardSummary().then(setSummary);
    apiClient.alerts(true).then(setAlerts);
  };

  useEffect(() => {
    load();
    const socket = io(appConfig.wsUrl);
    socket.on('alert:created', () => {
      apiClient.alerts(true).then(setAlerts);
      apiClient.dashboardSummary().then(setSummary);
    });
    socket.on('dashboard:update', load);
    return () => {
      socket.disconnect();
    };
  }, []);

  if (!summary) return <p>{tCommon('loading')}</p>;

  const cards = [
    { label: t('onDuty'), value: summary.guardsOnDuty, color: 'bg-green-100 text-green-800' },
    { label: t('sites'), value: summary.activeSites, color: 'bg-blue-100 text-blue-800' },
    { label: t('late'), value: summary.lateCount, color: 'bg-red-100 text-red-800' },
    { label: t('openShifts'), value: summary.openShifts, color: 'bg-yellow-100 text-yellow-800' },
    { label: t('totalGuards'), value: summary.totalGuards, color: 'bg-slate-100 text-slate-800' },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {cards.map((c) => (
          <div key={c.label} className={`rounded-xl p-4 ${c.color}`}>
            <p className="text-2xl font-bold">{c.value}</p>
            <p className="text-sm mt-1">{c.label}</p>
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="font-semibold mb-4">{t('alerts')}</h2>
          {alerts.length === 0 ? (
            <p className="text-slate-500 text-sm">{t('noAlerts')}</p>
          ) : (
            <ul className="space-y-2 max-h-64 overflow-auto">
              {alerts.map((a) => (
                <li
                  key={a.id}
                  className="text-sm p-3 rounded-lg bg-amber-50 border border-amber-200 flex justify-between gap-2"
                >
                  <span>{a.message}</span>
                  <button
                    className="text-xs text-mra-primary shrink-0"
                    onClick={() => apiClient.resolveAlert(a.id).then(load)}
                  >
                    ✓
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="font-semibold mb-4">{t('attendanceChart')}</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={summary.weekAttendance}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis unit="%" domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="rate" fill="#0f4c81" name="%" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
