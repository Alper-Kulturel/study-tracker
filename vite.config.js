import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Railway serves at "/", GitHub Pages needs "/study-tracker/".
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE || '/'
});
