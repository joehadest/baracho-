import { useEffect, useRef, useState } from 'react'
import { gsap, MQ, primeTransforms, scrollToTarget, useGSAP } from '../../lib/motion'
import Roll from '../ui/Roll'

const serviceLinks = [
  'Isolamento Térmico',
  'Isolamento Acústico',
  'Proteção Passiva',
  'Alpinismo Industrial',
  'Pintura Industrial',
  'Solda e Caldeira',
]

const companyLinks = [
  ['Obras em campo', '#featured'],
  ['Engenharia 3D', '#anatomia'],
  ['A empresa', '#about'],
  ['Portfólio completo', '#projects'],
  ['Contato técnico', '#contact'],
]

const socials = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/barachorn',
    handle: '@barachorn',
  },
  {
    label: 'WhatsApp',
    href: 'https://wa.me/5584999263052',
    handle: '(84) 9 9926-3052',
  },
]

const Footer = () => {
  const year = new Date().getFullYear()
  const [showTop, setShowTop] = useState(false)
  const [inFooter, setInFooter] = useState(false)
  const root = useRef(null)

  // Letras monumentais sobem uma a uma e preenchem em vermelho ao chegar no fim da página
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MQ.motion, () => {
        primeTransforms(root.current, '[data-letter]')
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: '[data-wordmark]', start: 'top bottom', end: 'max', scrub: 1 },
        })
        tl.from('[data-letter]', { yPercent: 100, stagger: 0.08, duration: 1 }).to(
          '[data-letter-fill]',
          { clipPath: 'inset(0% 0% 0% 0%)', stagger: 0.08, duration: 1 },
          0.4
        )
      })
    },
    { scope: root }
  )

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 900)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Oculta o botão flutuante quando o rodapé já está visível (evita sobrepor o texto da barra inferior)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInFooter(e.isIntersecting), { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const pickService = (title) => {
    window.dispatchEvent(new CustomEvent('baracho:service', { detail: title }))
    scrollToTarget('#contact')
  }

  return (
    <footer ref={root} className="relative overflow-hidden border-t border-line bg-ink-900">
      <div className="container-x py-20">
        {/* CTA final editorial */}
        <div className="reveal flex flex-col items-start justify-between gap-8 border-b border-line pb-16 lg:flex-row lg:items-end">
          <div>
            <p className="eyebrow">Próxima mobilização</p>
            <h2 className="heading-xl mt-4 max-w-3xl text-white">
              Sua planta precisa de <span className="text-brand-500">execução</span> sem improviso?
            </h2>
          </div>
          <a href="#contact" className="btn btn-primary shrink-0 uppercase" data-magnetic="0.25">
            <Roll>Solicitar proposta</Roll>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 12h14m0 0l-6-6m6 6l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>

        <div className="grid gap-12 pt-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <div className="flex items-center gap-3">
              <img src="/images/logo/BARACHO.png" alt="" className="size-11 object-contain" />
              <span className="flex flex-col leading-none">
                <span className="font-display text-3xl font-bold tracking-[0.06em] text-white">BARACHO</span>
                <span className="font-mono text-[0.58rem] tracking-[0.28em] text-zinc-400 uppercase">
                  Soluções e Serviços
                </span>
              </span>
            </div>
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-zinc-400">
              Engenharia de campo em isolamento térmico e acústico, proteção passiva, alpinismo, pintura e caldeiraria
              industrial desde 2013.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-[2px] border border-line-strong px-3 py-2 font-mono text-[0.65rem] tracking-[0.14em] text-zinc-300 uppercase transition hover:border-brand-500 hover:bg-brand-500 hover:text-white"
                >
                  {s.label}
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </div>

          <nav aria-label="Disciplinas">
            <h3 className="font-mono text-[0.66rem] tracking-[0.22em] text-zinc-500 uppercase">Disciplinas</h3>
            <ul className="mt-5 space-y-2.5 text-sm">
              {serviceLinks.map((label) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => pickService(label)}
                    className="text-left text-zinc-300 transition-colors hover:text-brand-400"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Navegação">
            <h3 className="font-mono text-[0.66rem] tracking-[0.22em] text-zinc-500 uppercase">Navegação</h3>
            <ul className="mt-5 space-y-2.5 text-sm">
              {companyLinks.map(([label, href]) => (
                <li key={label}>
                  <a href={href} className="text-zinc-300 transition-colors hover:text-brand-400">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className="font-mono text-[0.66rem] tracking-[0.22em] text-zinc-500 uppercase">Contato direto</h3>
            <ul className="mt-5 space-y-2.5 text-sm text-zinc-300">
              <li>
                <a href="tel:+5584999263052" className="transition-colors hover:text-brand-400">
                  (84) 9 9926-3052
                </a>
              </li>
              <li>
                <a href="tel:+5584999074059" className="transition-colors hover:text-brand-400">
                  (84) 9 9907-4059
                </a>
              </li>
              <li>
                <a href="mailto:comercial@barachorn.com" className="transition-colors hover:text-brand-400">
                  comercial@barachorn.com
                </a>
              </li>
              <li className="pt-1 font-mono text-[0.65rem] tracking-[0.14em] text-zinc-500 uppercase">
                Natal / RN · Desde 22.02.2013
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Marca d'água monumental */}
      <p
        data-wordmark
        aria-hidden="true"
        className="pointer-events-none flex justify-center overflow-hidden font-display text-[22vw] leading-[0.8] font-extrabold tracking-tight select-none"
      >
        {'BARACHO'.split('').map((letter, i) => (
          <span key={i} data-letter className="relative inline-block">
            <span className="text-outline">{letter}</span>
            <span data-letter-fill className="absolute inset-0 text-brand-500 [clip-path:inset(100%_0%_0%_0%)]">
              {letter}
            </span>
          </span>
        ))}
      </p>

      <div className="border-t border-line">
        <div className="container-x flex flex-col items-center justify-between gap-4 py-6 text-xs text-zinc-500 sm:flex-row">
          <p>&copy; {year} Baracho Soluções e Serviços. Todos os direitos reservados.</p>
          <div className="flex items-center gap-6">
            <p className="font-mono text-[0.66rem] tracking-[0.16em] uppercase">Segurança · Rigor · Compromisso</p>
            <button
              type="button"
              onClick={() => scrollToTarget(0, { offset: 0 })}
              className="font-mono text-[0.66rem] tracking-[0.16em] text-zinc-300 uppercase transition-colors hover:text-brand-400"
            >
              Topo ↑
            </button>
          </div>
        </div>
      </div>

      {/* Botão flutuante arquitetônico (somente GPU transform/opacity, sem backdrop-blur nem transition-all) */}
      <button
        type="button"
        onClick={() => scrollToTarget(0, { offset: 0 })}
        aria-label="Voltar ao topo"
        className={`fixed right-5 bottom-5 z-40 grid size-11 place-items-center rounded-[2px] border border-brand-500 bg-ink-950 text-white transition-[opacity,transform,background-color] duration-300 hover:bg-brand-500 sm:right-8 sm:bottom-8 ${
          showTop && !inFooter ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 19V5m0 0l-7 7m7-7l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </footer>
  )
}

export default Footer
