import fs from 'fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

const WAYFARER_RUNTIME_SCRIPTS = [
  'built-in-items.js',
  'career-data.js',
  'trait-data.js',
  'skills-data.js',
  'ship-data.js',
  'world-rules.js',
  'phase-b-rules.js',
  'phase-c-rules.js',
  'campaign-store.js',
  'ship-builder.js',
  'app.js',
  'jump-rules.js',
  'jump-view.js',
  'world-trade-ui.js',
  'phase-b-ui.js',
  'phase-c-ui.js',
  'campaign-ui.js',
  'themes.js',
];

function copyWayfarerRuntimePlugin(): Plugin {
  let outDir = 'dist';
  let rootDir = __dirname;

  return {
    name: 'wayfarer-runtime-scripts',
    configResolved(config) {
      outDir = config.build.outDir;
      rootDir = config.root;
    },
    writeBundle() {
      const resolvedOutDir = path.isAbsolute(outDir) ? outDir : path.resolve(rootDir, outDir);
      fs.mkdirSync(resolvedOutDir, {recursive: true});
      for (const fileName of WAYFARER_RUNTIME_SCRIPTS) {
        const srcPath = path.resolve(rootDir, fileName);
        const destPath = path.resolve(resolvedOutDir, fileName);
        if (fs.existsSync(srcPath)) {
          fs.copyFileSync(srcPath, destPath);
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [react(), tailwindcss(), copyWayfarerRuntimePlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
