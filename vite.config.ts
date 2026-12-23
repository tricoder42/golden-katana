import { defineConfig } from 'vite';

// relative paths let the built game run from any folder or static host
export default defineConfig({ base: './', worker: { format: 'es' } });
