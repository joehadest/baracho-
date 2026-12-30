import { criarCena } from './cena'
import { projetar } from './matriz'
import { criarRoteiro, PECA_EM_PE } from './roteiro'

/**
 * Liga a cena à página: rolagem → roteiro → quadro.
 *
 * Só desenha quando algo muda. Com a página parada, refaz apenas o ruído do sensor,
 * a 9 quadros por segundo, que é a taxa de uma câmera térmica portátil. Fora da tela, para.
 */
const RUIDO = 1000 / 9
const PAGINA = [214 / 255, 219 / 255, 221 / 255] // --alu, em index.css

const limitar = (v, a, b) => Math.min(b, Math.max(a, v))
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

export const montarPalco = async ({ dados, secao, canvas, capitulos, graus, aoPrimeiro, aoMedir, aoTrocar, aoPerder, signal }) => {
  const cena = await criarCena(canvas, { dados, graus, pagina: PAGINA, signal })
  const roteiro = criarRoteiro()
  const calmo = matchMedia('(prefers-reduced-motion: reduce)')
  const grosso = matchMedia('(pointer: coarse)').matches
  const olho = secao.querySelector('.olho')

  let escala = Math.min(devicePixelRatio, grosso ? 1.6 : 1.75)
  let marcos = [0] // rolagem em que cada capítulo está no centro da tela
  let topos = [0] // onde cada um começa, em px do documento
  let fimSecao = 0
  let subidas = []
  let recuos = []
  let textos = [] // títulos, parágrafos e links, e a altura da tela em que cada um se apaga
  let largura = 1
  let altura = 1
  let alta = false // tela em pé

  const medir = () => {
    largura = canvas.clientWidth
    altura = canvas.clientHeight
    alta = largura / altura < 0.9
    const caixas = capitulos.map((el) => el.getBoundingClientRect())
    marcos = caixas.map((r, i) => (i ? r.top + scrollY + r.height / 2 - innerHeight / 2 : 0))
    topos = caixas.map((r) => r.top + scrollY)
    fimSecao = caixas.at(-1).bottom + scrollY
    // tela em pé e baixa: o texto começaria em cima da peça, então a imagem sobe o que falta (até o cabeçalho)
    subidas = alta ? PECA_EM_PE.map(([centro, fim], i) => {
      const texto = capitulos[i].firstElementChild.getBoundingClientRect().top + scrollY - marcos[i]
      return limitar(fim + (8 - texto) / altura, 0, Math.max(0, centro - 148 / altura))
    }) : []
    // janela quase quadrada ou muito baixa: o ponto de leitura cairia fora da tela, em cima da régua ou atrás do botão,
    // então recua pela linha até caber
    const botao = parseFloat(getComputedStyle(olho).top) + olho.offsetHeight + 4
    const direita = alta ? largura - 44 : secao.querySelector('.regua').getBoundingClientRect().left - canvas.getBoundingClientRect().left - 84
    const antesDoBotao = olho.getBoundingClientRect().left - canvas.getBoundingClientRect().left - 42 // ele alarga quando vira "Ver a olho nu"
    recuos = capitulos.map(() => 0)
    const cabe = (i) => {
      const e = roteiro(i, alta, [0, 0], subidas, recuos)
      const [x, y] = projetar(e, largura / altura, e.mira)
      return x * largura < (y * altura < botao + 20 ? antesDoBotao : direita)
    }
    capitulos.forEach((_, i) => { while (!cabe(i) && recuos[i] < 4) recuos[i] += 0.05 })
    // Texto sobre texto não se lê: na subida, cada um se apaga antes do que encontraria no caminho. Em pé, o botão
    // e a régua abaixo do cabeçalho. Deitada, os links, que ficam à direita, encontram o botão ou a régua.
    // No repouso do capítulo o texto está sempre inteiro.
    const cabecalho = 76
    const regua = secao.querySelector('.regua').getBoundingClientRect().bottom - canvas.getBoundingClientRect().top + 4
    const escrito = document.createRange()
    textos = capitulos.slice(0, -1).flatMap((cap, i) => [...cap.querySelectorAll('h1, h2, p, a')].map((el) => {
      const limites = alta ? [botao, Math.max(botao, regua + 22)] : el.matches('a') ? [botao, regua] : [cabecalho, cabecalho]
      escrito.selectNodeContents(el)
      const topo = el.getBoundingClientRect().top + scrollY
      const { right: direita } = escrito.getBoundingClientRect()
      return { el, topo, alto: el.offsetHeight, direita, repouso: topo - marcos[i], limites } // limites: [a olho nu, câmera térmica]
    }))
    if (cena.redimensionar(escala)) refazer = true
    acordar()
  }

  const capituloEm = (y) => {
    const i = marcos.findLastIndex((m) => y >= m)
    if (i < 0) return 0
    if (i >= marcos.length - 1) return marcos.length - 1
    return i + (y - marcos[i]) / (marcos[i + 1] - marcos[i])
  }

  /* ---------- estado ---------- */
  let s = null
  let nu = 1 // 1 a olho nu, como o site abre · 0 câmera térmica (botão)
  let nuAlvo = 1
  let aberto = false // o primeiro quadro já saiu
  let refazer = true
  let emTela = true
  let raf = 0
  let timer = 0
  let antes = 0
  let emSequencia = false // o quadro anterior já pediu este, então o intervalo entre eles é o tempo de um quadro

  const mouse = { x: 0.5, y: 0.5, em: -Infinity, dx: 0, dy: 0 } // posição, última vez que se mexeu, deslocamento suave
  const rastro = { de: null, ate: null, vivo: 0 }
  const mira = { x: 0.5, y: 0.5, graus: null, lida: 0 }

  // Mede quadros enquanto há movimento. Se a placa não acompanha, desce a resolução;
  // se nem na menor ela dá conta, entrega a vez para as imagens prontas.
  const cheia = escala
  const MENOR = 0.8
  let tempos = []
  let soma = 0
  let primeiro = 0 // o tempo de quadro que fez a resolução começar a cair
  let vigiando = true
  const vigiar = (dt) => {
    soma += dt
    if (tempos.push(dt) < 30 && (soma < 1 || tempos.length < 6)) return
    const tipico = tempos.sort((a, b) => a - b)[tempos.length >> 1] // mediana: um engasgo isolado não conta
    tempos = []
    soma = 0
    if (!vigiando || tipico < 0.026) return
    if (escala > MENOR) {
      primeiro ||= tipico
      escala = tipico > 0.07 ? MENOR : Math.max(MENOR, escala * 0.8)
    } else if (tipico > 0.07) return aoPerder?.()
    else if (tipico > primeiro * 0.9) {
      // com um quinto dos pixels e nada mudou: não é a placa, é o aparelho segurando os quadros para poupar bateria
      vigiando = false
      escala = cheia
    } else return
    if (cena.redimensionar(escala)) refazer = true
  }

  const quadro = (agora) => {
    raf = 0
    if (!emTela || document.hidden) { emSequencia = false; return }
    const intervalo = (agora - antes) / 1000
    const dt = emSequencia ? Math.min(0.1, intervalo) : 1 / 60
    antes = agora
    if (emSequencia) vigiar(intervalo)
    if (signal.aborted) return

    // capítulo, com inércia
    const rolagem = scrollY
    const destino = capituloEm(rolagem)
    const passo = 1 - Math.exp(-dt * 7.5)
    if (calmo.matches) s = Math.round(destino)
    else if (s === null) s = destino
    else s += (destino - s) * passo
    if (Math.abs(destino - s) < 0.0004) s = destino
    const andando = !calmo.matches && s !== destino

    // olho nu
    const kNu = limitar(nu + Math.sign(nuAlvo - nu) * dt * 1.25, Math.min(nu, nuAlvo), Math.max(nu, nuAlvo))
    const trocando = kNu !== nu
    nu = calmo.matches ? nuAlvo : kNu

    // paralaxe do ponteiro
    const [ax, ay] = grosso || calmo.matches ? [0, 0] : [mouse.x * 2 - 1, mouse.y * 2 - 1]
    mouse.dx += (ax - mouse.dx) * passo * 0.5
    mouse.dy += (ay - mouse.dy) * passo * 0.5
    const balanco = Math.abs(ax - mouse.dx) + Math.abs(ay - mouse.dy) > 0.004

    const e = roteiro(s, alta, [mouse.dx, mouse.dy], subidas, recuos)

    // topo do canvas na tela: preso em 0, e sobe com a seção no final
    const topo = Math.max(0, -rolagem) + Math.min(0, fimSecao - rolagem - altura)
    const chegada = topos.at(-1) - rolagem - topo // o último capítulo é a olho nu
    const cortina = nu ? altura * (1 - ease(nu)) : altura + 2 // em repouso, fora da tela: nem um fio da linha aparece
    e.corte = Math.min(chegada, cortina)
    if (trocando) {
      // a mesma linha que corta a cena corta as letras e a névoa de cada capítulo
      const meio = nu > 0 && nu < 1
      secao.toggleAttribute('data-trocando', meio)
      capitulos.forEach((el, i) => el.style.setProperty('--c', meio ? `${cortina - (topos[i] - rolagem - topo)}px` : nu ? '0px' : '100%'))
    }
    // a troca sobe pela tela: o texto muda de cor quando ela passa por ele, o cabeçalho por último
    const [texto, cabeca] = [altura * (s < 0.5 ? 0.8 : 0.5), 34].map((y) => (cortina > y ? 'termico' : 'visivel'))
    if (texto + cabeca !== ultimo.mundo) aoTrocar?.(texto, cabeca)
    ultimo.mundo = texto + cabeca
    secao.toggleAttribute('data-fim', chegada < altura * 0.3) // a troca de olho já não faz sentido
    const termica = e.corte > 0
    if (e.corte !== ultimo.corte) secao.style.setProperty('--corte', `${Math.max(0, e.corte)}px`)

    // a névoa da abertura se desfaz na rolagem, para a cena seguinte não chegar atrás de uma parede clara
    const nevoa = limitar(1.12 - rolagem / (altura * 0.55), 0.42, 1).toFixed(2)
    if (nevoa !== ultimo.nevoa) capitulos[0].style.setProperty('--nevoa', nevoa)
    ultimo.nevoa = nevoa

    // o botão responde à inércia da rolagem e ao avanço pelos capítulos, como vidro flutuando sobre a cena
    const vel = calmo.matches ? 0 : limitar((destino - s) * 2.6, -1, 1)
    const [v, c] = [Math.abs(vel) < 0.006 ? '0' : vel.toFixed(3), limitar(s / 3.5, 0, 1).toFixed(3)]
    if (v !== ultimo.vel) olho.style.setProperty('--vel', v)
    if (c !== ultimo.curso) olho.style.setProperty('--curso', c)
    ultimo.vel = v
    ultimo.curso = c

    for (const t of textos) {
      const limite = t.limites[0] * nu + t.limites[1] * (1 - nu)
      const [inteiro, apagado] = [Math.min(limite + 90, t.repouso), Math.min(limite, t.repouso - 48)]
      t.y = t.topo - rolagem - topo // na tela
      const o = limitar((t.y - apagado) / (inteiro - apagado), 0, 1)
      if (o === t.o) continue
      t.o = o
      t.el.style.opacity = o < 1 ? o.toFixed(2) : ''
      t.el.style.pointerEvents = o < 0.4 ? 'none' : ''
    }

    // rastro de calor do ponteiro
    const aquecendo = rastro.vivo > agora && termica && !calmo.matches
    if (aquecendo) {
      const forca = rastro.ate ? Math.min(1, 0.75 * dt * 60) : 0
      cena.aquecer(rastro.de ?? [0, 0], rastro.ate ?? rastro.de ?? [0, 0], forca, dt)
      rastro.de = rastro.ate ?? rastro.de
      rastro.ate = null
    }

    const mexeu = andando || trocando || balanco || refazer || destino !== ultimo.s || e.corte !== ultimo.corte
    ultimo.s = destino
    ultimo.corte = e.corte
    refazer = false
    if (mexeu || termica) cena.desenhar(e, calmo.matches ? 0.5 : (agora / 1000) % 97, !mexeu)
    if (!aberto) aoPrimeiro?.(s < 0.5 && !calmo.matches)
    aberto = true

    // leitura do ponto: segue o ponteiro; sem ele, volta para a linha
    const livre = agora - mouse.em > 2600
    const [mx, my] = livre ? projetar(e, largura / altura, e.mira) : [mouse.x, mouse.y]
    const puxa = calmo.matches ? 1 : 1 - Math.exp(-dt * (livre ? 5 : 26))
    mira.x += (mx - mira.x) * puxa
    mira.y += (my - mira.y) * puxa
    const seguindo = Math.abs(mx - mira.x) + Math.abs(my - mira.y) > 0.0008
    const [lx, ly] = [mira.x * largura, mira.y * altura]
    const atras = textos.some((t) => t.o > 0.05 && ly + 14 > t.y && ly - 44 < t.y + t.alto && lx - 90 < t.direita) // há texto na frente da leitura
    const lida = cena.lido()
    if (lida !== null) mira.graus = lida
    const naTermica = ly < e.corte - 8 // abaixo do corte não há temperatura para ler
    if (naTermica && agora - mira.lida > 90) { cena.ler(mira.x, mira.y); mira.lida = agora }
    aoMedir?.({ x: lx, y: ly, graus: mira.graus, livre, visivel: naTermica && !(livre && atras) })

    emSequencia = andando || trocando || balanco || aquecendo || (seguindo && termica)
    if (emSequencia) pedir()
    else if (termica && !calmo.matches) timer = setTimeout(pedir, RUIDO)
    else if (termica && mira.graus === null) timer = setTimeout(pedir, 60)
  }
  const ultimo = { s: null, corte: null, mundo: 'visivelvisivel' }

  const pedir = () => { raf ||= requestAnimationFrame(quadro) }
  const acordar = () => { clearTimeout(timer); pedir() }

  /* ---------- eventos ---------- */
  const opt = { signal, passive: true }
  const ponto = (ev) => {
    const r = canvas.getBoundingClientRect()
    return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height]
  }
  const aquecerEm = (p) => {
    rastro.ate = p
    rastro.de ??= p
    rastro.vivo = performance.now() + 5000
  }
  secao.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch') return
    ;[mouse.x, mouse.y] = ponto(ev)
    mouse.em = performance.now()
    aquecerEm([mouse.x, mouse.y])
    acordar()
  }, opt)
  secao.addEventListener('pointerleave', () => { mouse.em = -Infinity; mouse.x = mouse.y = 0.5; acordar() }, opt)
  // no toque, o dedo que rola a página deixa o calor da mão na tela
  secao.addEventListener('touchstart', (ev) => { rastro.de = null; aquecerEm(ponto(ev.touches[0])); acordar() }, opt)
  secao.addEventListener('touchmove', (ev) => { aquecerEm(ponto(ev.touches[0])); acordar() }, opt)
  addEventListener('scroll', acordar, opt)
  document.addEventListener('visibilitychange', acordar, { signal })
  calmo.addEventListener('change', acordar, { signal })
  canvas.addEventListener('webglcontextlost', () => aoPerder?.(), { signal })

  const io = new IntersectionObserver(([x]) => { emTela = x.isIntersecting; if (emTela) acordar() })
  io.observe(canvas)
  const ro = new ResizeObserver(medir)
  ro.observe(secao)
  ro.observe(canvas)
  signal.addEventListener('abort', () => {
    io.disconnect()
    ro.disconnect()
    cancelAnimationFrame(raf)
    clearTimeout(timer)
    for (const { el } of textos) el.style.opacity = el.style.pointerEvents = ''
    capitulos[0].style.removeProperty('--nevoa')
    olho.style.removeProperty('--vel')
    olho.style.removeProperty('--curso')
    cena.destruir()
  })
  medir()

  return { termica: (sim) => { nuAlvo = sim ? 0 : 1; acordar() } }
}
