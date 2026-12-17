const SUPPORTED_3D_EXTENSIONS = ['stl', '3mf', 'obj', 'glb'];

export function isGoogleDriveFolderUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname.includes('drive.google.com') &&
      /\/drive\/(u\/\d+\/)?folders\//i.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

export function extractGoogleDriveFileId(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (!host.includes('drive.google.com') && !host.includes('docs.google.com')) {
      return null;
    }

    // /file/d/FILE_ID/...
    const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch?.[1]) return fileMatch[1];

    // /open?id=FILE_ID or /uc?id=FILE_ID
    const idParam = parsed.searchParams.get('id');
    if (idParam && /^[a-zA-Z0-9_-]{10,120}$/.test(idParam)) {
      return idParam;
    }

    return null;
  } catch {
    return null;
  }
}

export function getDirect3DExtension(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const pathname = parsed.pathname.toLowerCase();
    for (const ext of SUPPORTED_3D_EXTENSIONS) {
      if (pathname.endsWith(`.${ext}`)) return ext;
    }
    return null;
  } catch {
    return null;
  }
}

export function resolveModel3DSource(url) {
  const trimmed = (url || '').trim();
  if (!trimmed) {
    return { kind: 'none' };
  }

  if (isGoogleDriveFolderUrl(trimmed)) {
    return {
      kind: 'drive-folder',
      reason:
        'Links de pasta do Google Drive não podem ser renderizados diretamente. Compartilhe o link direto do arquivo (.stl, .3mf, .obj ou .glb).'
    };
  }

  const driveFileId = extractGoogleDriveFileId(trimmed);
  if (driveFileId) {
    return {
      kind: 'drive-file',
      fileId: driveFileId,
      fetchUrl: `/api/drive-file?id=${encodeURIComponent(driveFileId)}`,
      extension: null
    };
  }

  const directExt = getDirect3DExtension(trimmed);
  if (directExt) {
    return {
      kind: 'direct-3d',
      fetchUrl: trimmed,
      extension: directExt
    };
  }

  return {
    kind: 'external-page',
    reason:
      'Este link aponta para uma página externa. Para renderizar em 3D aqui, use um link de arquivo público do Google Drive ou URL direta (.stl, .3mf, .obj, .glb).'
  };
}

export function getModelUrlHint(url) {
  const src = resolveModel3DSource(url);
  if (src.kind === 'drive-file') {
    return {
      tone: 'success',
      message:
        'Link do Drive detectado: deixe como "Qualquer pessoa com o link" para renderizar em 3D.'
    };
  }
  if (src.kind === 'drive-folder') {
    return {
      tone: 'warning',
      message:
        'Link de pasta do Drive não renderiza em 3D; use o link direto do arquivo (.stl, .3mf, .obj ou .glb).'
    };
  }
  return null;
}
