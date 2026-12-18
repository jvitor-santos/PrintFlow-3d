import React, { useState, useEffect } from 'react';
import { X, Link2, ExternalLink, Image as ImageIcon, Box } from 'lucide-react';
import ModelThumb from '../ui/ModelThumb';
import Model3DViewer from './Model3DViewer';
import { calculateCosts } from '../../utils/calculations';
import {
  getDomainFromUrl,
  formatBRL,
  formatDuration,
  getModelFilamentItems,
  resolveFilamentsSummary,
  sumFilamentGrams
} from '../../utils/helpers';
import { resolveModel3DSource } from '../../utils/model3d';

export default function ModelPreviewModal({
  model,
  filament,
  filaments = [],
  printer,
  settings,
  onClose
}) {
  const domain = getDomainFromUrl(model.externalUrl);
  const source = resolveModel3DSource(model.externalUrl);
  const canRender3D = source.kind === 'drive-file' || source.kind === 'direct-3d';
  const [photoError, setPhotoError] = useState(false);
  const hasPhoto = Boolean(model.previewImageUrl && !photoError);
  const hasLargeMedia = hasPhoto || canRender3D;

  const [viewMode, setViewMode] = useState(() =>
    model.previewImageUrl ? 'photo' : '3d'
  );

  const allFilaments = filaments.length > 0 ? filaments : filament ? [filament] : [];
  const filamentItems = getModelFilamentItems(model, allFilaments);
  const resolvedItems = resolveFilamentsSummary(filamentItems, allFilaments);
  const totalGrams = sumFilamentGrams(filamentItems);

  const [activeFilamentId, setActiveFilamentId] = useState(
    resolvedItems[0]?.filament?.id || filament?.id || ''
  );

  useEffect(() => {
    setPhotoError(false);
    setViewMode(model.previewImageUrl ? 'photo' : '3d');
    setActiveFilamentId(resolvedItems[0]?.filament?.id || filament?.id || '');
  }, [model]);

  const activeFilament =
    allFilaments.find((f) => f.id === activeFilamentId) ||
    resolvedItems[0]?.filament ||
    filament ||
    null;

  const est = calculateCosts({
    filamentItems,
    filaments: allFilaments,
    filament,
    printer,
    printHours: model.defaultPrintHours,
    extraCost: 0,
    salePrice: 0,
    settings
  });

  const showing3D = canRender3D && (viewMode === '3d' || !hasPhoto);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl w-full ${
          hasLargeMedia ? 'max-w-lg' : 'max-w-md'
        } shadow-xl p-6 space-y-5 max-h-[92vh] overflow-y-auto thin-scroll`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {!hasLargeMedia && <ModelThumb model={model} size="lg" />}
            <div className="min-w-0">
              <h3 className="text-[16px] font-semibold leading-snug">{model.name}</h3>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                {domain && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                    <Link2 className="w-3 h-3" />
                    {domain}
                  </span>
                )}
                {resolvedItems.map(
                  (entry, idx) =>
                    entry.filament && (
                      <button
                        key={`${entry.filament.id}-${idx}`}
                        type="button"
                        onClick={() => setActiveFilamentId(entry.filament.id)}
                        title={
                          showing3D
                            ? `Visualizar na cor ${entry.filament.name}`
                            : entry.filament.name
                        }
                        className={`inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded transition-colors ${
                          showing3D ? 'cursor-pointer' : ''
                        } ${
                          activeFilament?.id === entry.filament.id && resolvedItems.length > 1
                            ? 'bg-[#F4F4F5] dark:bg-[#1C1C1F] text-[#18181B] dark:text-zinc-100 font-medium'
                            : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full border border-zinc-300 dark:border-zinc-600"
                          style={{ backgroundColor: entry.filament.colorHex }}
                        />
                        {entry.filament.name}
                        {resolvedItems.length > 1 ? ` (${entry.grams}g)` : ''}
                      </button>
                    )
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100 hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C1F] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {hasPhoto && canRender3D && (
          <div className="inline-flex p-1 bg-[#F4F4F5] dark:bg-[#1C1C1F] rounded-lg border border-[#E4E4E7] dark:border-[#27272A]">
            <button
              type="button"
              onClick={() => setViewMode('photo')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium rounded-md transition-all cursor-pointer ${
                viewMode === 'photo'
                  ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Foto do Projeto
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium rounded-md transition-all cursor-pointer ${
                viewMode === '3d'
                  ? 'bg-white dark:bg-[#09090B] text-[#18181B] dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-[#18181B] dark:hover:text-zinc-100'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              Modelo 3D
            </button>
          </div>
        )}

        {hasPhoto && !showing3D ? (
          <div className="w-full rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] overflow-hidden flex items-center justify-center">
            <img
              src={model.previewImageUrl}
              alt={model.name}
              onError={() => setPhotoError(true)}
              className="w-full max-h-80 object-contain"
            />
          </div>
        ) : showing3D ? (
          <Model3DViewer
            sourceUrl={source.fetchUrl}
            initialExtension={source.extension}
            colorHex={activeFilament?.colorHex}
          />
        ) : (
          source.reason && (
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-3">
              {source.reason}
            </div>
          )
        )}

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
            <span className="block text-[10px] text-zinc-400 uppercase">Filamento</span>
            <span className="text-[13px] font-semibold">
              {Number(totalGrams.toFixed(2))}g
            </span>
          </div>
          <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
            <span className="block text-[10px] text-zinc-400 uppercase">Tempo</span>
            <span className="text-[13px] font-semibold">
              {formatDuration(model.defaultPrintHours)}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
            <span className="block text-[10px] text-zinc-400 uppercase">Custo est.</span>
            <span className="text-[13px] font-semibold">{formatBRL(est.totalCost)}</span>
          </div>
        </div>

        {model.notes && (
          <div className="text-[12px] text-zinc-500 dark:text-zinc-400 bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-3">
            {model.notes}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-[12px] font-medium text-zinc-600 dark:text-zinc-300 border border-[#E4E4E7] dark:border-[#27272A] rounded-md cursor-pointer"
          >
            Fechar
          </button>
          {model.externalUrl && (
            <a
              href={model.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-medium text-white dark:text-zinc-900 bg-[#18181B] dark:bg-zinc-100 rounded-md hover:bg-zinc-800 dark:hover:bg-white"
            >
              Abrir modelo externo
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
