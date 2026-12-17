import React, { useState } from 'react';
import { X } from 'lucide-react';

export default function FilamentFormModal({ initialFil, onClose, onSave }) {
  const [name, setName] = useState(initialFil?.name || '');
  const [brand, setBrand] = useState(initialFil?.brand || '');
  const [material, setMaterial] = useState(initialFil?.material || 'PLA');
  const [colorHex, setColorHex] = useState(initialFil?.colorHex || '#18181B');
  const [spoolWeightGrams, setSpoolWeightGrams] = useState(
    initialFil?.spoolWeightGrams ?? 1000
  );
  const [spoolPrice, setSpoolPrice] = useState(initialFil?.spoolPrice ?? 115);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            ...(initialFil?.id ? { id: initialFil.id } : {}),
            name: name.trim(),
            brand: brand.trim(),
            material,
            colorHex,
            spoolWeightGrams: Math.max(1, Number(spoolWeightGrams) || 1000),
            spoolPrice: Math.max(0, Number(spoolPrice) || 0)
          });
        }}
        className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl w-full max-w-sm shadow-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold">
            {initialFil ? 'Editar Filamento' : 'Novo Filamento'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">Nome / Cor</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Preto Matte"
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Marca</label>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Ex: Voolt3D"
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">Material</label>
            <select
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            >
              <option value="PLA">PLA</option>
              <option value="PLA+">PLA+</option>
              <option value="PETG">PETG</option>
              <option value="ABS">ABS</option>
              <option value="TPU">TPU</option>
              <option value="ASA">ASA</option>
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Cor visual</label>
            <input
              type="color"
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              className="w-full h-[38px] p-1 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">Peso do rolo (g)</label>
            <input
              type="number"
              min="1"
              step="0.01"
              value={spoolWeightGrams}
              onChange={(e) => setSpoolWeightGrams(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Preço do rolo (R$)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={spoolPrice}
              onChange={(e) => setSpoolPrice(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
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
