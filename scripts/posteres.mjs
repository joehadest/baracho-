// Fotografa a cena do topo para as imagens paradas de public/cena: a linha descoberta, que segura o lugar da cena
// enquanto ela carrega, e a linha pronta. Sem WebGL ou JavaScript, são elas que ficam.
// Fotografa também a abertura do site para public/og.jpg, a imagem que aparece quando alguém compartilha o endereço.
// Mudou a cena, a câmera ou o título? Refaça as fotos, com `npm run dev` aberto em outro terminal:
//   npm run posteres [pasta de saída]
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

const destino = process.argv[2] ?? 'public/cena'
const site = process.env.DEV_URL ?? 'http://localhost:5173'
const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((c) => c && existsSync(c))
if (!chrome) throw new Error('Não achei o Chrome. Informe o caminho na variável CHROME.')

const formatos = [['', 2340, 1000, ''], ['-alta', 1170, 1300, '&alta']] // tela deitada e em pé
const tomadas = [['espera', 's=0', 48], ['pronta', 's=4', 70]]

// no compartilhamento, a abertura aparece na câmera térmica, sem botões e com a letra maior
const COMPARTILHA = `
  .cabecalho :is(nav, .cabecalho-pedir, .cabecalho-menu), .olho, .visor, .cap-abertura .acoes { visibility: hidden !important; }
  .cabecalho { height: 7.4rem !important; }
  .logo svg { width: 3.4rem !important; height: 4.2rem !important; }
  .cap-abertura { padding-bottom: 3.2rem !important; gap: 1.3rem !important; }
  .cap-abertura h1 { font-size: 4.9rem !important; }
  .cap-abertura p { font-size: 1.75rem !important; font-weight: 520; max-width: none !important; }`

const PORTA = 9555
const perfil = mkdtempSync(path.join(tmpdir(), 'posteres-'))
const processo = spawn(chrome, ['--headless=new', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' })
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))

try {
  let aba
  for (let i = 0; i < 80 && !aba; i++) {
    aba = await fetch(`http://127.0.0.1:${PORTA}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json()).catch(() => pausa(125))
  }
  if (!aba) throw new Error('O Chrome não abriu.')
  const canal = new WebSocket(aba.webSocketDebuggerUrl)
  await new Promise((r) => { canal.onopen = r })
  let ultimo = 0
  const pedir = (method, params) => new Promise((resolve, reject) => {
    const id = ++ultimo
    const ouvir = ({ data }) => {
      const m = JSON.parse(data)
      if (m.id !== id) return
      canal.removeEventListener('message', ouvir)
      if (m.error) reject(new Error(`${method}: ${m.error.message}`))
      else resolve(m.result)
    }
    canal.addEventListener('message', ouvir)
    canal.send(JSON.stringify({ id, method, params }))
  })

  const avaliar = async (expression) => (await pedir('Runtime.evaluate', { expression })).result.value
  const abrir = async (endereco, width, height, pronta) => {
    await pedir('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    await pedir('Page.navigate', { url: site + endereco })
    for (let i = 0; i < 100; i++) {
      await pausa(100)
      if (await avaliar(pronta)) return
    }
    throw new Error(`A cena não abriu em ${site}. O npm run dev está rodando?`)
  }
  const fotografar = async (saida, revelar) => {
    const { data } = await pedir('Page.captureScreenshot', { format: 'png' })
    await revelar(sharp(Buffer.from(data, 'base64'))).toFile(saida)
    console.log(saida, `${Math.round(statSync(saida).size / 1024)} KB`)
  }

  for (const [nome, consulta, quality] of tomadas) {
    for (const [sufixo, width, height, alta] of formatos) {
      await abrir(`/scripts/posteres.html?${consulta}${alta}`, width, height, `document.title === 'pronto'`)
      await fotografar(path.join(destino, `${nome}${sufixo}.webp`), (foto) => foto.webp({ quality, effort: 6, smartSubsample: true }))
    }
  }

  await abrir('/', 1200, 630, `!!document.querySelector('.linha')?.dataset.cena`)
  await avaliar(`document.head.append(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(COMPARTILHA)} })); document.querySelector('.olho').click()`)
  await pausa(3500) // o nome dilata e a câmera térmica desce
  await fotografar(process.argv[2] ? path.join(destino, 'og.jpg') : 'public/og.jpg', (foto) => foto.jpeg({ quality: 86, mozjpeg: true }))
} finally {
  processo.kill()
  await pausa(500)
  rmSync(perfil, { recursive: true, force: true })
}
