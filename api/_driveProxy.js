const SUPPORTED_EXTENSIONS = new Set(['stl', '3mf', 'obj', 'glb']);
const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

export function isValidDriveFileId(fileId) {
  return typeof fileId === 'string' && /^[a-zA-Z0-9_-]{10,120}$/.test(fileId);
}

function parseFilenameFromDisposition(disposition) {
  if (!disposition) return '';
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;\n]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^["']|["']$/g, ''));
    } catch {
      return utf8Match[1].trim();
    }
  }
  const plainMatch = disposition.match(/filename="?([^";\n]+)"?/i);
  return plainMatch?.[1]?.trim() || '';
}

function getExtensionFromFilename(filename) {
  if (!filename) return '';
  const match = filename.toLowerCase().match(/\.([a-z0-9]+)$/);
  const ext = match?.[1] || '';
  return SUPPORTED_EXTENSIONS.has(ext) ? ext : '';
}

export function detectExtensionFromBuffer(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  if (bytes.length < 4) return '';

  // GLB: "glTF"
  if (bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) {
    return 'glb';
  }

  // 3MF: ZIP container ("PK\x03\x04") containing 3D model XML
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    const sample = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 65536)));
    if (sample.includes('3dmodel.model') || sample.includes('3D/') || sample.includes('[Content_Types].xml')) {
      return '3mf';
    }
  }

  // Binary STL: 80-byte header + uint32 triangle count + 50 bytes per triangle
  if (bytes.length >= 84) {
    const view = new DataView(arrayBuffer);
    const triCount = view.getUint32(80, true);
    if (84 + triCount * 50 === bytes.length) {
      return 'stl';
    }
  }

  // Text-based formats: ASCII STL or OBJ
  const headText = new TextDecoder('utf-8', { fatal: false }).decode(
    bytes.subarray(0, Math.min(bytes.length, 4096))
  );
  const trimmed = headText.trimStart().toLowerCase();
  if (trimmed.startsWith('solid') && (trimmed.includes('facet') || trimmed.includes('vertex'))) {
    return 'stl';
  }

  if (/^(v|vn|vt|f|o|g|mtllib|usemtl)\s+/m.test(headText)) {
    return 'obj';
  }

  return '';
}

function extractDriveConfirmUrl(html) {
  const formMatch = html.match(/<form[^>]*id=["']download-form["'][^>]*action=["']([^"']+)["'][^>]*>([\s\S]*?)<\/form>/i);
  if (formMatch) {
    const action = formMatch[1].replace(/&amp;/g, '&');
    const body = formMatch[2];
    const params = new URLSearchParams();
    const inputRegex = /<input[^>]*type=["']hidden["'][^>]*>/gi;
    const inputs = body.match(inputRegex) || [];
    for (const tag of inputs) {
      const nameMatch = tag.match(/name=["']([^"']+)["']/i);
      const valMatch = tag.match(/value=["']([^"']*)["']/i);
      if (nameMatch?.[1]) {
        params.set(nameMatch[1], valMatch?.[1] || '');
      }
    }
    const sep = action.includes('?') ? '&' : '?';
    return `${action}${sep}${params.toString()}`;
  }

  const confirmLink = html.match(/href=["'](\/uc\?export=download[^"']*confirm=[^"']+)["']/i);
  if (confirmLink?.[1]) {
    return `https://drive.google.com${confirmLink[1].replace(/&amp;/g, '&')}`;
  }

  return null;
}

class ProxyError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function fetchDriveFileBuffer(fileId) {
  if (!isValidDriveFileId(fileId)) {
    throw new ProxyError('ID do arquivo do Google Drive inválido.', 400);
  }

  const initialUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`;
  let response = await fetch(initialUrl, {
    redirect: 'follow',
    headers: {
      'User-Agent': 'PrintFlow3D-Viewer/1.0'
    }
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new ProxyError('Arquivo não encontrado no Google Drive.', 404);
    }
    throw new ProxyError(
      'Arquivo privado ou inacessível no Google Drive. Verifique se está compartilhado como "Qualquer pessoa com o link".',
      403
    );
  }

  let contentType = response.headers.get('content-type') || '';
  if (contentType.toLowerCase().includes('text/html')) {
    const html = await response.text();
    const confirmUrl = extractDriveConfirmUrl(html);
    if (!confirmUrl) {
      throw new ProxyError(
        'Não foi possível baixar este arquivo do Google Drive. Confirme se o compartilhamento está como "Qualquer pessoa com o link" e se o link é de um arquivo (não pasta).',
        403
      );
    }
    response = await fetch(confirmUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'PrintFlow3D-Viewer/1.0'
      }
    });
    if (!response.ok) {
      throw new ProxyError('Falha ao baixar arquivo confirmado do Google Drive.', response.status);
    }
    contentType = response.headers.get('content-type') || '';
    if (contentType.toLowerCase().includes('text/html')) {
      throw new ProxyError(
        'O Google Drive recusou o download direto. Verifique as permissões do arquivo.',
        403
      );
    }
  }

  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > MAX_FILE_BYTES) {
    throw new ProxyError('Arquivo muito grande para pré-visualização (limite de 50 MB).', 413);
  }

  const arrayBuffer = await response.arrayBuffer();
  if (arrayBuffer.byteLength > MAX_FILE_BYTES) {
    throw new ProxyError('Arquivo muito grande para pré-visualização (limite de 50 MB).', 413);
  }

  const disposition = response.headers.get('content-disposition') || '';
  const filename = parseFilenameFromDisposition(disposition) || `${fileId}`;
  const extension =
    getExtensionFromFilename(filename) || detectExtensionFromBuffer(arrayBuffer);

  if (!extension) {
    throw new ProxyError(
      'Este arquivo do Google Drive não está em um formato 3D suportado (.stl, .3mf, .obj ou .glb).',
      415
    );
  }

  return {
    buffer: Buffer.from(arrayBuffer),
    filename,
    extension
  };
}
