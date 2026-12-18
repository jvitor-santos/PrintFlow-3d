import React from 'react';
import { X, Eye, ArrowUpRight, Edit3, Trash2, Printer, Calendar } from 'lucide-react';
import ModelThumb from '../ui/ModelThumb';
import { calculateCosts } from '../../utils/calculations';
import {
  buildOrderPreviewModel,
  formatBRL,
  formatDateTime,
  formatDuration,
  getOrderFilamentItems,
  resolveFilamentsSummary,
  sumFilamentGrams
} from '../../utils/helpers';

export default function OrderDrawer({
  order,
  model,
  filaments = [],
  printer,
  settings,
  onClose,
  onMove,
  onPreviewModel,
  onEdit,
  onDelete
}) {
  const orderItems = getOrderFilamentItems(order, filaments);
  const resolvedItems = resolveFilamentsSummary(orderItems, filaments);
  const totalGrams = sumFilamentGrams(orderItems);

  const calc = calculateCosts({
    filamentItems: orderItems,
    filaments,
    printer,
    printHours: order.printHours,
    extraCost: order.extraCost,
    packagingCost: order.packagingCost,
    salePrice: order.salePrice,
    settings
  });

  const statusSteps = [
    { id: 'todo', label: 'A Fazer' },
    { id: 'doing', label: 'Fazendo' },
    { id: 'done', label: 'Feito' }
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex justify-end"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#111113] border-l border-[#E4E4E7] dark:border-[#27272A] h-full shadow-2xl flex flex-col"
      >
        <div className="px-6 py-4 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ModelThumb
              model={{
                name: order.title,
                iconType: model?.iconType || 'box',
                previewImageUrl: order.previewImageUrl || model?.previewImageUrl || ''
              }}
              size="md"
            />
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold truncate">{order.title}</h2>
              <p className="text-[12px] text-zinc-500 dark:text-zinc-400 truncate">
                {order.customerName || 'Cliente não informado'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scroll p-6 space-y-5">
          {/* Status */}
          <div>
            <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-2">
              Status de Produção
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F4F4F5] dark:bg-[#1C1C1F] rounded-lg">
              {statusSteps.map((st) => (
                <button
                  key={st.id}
                  onClick={() => onMove(order.id, st.id)}
                  className={`py-1.5 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
                    order.status === st.id
                      ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Datas */}
          <div className="p-4 rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] space-y-2 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                Criado em
              </span>
              <span className="font-medium">{formatDateTime(order.createdAt)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                Finalizado em
              </span>
              <span
                className={`font-medium ${
                  order.status === 'done' && order.completedAt
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-zinc-400'
                }`}
              >
                {order.status === 'done' && order.completedAt
                  ? formatDateTime(order.completedAt)
                  : 'Em aberto'}
              </span>
            </div>
          </div>

          {/* Impressora e Filamentos */}
          <div className="p-4 rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] space-y-2.5 text-[12px]">
            {printer && (
              <div className="flex items-center justify-between">
                <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                  <Printer className="w-3.5 h-3.5 text-zinc-400" />
                  Impressora
                </span>
                <span className="font-medium">
                  {printer.name} ({printer.watts}W)
                </span>
              </div>
            )}
            <div className="space-y-1.5 pt-1">
              <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                Filamentos utilizados
              </span>
              {resolvedItems.map(
                (entry, idx) =>
                  entry.filament && (
                    <div
                      key={`${entry.filament.id}-${idx}`}
                      className="flex items-center justify-between"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-zinc-300 dark:border-zinc-600"
                          style={{ backgroundColor: entry.filament.colorHex }}
                        />
                        {entry.filament.name} ({entry.filament.material})
                      </span>
                      <span className="font-medium">{entry.grams}g</span>
                    </div>
                  )
              )}
            </div>
          </div>

          {/* Financeiro */}
          <div className="p-4 rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] space-y-2 text-[13px]">
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">
                Filamento ({Number(totalGrams.toFixed(2))}g)
              </span>
              <span>{formatBRL(calc.filamentCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">
                Energia ({formatDuration(order.printHours)})
              </span>
              <span>{formatBRL(calc.energyCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">Mão de obra</span>
              <span>{formatBRL(calc.extraCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">Pacote de envio</span>
              <span>{formatBRL(calc.packagingCost)}</span>
            </div>
            <div className="pt-2 border-t border-[#E4E4E7] dark:border-[#27272A] flex justify-between font-medium">
              <span>Venda</span>
              <span>{formatBRL(order.salePrice)}</span>
            </div>
            <div className="flex justify-between font-semibold">
              <span>Lucro líquido</span>
              <span
                className={
                  calc.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
                }
              >
                {formatBRL(calc.profit)}
              </span>
            </div>
          </div>

          {order.notes && (
            <div className="text-[12px] text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-3">
              {order.notes}
            </div>
          )}

          {/* Link do Modelo / Preview */}
          {(order.modelUrl || model || order.previewImageUrl) && (
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  onPreviewModel(
                    buildOrderPreviewModel(order, model, orderItems, totalGrams)
                  )
                }
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors text-[12px] font-medium cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-zinc-500" />
                Pré-visualizar
              </button>
              {order.modelUrl && (
                <a
                  href={order.modelUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors text-[12px] font-medium"
                >
                  Abrir link
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
                </a>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#E4E4E7] dark:border-[#27272A] flex items-center gap-2">
          <button
            onClick={onEdit}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[12px] font-medium bg-[#18181B] dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-md cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Editar
          </button>
          <button
            onClick={onDelete}
            className="px-3 py-2 text-[12px] font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
