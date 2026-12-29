/**
 * A escala térmica do site. É uma só para tudo: a cena 3D (textura no sombreador),
 * o corte do tubo na calculadora (canvas) e os degradês do CSS (--escala, em index.css).
 * O vermelho da marca fica no meio dela, em 0,64.
 */
export const PARADAS = [
  [0.0, '#07031a'],
  [0.1, '#120839'],
  [0.22, '#2a0c6b'],
  [0.34, '#5a1190'],
  [0.46, '#96168f'],
  [0.56, '#c91e63'],
  [0.64, '#e02a2b'],
  [0.74, '#f4600f'],
  [0.84, '#fc9a12'],
  [0.93, '#ffd34a'],
  [1.0, '#fff8e1'],
]

/** Faixa da câmera, em °C. Fixa de propósito: escala automática esconderia o antes e depois. */
export const FAIXA = [6, 194]

// Curva da escala: abre os tons frios, onde está quase todo o cenário
const CURVA = 0.82

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

/** Posição de uma temperatura na escala, de 0 a 1. */
export const naEscala = (graus) => {
  const t = (graus - FAIXA[0]) / (FAIXA[1] - FAIXA[0])
  return Math.min(1, Math.max(0, t)) ** CURVA
}

/** Cor [r, g, b] em uma posição da escala. */
export const corEm = (t) => {
  const i = Math.max(1, PARADAS.findIndex(([p]) => p >= t))
  const [a, ca] = PARADAS[i - 1]
  const [b, cb] = PARADAS[i]
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)))
  const [x, y] = [rgb(ca), rgb(cb)]
  return x.map((v, j) => Math.round(v + (y[j] - v) * k))
}

/** Cor CSS de uma temperatura em °C. */
export const corDe = (graus) => `rgb(${corEm(naEscala(graus)).join(' ')})`

/** 256 cores RGBA, prontas para virar textura. */
export const paleta = () => {
  const out = new Uint8Array(256 * 4)
  for (let i = 0; i < 256; i++) out.set([...corEm(i / 255), 255], i * 4)
  return out
}
