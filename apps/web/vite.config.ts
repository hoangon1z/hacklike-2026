import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const target = 'http://127.0.0.1:4000';
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {target, changeOrigin:true},
      '^/blog(?:/[a-z0-9-]+|-sitemap\\.xml)?(?:\\?.*)?$': {
        target, changeOrigin:true, rewrite:path=>'/api/public-content'+path,
      },
    },
  },
});
