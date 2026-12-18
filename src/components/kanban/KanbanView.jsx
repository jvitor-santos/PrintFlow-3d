import React from 'react';
import { Eye, Scale, Clock, ChevronLeft, ChevronRight, Printer } from 'lucide-react';
import ModelThumb from '../ui/ModelThumb';
import { calculateCosts } from '../../utils/calculations';
import {
  buildOrderPreviewModel,
  formatBRL,
  formatDateShort,
  formatDuration,
  getOrderFilamentItems,
  resolveFilamentsSummary,
  sumFilamentGrams
} from '../../utils/helpers';

export default function KanbanView({
  orders,
  filaments,
  printers = [],
  selectedPrinterId = 'all',
  onSelectPrinter,
  getPrinter,
  getModel,
  settings,
  onMoveOrder,
  onSelectOrder,
  onPreviewModel,
  draggedOrderId,
  setDraggedOrderId,
  dragOverCol,
  setDragOverCol
}) {
  const columns = [
    { id: 'todo', label: 'A Fazer', dot: 'bg-zinc-400' },
    { id: 'doing', label: 'Fazendo', dot: 'bg-amber-500' },
    { id: 'done', label: 'Feito', dot: 'bg-emerald-500' }
  ];

  const colOrder = ['todo', 'doing', 'done'];

  const resolveOrderPrinterId = (order) =>
    order.printerId && printers.some((p) => p.id === order.printerId)
      ? order.printerId
      : printers[0]?.id || '';

  const filteredOrders =
    selectedPrinterId === 'all'
      ? orders
      : orders.filter((o) => resolveOrderPrinterId(o) === selectedPrinterId);

  return (
    <div className="space-y-5">
      {printers.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex flex-wrap p-1 bg-[#F4F4F5] dark:bg-[#1C1C1F] rounded-lg border border-[#E4E4E7] dark:border-[#27272A]">
            <button
              type="button"
              onClick={() => onSelectPrinter?.('all')}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
                selectedPrinterId === 'all'
                  ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
              }`}
            >
              Todas ({orders.length})
            </button>
            {printers.map((prt) => {
              const count = orders.filter((o) => resolveOrderPrinterId(o) === prt.id).length;
              const active = selectedPrinterId === prt.id;
              return (
                <button
                  key={prt.id}
                  type="button"
                  onClick={() => onSelectPrinter?.(prt.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
                  }`}
                >
                  <Printer className="w-3 h-3 text-zinc-400" />
                  {prt.name} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
        {columns.map((col) => {
          const colOrders = filteredOrders.filter((o) => o.status === col.id);
          const isOver = dragOverCol === col.id;

          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col.id);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                if (draggedOrderId) {
                  onMoveOrder(draggedOrderId, col.id);
                  setDraggedOrderId(null);
                }
              }}
              className={`rounded-xl border transition-colors min-h-[300px] flex flex-col ${
                isOver
                  ? 'bg-[#F4F4F5] dark:bg-[#1C1C1F] border-zinc-400 dark:border-zinc-500 border-dashed'
                  : 'bg-[#F4F4F5]/60 dark:bg-[#111113]/60 border-[#E4E4E7] dark:border-[#27272A]'
              }`}
            >
              <div className="px-4 py-3 flex items-center justify-between border-b border-[#E4E4E7]/70 dark:border-[#27272A]">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                  <h2 className="text-[12px] font-semibold tracking-tight text-[#18181B] dark:text-zinc-100">
                    {col.label}
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 bg-white dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] px-1.5 py-0.5 rounded-md">
                  {colOrders.length}
                </span>
              </div>

              <div className="p-3 space-y-2.5 flex-1">
                {colOrders.length === 0 ? (
                  <div className="text-center py-8 text-[12px] text-zinc-400">
                    Nenhum pedido aqui
                  </div>
                ) : (
                  colOrders.map((order) => {
                    const orderItems = getOrderFilamentItems(order, filaments);
                    const resolvedItems = resolveFilamentsSummary(orderItems, filaments);
                    const totalGrams = sumFilamentGrams(orderItems);
                    const printer = getPrinter?.(order.printerId);
                    const model = getModel(order.modelId);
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
                    const colIdx = colOrder.indexOf(col.id);
                    const previewUrl = order.previewImageUrl || model?.previewImageUrl || '';
                    const thumbModel = {
                      name: order.title,
                      iconType: model?.iconType || 'box',
                      previewImageUrl: previewUrl
                    };
                    const canPreview = Boolean(model || order.modelUrl || previewUrl);

                    return (
                      <div
                        key={order.id}
                        draggable
                        onDragStart={() => setDraggedOrderId(order.id)}
                        onDragEnd={() => {
                          setDraggedOrderId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => onSelectOrder(order)}
                        className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] hover:border-zinc-300 dark:hover:border-zinc-600 rounded-lg p-3.5 cursor-pointer transition-all shadow-[0_1px_2px_rgba(0,0,0,0.03)] group"
                      >
                        <div className="flex items-start justify-between gap-2.5 mb-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              title={canPreview ? 'Pré-visualizar produto' : order.title}
                              onClick={(e) => {
                                if (!canPreview) return;
                                e.stopPropagation();
                                onPreviewModel(
                                  buildOrderPreviewModel(order, model, orderItems, totalGrams)
                                );
                              }}
                              className={`shrink-0 rounded-lg ${canPreview ? 'cursor-pointer' : 'cursor-default'}`}
                            >
                              <ModelThumb model={thumbModel} size="md" />
                            </button>
                            <div className="min-w-0">
                              <h3 className="text-[13px] font-medium text-[#18181B] dark:text-zinc-100 leading-snug truncate">
                                {order.title}
                              </h3>
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                                {order.customerName || 'Cliente não informado'}
                              </p>
                            </div>
                          </div>
                          {canPreview && (
                            <button
                              type="button"
                              title="Pré-visualizar produto"
                              onClick={(e) => {
                                e.stopPropagation();
                                onPreviewModel(
                                  buildOrderPreviewModel(order, model, orderItems, totalGrams)
                                );
                              }}
                              className="p-1 rounded-md text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] transition-colors shrink-0 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {selectedPrinterId === 'all' && printer && (
                          <div className="mb-2">
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-[10px] font-medium text-zinc-600 dark:text-zinc-300">
                              <Printer className="w-2.5 h-2.5 text-zinc-400" />
                              {printer.name}
                            </span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400 mb-3">
                          {resolvedItems.map(
                            (entry, idx) =>
                              entry.filament && (
                                <span
                                  key={`${entry.filament.id}-${idx}`}
                                  className="inline-flex items-center gap-1"
                                  title={`${entry.filament.name} (${entry.grams}g)`}
                                >
                                  <span
                                    className="w-2 h-2 rounded-full border border-zinc-300 dark:border-zinc-600"
                                    style={{ backgroundColor: entry.filament.colorHex }}
                                  />
                                  {entry.filament.material}
                                </span>
                              )
                          )}
                          <span className="inline-flex items-center gap-1">
                            <Scale className="w-3 h-3 text-zinc-400" />
                            {Number(totalGrams.toFixed(2))}g
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-zinc-400" />
                            {formatDuration(order.printHours)}
                          </span>
                        </div>

                        {(order.createdAt || order.completedAt) && (
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-zinc-400 mb-2.5">
                            {order.createdAt && (
                              <span>Criado em {formatDateShort(order.createdAt)}</span>
                            )}
                            {order.status === 'done' && order.completedAt && (
                              <span>· Finalizado em {formatDateShort(order.completedAt)}</span>
                            )}
                          </div>
                        )}

                        <div className="pt-2.5 border-t border-[#F4F4F5] dark:border-[#27272A] flex items-center justify-between">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="font-semibold text-[#18181B] dark:text-zinc-100">
                              {formatBRL(order.salePrice)}
                            </span>
                            <span
                              className={`font-medium ${
                                calc.profit >= 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-red-500'
                              }`}
                            >
                              {calc.profit >= 0 ? '+' : ''}
                              {formatBRL(calc.profit)}
                            </span>
                          </div>

                          <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100">
                            {colIdx > 0 && (
                              <button
                                type="button"
                                title="Mover para coluna anterior"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMoveOrder(order.id, colOrder[colIdx - 1]);
                                }}
                                className="p-1 rounded hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {colIdx < colOrder.length - 1 && (
                              <button
                                type="button"
                                title="Avançar para próxima coluna"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMoveOrder(order.id, colOrder[colIdx + 1]);
                                }}
                                className="p-1 rounded hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
