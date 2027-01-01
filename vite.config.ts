import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base './' : chemins relatifs, indispensable pour GitHub Pages en sous-dossier.
export default defineConfig({ base: './', plugins: [react(), tailwindcss()] });
