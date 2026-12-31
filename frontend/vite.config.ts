import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
const proxy = { '/api': process.env.STOCKFLOW_API || 'http://127.0.0.1:3000' };
export default defineConfig({ plugins: [react(), tailwindcss()], server: { proxy }, preview: { proxy } });
