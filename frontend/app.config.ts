import { defineConfig } from '@solidjs/start/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  vite: {
    resolve: {
      alias: { '@': path.resolve(__dirname, './src') },
    },
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:3005',
          changeOrigin: true,
          rewrite: (p: string) => p.replace(/^\/api/, ''),
        },
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          // Auto-inject design tokens into every .module.scss
          additionalData: `
            @use "@/styles/variables" as *;
            @use "@/styles/maps" as *;
            @use "@/styles/mixins" as *;
          `,
        },
      },
    },
  },
});
