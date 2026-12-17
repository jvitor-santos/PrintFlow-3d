import React, { useState } from 'react';
import { Plus, Printer, Zap, Edit3, Trash2, ArrowUpRight } from 'lucide-react';
import PrinterFormModal from '../library/PrinterFormModal';
import { formatBRL } from '../../utils/helpers';

export default function PrintersView({
  printers = [],
  orders = [],
  settings,
  onSavePrinter,
  onDeletePrinter,
  onOpenKanban
}) {
  const [showPrinterForm, setShowPrinterForm] = useState(false);
  const [editingPrinter, setEditingPrinter] = useState(null);

  const fallbackPrinterId = printers[0]?.id || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
          Gerencie suas impressoras, consumo em watts e acompanhe a fila de cada máquina.
        </p>
        <button
          onClick={() => {
            setEditingPrinter(null);
            setShowPrinterForm(true);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-[#18181B] dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-md hover:bg-zinc-800 dark:hover:bg-white cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Nova Impressora
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {printers.map((prt) => {
          const printerOrders = orders.filter((o) => {
            const resolvedId =
              o.printerId && printers.some((p) => p.id === o.printerId)
                ? o.printerId
                : fallbackPrinterId;
            return resolvedId === prt.id;
          });

          const todoCount = printerOrders.filter((o) => o.status === 'todo').length;
          const doingCount = printerOrders.filter((o) => o.status === 'doing').length;
          const doneCount = printerOrders.filter((o) => o.status === 'done').length;
          const costPerHour =
            ((Number(prt.watts) || 0) / 1000) * (Number(settings?.kwhPrice) || 0);

          return (
            <div
              key={prt.id}
              className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#F4F4F5] dark:bg-[#1C1C1F] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
                    <Printer className="w-5 h-5 stroke-[1.6]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-semibold text-[#18181B] dark:text-zinc-100 truncate">
                      {prt.name}
                    </h3>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mt-0.5">
                      <Zap className="w-3 h-3 text-zinc-400" />
                      {prt.watts}W · {formatBRL(costPerHour)}/h
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium shrink-0 ${
                    doingCount > 0
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50'
                      : 'bg-[#F4F4F5] dark:bg-[#1C1C1F] text-zinc-500 dark:text-zinc-400 border border-[#E4E4E7] dark:border-[#27272A]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      doingCount > 0 ? 'bg-amber-500' : 'bg-zinc-400'
                    }`}
                  />
                  {doingCount > 0 ? 'Imprimindo' : 'Livre'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
                  <span className="block text-[10px] text-zinc-400 uppercase">Na fila</span>
                  <span className="text-[14px] font-semibold">{todoCount}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
                  <span className="block text-[10px] text-zinc-400 uppercase">Produzindo</span>
                  <span className="text-[14px] font-semibold text-amber-600 dark:text-amber-400">
                    {doingCount}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
                  <span className="block text-[10px] text-zinc-400 uppercase">Concluídos</span>
                  <span className="text-[14px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {doneCount}
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#F4F4F5] dark:border-[#27272A] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onOpenKanban?.(prt.id)}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer"
                >
                  Ver no Kanban
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPrinter(prt);
                      setShowPrinterForm(true);
                    }}
                    className="p-1.5 text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 rounded-md hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePrinter(prt.id)}
                    className="p-1.5 text-zinc-400 hover:text-red-500 rounded-md hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {showPrinterForm && (
        <PrinterFormModal
          initialPrinter={editingPrinter}
          kwhPrice={settings?.kwhPrice}
          onClose={() => {
            setShowPrinterForm(false);
            setEditingPrinter(null);
          }}
          onSave={async (p) => {
            await onSavePrinter(p);
            setShowPrinterForm(false);
            setEditingPrinter(null);
          }}
        />
      )}
    </div>
  );
}
