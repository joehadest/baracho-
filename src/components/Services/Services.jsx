import { useRef, useState } from 'react'
import { gsap, MQ, primeTransforms, scrollToTarget, useGSAP } from '../../lib/motion'
import { responsive } from '../../lib/images'

/**
 * Índice de serviços (estilo editorial). Cada linha leva ao formulário de
 * contato já com o serviço selecionado (evento `baracho:service`).
 * Imagens: fotos reais onde existem; renders do Blender (blender/servicos.py)
 * para os serviços sem foto.
 */
const services = [
  {
    title: 'Isolamento Térmico',
    description: 'Isolamento de linhas, vasos, tanques, trocadores e permutadores industriais com materiais de alta performance.',
    uses: ['Linhas', 'Vasos', 'Tanques', 'Trocadores'],
    image: { src: '/images/servicos/isolamento-termico.webp' },
  },
  {
    title: 'Isolamento Acústico',
    description: 'Soluções eficientes para controle e redução de ruídos em ambientes, dutos e equipamentos industriais.',
    uses: ['Ambientes', 'Dutos', 'Equipamentos'],
    image: { src: '/images/servicos/isolamento-acustico.webp' },
  },
  {
    title: 'Proteção Passiva',
    description: 'Proteção contra incêndio para estruturas metálicas e sistemas de segurança em plantas industriais.',
    uses: ['Estruturas metálicas', 'Plantas industriais'],
    image: { src: '/images/servicos/protecao-passiva.webp' },
  },
  {
    title: 'Alpinismo Industrial',
    description: 'Acesso por cordas para inspeção, limpeza, pintura e isolamento em altura com técnica e total segurança.',
    uses: ['Inspeção', 'Limpeza', 'Pintura', 'Isolamento'],
    image: responsive('/images/projects/alphinismo/alphinismo 2.jpg', '320px'),
    photo: true,
  },
  {
    title: 'Pintura Industrial',
    description: 'Jateamento abrasivo, tratamento anticorrosivo e pintura por pulverização em estruturas e equipamentos.',
    uses: ['Jateamento', 'Anticorrosivo', 'Pulverização'],
    image: responsive('/images/projects/pintura industrial/pintura industrial 2.jpg', '320px'),
    photo: true,
  },
  {
    title: 'Solda e Caldeira',
    description: 'Serviços de solda de alta qualidade, montagem e manutenção de caldeiras, fornos e chaminés.',
    uses: ['Solda', 'Caldeiras', 'Fornos', 'Chaminés'],
    image: responsive('/images/projects/solda e caldeira/serviço de solda e caldeira.jpg', '320px'),
    photo: true,
  },
]

const pad = (n) => String(n).padStart(2, '0')

// Leva ao contato com o serviço já escolhido no formulário
const requestQuote = (title) => {
  window.dispatchEvent(new CustomEvent('baracho:service', { detail: title }))
  scrollToTarget('#contact')
}

const Arrow = ({ className = '' }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M7 17L17 7M17 7H8M17 7v9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const Services = () => {
  const root = useRef(null)
  const previewRef = useRef(null)
  const [hovered, setHovered] = useState(null)
  const [open, setOpen] = useState(0) // acordeão (celular/tablet)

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
        const xTo = gsap.quickTo(card, 'x', { duration: 0.6, ease: 'power3' })
        const yTo = gsap.quickTo(card, 'y', { duration: 0.6, ease: 'power3' })
        let lastX = 0
        const onMove = (e) => {
          const r = list.getBoundingClientRect()
          const x = e.clientX - r.left
          xTo(x)
          yTo(e.clientY - r.top)
          // inclina conforme a velocidade horizontal
          gsap.to(card, { rotate: gsap.utils.clamp(-10, 10, (x - lastX) * 0.6), duration: 0.6, overwrite: 'auto' })
          lastX = x
        }
        const show = () => gsap.to(card, { scale: 1, autoAlpha: 1, duration: 0.6, ease: 'expo.out' })
        const hide = () => gsap.to(card, { scale: 0.6, autoAlpha: 0, rotate: -6, duration: 0.4, ease: 'power3.in' })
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
        {/* Cabeçalho editorial */}
        <div data-sv-head className="grid gap-8 lg:grid-cols-[1fr_minmax(0,24rem)] lg:items-end">
          <h2 className="font-display text-[clamp(3.5rem,11vw,10rem)] leading-[0.82] font-extrabold tracking-tight text-white uppercase">
            Serviços
            <sup className="ml-2 align-top font-mono text-[0.14em] font-medium tracking-normal text-brand-500">({pad(services.length)})</sup>
          </h2>
          <div className="lg:pb-3">
            <p className="text-lg leading-relaxed text-zinc-400">
              Da especificação à execução em campo, entregamos soluções industriais completas com segurança e qualidade.
            </p>
            <a
              href="#contact"
              className="group mt-5 inline-flex items-center gap-2 border-b border-white/25 pb-1 text-sm font-semibold text-white transition-colors hover:border-brand-500 hover:text-brand-400"
            >
              Solicitar visita técnica
              <Arrow className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
        </div>

        {/* Índice */}
        <div data-sv-list className="group/list relative mt-16 sm:mt-20">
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

                  {/* Desktop: linha inteira leva ao orçamento do serviço */}
                  <button
                    type="button"
                    onClick={() => requestQuote(s.title)}
                    className="group/row hidden w-full grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,20rem)_3.5rem] items-center gap-6 py-7 text-left lg:grid"
                  >
                    <span data-sv-meta className="font-mono text-sm text-zinc-500 transition-colors group-hover/row:text-brand-400">
                      {pad(i + 1)}
                    </span>
                    <span className="overflow-hidden">
                      <span
                        data-sv-name
                        className="block font-display text-[clamp(2.5rem,4.6vw,4.75rem)] leading-[0.95] font-bold tracking-tight text-white uppercase transition-[color,translate] duration-500 ease-(--ease-out-expo) group-hover/row:translate-x-4 group-hover/row:text-brand-500"
                      >
                        {s.title}
                      </span>
                    </span>
                    <span data-sv-meta className="text-sm leading-relaxed text-zinc-400">
                      {s.description}
                      <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[0.68rem] tracking-[0.14em] text-zinc-500 uppercase">
                        {s.uses.map((u) => (
                          <span key={u}>/ {u}</span>
                        ))}
                      </span>
                    </span>
                    <span
                      data-sv-meta
                      className="grid size-14 place-items-center justify-self-end rounded-full border border-line-strong text-white transition-[rotate,background-color,border-color] duration-500 group-hover/row:rotate-45 group-hover/row:border-brand-500 group-hover/row:bg-brand-500"
                    >
                      <Arrow />
                    </span>
                  </button>

                  {/* Celular/tablet: acordeão */}
                  <div className="lg:hidden">
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? -1 : i)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center gap-4 py-5 text-left"
                    >
                      <span data-sv-meta className={`w-7 font-mono text-xs transition-colors ${isOpen ? 'text-brand-400' : 'text-zinc-500'}`}>
                        {pad(i + 1)}
                      </span>
                      <span className="min-w-0 flex-1 overflow-hidden">
                        <span
                          data-sv-name
                          className={`block font-display text-[clamp(1.75rem,7.5vw,3.25rem)] leading-[0.95] font-bold tracking-tight uppercase transition-colors ${
                            isOpen ? 'text-brand-500' : 'text-white'
                          }`}
                        >
                          {s.title}
                        </span>
                      </span>
                      <span
                        data-sv-meta
                        className={`grid size-10 shrink-0 place-items-center rounded-full border transition-[rotate,background-color,border-color,color] duration-500 ${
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
                        <div className="grid gap-5 pb-7 sm:grid-cols-[minmax(0,15rem)_1fr] sm:items-start sm:gap-8 sm:pl-11">
                          <img
                            {...s.image}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className={`aspect-[16/10] w-full rounded-2xl object-cover ring-1 ring-line sm:aspect-[4/5] ${s.photo ? 'grayscale-[25%]' : ''}`}
                          />
                          <div>
                            <p className="leading-relaxed text-zinc-400">{s.description}</p>
                            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[0.68rem] tracking-[0.14em] text-zinc-500 uppercase">
                              {s.uses.map((u) => (
                                <span key={u}>/ {u}</span>
                              ))}
                            </p>
                            <button
                              type="button"
                              onClick={() => requestQuote(s.title)}
                              className="mt-5 inline-flex items-center gap-2 border-b border-brand-500 pb-1 text-sm font-semibold text-white"
                            >
                              Pedir orçamento deste serviço
                              <Arrow className="size-4 text-brand-400" />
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

          {/* Cartão flutuante com a imagem do serviço (desktop) */}
          <div
            ref={previewRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-10 hidden aspect-[4/5] w-[19rem] overflow-hidden rounded-2xl bg-ink-950 shadow-[0_40px_80px_-20px_rgb(0_0_0/0.8)] ring-1 ring-white/10 lg:block"
          >
            {services.map((s, i) => (
              <img
                key={s.title}
                {...s.image}
                alt=""
                loading="lazy"
                decoding="async"
                className={`absolute inset-0 h-full w-full object-cover transition-[opacity,scale] duration-700 ease-(--ease-out-expo) ${
                  hovered === i ? 'scale-100 opacity-100' : 'scale-110 opacity-0'
                } ${s.photo ? 'grayscale-[25%] contrast-[1.05]' : ''}`}
              />
            ))}
            <span className="absolute bottom-3 left-3 rounded-full bg-ink-950/70 px-3 py-1 font-mono text-[0.62rem] tracking-[0.18em] text-zinc-300 uppercase backdrop-blur">
              {hovered !== null && `${pad(hovered + 1)} · ${services[hovered].title}`}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Services
