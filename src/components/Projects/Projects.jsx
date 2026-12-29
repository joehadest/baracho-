import { useEffect, useRef, useState } from 'preact/hooks'
import { estados, obras } from '../../data/fieldwork'
import { caixa, contorno, linha, paradas } from '../../data/mapa'
import Lightbox, { abrirFoto } from '../ui/Lightbox'
import './projects.css'

const fim = estados.length - 1
const limitar = (v) => Math.min(1, Math.max(0, v))

const Projects = () => {
  const lista = useRef(null)
  const quente = useRef(null)
  const [atual, setAtual] = useState(0)
  const [aberta, setAberta] = useState(null)

  // O vapor desce a costa junto com a rolagem. Em tela larga o mapa acompanha a lista, e a ponta
  // fica no estado que está na tela; no celular ele percorre a linha toda enquanto o mapa passa.
  useEffect(() => {
    const itens = [...lista.current.children]
    const largo = matchMedia('(min-width: 60rem)')
    const paradasEm = estados.map(({ uf }) => paradas[uf].em)
    let quadro = 0
    const medir = () => {
      quadro = 0
      const alto = innerHeight
      const secao = lista.current.parentElement.getBoundingClientRect()
      if (secao.top > alto || secao.bottom < 0) return
      let ponta
      if (largo.matches) {
        const meio = alto * 0.55
        const centros = itens.map((el) => {
          const r = el.getBoundingClientRect()
          return r.top + Math.min(r.height / 2, alto * 0.4)
        })
        const i = Math.max(0, centros.findLastIndex((c) => c <= meio))
        const k = i < fim ? limitar((meio - centros[i]) / (centros[i + 1] - centros[i])) : 0
        ponta = paradasEm[i] + (paradasEm[Math.min(i + 1, fim)] - paradasEm[i]) * k
      } else {
        const r = quente.current.ownerSVGElement.getBoundingClientRect()
        ponta = limitar((alto * 0.62 - (r.top + r.height / 2)) / (alto * 0.44))
      }
      quente.current.style.setProperty('--ponta', Math.max(0.012, ponta).toFixed(4))
      let perto = 0
      paradasEm.forEach((em, i) => { if (Math.abs(em - ponta) < Math.abs(paradasEm[perto] - ponta)) perto = i })
      setAtual(perto)
    }
    const rolar = () => { quadro ||= requestAnimationFrame(medir) }
    medir()
    addEventListener('scroll', rolar, { passive: true })
    addEventListener('resize', rolar)
    return () => {
      removeEventListener('scroll', rolar)
      removeEventListener('resize', rolar)
      cancelAnimationFrame(quadro)
    }
  }, [])

  return (
    <section id="projects" class="obras" data-mundo="visivel">
      <h2>Do Ceará ao Rio Grande do Sul</h2>

      <div class="obras-mapa" aria-hidden="true">
        <svg viewBox={caixa}>
          <path class="pais" d={contorno} />
          <path class="cano" d={linha} pathLength="1" />
          <path class="miolo" d={linha} pathLength="1" />
          <g ref={quente} class="vapor">
            {[...Array(7)].map((_, i) => <path key={i} d={linha} pathLength="1" style={{ '--n': i }} />)}
          </g>
          {estados.map(({ uf }, i) => (
            <g key={uf} class="flange" data-atual={i === atual} style={{ transform: `translate(${paradas[uf].x}px, ${paradas[uf].y}px)` }}>
              <circle r="2" />
            </g>
          ))}
        </svg>
        <p>{estados.map(({ uf }, i) => <b key={uf} data-atual={i === atual}>{uf}</b>)}</p>
      </div>

      <ol ref={lista} id="destaques" class="obras-lista">
        {estados.map(({ uf, nome, fotos }) => (
          <li key={uf} data-fotos={fotos.length}>
            <h3>{nome}</h3>
            {fotos.map((f) => {
              const obra = obras.findIndex((o) => o.id === f.id)
              return (
                <button key={f.id} type="button" class="obra" data-larga={f.w / f.h > 1.6}
                  onClick={(e) => abrirFoto(e.currentTarget.querySelector('img'), f, () => setAberta(obra))}>
                  <img src={`/images/campo/${f.id}.webp`} srcset={`/images/campo/${f.id}-sm.webp 420w, /images/campo/${f.id}.webp ${f.w}w`}
                    sizes={fotos.length === 2 || (fotos.length === 3 && f.w / f.h < 1.6) ? '(min-width: 60rem) 29vw, 92vw' : '(min-width: 60rem) 58vw, 100vw'}
                    width={f.w} height={f.h} alt="" loading="lazy" decoding="async" />
                  <strong>{f.title}</strong>
                  <span>{f.location}. {f.description}</span>
                </button>
              )
            })}
          </li>
        ))}
      </ol>
      <Lightbox items={obras} index={aberta} onChange={setAberta} onClose={() => setAberta(null)} />
    </section>
  )
}

export default Projects
