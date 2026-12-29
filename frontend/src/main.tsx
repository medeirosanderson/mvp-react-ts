import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import InstalacaoJogo from './componentes/InstalacaoJogo'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <InstalacaoJogo />
  </StrictMode>,
)
