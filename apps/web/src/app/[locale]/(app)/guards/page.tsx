'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { apiClient, Guard, ApiError } from '@/lib/api';
import { useToast } from '@/components/Toast';

const GUARD_STATUSES = ['ACTIVE', 'ON_LEAVE', 'OFF_DUTY', 'SUSPENDED'] as const;

const emptyForm = {
  name: '',
  rank: '',
  phone: '',
  qualifications: '',
  status: 'ACTIVE' as string,
};

function qualificationsToString(q: Guard['qualifications']): string {
  if (Array.isArray(q)) return q.join(', ');
  return '';
}

export default function GuardsPage() {
  const t = useTranslations('guards');
  const tCommon = useTranslations('common');
  const { show } = useToast();
  const [guards, setGuards] = useState<Guard[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = () => apiClient.guards().then(setGuards);
  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return t('statusActive');
      case 'ON_LEAVE':
        return t('statusOnLeave');
      case 'OFF_DUTY':
        return t('statusOffDuty');
      case 'SUSPENDED':
        return t('statusSuspended');
      default:
        return status;
    }
  };

  const parseQualifications = () =>
    form.qualifications
      .split(',')
      .map((q) => q.trim())
      .filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qualifications = parseQualifications();
    try {
      if (editingId) {
        await apiClient.updateGuard(editingId, {
          name: form.name,
          rank: form.rank,
          phone: form.phone || undefined,
          qualifications,
          status: form.status,
        });
        show(t('updated'), 'success');
      } else {
        await apiClient.createGuard({
          name: form.name,
          rank: form.rank,
          phone: form.phone || undefined,
          qualifications,
          status: 'ACTIVE',
        });
        show(t('created'), 'success');
      }
      resetForm();
      load();
    } catch (err) {
      show(
        err instanceof ApiError ? err.message : editingId ? t('updateFailed') : t('failed'),
        'error',
      );
    }
  };

  const startEdit = (g: Guard) => {
    setEditingId(g.id);
    setForm({
      name: g.name,
      rank: g.rank,
      phone: g.phone || '',
      qualifications: qualificationsToString(g.qualifications),
      status: g.status,
    });
  };

  const handleDelete = async (g: Guard) => {
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await apiClient.deleteGuard(g.id);
      if (editingId === g.id) resetForm();
      load();
      show(t('deleted'), 'success');
    } catch (err) {
      show(err instanceof ApiError ? err.message : t('deleteFailed'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-4 flex flex-wrap gap-3 items-end">
        <input
          placeholder={t('name')}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="border rounded px-3 py-2"
          required
        />
        <input
          placeholder={t('rank')}
          value={form.rank}
          onChange={(e) => setForm({ ...form, rank: e.target.value })}
          className="border rounded px-3 py-2"
          required
        />
        <input
          placeholder={t('phone')}
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="border rounded px-3 py-2"
        />
        <input
          placeholder={t('qualifications')}
          value={form.qualifications}
          onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
          className="border rounded px-3 py-2 min-w-[200px]"
        />
        {editingId && (
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="border rounded px-3 py-2"
          >
            {GUARD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        )}
        <button type="submit" className="bg-mra-primary text-white px-4 py-2 rounded-lg">
          {editingId ? tCommon('save') : t('add')}
        </button>
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="border border-slate-300 px-4 py-2 rounded-lg"
          >
            {tCommon('cancel')}
          </button>
        )}
      </form>
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-100">
            <tr>
              <th className="text-left p-3">{t('name')}</th>
              <th className="text-left p-3">{t('rank')}</th>
              <th className="text-left p-3">{t('phone')}</th>
              <th className="text-left p-3">{t('status')}</th>
              <th className="text-left p-3">{tCommon('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {guards.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-4 text-slate-500">
                  {tCommon('loading')}
                </td>
              </tr>
            ) : (
              guards.map((g) => (
                <tr key={g.id} className={`border-t ${editingId === g.id ? 'bg-slate-50' : ''}`}>
                  <td className="p-3 font-medium">{g.name}</td>
                  <td className="p-3">{g.rank}</td>
                  <td className="p-3">{g.phone || '—'}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded text-xs ${
                        g.status === 'ACTIVE' ? 'bg-green-100' : 'bg-slate-100'
                      }`}
                    >
                      {statusLabel(g.status)}
                    </span>
                  </td>
                  <td className="p-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(g)}
                      className="text-mra-primary text-xs font-medium"
                    >
                      {tCommon('edit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(g)}
                      className="text-red-600 text-xs font-medium"
                    >
                      {tCommon('delete')}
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
