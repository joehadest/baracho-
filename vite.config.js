import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import tailwindcss from '@tailwindcss/vite'

// Endereço público, para a imagem de compartilhamento. Na Vercel ele vem pronto;
// em outro servidor, defina SITE_URL no build.
const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL: vercel } = process.env
const site = (SITE_URL ?? (vercel ? `https://${vercel}` : '')).replace(/\/$/, '')

// Numa página só, o CSS (9 KB) cabe melhor dentro do HTML: é uma ida a menos ao servidor
// antes do primeiro quadro. Em 4G lento isso vale meio segundo.
const cssNoHtml = {
  name: 'css-no-html',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, pacote) {
      const html = pacote['index.html']
      if (!html) return
      html.source = String(html.source).replace(/<link rel="stylesheet"[^>]*href="\/(assets\/[^"]+\.css)"[^>]*>/g, (_tag, arquivo) => {
        const css = pacote[arquivo].source
        delete pacote[arquivo]
        return `<style>${css}</style>`
      })
    },
  },
}

export default defineConfig({
  build: { modulePreload: { polyfill: false } },
  plugins: [
    { name: 'site', transformIndexHtml: (html) => html.replaceAll('%SITE%', site) },
    // O HTML sai pronto do build (src/prerender.jsx) e o navegador só o "acorda":
    // texto e layout aparecem antes de qualquer JavaScript.
    preact({
      prerender: {
        enabled: true,
        renderTarget: '#root',
        prerenderScript: fileURLToPath(new URL('./src/prerender.jsx', import.meta.url)),
        previewMiddlewareEnabled: true,
      },
    }),
    tailwindcss(),
    cssNoHtml,
  ],
})
