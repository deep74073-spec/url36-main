import { resolve } from 'node:path'
import { globSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const toolPages = Object.fromEntries(
  globSync('tools/*/index.html').map(file => [
    file.replace(/^tools\//, '').replace(/\/index\.html$/, ''),
    resolve(process.cwd(), file)
  ])
)

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'index.html'),
        emiCalculator: resolve(process.cwd(), 'tools/emi-calculator/index.html'),
        ...toolPages
      }
    }
  }
})
