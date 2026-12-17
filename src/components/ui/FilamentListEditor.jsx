import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatBRL, sumFilamentGrams } from '../../utils/helpers';

export default function FilamentListEditor({
  items,
  filaments,
  onChange,
  label = 'Filamentos utilizados',
  showPrices = false
}) {
  const totalGrams = sumFilamentGrams(items);

  const handleItemChange = (index, patch) => {
    const next = items.map((item, idx) => (idx === index ? { ...item, ...patch } : item));
    onChange(next);
  };

  const handleAdd = () => {
    const unused = filaments.find((f) => !items.some((i) => i.filamentId === f.id));
    const nextFilId = unused?.id || filaments[0]?.id || '';
    onChange([...items, { filamentId: nextFilId, grams: 50 }]);
  };

  const handleRemove = (index) => {
    if (items.length <= 1) return;
    onChange(items.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-[12px] font-medium">
          {label}{' '}
          <span className="text-zinc-400 font-normal">
            ({Number(totalGrams.toFixed(2))}g total)
          </span>
        </label>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-[#18181B] dark:hover:text-zinc-100 px-2 py-1 rounded-md bg-[#F4F4F5] dark:bg-[#1C1C1F] cursor-pointer transition-colors"
        >
          <Plus className="w-3 h-3" />
          Adicionar filamento
        </button>
      </div>

      <div className="space-y-2">
        {items.map((item, index) => {
          const matched = filaments.find((f) => f.id === item.filamentId) || filaments[0];
          return (
            <div key={index} className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full border border-zinc-300 dark:border-zinc-600 shrink-0"
                style={{ backgroundColor: matched?.colorHex || '#71717A' }}
              />
              <select
                value={item.filamentId}
                onChange={(e) => handleItemChange(index, { filamentId: e.target.value })}
                className="flex-1 min-w-0 px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
              >
                {filaments.map((f) => (
                  <option key={f.id} value={f.id}>
                    {showPrices
                      ? `${f.name} (${f.material}) — ${formatBRL(f.spoolPrice)}/${f.spoolWeightGrams}g`
                      : `${f.name} (${f.material})`}
                  </option>
                ))}
              </select>
              <div className="relative w-24 shrink-0">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.grams}
                  onChange={(e) => handleItemChange(index, { grams: e.target.value })}
                  aria-label="Peso em gramas"
                  className="w-full pl-2.5 pr-6 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
                />
                <span className="text-[11px] text-zinc-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                  g
                </span>
              </div>
              {items.length > 1 && (
                <button
                  type="button"
                  title="Remover filamento"
                  onClick={() => handleRemove(index)}
                  className="p-2 text-zinc-400 hover:text-red-500 rounded-md hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
