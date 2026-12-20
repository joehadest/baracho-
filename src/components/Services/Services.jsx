import { useEffect, useRef, useState } from 'react'
import { gsap, MQ, primeTransforms, scrollToTarget, useGSAP } from '../../lib/motion'
import { services } from '../../data/services'
import { Arrow } from '../ui/Identity'
import './services.css'

const pad = (n) => String(n).padStart(2, '0')

// Leva ao contato com o serviço já escolhido no formulário
const requestQuote = (title) => {
  window.dispatchEvent(new CustomEvent('baracho:service', { detail: title }))
  if (location.hash !== '#contact') history.pushState(null, '', '#contact')
  const target = window.innerWidth < 1024 ? '#orcamento' : '#contact'
  scrollToTarget(target, { onComplete: () => document.querySelector('#contact input')?.focus({ preventScroll: true }) })
}

const Services = () => {
  const root = useRef(null)
  const previewRef = useRef(null)
  const [hovered, setHovered] = useState(null)
  const [open, setOpen] = useState(0) // acordeão (celular/tablet)

  useEffect(() => {
    const show = () => {
      const i = services.findIndex((service) => location.hash === '#servico-' + service.id)
      if (i >= 0) setOpen(i)
    }
    show()
    // Os links internos são interceptados pelo Lenis antes de mudar o hash.
    const follow = (event) => {
      const hash = event.target.closest('a')?.hash
      const i = services.findIndex((service) => hash === '#servico-' + service.id)
      if (i >= 0) setOpen(i)
    }
    window.addEventListener('popstate', show)
    document.addEventListener('click', follow)
    return () => {
      window.removeEventListener('popstate', show)
      document.removeEventListener('click', follow)
    }
  }, [])

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add(MQ.motion, () => {
        primeTransforms(root.current, '[data-sv-line], [data-sv-name], [data-sv-meta], [data-sv-head] > *')
        gsap.from('[data-sv-head] > *', {
          yPercent: 60,
          autoAlpha: 0,
          stagger: 0.08,
          duration: 1.2,
          scrollTrigger: { trigger: root.current, start: 'top 75%', once: true },
        })
        // cada linha: o fio desenha e o nome sobe de dentro da máscara
        gsap.utils.toArray('[data-sv-row]', root.current).forEach((row) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%', once: true } })
          tl.from(row.querySelector('[data-sv-line]'), { scaleX: 0, duration: 1.2, ease: 'expo.inOut' })
            .from(row.querySelector('[data-sv-name]'), { yPercent: 105, duration: 1.1 }, '<0.25')
            .from(row.querySelectorAll('[data-sv-meta]'), { autoAlpha: 0, y: 16, stagger: 0.06, duration: 0.9 }, '<0.15')
        })
      })

      // Cartão com a imagem segue o cursor (só mouse/trackpad em telas grandes)
      mm.add(`${MQ.fine} and (min-width: 1024px)`, () => {
        const card = previewRef.current
        const list = root.current.querySelector('[data-sv-list]')
        gsap.set(card, { xPercent: -50, yPercent: -50, scale: 0.6, autoAlpha: 0, rotate: -6 })
        const xTo = gsap.quickTo(card, 'x', { duration: 0.42, ease: 'power3.out' })
        const yTo = gsap.quickTo(card, 'y', { duration: 0.6, ease: 'power3' })
        const rotate = gsap.quickTo(card, 'rotation', { duration: .5, ease: 'power3.out' })
        let lastX = 0
        const onMove = (e) => {
          const r = list.getBoundingClientRect()
          const x = e.clientX - r.left
          xTo(r.width * .525 + (x - r.width / 2) * .1)
          yTo(e.clientY - r.top)
          // inclina conforme a velocidade horizontal
          rotate(gsap.utils.clamp(-7, 7, (x - lastX) * 0.28))
          lastX = x
        }
        const show = (e) => {
          onMove(e)
          gsap.to(card, { scale: 1, autoAlpha: 1, duration: .48, ease: 'expo.out', overwrite: 'auto' })
        }
        const hide = () => gsap.to(card, { scale: 0.6, autoAlpha: 0, rotate: -6, duration: 0.28, ease: 'power3.in', overwrite: 'auto' })
        list.addEventListener('pointermove', onMove)
        list.addEventListener('pointerenter', show)
        list.addEventListener('pointerleave', hide)
        return () => {
          list.removeEventListener('pointermove', onMove)
          list.removeEventListener('pointerenter', show)
          list.removeEventListener('pointerleave', hide)
        }
      })
    },
    { scope: root }
  )

  return (
    <section ref={root} id="services" className="services">
      <div className="container-x">
        <div data-sv-head className="services-heading">
          <div>
            <p className="eyebrow">Especialidades</p>
            <h2 className="heading-xl mt-5">Serviços<sup>({pad(services.length)})</sup></h2>
          </div>
          <p className="max-w-sm text-lg leading-relaxed text-slate">
            Escolha um serviço para pedir um orçamento ou <a href="#contact">fale com a equipe</a> sobre uma visita técnica.
          </p>
        </div>
        <div data-sv-list className="services-index">
          <ul>
            {services.map((s, i) => {
              const isOpen = open === i
              const panel = `painel-${s.id}`
              return (
                <li key={s.id} data-sv-row id={`servico-${s.id}`} onPointerEnter={() => setHovered(i)}>
                  <span data-sv-line />
                  <button type="button" className="service-action" aria-label={`Pedir orçamento de ${s.title}`} onClick={() => requestQuote(s.title)}>
                    <span data-sv-meta className="technical">{pad(i + 1)}</span>
                    <span className="overflow-clip py-1"><span data-sv-name>{s.title}</span></span>
                    <span data-sv-meta className="service-description">{s.description}</span>
                    <span data-sv-meta className="service-arrow"><Arrow direction="ne" size={27} /></span>
                  </button>
                  <div className="lg:hidden">
                    <button type="button" onClick={() => setOpen(isOpen ? -1 : i)}
                      aria-expanded={isOpen} aria-controls={panel} className="service-toggle">
                      <span data-sv-meta className="technical">{pad(i + 1)}</span>
                      <span className="overflow-clip py-1"><span data-sv-name>{s.title}</span></span>
                      <span data-sv-meta className="service-plus" aria-hidden="true" />
                    </button>
                    <div id={panel} inert={!isOpen} className={`service-panel ${isOpen ? 'expanded' : ''}`}>
                      <div className="overflow-hidden">
                        <div className="grid items-start gap-5 pb-7 sm:grid-cols-[1fr_1.35fr] sm:gap-8">
                          <img {...s.image} alt="" loading="lazy" decoding="async" className="aspect-[1.7] w-full bg-ink-950 object-cover sm:aspect-[1.3]" />
                          <div>
                            <p className="text-slate">{s.description}</p>
                            <button type="button" onClick={() => requestQuote(s.title)} className="text-link mt-3">
                              Pedir orçamento <Arrow direction="se" size={18} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
          <div ref={previewRef} aria-hidden="true" className="service-preview">
            {services.map((s,i) => (
              <img key={s.id} {...s.image} alt="" loading="lazy" decoding="async"
                className={hovered === i ? 'active' : undefined} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Services
