import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const raiz = fileURLToPath(new URL('../../', import.meta.url))

// No site, a resolução dos desenhos tem um teto que poupa a placa de vídeo do visitante. Para filmar, não precisa.
const nitidez = [
  ['src/cena/palco.js', 'Math.min(devicePixelRatio, grosso ? 1.6 : 1.75)', '4'],
  ['src/lib/pintor.js', 'Math.min(devicePixelRatio, 1.5)', '4'],
]

/** O site em modo de desenvolvimento, com o relógio que anda quadro a quadro (relogio.js). */
export const abrirServidor = async (port) => {
  const relogio = readFileSync(new URL('./relogio.js', import.meta.url), 'utf8')
  const servidor = await createServer({
    root: raiz,
    cacheDir: 'node_modules/.vite-video',
    logLevel: 'warn',
    server: { port, strictPort: true, hmr: false },
    plugins: [{
      name: 'filmagem',
      enforce: 'pre',
      transform(codigo, id) {
        const troca = nitidez.find(([arquivo]) => id.replaceAll('\\', '/').includes(arquivo))
        if (!troca) return
        if (!codigo.includes(troca[1])) throw new Error(`${troca[0]} mudou: atualize a troca de resolução em scripts/video/servidor.mjs`)
        return codigo.replace(troca[1], troca[2])
      },
      transformIndexHtml: {
        order: 'pre',
        handler: (_html, { path }) => (path === '/index.html' ? [{ tag: 'script', children: relogio, injectTo: 'head-prepend' }] : []),
      },
    }],
  })
  await servidor.listen()
  return servidor
}
