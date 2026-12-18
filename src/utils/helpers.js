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

export function truncateDecimals(value, decimals = 2) {
  const num = Number(value);
  if (!Number.isFinite(num) || num === 0) return 0;
  const sign = num < 0 ? -1 : 1;
  const fixed = Math.abs(num).toFixed(10);
  const [intPart, decPart = ''] = fixed.split('.');
  const truncatedStr = `${intPart}.${decPart.slice(0, decimals)}`;
  const result = sign * Number(truncatedStr);
  return Object.is(result, -0) ? 0 : result;
}

export function toTruncatedCents(value) {
  const truncated = truncateDecimals(value, 2);
  return Math.round(truncated * 100);
}

export function formatBRL(value) {
  const truncated = truncateDecimals(value, 2);
  return truncated.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function splitDurationHours(printHours) {
  const totalMinutes = Math.round(Math.max(0, Number(printHours) || 0) * 60);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  return { days, hours, minutes };
}

export function durationToHours({ days = 0, hours = 0, minutes = 0 }) {
  const d = Math.max(0, Math.floor(Number(days) || 0));
  const h = Math.max(0, Math.floor(Number(hours) || 0));
  const m = Math.max(0, Math.floor(Number(minutes) || 0));
  const totalMinutes = d * 24 * 60 + h * 60 + m;
  return Number((totalMinutes / 60).toFixed(4));
}

export function formatDuration(printHours) {
  const { days, hours, minutes } = splitDurationHours(printHours);
  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  return parts.length > 0 ? parts.join(' ') : '0m';
}

export function formatDateShort(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('pt-BR');
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function toLocalDateKey(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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

export function buildOrderPreviewModel(order, model, orderItems, totalGrams) {
  const previewImageUrl = order.previewImageUrl || model?.previewImageUrl || '';
  if (model) {
    return {
      ...model,
      name: order.title || model.name,
      externalUrl: order.modelUrl || model.externalUrl,
      previewImageUrl,
      printerId: order.printerId || '',
      defaultPrintHours: order.printHours,
      defaultFilaments: orderItems,
      defaultFilamentId: orderItems[0]?.filamentId,
      defaultGrams: totalGrams
    };
  }
  return {
    name: order.title,
    externalUrl: order.modelUrl,
    previewImageUrl,
    printerId: order.printerId || '',
    defaultGrams: totalGrams,
    defaultPrintHours: order.printHours,
    defaultFilamentId: orderItems[0]?.filamentId,
    defaultFilaments: orderItems,
    notes: order.notes,
    iconType: 'box'
  };
}
