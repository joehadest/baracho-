import { criarPintor } from '../../lib/pintor'

/**
 * A parede do rodapé. Duas camadas de calor na mesma grade: a chapa esfria em pouco mais de um
 * segundo; o nome, que é a parte isolada, guarda o calor por muito mais tempo. O cursor ou o dedo
 * esquenta as duas. A simulação roda na CPU (cerca de 8 mil células) e o sombreador só colore.
 */
const CELULA = 11 // px de tela por célula

const F = `
uniform vec2 uTela;
uniform vec4 uMarca;   // x, y, largura e altura do nome, em px do canvas, a partir do topo
uniform float uTempo, uPx;
uniform sampler2D uCalor, uLetra;
void main() {
  vec2 p = vec2(gl_FragCoord.x, uTela.y - gl_FragCoord.y);
  vec2 q = (p - uMarca.xy) / uMarca.zw;
  vec2 dentro = step(vec2(0.), q) * step(q, vec2(1.));
  float letra = texture(uLetra, q).r * dentro.x * dentro.y;
  vec2 h = texture(uCalor, p / uTela).rg;

  // chapas da parede: cada uma reflete um pouco diferente, com a junta entre elas
  float x = p.x / (uPx * 236.), chapa = floor(x);
  float junta = smoothstep(2.2, .6, abs(fract(x + .5) - .5) * 236.);
  float parede = h.r + (acaso(vec2(chapa, 3.)) - .5) * .022 + junta * .03 + (turbulento(p / uPx * vec2(.004, .0016) + chapa) - .5) * .045;

  float nome = h.g + (turbulento(p / uPx * .022 + vec2(-uTempo * .10, uTempo * .03)) - .5) * .10 * h.g;
  cor = vec4(termica(mix(parede, nome, letra) + (acaso(vec2(gl_FragCoord.x, 7.)) - .5) * .006, uTempo), 1.);
}`

export const criarParede = async (canvas, marca) => {
  let gw, gh, parede, letra, dentro, repouso, ao, troca, envio // ao: posição ao longo do nome, 0 a 1
  let frente = -1 // vapor atravessando o nome na chegada: -1 esperando, 0 a 1 passando
  let resto = 0
  let retangulo

  const medir = () => {
    const c = canvas.getBoundingClientRect()
    const m = marca.getBoundingClientRect()
    // no celular o nome está em pé: lê-se de baixo para cima
    retangulo = { x: m.left - c.left, y: m.top - c.top, w: m.width, h: m.height, total: c.width, alto: c.height, emPe: m.height > m.width }
  }

  /** Desenha o nome num canvas auxiliar de w × h. `sx` e `sy`: pixels do auxiliar por px da tela. */
  const estampar = (w, h, sx, sy, x, y) => {
    const aux = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const ctx = aux.getContext('2d', { willReadFrequently: true })
    ctx.scale(sx, sy)
    ctx.translate(x, y)
    if (retangulo.emPe) {
      ctx.translate(0, retangulo.h)
      ctx.rotate(-Math.PI / 2)
    }
    const s = (retangulo.emPe ? retangulo.h : retangulo.w) / 1000
    ctx.scale(s, s)
    ctx.fill(new Path2D(marca.firstElementChild.getAttribute('d')))
    return ctx.getImageData(0, 0, w, h).data
  }

  const montar = (gl, escala) => {
    medir()
    const { x, y, w, h, total, alto } = retangulo
    gw = Math.ceil(total / CELULA)
    gh = Math.ceil(alto / CELULA)
    const [cx, cy] = [gw / total, gh / alto]
    const px = estampar(gw, gh, cx, cy, x, y)
    ;[parede, letra, dentro, repouso, ao, troca] = Array.from({ length: 6 }, () => new Float32Array(gw * gh))
    envio = new Float32Array(gw * gh * 2)
    for (let i = 0; i < parede.length; i++) {
      ao[i] = retangulo.emPe ? 1 - (Math.floor(i / gw) / cy - y) / h : ((i % gw) / cx - x) / w
      const k = Math.min(1, Math.max(0, ao[i]))
      dentro[i] = px[i * 4 + 3] / 255
      repouso[i] = 0.62 - 0.3 * k // o nome esfria ao longo da linha
      parede[i] = 0.08
      letra[i] = frente < 0 ? 0.13 : repouso[i]
    }
    gl.activeTexture(gl.TEXTURE1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, gw, gh, 0, gl.RG, gl.FLOAT, null)

    const [mw, mh] = [Math.round(w * escala), Math.round(h * escala)]
    const nitida = estampar(mw, mh, escala, escala, 0, 0)
    const r = new Uint8Array(mw * mh)
    for (let i = 0; i < r.length; i++) r[i] = nitida[i * 4 + 3]
    gl.activeTexture(gl.TEXTURE2)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, mw, mh, 0, gl.RED, gl.UNSIGNED_BYTE, r)
  }

  const espalhar = (campo, k) => {
    for (let y = 0; y < gh; y++) {
      const [cima, baixo] = [y ? -gw : 0, y < gh - 1 ? gw : 0]
      for (let x = 0; x < gw; x++) {
        const i = y * gw + x
        const c = campo[i]
        troca[i] = c + k * (campo[x ? i - 1 : i] + campo[x < gw - 1 ? i + 1 : i] + campo[i + cima] + campo[i + baixo] - 4 * c)
      }
    }
    campo.set(troca)
  }

  const passo = 1 / 60
  const simular = () => {
    espalhar(parede, 0.2)
    espalhar(letra, 0.05)
    const [fp, fl] = [passo / 1.25, passo / 7]
    for (let i = 0; i < parede.length; i++) {
      const p = parede[i]
      parede[i] = p + (0.08 - p) * fp + dentro[i] * Math.max(0, letra[i] - 0.3 - p) * 0.05
      if (frente >= 1 || letra[i] > repouso[i]) letra[i] += (repouso[i] - letra[i]) * fl
    }
    if (frente >= 0 && frente < 1) {
      const antes = frente - 0.012
      frente = Math.min(1, frente + passo / 2.1)
      for (let i = 0; i < ao.length; i++) if (ao[i] >= antes && ao[i] <= frente) letra[i] = 0.88 + Math.random() * 0.12
    }
  }

  const pintor = await criarPintor(canvas, F, ({ gl, u, w, h, escala, mudou, dt, tempo, calmo }) => {
    if (calmo) frente = 1
    if (mudou || !parede) {
      montar(gl, escala)
      gl.uniform2f(u.uTela, w, h)
      gl.uniform1f(u.uPx, escala)
      gl.uniform4f(u.uMarca, ...['x', 'y', 'w', 'h'].map((k) => retangulo[k] * escala))
      if (frente > 0) frente = 1
    }
    if (calmo) for (let i = 0; i < 40; i++) simular()
    for (resto = Math.min(resto + dt, 0.05); resto >= passo; resto -= passo) simular()
    for (let i = 0; i < parede.length; i++) {
      envio[2 * i] = parede[i]
      envio[2 * i + 1] = letra[i]
    }
    gl.activeTexture(gl.TEXTURE1)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gw, gh, gl.RG, gl.FLOAT, envio)
    gl.uniform1f(u.uTempo, tempo)
    return 0
  })
  if (!pintor) return null
  pintor.textura('uCalor', 1)
  pintor.textura('uLetra', 2)

  // o vapor passa pelo nome na primeira vez em que ele aparece
  const io = new IntersectionObserver(([x]) => {
    if (!x.isIntersecting) return
    io.disconnect()
    if (frente < 0) frente = 0
  }, { threshold: 0.6 })
  io.observe(marca)

  let ultimo = null
  const tocar = (cx, cy) => {
    if (!parede) return
    const c = canvas.getBoundingClientRect()
    const [x, y] = [((cx - c.left) / c.width) * gw, ((cy - c.top) / c.height) * gh]
    const [x0, y0] = ultimo ?? [x, y]
    ultimo = [x, y]
    const n = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0) / 1.5))
    for (let k = 1; k <= n; k++) {
      const [px, py] = [x0 + ((x - x0) * k) / n, y0 + ((y - y0) * k) / n]
      for (let j = Math.max(0, Math.floor(py - 7)); j < Math.min(gh, py + 8); j++) {
        for (let i = Math.max(0, Math.floor(px - 7)); i < Math.min(gw, px + 8); i++) {
          const g = Math.exp(-((i + 0.5 - px) ** 2 + (j + 0.5 - py) ** 2) / 9)
          const at = j * gw + i
          parede[at] = Math.min(0.92, parede[at] + g * 0.2)
          letra[at] = Math.min(1, letra[at] + g * 0.34)
        }
      }
    }
    pintor.pedir()
  }
  const alvo = canvas.parentElement
  const opcoes = { passive: true, signal: pintor.signal }
  alvo.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') tocar(e.clientX, e.clientY) }, opcoes)
  alvo.addEventListener('pointerleave', () => { ultimo = null }, opcoes)
  // no toque, pointermove para quando a página começa a rolar; touchmove continua
  for (const tipo of ['touchstart', 'touchmove']) {
    alvo.addEventListener(tipo, (e) => {
      if (tipo === 'touchstart') ultimo = null
      tocar(e.touches[0].clientX, e.touches[0].clientY)
    }, opcoes)
  }

  return { destruir: () => { io.disconnect(); pintor.destruir() } }
}
