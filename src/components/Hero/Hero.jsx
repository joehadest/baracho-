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

// Duas linhas fechadas. O tamanho acompanha a coluna (cqi) para a primeira
// nunca quebrar no meio — o corredor 3D fica no vão entre o título e o texto.
const lines = [
  { text: 'Soluções industriais' },
  { text: 'com ', accent: 'segurança.' },
]

const Hero = () => {
  const root = useRef(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      // No celular a abertura é por palavra e sem blur: menos camadas na GPU.
      const build = (fine) => {
        const split = SplitText.create('[data-hero-line]', {
          type: fine ? 'chars' : 'words',
          charsClass: 'hero-char',
          wordsClass: 'hero-char',
        })
        const pieces = fine ? split.chars : split.words
        primeTransforms(root.current, '.hero-char, [data-hero-fade], [data-hero-media], [data-hero-img], [data-hero-feature], [data-hero-parallax], [data-hero-content], [data-hero-strip]')

        gsap.set(pieces, { yPercent: 115, rotate: fine ? 6 : 0 })
        gsap.set('[data-hero-fade]', { autoAlpha: 0, y: fine ? 28 : 16 })
        gsap.set('[data-hero-img]', { scale: fine ? 1.28 : 1.08 })
        gsap.set('[data-hero-feature]', { autoAlpha: 0, y: fine ? 28 : 12 })
        if (fine) gsap.set('[data-hero-media]', { clipPath: 'inset(14% 14% 14% 14% round 28px)' })

        const intro = gsap.timeline({ paused: true })
        if (fine) {
          intro.to('[data-hero-media]', { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.6, ease: 'expo.inOut' })
        }
        intro
          .to('[data-hero-img]', { scale: 1.05, duration: fine ? 2.2 : 1.4, ease: 'expo.out' }, fine ? '<0.15' : 0)
          .to(pieces, { yPercent: 0, rotate: 0, duration: fine ? 1.15 : 0.8, stagger: fine ? 0.018 : 0.04 }, fine ? '<0.45' : 0.05)
          .to('[data-hero-fade]', { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08 }, '<0.25')
          .to('[data-hero-feature]', { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.06 }, '<0.1')

        onIntroDone(() => intro.play())

        const out = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
        })
        out
          .to('[data-hero-parallax]', { yPercent: fine ? 12 : 6, ease: 'none' }, 0)
          .to(
            '[data-hero-content]',
            { yPercent: fine ? -18 : -8, autoAlpha: 0, ...(fine ? { filter: 'blur(6px)' } : {}), ease: 'none' },
            0
          )
          .to('[data-hero-strip]', { autoAlpha: 0, ease: 'none' }, 0)

        return () => split.revert()
      }

      mm.add(`${MQ.motion} and (min-width: 1024px)`, () => build(true))
      mm.add(`${MQ.motion} and (max-width: 1023px)`, () => build(false))
    },
    { scope: root }
  )

  return (
    <section ref={root} id="home" className="relative isolate flex min-h-svh flex-col overflow-hidden bg-ink-950">
      {/* Fundo: loop 3D. A câmera anda no centro do rack, então o véu escurece a base (onde fica o texto) e deixa o corredor livre. */}
      <div data-hero-parallax className="absolute inset-0 -z-10">
        <div data-hero-media className="absolute inset-0 overflow-hidden">
          <div data-hero-img className="absolute inset-0 scale-105">
            <HeroVideo />
          </div>
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,rgb(11_11_13/0.45)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 from-8% via-ink-950/75 via-[42%] to-transparent to-[72%]" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-ink-950/80 to-transparent" />
      </div>

      <div data-hero-content className="container-x relative flex flex-1 flex-col justify-end pt-[max(6.25rem,calc(env(safe-area-inset-top)+4.75rem))] pb-6 sm:pt-28 sm:pb-12 lg:pb-16">
        <div className="grid items-end gap-5 sm:gap-8 xl:grid-cols-12 xl:gap-x-16">
          <div className="@container xl:col-span-7">
            <p data-hero-fade className="eyebrow max-sm:gap-2 max-sm:text-[0.68rem] max-sm:tracking-[0.14em] max-sm:before:w-5">
              <span className="min-[360px]:hidden">Desde 2013</span>
              <span className="hidden min-[360px]:inline">Desde 2013 · Serviços industriais</span>
            </p>

            <h1 className="mt-3 font-display text-[clamp(2.35rem,14.2vw,3.4rem)] leading-[0.88] font-extrabold tracking-tight text-white uppercase sm:mt-5 sm:text-[clamp(2.75rem,7.6vw,4.75rem)] sm:leading-[0.9] xl:text-[clamp(2.15rem,11.5cqi,6.25rem)]">
              {lines.map((line) => (
                <span key={line.text + (line.accent ?? '')} className="line-clip block">
                  <span data-hero-line className="block text-balance sm:text-nowrap">
                    {line.text}
                    {line.accent && <span className="text-brand-500">{line.accent}</span>}
                  </span>
                </span>
              ))}
            </h1>
          </div>

          <div className="max-w-xl xl:col-span-5 xl:justify-self-end xl:pb-2">
            <p data-hero-fade className="text-[0.95rem] leading-snug text-zinc-200 sm:text-lg sm:leading-relaxed">
              Isolamento térmico e acústico, proteção passiva, alpinismo e pintura industrial — executados
              com rigor técnico e excelência em cada etapa.
            </p>

            <div data-hero-fade className="mt-5 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:gap-3">
              <a href="#projects" className="btn btn-primary min-h-12 w-full sm:w-auto" data-magnetic="0.3">
                <Roll>Conheça nossos projetos</Roll>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 12h14m0 0l-6-6m6 6l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <a href="#contact" className="btn btn-ghost min-h-12 w-full sm:w-auto" data-magnetic="0.3">
                <Roll>Pedir orçamento</Roll>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Faixa de prova. No celular só os três títulos, lado a lado; a descrição entra a partir do sm. */}
      <div data-hero-strip className="relative border-t border-line bg-ink-950 pb-[env(safe-area-inset-bottom)]">
        <div className="container-x grid grid-cols-3 divide-x divide-line">
          {features.map((f) => (
            <div
              key={f.title}
              data-hero-feature
              className="flex items-center justify-center px-2 py-3 text-center sm:justify-start sm:px-8 sm:py-6 sm:text-left sm:first:pl-0 sm:last:pr-0 lg:py-7"
            >
              <span className="mr-4 hidden size-11 shrink-0 place-items-center rounded-full bg-brand-500/10 text-brand-400 ring-1 ring-brand-500/30 sm:grid">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {f.icon}
                </svg>
              </span>
              <div className="min-w-0">
                <p className="font-display text-[0.72rem] leading-tight font-bold tracking-wide text-white uppercase min-[380px]:text-sm sm:text-xl">{f.title}</p>
                <p className="mt-1.5 hidden text-sm leading-snug text-zinc-400 sm:block">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Hero
