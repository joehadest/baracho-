import { criarCena } from '/src/cena/cena.js'
import { projetar } from '/src/cena/matriz.js'
import { MEDIDA } from '/src/cena/pecas.js'
import { ALTURA, MARCA } from '/src/components/Footer/marca.js'
import { linhaIsolada, linhaNua, PREMISSAS } from '/src/lib/calor.js'
import { grau } from '/src/lib/formato.js'
import { criarFilme } from './filme.js'
import { criarParede } from './parede.js'
import { aproxima, chega, CREDITO, cubica, entre, faixa, horaDaChapa, horaDaLa, legendas, limitar, OBTURADOR, parte, QUADROS, suave, T } from './roteiro.js'
import { criarSite, INICIO } from './site.js'

/**
 * Monta um quadro do vídeo: 1080 × 1920, qualquer segundo de 0 a DURACAO.
 *   await preparar(de, ate)   carrega o que o trecho usa
 *   await quadro(t)           deixa a página pronta para a foto
 *   amostras(t)               como fotografar o quadro para o movimento sair borrado, como numa câmera
 *   await capa()              monta a capa no lugar do quadro
 */
const [LARGURA, ALTURA_TELA] = [1080, 1920]
const NITIDEZ = 2 // pixels desenhados por pixel do vídeo
const BORRAO = 10 // subquadros que formam o borrão de movimento da cena 3D
const CHEIO = 3 // o site em 360 px de largura, ocupando os 1080
const CELULAR = { y: 520, escala: 1.7, raio: 46 }
const MARCA_FIM = [60, 580, 960, (960 * ALTURA) / 1000]
const POUSO = [10.16, 10.6] // o número do filme vai para o lugar dele no título do site

const um = (id) => document.getElementById(id)
const [fria, quente, mira, moldura, aparelho, iframe, dedo, fim] = ['fria', 'quente', 'mira', 'moldura', 'aparelho', 'site', 'dedo', 'fim'].map(um)
const quadroReal = () => new Promise((r) => requestAnimationFrame(r))

/* ---------- os textos do filme, um em cada camada ---------- */
const NOTA = 'Simulação: linha de 8", vapor a 180 °C, 50 mm de lã de rocha.'
const escrito = (classe, linhas) => {
  const p = document.createElement('p')
  p.className = classe
  if (typeof linhas === 'string') p.textContent = linhas
  else p.append(...linhas.map((l) => Object.assign(document.createElement('span'), { textContent: l })))
  return p
}
const por = (camada, classe, linhas) => { const p = escrito(classe, linhas); camada.append(p); return p }
const nevoas = [fria, quente].map((c) => por(c, 'nevoa', ''))
const rotulos = { // [começa, acaba, texto na camada fria, texto na camada quente]
  tubo: [-1, T.naoVe, 'Este tubo está a', ''],
  etapa: [6, 10.2, 'Depois, o alumínio.', 'Primeiro, a lã.'],
}
const textos = Object.values(rotulos).map(([a, b, f, q]) => ({ a, b, els: [por(fria, 'rotulo', f), por(quente, 'rotulo', q)] }))
const frases = [
  { a: T.naoVe, b: T.desce[1], els: [por(fria, 'frase', ['A olho nu,', 'você não vê.'])] },
  { a: T.desce[0], b: T.viagem[0] + 0.12, seca: true, els: [por(quente, 'frase', ['Agora dá', 'para ver.'])] },
]
const numeros = [por(fria, 'numero', ''), por(quente, 'numero', '')]
const notas = [por(fria, 'nota', NOTA), por(quente, 'nota', NOTA)]

const DA_LETRA = [62, 118] // fria, a letra é estreita; o calor chega e ela dilata
/** Entra dilatando na batida, sai de uma vez. */
const dilatar = (el, t, a, b, largo = DA_LETRA[1]) => {
  const visivel = t >= a && t < b
  el.hidden = !visivel
  if (!visivel) return
  const linhas = el.children.length ? [...el.children] : [el]
  linhas.forEach((l, i) => { l.style.fontStretch = `${entre(DA_LETRA[0], largo, chega(faixa(t, a + i * 0.06, a + 0.42 + i * 0.06))).toFixed(2)}%` })
  const sai = faixa(t, b - 0.1, b)
  el.style.opacity = Math.min(faixa(t, a - 0.02, a + 0.08), 1 - sai)
}

/* ---------- o número: cai um degrau a cada peça que se encaixa ---------- */
const QUENTE = linhaNua.superficie
const FRIO = linhaIsolada.superficie
const degraus = [
  ...[1, 2, 3, 4, 5, 6, 7].map((n, i, l) => [horaDaLa(n), entre(QUENTE, 62, (i + 1) / l.length)]),
  ...[2, 3, 4, 5, 6, 7].map((n, i, l) => [horaDaChapa(n), entre(62, FRIO, (i + 1) / l.length)]),
]
const temperatura = (t) => {
  let g = QUENTE
  for (const [hora, alvo] of degraus) g = entre(g, alvo, chega(faixa(t, hora - 0.03, hora + 0.16)))
  return g
}

/* ---------- legendas da segunda metade ---------- */
const faixas = legendas.map(([a, b, ...linhas]) => {
  const el = escrito('legenda', linhas)
  um('legendas').append(el)
  return { a, b, el }
})

if (CREDITO) fim.append(Object.assign(document.createElement('p'), { id: 'credito', textContent: CREDITO }))

let cena, filme, parede, site, pousoFinal
const palco = um('cena')
const tela = um('filme').getContext('2d', { colorType: 'float16', alpha: false })

window.preparar = async (de, ate) => {
  await document.fonts.load('800 80px Archivo')
  if (de < T.volta[1] + 0.2) {
    cena = await criarCena(palco, {
      dados: fetch('/cena/linha.bin'),
      graus: [linhaNua.superficie, linhaIsolada.superficie, PREMISSAS.ambiente],
      pagina: [214 / 255, 219 / 255, 221 / 255],
    })
    cena.redimensionar(NITIDEZ * 2)
    Object.assign(um('filme'), { width: LARGURA * NITIDEZ, height: ALTURA_TELA * NITIDEZ })
    filme = criarFilme()
  }
  if (ate > T.recuo[0]) parede = await criarParede(um('parede'), { largura: LARGURA, altura: ALTURA_TELA, escala: NITIDEZ, desenho: MARCA, marca: MARCA_FIM })
  if (ate > POUSO[0] && de < T.sai[1]) {
    iframe.src = '/'
    await new Promise((r) => { iframe.onload = r })
    site = await criarSite(iframe)
    // adianta o site até o começo do trecho, sem fotografar
    for (let t = INICIO; t < de; t += 1 / QUADROS) { await site.levar(t); await quadroReal() }
  }
}

/** `linha`: a altura da linha da câmera térmica, em px do vídeo; sem ela, vale a do roteiro. */
const filmar = (t, linha = filme(t).cortina * ALTURA_TELA) => {
  const corte = linha >= ALTURA_TELA ? ALTURA_TELA / 2 + 2 : linha / 2
  for (let i = 0; i < BORRAO; i++) {
    const e = filme(t + ((i + 0.5) / BORRAO - 0.5) * (OBTURADOR / QUADROS))
    e.corte = corte
    cena.desenhar(e, Math.floor(t * 10) / 10 + 0.03)
    tela.globalAlpha = 1 / (i + 1)
    tela.drawImage(palco, 0, 0)
  }
  document.documentElement.style.setProperty('--corte', `${Math.min(ALTURA_TELA, corte * 2)}px`)
}

/** Onde o celular está: [x, y, escala, raio do canto], em px do vídeo. O zoom usa `base`, o instante do quadro, e não muda entre as fotos dele. */
const lugar = (t, base = t) => {
  const k = suave(faixa(t, ...T.recuo))
  const avanca = 1 + 0.028 * suave(faixa(t, 10.95, T.recuo[0] + 0.15)) * (1 - k) // chega mais perto antes de recuar
  let escala = CHEIO * (CELULAR.escala / CHEIO) ** k * avanca
  for (const [a, b, para] of aproxima) escala = entre(escala, para, suave(faixa(base, a, b)))
  const y = CELULAR.y * Math.min(1, (CHEIO - escala) / (CHEIO - CELULAR.escala))
  return [(LARGURA - 360 * escala) / 2, (t < T.recuo[1] ? y : CELULAR.y) + parte(faixa(t, ...T.sai)) * 1500, escala, CELULAR.raio * chega(k)]
}

const textosDoFilme = (t) => {
  const e = filme(t)
  for (const { a, b, els } of textos) for (const el of els) dilatar(el, t, a, b)
  for (const { a, b, els, seca } of frases) for (const el of els) {
    if (seca) { el.hidden = t < a || t >= b; el.style.opacity = 1 - faixa(t, b - 0.14, b) } else dilatar(el, t, a, b, 125)
  }
  // o número aparece com o tubo, some enquanto a câmera muda e volta para cair
  const pousa = cubica(faixa(t, ...POUSO))
  const g = temperatura(t)
  const mostra = t < T.naoVe || (t >= 6 && t < 10.95)
  numeros.forEach((el) => {
    el.hidden = !mostra
    if (!mostra) return
    el.textContent = grau(g)
    const nasce = t < 3 ? chega(faixa(t, -0.12, 0.55)) : chega(faixa(t, 6, 6.42))
    const largo = entre(76, 125, limitar((g - FRIO) / (QUENTE - FRIO)))
    el.style.fontStretch = `${entre(62, largo, nasce).toFixed(2)}%`
    el.style.opacity = t < 3 ? 1 - faixa(t, T.naoVe - 0.1, T.naoVe) : faixa(t, 5.98, 6.08)
    el.style.letterSpacing = `${t < 3 ? -0.04 : entre(-0.016, -0.028, pousa)}em` // ao cair, mais folga: o 1 e o 4 não se tocam
    el.style.wordSpacing = `${0.05 * faixa(QUENTE - g, 0, QUENTE - FRIO)}em`
    el.style.transform = ''
    if (pousa > 0) {
      if (!pousoFinal) {
        const r = document.createRange()
        r.selectNodeContents(el)
        const [de, caixa, para] = [r.getBoundingClientRect(), el.getBoundingClientRect(), site.pouso()]
        const s = (para.height * CHEIO) / de.height
        pousoFinal = [para.left * CHEIO - caixa.left - (de.left - caixa.left) * s, para.top * CHEIO - caixa.top - (de.top - caixa.top) * s, s]
      }
      const [x, y, s] = pousoFinal
      el.style.transform = `translate(${x * pousa}px, ${y * pousa}px) scale(${entre(1, s, pousa)})`
    }
  })
  for (const el of notas) { el.hidden = t < 6.3 || t >= 10.2; el.style.opacity = 0.86 * Math.min(faixa(t, 6.3, 6.6), 1 - faixa(t, 10.05, 10.2)) }
  const some = 1 - faixa(t, T.site, T.site + 0.3)
  nevoas[0].style.opacity = some
  nevoas[1].style.opacity = some

  // a mira lê o tubo
  mira.hidden = t < T.mira - 0.12 || t > T.viagem[0] + 0.2
  if (!mira.hidden) {
    const x = 1.05
    const [dy, dz] = [e.olho[1], e.olho[2] - MEDIDA.z]
    const l = Math.hypot(dy, dz)
    const [mx, my] = projetar(e, LARGURA / ALTURA_TELA, [x, (dy / l) * MEDIDA.tubo, MEDIDA.z + (dz / l) * MEDIDA.tubo])
    mira.style.transform = `translate(${mx * LARGURA}px, ${my * ALTURA_TELA}px) scale(${entre(1.7, 1, chega(faixa(t, T.mira - 0.12, T.mira + 0.1)))})`
    mira.style.opacity = Math.min(faixa(t, T.mira - 0.12, T.mira), 1 - faixa(t, T.viagem[0], T.viagem[0] + 0.18))
    mira.lastElementChild.textContent = grau(QUENTE)
  }
}

window.quadro = async (t) => {
  // as fotos que formam um mesmo quadro têm os mesmos letreiros: a letra que dilata não deixa eco
  const letreiro = Math.floor(t * QUADROS + 1e-4) / QUADROS
  const comFilme = t < T.volta[1] + 0.1
  const comSite = t >= INICIO + 1 / QUADROS && t < T.sai[1]
  um('filme').hidden = fria.hidden = quente.hidden = !comFilme
  if (comSite) await site.levar(t)
  if (comFilme) { filmar(t); textosDoFilme(t) } else mira.hidden = true

  // o site: primeiro só o texto por cima do filme, depois a tela toda, depois na mão
  const [x, y, escala, raio] = lugar(t, letreiro)
  aparelho.style.transform = `translate(${x}px, ${y}px) scale(${escala})`
  aparelho.style.borderRadius = `${raio / escala}px`
  aparelho.style.opacity = comSite ? suave(faixa(t, T.site, T.site + 0.3)) : 0
  const naMao = comSite && t >= T.recuo[0]
  moldura.hidden = !naMao
  if (naMao) {
    const b = 11
    Object.assign(moldura.style, { left: `${x - b}px`, top: `${y - b}px`, width: `${360 * escala + 2 * b}px`, height: `${640 * escala + 2 * b}px`, borderRadius: `${raio + b}px` })
  }
  const toque = naMao && site.dedo(t)
  dedo.hidden = !toque
  if (toque) {
    dedo.style.transform = `translate(${x + toque.x * escala}px, ${y + toque.y * escala}px) scale(${entre(1, 0.74, toque.forca)})`
    dedo.style.opacity = toque.opacidade
  }

  for (const { a, b, el } of faixas) dilatar(el, letreiro, a, b, 108)

  // a parede: esquenta na chegada do celular, mais ainda com a câmera térmica ligada e a cada toque
  if (parede && t >= T.recuo[0]) {
    const pulso = [T.toque, T.arrasto[1], ...T.servicos, T.enviar].reduce((s, q) => s + (t >= q ? Math.exp(-(t - q) * 5) : 0), 0)
    const calor = suave(faixa(t, 12.1, 13)) * (0.72 + 0.28 * faixa(t, T.toque, T.toque + 0.5) + 0.22 * Math.min(1, pulso)) * (1 - 0.6 * faixa(t, ...T.sai))
    parede({
      tempo: t, aparelho: [x, y, 360 * escala, 640 * escala, raio], calor,
      frente: entre(-0.12, 1.3, faixa(t, T.nome[0], T.nome[1] + 0.25)), nome: suave(faixa(t, T.sai[0] + 0.1, T.nome[0] + 0.05)),
    })
  }
  fim.hidden = letreiro < T.anuncio - 0.1
  ;[...fim.children].forEach((el, i) => {
    const a = [T.anuncio, T.anuncio, T.bio, T.bio + 0.25][i]
    const k = chega(faixa(letreiro, a, a + 0.42))
    el.style.opacity = faixa(letreiro, a - 0.02, a + 0.1)
    for (const l of el.children.length ? el.children : [el]) l.style.fontStretch = `${entre(62, [116, 122, 108, 104][i], k).toFixed(2)}%`
  })
  await quadroReal()
  await quadroReal()
}

/**
 * { fotos }                     quantas fotos tirar enquanto o obturador está aberto; o quadro é a média delas
 * { fotos: 2, rolagem, tela }   a página inteira rola: a primeira e a última bastam, esticadas pelos px que ela andou
 */
window.amostras = (t) => {
  if (t < T.recuo[0]) return { fotos: 1 }
  const fim = t + OBTURADOR / QUADROS
  const [a, b] = [lugar(t), lugar(fim, t)]
  const celular = Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2]) * 640
  const rolagem = site && t < T.sai[0] ? Math.round((site.rolagem(fim) - site.rolagem(t)) * a[2]) : 0
  if (celular < 2 && Math.abs(rolagem) < 2) return { fotos: 1 }
  if (celular < 2 && site.inteira(t) && site.inteira(fim)) return { fotos: 2, rolagem, tela: [a[0], a[1], 360 * a[2], 640 * a[2], a[3]] }
  return { fotos: limitar(Math.ceil(Math.max(celular, Math.abs(rolagem)) / 6), 3, 24) }
}
/** A capa: a cena partida pela linha da câmera térmica, que também corta o título. O que importa fica no meio, que é o que aparece na grade do perfil. */
window.capa = async () => {
  const t = 3.9
  await quadro(t)
  for (const el of [...fria.children, ...quente.children]) el.hidden = !el.classList.contains('nevoa')
  for (const camada of [fria, quente]) {
    por(camada, 'titulo', ['Nosso', 'novo site', 'está no ar.'])
    por(camada, 'assina', 'Baracho Soluções e Serviços')
  }
  filmar(t, 1238)
  await quadroReal()
  await quadroReal()
}
document.title = 'pronto'
