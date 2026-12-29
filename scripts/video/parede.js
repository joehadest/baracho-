import { abrir, compilar, esperar } from '/src/lib/gl.js'
import { paleta } from '/src/lib/termico.js'

/**
 * O fundo da segunda metade: uma parede de chapas vista pela câmera térmica.
 * O celular é o que está quente na frente dela; no fim, é o nome que esquenta, atravessado pelo vapor.
 * Tudo aqui depende só dos números recebidos, então qualquer quadro pode ser refeito sozinho.
 */
const V = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`

const F = `#version 300 es
precision highp float;
uniform float uAlto, uPx, uTempo, uRaio, uCalor, uFrente, uNome;
uniform vec4 uAparelho; // centro e metade do tamanho, em px do vídeo
uniform vec4 uMarca;    // x, y, largura e altura do nome
uniform sampler2D uEscala, uLetra, uHalo;
out vec4 cor;

float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y);
}
float turbulento(vec2 p) { return ruido(p) * .55 + ruido(p * 2.1 + 9.) * .3 + ruido(p * 4.3 + 23.) * .15; }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uAlto - gl_FragCoord.y) / uPx;

  // a parede: chapas que refletem um pouco diferente, com a junta entre elas
  float x = p.x / 270., chapa = floor(x);
  float junta = smoothstep(3., .8, abs(fract(x + .5) - .5) * 270.);
  float T = .085 + (acaso(vec2(chapa, 3.)) - .5) * .026 + junta * .035 + (turbulento(p * vec2(.0035, .0014) + chapa) - .5) * .05;

  // o ar quente em volta do celular: fino embaixo, e sobe em línguas
  vec2 q = abs(p - uAparelho.xy) - uAparelho.zw + uRaio;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uRaio;
  float acima = clamp((uAparelho.y - p.y) / uAparelho.w * .5 + .5, 0., 1.6);
  float lingua = turbulento(vec2(p.x * .0052, p.y * .0034 + uTempo * .62)) - .5;
  float perto = exp(-max(d, 0.) / (26. + 34. * acima) * (1. + lingua * .8));
  float longe = exp(-max(d, 0.) / (120. + 190. * acima * acima) * (1. + lingua * 1.5));
  T += uCalor * (perto * .40 + longe * .30 * (.75 + lingua));

  // o nome
  vec2 m = (p - uMarca.xy) / uMarca.zw;
  vec2 dentro = step(vec2(0.), m) * step(m, vec2(1.));
  float letra = texture(uLetra, m).r * dentro.x * dentro.y;
  vec2 folga = vec2(160.) / uMarca.zw;
  float halo = texture(uHalo, (m + folga) / (1. + 2. * folga)).r;
  float passou = uFrente - m.x;                       // há quanto (em larguras do nome) o vapor passou aqui
  float quente = smoothstep(0., .02, passou);
  float repouso = mix(.88, .665, clamp(m.x, 0., 1.)); // esfria ao longo da linha
  float nome = mix(.155, repouso + (1. - repouso) * exp(-max(passou, 0.) * 2.1), quente)
             + (turbulento(p * .021 + vec2(-uTempo * 1.1, uTempo * .2)) - .5) * .11 * quente;
  T += halo * (.05 + .30 * smoothstep(-.02, .22, passou)) * uNome;
  float jato = exp(-pow(passou / .07, 2.)) * step(uFrente, 1.12);
  T += jato * halo * .30 * uNome;
  T = mix(T, nome, letra * uNome);

  T += (acaso(gl_FragCoord.xy + fract(uTempo) * 61.) - .5) * .013;
  cor = vec4(texture(uEscala, vec2(clamp(T, 0., 1.) * .996 + .002, .5)).rgb, 1.);
}`

export const criarParede = async (canvas, { largura, altura, escala, desenho, marca }) => {
  Object.assign(canvas, { width: largura * escala, height: altura * escala })
  const gl = abrir(canvas, { preserveDrawingBuffer: true })
  if (!gl) throw new Error('sem WebGL2')
  const [{ p, u }] = await esperar(gl, [compilar(gl, V, F)])
  gl.useProgram(p)
  gl.bindVertexArray(gl.createVertexArray())

  /** O nome em tons de cinza; com `borra`, vira a mancha de calor em volta dele. */
  const estampa = (w, h, folga, borra) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const ctx = c.getContext('2d')
    const s = w / (marca[2] + folga * 2)
    ctx.scale(s, s)
    ctx.translate(folga, folga)
    ctx.scale(marca[2] / 1000, marca[2] / 1000)
    ctx.fillStyle = '#fff'
    if (borra) ctx.filter = `blur(${borra * s}px)`
    ctx.fill(new Path2D(desenho))
    return c
  }
  const textura = (nome, unidade, fonte) => {
    gl.activeTexture(gl.TEXTURE0 + unidade)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    gl.uniform1i(u[nome], unidade)
    if (fonte instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, fonte)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, fonte)
  }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true) // branco sobre transparente: o vermelho guarda a cobertura
  textura('uLetra', 1, estampa(marca[2] * escala, Math.round(marca[3] * escala), 0))
  textura('uHalo', 2, estampa(Math.round((marca[2] + 320) / 4), Math.round((marca[3] + 320) / 4), 160, 34))
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  textura('uEscala', 0, paleta())

  gl.uniform1f(u.uAlto, canvas.height)
  gl.uniform1f(u.uPx, escala)
  gl.uniform4f(u.uMarca, ...marca)

  /** `aparelho`: [x, y, largura, altura, raio] · `frente`: até onde o vapor chegou no nome (0 a 1) · `nome`: 0 some, 1 aparece */
  return ({ tempo, aparelho: [x, y, w, h, raio], calor, frente, nome }) => {
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform1f(u.uTempo, tempo)
    gl.uniform4f(u.uAparelho, x + w / 2, y + h / 2, w / 2, h / 2)
    gl.uniform1f(u.uRaio, raio)
    gl.uniform1f(u.uCalor, calor)
    gl.uniform1f(u.uFrente, frente)
    gl.uniform1f(u.uNome, nome)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
