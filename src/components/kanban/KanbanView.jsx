import React from 'react';
import { Eye, Scale, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { calculateCosts } from '../../utils/calculations';
import { formatBRL } from '../../utils/helpers';

export default function KanbanView({
  orders,
  getFilament,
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

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
      {columns.map((col) => {
        const colOrders = orders.filter((o) => o.status === col.id);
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
                  const fil = getFilament(order.filamentId);
                  const model = getModel(order.modelId);
                  const calc = calculateCosts({
                    filament: fil,
                    filamentGrams: order.filamentGrams,
                    printHours: order.printHours,
                    extraCost: order.extraCost,
                    salePrice: order.salePrice,
                    settings
                  });
                  const colIdx = colOrder.indexOf(col.id);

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
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <h3 className="text-[13px] font-medium text-[#18181B] dark:text-zinc-100 leading-snug truncate">
                            {order.title}
                          </h3>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                            {order.customerName || 'Cliente não informado'}
                          </p>
                        </div>
                        {(model || order.modelUrl) && (
                          <button
                            type="button"
                            title="Pré-visualizar modelo 3D"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPreviewModel(
                                model || {
                                  name: order.title,
                                  externalUrl: order.modelUrl,
                                  defaultGrams: order.filamentGrams,
                                  defaultPrintHours: order.printHours,
                                  defaultFilamentId: order.filamentId,
                                  notes: order.notes,
                                  iconType: 'box'
                                }
                              );
                            }}
                            className="p-1 rounded-md text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] transition-colors shrink-0 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400 mb-3">
                        {fil && (
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="w-2 h-2 rounded-full border border-zinc-300 dark:border-zinc-600"
                              style={{ backgroundColor: fil.colorHex }}
                            />
                            {fil.material}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Scale className="w-3 h-3 text-zinc-400" />
                          {order.filamentGrams}g
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-zinc-400" />
                          {order.printHours}h
                        </span>
                      </div>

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
  );
}
