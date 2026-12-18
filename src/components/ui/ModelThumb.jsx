import React, { useEffect, useState } from 'react';
import { getModelIconComponent } from '../../utils/helpers';

export default function ModelThumb({ model, size = 'sm' }) {
  const Icon = getModelIconComponent(model?.iconType);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [model?.previewImageUrl]);

  const dims =
    size === 'lg'
      ? 'w-20 h-20 rounded-xl'
      : size === 'md'
        ? 'w-10 h-10 rounded-lg'
        : 'w-7 h-7 rounded-md';
  const iconDims =
    size === 'lg' ? 'w-8 h-8' : size === 'md' ? 'w-5 h-5' : 'w-3.5 h-3.5';

  if (model?.previewImageUrl && !imgError) {
    return (
      <img
        src={model.previewImageUrl}
        alt={model.name}
        className={`${dims} object-cover border border-[#E4E4E7] dark:border-[#27272A] shrink-0 bg-zinc-100 dark:bg-zinc-800`}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <div
      className={`${dims} bg-[#F4F4F5] dark:bg-[#1C1C1F] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center text-zinc-500 dark:text-zinc-400 shrink-0`}
    >
      <Icon className={`${iconDims} stroke-[1.6]`} />
    </div>
  );
}
