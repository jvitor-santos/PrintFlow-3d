import React, { useState } from 'react';
import { X } from 'lucide-react';
import { formatBRL } from '../../utils/helpers';

export default function PrinterFormModal({ initialPrinter, kwhPrice, onClose, onSave }) {
  const [name, setName] = useState(initialPrinter?.name || '');
  const [watts, setWatts] = useState(initialPrinter?.watts ?? 150);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            ...(initialPrinter?.id ? { id: initialPrinter.id } : {}),
            name: name.trim(),
            watts: Math.max(0, Number(watts) || 0)
          });
        }}
        className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl w-full max-w-sm shadow-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold">
            {initialPrinter ? 'Editar Impressora' : 'Nova Impressora'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">Nome da impressora</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Bambu Lab A1"
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          />
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">Potência média (W)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            required
            value={watts}
            onChange={(e) => setWatts(e.target.value)}
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          />
        </div>

        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md p-3">
          Custo/hora estimado:{' '}
          <strong className="text-[#18181B] dark:text-zinc-100">
            {formatBRL((Math.max(0, Number(watts) || 0) / 1000) * (Number(kwhPrice) || 0))}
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
