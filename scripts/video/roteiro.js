/**
 * O roteiro do vídeo de divulgação: 30 segundos em 120 batidas por minuto (uma batida = 0,5 s).
 * A página (index.html) e a trilha (som.mjs) leem os mesmos tempos daqui, então imagem e som não se soltam.
 *
 *   0 a 12 s   o filme: a linha a olho nu, a câmera térmica desce, a lã e o alumínio fecham
 *   12 a 26 s  a imagem encolhe e era o site: câmera, calculadora, serviços, obras, pedido
 *   26 a 30 s  o nome esquenta: link na bio
 */
export const DURACAO = 30
export const QUADROS = 30
export const OBTURADOR = 0.5 // que parte do quadro a "câmera" fica aberta: é o tamanho do borrão de movimento

export const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const faixa = (t, a, b) => limitar((t - a) / (b - a)) // 0 antes de a, 1 depois de b
export const entre = (a, b, k) => a + (b - a) * k
export const suave = (k) => k * k * k * (k * (k * 6 - 15) + 10)
export const cubica = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2) // a mesma curva da troca de olho no site
export const chega = (k) => 1 - (1 - k) ** 4 // entra rápido e assenta
export const parte = (k) => k ** 3 // sai acelerando

/** Quando cada coisa acontece, em segundos. */
export const T = {
  naoVe: 2,
  desce: [3.45, 4.25], // a câmera térmica desce
  mira: 4.5,
  viagem: [5.05, 6.05], // a câmera corre ao longo do tubo
  la: 6.25, // a primeira calha fecha; as outras, a cada meia batida
  sobe: [7.65, 8.45], // de volta a olho nu
  chapa: 8.25,
  jaqueta: 10,
  volta: [9.95, 10.75], // enquadramento final, igual ao do site
  site: 10.45, // o texto do site entra por cima do filme
  recuo: [12, 12.85],
  topo: [13.35, 14.02],
  toque: 14.5,
  calculadora: [15.48, 16.02],
  arrasto: [16.25, 16.85],
  total: [16.95, 17.28],
  servicos: [18, 18.5, 19, 19.5, 20, 20.5],
  mapa: [21, 21.9], // chega ao mapa, e o vapor desce a costa
  fotos: [22, 23],
  pedido: 24,
  campos: [24.25, 24.5, 24.75, 25, 25.25],
  enviar: 25.5,
  sai: [25.72, 26.08],
  nome: [26, 27.25], // o vapor atravessa o nome
  anuncio: 27,
  bio: 28,
}
export const MEIA = 0.25 // meia batida
/** A hora em que cada peça encosta, uma por meia batida: calhas de lã e chapas de alumínio, de 0 a 7. */
export const horaDaLa = (n) => T.la + (n - 1) * MEIA
export const horaDaChapa = (n) => T.chapa + (n - 2) * MEIA
/** Toda rolagem curta começa um pouco antes da batida e assenta em cima dela. */
export const pouso = (batida) => [batida - 0.18, batida + 0.06]

/** O tamanho do celular na segunda parte: [começa, chega, vezes o tamanho do site]. Ele cresce onde há o que olhar de perto. */
export const aproxima = [
  [14.75, 15.5, 1.86], [15.52, 16, 1.7], [...T.total, 2.2], [...pouso(18), 2.35], [23.64, 24.04, 1.7],
]

/** Legendas da segunda parte: entram e saem com o compasso. */
export const legendas = [
  [12.5, 13.95, 'O que você viu', 'é o nosso novo site.'],
  [14, 15.92, 'Ligue a', 'câmera térmica.'],
  [16, 17.92, 'Calcule quanto', 'a sua linha perde.'],
  [18, 20.92, 'Conheça', 'os serviços.'],
  [21, 23.92, 'Veja onde', 'já trabalhamos.'],
  [24, 25.85, 'Peça o orçamento', 'pelo WhatsApp.'],
]

/** Crédito no cartão final, por exemplo 'Site por @seuperfil'. Vazio, não aparece. */
export const CREDITO = ''
