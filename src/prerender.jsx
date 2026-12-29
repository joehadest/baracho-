import { renderToString } from 'preact-render-to-string'
import App from './App'

// Chamado pelo build (ver vite.config.js). Nunca vai para o navegador.
export const prerender = async () => ({ html: renderToString(<App />) })
