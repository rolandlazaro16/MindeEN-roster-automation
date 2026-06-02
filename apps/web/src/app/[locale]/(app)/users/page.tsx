'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { apiClient, User, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/Toast';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  role: 'OPERATIONS',
};

export default function UsersPage() {
  const t = useTranslations('users');
  const tCommon = useTranslations('common');
  const { show } = useToast();
  const { user } = useAuth();
  const router = useRouter();
  const locale = useLocale();
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = () => apiClient.users().then(setUsers).catch(() => {});

  useEffect(() => {
    if (user && user.role !== 'ADMIN') {
      router.replace(`/${locale}/dashboard`);
      return;
    }
    if (user?.role === 'ADMIN') {
      load();
    }
  }, [user, router, locale]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        const payload: { name: string; email: string; role: string; password?: string } = {
          name: form.name,
          email: form.email,
          role: form.role,
        };
        if (form.password) payload.password = form.password;
        await apiClient.updateUser(editingId, payload);
        show(t('updated'), 'success');
      } else {
        await apiClient.createUser({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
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

  const startEdit = (u: User) => {
    setEditingId(u.id);
    setForm({ name: u.name, email: u.email, password: '', role: u.role });
  };

  const handleDelete = async (u: User) => {
    if (user?.id === u.id) {
      show(t('cannotDeleteSelf'), 'error');
      return;
    }
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await apiClient.deleteUser(u.id);
      if (editingId === u.id) resetForm();
      load();
      show(t('deleted'), 'success');
    } catch (err) {
      show(err instanceof ApiError ? err.message : t('deleteFailed'), 'error');
    }
  };

  if (user?.role !== 'ADMIN') return null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-4 grid md:grid-cols-2 gap-3">
        <input
          placeholder={t('name')}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="border rounded px-3 py-2"
          required
        />
        <input
          type="email"
          placeholder={t('email')}
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="border rounded px-3 py-2"
          required
        />
        <input
          type="password"
          placeholder={editingId ? t('passwordOptional') : t('password')}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="border rounded px-3 py-2"
          minLength={editingId ? undefined : 8}
          required={!editingId}
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className="border rounded px-3 py-2"
        >
          <option value="OPERATIONS">{t('operations')}</option>
          <option value="ADMIN">{t('admin')}</option>
        </select>
        <div className="md:col-span-2 flex gap-2">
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
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-100">
            <tr>
              <th className="text-left p-3">{t('name')}</th>
              <th className="text-left p-3">{t('email')}</th>
              <th className="text-left p-3">{t('role')}</th>
              <th className="text-left p-3">{tCommon('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={`border-t ${editingId === u.id ? 'bg-slate-50' : ''}`}>
                <td className="p-3">{u.name}</td>
                <td className="p-3">{u.email}</td>
                <td className="p-3">{u.role}</td>
                <td className="p-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(u)}
                    className="text-mra-primary text-xs font-medium"
                  >
                    {tCommon('edit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(u)}
                    disabled={user?.id === u.id}
                    className="text-red-600 text-xs font-medium disabled:opacity-40"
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
