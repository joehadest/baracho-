import { abrir, compilar, esperar } from '../lib/gl'
import { FAIXA, paleta } from '../lib/termico'
import { lerMalha, PASSO } from './malha'
import { multiplicar, olhar, perspectiva, raios } from './matriz'
import { calha, chapa, cinta, jaqueta, tampa, MEDIDA, posicoes } from './pecas'
import * as glsl from './sombreadores'

/**
 * Motor da cena: WebGL2 puro, sem biblioteca. Um quadro passa por
 *   cena (temperatura no alfa, cor no rgb) → halo → rastro do ponteiro → escala térmica
 * O desenho não decide nada: recebe um `estado` pronto (ver roteiro.js) e pinta.
 */

const RASTRO = 0.34 // quanto o calor do ponteiro soma na escala
const LARGURA_RASTRO = 200

export const criarCena = async (canvas, { dados, graus, pagina, signal } = {}) => {
  const gl = abrir(canvas, { powerPreference: 'high-performance' })
  if (!gl) throw new Error('sem WebGL2')
  const flutuante = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')

  const pares = [
    [glsl.FIXO_V, glsl.SUPERFICIE_F], [glsl.MOVEL_V, glsl.SUPERFICIE_F], [glsl.TELA_V, glsl.FUNDO_F],
    [glsl.TELA_V, glsl.RASTRO_F], [glsl.TELA_V, glsl.HALO_F], [glsl.TELA_V, glsl.FINAL_F], [glsl.TELA_V, glsl.LEITURA_F],
  ].map(([v, f]) => compilar(gl, v, f))
  const [malha, [fixo, movel, fundo, rastro, halo, final, leitura]] = await Promise.all([lerMalha(dados), esperar(gl, pares)])
  signal?.throwIfAborted()

  /* ---------- geometria ---------- */
  const objeto = (vertices, indices, atributos, passo) => {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
    atributos.forEach(([n, tipo, normal, onde], i) => {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, n, tipo, normal, passo, onde)
    })
    gl.bindVertexArray(null)
    return { vao, n: indices.length }
  }
  const linha = objeto(malha.vertices, malha.indices, [
    [3, gl.UNSIGNED_SHORT, true, 0], [2, gl.UNSIGNED_SHORT, true, 8], [2, gl.UNSIGNED_SHORT, true, 12], [4, gl.UNSIGNED_BYTE, true, 16],
  ], PASSO)
  const solto = ({ vertices, indices }) => objeto(vertices, indices, [[3, gl.FLOAT, false, 0], [3, gl.FLOAT, false, 12], [2, gl.FLOAT, false, 24]], 32)
  const pecas = { la: solto(calha()), chapa: solto(chapa()), cinta: solto(cinta()), tampa: solto(tampa()), jaqueta: solto(jaqueta()) }
  const vazio = gl.createVertexArray()

  const xs = new Float32Array(24)
  xs.set(posicoes)
  const xCintas = new Float32Array(24)
  posicoes.forEach((x, i) => { xCintas[i * 2] = x + 0.10; xCintas[i * 2 + 1] = x + 0.10 + MEDIDA.passo / 2 })
  const xTampas = new Float32Array(24)
  xTampas.set([1.9, 2.5])
  const xJaqueta = new Float32Array(24)
  xJaqueta[0] = MEDIDA.valvula

  /* ---------- texturas e alvos ---------- */
  const textura = (w, h, interno, formato, tipo, filtro = gl.LINEAR, dados = null) => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, interno, w, h, 0, formato, tipo, dados)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, filtro], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  const alvo = (tex) => {
    const f = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    return { f, tex }
  }
  const escala = textura(256, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, paleta())
  const amostras = Math.min(4, gl.getParameter(gl.MAX_SAMPLES))
  const ponto1 = alvo(textura(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST))
  const pbo = gl.createBuffer()
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo)
  gl.bufferData(gl.PIXEL_PACK_BUFFER, 4, gl.STREAM_COPY) // com *_READ, o Chrome reclama de uma cópia que não usamos
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)

  let W = 0
  let H = 0
  let pixel = 1 // pixels do buffer por pixel de CSS
  let tela = null
  let trilhas = null

  const soltar = (lista) => lista?.forEach((x) => { gl.deleteFramebuffer(x.f); if (x.tex) gl.deleteTexture(x.tex); x.rb?.forEach((r) => gl.deleteRenderbuffer(r)) })

  const redimensionar = (escalaTela) => {
    const [cw, ch] = [canvas.clientWidth, canvas.clientHeight]
    const w = Math.max(2, Math.round(cw * escalaTela))
    const h = Math.max(2, Math.round(ch * escalaTela))
    if (!cw || !ch || (w === W && h === H)) return false
    W = canvas.width = w
    H = canvas.height = h
    pixel = w / cw
    if (tela) soltar([tela.multi, tela.cena, tela.h1, tela.h2])
    // cena: multiamostra em renderbuffer, resolvida para textura
    const f = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    const rb = [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([formato, anexo]) => {
      const r = gl.createRenderbuffer()
      gl.bindRenderbuffer(gl.RENDERBUFFER, r)
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, amostras, formato, w, h)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, anexo, gl.RENDERBUFFER, r)
      return r
    })
    const [hw, hh] = [Math.max(2, w >> 3), Math.max(2, h >> 3)]
    const menor = () => alvo(textura(hw, hh, gl.R8, gl.RED, gl.UNSIGNED_BYTE))
    tela = { multi: { f, rb }, cena: alvo(textura(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE)), h1: menor(), h2: menor(), hw, hh }
    if (flutuante) {
      soltar(trilhas)
      const rh = Math.max(40, Math.round((LARGURA_RASTRO * h) / w))
      trilhas = [0, 1].map(() => {
        const a = alvo(textura(LARGURA_RASTRO, rh, gl.R16F, gl.RED, gl.HALF_FLOAT))
        gl.clearColor(0, 0, 0, 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
        return Object.assign(a, { h: rh })
      })
    }
    return true
  }

  const usar = ({ p }) => gl.useProgram(p)
  const amostra = (loc, unidade, tex) => {
    gl.activeTexture(gl.TEXTURE0 + unidade)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniform1i(loc, unidade)
  }
  const cheia = () => { gl.bindVertexArray(vazio); gl.drawArrays(gl.TRIANGLES, 0, 3) }

  const G = new Float32Array(graus)
  const cinza = new Float32Array(pagina)

  const superficie = (prog, e, vp) => {
    const { u } = prog
    usar(prog)
    gl.uniformMatrix4fv(u.uVP, false, vp)
    gl.uniform3fv(u.uOlho, e.olho)
    gl.uniform1f(u.uCorte, H - e.corte * pixel)
    gl.uniform1f(u.uFrente, e.frente)
    gl.uniform1f(u.uFim, e.fim)
    gl.uniform1f(u.uVapor, e.vapor ?? 99)
    gl.uniform3fv(u.uGraus, G)
    gl.uniform3fv(u.uPagina, cinza)
  }

  /**
   * Pinta um quadro. `e`: câmera (olho, alvo, fov), corte (px de CSS, do topo), etapas das peças.
   * Com `soRuido`, a cena anterior é reaproveitada: é o que roda com a câmera parada.
   */
  const desenhar = (e, tempo, soRuido = false) => {
    if (!tela || gl.isContextLost()) return
    if (soRuido) return compor(H - e.corte * pixel, tempo)
    const aspecto = W / H
    const vp = new Float32Array(multiplicar(perspectiva(e.fov, aspecto, 0.08, 70, e.subida), olhar(e.olho, e.alvo)))
    const corte = H - e.corte * pixel

    gl.bindFramebuffer(gl.FRAMEBUFFER, tela.multi.f)
    gl.viewport(0, 0, W, H)
    gl.disable(gl.BLEND)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.depthMask(true)
    gl.clear(gl.DEPTH_BUFFER_BIT)

    superficie(fixo, e, vp)
    gl.uniform3fv(fixo.u.uMin, malha.min)
    gl.uniform3fv(fixo.u.uTam, malha.tam)
    gl.bindVertexArray(linha.vao)
    gl.drawElements(gl.TRIANGLES, linha.n, gl.UNSIGNED_SHORT, 0)

    superficie(movel, e, vp)
    gl.uniform1f(movel.u.uZ, MEDIDA.z)
    const grupo = (peca, tipo, raio, x, t, n) => {
      gl.uniform1i(movel.u.uTipo, tipo)
      gl.uniform1f(movel.u.uRaio, raio)
      gl.uniform1fv(movel.u.uX, x)
      gl.uniform1fv(movel.u.uT, t)
      gl.bindVertexArray(peca.vao)
      gl.drawElementsInstanced(gl.TRIANGLES, peca.n, gl.UNSIGNED_SHORT, 0, n)
    }
    grupo(pecas.la, 8, MEDIDA.la, xs, e.la, posicoes.length * 2)
    grupo(pecas.chapa, 9, MEDIDA.chapa, xs, e.chapas, posicoes.length)
    grupo(pecas.cinta, 10, MEDIDA.cinta, xCintas, e.cintas, posicoes.length * 2)
    grupo(pecas.tampa, 11, MEDIDA.chapa, xTampas, e.tampas, 2)
    if (e.jaqueta[0] > 0) grupo(pecas.jaqueta, 12, 0, xJaqueta, e.jaqueta, 1)

    const r = raios(e.olho, e.alvo, e.fov, aspecto, e.subida)
    usar(fundo)
    gl.uniform3fv(fundo.u.uFrenteCam, r.frente)
    gl.uniform3fv(fundo.u.uDireita, r.direita)
    gl.uniform3fv(fundo.u.uCima, r.cima)
    gl.uniform3fv(fundo.u.uPagina, cinza)
    gl.uniform1f(fundo.u.uCorte, corte)
    cheia()

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, tela.multi.f)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, tela.cena.f)
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT])
    gl.disable(gl.DEPTH_TEST)

    // halo da lente, em 1/8 da resolução
    usar(halo)
    gl.viewport(0, 0, tela.hw, tela.hh)
    for (const [i, [destino, fonte, dx, dy]] of [[tela.h1, tela.cena, 1.6, 0], [tela.h2, tela.h1, 0, 1.6]].entries()) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, destino.f)
      amostra(halo.u.uFonte, 0, fonte.tex)
      gl.uniform2f(halo.u.uPasso, dx / tela.hw, dy / tela.hh)
      gl.uniform1i(halo.u.uPrimeiro, i === 0 ? 1 : 0)
      cheia()
    }
    compor(corte, tempo)
  }

  const compor = (corte, tempo) => {
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, W, H)
    usar(final)
    amostra(final.u.uCena, 0, tela.cena.tex)
    amostra(final.u.uHalo, 1, tela.h2.tex)
    amostra(final.u.uRastro, 2, trilhas ? trilhas[0].tex : null)
    amostra(final.u.uEscala, 3, escala)
    gl.uniform2f(final.u.uTela, W, H)
    gl.uniform1f(final.u.uCorte, corte)
    gl.uniform1f(final.u.uTempo, tempo)
    gl.uniform1f(final.u.uPx, pixel)
    gl.uniform1f(final.u.uRastroForca, trilhas ? RASTRO : 0)
    cheia()
  }

  /** Avança o rastro de calor. Coordenadas de 0 a 1, a partir do canto superior esquerdo. */
  const aquecer = (de, ate, forca, dt) => {
    if (!trilhas) return
    const [a, b] = trilhas
    usar(rastro)
    gl.disable(gl.DEPTH_TEST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.f)
    gl.viewport(0, 0, LARGURA_RASTRO, b.h)
    amostra(rastro.u.uAntes, 0, a.tex)
    gl.uniform2f(rastro.u.uPixel, 1 / LARGURA_RASTRO, 1 / b.h)
    gl.uniform2f(rastro.u.uDe, de[0], 1 - de[1])
    gl.uniform2f(rastro.u.uAte, ate[0], 1 - ate[1])
    gl.uniform1f(rastro.u.uAspecto, W / H)
    gl.uniform1f(rastro.u.uForca, forca)
    gl.uniform1f(rastro.u.uPerda, Math.exp(-dt * 0.62))
    gl.uniform1f(rastro.u.uEspalha, 1 - Math.exp(-dt * 7))
    cheia()
    trilhas.reverse()
  }

  /* ---------- leitura do ponto: assíncrona, para não travar a GPU ---------- */
  let cerca = null
  const ler = (x, y) => {
    if (cerca || !tela) return
    usar(leitura)
    gl.disable(gl.DEPTH_TEST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, ponto1.f)
    gl.viewport(0, 0, 1, 1)
    amostra(leitura.u.uCena, 0, tela.cena.tex)
    amostra(leitura.u.uRastro, 1, trilhas ? trilhas[0].tex : null)
    gl.uniform2f(leitura.u.uPonto, x, 1 - y)
    gl.uniform1f(leitura.u.uRastroForca, trilhas ? RASTRO : 0)
    cheia()
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    cerca = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
  }
  const bytes = new Uint8Array(4)
  /** Temperatura do último `ler`, em °C, ou null enquanto a GPU não terminou. */
  const lido = () => {
    if (!cerca) return null
    const s = gl.clientWaitSync(cerca, 0, 0)
    if (s === gl.TIMEOUT_EXPIRED) return null
    gl.deleteSync(cerca)
    cerca = null
    if (s === gl.WAIT_FAILED) return null
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo)
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, bytes)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    const t = (bytes[0] * 256 + bytes[1]) / 65535
    return FAIXA[0] + t ** (1 / 0.82) * (FAIXA[1] - FAIXA[0])
  }

  const destruir = () => gl.getExtension('WEBGL_lose_context')?.loseContext()

  return { desenhar, aquecer, ler, lido, redimensionar, destruir, rastroVivo: Boolean(flutuante) }
}
