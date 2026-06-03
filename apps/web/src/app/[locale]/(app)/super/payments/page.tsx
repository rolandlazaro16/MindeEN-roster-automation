'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { apiClient, Payment, TenantCompany, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/Toast';

const emptyForm = {
  tenantCompanyId: '',
  amount: '',
  status: 'PAID',
  billingPeriod: '',
};

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PAID: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
    PENDING: 'bg-amber-100 text-amber-700 border border-amber-200',
    FAILED: 'bg-red-100 text-red-700 border border-red-200',
  };
  const icons: Record<string, string> = { PAID: '✓', PENDING: '⏳', FAILED: '✕' };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] ?? 'bg-slate-100 text-slate-600'}`}
    >
      {icons[status] ?? ''} {status}
    </span>
  );
}

export default function SuperPaymentsPage() {
  const t = useTranslations('superAdmin');
  const tCommon = useTranslations('common');
  const { show } = useToast();
  const { user } = useAuth();
  const router = useRouter();
  const locale = useLocale();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [companies, setCompanies] = useState<TenantCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const totalPaid = payments
    .filter((p) => p.status === 'PAID')
    .reduce((s, p) => s + p.amount, 0);

  const load = async () => {
    try {
      const [pList, cList] = await Promise.all([apiClient.listPayments(), apiClient.listCompanies()]);
      setPayments(pList);
      setCompanies(cList);
    } catch {
      /* silently fail */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role !== 'SUPER_ADMIN') {
      router.replace(`/${locale}/dashboard`);
      return;
    }
    if (user?.role === 'SUPER_ADMIN') load();
  }, [user, router, locale]);

  const openRecord = () => {
    setForm({
      ...emptyForm,
      tenantCompanyId: companies[0]?.id ?? '',
      billingPeriod: new Date().toISOString().slice(0, 7),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (isNaN(amount) || amount <= 0) {
      show('Enter a valid amount', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.createPayment({
        tenantCompanyId: form.tenantCompanyId,
        amount,
        status: form.status,
        billingPeriod: form.billingPeriod,
      });
      show(t('paymentCreated'), 'success');
      setShowModal(false);
      setForm(emptyForm);
      load();
    } catch (err) {
      show(err instanceof ApiError ? err.message : t('paymentFailed'), 'error');
    } finally {
      setSubmitting(false);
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
            style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}
          >
            💳
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t('paymentsTitle')}</h1>
            <p className="text-sm text-slate-500">{payments.length} records</p>
          </div>
        </div>
        <button
          onClick={openRecord}
          id="record-payment-btn"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-all"
          style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}
        >
          <span className="text-lg leading-none">+</span>
          {t('recordPayment')}
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          {
            label: 'Total Revenue',
            value: `$${totalPaid.toLocaleString()}`,
            icon: '💰',
            color: 'text-emerald-700',
            bg: 'bg-emerald-50 border-emerald-100',
          },
          {
            label: 'Paid',
            value: payments.filter((p) => p.status === 'PAID').length,
            icon: '✅',
            color: 'text-emerald-700',
            bg: 'bg-emerald-50 border-emerald-100',
          },
          {
            label: 'Pending / Failed',
            value: payments.filter((p) => p.status !== 'PAID').length,
            icon: '⚠️',
            color: 'text-amber-700',
            bg: 'bg-amber-50 border-amber-100',
          },
        ].map((c) => (
          <div
            key={c.label}
            className={`rounded-2xl border px-5 py-4 ${c.bg}`}
          >
            <div className="text-xl mb-1">{c.icon}</div>
            <p className={`text-2xl font-bold ${c.color}`}>{c.value}</p>
            <p className="text-xs text-slate-500 mt-1">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : payments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <span className="text-4xl mb-3">💳</span>
            <p className="text-sm">{t('noPayments')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('company')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('amount')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('billingPeriod')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('paymentStatus')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-slate-800">{p.tenantCompany?.name ?? '—'}</p>
                        <p className="text-xs text-slate-400 font-mono">{p.tenantCompany?.slug}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`font-bold text-base ${p.status === 'PAID' ? 'text-emerald-600' : 'text-slate-500'}`}>
                        ${p.amount.toLocaleString()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-mono text-xs">{p.billingPeriod}</td>
                    <td className="px-6 py-4"><StatusBadge status={p.status} /></td>
                    <td className="px-6 py-4 text-xs text-slate-400">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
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
                style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}
              >
                💳
              </div>
              <h2 className="text-lg font-bold text-slate-900">{t('recordPayment')}</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" id="payment-form">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{t('company')}</label>
                <select
                  value={form.tenantCompanyId}
                  onChange={(e) => setForm({ ...form, tenantCompanyId: e.target.value })}
                  required
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t('amount')}</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="99.00"
                    required
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t('billingPeriod')}</label>
                  <input
                    value={form.billingPeriod}
                    onChange={(e) => setForm({ ...form, billingPeriod: e.target.value })}
                    placeholder="2025-06"
                    pattern="\d{4}-\d{2}"
                    required
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{t('paymentStatus')}</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition"
                >
                  <option value="PAID">PAID</option>
                  <option value="PENDING">PENDING</option>
                  <option value="FAILED">FAILED</option>
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}
                >
                  {submitting ? '...' : t('recordPayment')}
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
