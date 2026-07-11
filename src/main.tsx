import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerMp3Encoder } from '@mediabunny/mp3-encoder'
import './index.css'
import App from './App.tsx'

// Register MP3 encoder for audio-only export
registerMp3Encoder()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
