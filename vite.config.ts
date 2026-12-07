import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    // Only the agent route is proxied; /api/n-capsule.json stays a static file.
    proxy: { '/api/tutor': 'http://127.0.0.1:8787' },
  },
});
