import { chega, cubica, entre, faixa, pouso as naBatida, suave, T } from './roteiro.js'

/**
 * Usa o site de verdade, dentro do <iframe>, como uma pessoa usaria: rola, toca, arrasta, preenche.
 * O tempo dele só anda por aqui (relogio.js), sempre para a frente.
 */
const PEDIDO = [
  ['name', 'Carla Menezes'],
  ['phone', '(84) 90000-0000'],
  ['email', 'carla@exemplo.com'],
  ['service', 'Isolamento térmico'],
  ['message', 'Linha de vapor de 8 polegadas, 100 m, em Natal.'],
]
const FOTOS = ['origem', 'reduc'] // de src/data/fieldwork.js, na ordem em que estão na página
const PASSO = 1 / 60 // passo do relógio, em segundos: com menos que isso o site acharia a placa lenta e baixaria a resolução
export const INICIO = 10.3 // antes disso o site não aparece no vídeo

const ESTILO = `
  ::-webkit-scrollbar { display: none; }
  /* por cima do filme: só o texto e o cabeçalho */
  html[data-filme], html[data-filme] :is(body, .linha) { background: transparent !important; }
  html[data-filme] .tela { visibility: hidden; }
  /* o que o dedo faz e o navegador não deixa imitar */
  .olho[data-toque] { background-color: #fc9a12 !important; color: #07031a !important; transition-duration: .12s !important; }
  input[data-toque]::-webkit-slider-thumb { background: #e02a2b !important; transition-duration: .12s !important; }
  .botao[data-toque] { --calor: 1 !important; color: var(--noite) !important; transition: --calor .2s ease-out, color .12s !important; }
`

const quadroReal = () => new Promise((r) => requestAnimationFrame(r))
const ate = async (pronto, oque) => {
  for (let i = 0; i < 600; i++) {
    if (pronto()) return
    await quadroReal()
  }
  throw new Error(`não ficou pronto: ${oque}`)
}

export const criarSite = async (iframe) => {
  const [j, d] = [iframe.contentWindow, iframe.contentDocument]
  const um = (s) => d.querySelector(s)
  await ate(() => um('.linha')?.dataset.cena, 'a cena do site')
  d.head.append(Object.assign(d.createElement('style'), { textContent: ESTILO }))
  j.open = () => null // o pedido não abre o WhatsApp de verdade
  const irPara = (y) => j.scrollTo({ top: y, behavior: 'instant' })
  const alto = (el) => el.getBoundingClientRect().top + j.scrollY

  // tudo o que o site só busca quando chega perto, buscado antes
  for (const img of d.images) img.loading = 'eager'
  await Promise.all([...d.images].map((img) => img.decode().catch(() => {})))
  await d.fonts.ready
  irPara(alto(um('.perda-corte')))
  await ate(() => um('.perda-corte canvas').dataset.pronto !== undefined, 'o desenho da calculadora')
  for (let i = 0; i < 50; i++) await quadroReal()

  const tela = j.innerHeight
  const secao = um('.linha')
  const fimDoFilme = alto(secao) + secao.offsetHeight - tela
  const mapa = um('.obras-mapa svg')
  const meioDoMapa = alto(mapa) + mapa.getBoundingClientRect().height / 2
  const amostras = [...d.querySelectorAll('.servico')]
  const foto = (id) => alto(um(`.obra img[src$="/${id}.webp"]`))
  const campo = (nome) => um(`#orcamento [name="${nome}"]`)
  const [calor, enviar, olho] = [um('input[data-calor]'), um('#orcamento .botao'), um('.olho')]

  // onde a página está em cada momento: [começa, chega, posição, curva]
  const paradas = [
    [0, 0, fimDoFilme],
    [...T.topo, 0, cubica],
    [...T.calculadora, alto(um('.perda-corte')) + 1, cubica],
    [...T.total, alto(um('.perda-total')) - 150, cubica],
    ...T.servicos.map((t, i) => [...naBatida(t), alto(amostras[i].querySelector('img')) - 6, suave]),
    [...naBatida(T.mapa[0]), meioDoMapa - tela * 0.6, suave],
    [T.mapa[0] + 0.07, T.mapa[1], meioDoMapa - tela * 0.2, (k) => k],
    ...T.fotos.map((t, i) => [...naBatida(t), foto(FOTOS[i]) - 66, suave]),
    [T.pedido - 0.36, T.pedido + 0.04, alto(campo('name')) - 60, cubica],
    [T.campos[0] - 0.05, T.enviar - 0.42, alto(enviar) + enviar.offsetHeight - tela + 48, suave],
  ]
  const rolagem = (t) => {
    let y = paradas[0][2]
    for (const [a, b, destino, curva] of paradas.slice(1)) {
      if (t < a) break
      y = entre(y, destino, curva(faixa(t, a, b)))
    }
    return y
  }
  const inteira = (t) => rolagem(t) > fimDoFilme + tela * 0.9 // depois do topo não há nada preso à tela: a página toda anda junta

  /* ---------- as mãos ---------- */
  const escrever = (el, valor) => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, valor)
    el.dispatchEvent(new j.Event('input', { bubbles: true }))
  }
  const tocar = (el, sim) => el.toggleAttribute('data-toque', sim)
  const acoes = [
    [T.toque - 0.06, () => tocar(olho, true)],
    [T.toque, () => olho.click()],
    [T.toque + 0.14, () => tocar(olho, false)],
    [T.arrasto[0] - 0.08, () => tocar(calor, true)],
    [T.arrasto[1] + 0.08, () => tocar(calor, false)],
    ...PEDIDO.map(([nome, valor], i) => [T.campos[i], () => escrever(campo(nome), valor)]),
    [T.enviar - 0.06, () => tocar(enviar, true)],
    [T.enviar, () => enviar.click()],
    [T.enviar + 0.2, () => tocar(enviar, false)],
  ]
  const GRAUS = [180, 320]
  let graus = GRAUS[0]

  /** Onde está o dedo, em px do site: { x, y, forca (0 solto, 1 apertando), opacidade } */
  const dedo = (t) => {
    const meio = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }
    const gesto = (el, chegou, aperta, solta, foi, desvio = [0, 0]) => {
      if (t < chegou || t > foi) return null
      const [x, y] = meio(el)
      const vem = 1 - chega(faixa(t, chegou, aperta - 0.08))
      return {
        x: x + desvio[0] + vem * 60, y: y + desvio[1] + vem * 90,
        forca: Math.min(suave(faixa(t, aperta - 0.08, aperta)), 1 - suave(faixa(t, solta, solta + 0.12))),
        opacidade: Math.min(faixa(t, chegou, chegou + 0.15), 1 - faixa(t, foi - 0.15, foi)),
      }
    }
    const [a, b] = T.arrasto
    const trilho = calor.getBoundingClientRect()
    const parte = (Number(calor.value) - 60) / 340
    return gesto(olho, T.toque - 0.45, T.toque, T.toque + 0.08, T.toque + 0.4, [26, 12]) // no canto, para o nome do botão aparecer
      ?? gesto(calor, a - 0.38, a, b - 0.02, b + 0.12, [(parte - 0.5) * (trilho.width - 17.6), 0])
      ?? gesto(enviar, T.enviar - 0.35, T.enviar, T.enviar + 0.08, T.enviar + 0.35, [enviar.offsetWidth * 0.38, 0]) // na seta, sem cobrir o texto
  }

  // começa parado no fim da cena, com o cabeçalho à vista
  irPara(fimDoFilme + 30)
  for (let i = 0; i < 30; i++) await quadroReal()
  irPara(fimDoFilme)
  for (let i = 0; i < 150; i++) await quadroReal()
  j.relogio.parar()

  let agora = INICIO
  /** Leva o site até o segundo `t` do vídeo. */
  const levar = async (t) => {
    if (t < agora - 1e-6) throw new Error(`o site só anda para a frente (${agora} → ${t})`)
    d.documentElement.toggleAttribute('data-filme', t < T.volta[1] + 0.05)
    while (agora < t - 1e-6) {
      const antes = agora
      agora = Math.min(t, agora + PASSO)
      irPara(rolagem(agora))
      j.dispatchEvent(new j.Event('scroll'))
      for (const [quando, fazer] of acoes) if (quando > antes && quando <= agora) fazer()
      const g = Math.round(entre(...GRAUS, suave(faixa(agora, ...T.arrasto))) / 5) * 5
      if (g !== graus) escrever(calor, (graus = g))
      await null // o Preact atualiza a página
      j.relogio.passo((agora - antes) * 1000)
      await null
    }
  }

  /** O retângulo do "51 °C" no título final, em px do site: é onde o número do filme pousa. */
  const pouso = () => {
    const texto = um('.cap-final h2 span').firstChild
    const r = d.createRange()
    r.setStart(texto, 0)
    r.setEnd(texto, texto.data.indexOf('C') + 1)
    return r.getBoundingClientRect()
  }

  return { levar, dedo, pouso, rolagem, inteira }
}
