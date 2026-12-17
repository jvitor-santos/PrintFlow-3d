import React, { useState } from 'react';
import { calculateCosts } from '../../utils/calculations';
import { formatBRL } from '../../utils/helpers';
import { getModelUrlHint } from '../../utils/model3d';

export default function OrderCalculatorForm({
  initialOrder,
  models,
  filaments,
  settings,
  onSave,
  onCancel
}) {
  const [modelId, setModelId] = useState(initialOrder?.modelId || '');
  const [title, setTitle] = useState(initialOrder?.title || '');
  const [customerName, setCustomerName] = useState(initialOrder?.customerName || '');
  const [filamentId, setFilamentId] = useState(initialOrder?.filamentId || filaments[0]?.id || '');
  const [status, setStatus] = useState(initialOrder?.status || 'todo');
  const [filamentGrams, setFilamentGrams] = useState(initialOrder?.filamentGrams ?? 120);
  const [printHours, setPrintHours] = useState(initialOrder?.printHours ?? 3.5);
  const [extraCost, setExtraCost] = useState(initialOrder?.extraCost ?? 0);
  const [salePrice, setSalePrice] = useState(initialOrder?.salePrice ?? 65);
  const [modelUrl, setModelUrl] = useState(initialOrder?.modelUrl || '');
  const [notes, setNotes] = useState(initialOrder?.notes || '');
  const urlHint = getModelUrlHint(modelUrl);

  const selectedFilament = filaments.find((f) => f.id === filamentId) || filaments[0];
  const calc = calculateCosts({
    filament: selectedFilament,
    filamentGrams,
    printHours,
    extraCost,
    salePrice,
    settings
  });

  const handleSelectModel = (id) => {
    setModelId(id);
    const found = models.find((m) => m.id === id);
    if (found) {
      if (!title) setTitle(found.name);
      setFilamentGrams(found.defaultGrams);
      setPrintHours(found.defaultPrintHours);
      if (found.defaultFilamentId) setFilamentId(found.defaultFilamentId);
      if (found.externalUrl) setModelUrl(found.externalUrl);
      if (found.notes && !notes) setNotes(found.notes);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...(initialOrder?.id ? { id: initialOrder.id } : {}),
      modelId,
      title: title.trim(),
      customerName: customerName.trim(),
      filamentId,
      status,
      filamentGrams: Number(filamentGrams) || 0,
      printHours: Number(printHours) || 0,
      extraCost: Number(extraCost) || 0,
      salePrice: Number(salePrice) || 0,
      modelUrl: modelUrl.trim(),
      notes: notes.trim()
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-5 space-y-4">
        <div>
          <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-1.5">
            Preencher com Modelo 3D Salvo
          </label>
          <select
            value={modelId}
            onChange={(e) => handleSelectModel(e.target.value)}
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
          >
            <option value="">Selecionar modelo (opcional)...</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.defaultGrams}g · {m.defaultPrintHours}h)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12px] font-medium mb-1">Nome da peça / pedido</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Vaso Espiral 18cm"
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Cliente</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Ex: João Silva"
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12px] font-medium mb-1">Filamento</label>
            <select
              value={filamentId}
              onChange={(e) => setFilamentId(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            >
              {filaments.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.material}) — {formatBRL(f.spoolPrice)}/{f.spoolWeightGrams}g
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Etapa no Kanban</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            >
              <option value="todo">A Fazer</option>
              <option value="doing">Fazendo</option>
              <option value="done">Feito</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[12px] font-medium mb-1">Filamento (g)</label>
            <input
              type="number"
              min="0"
              step="1"
              value={filamentGrams}
              onChange={(e) => setFilamentGrams(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Tempo (h)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={printHours}
              onChange={(e) => setPrintHours(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Extras (R$)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={extraCost}
              onChange={(e) => setExtraCost(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1">Venda (R$)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              className="w-full px-3 py-2 text-[13px] font-semibold bg-[#FAFAFA] dark:bg-[#09090B] border border-zinc-400 dark:border-zinc-500 rounded-md focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1">
            Link do modelo 3D (MakerWorld, Printables, Drive...)
          </label>
          <input
            type="url"
            value={modelUrl}
            onChange={(e) => setModelUrl(e.target.value)}
            placeholder="https://..."
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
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
          <label className="block text-[12px] font-medium mb-1">Observações</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Acabamento, prazo, detalhes de entrega..."
            className="w-full px-3 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600 resize-none"
          />
        </div>
      </div>

      {/* Resumo Financeiro em tempo real */}
      <div className="lg:col-span-5 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-5 flex flex-col justify-between space-y-5 lg:sticky lg:top-20">
        <div>
          <h3 className="text-[12px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-4">
            Resumo do Cálculo
          </h3>
          <div className="space-y-2.5 text-[13px]">
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">
                Custo de filamento ({filamentGrams}g)
              </span>
              <span className="font-medium">{formatBRL(calc.filamentCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">
                Custo de energia ({printHours}h)
              </span>
              <span className="font-medium">{formatBRL(calc.energyCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">Custos extras</span>
              <span className="font-medium">{formatBRL(calc.extraCost)}</span>
            </div>
            <div className="pt-2.5 border-t border-[#E4E4E7] dark:border-[#27272A] flex justify-between">
              <span className="font-medium">Custo total</span>
              <span className="font-semibold">{formatBRL(calc.totalCost)}</span>
            </div>
          </div>

          <div className="mt-5 p-4 rounded-xl bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A]">
            <div className="flex items-center justify-between text-[12px] text-zinc-500 dark:text-zinc-400 mb-1">
              <span>Lucro líquido estimado</span>
              <span
                className={
                  calc.marginPercent >= 0
                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                    : 'text-red-500 font-medium'
                }
              >
                Margem {calc.marginPercent.toFixed(1)}%
              </span>
            </div>
            <div
              className={`text-[24px] font-semibold tracking-tight ${
                calc.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
              }`}
            >
              {formatBRL(calc.profit)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2.5 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 border border-[#E4E4E7] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] rounded-md cursor-pointer transition-colors"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            className="flex-1 py-2.5 text-[13px] font-medium text-white dark:text-zinc-900 bg-[#18181B] dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md cursor-pointer transition-colors"
          >
            {initialOrder?.id ? 'Salvar alterações' : 'Registrar pedido'}
          </button>
        </div>
      </div>
    </form>
  );
}
