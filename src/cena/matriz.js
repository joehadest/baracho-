// O mínimo de álgebra para uma câmera. Matrizes 4×4 em colunas, eixo Z para cima.

/** `subida`: desloca a imagem na vertical sem girar a câmera (a lente "shift" da foto de arquitetura), em alturas de tela. */
export const perspectiva = (fovY, aspecto, perto, longe, subida = 0) => {
  const f = 1 / Math.tan(fovY / 2)
  const d = 1 / (perto - longe)
  return [f / aspecto, 0, 0, 0, 0, f, 0, 0, 0, -2 * subida, (longe + perto) * d, -1, 0, 0, 2 * longe * perto * d, 0]
}

const norm = (v) => {
  const l = Math.hypot(...v) || 1
  return v.map((x) => x / l)
}
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

export const olhar = (olho, alvo) => {
  const z = norm(olho.map((v, i) => v - alvo[i]))
  const x = norm(cruz([0, 0, 1], z))
  const y = cruz(z, x)
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -ponto(x, olho), -ponto(y, olho), -ponto(z, olho), 1]
}

export const multiplicar = (a, b) => {
  const o = new Array(16).fill(0)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
  return o
}

/** Direções dos cantos da tela, para pintar o fundo sem inverter matriz. */
export const raios = (olho, alvo, fovY, aspecto, subida = 0) => {
  const z = norm(alvo.map((v, i) => v - olho[i]))
  const x = norm(cruz(z, [0, 0, 1]))
  const y = cruz(x, z)
  const t = Math.tan(fovY / 2)
  const cima = y.map((v) => v * t)
  return { frente: z.map((v, i) => v - cima[i] * 2 * subida), direita: x.map((v) => v * t * aspecto), cima }
}

/** Onde um ponto do espaço cai na tela, de 0 a 1 a partir do canto superior esquerdo. */
export const projetar = ({ olho, alvo, fov, subida }, aspecto, [x, y, z]) => {
  const m = multiplicar(perspectiva(fov, aspecto, 0.08, 70, subida), olhar(olho, alvo))
  const em = (l) => m[l] * x + m[4 + l] * y + m[8 + l] * z + m[12 + l]
  const w = em(3)
  return [(em(0) / w + 1) / 2, (1 - em(1) / w) / 2]
}
