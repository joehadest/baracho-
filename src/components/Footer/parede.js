import { criarPintor } from '../../lib/pintor'

/**
 * A parede do rodapé. Duas camadas de calor na mesma grade: a chapa esfria em pouco mais de um
 * segundo; o nome, que é a parte isolada, guarda o calor por muito mais tempo. O cursor ou o dedo
 * esquenta as duas. A simulação roda na CPU em passo único e o sombreador amostra ruído em textura.
 */
const CELULA = 11 // px de tela por célula

const F = `
uniform vec2 uTela;
uniform vec4 uMarca;   // x, y, largura e altura do nome, em px do canvas, a partir do topo
uniform float uTempo, uPx;
uniform sampler2D uCalor, uLetra, uRuido;

float turb(vec2 p) {
  vec2 uv = p * (1. / 256.);
  return texture(uRuido, uv).r * .62 + texture(uRuido, uv * 2.13 + vec2(.37, .19)).r * .38;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uTela.y - gl_FragCoord.y);
  vec2 q = (p - uMarca.xy) / uMarca.zw;
  float letra = (q.x >= 0. && q.x <= 1. && q.y >= 0. && q.y <= 1.) ? texture(uLetra, q).r : 0.;
  vec2 h = texture(uCalor, p / uTela).rg;

  float valor = 0.;
  if (letra < .996) {
    // chapas da parede: cada uma reflete um pouco diferente, com a junta entre elas
    float x = p.x / (uPx * 236.), chapa = floor(x);
    float junta = smoothstep(2.2, .6, abs(fract(x + .5) - .5) * 236.);
    valor = h.r + (acaso(vec2(chapa, 3.)) - .5) * .022 + junta * .03 + (turb(p / uPx * vec2(.004, .0016) + chapa) - .5) * .045;
  }
  if (letra > .004) {
    float nome = h.g + (turb(p / uPx * .022 + vec2(-uTempo * .10, uTempo * .03)) - .5) * .10 * h.g;
    valor = letra > .996 ? nome : mix(valor, nome, letra);
  }
  cor = vec4(termica(valor + (acaso(vec2(gl_FragCoord.x, 7.)) - .5) * .006, uTempo), 1.);
}`

export const criarParede = async (canvas, marca) => {
  let gw, gh, parede, parede2, letra, letra2, dentro, repouso, ao, envio // ao: posição ao longo do nome, 0 a 1
  let frente = -1 // vapor atravessando o nome na chegada: -1 esperando, 0 a 1 passando
  let retangulo
  const caminho = new Path2D(marca.firstElementChild.getAttribute('d'))

  const medir = () => {
    const c = canvas.getBoundingClientRect()
    const m = marca.getBoundingClientRect()
    // no celular o nome está em pé: lê-se de baixo para cima
    retangulo = { x: m.left - c.left, y: m.top - c.top, w: m.width, h: m.height, total: c.width, alto: c.height, emPe: m.height > m.width }
  }

  /** Desenha o nome num canvas auxiliar de w × h. `sx` e `sy`: pixels do auxiliar por px da tela. */
  const desenharMarca = (w, h, sx, sy, x, y) => {
    const aux = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const ctx = aux.getContext('2d')
    ctx.scale(sx, sy)
    ctx.translate(x, y)
    if (retangulo.emPe) {
      ctx.translate(0, retangulo.h)
      ctx.rotate(-Math.PI / 2)
    }
    const s = (retangulo.emPe ? retangulo.h : retangulo.w) / 1000
    ctx.scale(s, s)
    ctx.fillStyle = '#fff'
    ctx.fill(caminho)
    return aux
  }

  const montar = (gl, escala) => {
    medir()
    const { x, y, w, h, total, alto } = retangulo
    const ngw = Math.ceil(total / CELULA)
    const ngh = Math.ceil(alto / CELULA)
    if (!parede || ngw !== gw || ngh !== gh) {
      gw = ngw
      gh = ngh
      const [cx, cy] = [gw / total, gh / alto]
      const grade = desenharMarca(gw, gh, cx, cy, x, y)
      const px = grade.getContext('2d').getImageData(0, 0, gw, gh).data
      const n = gw * gh
      ;[parede, parede2, letra, letra2, dentro, repouso, ao] = Array.from({ length: 7 }, () => new Float32Array(n))
      envio = new Uint8Array(n * 2)
      for (let i = 0; i < n; i++) {
        ao[i] = retangulo.emPe ? 1 - (Math.floor(i / gw) / cy - y) / h : ((i % gw) / cx - x) / w
        const k = Math.min(1, Math.max(0, ao[i]))
        dentro[i] = px[i * 4 + 3] / 255
        repouso[i] = 0.62 - 0.3 * k // o nome esfria ao longo da linha
        parede[i] = 0.08
        letra[i] = frente < 0 ? 0.13 : repouso[i]
      }
      gl.activeTexture(gl.TEXTURE1)
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gw, gh, 0, gl.RG, gl.UNSIGNED_BYTE, null)
    }

    const [mw, mh] = [Math.max(1, Math.round(w * escala)), Math.max(1, Math.round(h * escala))]
    const nitida = desenharMarca(mw, mh, escala, escala, 0, 0)
    gl.activeTexture(gl.TEXTURE2)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, nitida)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  }

  /** Um passo adaptativo de difusão + resfriamento nas duas camadas, sem pulos de quadro. */
  const simular = (d) => {
    const kp = Math.min(0.22, 12 * d)
    const kl = Math.min(0.18, 3 * d)
    const fp = 1 - Math.exp(-d / 1.25)
    const fl = 1 - Math.exp(-d / 7)
    const fc = 1 - Math.exp(-d * 3)
    const passando = frente >= 0 && frente < 1
    let faixaA = 0
    if (passando) {
      frente = Math.min(1, frente + d / 2.1)
      faixaA = frente - 0.045
    }
    const gwm1 = gw - 1
    const ghm1 = gh - 1
    const pSrc = parede, pDst = parede2
    const lSrc = letra, lDst = letra2

    for (let y = 0; y < gh; y++) {
      const row = y * gw
      const up = y ? -gw : 0
      const dn = y < ghm1 ? gw : 0
      for (let x = 0; x < gw; x++) {
        const i = row + x
        const lt = x ? i - 1 : i
        const rt = x < gwm1 ? i + 1 : i

        const pc = pSrc[i]
        let p = pc + kp * (pSrc[lt] + pSrc[rt] + pSrc[i + up] + pSrc[i + dn] - 4 * pc)
        const lc = lSrc[i]
        let l = lc + kl * (lSrc[lt] + lSrc[rt] + lSrc[i + up] + lSrc[i + dn] - 4 * lc)

        const vaz = l - 0.3 - p
        p += (0.08 - p) * fp + (vaz > 0 ? dentro[i] * vaz * fc : 0)

        const rep = repouso[i]
        if (frente >= 1 || l > rep) l += (rep - l) * fl
        if (passando) {
          const a = ao[i]
          if (a >= faixaA && a <= frente) {
            const t = (a - faixaA) / 0.045
            const pico = 0.86 + 0.14 * (t * (2 - t))
            if (pico > l) l += (pico - l) * Math.min(1, d * 24)
          }
        }
        pDst[i] = p
        lDst[i] = l
      }
    }
    parede = pDst; parede2 = pSrc
    letra = lDst; letra2 = lSrc
  }

  const fila = []
  let ultimo = null
  const aplicarToques = () => {
    if (!fila.length || !parede) return
    const c = canvas.getBoundingClientRect()
    const sx = gw / c.width, sy = gh / c.height
    for (let t = 0; t < fila.length; t++) {
      const pt = fila[t]
      if (!pt) { ultimo = null; continue }
      const x = (pt[0] - c.left) * sx
      const y = (pt[1] - c.top) * sy
      const x0 = ultimo ? ultimo[0] : x
      const y0 = ultimo ? ultimo[1] : y
      ultimo = [x, y]
      const n = Math.max(1, Math.min(24, Math.ceil(Math.hypot(x - x0, y - y0) / 1.5)))
      for (let k = 1; k <= n; k++) {
        const px = x0 + ((x - x0) * k) / n
        const py = y0 + ((y - y0) * k) / n
        const j0 = Math.max(0, Math.floor(py - 6)), j1 = Math.min(gh, Math.ceil(py + 7))
        const i0 = Math.max(0, Math.floor(px - 6)), i1 = Math.min(gw, Math.ceil(px + 7))
        for (let j = j0; j < j1; j++) {
          const dy = j + 0.5 - py, dy2 = dy * dy, row = j * gw
          for (let i = i0; i < i1; i++) {
            const dx = i + 0.5 - px, d2 = dx * dx + dy2
            if (d2 >= 42) continue
            const g = Math.exp(-d2 / 9)
            const at = row + i
            const np = parede[at] + g * 0.2
            const nl = letra[at] + g * 0.34
            parede[at] = np > 0.92 ? 0.92 : np
            letra[at] = nl > 1 ? 1 : nl
          }
        }
      }
    }
    fila.length = 0
  }

  const pintor = await criarPintor(canvas, F, ({ gl, u, w, h, escala, mudou, dt, tempo, calmo }) => {
    if (calmo) frente = 1
    if (mudou || !parede) {
      montar(gl, escala)
      gl.uniform2f(u.uTela, w, h)
      gl.uniform1f(u.uPx, escala)
      gl.uniform4f(u.uMarca, ...['x', 'y', 'w', 'h'].map((k) => retangulo[k] * escala))
    }
    aplicarToques()
    if (calmo) for (let i = 0; i < 40; i++) simular(1 / 60)
    else {
      const sub = dt > 1 / 52 ? 2 : 1
      const d = dt / sub
      for (let s = 0; s < sub; s++) simular(d)
    }
    const n = parede.length
    for (let i = 0; i < n; i++) {
      const p = parede[i]
      const l = letra[i]
      envio[2 * i] = p <= 0 ? 0 : p >= 1 ? 255 : (p * 255 + 0.5) | 0
      envio[2 * i + 1] = l <= 0 ? 0 : l >= 1 ? 255 : (l * 255 + 0.5) | 0
    }
    gl.activeTexture(gl.TEXTURE1)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gw, gh, gl.RG, gl.UNSIGNED_BYTE, envio)
    gl.uniform1f(u.uTempo, tempo)
    return 0
  })
  if (!pintor) return null
  pintor.textura('uCalor', 1)
  pintor.textura('uLetra', 2)
  pintor.textura('uRuido', 3)
  {
    // textura de ruído repetível: a placa de vídeo faz a interpolação bilinear no lugar de 24 hashes por pixel
    const { gl } = pintor
    const ruido = new Uint8Array(256 * 256)
    let s = 1337
    for (let i = 0; i < ruido.length; i++) {
      s = (s * 1664525 + 1013904223) >>> 0
      ruido[i] = s >>> 24
    }
    gl.activeTexture(gl.TEXTURE3)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, ruido)
  }

  // o vapor passa pelo nome na primeira vez em que ele aparece
  const io = new IntersectionObserver(([x]) => {
    if (!x.isIntersecting) return
    io.disconnect()
    if (frente < 0) frente = 0
  }, { threshold: 0.6 })
  io.observe(marca)

  const agendar = (cx, cy) => { fila.push([cx, cy]); pintor.pedir() }
  const alvo = canvas.parentElement
  const opcoes = { passive: true, signal: pintor.signal }
  alvo.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') agendar(e.clientX, e.clientY) }, opcoes)
  alvo.addEventListener('pointerleave', () => { fila.push(null) }, opcoes)
  // no toque, pointermove para quando a página começa a rolar; touchmove continua
  for (const tipo of ['touchstart', 'touchmove']) {
    alvo.addEventListener(tipo, (e) => {
      if (tipo === 'touchstart') fila.push(null)
      agendar(e.touches[0].clientX, e.touches[0].clientY)
    }, opcoes)
  }

  return { destruir: () => { io.disconnect(); pintor.destruir() } }
}
