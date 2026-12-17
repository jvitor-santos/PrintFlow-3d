import { fetchDriveFileBuffer } from './_driveProxy.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Método não permitido.' });
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const fileId = req.query?.id || url.searchParams.get('id') || '';

  try {
    const { buffer, filename, extension } = await fetchDriveFileBuffer(fileId);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('X-File-Extension', extension);
    res.setHeader('X-File-Name', encodeURIComponent(filename));
    res.setHeader('Access-Control-Expose-Headers', 'X-File-Extension, X-File-Name');
    res.status(200).send(buffer);
  } catch (err) {
    const status = err?.statusCode || 500;
    res.status(status).json({
      error: err?.message || 'Erro ao carregar arquivo do Google Drive.'
    });
  }
}
