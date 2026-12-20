import { useEffect, useState } from 'react'
import { lockScroll } from '../../lib/motion'
import Roll from '../ui/Roll'

const navItems = [
  { code: '01', name: 'Serviços', href: '#services' },
  { code: '02', name: 'Engenharia', href: '#anatomia' },
  { code: '03', name: 'Empresa', href: '#about' },
  { code: '04', name: 'Projetos', href: '#projects' },
  { code: '05', name: 'Contato', href: '#contact' },
]

const Header = () => {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('#home')
  const [hidden, setHidden] = useState(false)

  // Fundo ao rolar + esconde ao descer / reaparece ao subir
  useEffect(() => {
    let lastY = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 24)
      if (Math.abs(y - lastY) > 6) {
        setHidden(y > lastY && y > 400)
        lastY = y
      }
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Destaca o link da seção visível
  useEffect(() => {
    const ids = ['#home', ...navItems.map((i) => i.href)]
    const sections = ids.map((id) => document.querySelector(id)).filter(Boolean)
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(`#${entry.target.id}`)
        })
      },
      { rootMargin: '-40% 0px -50% 0px' }
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    lockScroll('menu', menuOpen)
  }, [menuOpen])

  const close = () => setMenuOpen(false)

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-(--ease-out-expo) ${
          hidden && !menuOpen ? '-translate-y-full' : 'translate-y-0'
        } ${
          scrolled || menuOpen
            ? 'border-b border-line bg-ink-950/90 py-3 backdrop-blur-md'
            : 'border-b border-transparent py-5'
        }`}
      >
        <div className="container-x flex items-center justify-between gap-6">
          <a href="#home" onClick={close} className="group flex items-center gap-3" aria-label="Baracho — início">
            <img
              src="/images/logo/BARACHO.png"
              alt=""
              className="size-10 object-contain transition-transform duration-500 ease-(--ease-out-expo) group-hover:-rotate-6"
            />
            <span className="flex flex-col leading-none">
              <span className="font-display text-2xl font-bold tracking-[0.06em] text-white">BARACHO</span>
              <span className="mt-0.5 font-mono text-[0.58rem] tracking-[0.28em] text-zinc-400 uppercase transition-colors group-hover:text-brand-400">
                Soluções e Serviços
              </span>
            </span>
          </a>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegação principal">
            {navItems.map((item) => {
              const isCurrent = active === item.href
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={isCurrent ? 'true' : undefined}
                  className="group relative flex items-baseline gap-1.5 px-4 py-2 text-sm font-medium text-zinc-400 transition-colors hover:text-white aria-[current]:text-white"
                >
                  <span className={`font-mono text-[0.62rem] transition-colors ${isCurrent ? 'text-brand-500' : 'text-zinc-600 group-hover:text-zinc-400'}`}>
                    {item.code}
                  </span>
                  <Roll>{item.name}</Roll>
                  <span
                    className={`absolute inset-x-4 bottom-0.5 h-px origin-left bg-brand-500 transition-transform duration-500 ease-(--ease-out-expo) ${
                      isCurrent ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </a>
              )
            })}
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="#contact"
              className="btn btn-primary hidden !px-5 !py-2.5 text-xs tracking-[0.12em] uppercase sm:inline-flex"
              data-magnetic="0.22"
            >
              <Roll>Orçamento</Roll>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M7 17L17 7M17 7H8M17 7v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuOpen}
              className="relative grid size-11 place-items-center rounded-[2px] border border-line-strong bg-ink-950/70 transition-colors hover:border-white/40 lg:hidden"
            >
              <span className={`absolute h-px w-5 bg-white transition-transform duration-300 ${menuOpen ? 'rotate-45' : '-translate-y-1.5'}`} />
              <span className={`absolute h-px w-5 bg-white transition-opacity duration-300 ${menuOpen ? 'opacity-0' : ''}`} />
              <span className={`absolute h-px w-5 bg-white transition-transform duration-300 ${menuOpen ? '-rotate-45' : 'translate-y-1.5'}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Menu mobile — fora do <header> para preservar position:fixed sem containing block */}
      <div
        className={`fixed inset-0 z-40 bg-ink-950 pt-[4.5rem] transition-all duration-500 ease-(--ease-out-expo) lg:hidden ${
          menuOpen ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
      >
        <nav className="container-x flex h-full flex-col justify-between py-8" aria-label="Menu mobile">
          <ul className="flex flex-col border-t border-line">
            {navItems.map((item, i) => (
              <li key={item.href} className="border-b border-line">
                <a
                  href={item.href}
                  onClick={close}
                  className={`flex items-baseline gap-4 py-4 font-display text-4xl font-bold uppercase transition-all duration-500 ${
                    menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                  } ${active === item.href ? 'text-brand-500' : 'text-white'}`}
                  style={{ transitionDelay: menuOpen ? `${80 + i * 45}ms` : '0ms' }}
                >
                  <span className="font-mono text-xs text-zinc-500">{item.code}</span>
                  {item.name}
                </a>
              </li>
            ))}
          </ul>

          <div className="space-y-4 border-t border-line pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[0.68rem] tracking-[0.16em] text-zinc-500 uppercase">
              <span>(84) 9 9926-3052</span>
              <span>comercial@barachorn.com</span>
            </div>
            <a href="#contact" onClick={close} className="btn btn-primary w-full uppercase">
              Solicitar proposta técnica
            </a>
          </div>
        </nav>
      </div>
    </>
  )
}

export default Header
