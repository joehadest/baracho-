import { useEffect, useRef, useState } from 'react'
import { gsap, MQ, primeTransforms, useGSAP } from '../../lib/motion'
import { Logo, Arrow } from '../ui/Identity'
import { services } from '../../data/services'

const columns = [
  {
    title: 'Serviços',
    links: services.map(({ id, title }) => [title, `#servico-${id}`]),
  },
  {
    title: 'Empresa',
    links: [
      ['Sobre nós', '#about'],
      ['Nossos valores', '#values'],
      ['Obras em destaque', '#destaques'],
      ['Anatomia do isolamento', '#anatomia'],
      ['Projetos', '#projects'],
      ['Contato', '#contact'],
    ],
  },
]

const socials = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/barachorn',
    icon: (
      <>
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17.5 6.5h.01" />
      </>
    ),
  },
  {
    label: 'WhatsApp',
    href: 'https://wa.me/5584999263052',
    icon: <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />,
  },
]

const Footer = () => {
  const year = new Date().getFullYear()
  const [showTop, setShowTop] = useState(false)
  const root = useRef(null)

  // Letras gigantes sobem uma a uma e "acendem" em vermelho ao chegar no fim da página
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MQ.motion, () => {
        primeTransforms(root.current, '[data-letter]')
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: '[data-wordmark]', start: 'top bottom', end: 'max', scrub: 1 },
        })
        tl.from('[data-letter]', { yPercent: 100, stagger: 0.08, duration: 1 })
          .to('[data-letter-fill]', { clipPath: 'inset(0% 0% 0% 0%)', stagger: 0.08, duration: 1 }, 0.4)
      })
    },
    { scope: root }
  )

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      if (Math.abs(last - window.scrollY) < 6) return
      setShowTop(window.scrollY > 800 && window.scrollY < last)
      last = window.scrollY
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <footer ref={root} className="relative overflow-hidden bg-ink-950">
      <div className="container-x pt-20 pb-12 lg:pt-28 lg:pb-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-[1.4fr_1fr_1fr_1.15fr]">
          <div className="col-span-2 lg:col-span-1">
            <Logo />
            <p className="mt-6 max-w-[17rem] text-muted">Serviços industriais em todo o Brasil desde 2013.</p>
            <div className="mt-6 flex gap-3">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="grid size-11 place-items-center rounded-full border border-line-strong text-zinc-300 transition hover:border-brand-500 hover:bg-brand-500 hover:text-white"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {s.icon}
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="font-mono text-xs tracking-[0.2em] text-muted uppercase">{col.title}</h3>
              <ul className="mt-5 space-y-2.5">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <a href={href} className="inline-block py-0.5 text-sm text-zinc-300 transition-colors sm:text-base hover:text-brand-400">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 lg:col-span-1">
            <h3 className="font-mono text-xs tracking-[0.2em] text-muted uppercase">Comercial</h3>
            <ul className="mt-5 space-y-3 text-zinc-300">
              <li>
                <a href="tel:+5584999263052" className="transition-colors hover:text-brand-400">(84) 99926-3052</a>
              </li>
              <li>
                <a href="mailto:comercial@barachorn.com" className="transition-colors hover:text-brand-400">comercial@barachorn.com</a>
              </li>
              <li><a href="#contact" className="text-link text-white"><span>Solicitar orçamento</span><Arrow direction="ne" size={16}/></a></li>
            </ul>
          </div>
        </div>
      </div>

      {/* Marca d'água */}
      <p
        data-wordmark
        aria-hidden="true"
        className="pointer-events-none flex justify-center overflow-hidden font-display text-[27.85vw] leading-[0.84] font-extrabold tracking-[-.018em] select-none"
      >
        {'BARACHO'.split('').map((letter, i) => (
          <span key={i} data-letter className="relative inline-block">
            <span className="text-outline">{letter}</span>
            <span data-letter-fill className="absolute inset-0 text-brand-500 motion-safe:[clip-path:inset(100%_0%_0%_0%)]">
              {letter}
            </span>
          </span>
        ))}
      </p>

      <div className="border-t border-line">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-sm text-muted sm:flex-row">
          <p>&copy; {year} Baracho Soluções e Serviços.</p>
          <a className="text-link text-white" href="#home">Voltar ao início <Arrow direction="up" size={18} /></a>
        </div>
      </div>

      <a href="#home" aria-label="Voltar ao topo" tabIndex={showTop ? 0 : -1} aria-hidden={!showTop}
        className={`fixed right-4 bottom-5 z-30 hidden size-11 place-items-center rounded-full bg-brand-500 text-white transition-[translate,opacity] duration-500 min-[1200px]:grid ${showTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'}`}>
        <Arrow direction="up"/>
      </a>
    </footer>
  )
}

export default Footer
