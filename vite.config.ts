import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the build works from any sub-path (e.g. GitHub Pages /guitar-fretboard/).
export default defineConfig({
  base: './',
  plugins: [react()],
  // Reachable from other devices, including over Tailscale MagicDNS (*.ts.net).
  server: { host: true, allowedHosts: ['.ts.net'] },
  preview: { host: true, allowedHosts: ['.ts.net'] },
});
