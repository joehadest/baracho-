import { criarRoteiro } from '/src/cena/roteiro.js'
import { posicoes, TRECHO } from '/src/cena/pecas.js'
import { cubica, faixa, horaDaChapa, horaDaLa, limitar, MEIA, T } from './roteiro.js'

/**
 * A primeira parte do vídeo: a mesma cena do topo do site, com outra câmera.
 * Aqui as peças não seguem a rolagem, e sim o compasso: cada calha, chapa e cinta se encaixa numa meia batida.
 */

// [segundo, olho, alvo, abertura da lente, quanto a imagem sobe]
const CAMERA = [
  [0, [3.44, -0.84, 1.55], [1.62, 0.1, 1.5], 60, 0.07],
  [2.2, [4.25, -1.36, 1.3], [0.35, 0.62, 1.43], 61, 0.035],
  [4.2, [4.78, -1.72, 1.17], [-0.6, 0.9, 1.35], 62, 0.02],
  [5, [4.7, -1.68, 1.2], [-0.75, 0.86, 1.33], 62, 0.02],
  [5.55, [1.7, -1.36, 1.72], [-2.4, 0.3, 1.1], 61, 0.02],
  [6.05, [-0.75, -1.2, 1.95], [-3.4, 0, 0.95], 60, 0.02],
  [6.9, [0.55, -1.34, 1.99], [-1.75, 0, 0.93], 60, 0.02],
  [7.75, [2, -1.42, 2.02], [-0.1, 0, 0.92], 60, 0.02],
  [8.7, [2.35, -1.36, 2.04], [0.05, 0, 0.94], 59, 0.02],
  [9.6, [3.1, -1.22, 2.05], [0.4, 0, 0.98], 58, 0.02],
  [T.volta[1], [4.75, -1.7, 1.18], [-0.6, 0.9, 1.35], 62, 0],
  [60, [4.75, -1.7, 1.18], [-0.6, 0.9, 1.35], 62, 0],
]

// Curva que passa por todos os pontos sem trancos (Hermite, com a inclinação média dos vizinhos)
const curva = (t, valor) => {
  const i = limitar(CAMERA.findLastIndex(([s]) => t >= s), 0, CAMERA.length - 2)
  const p = (j) => CAMERA[limitar(j, 0, CAMERA.length - 1)]
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]
  const dura = c[0] - b[0]
  const k = (t - b[0]) / dura
  const inclina = (x, y) => (y[0] === x[0] ? 0 : (valor(y) - valor(x)) / (y[0] - x[0]))
  const m0 = b === a ? 0 : inclina(a, c) * dura
  const m1 = c === d || i >= CAMERA.length - 3 ? 0 : inclina(b, d) * dura
  const [k2, k3] = [k * k, k * k * k]
  return (2 * k3 - 3 * k2 + 1) * valor(b) + (k3 - 2 * k2 + k) * m0 + (-2 * k3 + 3 * k2) * valor(c) + (k3 - k2) * m1
}

// Cada peça leva `dura` segundos caindo e se fechando, e encosta exatamente na hora marcada
const encaixe = (t, hora, dura) => limitar((t - hora + dura) / dura) ** 1.35

export const criarFilme = () => {
  const roteiro = criarRoteiro()
  return (t) => {
    const e = roteiro(4, true)
    for (let j = 0; j < 3; j++) {
      e.olho[j] = curva(t, (c) => c[1][j])
      e.alvo[j] = curva(t, (c) => c[2][j])
    }
    e.fov = (curva(t, (c) => c[3]) * Math.PI) / 180
    e.subida = curva(t, (c) => c[4])

    posicoes.forEach((x, n) => {
      const depois = n >= TRECHO // além da válvula: monta-se fora de quadro
      e.la[n] = depois ? faixa(t, 9.5, 9.7) : encaixe(t, horaDaLa(n), 0.46)
      e.chapas[n] = depois ? faixa(t, 9.6, 9.8) : encaixe(t, horaDaChapa(n), 0.46)
      e.cintas[2 * n] = depois ? faixa(t, 9.7, 9.9) : encaixe(t, horaDaChapa(n) + MEIA, 0.36)
      e.cintas[2 * n + 1] = depois ? faixa(t, 9.7, 9.9) : encaixe(t, horaDaChapa(n) + MEIA * 1.5, 0.36)
    })
    e.tampas[0] = t > horaDaChapa(TRECHO - 1) ? 1 : 0
    e.tampas[1] = t > 9.8 ? 1 : 0
    e.jaqueta[0] = faixa(t, T.jaqueta - 0.45, T.jaqueta)
    // até onde o tubo já parou de irradiar
    const fechadas = limitar((t - horaDaLa(0)) / MEIA + 0.5, 0, TRECHO)
    e.frente = posicoes[0] + fechadas * 0.9375
    e.fim = faixa(t, 9.4, 9.8)

    // a câmera térmica: 0 = nada, 1 = a tela toda
    e.cortina = t < T.sobe[0] ? cubica(faixa(t, ...T.desce)) : 1 - cubica(faixa(t, ...T.sobe))
    return e
  }
}
