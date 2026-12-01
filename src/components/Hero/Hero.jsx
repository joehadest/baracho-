import { useRef } from 'react'
import { gsap, MQ, onIntroDone, SplitText, primeTransforms, useGSAP } from '../../lib/motion'
import Roll from '../ui/Roll'
import HeroVideo from './HeroVideo'

const features = [
  {
    title: '12+ anos',
    text: 'de experiência em campo',
    icon: <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />,
  },
  {
    title: 'Segurança',
    text: 'como prioridade absoluta',
    icon: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  },
  {
    title: 'Todo o Brasil',
    text: 'atendimento nacional',
    icon: <path d="M13 10V3L4 14h7v7l9-11h-7z" />,
  },
]

const lines = [
  { text: 'Soluções' },
  { text: 'industriais com' },
  { text: 'segurança', accent: true },
]

const Hero = () => {
  const root = useRef(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add(MQ.motion, () => {
        const split = SplitText.create('[data-hero-line]', { type: 'chars', charsClass: 'hero-char' })
        primeTransforms(root.current, '.hero-char, [data-hero-fade], [data-hero-media], [data-hero-img], [data-hero-feature], [data-hero-parallax], [data-hero-content], [data-hero-strip]')

        gsap.set(split.chars, { yPercent: 115, rotate: 6 })
        gsap.set('[data-hero-fade]', { autoAlpha: 0, y: 30 })
        gsap.set('[data-hero-media]', { clipPath: 'inset(18% 22% 18% 22% round 28px)' })
        gsap.set('[data-hero-img]', { scale: 1.35 })
        gsap.set('[data-hero-feature]', { autoAlpha: 0, y: 40 })

        const intro = gsap.timeline({ paused: true })
        intro
          .to('[data-hero-media]', { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.8, ease: 'expo.inOut' })
          .to('[data-hero-img]', { scale: 1.08, duration: 2.4, ease: 'expo.out' }, '<0.2')
          .to(split.chars, { yPercent: 0, rotate: 0, duration: 1.2, stagger: 0.022 }, '<0.55')
          .to('[data-hero-fade]', { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1 }, '<0.35')
          .to('[data-hero-feature]', { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, '<0.2')

        onIntroDone(() => intro.play())

        // Saída cinematográfica ao rolar: foto aproxima, texto sobe e desfoca
        const out = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
        })
        out
          .to('[data-hero-parallax]', { yPercent: 18, ease: 'none' }, 0)
          .to('[data-hero-content]', { yPercent: -35, autoAlpha: 0, filter: 'blur(6px)', ease: 'none' }, 0)
          .to('[data-hero-strip]', { yPercent: 60, autoAlpha: 0, ease: 'none' }, 0)

        return () => split.revert()
      })
    },
    { scope: root }
  )

  return (
    <section ref={root} id="home" className="relative isolate flex min-h-svh flex-col overflow-hidden bg-ink-950 bg-noise">
      {/* Fundo: loop 3D renderizado no Blender */}
      <div data-hero-parallax className="absolute inset-0 -z-10">
        <div data-hero-media className="absolute inset-0 overflow-hidden">
          <div data-hero-img className="absolute inset-0 scale-105">
            <HeroVideo />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/75 to-ink-950/0" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-ink-950/60" />
        </div>
        <div className="absolute inset-0 bg-blueprint opacity-60" />
        <div className="absolute -bottom-40 -left-40 size-[36rem] rounded-full bg-brand-600/25 blur-[120px]" />
      </div>

      {/*
        Tudo cabe numa tela só, em qualquer aparelho: tamanhos e espaçamentos
        acompanham a ALTURA da tela (svh), não só a largura.
      */}
      <div data-hero-content className="container-x flex flex-1 flex-col justify-center pt-[calc(4.75rem+2.5svh)] pb-[clamp(1rem,4svh,3.5rem)]">
        <div className="max-w-4xl">
          <p data-hero-fade className="eyebrow max-[389px]:gap-2 max-[389px]:text-[0.65rem] max-[389px]:tracking-[0.14em] max-[389px]:before:w-5">Desde 2013 · Serviços industriais</p>

          <h1 className="mt-[clamp(0.75rem,2.5svh,1.75rem)] font-display text-[clamp(2.4rem,min(11.5vw,11svh),8.5rem)] leading-[0.86] font-extrabold tracking-tight text-white uppercase">
            {lines.map((line) => (
              <span key={line.text} className="line-clip block">
                <span data-hero-line className={`block ${line.accent ? 'text-brand-500' : ''}`}>
                  {line.text}
                  {line.accent && <span className="text-white">.</span>}
                </span>
              </span>
            ))}
          </h1>

          <p
            data-hero-fade
            className="mt-[clamp(0.75rem,3svh,2rem)] max-w-xl text-[0.95rem] leading-relaxed text-zinc-300 max-[389px]:text-[0.85rem] max-[389px]:leading-snug sm:text-lg xl:text-xl [@media(max-height:480px)]:hidden"
          >
            Isolamento térmico e acústico, proteção passiva, alpinismo e pintura industrial — executados
            com rigor técnico e excelência em cada etapa.
          </p>

          <div data-hero-fade className="mt-[clamp(1rem,4svh,2.5rem)] flex flex-wrap gap-2.5 max-[389px]:grid max-[389px]:grid-cols-2 sm:gap-3">
            <a href="#projects" className="btn btn-primary max-sm:px-4 max-sm:py-3 max-sm:text-[0.8rem] max-[389px]:px-2 max-[389px]:text-[0.75rem]" data-magnetic="0.3">
              {/* em telas bem estreitas o rótulo encurta para os dois botões caberem lado a lado */}
              <Roll>
                <span className="max-[389px]:hidden">Conheça nossos projetos</span>
                <span className="min-[390px]:hidden">Nossos projetos</span>
              </Roll>
              <svg className="max-[389px]:hidden" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M5 12h14m0 0l-6-6m6 6l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <a href="#contact" className="btn btn-ghost max-sm:px-4 max-sm:py-3 max-sm:text-[0.8rem] max-[389px]:px-2 max-[389px]:text-[0.75rem]" data-magnetic="0.3">
              <Roll>Pedir orçamento</Roll>
            </a>
          </div>
        </div>
      </div>

      {/* Indicador de rolagem */}
      <div data-hero-fade className="pointer-events-none absolute right-6 bottom-36 hidden flex-col items-center gap-4 lg:flex xl:right-10">
        <span className="font-mono text-[0.65rem] tracking-[0.3em] text-zinc-500 uppercase [writing-mode:vertical-rl]">Role</span>
        <span className="scroll-cue relative h-16 w-px overflow-hidden bg-line-strong" />
      </div>

      {/* Faixa de destaques */}
      <div data-hero-strip className="relative border-t border-line bg-ink-950/60 backdrop-blur-md">
        {/* Celular: 3 colunas compactas lado a lado (antes empilhava 3 linhas) */}
        <div className="container-x grid grid-cols-3 divide-x divide-line">
          {features.map((f) => (
            <div
              key={f.title}
              data-hero-feature
              className="flex flex-col items-start gap-2 px-3 py-[clamp(0.75rem,2.2svh,1.75rem)] first:pl-0 last:pr-0 sm:flex-row sm:items-center sm:gap-4 sm:px-8"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-500/10 text-brand-400 ring-1 ring-brand-500/30 max-[359px]:hidden sm:size-11">
                <svg className="size-4 sm:size-5" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {f.icon}
                </svg>
              </span>
              <div>
                <p className="font-display text-[0.95rem] leading-tight font-bold tracking-wide text-white uppercase sm:text-xl">{f.title}</p>
                <p className="text-[0.7rem] leading-snug text-zinc-400 sm:text-sm">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Hero
