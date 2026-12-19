import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';

// The built pages go straight into the Spring Boot app (src/main/resources/static), so Build_all.bat
// never needs Node.js. Rebuild only after changing the React code:  cd frontend && npm install && npm run build
export default defineConfig({
  base: './',
  plugins: [
    react(),
    // extra build for old Edge / old Android browsers in school-lab style PCs and cheap phones
    legacy({ targets: ['edge >= 18', 'chrome >= 61', 'android >= 6', 'safari >= 11'] }),
  ],
  build: {
    outDir: '../src/main/resources/static', emptyOutDir: true, chunkSizeWarningLimit: 400,
    // V6.0 game lock: the games' engine file gets a neutral Surya Fish Adda name (no "engine3d" / "three" to see or search for);
    // the server hands it out only to this app's own page (v6/gamelock)
    rollupOptions: { output: { chunkFileNames: (c) => (c.name === 'engine3d' ? 'assets/sfa-play-[hash].js' : 'assets/[name]-[hash].js') } },
  },
  server: { port: 5173, proxy: { '/api': { target: 'http://localhost:8093', changeOrigin: true } } },
});
