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
