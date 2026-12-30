import { abrir, compilar, esperar } from './gl'
import { paleta } from './termico'

const V = `#version 300 es
out vec2 vTela;
void main() { vTela = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(vTela, 0., 1.); }`

const COMUM = `#version 300 es
precision highp float;
in vec2 vTela;
uniform sampler2D uEscala;
out vec4 cor;
float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y);
}
float turbulento(vec2 p) { return ruido(p) * .55 + ruido(p * 2.1 + 9.) * .3 + ruido(p * 4.3 + 23.) * .15; }
// t de 0 a 1; o grão imita o sensor da câmera
vec3 termica(float t, float tempo) {
  vec3 c = texture(uEscala, vec2(clamp(t, 0., 1.) * .996 + .002, .5)).rgb;
  return c + (acaso(gl_FragCoord.xy + fract(tempo) * 61.) - .5) * .028;
}
`

/**
 * Um canvas pintado por um fragment shader, com a escala térmica já ligada em `uEscala`.
 * `quadro` ajusta os uniforms e diz quando quer o próximo: 0 (já), um tempo em ms ou nada (parar).
 * Fora da tela ou com a aba oculta, nada roda.
 */
export const criarPintor = async (canvas, fragmento, quadro) => {
  const gl = abrir(canvas)
  if (!gl) return null
  const [{ p, u }] = await esperar(gl, [compilar(gl, V, COMUM + fragmento)])
  gl.useProgram(p)
  gl.bindVertexArray(gl.createVertexArray())

  const textura = (nome, unidade) => {
    gl.activeTexture(gl.TEXTURE0 + unidade)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    gl.uniform1i(u[nome], unidade)
  }
  textura('uEscala', 0)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, paleta())

  const preferencia = matchMedia('(prefers-reduced-motion: reduce)')
  const fim = new AbortController()
  let emTela = false
  let raf = 0
  let espera = 0
  let antes = 0
  let fator = 1
  let tempos = []
  let vigiando = true

  const vigiar = (dt) => {
    if (!vigiando || dt <= 0) return
    if (tempos.push(dt) < 24) return
    const tipico = tempos.sort((a, b) => a - b)[tempos.length >> 1]
    tempos = []
    if (tipico < 0.022) return
    if (fator > 0.65) fator = Math.max(0.65, +(fator * 0.8).toFixed(2))
    else vigiando = false
  }

  const desenhar = (agora) => {
    raf = 0
    if (!emTela || document.hidden || fim.signal.aborted) { antes = 0; return }
    const calmo = preferencia.matches
    const intervalo = antes ? (agora - antes) / 1000 : 1 / 60
    const dt = Math.min(0.05, intervalo)
    antes = agora
    const base = Math.min(devicePixelRatio, 1.5)
    if (base <= 2 && !calmo) vigiar(intervalo)
    const limite = base > 2 ? base : Math.min(base, Math.sqrt(2_000_000 / Math.max(1, canvas.clientWidth * canvas.clientHeight))) * fator
    const escala = Math.max(0.5, limite)
    const w = Math.round(canvas.clientWidth * escala)
    const h = Math.round(canvas.clientHeight * escala)
    const mudou = canvas.width !== w || canvas.height !== h
    if (mudou) Object.assign(canvas, { width: w, height: h })
    gl.viewport(0, 0, w, h)
    const proximo = quadro({ gl, u, w, h, escala, mudou, dt, tempo: calmo ? 4 : (agora / 1000) % 600, calmo })
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.dataset.pronto = ''
    if (calmo || proximo == null) return
    if (proximo) espera = setTimeout(pedir, proximo)
    else pedir()
  }
  const pedir = () => {
    clearTimeout(espera)
    raf ||= requestAnimationFrame(desenhar)
  }

  const io = new IntersectionObserver(([x]) => { emTela = x.isIntersecting; if (emTela) pedir(); else antes = 0 })
  const ro = new ResizeObserver(pedir)
  io.observe(canvas)
  ro.observe(canvas)
  document.addEventListener('visibilitychange', pedir, { signal: fim.signal })
  // sem contexto, volta a aparecer o desenho estático que fica atrás do canvas
  canvas.addEventListener('webglcontextlost', () => { fim.abort(); delete canvas.dataset.pronto }, { signal: fim.signal })

  return {
    gl,
    textura,
    pedir,
    signal: fim.signal,
    destruir: () => {
      fim.abort()
      io.disconnect()
      ro.disconnect()
      clearTimeout(espera)
      cancelAnimationFrame(raf)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
