// Grava o vídeo de divulgação e a capa, em divulgacao/, quadro a quadro, a partir do próprio site:
//   npm run video                 o vídeo inteiro, com a trilha, e a capa
//   npm run video -- 12 14.5      só um trecho, sem som, para conferir
//   npm run video -- capa         só a capa
// Precisa do Chrome e do ffmpeg. O roteiro e os tempos estão em roteiro.js.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { DURACAO, OBTURADOR, QUADROS } from './roteiro.js'
import { abrirServidor } from './servidor.mjs'
import { gravarTrilha } from './som.mjs'

const [LARGURA, ALTURA] = [1080, 1920]
const JUNTOS = Number(process.env.NAVEGADORES ?? 4) // navegadores ao mesmo tempo
const CORTES = [0, 3.5, 7, 10, 13, 13.7, 14.6, 15.7, 17.6, 20, 22.4, 24.4, 26.2, DURACAO] // trechos gravados em paralelo
const PORTA = 5191
const ABERTO = OBTURADOR / QUADROS // segundos com o obturador aberto em cada quadro
const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((c) => c && existsSync(c))
if (!chrome) throw new Error('Não achei o Chrome. Informe o caminho na variável CHROME.')

const pausa = (ms) => new Promise((r) => setTimeout(r, ms))
const rodar = (comando, args, entrada) => {
  const p = spawn(comando, args, { stdio: [entrada ? 'pipe' : 'ignore', 'ignore', 'pipe'] })
  let erro = ''
  p.stderr.on('data', (d) => { erro = (erro + d).slice(-3000) })
  const fim = new Promise((r, j) => {
    p.on('error', j)
    p.on('close', (c) => (c ? j(new Error(`${comando} parou:\n${erro}`)) : r()))
  })
  return { stdin: p.stdin, fim }
}

/** Abre a página do vídeo numa janela do tamanho dele, com o dobro dos pixels, e devolve como conversar com ela. */
const abrirAba = async (porta) => {
  const perfil = mkdtempSync(path.join(tmpdir(), 'video-'))
  const processo = spawn(chrome, [
    '--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb', '--ignore-gpu-blocklist',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank',
  ], { stdio: 'ignore' })
  const fechar = async () => {
    processo.kill()
    await pausa(400)
    rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
  let alvo
  for (let i = 0; i < 120 && !alvo; i++) {
    alvo = await fetch(`http://127.0.0.1:${porta}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json()).catch(() => pausa(125))
  }
  if (!alvo) { await fechar(); throw new Error('O Chrome não abriu.') }
  const canal = new WebSocket(alvo.webSocketDebuggerUrl)
  await new Promise((r) => { canal.onopen = r })
  const espera = new Map()
  let ultimo = 0
  canal.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    const quem = espera.get(m.id)
    if (!quem) return
    espera.delete(m.id)
    if (m.error) quem.falhar(new Error(`${quem.method}: ${m.error.message}`))
    else quem.pronto(m.result)
  }
  const pedir = (method, params = {}) => new Promise((pronto, falhar) => {
    espera.set(++ultimo, { pronto, falhar, method })
    canal.send(JSON.stringify({ id: ultimo, method, params }))
  })
  const avaliar = async (expression) => {
    const r = await pedir('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  await pedir('Emulation.setDeviceMetricsOverride', { width: LARGURA, height: ALTURA, deviceScaleFactor: 2, mobile: false })
  await pedir('Page.navigate', { url: `http://localhost:${PORTA}/scripts/video/index.html` })
  for (let i = 0; i < 300 && !(await avaliar(`document.title === 'pronto'`).catch(() => false)); i++) await pausa(100)
  return { pedir, avaliar, fechar }
}

// O borrão de movimento é uma média em luz linear, como numa câmera
const linear = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
const FINO = 4096
const tela = Uint8Array.from({ length: FINO + 1 }, (_, i) => { const v = i / FINO; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)) })
/** O quadro como média de várias fotos. */
const media = (fotos) => {
  const soma = new Float32Array(fotos[0].length)
  for (const x of fotos) for (let i = 0; i < x.length; i++) soma[i] += linear[x[i]]
  const pronta = Buffer.allocUnsafe(soma.length)
  for (let i = 0; i < soma.length; i++) pronta[i] = tela[Math.round((soma[i] / fotos.length) * FINO)]
  return pronta
}
/** Dentro da tela do celular a página andou `rolagem` px: cada ponto vira a média do que passou por ele, metade na primeira foto e metade na última. */
const esticar = ([primeira, ultima], rolagem, [x, y, w, h, raio]) => {
  const pronta = Buffer.from(primeira)
  const [a, z] = rolagem > 0 ? [primeira, ultima] : [ultima, primeira]
  const meia = Math.ceil(Math.abs(rolagem) / 2)
  const [sa, sz] = [new Float64Array(ALTURA + 1), new Float64Array(ALTURA + 1)] // somas acumuladas da coluna
  for (let c = Math.ceil(x) + 1; c < Math.floor(x + w) - 1; c++) {
    const fora = Math.max(0, x + raio - c - 0.5, c + 0.5 - (x + w - raio)) // cantos redondos: cada coluna tem o seu começo e o seu fim
    const canto = raio - Math.sqrt(Math.max(0, raio * raio - fora * fora))
    const [topo, base] = [Math.ceil(y + canto) + 1, Math.min(ALTURA, Math.floor(y + h - canto) - 1)]
    for (let k = 0; k < 3; k++) {
      for (let l = topo, i = (topo * LARGURA + c) * 3 + k; l < base; l++, i += LARGURA * 3) { sa[l + 1] = (l > topo ? sa[l] : 0) + linear[a[i]]; sz[l + 1] = (l > topo ? sz[l] : 0) + linear[z[i]] }
      sa[topo] = sz[topo] = 0
      for (let l = topo, i = (topo * LARGURA + c) * 3 + k; l < base; l++, i += LARGURA * 3) {
        const [ate, de] = [Math.min(base, l + meia), Math.max(topo, l - meia)]
        pronta[i] = tela[Math.round(((sa[ate] - sa[l] + sz[l] - sz[de]) / (ate - de)) * FINO)]
      }
    }
  }
  return pronta
}

const gravarTrecho = async (de, ate, arquivo, porta) => {
  const aba = await abrirAba(porta)
  try {
    const [q0, q1] = [Math.round(de * QUADROS), Math.round(ate * QUADROS)]
    await aba.avaliar(`preparar(${q0 / QUADROS}, ${q1 / QUADROS})`)
    const filme = rodar('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${LARGURA}x${ALTURA}`, '-r', String(QUADROS), '-i', '-',
      '-c:v', 'libx264rgb', '-preset', 'ultrafast', '-qp', '0', arquivo], true)
    filme.fim.catch(() => {})
    // no borrão, a média das fotos já alisa as bordas: basta o tamanho do vídeo, que sai bem mais rápido
    const metade = { clip: { x: 0, y: 0, width: LARGURA, height: ALTURA, scale: 0.5 } }
    const fotografar = async (t, uma) => {
      await aba.avaliar(`quadro(${t})`)
      const { data } = await aba.pedir('Page.captureScreenshot', { format: 'jpeg', quality: 97, ...(uma ? {} : metade) })
      return Buffer.from(data, 'base64')
    }
    const revelar = (foto) => sharp(foto).resize(LARGURA, ALTURA, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer()
    let fotos = 0
    let fila = Promise.resolve() // a revelação corre enquanto a próxima foto é tirada
    for (let q = q0; q < q1; q++) {
      const t = q / QUADROS
      const { fotos: n, rolagem, tela: visor } = await aba.avaliar(`amostras(${t})`)
      const poses = []
      for (let i = 0; i < n; i++) poses.push(await fotografar(t + (rolagem ? i : i / n) * ABERTO, n === 1))
      fotos += n
      await fila
      fila = (async () => {
        const imagens = await Promise.all(poses.map(revelar))
        const imagem = n === 1 ? imagens[0] : rolagem ? esticar(imagens, rolagem, visor) : media(imagens)
        if (!filme.stdin.write(imagem)) await new Promise((r) => filme.stdin.once('drain', r))
      })()
    }
    await fila
    filme.stdin.end()
    await filme.fim
    return fotos
  } catch (erro) {
    throw new Error(`o trecho de ${de} a ${ate} s falhou`, { cause: erro })
  } finally {
    await aba.fechar()
  }
}

const gravarCapa = async (arquivo, porta) => {
  const aba = await abrirAba(porta)
  try {
    await aba.avaliar('preparar(3.9, 3.9)')
    await aba.avaliar('capa()')
    const { data } = await aba.pedir('Page.captureScreenshot', { format: 'png' })
    await sharp(Buffer.from(data, 'base64')).resize(LARGURA, ALTURA, { kernel: 'lanczos3' }).removeAlpha().jpeg({ quality: 95 }).toFile(arquivo)
    console.log(arquivo)
  } finally {
    await aba.fechar()
  }
}

const soCapa = process.argv[2] === 'capa'
const [de, ate] = soCapa ? [] : process.argv.slice(2, 4).map(Number)
const inteiro = de === undefined
const pasta = 'divulgacao'
mkdirSync(pasta, { recursive: true })
const oficina = mkdtempSync(path.join(tmpdir(), 'video-trechos-'))

const gravarVideo = async () => {
  const inicio = Date.now()
  const marcas = inteiro ? CORTES : [de, ...CORTES.filter((c) => c > de + 0.4 && c < ate - 0.4), ate]
  const trechos = marcas.slice(1).map((fim, i) => ({ de: marcas[i], ate: fim, arquivo: path.join(oficina, `${String(i).padStart(2, '0')}.mkv`) }))
  const espera = [...trechos]
  let vez = 0
  await Promise.all(Array.from({ length: Math.min(JUNTOS, espera.length) }, async (_, n) => {
    await pausa(n * 500)
    while (espera.length) {
      const x = espera.shift()
      const comeco = Date.now()
      const fotos = await gravarTrecho(x.de, x.ate, x.arquivo, 9600 + vez++)
      console.log(`${x.de} a ${x.ate} s: ${fotos} fotos em ${((Date.now() - comeco) / 1000).toFixed(0)} s`)
    }
  }))

  const lista = path.join(oficina, 'lista.txt')
  writeFileSync(lista, trechos.map((x) => `file '${x.arquivo.replaceAll('\\', '/')}'`).join('\n'))
  const saida = path.join(pasta, inteiro ? 'baracho-site-novo-reels.mp4' : `trecho-${de}-${ate}.mp4`)
  let som = []
  if (inteiro) {
    const trilha = path.join(oficina, 'trilha.wav')
    gravarTrilha(trilha)
    som = ['-i', trilha]
  }
  await rodar('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lista, ...som,
    '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '18M', '-bufsize', '30M', '-profile:v', 'high', '-g', String(QUADROS * 2),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    ...(inteiro ? ['-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-shortest'] : []), '-movflags', '+faststart', saida]).fim
  console.log(saida, `em ${((Date.now() - inicio) / 1000).toFixed(0)} s`)
}

const servidor = await abrirServidor(PORTA)
try {
  if (inteiro) await gravarCapa(path.join(pasta, 'baracho-site-novo-capa.jpg'), 9599)
  if (!soCapa) await gravarVideo()
} catch (erro) {
  console.error(erro)
  process.exitCode = 1
} finally {
  await servidor.close()
  await pausa(300)
  try { rmSync(oficina, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch { /* a pasta temporária fica para o sistema limpar */ }
  process.exit() // se um trecho falhou, os outros não precisam terminar
}
