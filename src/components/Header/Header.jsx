import { useEffect, useRef, useState } from 'react'
import { lockScroll } from '../../lib/motion'
import { Arrow, Logo } from '../ui/Identity'
import Roll from '../ui/Roll'

const navItems = [
  { name: 'Início', href: '#home' },
  { name: 'Serviços', href: '#services' },
  { name: 'A Baracho', href: '#about' },
  { name: 'Projetos', href: '#projects' },
  { name: 'Contato', href: '#contact' },
]

const Header = () => {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('#home')
  const [hidden, setHidden] = useState(false)
  const dialog = useRef(null)

  useEffect(() => {
    let lastY = window.scrollY
    let frame
    const sections = navItems.map((item) => document.querySelector(item.href))
    const update = () => {
      frame = null
      const y = window.scrollY
      const index = sections.findLastIndex((el) => el && el.getBoundingClientRect().top <= window.innerHeight * 0.4)
      setActive(navItems[Math.max(index, 0)].href)
      setScrolled(y > 24)
      if (Math.abs(y - lastY) > 6 || y === 0) {
        setHidden(y > lastY && y > 400)
        lastY = y
      }
    }
    const onScroll = () => { frame ??= requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const el = dialog.current
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeOnDesktop = () => { if (desktop.matches) setMenuOpen(false) }
    el.showModal()
    lockScroll('menu', true)
    desktop.addEventListener('change', closeOnDesktop)
    return () => {
      desktop.removeEventListener('change', closeOnDesktop)
      el.close()
      lockScroll('menu', false)
    }
  }, [menuOpen])

  const close = () => setMenuOpen(false)

  return (
    <>
      <a className="skip-link" href="#services">Pular para os serviços</a>
      <header className="masthead" data-scrolled={scrolled} data-hidden={hidden && !menuOpen}>
        <div className="container-x masthead-inner">
          <Logo />
          <nav className="main-nav" aria-label="Principal">
            {navItems.map((item) => (
              <a key={item.href} href={item.href} aria-current={active === item.href ? 'location' : undefined}>
                <Roll>{item.name}</Roll>
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <a href="#contact" className="quote-link" data-magnetic="0.18">
              <span className="hidden sm:inline-flex"><Roll>Solicitar orçamento</Roll></span>
              <span className="sm:hidden">Orçamento</span>
              <Arrow direction="ne" size={18} />
            </a>
            <button onClick={() => setMenuOpen(true)} aria-label="Abrir menu" aria-expanded={menuOpen}
              aria-haspopup="dialog" aria-controls="menu" className="menu-toggle lg:hidden">
              <span /><span />
            </button>
          </div>
        </div>
      </header>
      <dialog ref={dialog} id="menu" data-lenis-prevent className="menu-sheet" aria-label="Menu" onCancel={close}>
        <div className="container-x masthead-inner">
          <Logo onClick={close} />
          <button onClick={close} aria-label="Fechar menu" className="menu-toggle menu-close"><span /><span /></button>
        </div>
        <nav className="container-x" aria-label="Menu móvel">
          {navItems.map((item, i) => (
            <a key={item.href} href={item.href} onClick={close} aria-current={active === item.href ? 'location' : undefined}
              style={{ transitionDelay: menuOpen ? `${60 + i * 48}ms` : '0ms' }}>
              <small>0{i + 1}</small>{item.name}
              <Arrow direction="ne" size={25} />
            </a>
          ))}
          <a href="#contact" onClick={close} className="btn btn-primary">Solicitar orçamento <Arrow direction="ne" /></a>
        </nav>
      </dialog>
    </>
  )
}

export default Header
