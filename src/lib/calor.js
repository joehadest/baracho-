/**
 * Perda de calor em tubo horizontal, com e sem isolamento.
 *
 * É a mesma conta de um memorial de isolamento, em regime permanente:
 *   filme interno → parede → lã mineral → convecção natural + radiação.
 * Todos os números de temperatura do site saem daqui (a cena 3D do topo, os
 * textos da montagem e a calculadora), então mudar uma premissa muda tudo junto.
 *
 * Referências das correlações:
 *   convecção natural em cilindro horizontal · Churchill e Chu (1975)
 *   propriedades do ar na temperatura de filme · ajuste de tabelas a 1 atm
 *   condutividade da lã de rocha em calha · ajuste de 0,040 W/m·K a 50 °C até 0,086 a 300 °C
 */

const SIGMA = 5.670374e-8 // Stefan-Boltzmann, W/m²·K⁴
const G = 9.80665
const K = 273.15

/** Premissas fixas. Aparecem por extenso na nota da calculadora. */
export const PREMISSAS = {
  ambiente: 30, // °C, ar parado
  horas: 8760, // operação contínua no ano
  emissividadeAco: 0.85, // aço-carbono oxidado
  emissividadeAluminio: 0.15, // chapa lisa já em uso
  filmeInterno: 1000, // W/m²·K, vapor ou líquido em escoamento
}

/** Diâmetros comerciais: polegada nominal → diâmetro externo em metros (ASME B36.10). */
export const TUBOS = [
  { pol: '1"', de: 0.0334 },
  { pol: '1½"', de: 0.0483 },
  { pol: '2"', de: 0.0603 },
  { pol: '3"', de: 0.0889 },
  { pol: '4"', de: 0.1143 },
  { pol: '6"', de: 0.1683 },
  { pol: '8"', de: 0.2191 },
  { pol: '10"', de: 0.273 },
  { pol: '12"', de: 0.3239 },
  { pol: '16"', de: 0.4064 },
]

/** Espessuras de calha encontradas no mercado, em milímetros. */
export const ESPESSURAS = [25, 38, 50, 63, 75, 100]

/** Condutividade da lã de rocha (W/m·K) na temperatura média, em °C. */
export const condutividadeLa = (t) => 0.0344 + 1e-4 * t + 2.3e-7 * t * t

// Ar a 1 atm na temperatura de filme (K)
const ar = (t) => ({
  k: 0.02624 * (t / 300) ** 0.8646,
  nu: 15.89e-6 * (t / 300) ** 1.77,
  pr: 0.707 - 0.00004 * (t - 300),
})

/** Coeficiente total (convecção + radiação) na superfície externa, em W/m²·K. */
export const coefExterno = (ts, ta, d, emissividade) => {
  const Ts = ts + K
  const Ta = ta + K
  const dT = Math.max(Ts - Ta, 0.01)
  const film = (Ts + Ta) / 2
  const { k, nu, pr } = ar(film)
  const ra = ((G / film) * dT * d ** 3 * pr) / nu ** 2
  const nusselt = (0.6 + (0.387 * ra ** (1 / 6)) / (1 + (0.559 / pr) ** (9 / 16)) ** (8 / 27)) ** 2
  const radiacao = emissividade * SIGMA * (Ts ** 2 + Ta ** 2) * (Ts + Ta)
  return (nusselt * k) / d + radiacao
}

/**
 * Resolve o balanço de calor.
 * @param {number} fluido  temperatura do fluido, °C
 * @param {number} de      diâmetro externo do tubo, m
 * @param {number} [la]    espessura da lã, m (0 = tubo descoberto)
 * @returns {{ watts: number, superficie: number, tubo: number }} W por metro, °C e °C
 */
export const perda = (fluido, de, la = 0, ta = PREMISSAS.ambiente) => {
  const r1 = de / 2
  const r2 = r1 + la
  const eps = la > 0 ? PREMISSAS.emissividadeAluminio : PREMISSAS.emissividadeAco
  const interno = 1 / (PREMISSAS.filmeInterno * Math.PI * de) // K·m/W
  if (fluido <= ta) return { watts: 0, superficie: ta, tubo: fluido }

  // Bisseção na temperatura da superfície: o que chega por condução = o que sai para o ambiente
  let lo = ta
  let hi = fluido
  let ts = ta
  let q = 0
  for (let i = 0; i < 60; i++) {
    ts = (lo + hi) / 2
    q = coefExterno(ts, ta, 2 * r2, eps) * Math.PI * 2 * r2 * (ts - ta)
    const parede = fluido - q * interno
    const chega = la > 0
      ? (2 * Math.PI * condutividadeLa((parede + ts) / 2) * (parede - ts)) / Math.log(r2 / r1)
      : (fluido - ts) / interno
    if (chega > q) lo = ts
    else hi = ts
  }
  return { watts: q, superficie: ts, tubo: fluido - q * interno }
}

/** Temperatura dentro da lã a uma distância r do eixo (perfil logarítmico). */
export const perfilLa = (r, r1, r2, tubo, superficie) =>
  tubo - ((tubo - superficie) * Math.log(r / r1)) / Math.log(r2 / r1)

/** Resultado completo para a calculadora. */
export const calcular = ({ fluido, de, espessura, metros }) => {
  const nu = perda(fluido, de)
  const isolado = perda(fluido, de, espessura / 1000)
  const economia = nu.watts - isolado.watts
  return {
    nu,
    isolado,
    reducao: nu.watts ? economia / nu.watts : 0,
    mwhAno: (economia * metros * PREMISSAS.horas) / 1e6,
  }
}

/** A linha que aparece no topo do site: 8", vapor a 180 °C, 50 mm de lã. */
export const LINHA = { fluido: 180, de: 0.2191, espessura: 50 }
export const linhaNua = perda(LINHA.fluido, LINHA.de)
export const linhaIsolada = perda(LINHA.fluido, LINHA.de, LINHA.espessura / 1000)
/** Só a lã, antes do alumínio: mesma conta com a emissividade da fibra. */
export const linhaComLa = (() => {
  const { ambiente, emissividadeAluminio } = PREMISSAS
  PREMISSAS.emissividadeAluminio = 0.9
  const r = perda(LINHA.fluido, LINHA.de, LINHA.espessura / 1000, ambiente)
  PREMISSAS.emissividadeAluminio = emissividadeAluminio
  return r
})()
