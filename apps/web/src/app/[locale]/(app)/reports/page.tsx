'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { apiClient, TimesheetRow, AttendanceRow, ApiError, getApiBaseUrl, getToken } from '@/lib/api';
import { useToast } from '@/components/Toast';

export default function ReportsPage() {
  const t = useTranslations('reports');
  const { show } = useToast();
  const [start, setStart] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [end, setEnd] = useState(new Date().toISOString().split('T')[0]);
  const [timesheets, setTimesheets] = useState<TimesheetRow[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = async () => {
    if (!start || !end) {
      show(t('dateRequired'), 'error');
      return;
    }
    if (start > end) {
      show(t('dateRequired'), 'error');
      return;
    }
    try {
      const [ts, att] = await Promise.all([
        apiClient.timesheets(start, end),
        apiClient.attendanceReport(start, end),
      ]);
      setTimesheets(ts);
      setAttendance(att);
      setLoaded(true);
    } catch (err) {
      show(err instanceof ApiError ? err.message : t('loadFailed'), 'error');
    }
  };

  const downloadCsv = async (type: 'attendance' | 'timesheets') => {
    if (!start || !end) {
      show(t('dateRequired'), 'error');
      return;
    }
    const res = await fetch(
      `${getApiBaseUrl()}/api/reports/${type}?startDate=${start}&endDate=${end}&format=csv`,
      { headers: { Authorization: `Bearer ${getToken()}` } },
    );
    if (!res.ok) {
      show(t('loadFailed'), 'error');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <div className="flex flex-wrap gap-3 items-end bg-white p-4 rounded-xl shadow">
        <div>
          <label className="text-xs block mb-1">{t('startDate')}</label>
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="border rounded px-3 py-2"
            required
          />
        </div>
        <div>
          <label className="text-xs block mb-1">{t('endDate')}</label>
          <input
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="border rounded px-3 py-2"
            required
          />
        </div>
        <button onClick={load} className="bg-mra-primary text-white px-4 py-2 rounded-lg">
          {t('load')}
        </button>
        <button
          onClick={() => downloadCsv('attendance')}
          className="border px-4 py-2 rounded-lg text-sm"
          disabled={!loaded}
        >
          {t('downloadCsv')} — {t('attendance')}
        </button>
        <button
          onClick={() => downloadCsv('timesheets')}
          className="border px-4 py-2 rounded-lg text-sm"
          disabled={!loaded}
        >
          {t('downloadCsv')} — {t('timesheets')}
        </button>
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow p-4 overflow-auto">
          <h2 className="font-semibold mb-3">{t('timesheets')}</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="p-2">{t('guard')}</th>
                <th className="p-2">{t('regular')}</th>
                <th className="p-2">{t('overtime')}</th>
              </tr>
            </thead>
            <tbody>
              {timesheets.map((r) => (
                <tr key={r.guardName} className="border-t">
                  <td className="p-2">{r.guardName}</td>
                  <td className="p-2">{r.regularHours.toFixed(1)}</td>
                  <td className="p-2">{r.overtimeHours.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-white rounded-xl shadow p-4 overflow-auto">
          <h2 className="font-semibold mb-3">{t('attendance')}</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="p-2">{t('guard')}</th>
                <th className="p-2">{t('site')}</th>
                <th className="p-2">{t('clockIn')}</th>
                <th className="p-2">{t('clockOut')}</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((r, i) => (
                <tr key={`${r.guardName}-${r.date}-${i}`} className="border-t">
                  <td className="p-2">{r.guardName}</td>
                  <td className="p-2">{r.site}</td>
                  <td className="p-2">{r.clockIn ? new Date(r.clockIn).toLocaleString() : '—'}</td>
                  <td className="p-2">{r.clockOut ? new Date(r.clockOut).toLocaleString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
