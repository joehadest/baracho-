import { useRef, useState } from 'react'
import { gsap, MQ, primeTransforms, scrollToTarget, useGSAP } from '../../lib/motion'
import { responsive } from '../../lib/images'

/**
 * Índice editorial de serviços (01). Cada linha dispara o formulário de
 * proposta técnica já com a disciplina selecionada (evento `baracho:service`).
 * Imagens: renders de estúdio 3D (Blender Cycles) + fotos reais de campo.
 */
const services = [
  {
    code: 'ISO-T',
    title: 'Isolamento Térmico',
    description: 'Linhas de vapor, óleo térmico, vasos de pressão, tanques, trocadores e turbinas — quente ou frio, com acabamento em alumínio ou inox.',
    uses: ['Linhas de vapor', 'Vasos e tanques', 'Trocadores', 'Jaquetas térmicas'],
    image: { src: '/images/servicos/isolamento-termico.webp' },
  },
  {
    code: 'ISO-A',
    title: 'Isolamento Acústico',
    description: 'Atenuadores, dutos, enclausuramentos e barreiras acústicas de alta absorção para controle de ruído em casas de máquinas e plantas fabris.',
    uses: ['Dutos e silenciadores', 'Enclausuramento', 'Equipamentos rotativos'],
    image: { src: '/images/servicos/isolamento-acustico.webp' },
  },
  {
    code: 'PP-F',
    title: 'Proteção Passiva',
    description: 'Pintura intumescente, argamassa projetada e barreiras corta-fogo em estruturas metálicas críticas conforme tempo requerido de resistência ao fogo.',
    uses: ['Perfis estruturais', 'Selagem corta-fogo', 'Plantas petroquímicas'],
    image: { src: '/images/servicos/protecao-passiva.webp' },
  },
  {
    code: 'ALP-35',
    title: 'Alpinismo Industrial',
    description: 'Acesso por cordas (NR-35) para inspeção, medição de espessura, limpeza de tanques, pintura e montagem em altura sem grandes andaimes.',
    uses: ['Inspeção e ultrassom', 'Pintura em altura', 'Limpeza de tanques', 'Isolamento vertical'],
    image: { src: '/images/cases/reduc-alpinismo-pintura.webp' },
    photo: true,
  },
  {
    code: 'PNT-J',
    title: 'Pintura Industrial',
    description: 'Jateamento abrasivo, hidrojateamento, tratamento anticorrosivo de superfície e aplicação por pulverização airless em estruturas e equipamentos.',
    uses: ['Jateamento abrasivo', 'Anticorrosivo', 'Epóxi e poliuretano'],
    image: responsive('/images/projects/pintura industrial/pintura industrial 2.jpg', '340px'),
    photo: true,
  },
  {
    code: 'SLD-C',
    title: 'Solda e Caldeira',
    description: 'Caldeiraria pesada, soldagem qualificada TIG/MIG/eletrodo, refratário e manutenção mecânica em caldeiras, fornos, chaminés e estruturas metálicas.',
    uses: ['Solda qualificada', 'Caldeiras e fornos', 'Refratário', 'Chaminés'],
    image: responsive('/images/projects/solda e caldeira/serviço de solda e caldeira.jpg', '340px'),
    photo: true,
  },
]

const pad = (n) => String(n).padStart(2, '0')

const requestQuote = (title) => {
  window.dispatchEvent(new CustomEvent('baracho:service', { detail: title }))
  scrollToTarget('#contact')
}

const Arrow = ({ className = '' }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M7 17L17 7M17 7H8M17 7v9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const Services = () => {
  const root = useRef(null)
  const previewRef = useRef(null)
  const [hovered, setHovered] = useState(null)
  const [open, setOpen] = useState(0)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add(MQ.motion, () => {
        primeTransforms(root.current, '[data-sv-line], [data-sv-name], [data-sv-meta], [data-sv-head] > *')
        gsap.from('[data-sv-head] > *', {
          yPercent: 45,
          autoAlpha: 0,
          stagger: 0.08,
          duration: 1.15,
          scrollTrigger: { trigger: root.current, start: 'top 76%', once: true },
        })
        gsap.utils.toArray('[data-sv-row]', root.current).forEach((row) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%', once: true } })
          tl.from(row.querySelector('[data-sv-line]'), { scaleX: 0, duration: 1.15, ease: 'expo.inOut' })
            .from(row.querySelector('[data-sv-name]'), { yPercent: 105, duration: 1.05 }, '<0.22')
            .from(row.querySelectorAll('[data-sv-meta]'), { autoAlpha: 0, y: 14, stagger: 0.05, duration: 0.85 }, '<0.14')
        })
      })

      // Cartão flutuante com preview 3D/foto acompanha o cursor (mouse/trackpad em desktop)
      mm.add(`${MQ.fine} and (min-width: 1024px)`, () => {
        const card = previewRef.current
        const list = root.current.querySelector('[data-sv-list]')
        gsap.set(card, { xPercent: -50, yPercent: -50, scale: 0.65, autoAlpha: 0, rotate: -5 })
        const xTo = gsap.quickTo(card, 'x', { duration: 0.55, ease: 'power3' })
        const yTo = gsap.quickTo(card, 'y', { duration: 0.55, ease: 'power3' })
        let lastX = 0
        const onMove = (e) => {
          const r = list.getBoundingClientRect()
          const x = e.clientX - r.left
          xTo(x)
          yTo(e.clientY - r.top)
          gsap.to(card, { rotate: gsap.utils.clamp(-9, 9, (x - lastX) * 0.55), duration: 0.55, overwrite: 'auto' })
          lastX = x
        }
        const show = () => gsap.to(card, { scale: 1, autoAlpha: 1, duration: 0.55, ease: 'expo.out' })
        const hide = () => gsap.to(card, { scale: 0.65, autoAlpha: 0, rotate: -5, duration: 0.35, ease: 'power3.in' })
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
    <section ref={root} id="services" className="relative scroll-mt-20 border-t border-line bg-ink-900 py-24 sm:py-32">
      <div className="container-x">
        {/* Cabeçalho editorial com numeração limpa e sem recorte superior */}
        <div data-sv-head className="grid gap-8 lg:grid-cols-[1fr_minmax(0,25rem)] lg:items-end">
          <div>
            <p className="eyebrow">
              <span className="text-zinc-500">01</span>
              Especialidades
            </p>
            <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <h2 className="font-display text-[clamp(3.25rem,10.5vw,9rem)] leading-[0.84] font-extrabold tracking-[-0.025em] text-white uppercase">
                Serviços
              </h2>
              <span className="font-mono text-xs tracking-[0.2em] text-brand-400 uppercase">
                [{pad(services.length)} disciplinas]
              </span>
            </div>
          </div>

          <div className="lg:pb-2">
            <p className="text-base leading-relaxed text-zinc-400 sm:text-lg">
              Da especificação de materiais à mobilização de equipe própria em campo. Clique em qualquer disciplina para
              iniciar uma proposta técnica.
            </p>
            <a
              href="#contact"
              className="group mt-5 inline-flex items-center gap-2 border-b border-line-strong pb-1 font-mono text-xs tracking-[0.16em] text-white uppercase transition-colors hover:border-brand-500 hover:text-brand-400"
            >
              Solicitar visita técnica
              <Arrow className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
        </div>

        {/* Índice técnico */}
        <div data-sv-list className="group/list relative mt-14 sm:mt-20">
          <ul>
            {services.map((s, i) => {
              const isOpen = open === i
              return (
                <li
                  key={s.title}
                  data-sv-row
                  onPointerEnter={() => setHovered(i)}
                  className="relative transition-opacity duration-500 lg:group-hover/list:opacity-30 lg:hover:opacity-100!"
                >
                  <span data-sv-line className="absolute inset-x-0 top-0 h-px origin-left bg-line-strong" />

                  {/* Desktop: linha clicável direciona ao orçamento com a disciplina pré-selecionada */}
                  <button
                    type="button"
                    onClick={() => requestQuote(s.title)}
                    className="group/row hidden w-full grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,22rem)_3.5rem] items-center gap-6 py-7 text-left lg:grid"
                  >
                    <div data-sv-meta className="flex flex-col gap-0.5 font-mono">
                      <span className="text-sm text-zinc-400 transition-colors group-hover/row:text-brand-400">
                        {pad(i + 1)}
                      </span>
                      <span className="text-[0.6rem] tracking-[0.18em] text-zinc-600 uppercase">{s.code}</span>
                    </div>

                    <span className="overflow-hidden">
                      <span
                        data-sv-name
                        className="block font-display text-[clamp(2.4rem,4.4vw,4.5rem)] leading-[0.94] font-bold tracking-[-0.015em] text-white uppercase transition-[color,translate] duration-500 ease-(--ease-out-expo) group-hover/row:translate-x-3 group-hover/row:text-brand-500"
                      >
                        {s.title}
                      </span>
                    </span>

                    <span data-sv-meta className="text-sm leading-relaxed text-zinc-400">
                      {s.description}
                      <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[0.64rem] tracking-[0.14em] text-zinc-500 uppercase">
                        {s.uses.map((u) => (
                          <span key={u}>/ {u}</span>
                        ))}
                      </span>
                    </span>

                    <span
                      data-sv-meta
                      className="grid size-12 place-items-center justify-self-end rounded-[2px] border border-line-strong text-white transition-[rotate,background-color,border-color] duration-500 group-hover/row:rotate-45 group-hover/row:border-brand-500 group-hover/row:bg-brand-500"
                    >
                      <Arrow />
                    </span>
                  </button>

                  {/* Mobile / Tablet: acordeão */}
                  <div className="lg:hidden">
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? -1 : i)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center gap-4 py-5 text-left"
                    >
                      <span data-sv-meta className={`w-8 font-mono text-xs transition-colors ${isOpen ? 'text-brand-400' : 'text-zinc-500'}`}>
                        {pad(i + 1)}
                      </span>
                      <span className="min-w-0 flex-1 overflow-hidden">
                        <span
                          data-sv-name
                          className={`block font-display text-[clamp(1.75rem,7.5vw,3.1rem)] leading-[0.95] font-bold tracking-tight uppercase transition-colors ${
                            isOpen ? 'text-brand-500' : 'text-white'
                          }`}
                        >
                          {s.title}
                        </span>
                      </span>
                      <span
                        data-sv-meta
                        className={`grid size-10 shrink-0 place-items-center rounded-[2px] border transition-[rotate,background-color,border-color,color] duration-500 ${
                          isOpen ? 'rotate-45 border-brand-500 bg-brand-500 text-white' : 'border-line-strong text-zinc-300'
                        }`}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </span>
                    </button>
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-500 ease-(--ease-out-expo) ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="grid gap-5 pb-7 sm:grid-cols-[minmax(0,15rem)_1fr] sm:items-start sm:gap-8 sm:pl-12">
                          <div className="overflow-hidden rounded-[2px] border border-line bg-ink-950">
                            <img
                              {...s.image}
                              alt={s.title}
                              loading="lazy"
                              decoding="async"
                              className={`aspect-[16/10] w-full object-cover sm:aspect-[4/5] ${s.photo ? 'contrast-[1.04]' : ''}`}
                            />
                          </div>
                          <div>
                            <p className="font-mono text-[0.64rem] tracking-[0.18em] text-brand-400 uppercase">{s.code}</p>
                            <p className="mt-2 leading-relaxed text-zinc-400">{s.description}</p>
                            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[0.65rem] tracking-[0.14em] text-zinc-500 uppercase">
                              {s.uses.map((u) => (
                                <span key={u}>/ {u}</span>
                              ))}
                            </p>
                            <button
                              type="button"
                              onClick={() => requestQuote(s.title)}
                              className="mt-5 inline-flex items-center gap-2 border-b border-brand-500 pb-1 font-mono text-xs tracking-[0.14em] text-white uppercase"
                            >
                              Orçar esta disciplina
                              <Arrow className="size-3.5 text-brand-400" />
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
          <span className="block h-px bg-line-strong" />

          {/* Cartão flutuante com preview 3D/foto no desktop */}
          <div
            ref={previewRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-10 hidden aspect-[4/5] w-[19rem] overflow-hidden rounded-[2px] border border-white/15 bg-ink-950 shadow-[0_40px_90px_-24px_rgb(0_0_0/0.92)] lg:block"
          >
            {services.map((s, i) => (
              <img
                key={s.title}
                {...s.image}
                alt=""
                loading="lazy"
                decoding="async"
                className={`absolute inset-0 h-full w-full object-cover transition-[opacity,scale] duration-700 ease-(--ease-out-expo) ${
                  hovered === i ? 'scale-100 opacity-100' : 'scale-108 opacity-0'
                } ${s.photo ? 'contrast-[1.06]' : ''}`}
              />
            ))}
            {hovered !== null && (
              <span className="absolute bottom-3 left-3 border border-white/15 bg-ink-950/85 px-2.5 py-1 font-mono text-[0.6rem] tracking-[0.18em] text-zinc-200 uppercase backdrop-blur-sm">
                {pad(hovered + 1)} · {services[hovered].code} — {services[hovered].title}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Services
