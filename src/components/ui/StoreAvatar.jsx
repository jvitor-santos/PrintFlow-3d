import React from 'react';
import { Box } from 'lucide-react';

export default function StoreAvatar({ name, logoDataUrl, size = 'sm' }) {
  const dims = size === 'lg' ? 'w-12 h-12 text-[16px]' : 'w-7 h-7 text-[11px]';
  const initials = (name || '3D')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  if (logoDataUrl) {
    return (
      <img
        src={logoDataUrl}
        alt={name}
        className={`${dims} rounded-md object-cover border border-zinc-200 dark:border-zinc-700 shrink-0 bg-white`}
      />
    );
  }

  return (
    <div
      className={`${dims} rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-semibold shrink-0`}
    >
      {initials || <Box className="w-4 h-4" />}
    </div>
  );
}
