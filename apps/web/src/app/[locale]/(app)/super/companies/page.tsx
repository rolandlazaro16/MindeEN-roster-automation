'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { apiClient, TenantCompany, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/Toast';

const emptyForm = {
  name: '',
  slug: '',
  plan: 'BASIC',
  expiresAt: '',
};

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
    SUSPENDED: 'bg-red-100 text-red-700 border border-red-200',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] ?? 'bg-slate-100 text-slate-600'}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-red-500'}`} />
      {status}
    </span>
  );
}

function PlanBadge({ plan }: { plan: string }) {
  const styles: Record<string, string> = {
    FREE: 'bg-slate-100 text-slate-600',
    BASIC: 'bg-blue-100 text-blue-700',
    PRO: 'bg-violet-100 text-violet-700',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${styles[plan] ?? 'bg-slate-100 text-slate-600'}`}>
      {plan}
    </span>
  );
}

export default function SuperCompaniesPage() {
  const t = useTranslations('superAdmin');
  const tCommon = useTranslations('common');
  const { show } = useToast();
  const { user } = useAuth();
  const router = useRouter();
  const locale = useLocale();

  const [companies, setCompanies] = useState<TenantCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = () =>
    apiClient
      .listCompanies()
      .then(setCompanies)
      .catch(() => {})
      .finally(() => setLoading(false));

  useEffect(() => {
    if (user && user.role !== 'SUPER_ADMIN') {
      router.replace(`/${locale}/dashboard`);
      return;
    }
    if (user?.role === 'SUPER_ADMIN') load();
  }, [user, router, locale]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (c: TenantCompany) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      slug: c.slug,
      plan: c.plan,
      expiresAt: c.expiresAt.slice(0, 10),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingId) {
        await apiClient.updateCompany(editingId, form);
        show(t('companyUpdated'), 'success');
      } else {
        await apiClient.createCompany(form);
        show(t('companyCreated'), 'success');
      }
      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
      load();
    } catch (err) {
      show(err instanceof ApiError ? err.message : editingId ? t('updateFailed') : t('createFailed'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (c: TenantCompany) => {
    const newStatus = c.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await apiClient.updateCompany(c.id, { status: newStatus });
      show(t('companyUpdated'), 'success');
      load();
    } catch {
      show(t('updateFailed'), 'error');
    }
  };

  if (user?.role !== 'SUPER_ADMIN') return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
          >
            🏢
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t('companiesTitle')}</h1>
            <p className="text-sm text-slate-500">{companies.length} registered companies</p>
          </div>
        </div>
        <button
          onClick={openCreate}
          id="add-company-btn"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-all"
          style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
        >
          <span className="text-lg leading-none">+</span>
          {t('addCompany')}
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : companies.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <span className="text-4xl mb-3">🏢</span>
            <p className="text-sm">{t('noCompanies')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('companyName')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('slug')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('plan')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('status')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('guards')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('sites')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('users')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('expiresAt')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{tCommon('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {companies.map((c) => {
                  const isExpired = new Date(c.expiresAt) < new Date();
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4 font-semibold text-slate-800">{c.name}</td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-500 bg-slate-50/50">{c.slug}</td>
                      <td className="px-6 py-4"><PlanBadge plan={c.plan} /></td>
                      <td className="px-6 py-4"><StatusBadge status={c.status} /></td>
                      <td className="px-6 py-4 text-slate-700">{c._count?.guards ?? 0}</td>
                      <td className="px-6 py-4 text-slate-700">{c._count?.sites ?? 0}</td>
                      <td className="px-6 py-4 text-slate-700">{c._count?.users ?? 0}</td>
                      <td className={`px-6 py-4 text-xs font-medium ${isExpired ? 'text-red-600' : 'text-slate-600'}`}>
                        {new Date(c.expiresAt).toLocaleDateString()}
                        {isExpired && <span className="ml-1 text-red-500">⚠</span>}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => openEdit(c)}
                            className="text-xs text-violet-600 font-medium hover:text-violet-800 transition-colors"
                          >
                            {tCommon('edit')}
                          </button>
                          <button
                            onClick={() => toggleStatus(c)}
                            className={`text-xs font-medium transition-colors ${
                              c.status === 'ACTIVE'
                                ? 'text-red-500 hover:text-red-700'
                                : 'text-emerald-600 hover:text-emerald-800'
                            }`}
                          >
                            {c.status === 'ACTIVE' ? t('suspend') : t('activate')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-5 z-10">
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center text-lg"
                style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
              >
                🏢
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                {editingId ? t('companyName') : t('addCompany')}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" id="company-form">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{t('companyName')}</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Acme Security Ltd"
                  required
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{t('slug')}</label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })}
                  placeholder="acme-security"
                  required
                  pattern="[a-z0-9-]+"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition"
                />
                <p className="text-xs text-slate-400 mt-1">Lowercase letters, numbers, hyphens only</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t('plan')}</label>
                  <select
                    value={form.plan}
                    onChange={(e) => setForm({ ...form, plan: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition"
                  >
                    <option value="FREE">FREE</option>
                    <option value="BASIC">BASIC</option>
                    <option value="PRO">PRO</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t('expiresAt')}</label>
                  <input
                    type="date"
                    value={form.expiresAt}
                    onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                    required
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
                >
                  {submitting ? '...' : editingId ? tCommon('save') : t('addCompany')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-lg text-sm font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
                >
                  {tCommon('cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
