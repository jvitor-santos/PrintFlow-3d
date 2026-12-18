import React, { useState } from 'react';
import { Upload, Trash2, Image as ImageIcon } from 'lucide-react';
import { compressImageToDataUrl, normalizeImageUrl } from '../../utils/image';

export default function ImageUploadField({
  value,
  onChange,
  label = 'Foto do produto / projeto final (opcional)'
}) {
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState('');

  const isUploadedDataUrl = Boolean(value && value.startsWith('data:image/'));

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setCompressing(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      onChange(compressed);
    } catch (err) {
      setError(err?.message || 'Erro ao processar imagem.');
    } finally {
      setCompressing(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-[12px] font-medium">{label}</label>

      <div className="flex items-start gap-3">
        <div className="w-14 h-14 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center overflow-hidden shrink-0">
          {value ? (
            <img
              src={value}
              alt="Preview do produto"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-zinc-400 stroke-[1.5]" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5 text-zinc-400" />
              {compressing
                ? 'Otimizando...'
                : isUploadedDataUrl
                  ? 'Trocar foto'
                  : 'Enviar foto'}
              <input
                type="file"
                accept="image/*"
                disabled={compressing}
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {value && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  onChange('');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3 h-3" />
                Remover
              </button>
            )}
          </div>

          <input
            type="url"
            value={isUploadedDataUrl ? '' : value}
            onChange={(e) => {
              setError('');
              onChange(e.target.value);
            }}
            onBlur={(e) => {
              if (!isUploadedDataUrl && e.target.value.trim()) {
                onChange(normalizeImageUrl(e.target.value));
              }
            }}
            placeholder={
              isUploadedDataUrl
                ? 'Foto salva no app (ou cole uma URL para substituir)'
                : 'Ou cole a URL da imagem (https://...)'
            }
            className="w-full px-3 py-1.5 text-[12px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
          />
        </div>
      </div>

      {error && <p className="text-[11px] text-red-500">{error}</p>}
    </div>
  );
}
