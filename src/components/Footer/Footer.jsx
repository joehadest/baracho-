import { useEffect, useRef } from 'preact/hooks'
import { paginas } from '../../data/menu'
import { INSTAGRAM, WHATSAPP } from '../../data/contato'
import Arrow from '../ui/Arrow'
import { ALTURA, MARCA } from './marca'
import './footer.css'

const Footer = () => {
  const canvas = useRef(null)
  const marca = useRef(null)

  useEffect(() => {
    let parede
    let vivo = true
    const io = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return
      io.disconnect()
      import('./parede')
        .then(({ criarParede }) => criarParede(canvas.current, marca.current))
        .then((pronta) => { if (vivo) parede = pronta; else pronta?.destruir() })
        .catch(() => {}) // sem a parede, fica a marca em SVG
    }, { rootMargin: '500px' })
    io.observe(canvas.current)
    return () => { vivo = false; io.disconnect(); parede?.destruir() }
  }, [])

  return (
    <footer class="rodape" data-mundo="termico">
      <canvas ref={canvas} aria-hidden="true" />
      <div class="rodape-links">
        <nav aria-label="Rodapé">
          <ul>{paginas.map(([nome, href]) => <li key={href}><a href={href}>{nome}</a></li>)}</ul>
        </nav>
        <ul>
          <li><a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">Instagram <Arrow direction="ne" size={16} /></a></li>
          <li><a href={WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp <Arrow direction="ne" size={16} /></a></li>
        </ul>
      </div>
      <svg ref={marca} class="rodape-marca" viewBox={`0 0 1000 ${ALTURA}`} aria-hidden="true">
        <path d={MARCA} fill="url(#rodape-calor)" />
        <linearGradient id="rodape-calor"><stop stop-color="#e02a2b" /><stop offset=".5" stop-color="#96168f" /><stop offset="1" stop-color="#5a1190" /></linearGradient>
      </svg>
      <div class="rodape-fim">
        <p>© {new Date().getFullYear()} Baracho Soluções e Serviços</p>
        <a href="#home">Voltar ao início <Arrow direction="up" size={16} /></a>
      </div>
    </footer>
  )
}

export default Footer
