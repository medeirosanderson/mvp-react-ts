import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve, relative } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), {
    name: 'biosdeck-pwa',
    apply: 'build',
    closeBundle() {
      const dist = resolve('dist')
      const arquivos = (pasta: string): string[] => readdirSync(pasta, { withFileTypes: true }).flatMap(item =>
        item.isDirectory() ? arquivos(resolve(pasta, item.name)) : [resolve(pasta, item.name)])
      const todos = arquivos(dist).filter(p => !p.endsWith('sw.js'))
      // Inclui o conteúdo das artes no hash para invalidar também arquivos sem hash no nome.
      const hash = createHash('sha256')
      hash.update(readFileSync(resolve('pwa-worker.js')))
      for (const arquivo of todos.sort()) { hash.update(relative(dist, arquivo)); hash.update(readFileSync(arquivo)) }
      const recursos = todos.map(p => '/' + relative(dist, p).replaceAll('\\', '/')).filter(p =>
        p === '/index.html' || p === '/manifest.webmanifest' || p.startsWith('/assets/') || p.startsWith('/pwa/') || p.startsWith('/cartas/guache-otimizada/') || p.startsWith('/duelo/') || p.startsWith('/icones/') || p.includes('-otimizada.webp') || p.startsWith('/branding/biosdeck-logo-xilogravura-verde-cobre-folhas-verdes.'))
      const revisoes = Object.fromEntries(recursos.map(caminho => [caminho, createHash('sha256').update(readFileSync(resolve(dist, '.' + caminho))).digest('hex')]))
      const worker = readFileSync(resolve('pwa-worker.js'), 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 16)).replace('__RECURSOS__', JSON.stringify(recursos)).replace('__REVISOES__', JSON.stringify(revisoes))
      writeFileSync(resolve(dist, 'sw.js'), worker)
    },
  }],
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
