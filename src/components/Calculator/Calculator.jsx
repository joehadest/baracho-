import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks'
import { calcular, ESPESSURAS, LINHA, PREMISSAS, TUBOS } from '../../lib/calor'
import { grau, numero } from '../../lib/formato'
import Arrow from '../ui/Arrow'
import './calculator.css'

const COMPRIMENTOS = [5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 750, 1000]
const LIMITE_TOQUE = 60 // °C, referência usual para superfície ao alcance das pessoas

const Deslizante = ({ rotulo, valor, detalhe, ...campo }) => {
  const id = useId()
  const parte = (campo.value - campo.min) / (campo.max - campo.min)
  return (
    <div class="deslizante">
      <label for={id}>{rotulo}</label>
      <output for={id}>{valor}{detalhe && <small>{detalhe}</small>}</output>
      <input id={id} type="range" {...campo} aria-valuetext={`${valor} ${detalhe ?? ''}`} style={{ '--p': parte }} />
    </div>
  )
}

const Calculator = () => {
  const [tubo, setTubo] = useState(TUBOS.findIndex((t) => t.de === LINHA.de))
  const [fluido, setFluido] = useState(LINHA.fluido)
  const [trecho, setTrecho] = useState(COMPRIMENTOS.indexOf(100))
  const [espessura, setEspessura] = useState(LINHA.espessura)
  const canvas = useRef(null)
  const corte = useRef(null)

  const { pol, de } = TUBOS[tubo]
  const metros = COMPRIMENTOS[trecho]
  const conta = useMemo(() => calcular({ fluido, de, espessura, metros }), [fluido, de, espessura, metros])
  const { nu, isolado, reducao, mwhAno } = conta
  const quente = isolado.superficie > LIMITE_TOQUE

  useEffect(() => {
    let vivo = true
    // só baixa e compila quando a seção se aproxima
    const io = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return
      io.disconnect()
      import('./corte')
        .then(({ criarCorte }) => criarCorte(canvas.current))
        .then((pronto) => {
          if (!vivo) return pronto?.destruir()
          corte.current = pronto
          pronto?.mostrar(ultimo.current)
        })
        .catch(() => {}) // sem o desenho, fica o degradê do CSS
    }, { rootMargin: '600px' })
    io.observe(canvas.current)
    return () => { vivo = false; io.disconnect(); corte.current?.destruir() }
  }, [])

  const ultimo = useRef(null)
  useEffect(() => {
    ultimo.current = [de / 2, de / 2 + espessura / 1000, fluido, nu.superficie, isolado.superficie, PREMISSAS.ambiente]
    corte.current?.mostrar(ultimo.current)
  }, [conta])

  const pedir = () => {
    dispatchEvent(new CustomEvent('baracho:pedido', {
      detail: {
        service: 'Isolamento térmico',
        message: `Linha de ${pol} (${numero(de * 1000)} mm), ${metros} m, fluido a ${fluido} °C.\nPela calculadora do site: ${espessura} mm de lã de rocha, perda de ${numero(nu.watts)} para ${numero(isolado.watts)} W/m.`,
      },
    }))
  }

  return (
    <section id="perda" class="perda" data-mundo="visivel">
      <h2>Quanto a sua linha perde?</h2>

      <div class="perda-corte">
        <canvas ref={canvas} role="img" aria-label={`Corte do tubo. Sem isolamento, a superfície fica a ${grau(nu.superficie)}. Com ${espessura} milímetros de lã, a ${grau(isolado.superficie)}.`} />
        <dl>
          <div>
            <dt>Sem isolamento</dt>
            <dd><b>{numero(nu.watts)}</b> W/m</dd>
            <dd>{grau(nu.superficie)} na superfície</dd>
          </div>
          <div>
            <dt>Com {espessura} mm de lã</dt>
            <dd><b>{numero(isolado.watts)}</b> W/m</dd>
            <dd>{grau(isolado.superficie)} na superfície</dd>
          </div>
        </dl>
      </div>

      <form class="perda-dados" onSubmit={(e) => e.preventDefault()}>
        <Deslizante rotulo="Diâmetro do tubo" valor={pol} detalhe={`${numero(de * 1000, 1)} mm`}
          min={0} max={TUBOS.length - 1} step={1} value={tubo} onInput={(e) => setTubo(+e.currentTarget.value)} />
        <Deslizante rotulo="Temperatura do fluido" valor={grau(fluido)}
          min={60} max={400} step={5} value={fluido} data-calor onInput={(e) => setFluido(+e.currentTarget.value)} />
        <Deslizante rotulo="Comprimento da linha" valor={`${numero(metros)} m`}
          min={0} max={COMPRIMENTOS.length - 1} step={1} value={trecho} onInput={(e) => setTrecho(+e.currentTarget.value)} />
        <fieldset>
          <legend>Espessura da lã</legend>
          <div>
            {ESPESSURAS.map((mm) => (
              <label key={mm}>
                <input type="radio" name="espessura" value={mm} checked={mm === espessura} onChange={() => setEspessura(mm)} />
                <span>{mm}<small> mm</small></span>
              </label>
            ))}
          </div>
        </fieldset>
      </form>

      <div class="perda-resultado">
        <p class="perda-total" aria-live="polite">
          <b>−{numero(reducao * 100)}%</b>
          <span>
            Em {numero(metros)} m de linha, são <strong>{numero(mwhAno, mwhAno < 100 ? 1 : 0)} MWh por ano</strong> que
            deixam de ir para o ar.
          </span>
        </p>
        <p class="perda-toque" data-quente={quente}>
          {quente
            ? `A chapa passa de ${LIMITE_TOQUE} °C, limite usual onde há gente circulando. Aumente a espessura.`
            : `A chapa fica abaixo de ${LIMITE_TOQUE} °C, limite usual onde há gente circulando.`}
        </p>
        <a class="botao" href="#contact" onClick={pedir}>Pedir orçamento com estes dados <Arrow direction="ne" /></a>
        <details>
          <summary>Como a conta é feita</summary>
          <p>
            Regime permanente, tubo horizontal, ar parado a {PREMISSAS.ambiente} °C e operação contínua
            ({numero(PREMISSAS.horas)} h por ano). Convecção natural por Churchill e Chu e radiação, com emissividade
            de {numero(PREMISSAS.emissividadeAco, 2)} no aço e {numero(PREMISSAS.emissividadeAluminio, 2)} no alumínio.
            A condutividade da lã de rocha varia com a temperatura. Válvulas, suportes, vento e juntas ficam de fora:
            use como ordem de grandeza. O dimensionamento da obra parte dos dados da sua planta.
          </p>
        </details>
      </div>
    </section>
  )
}

export default Calculator
