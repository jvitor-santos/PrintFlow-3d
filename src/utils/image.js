import { extractGoogleDriveFileId } from './model3d.js';

const MAX_IMAGE_DIMENSION = 800;
const TARGET_MAX_BYTES = 95 * 1024; // ~95 KB to keep Firestore documents fast and well under 1 MB

export function normalizeImageUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/')) return trimmed;

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w1000`;
  }

  return trimmed;
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Erro ao abrir o arquivo de imagem.'));
    reader.readAsDataURL(file);
  });
}

function estimateDataUrlBytes(dataUrl) {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64Len = dataUrl.length - commaIdx - 1;
  return Math.floor((base64Len * 3) / 4);
}

export async function compressImageToDataUrl(file) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
  }

  if (file.size > 15 * 1024 * 1024) {
    throw new Error('A imagem excede o limite de 15 MB antes da compressão.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const scale = Math.min(
    1,
    MAX_IMAGE_DIMENSION / Math.max(img.width || 1, img.height || 1)
  );
  const targetWidth = Math.max(1, Math.round((img.width || 1) * scale));
  const targetHeight = Math.max(1, Math.round((img.height || 1) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Navegador sem suporte a processamento de imagem.');
  }

  // Paint a clean light background in case the source PNG/WebP has transparency
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const mimeCandidates = ['image/webp', 'image/jpeg'];
  for (const mime of mimeCandidates) {
    for (const quality of [0.82, 0.72, 0.6, 0.48]) {
      const output = canvas.toDataURL(mime, quality);
      if (output.startsWith(`data:${mime}`) && estimateDataUrlBytes(output) <= TARGET_MAX_BYTES) {
        return output;
      }
    }
  }

  // Fallback with smaller dimensions if the image is unusually detailed
  const fallbackCanvas = document.createElement('canvas');
  fallbackCanvas.width = Math.max(1, Math.round(targetWidth * 0.65));
  fallbackCanvas.height = Math.max(1, Math.round(targetHeight * 0.65));
  const fbCtx = fallbackCanvas.getContext('2d');
  fbCtx.fillStyle = '#FFFFFF';
  fbCtx.fillRect(0, 0, fallbackCanvas.width, fallbackCanvas.height);
  fbCtx.drawImage(canvas, 0, 0, fallbackCanvas.width, fallbackCanvas.height);

  return fallbackCanvas.toDataURL('image/jpeg', 0.7);
}
