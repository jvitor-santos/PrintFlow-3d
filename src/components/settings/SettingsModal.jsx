import React, { useState } from 'react';
import { X, Upload } from 'lucide-react';
import StoreAvatar from '../ui/StoreAvatar';
import { formatBRL } from '../../utils/helpers';

export default function SettingsModal({ settings, onClose, onSave }) {
  const [studioName, setStudioName] = useState(settings.studioName);
  const [logoDataUrl, setLogoDataUrl] = useState(settings.logoDataUrl || '');
  const [kwhPrice, setKwhPrice] = useState(settings.kwhPrice);
  const [printerWatts, setPrinterWatts] = useState(settings.printerWatts);

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => setLogoDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            studioName: studioName.trim() || 'PrintFlow 3D',
            logoDataUrl,
            kwhPrice: Math.max(0, Number(kwhPrice) || 0),
            printerWatts: Math.max(0, Number(printerWatts) || 0)
          });
        }}
        className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl w-full max-w-sm shadow-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-semibold text-[#18181B] dark:text-zinc-100">
              Configurações
            </h3>
            <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
              Loja e custo energético
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3.5">
          <StoreAvatar name={studioName} logoDataUrl={logoDataUrl} size="lg" />
          <div className="flex-1">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] hover:border-zinc-400 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-zinc-400" />
              {logoDataUrl ? 'Trocar logo' : 'Enviar logo'}
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
            {logoDataUrl && (
              <button
                type="button"
                onClick={() => setLogoDataUrl('')}
                className="block text-[11px] text-red-500 mt-1 hover:underline cursor-pointer"
              >
                Remover logo
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">Nome do estúdio / loja</label>
          <input
            type="text"
            value={studioName}
            onChange={(e) => setStudioName(e.target.value)}
            className="w-full px-3 py-2 text-[13px] bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">Valor do kWh (R$)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={kwhPrice}
              onChange={(e) => setKwhPrice(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Potência média (W)</label>
            <input
              type="number"
              min="0"
              step="5"
              value={printerWatts}
              onChange={(e) => setPrinterWatts(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
        </div>

        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md p-3">
          Custo/hora atual:{' '}
          <strong className="text-[#18181B] dark:text-zinc-100">
            {formatBRL((Number(printerWatts) / 1000) * Number(kwhPrice))}
          </strong>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[13px] text-zinc-600 dark:text-zinc-300 border border-[#E4E4E7] dark:border-[#27272A] rounded-md cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-[13px] font-medium text-white dark:text-zinc-900 bg-[#18181B] dark:bg-zinc-100 rounded-md cursor-pointer"
          >
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}
