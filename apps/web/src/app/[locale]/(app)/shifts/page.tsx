'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { apiClient, Shift, ApiError } from '@/lib/api';
import { useToast } from '@/components/Toast';

const emptyForm = { name: '', startTime: '', endTime: '' };

export default function ShiftsPage() {
  const t = useTranslations('shifts');
  const tCommon = useTranslations('common');
  const { show } = useToast();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = () => apiClient.shifts().then(setShifts);
  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiClient.updateShift(editingId, form);
        show(t('updated'), 'success');
      } else {
        await apiClient.createShift(form);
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

  const startEdit = (s: Shift) => {
    setEditingId(s.id);
    setForm({ name: s.name, startTime: s.startTime, endTime: s.endTime });
  };

  const handleDelete = async (s: Shift) => {
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await apiClient.deleteShift(s.id);
      if (editingId === s.id) resetForm();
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
          type="time"
          value={form.startTime}
          onChange={(e) => setForm({ ...form, startTime: e.target.value })}
          className="border rounded px-3 py-2"
          required
        />
        <input
          type="time"
          value={form.endTime}
          onChange={(e) => setForm({ ...form, endTime: e.target.value })}
          className="border rounded px-3 py-2"
          required
        />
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
              <th className="text-left p-3">{t('start')}</th>
              <th className="text-left p-3">{t('end')}</th>
              <th className="text-left p-3">{tCommon('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {shifts.map((s) => (
              <tr key={s.id} className={`border-t ${editingId === s.id ? 'bg-slate-50' : ''}`}>
                <td className="p-3 font-medium">{s.name}</td>
                <td className="p-3">{s.startTime}</td>
                <td className="p-3">{s.endTime}</td>
                <td className="p-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(s)}
                    className="text-mra-primary text-xs font-medium"
                  >
                    {tCommon('edit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(s)}
                    className="text-red-600 text-xs font-medium"
                  >
                    {tCommon('delete')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
