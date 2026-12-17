import React, { useState } from 'react';
import { X } from 'lucide-react';
import { MODEL_ICONS } from '../../constants/defaults';
import { getModelUrlHint } from '../../utils/model3d';

export default function ModelFormModal({ initialModel, filaments, onClose, onSave }) {
  const [name, setName] = useState(initialModel?.name || '');
  const [externalUrl, setExternalUrl] = useState(initialModel?.externalUrl || '');
  const [previewImageUrl, setPreviewImageUrl] = useState(initialModel?.previewImageUrl || '');
  const [iconType, setIconType] = useState(initialModel?.iconType || 'box');
  const [defaultGrams, setDefaultGrams] = useState(initialModel?.defaultGrams ?? 100);
  const [defaultPrintHours, setDefaultPrintHours] = useState(
    initialModel?.defaultPrintHours ?? 3
  );
  const [defaultFilamentId, setDefaultFilamentId] = useState(
    initialModel?.defaultFilamentId || filaments[0]?.id || ''
  );
  const [notes, setNotes] = useState(initialModel?.notes || '');
  const urlHint = getModelUrlHint(externalUrl);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            ...(initialModel?.id ? { id: initialModel.id } : {}),
            name: name.trim(),
            externalUrl: externalUrl.trim(),
            previewImageUrl: previewImageUrl.trim(),
            iconType,
            defaultGrams: Number(defaultGrams) || 0,
            defaultPrintHours: Number(defaultPrintHours) || 0,
            defaultFilamentId,
            notes: notes.trim()
          });
        }}
        className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl w-full max-w-md shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto thin-scroll"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold">
            {initialModel ? 'Editar Modelo 3D' : 'Novo Modelo 3D'}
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
          <label className="block text-[12px] font-medium mb-1">Nome do modelo</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          />
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">
            Link externo (MakerWorld, Printables, Drive)
          </label>
          <input
            type="url"
            value={externalUrl}
            onChange={(e) => setExternalUrl(e.target.value)}
            placeholder="https://..."
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          />
          {urlHint && (
            <p
              className={`text-[11px] mt-1 ${
                urlHint.tone === 'success'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {urlHint.message}
            </p>
          )}
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">
            URL da imagem de preview (opcional)
          </label>
          <input
            type="url"
            value={previewImageUrl}
            onChange={(e) => setPreviewImageUrl(e.target.value)}
            placeholder="https://.../foto.jpg"
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          />
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1.5">Ícone do modelo</label>
          <div className="flex flex-wrap gap-1.5">
            {MODEL_ICONS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                title={label}
                onClick={() => setIconType(id)}
                className={`p-2 rounded-md border transition-colors cursor-pointer ${
                  iconType === id
                    ? 'bg-[#18181B] dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                    : 'bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-500 border-[#E4E4E7] dark:border-[#27272A]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">Peso padrão (g)</label>
            <input
              type="number"
              min="0"
              value={defaultGrams}
              onChange={(e) => setDefaultGrams(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Tempo padrão (h)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={defaultPrintHours}
              onChange={(e) => setDefaultPrintHours(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">Filamento padrão</label>
          <select
            value={defaultFilamentId}
            onChange={(e) => setDefaultFilamentId(e.target.value)}
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          >
            {filaments.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.material})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">Notas de impressão</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md resize-none"
          />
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
            Salvar modelo
          </button>
        </div>
      </form>
    </div>
  );
}
