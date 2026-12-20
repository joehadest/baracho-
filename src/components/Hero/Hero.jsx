import { useRef } from 'react'
import { gsap, MQ, onIntroDone, SplitText, primeTransforms, useGSAP } from '../../lib/motion'
import Roll from '../ui/Roll'
import HeroVideo from './HeroVideo'

const datums = [
  {
    code: '01',
    label: 'Em operação desde',
    value: '22.02.2013',
    note: '13 anos contínuos em campo',
  },
  {
    code: '02',
    label: 'Conformidade',
    value: 'NR-35 · NR-33',
    note: 'Segurança como condição de obra',
  },
  {
    code: '03',
    label: 'Mobilização nacional',
    value: 'RN · CE · AL · RJ · RS',
    note: 'Usinas, refinarias e estaleiros',
  },
]

const lines = [
  { text: 'Engenharia industrial' },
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
        primeTransforms(
          root.current,
          '.hero-char, [data-hero-fade], [data-hero-media], [data-hero-img], [data-hero-feature], [data-hero-parallax], [data-hero-content], [data-hero-strip]'
        )

        gsap.set(pieces, { yPercent: 115, rotate: fine ? 5 : 0 })
        gsap.set('[data-hero-fade]', { autoAlpha: 0, y: fine ? 24 : 14 })
        gsap.set('[data-hero-img]', { scale: fine ? 1.24 : 1.08 })
        gsap.set('[data-hero-feature]', { autoAlpha: 0, y: fine ? 20 : 10 })
        if (fine) gsap.set('[data-hero-media]', { clipPath: 'inset(12% 12% 12% 12% round 4px)' })

        const intro = gsap.timeline({ paused: true })
        if (fine) {
          intro.to('[data-hero-media]', { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.55, ease: 'expo.inOut' })
        }
        intro
          .to('[data-hero-img]', { scale: 1.04, duration: fine ? 2.2 : 1.4, ease: 'expo.out' }, fine ? '<0.15' : 0)
          .to(pieces, { yPercent: 0, rotate: 0, duration: fine ? 1.15 : 0.8, stagger: fine ? 0.016 : 0.04 }, fine ? '<0.45' : 0.05)
          .to('[data-hero-fade]', { autoAlpha: 1, y: 0, duration: 0.85, stagger: 0.08 }, '<0.25')
          .to('[data-hero-feature]', { autoAlpha: 1, y: 0, duration: 0.75, stagger: 0.06 }, '<0.1')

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
      {/* Fundo: loop 3D renderizado no Blender. O corredor central fica aberto à leitura visual. */}
      <div data-hero-parallax className="absolute inset-0 -z-10">
        <div data-hero-media className="absolute inset-0 overflow-hidden">
          <div data-hero-img className="absolute inset-0 scale-104">
            <HeroVideo />
          </div>
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_24%,rgb(9_9_11/0.55)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 from-10% via-ink-950/70 via-[44%] to-transparent to-[74%]" />
        <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-ink-950/85 to-transparent" />
      </div>

      {/* Conteúdo principal */}
      <div
        data-hero-content
        className="container-x relative flex flex-1 flex-col justify-between pt-[max(6.25rem,calc(env(safe-area-inset-top)+4.75rem))] pb-6 sm:pt-28 sm:pb-10 lg:pb-14"
      >
        {/* Metadados operacionais discretos no topo (desktop) */}
        <div data-hero-fade className="hidden items-center justify-between border-t border-line pt-4 font-mono text-[0.65rem] tracking-[0.22em] text-zinc-500 uppercase lg:flex">
          <span>+ 05°47&apos;S · 35°12&apos;W — SEDE NATAL / RN</span>
          <span className="text-zinc-400">ISOLAMENTO · PROTEÇÃO PASSIVA · ALPINISMO · PINTURA · CALDEIRARIA</span>
        </div>

        <div className="mt-auto grid items-end gap-6 sm:gap-8 xl:grid-cols-12 xl:gap-x-14">
          <div className="@container xl:col-span-7">
            <p data-hero-fade className="eyebrow max-sm:gap-2 max-sm:text-[0.65rem] max-sm:tracking-[0.16em] max-sm:before:w-5">
              <span className="min-[360px]:hidden">Desde 2013</span>
              <span className="hidden min-[360px]:inline">Desde 2013 · Serviços Industriais</span>
            </p>

            <h1 className="mt-3 font-display text-[clamp(2.35rem,13.6vw,3.4rem)] leading-[0.86] font-extrabold tracking-[-0.025em] text-white uppercase sm:mt-4 sm:text-[clamp(2.75rem,7.6vw,4.75rem)] sm:leading-[0.88] xl:text-[clamp(2.2rem,11.2cqi,6.35rem)]">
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

          <div className="max-w-xl xl:col-span-5 xl:justify-self-end xl:pb-1.5">
            <p data-hero-fade className="text-[0.95rem] leading-relaxed text-zinc-300 sm:text-[1.06rem]">
              Isolamento térmico e acústico, proteção passiva contra incêndio, acesso por cordas e pintura industrial —
              executados em refinarias, usinas, estaleiros e plantas fabris em todo o país.
            </p>

            <div data-hero-fade className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:gap-3">
              <a href="#featured" className="btn btn-primary min-h-12 w-full uppercase sm:w-auto" data-magnetic="0.25">
                <Roll>Ver obras em campo</Roll>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 12h14m0 0l-6-6m6 6l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <a href="#contact" className="btn btn-ghost min-h-12 w-full uppercase sm:w-auto" data-magnetic="0.25">
                <Roll>Solicitar orçamento</Roll>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Faixa técnica de datum — sem ícones genéricos em bolhas */}
      <div data-hero-strip className="relative border-t border-line bg-ink-950/95 pb-[env(safe-area-inset-bottom)]">
        <div className="container-x grid grid-cols-3 divide-x divide-line lg:grid-cols-[1fr_1fr_1fr_auto]">
          {datums.map((d) => (
            <div
              key={d.code}
              data-hero-feature
              className="flex flex-col justify-start px-2.5 py-3.5 sm:px-7 sm:py-5 sm:first:pl-0 lg:py-6"
            >
              <div className="flex items-center gap-2 font-mono text-[0.6rem] tracking-[0.2em] text-zinc-500 uppercase sm:text-[0.65rem]">
                <span className="text-brand-500">{d.code}</span>
                <span className="hidden sm:inline">/ {d.label}</span>
              </div>
              <p className="mt-1 font-display text-[0.82rem] leading-tight font-bold tracking-[0.03em] text-white uppercase min-[380px]:text-base sm:mt-2 sm:text-2xl">
                {d.value}
              </p>
              <p className="mt-0.5 hidden text-xs text-zinc-500 sm:block">{d.note}</p>
            </div>
          ))}

          {/* Indicador vertical de scroll (desktop) */}
          <a
            href="#manifesto"
            data-hero-feature
            aria-label="Rolar para o manifesto"
            className="hidden items-center gap-4 pl-8 text-zinc-500 transition-colors hover:text-white lg:flex"
          >
            <span className="font-mono text-[0.62rem] tracking-[0.24em] uppercase">Role</span>
            <span className="scroll-cue relative h-10 w-px overflow-hidden bg-line-strong" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  )
}

export default Hero
