'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';

const RosterCalendar = dynamic(
  () => import('@/components/RosterCalendar').then((m) => m.RosterCalendar),
  { ssr: false, loading: () => <p>...</p> },
);

export default function RosterPage() {
  const t = useTranslations('roster');
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <RosterCalendar />
    </div>
  );
}
