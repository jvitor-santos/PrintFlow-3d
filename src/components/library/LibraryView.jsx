import React, { useState } from 'react';
import { Plus, Link2, Eye, Edit3, Trash2, Printer, Zap } from 'lucide-react';
import ModelThumb from '../ui/ModelThumb';
import ModelFormModal from './ModelFormModal';
import FilamentFormModal from './FilamentFormModal';
import PrinterFormModal from './PrinterFormModal';
import {
  getDomainFromUrl,
  formatBRL,
  getModelFilamentItems,
  resolveFilamentsSummary,
  sumFilamentGrams
} from '../../utils/helpers';

export default function LibraryView({
  libraryTab,
  setLibraryTab,
  models,
  filaments,
  printers,
  settings,
  onSaveModel,
  onDeleteModel,
  onSaveFilament,
  onDeleteFilament,
  onSavePrinter,
  onDeletePrinter,
  onPreviewModel
}) {
  const [showModelForm, setShowModelForm] = useState(false);
  const [editingModel, setEditingModel] = useState(null);
  const [showFilForm, setShowFilForm] = useState(false);
  const [editingFil, setEditingFil] = useState(null);
  const [showPrinterForm, setShowPrinterForm] = useState(false);
  const [editingPrinter, setEditingPrinter] = useState(null);

  const handleAddClick = () => {
    if (libraryTab === 'models') {
      setEditingModel(null);
      setShowModelForm(true);
    } else if (libraryTab === 'filaments') {
      setEditingFil(null);
      setShowFilForm(true);
    } else {
      setEditingPrinter(null);
      setShowPrinterForm(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 bg-[#F4F4F5] dark:bg-[#1C1C1F] rounded-lg border border-[#E4E4E7] dark:border-[#27272A]">
          <button
            onClick={() => setLibraryTab('models')}
            className={`px-3.5 py-1.5 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
              libraryTab === 'models'
                ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
            }`}
          >
            Modelos 3D ({models.length})
          </button>
          <button
            onClick={() => setLibraryTab('filaments')}
            className={`px-3.5 py-1.5 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
              libraryTab === 'filaments'
                ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
            }`}
          >
            Filamentos ({filaments.length})
          </button>
          <button
            onClick={() => setLibraryTab('printers')}
            className={`px-3.5 py-1.5 text-[12px] font-medium rounded-md transition-all cursor-pointer ${
              libraryTab === 'printers'
                ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
            }`}
          >
            Impressoras ({printers.length})
          </button>
        </div>

        <button
          onClick={handleAddClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-[#18181B] dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-md hover:bg-zinc-800 dark:hover:bg-white cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {libraryTab === 'models'
            ? 'Novo Modelo'
            : libraryTab === 'filaments'
              ? 'Novo Filamento'
              : 'Nova Impressora'}
        </button>
      </div>

      {libraryTab === 'models' &&
        (models.length === 0 ? (
          <div className="bg-white dark:bg-[#111113] border border-dashed border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-10 text-center text-[13px] text-zinc-400">
            Nenhum modelo 3D salvo ainda. Clique em "Novo Modelo" para começar.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {models.map((mod) => {
              const items = getModelFilamentItems(mod, filaments);
              const resolvedItems = resolveFilamentsSummary(items, filaments);
              const totalGrams = sumFilamentGrams(items);
              const domain = getDomainFromUrl(mod.externalUrl);

              return (
                <div
                  key={mod.id}
                  className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <ModelThumb model={mod} size="md" />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-[13px] font-semibold text-[#18181B] dark:text-zinc-100 truncate">
                        {mod.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                        <span>{Number(totalGrams.toFixed(2))}g</span>
                        <span>·</span>
                        <span>{mod.defaultPrintHours}h</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1.5 flex-wrap">
                          {resolvedItems.map(
                            (entry, idx) =>
                              entry.filament && (
                                <span
                                  key={`${entry.filamentId}-${idx}`}
                                  className="inline-flex items-center gap-1"
                                  title={`${entry.filament.name} (${entry.grams}g)`}
                                >
                                  <span
                                    className="w-2 h-2 rounded-full border border-zinc-300 dark:border-zinc-600"
                                    style={{ backgroundColor: entry.filament.colorHex }}
                                  />
                                  <span>
                                    {entry.filament.material}
                                    {resolvedItems.length > 1 ? ` ${entry.grams}g` : ''}
                                  </span>
                                </span>
                              )
                          )}
                        </span>
                      </div>
                      {domain && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400 mt-1.5">
                          <Link2 className="w-2.5 h-2.5" />
                          {domain}
                        </span>
                      )}
                    </div>
                  </div>

                  {mod.notes && (
                    <p className="text-[12px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                      {mod.notes}
                    </p>
                  )}

                  <div className="pt-2.5 border-t border-[#F4F4F5] dark:border-[#27272A] flex items-center justify-between">
                    <button
                      onClick={() => onPreviewModel(mod)}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-[#18181B] dark:hover:text-zinc-100 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Pré-visualizar
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingModel(mod);
                          setShowModelForm(true);
                        }}
                        className="p-1.5 text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 rounded-md hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteModel(mod.id)}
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
        ))}

      {libraryTab === 'filaments' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filaments.map((fil) => (
            <div
              key={fil.id}
              className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shrink-0"
                  style={{ backgroundColor: fil.colorHex }}
                />
                <div className="min-w-0">
                  <h3 className="text-[13px] font-semibold truncate">{fil.name}</h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {fil.brand} · {fil.material} · {fil.spoolWeightGrams}g
                  </p>
                  <p className="text-[12px] font-medium mt-0.5">{formatBRL(fil.spoolPrice)}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setEditingFil(fil);
                    setShowFilForm(true);
                  }}
                  className="p-1.5 text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 rounded-md hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onDeleteFilament(fil.id)}
                  className="p-1.5 text-zinc-400 hover:text-red-500 rounded-md hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {libraryTab === 'printers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {printers.map((prt) => {
            const costPerHour =
              ((Number(prt.watts) || 0) / 1000) * (Number(settings?.kwhPrice) || 0);
            return (
              <div
                key={prt.id}
                className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#F4F4F5] dark:bg-[#1C1C1F] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
                    <Printer className="w-5 h-5 stroke-[1.6]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[13px] font-semibold truncate">{prt.name}</h3>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mt-0.5">
                      <Zap className="w-3 h-3 text-zinc-400" />
                      {prt.watts}W · {formatBRL(costPerHour)}/h
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingPrinter(prt);
                      setShowPrinterForm(true);
                    }}
                    className="p-1.5 text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 rounded-md hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDeletePrinter(prt.id)}
                    className="p-1.5 text-zinc-400 hover:text-red-500 rounded-md hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModelForm && (
        <ModelFormModal
          initialModel={editingModel}
          filaments={filaments}
          onClose={() => {
            setShowModelForm(false);
            setEditingModel(null);
          }}
          onSave={async (m) => {
            await onSaveModel(m);
            setShowModelForm(false);
            setEditingModel(null);
          }}
        />
      )}

      {showFilForm && (
        <FilamentFormModal
          initialFil={editingFil}
          onClose={() => {
            setShowFilForm(false);
            setEditingFil(null);
          }}
          onSave={async (f) => {
            await onSaveFilament(f);
            setShowFilForm(false);
            setEditingFil(null);
          }}
        />
      )}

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
