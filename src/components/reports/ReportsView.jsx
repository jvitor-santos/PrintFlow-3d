import React, { useMemo, useState } from 'react';
import { Download, Printer, Search, RotateCcw } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { calculateCosts } from '../../utils/calculations';
import {
  formatBRL,
  formatDateShort,
  formatDuration,
  getOrderFilamentItems,
  sumFilamentGrams,
  toLocalDateKey
} from '../../utils/helpers';

export default function ReportsView({
  orders = [],
  filaments = [],
  printers = [],
  settings,
  theme,
  onNotify
}) {
  const isDark = theme === 'dark';

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [nameQuery, setNameQuery] = useState('');
  const [filamentFilterId, setFilamentFilterId] = useState('all');
  const [deselectedIds, setDeselectedIds] = useState([]);

  const allRows = useMemo(() => {
    return orders.map((order) => {
      const orderItems = getOrderFilamentItems(order, filaments);
      const orderGrams = sumFilamentGrams(orderItems);
      const prt = printers.find((p) => p.id === order.printerId) || printers[0];

      const calc = calculateCosts({
        filamentItems: orderItems,
        filaments,
        printer: prt,
        printHours: order.printHours,
        extraCost: order.extraCost,
        salePrice: order.salePrice,
        settings
      });

      return {
        ...order,
        orderItems,
        totalGrams: orderGrams,
        dateKey: toLocalDateKey(order.createdAt),
        calc
      };
    });
  }, [orders, filaments, printers, settings]);

  const filteredRows = useMemo(() => {
    const q = nameQuery.trim().toLowerCase();
    return allRows.filter((row) => {
      if (q) {
        const matchesTitle = (row.title || '').toLowerCase().includes(q);
        const matchesCustomer = (row.customerName || '').toLowerCase().includes(q);
        if (!matchesTitle && !matchesCustomer) return false;
      }

      if (filamentFilterId !== 'all') {
        const hasFilament = row.orderItems.some(
          (item) => item.filamentId === filamentFilterId
        );
        if (!hasFilament) return false;
      }

      if (startDate && (!row.dateKey || row.dateKey < startDate)) {
        return false;
      }

      if (endDate && (!row.dateKey || row.dateKey > endDate)) {
        return false;
      }

      return true;
    });
  }, [allRows, nameQuery, filamentFilterId, startDate, endDate]);

  const selectedRows = useMemo(
    () => filteredRows.filter((r) => !deselectedIds.includes(r.id)),
    [filteredRows, deselectedIds]
  );

  const summary = useMemo(() => {
    let revenue = 0;
    let totalCost = 0;
    let profit = 0;
    let totalGrams = 0;
    let totalHours = 0;

    for (const r of selectedRows) {
      revenue += Number(r.salePrice) || 0;
      totalCost += r.calc.totalCost;
      profit += r.calc.profit;
      totalGrams += r.totalGrams;
      totalHours += Number(r.printHours) || 0;
    }

    const chartData = selectedRows
      .slice(0, 8)
      .reverse()
      .map((r) => ({
        name: r.title.length > 14 ? r.title.slice(0, 14) + '…' : r.title,
        Faturamento: Number((Number(r.salePrice) || 0).toFixed(2)),
        Custo: Number(r.calc.totalCost.toFixed(2)),
        Lucro: Number(r.calc.profit.toFixed(2))
      }));

    return {
      revenue,
      totalCost,
      profit,
      totalGrams,
      totalHours,
      count: selectedRows.length,
      filteredCount: filteredRows.length,
      chartData
    };
  }, [selectedRows, filteredRows.length]);

  const hasActiveFilters = Boolean(
    startDate || endDate || nameQuery.trim() || filamentFilterId !== 'all'
  );

  const allFilteredSelected =
    filteredRows.length > 0 && selectedRows.length === filteredRows.length;

  const toggleSelectAllFiltered = () => {
    const filteredIds = filteredRows.map((r) => r.id);
    if (allFilteredSelected) {
      setDeselectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    } else {
      setDeselectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    }
  };

  const toggleRowSelection = (orderId) => {
    setDeselectedIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const handleClearFilters = () => {
    setStartDate('');
    setEndDate('');
    setNameQuery('');
    setFilamentFilterId('all');
  };

  const handleExportCSV = () => {
    if (selectedRows.length === 0) {
      onNotify?.('Selecione ao menos 1 projeto para exportar.');
      return;
    }

    const header = [
      'Data Criação',
      'Data Finalização',
      'Peça',
      'Cliente',
      'Status',
      'Gramas',
      'Tempo Imp.',
      'Custo Filamento',
      'Custo Energia',
      'Mão de obra',
      'Custo Total',
      'Venda',
      'Lucro'
    ];
    const lines = selectedRows.map((r) => [
      formatDateShort(r.createdAt),
      r.status === 'done' && r.completedAt ? formatDateShort(r.completedAt) : '—',
      `"${(r.title || '').replace(/"/g, '""')}"`,
      `"${(r.customerName || '').replace(/"/g, '""')}"`,
      r.status === 'done' ? 'Feito' : r.status === 'doing' ? 'Fazendo' : 'A Fazer',
      r.totalGrams ?? r.filamentGrams,
      formatDuration(r.printHours),
      r.calc.filamentCost.toFixed(2),
      r.calc.energyCost.toFixed(2),
      r.calc.extraCost.toFixed(2),
      r.calc.totalCost.toFixed(2),
      (Number(r.salePrice) || 0).toFixed(2),
      r.calc.profit.toFixed(2)
    ]);

    const csv = [header.join(';'), ...lines.map((l) => l.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-${(settings?.studioName || 'printflow').toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('Relatório CSV exportado.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
          Visão consolidada de {summary.count} de {summary.filteredCount} pedido(s)
          selecionado(s).
        </p>
        <div className="no-print flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] hover:border-zinc-400 dark:hover:border-zinc-600 rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-[#18181B] dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-md cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="no-print bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-1">
              Nome / Cliente
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={nameQuery}
                onChange={(e) => setNameQuery(e.target.value)}
                placeholder="Buscar peça ou cliente..."
                className="w-full pl-8 pr-3 py-1.5 text-[12px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-1">
              Filamento
            </label>
            <select
              value={filamentFilterId}
              onChange={(e) => setFilamentFilterId(e.target.value)}
              className="w-full px-3 py-1.5 text-[12px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            >
              <option value="all">Todos os filamentos</option>
              {filaments.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.material})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-1">
              Data inicial
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-1.5 text-[12px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-1">
              Data final
            </label>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-1.5 text-[12px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
              />
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  title="Limpar filtros"
                  className="p-1.5 rounded-md text-zinc-500 hover:text-[#18181B] dark:hover:text-zinc-100 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
            Filamento Gasto
          </span>
          <p className="text-[22px] font-semibold mt-1 tracking-tight">
            {(summary.totalGrams / 1000).toFixed(2)} kg
          </p>
        </div>
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
            Tempo Imprimindo
          </span>
          <p className="text-[22px] font-semibold mt-1 tracking-tight">
            {formatDuration(summary.totalHours)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
            Custo Total
          </span>
          <p className="text-[22px] font-semibold mt-1 tracking-tight">
            {formatBRL(summary.totalCost)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
            Faturamento
          </span>
          <p className="text-[22px] font-semibold mt-1 tracking-tight">
            {formatBRL(summary.revenue)}
          </p>
        </div>
        <div className="col-span-2 md:col-span-1 bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
            Lucro Líquido
          </span>
          <p
            className={`text-[22px] font-semibold mt-1 tracking-tight ${
              summary.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
            }`}
          >
            {formatBRL(summary.profit)}
          </p>
        </div>
      </div>

      {/* Gráfico */}
      {summary.chartData.length > 0 && (
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-5">
          <h3 className="text-[13px] font-semibold mb-4">Faturamento vs Custo vs Lucro</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.chartData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#27272A' : '#E4E4E7'}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: isDark ? '#A1A1AA' : '#71717A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: isDark ? '#A1A1AA' : '#71717A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => formatBRL(v)}
                  contentStyle={{
                    backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                    borderColor: isDark ? '#27272A' : '#E4E4E7',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                />
                <Bar
                  dataKey="Faturamento"
                  fill={isDark ? '#E4E4E7' : '#18181B'}
                  radius={[4, 4, 0, 0]}
                />
                <Bar dataKey="Custo" fill={isDark ? '#52525B' : '#A1A1AA'} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Lucro" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tabela */}
      <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl overflow-hidden">
        <div className="no-print px-4 py-2.5 border-b border-[#E4E4E7] dark:border-[#27272A] flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span>
            Selecione os projetos que deseja considerar no relatório ({selectedRows.length}/
            {filteredRows.length})
          </span>
          {filteredRows.length > 0 && (
            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              className="font-medium text-[#18181B] dark:text-zinc-200 hover:underline cursor-pointer"
            >
              {allFilteredSelected ? 'Desmarcar todos' : 'Selecionar todos'}
            </button>
          )}
        </div>

        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-[#FAFAFA] dark:bg-[#09090B] border-b border-[#E4E4E7] dark:border-[#27272A] text-zinc-500 dark:text-zinc-400">
              <tr>
                <th className="no-print w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAllFiltered}
                    aria-label="Selecionar todos os projetos"
                    className="rounded border-zinc-300 dark:border-zinc-700 accent-[#18181B] dark:accent-zinc-100 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3 font-medium">Data</th>
                <th className="px-4 py-3 font-medium">Peça</th>
                <th className="px-4 py-3 font-medium">Cliente</th>
                <th className="px-4 py-3 font-medium text-right">Filamento</th>
                <th className="px-4 py-3 font-medium text-right">Energia</th>
                <th className="px-4 py-3 font-medium text-right">Horas Imp.</th>
                <th className="px-4 py-3 font-medium text-right">Custo Total</th>
                <th className="px-4 py-3 font-medium text-right">Venda</th>
                <th className="px-4 py-3 font-medium text-right">Lucro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5] dark:divide-[#27272A]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-zinc-400">
                    {orders.length === 0
                      ? 'Nenhuma venda registrada ainda.'
                      : 'Nenhum pedido encontrado para os filtros aplicados.'}
                  </td>
                </tr>
              ) : (
                filteredRows.map((r) => {
                  const isSelected = !deselectedIds.includes(r.id);
                  return (
                    <tr
                      key={r.id}
                      onClick={() => toggleRowSelection(r.id)}
                      className={`cursor-pointer transition-colors hover:bg-[#FAFAFA] dark:hover:bg-[#18181B]/60 ${
                        !isSelected ? 'no-print opacity-50' : ''
                      }`}
                    >
                      <td
                        className="no-print px-4 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRowSelection(r.id)}
                          aria-label={`Selecionar ${r.title}`}
                          className="rounded border-zinc-300 dark:border-zinc-700 accent-[#18181B] dark:accent-zinc-100 cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                        <div>{formatDateShort(r.createdAt)}</div>
                        {r.status === 'done' && r.completedAt && (
                          <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                            Fim: {formatDateShort(r.completedAt)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium">{r.title}</td>
                      <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">
                        {r.customerName || '—'}
                      </td>
                      <td className="px-4 py-3 text-right">{formatBRL(r.calc.filamentCost)}</td>
                      <td className="px-4 py-3 text-right">{formatBRL(r.calc.energyCost)}</td>
                      <td className="px-4 py-3 text-right text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                        {formatDuration(r.printHours)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatBRL(r.calc.totalCost)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatBRL(r.salePrice)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          r.calc.profit >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-500'
                        }`}
                      >
                        {formatBRL(r.calc.profit)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
