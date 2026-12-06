import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // host: true also listens on the local network, so phones and tablets can open the dev server.
  server: { port: 5173, strictPort: true, host: true },
});
