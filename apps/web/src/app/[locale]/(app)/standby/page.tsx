'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { apiClient, Site, Assignment, StandbyNearby, ApiError } from '@/lib/api';
import { useToast } from '@/components/Toast';

export default function StandbyPage() {
  const t = useTranslations('standby');
  const { show } = useToast();
  const [sites, setSites] = useState<Site[]>([]);
  const [siteId, setSiteId] = useState('');
  const [nearby, setNearby] = useState<StandbyNearby[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState('');

  useEffect(() => {
    apiClient.sites().then((s) => {
      setSites(s);
      if (s[0]) setSiteId(s[0].id);
    });
    const start = new Date().toISOString().split('T')[0];
    apiClient.assignments({ startDate: start, endDate: start }).then((a) => {
      const needsReplace = a.filter((x) =>
        ['LATE', 'OPEN', 'NO_SHOW'].includes(x.status),
      );
      setAssignments(needsReplace);
      if (needsReplace[0]) setSelectedAssignment(needsReplace[0].id);
    });
  }, []);

  useEffect(() => {
    if (!siteId) return;
    apiClient
      .standbyNearby(siteId)
      .then(setNearby)
      .catch(() => setNearby([]));
  }, [siteId]);

  const handleReplace = async (guardId: string) => {
    if (!selectedAssignment) return;
    try {
      const res = await apiClient.replaceAssignment(selectedAssignment, guardId);
      show(t('replaced'), 'success');
      if (res.notification?.sent) {
        show(t('notificationSent', { channel: res.notification.channel }), 'info');
      }
      apiClient.standbyNearby(siteId).then(setNearby);
    } catch (err) {
      show(err instanceof ApiError ? err.message : t('replaceFailed'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <div className="flex flex-wrap gap-4">
        <div>
          <label className="text-xs text-slate-500 block mb-1">{t('selectSite')}</label>
          <select
            value={siteId}
            onChange={(e) => setSiteId(e.target.value)}
            className="border rounded px-3 py-2"
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.clientName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-slate-500 block mb-1">{t('selectAssignment')}</label>
          <select
            value={selectedAssignment}
            onChange={(e) => setSelectedAssignment(e.target.value)}
            className="border rounded px-3 py-2 min-w-[240px]"
          >
            {assignments.length === 0 ? (
              <option value="">{t('noneNearby')}</option>
            ) : (
              assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.site?.clientName} — {a.guard?.name || '—'} ({a.status})
                </option>
              ))
            )}
          </select>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <h2 className="p-4 font-semibold border-b">{t('nearby')}</h2>
        <table className="w-full text-sm">
          <thead className="bg-slate-100">
            <tr>
              <th className="text-left p-3">Guard</th>
              <th className="text-left p-3">{t('distance')}</th>
              <th className="text-left p-3">{t('replace')}</th>
            </tr>
          </thead>
          <tbody>
            {nearby.length === 0 ? (
              <tr>
                <td colSpan={3} className="p-4 text-slate-500">
                  {t('noneNearby')}
                </td>
              </tr>
            ) : (
              nearby.map((n) => (
                <tr key={n.guard.id} className="border-t">
                  <td className="p-3">{n.guard.name}</td>
                  <td className="p-3">{n.distanceKm}</td>
                  <td className="p-3">
                    <button
                      onClick={() => handleReplace(n.guard.id)}
                      disabled={!selectedAssignment}
                      className="bg-mra-accent text-slate-900 px-3 py-1 rounded text-xs font-medium disabled:opacity-50"
                    >
                      {t('replace')}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
