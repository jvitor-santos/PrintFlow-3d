import { Box } from 'lucide-react';
import { MODEL_ICONS } from '../constants/defaults';

export function getModelIconComponent(iconId) {
  const found = MODEL_ICONS.find((i) => i.id === iconId);
  return found ? found.Icon : Box;
}

export function getDomainFromUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function formatBRL(value) {
  const num = Number(value) || 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function normalizeFilamentItems(
  items,
  fallbackFilamentId,
  fallbackGrams,
  allFilaments = []
) {
  const defaultFilId = fallbackFilamentId || allFilaments[0]?.id || '';
  if (Array.isArray(items) && items.length > 0) {
    return items.map((item) => ({
      filamentId: item?.filamentId || defaultFilId,
      grams: Math.max(0, Number(item?.grams) || 0)
    }));
  }
  return [
    {
      filamentId: defaultFilId,
      grams: Math.max(0, Number(fallbackGrams) || 0)
    }
  ];
}

export function getModelFilamentItems(model, allFilaments = []) {
  return normalizeFilamentItems(
    model?.defaultFilaments,
    model?.defaultFilamentId,
    model?.defaultGrams,
    allFilaments
  );
}

export function getOrderFilamentItems(order, allFilaments = []) {
  return normalizeFilamentItems(
    order?.filaments,
    order?.filamentId,
    order?.filamentGrams,
    allFilaments
  );
}

export function sumFilamentGrams(items = []) {
  return items.reduce((acc, item) => acc + Math.max(0, Number(item?.grams) || 0), 0);
}

export function resolveFilamentsSummary(items = [], allFilaments = []) {
  return items.map((item) => ({
    ...item,
    filament:
      allFilaments.find((f) => f.id === item.filamentId) || allFilaments[0] || null
  }));
}
