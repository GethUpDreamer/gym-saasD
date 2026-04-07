import React from 'react';
import { useTranslation } from 'react-i18next';

/** Placeholder for account profile (future: avatar, name, security). */
export default function ProfilePage() {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-8 text-center">
      <p className="text-sm text-zinc-400">{t('topbar.profilePlaceholder')}</p>
    </div>
  );
}
