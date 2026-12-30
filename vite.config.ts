import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

/** Writes a service worker that precaches the app, so it installs and works offline. */
function serviceWorker(): Plugin {
  return {
    name: 'bunkon-sw',
    apply: 'build',
    closeBundle() {
      const files = (readdirSync('dist', { recursive: true, withFileTypes: true }))
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => `${f.parentPath}/${f.name}`.replace(/^.*?dist\//, ''))
      const shell = files.filter((f) => !f.startsWith('ocr/'))
      const version = Date.now().toString(36)
      writeFileSync('dist/sw.js', readFileSync('scripts/sw.js', 'utf8').replace('__VERSION__', version).replace('__SHELL__', JSON.stringify(['./', ...shell])))
    },
  }
}

export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  const app = mode === 'app' // bundled inside the Android / iOS shell: no PWA or service worker
  return {
    base: './',
    define: { __PWA__: JSON.stringify(!single && mode === 'production') },
    plugins: [
      react(),
      tailwind(),
      ...(single ? [viteSingleFile()] : []),
      ...(single || app ? [{ name: 'strip-pwa', transformIndexHtml: (h: string) => h.replace(/<!--pwa-->[\s\S]*<!--\/pwa-->/, '') }] : [serviceWorker()]),
    ],
    publicDir: single ? false : 'public',
    build: { outDir: single ? 'dist-single' : app ? 'dist-app' : 'dist', assetsInlineLimit: single ? 100_000_000 : 4096 },
  }
})
