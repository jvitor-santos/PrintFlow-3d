import React, { useMemo, useState } from 'react';
import { Download, Printer, Search, RotateCcw } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { calculateCosts } from '../../utils/calculations';
import {
  formatBRL,
  formatDateShort,
  formatDuration,
  getOrderFilamentItems,
  sumFilamentGrams,
  toLocalDateKey,
  toTruncatedCents,
  truncateDecimals
} from '../../utils/helpers';

function ChartTooltip({ active, payload, isDark }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  return (
    <div
      className={`rounded-lg border px-3 py-2 text-[12px] shadow-md ${
        isDark
          ? 'bg-[#18181B] border-[#27272A] text-zinc-100'
          : 'bg-white border-[#E4E4E7] text-[#18181B]'
      }`}
    >
      <p className="font-semibold mb-1">{point?.fullName || point?.name}</p>
      {typeof point?.count === 'number' && (
        <p className="text-[11px] text-zinc-400 mb-1.5">
          {point.count} {point.count === 1 ? 'pedido' : 'pedidos'}
        </p>
      )}
      <div className="space-y-0.5">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium">{formatBRL(entry.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatDateBucketLabel(key, isMonthly) {
  if (!key || key === 'sem-data') return 'Sem data';
  if (isMonthly) {
    const [y, m] = key.split('-');
    return `${m}/${y}`;
  }
  const [, m, d] = key.split('-');
  return `${d}/${m}`;
}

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
  const [chartMode, setChartMode] = useState('date'); // 'date' | 'product'

  const allRows = useMemo(() => {
    return orders.map((order) => {
      const orderItems = getOrderFilamentItems(order, filaments);
      const orderGrams = truncateDecimals(sumFilamentGrams(orderItems), 2);
      const prt = printers.find((p) => p.id === order.printerId) || printers[0];

      const rawCalc = calculateCosts({
        filamentItems: orderItems,
        filaments,
        printer: prt,
        printHours: order.printHours,
        extraCost: order.extraCost,
        packagingCost: order.packagingCost,
        salePrice: order.salePrice,
        settings
      });

      const filamentCents = toTruncatedCents(rawCalc.filamentCost);
      const energyCents = toTruncatedCents(rawCalc.energyCost);
      const extraCents = toTruncatedCents(rawCalc.extraCost);
      const packagingCents = toTruncatedCents(rawCalc.packagingCost);
      const saleCents = toTruncatedCents(order.salePrice);
      const totalCostCents = filamentCents + energyCents + extraCents + packagingCents;
      const profitCents = saleCents - totalCostCents;

      return {
        ...order,
        orderItems,
        totalGrams: orderGrams,
        dateKey: toLocalDateKey(order.createdAt),
        cents: {
          filament: filamentCents,
          energy: energyCents,
          extra: extraCents,
          packaging: packagingCents,
          totalCost: totalCostCents,
          sale: saleCents,
          profit: profitCents
        },
        calc: {
          filamentCost: filamentCents / 100,
          energyCost: energyCents / 100,
          extraCost: extraCents / 100,
          packagingCost: packagingCents / 100,
          totalCost: totalCostCents / 100,
          salePrice: saleCents / 100,
          profit: profitCents / 100
        }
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
    let revenueCents = 0;
    let totalCostCents = 0;
    let profitCents = 0;
    let totalGrams = 0;
    let totalHours = 0;

    for (const r of selectedRows) {
      revenueCents += r.cents.sale;
      totalCostCents += r.cents.totalCost;
      profitCents += r.cents.profit;
      totalGrams += r.totalGrams;
      totalHours += Number(r.printHours) || 0;
    }

    const totalKgTruncated = truncateDecimals(totalGrams / 1000, 2);

    // Chart data grouped by date (daily, or monthly when > 20 distinct days)
    const distinctDays = new Set(selectedRows.map((r) => r.dateKey || 'sem-data'));
    const useMonthly = distinctDays.size > 20;
    const dateGroups = new Map();

    for (const r of selectedRows) {
      const rawKey = r.dateKey || 'sem-data';
      const bucketKey = useMonthly && rawKey !== 'sem-data' ? rawKey.slice(0, 7) : rawKey;
      const existing = dateGroups.get(bucketKey) || {
        key: bucketKey,
        name: formatDateBucketLabel(bucketKey, useMonthly),
        fullName: formatDateBucketLabel(bucketKey, useMonthly),
        count: 0,
        revenueCents: 0,
        costCents: 0,
        profitCents: 0
      };
      existing.count += 1;
      existing.revenueCents += r.cents.sale;
      existing.costCents += r.cents.totalCost;
      existing.profitCents += r.cents.profit;
      dateGroups.set(bucketKey, existing);
    }

    const dateChartData = Array.from(dateGroups.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((g) => ({
        name: g.name,
        fullName: g.fullName,
        count: g.count,
        Faturamento: g.revenueCents / 100,
        Custo: g.costCents / 100,
        Lucro: g.profitCents / 100
      }));

    // Chart data grouped by product name
    const productGroups = new Map();
    for (const r of selectedRows) {
      const displayName = (r.title || 'Sem nome').trim();
      const groupKey = displayName.toLowerCase();
      const existing = productGroups.get(groupKey) || {
        fullName: displayName,
        name: displayName.length > 22 ? `${displayName.slice(0, 22)}…` : displayName,
        count: 0,
        revenueCents: 0,
        costCents: 0,
        profitCents: 0
      };
      existing.count += 1;
      existing.revenueCents += r.cents.sale;
      existing.costCents += r.cents.totalCost;
      existing.profitCents += r.cents.profit;
      productGroups.set(groupKey, existing);
    }

    const productChartData = Array.from(productGroups.values())
      .sort((a, b) => b.revenueCents - a.revenueCents)
      .map((g) => ({
        name: g.count > 1 ? `${g.name} (${g.count})` : g.name,
        fullName: g.fullName,
        count: g.count,
        Faturamento: g.revenueCents / 100,
        Custo: g.costCents / 100,
        Lucro: g.profitCents / 100
      }));

    return {
      revenue: revenueCents / 100,
      totalCost: totalCostCents / 100,
      profit: profitCents / 100,
      totalGrams: truncateDecimals(totalGrams, 2),
      totalKgFormatted: totalKgTruncated.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }),
      totalHours,
      count: selectedRows.length,
      filteredCount: filteredRows.length,
      dateChartData,
      productChartData,
      useMonthly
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
      'Pacote de Envio',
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
      r.calc.packagingCost.toFixed(2),
      r.calc.totalCost.toFixed(2),
      r.calc.salePrice.toFixed(2),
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

  const productChartHeight = Math.max(240, summary.productChartData.length * 58);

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
            {summary.totalKgFormatted} kg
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
      {selectedRows.length > 0 && (
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-[13px] font-semibold">
                {chartMode === 'date'
                  ? 'Evolução por Data (Faturamento vs Custo vs Lucro)'
                  : 'Desempenho por Produto (Faturamento vs Custo vs Lucro)'}
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                {chartMode === 'date'
                  ? summary.useMonthly
                    ? 'Agrupado por mês'
                    : 'Agrupado por dia'
                  : `${summary.productChartData.length} produto(s) distinto(s), ordenado por faturamento`}
              </p>
            </div>

            <div className="no-print inline-flex p-1 bg-[#F4F4F5] dark:bg-[#1C1C1F] rounded-lg border border-[#E4E4E7] dark:border-[#27272A]">
              <button
                type="button"
                onClick={() => setChartMode('date')}
                className={`px-3 py-1 text-[11px] font-medium rounded-md transition-all cursor-pointer ${
                  chartMode === 'date'
                    ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
                }`}
              >
                Por Data
              </button>
              <button
                type="button"
                onClick={() => setChartMode('product')}
                className={`px-3 py-1 text-[11px] font-medium rounded-md transition-all cursor-pointer ${
                  chartMode === 'product'
                    ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
                }`}
              >
                Por Produto
              </button>
            </div>
          </div>

          {chartMode === 'date' ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.dateChartData}
                  margin={{ top: 5, right: 10, left: -10, bottom: 5 }}
                >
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
                  <Tooltip content={<ChartTooltip isDark={isDark} />} />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  />
                  <Bar
                    dataKey="Faturamento"
                    fill={isDark ? '#E4E4E7' : '#18181B'}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={42}
                  />
                  <Bar
                    dataKey="Custo"
                    fill={isDark ? '#52525B' : '#A1A1AA'}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={42}
                  />
                  <Bar
                    dataKey="Lucro"
                    fill="#10B981"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto thin-scroll pr-1">
              <div style={{ height: `${productChartHeight}px`, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={summary.productChartData}
                    margin={{ top: 5, right: 16, left: 8, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? '#27272A' : '#E4E4E7'}
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: isDark ? '#A1A1AA' : '#71717A' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={140}
                      tick={{ fontSize: 11, fill: isDark ? '#E4E4E7' : '#18181B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ChartTooltip isDark={isDark} />} />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                    />
                    <Bar
                      dataKey="Faturamento"
                      fill={isDark ? '#E4E4E7' : '#18181B'}
                      radius={[0, 4, 4, 0]}
                      barSize={12}
                    />
                    <Bar
                      dataKey="Custo"
                      fill={isDark ? '#52525B' : '#A1A1AA'}
                      radius={[0, 4, 4, 0]}
                      barSize={12}
                    />
                    <Bar
                      dataKey="Lucro"
                      fill="#10B981"
                      radius={[0, 4, 4, 0]}
                      barSize={12}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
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
                <th className="px-4 py-3 font-medium text-right">Mão de obra</th>
                <th className="px-4 py-3 font-medium text-right">Pacote</th>
                <th className="px-4 py-3 font-medium text-right">Horas Imp.</th>
                <th className="px-4 py-3 font-medium text-right">Custo Total</th>
                <th className="px-4 py-3 font-medium text-right">Venda</th>
                <th className="px-4 py-3 font-medium text-right">Lucro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5] dark:divide-[#27272A]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-zinc-400">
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
                      <td className="px-4 py-3 text-right">{formatBRL(r.calc.extraCost)}</td>
                      <td className="px-4 py-3 text-right">{formatBRL(r.calc.packagingCost)}</td>
                      <td className="px-4 py-3 text-right text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                        {formatDuration(r.printHours)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatBRL(r.calc.totalCost)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatBRL(r.calc.salePrice)}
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
