import { useEffect, useRef, useState } from 'preact/hooks'
import { paginas } from '../../data/menu'
import Arrow from '../ui/Arrow'
import Logo from '../ui/Logo'
import './header.css'


const Header = () => {
  const [mundo, setMundo] = useState('visivel')
  const [assina, setAssina] = useState(false) // na abertura o nome está no título; ele vem para cá quando o título sai
  const [recolhido, setRecolhido] = useState(false)
  const [aberto, setAberto] = useState(false)
  const menu = useRef(null)

  // Cor: acompanha o trecho da página que está passando por baixo do cabeçalho
  useEffect(() => {
    const titulo = document.querySelector('h1')
    const ver = () => {
      setAssina(titulo.getBoundingClientRect().top < 120)
      // o último na ordem do documento é o mais interno: um capítulo vale mais que a seção dele
      const embaixo = [...document.querySelectorAll('[data-mundo]:not(.cabecalho)')].findLast((el) => {
        const r = el.getBoundingClientRect()
        return r.top <= 34 && r.bottom > 34
      })
      setMundo(embaixo?.dataset.cabeca ?? embaixo?.dataset.mundo ?? 'visivel')
    }
    let y = scrollY
    let quadro = 0
    const rolar = () => {
      quadro ||= requestAnimationFrame(() => {
        quadro = 0
        if (Math.abs(scrollY - y) > 6) {
          setRecolhido(scrollY > y && scrollY > innerHeight * 0.7)
          y = scrollY
        }
        ver()
      })
    }
    ver()
    addEventListener('scroll', rolar, { passive: true })
    addEventListener('baracho:mundo', ver)
    return () => {
      removeEventListener('scroll', rolar)
      removeEventListener('baracho:mundo', ver)
      cancelAnimationFrame(quadro)
    }
  }, [])

  useEffect(() => {
    if (!aberto) return
    const el = menu.current
    const largo = matchMedia('(min-width: 60rem)')
    const fechar = () => setAberto(false)
    el.showModal()
    largo.addEventListener('change', fechar)
    return () => {
      largo.removeEventListener('change', fechar)
      el.close()
    }
  }, [aberto])

  const fechar = () => setAberto(false)

  return (
    <>
      <a class="pular" href="#services">Pular para os serviços</a>
      <header class="cabecalho" data-mundo={mundo} data-recolhido={recolhido && !aberto} data-assina={assina}>
        <Logo />
        <nav aria-label="Principal">
          {paginas.map(([nome, href]) => <a key={href} href={href}>{nome}</a>)}
        </nav>
        <a class="cabecalho-pedir" href="#contact"><span>Pedir </span>orçamento</a>
        <button type="button" class="cabecalho-menu" aria-haspopup="dialog" aria-expanded={aberto} aria-controls="menu" onClick={() => setAberto(true)}>
          Menu
        </button>
      </header>
      <dialog ref={menu} id="menu" class="menu" aria-label="Menu" onClose={fechar}>
        <div>
          <Logo onClick={fechar} />
          <button type="button" class="cabecalho-menu" onClick={fechar}>Fechar</button>
        </div>
        <nav aria-label="Menu">
          {paginas.map(([nome, href]) => <a key={href} href={href} onClick={fechar}>{nome}</a>)}
        </nav>
        <a class="botao" href="#contact" onClick={fechar}>Pedir orçamento <Arrow direction="ne" /></a>
      </dialog>
    </>
  )
}

export default Header
