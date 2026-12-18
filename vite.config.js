import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const pages = [
  'index',
  'latest-jobs',
  'results',
  'admit-card',
  'answer-key',
  'admissions',
  'syllabus',
  'haryana-jobs',
  'up-jobs',
  'rajasthan-jobs',
  'delhi-jobs',
  'bihar-jobs',
  'mp-jobs',
  'all-india-jobs',
  'about-us',
  'contact-us',
  'privacy-policy',
  'disclaimer'
]

const input = Object.fromEntries(
  pages.map(page => [
    page,
    resolve(process.cwd(), page === 'index' ? 'index.html' : `${page}/index.html`)
  ])
)

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: { input }
  }
})
