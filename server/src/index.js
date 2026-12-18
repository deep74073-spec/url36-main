import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import searchRouter from './routes/search.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || process.env.API_PORT || 5000
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distPath = path.resolve(__dirname, '../../dist')

app.use(helmet({ contentSecurityPolicy: false }))

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean)

app.use(cors({ origin: allowedOrigins }))
app.use(express.json({ limit: '1mb' }))

app.use('/api/search', searchRouter)

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    platform: 'URL36',
    message: 'URL36 Government Jobs Portal API is running'
  })
})

app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  })
})

app.use(express.static(distPath))

app.use((req, res) => {
  res.status(404).send('404 - Page not found')
})

app.use((err, req, res, _next) => {
  console.error(err)
  res.status(500).send('Internal server error')
})

app.listen(PORT, '0.0.0.0', () => {
  console.log(`URL36 website and API running on port ${PORT}`)
})
