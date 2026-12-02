import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const fromRoot = (relativePath: string) => fileURLToPath(new URL(relativePath, import.meta.url));

export default defineConfig({
  envDir: fromRoot('../../'),
  plugins: [react()],
  resolve: {
    alias: {
      '@app': fromRoot('./src/app'),
      '@components': fromRoot('./src/components'),
      '@config': fromRoot('./src/config'),
      '@constants': fromRoot('./src/constants'),
      '@modules': fromRoot('./src/modules'),
      '@pages': fromRoot('./src/pages'),
      '@services': fromRoot('./src/services'),
      '@styles': fromRoot('./src/styles'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
});
