import { defineConfig } from 'vite';
// Two pages go online: the portfolio (index.html) and the 3D world (world.html).
export default defineConfig({
  build: { target: 'es2022', rollupOptions: { input: { home: 'index.html', world: 'world.html' } }, chunkSizeWarningLimit: 900 },
});
