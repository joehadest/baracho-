import { MEDIDA, posicoes, TRECHO } from './pecas'

/**
 * O roteiro: transforma "em que capítulo a página está" em câmera e peças.
 * Capítulos: 0 abertura · 1 tubo descoberto · 2 lã · 3 alumínio · 4 linha pronta, a olho nu.
 * A última tomada repete o enquadramento da primeira de propósito: antes e depois.
 *
 * `mira` é o ponto da linha (em X) que a leitura de temperatura acompanha: um trecho sem mancha de ferrugem,
 * que emite menos e marcaria até 40 °C abaixo do tubo.
 */
const rad = (g) => (g * Math.PI) / 180

const TOMADAS = {
  larga: [
    { olho: [4.0, -0.95, 1.15], alvo: [-2, 0.5, 1.68], fov: 50, mira: 3.0 },
    { olho: [-1.1, -1.75, 1.7], alvo: [-3.4, 0.1, 0.98], fov: 46, mira: -2.4 },
    { olho: [-0.6, -1.6, 1.95], alvo: [-1.9, 0, 1.22], fov: 44, mira: -2.5 },
    { olho: [2.3, -1.75, 1.75], alvo: [0.75, 0, 1.45], fov: 46, mira: -0.4 },
    { olho: [4.75, -1.7, 1.18], alvo: [-2, 0.42, 1.62], fov: 50, mira: 3.0 },
  ],
  alta: [
    { olho: [4.75, -1.7, 1.18], alvo: [-0.6, 0.9, 1.35], fov: 62, mira: 2.6 },
    { olho: [-0.9, -1.2, 1.95], alvo: [-3.6, 0, 0.95], fov: 60, mira: -2.4 },
    { olho: [0.2, -1.5, 2.0], alvo: [-1.6, 0, 0.9], fov: 60, mira: -2.25 },
    { olho: [3.3, -1.15, 2.05], alvo: [0.5, 0, 0.95], fov: 58, mira: -0.4 },
    { olho: [4.75, -1.7, 1.18], alvo: [-0.6, 0.9, 1.35], fov: 62, mira: 0.7 },
  ],
}

// Tela em pé: em que altura fica o centro e onde acaba a peça principal de cada tomada (fração da tela, do topo)
export const PECA_EM_PE = [[0.385, 0.47], [0.36, 0.53]]

// Por onde anda a ponta da lã: [capítulo, x em metros]
const PONTA = [[1.2, posicoes[0]], [2, -1.2], [3, 2.7], [3.5, 5.35]]
// Atraso de cada camada em relação à ponta da lã, e quantos metros ela leva para se fechar
const LA = [0, 1.5]
const CHAPA = [1.5, 1.5]
const CINTA = [2.9, 0.9]

const limitar = (v) => Math.min(1, Math.max(0, v))
const suave = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const entre = (a, b, k) => a + (b - a) * k

const naPonta = (s) => {
  if (s <= PONTA[0][0]) return PONTA[0][1]
  for (let i = 1; i < PONTA.length; i++) {
    const [[a, x0], [b, x1]] = [PONTA[i - 1], PONTA[i]]
    if (s < b) return entre(x0, x1, (s - a) / (b - a))
  }
  return PONTA.at(-1)[1]
}

const camada = ([atraso, janela], x, ponta) => limitar((ponta - atraso - x) / janela)

export const criarRoteiro = () => {
  const lista = () => new Float32Array(24)
  const e = {
    olho: [0, 0, 0], alvo: [0, 0, 0], fov: 1, subida: 0, corte: 0, frente: 0, fim: 0, vapor: 99,
    la: lista(), chapas: lista(), cintas: lista(), tampas: lista(), jaqueta: lista(), mira: [0, 0, 0],
  }

  /**
   * @param s capítulo (0 a 4, com fração)  @param alta tela em pé?  @param [px, py] ponteiro, de -1 a 1
   * @param subidas quanto a imagem sobe em cada capítulo para o texto não cobrir a peça (alturas de tela)
   * @param recuos quanto a leitura recua pela linha em cada capítulo para não sair da tela (metros)
   */
  return (s, alta, [px, py] = [0, 0], subidas = [], recuos = []) => {
    const tomadas = TOMADAS[alta ? 'alta' : 'larga']
    const i = Math.min(Math.floor(s), tomadas.length - 2)
    const [a, b] = [tomadas[i], tomadas[i + 1]]
    // a câmera descansa em cada capítulo e viaja entre eles
    const k = suave(limitar((s - i - 0.12) / 0.76))
    for (let j = 0; j < 3; j++) {
      e.olho[j] = entre(a.olho[j], b.olho[j], k)
      e.alvo[j] = entre(a.alvo[j], b.alvo[j], k)
    }
    e.olho[0] += px * 0.07
    e.olho[2] -= py * 0.05
    e.fov = rad(entre(a.fov, b.fov, k))
    e.subida = entre(subidas[i] ?? 0, subidas[i + 1] ?? 0, k)

    const ponta = naPonta(s)
    e.frente = ponta
    e.fim = limitar((s - 3.4) / 0.5)
    posicoes.forEach((x, n) => {
      const depois = n >= TRECHO // o pedaço além da válvula se monta fora de quadro
      e.la[n] = depois ? e.fim : camada(LA, x, ponta)
      e.chapas[n] = depois ? e.fim : camada(CHAPA, x, ponta)
      e.cintas[n * 2] = depois ? e.fim : camada(CINTA, x, ponta)
      e.cintas[n * 2 + 1] = depois ? e.fim : camada(CINTA, x + 0.4, ponta)
    })
    e.tampas[0] = e.chapas[TRECHO - 1] > 0.98 ? 1 : 0
    e.tampas[1] = e.fim
    e.jaqueta[0] = limitar((s - 3.22) / 0.42)

    // ponto da leitura: na face do tubo virada para a câmera, já por cima do que foi montado
    const x = entre(a.mira - (recuos[i] ?? 0), b.mira - (recuos[i + 1] ?? 0), k)
    const n = Math.min(TRECHO - 1, Math.max(0, Math.floor((x - posicoes[0]) / MEDIDA.passo)))
    const raio = e.chapas[n] > 0.9 ? MEDIDA.chapa : e.la[n] > 0.9 ? MEDIDA.la : MEDIDA.tubo
    const [dy, dz] = [e.olho[1], e.olho[2] - MEDIDA.z]
    const l = Math.hypot(dy, dz)
    e.mira[0] = x
    e.mira[1] = (dy / l) * raio
    e.mira[2] = MEDIDA.z + (dz / l) * raio
    return e
  }
}
