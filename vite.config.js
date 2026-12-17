import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fetchDriveFileBuffer } from './api/_driveProxy.js';

function driveProxyDevPlugin() {
  return {
    name: 'drive-proxy-dev',
    configureServer(server) {
      server.middlewares.use('/api/drive-file', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Método não permitido.' }));
          return;
        }
        try {
          const parsed = new URL(req.url, 'http://localhost');
          const fileId = parsed.searchParams.get('id') || '';
          const { buffer, filename, extension } = await fetchDriveFileBuffer(fileId);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/octet-stream');
          res.setHeader('X-File-Extension', extension);
          res.setHeader('X-File-Name', encodeURIComponent(filename));
          res.setHeader('Access-Control-Expose-Headers', 'X-File-Extension, X-File-Name');
          res.end(buffer);
        } catch (err) {
          res.statusCode = err?.statusCode || 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err?.message || 'Erro ao carregar arquivo do Google Drive.'
            })
          );
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    driveProxyDevPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'PrintFlow 3D',
        short_name: 'PrintFlow 3D',
        description: 'Gestão de estúdio de impressão 3D, produção, custos e relatórios.',
        theme_color: '#18181B',
        background_color: '#FAFAFA',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ]
});
