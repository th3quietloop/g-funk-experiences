import { createRoot } from 'react-dom/client'
import '@fontsource/anton/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import './base.css'
import './objects/stage.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<App />)
