import { useEffect, useRef, useState } from 'preact/hooks'
import { LINHA, linhaComLa, linhaIsolada, linhaNua, PREMISSAS } from '../../lib/calor'
import { FAIXA, naEscala } from '../../lib/termico'
import { grau, numero, watt } from '../../lib/formato'
import Arrow from '../ui/Arrow'
import './hero.css'

const reducao = Math.round((1 - linhaIsolada.watts / linhaNua.watts) * 100)
const marcas = [180, 150, 120, 90, 60, 30]

const Hero = () => {
  const secao = useRef(null)
  const canvas = useRef(null)
  const mira = useRef(null)
  const cursor = useRef(null)
  const palco = useRef(null)
  const escolha = useRef(false) // vale mesmo se o clique vier antes de a cena ficar pronta
  const [termica, setTermica] = useState(false)
  const [mundo, setMundo] = useState(['visivel', 'visivel']) // do texto e do cabeçalho

  useEffect(() => {
    const el = secao.current
    const fim = new AbortController()
    // sem WebGL2, ou se a placa de vídeo cair no meio do caminho: ficam as imagens prontas
    const cair = () => {
      fim.abort()
      setMundo(['visivel', 'visivel'])
      el.dataset.cena = 'fixa'
    }
    let exibido = [] // x, y, modo e texto que já estão na tela

    // a geometria desce junto com o código, não depois dele
    const dados = fetch('/cena/linha.bin', { signal: fim.signal })
    dados.catch(() => {}) // a falha é tratada por quem lê
    // Abrir o WebGL ocupa a GPU por um instante, e seguraria até o primeiro quadro da página.
    // Então ele espera o navegador avisar que o texto e o pôster já apareceram.
    const pintada = new Promise((r) => {
      setTimeout(r, 1500)
      new PerformanceObserver(r).observe({ type: 'paint', buffered: true })
    })
    Promise.all([import('../../cena/palco'), pintada])
      .then(([{ montarPalco }]) => montarPalco({
        dados,
        secao: el,
        canvas: canvas.current,
        capitulos: [...el.querySelectorAll('.cap')],
        graus: [linhaNua.superficie, linhaIsolada.superficie, PREMISSAS.ambiente],
        signal: fim.signal,
        aoPrimeiro: (abrindo) => { el.dataset.cena = abrindo ? 'abrindo' : 'viva' },
        aoPerder: cair,
        aoTrocar: (...m) => setMundo(m),
        aoMedir: ({ x, y, graus, livre, visivel }) => {
          const estado = [x.toFixed(1), y.toFixed(1), !visivel || graus === null ? 'some' : livre ? 'linha' : 'mao', graus === null ? '' : numero(graus)]
          if (estado.join() === exibido.join()) return
          const el = mira.current
          el.style.translate = `${estado[0]}px ${estado[1]}px`
          el.dataset.modo = estado[2]
          el.dataset.lado = x > innerWidth - Math.min(256, innerWidth * 0.34) ? 'esquerda' : 'direita'
          if (estado[3] && estado[3] !== exibido[3]) {
            el.lastElementChild.firstElementChild.textContent = estado[3]
            cursor.current.style.setProperty('--t', naEscala(graus).toFixed(3))
          }
          exibido = estado
        },
      }))
      .then((p) => { palco.current = p; p.termica(escolha.current) })
      .catch((erro) => {
        if (fim.signal.aborted) return
        console.warn('Cena 3D indisponível:', erro)
        cair()
      })
    return () => fim.abort()
  }, [])

  const trocar = () => {
    escolha.current = !escolha.current
    setTermica(escolha.current)
    palco.current?.termica(escolha.current)
  }
  // o cabeçalho troca de cor junto
  useEffect(() => { dispatchEvent(new Event('baracho:mundo')) }, [mundo])

  return (
    <section id="home" ref={secao} class="linha" data-mundo={mundo[0]} data-cabeca={mundo[1]}>
      <div class="tela">
        <picture class="espera">
          <source media="(max-aspect-ratio: 9/10)" srcset="/cena/espera-alta.webp" width="1170" height="1300" />
          <img src="/cena/espera.webp" alt="" width="2340" height="1000" fetchpriority="high" decoding="async" />
        </picture>
        <canvas ref={canvas} role="img"
          aria-label="Linha de vapor em 3D, com um trecho de tubo descoberto. Conforme a página rola, a lã e o alumínio são montados sobre ele. O botão Ver o calor mostra a mesma cena numa câmera térmica." />
        <div class="visor" aria-hidden="true">
          <div class="regua" ref={cursor}>
            {marcas.map((m) => <span key={m} style={{ '--t': naEscala(m) }}>{m}</span>)}
            <i />
          </div>
          <p class="mira" ref={mira} data-modo="some"><i /><span><b>{numero(linhaNua.superficie)}</b> °C</span></p>
        </div>
      </div>
      <button type="button" class="olho" data-termica={termica || undefined} aria-pressed={termica} onClick={trocar}>
        <span class="olho-sinal" aria-hidden="true" />
        <span class="olho-rotulo" key={termica ? 'nu' : 'calor'}>{termica ? 'Ver a olho nu' : 'Ver o calor'}</span>
      </button>

      <div class="capitulos">
        <header class="cap cap-abertura">
          <h1><b>Baracho</b> <span>Isolamento térmico <br />e serviços industriais</span></h1>
          <p>Em todo o Brasil desde 2013.</p>
          <div class="acoes">
            <a class="botao" href="#contact">Pedir orçamento <Arrow direction="ne" /></a>
            <a class="elo" href="#perda">Calcular a perda</a>
          </div>
        </header>

        <article class="cap" style={{ '--largura': '118%' }}>
          <h2><b>{grau(linhaNua.superficie)}</b> <span>no tubo descoberto</span></h2>
          <p>
            O vapor entra a {grau(LINHA.fluido)}. Sem isolamento, cada metro desta linha de 8 polegadas
            joga {watt(linhaNua.watts)} no ar. É calor que já custou combustível.
          </p>
        </article>

        <article id="anatomia" class="cap" style={{ '--largura': '100%' }}>
          <h2>Primeiro, <span>a lã</span></h2>
          <p>
            Calhas de lã de rocha se fecham em volta do tubo, uma encostada na outra.
            Com {LINHA.espessura} mm, a superfície cai para {grau(linhaComLa.superficie)}.
          </p>
        </article>

        <article class="cap" style={{ '--largura': '84%' }}>
          <h2>Depois, <span>o alumínio</span></h2>
          <p>
            A chapa curvada na medida protege a lã da chuva e do pisoteio, e as cintas seguram tudo.
            Na válvula vai uma jaqueta térmica, que sai para a manutenção e volta para o lugar.
          </p>
        </article>

        <article class="cap cap-final" data-mundo="visivel" style={{ '--largura': '76%' }}>
          <h2><span>{grau(linhaIsolada.superficie)} por fora.</span> <span>{grau(LINHA.fluido)} por dentro.</span></h2>
          <div>
            <p>
              A mesma linha, agora isolada. A perda caiu {reducao}%:
              de {watt(linhaNua.watts)} para {watt(linhaIsolada.watts)} em cada metro.
            </p>
            <a class="elo" href="#perda">Calcular a perda da sua linha</a>
          </div>
        </article>
      </div>
    </section>
  )
}

export default Hero
