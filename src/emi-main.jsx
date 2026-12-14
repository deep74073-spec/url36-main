import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import EmiCalculatorPage from './EmiCalculatorPage.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <EmiCalculatorPage />
  </StrictMode>
)
