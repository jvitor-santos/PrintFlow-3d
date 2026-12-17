import React from 'react';
import { Download, Printer } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { formatBRL } from '../../utils/helpers';

export default function ReportsView({ summary, theme, onExportCSV }) {
  const isDark = theme === 'dark';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
          Visão consolidada de {summary.count} pedido(s) registrado(s).
        </p>
        <div className="no-print flex items-center gap-2">
          <button
            onClick={onExportCSV}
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

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
        <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4">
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
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-[#FAFAFA] dark:bg-[#09090B] border-b border-[#E4E4E7] dark:border-[#27272A] text-zinc-500 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">Peça</th>
                <th className="px-4 py-3 font-medium">Cliente</th>
                <th className="px-4 py-3 font-medium text-right">Filamento</th>
                <th className="px-4 py-3 font-medium text-right">Energia</th>
                <th className="px-4 py-3 font-medium text-right">Horas Imp.</th>
                <th className="px-4 py-3 font-medium text-right">Venda</th>
                <th className="px-4 py-3 font-medium text-right">Lucro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5] dark:divide-[#27272A]">
              {summary.rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-zinc-400">
                    Nenhuma venda registrada ainda.
                  </td>
                </tr>
              ) : (
                summary.rows.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAFAFA] dark:hover:bg-[#18181B]/60">
                    <td className="px-4 py-3 font-medium">{r.title}</td>
                    <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">
                      {r.customerName || '—'}
                    </td>
                    <td className="px-4 py-3 text-right">{formatBRL(r.calc.filamentCost)}</td>
                    <td className="px-4 py-3 text-right">{formatBRL(r.calc.energyCost)}</td>
                    <td className="px-4 py-3 text-right text-zinc-500 dark:text-zinc-400">
                      {Number((Number(r.printHours) || 0).toFixed(2))}h
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatBRL(r.salePrice)}</td>
                    <td
                      className={`px-4 py-3 text-right font-semibold ${
                        r.calc.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
                      }`}
                    >
                      {formatBRL(r.calc.profit)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
