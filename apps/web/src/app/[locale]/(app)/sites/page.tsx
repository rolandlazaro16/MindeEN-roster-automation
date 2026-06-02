'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { apiClient, Site, ApiError } from '@/lib/api';
import { useToast } from '@/components/Toast';

const emptyForm = {
  clientName: '',
  address: '',
  lat: '' as string | number,
  lng: '' as string | number,
  geofenceRadiusM: 100,
};

export default function SitesPage() {
  const t = useTranslations('sites');
  const tCommon = useTranslations('common');
  const { show } = useToast();
  const [sites, setSites] = useState<Site[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = () => apiClient.sites().then(setSites);
  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      show(t('locationError'), 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          lat: Math.round(pos.coords.latitude * 1e6) / 1e6,
          lng: Math.round(pos.coords.longitude * 1e6) / 1e6,
        }));
      },
      () => show(t('locationError'), 'error'),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      show(t('invalidCoords'), 'error');
      return;
    }
    const payload = {
      clientName: form.clientName,
      address: form.address || undefined,
      lat,
      lng,
      geofenceRadiusM: form.geofenceRadiusM,
    };
    try {
      if (editingId) {
        await apiClient.updateSite(editingId, payload);
        show(t('updated'), 'success');
      } else {
        await apiClient.createSite(payload);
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

  const startEdit = (s: Site) => {
    setEditingId(s.id);
    setForm({
      clientName: s.clientName,
      address: s.address || '',
      lat: s.lat,
      lng: s.lng,
      geofenceRadiusM: s.geofenceRadiusM,
    });
  };

  const handleDelete = async (s: Site) => {
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await apiClient.deleteSite(s.id);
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
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-4 grid md:grid-cols-3 gap-3">
        <input
          placeholder={t('client')}
          value={form.clientName}
          onChange={(e) => setForm({ ...form, clientName: e.target.value })}
          className="border rounded px-3 py-2"
          required
        />
        <input
          placeholder={t('address')}
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="border rounded px-3 py-2"
        />
        <input
          type="number"
          step="any"
          placeholder={t('lat')}
          value={form.lat}
          onChange={(e) => setForm({ ...form, lat: e.target.value })}
          className="border rounded px-3 py-2"
          required
        />
        <input
          type="number"
          step="any"
          placeholder={t('lng')}
          value={form.lng}
          onChange={(e) => setForm({ ...form, lng: e.target.value })}
          className="border rounded px-3 py-2"
          required
        />
        <input
          type="number"
          placeholder={t('geofence')}
          value={form.geofenceRadiusM}
          onChange={(e) => setForm({ ...form, geofenceRadiusM: Number(e.target.value) })}
          className="border rounded px-3 py-2"
          min={1}
        />
        <button
          type="button"
          onClick={useMyLocation}
          className="border border-mra-primary text-mra-primary px-4 py-2 rounded-lg text-sm"
        >
          {t('useLocation')}
        </button>
        <div className="md:col-span-3 flex gap-2">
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
        </div>
      </form>
      <div className="grid md:grid-cols-2 gap-4">
        {sites.map((s) => (
          <div
            key={s.id}
            className={`bg-white rounded-xl shadow p-4 ${editingId === s.id ? 'ring-2 ring-mra-primary' : ''}`}
          >
            <h3 className="font-semibold">{s.clientName}</h3>
            <p className="text-sm text-slate-500">{s.address || '—'}</p>
            <p className="text-xs mt-2 text-slate-400">
              GPS: {s.lat}, {s.lng} · {t('geofence')}: {s.geofenceRadiusM}m
            </p>
            <a
              href={`https://www.google.com/maps?q=${s.lat},${s.lng}`}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-mra-primary mt-2 inline-block"
            >
              {t('openMap')}
            </a>
            <div className="flex gap-3 mt-3">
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
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
