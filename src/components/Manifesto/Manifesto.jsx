import { useRef } from 'react'
import { gsap, MQ, SplitText, primeTransforms, useGSAP } from '../../lib/motion'
import RopeAccessArt from './RopeAccessArt'

const statement =
  'Há mais de 13 anos entramos nas áreas mais críticas da indústria — linhas de vapor, vasos de pressão, refinarias e tanques em altura. Em campo, segurança e rigor técnico não são discurso: são condição para operar.'

const highlights = ['segurança', 'rigor', 'técnico', 'operar.']

/**
 * 1) Manifesto: as palavras "acendem" uma a uma conforme o scroll (scrub).
 * 2) Zoom fixado: o quadro central cresce de um recorte até ocupar a tela inteira,
 *    revelando o tanque industrial 3D (Blender Cycles) e a telemetria NR-35.
 */
const Manifesto = () => {
  const root = useRef(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add(MQ.motion, () => {
        // --- Palavras acendendo no scroll
        const split = SplitText.create('[data-manifesto]', { type: 'words', wordsClass: 'mf-word' })
        primeTransforms(root.current, '[data-zoom-img], [data-climber], [data-annot], [data-zoom-word], [data-zoom-caption] > *')
        gsap.fromTo(
          split.words,
          { opacity: 0.14 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.1,
            scrollTrigger: { trigger: '[data-manifesto]', start: 'top 82%', end: 'bottom 45%', scrub: true },
          }
        )

        // --- Zoom fixado
        const zoom = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: '[data-zoom]',
            start: 'top top',
            end: '+=180%',
            pin: true,
            scrub: 1,
            anticipatePin: 1,
          },
        })
        const startClip = () =>
          window.innerWidth < 768 ? 'inset(24% 6% 24% 6% round 4px)' : 'inset(24% 26% 24% 26% round 4px)'
        zoom
          .fromTo('[data-zoom-frame]', { clipPath: startClip }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1 })
          .fromTo('[data-zoom-img]', { scale: 1.24 }, { scale: 1, duration: 1 }, 0)
          .fromTo('[data-climber]', { y: -36 }, { y: 58, stagger: 0.08, duration: 1.1 }, 0)
          .fromTo('[data-annot]', { y: -30, autoAlpha: 0 }, { y: 42, autoAlpha: 1, duration: 1.1 }, 0.22)
          .to('[data-zoom-word="l"]', { yPercent: -80, xPercent: -14, autoAlpha: 0, duration: 0.7 }, 0)
          .to('[data-zoom-word="r"]', { yPercent: 80, xPercent: 14, autoAlpha: 0, duration: 0.7 }, 0)
          .from('[data-zoom-caption] > *', { autoAlpha: 0, y: 44, stagger: 0.08, duration: 0.35 }, 0.74)
          .to({}, { duration: 0.25 })

        return () => split.revert()
      })
    },
    { scope: root }
  )

  return (
    <div ref={root}>
      {/* Manifesto editorial assimétrico */}
      <section id="manifesto" className="relative py-28 sm:py-40" aria-label="Manifesto">
        <div className="container-x grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-between lg:col-span-3 lg:border-r lg:border-line lg:pr-8">
            <p className="eyebrow">
              <span className="text-zinc-500">00</span>
              Manifesto
            </p>
            <div className="mt-8 hidden space-y-2 border-t border-line pt-6 font-mono text-[0.65rem] tracking-[0.2em] text-zinc-500 uppercase lg:block">
              <p className="text-zinc-300">Padrão de execução</p>
              <p>Sem atalhos em campo.</p>
              <p>Especificação cumprida à risca.</p>
            </div>
          </div>

          <div className="lg:col-span-9">
            <p
              data-manifesto
              className="font-display text-[clamp(2rem,4.9vw,4.65rem)] leading-[1.01] font-bold tracking-[-0.015em] text-white uppercase"
            >
              {statement.split(' ').map((word, i) => {
                const clean = word.toLowerCase().replace(/[,—]/g, '')
                return (
                  <span key={i} className={highlights.includes(clean) ? 'text-brand-500' : undefined}>
                    {word}{' '}
                  </span>
                )
              })}
            </p>
          </div>
        </div>
      </section>

      {/* Zoom fixado — Tanque 3D Cycles */}
      <section data-zoom className="relative h-svh overflow-hidden bg-ink-950" aria-label="Alpinismo industrial">
        <div
          className="absolute inset-0 flex flex-col justify-between px-4 py-[6svh] font-display text-[clamp(3.5rem,21vw,9rem)] leading-[0.8] font-extrabold tracking-[-0.03em] uppercase sm:px-8 md:py-[3svh] md:text-[min(13vw,19svh)]"
          aria-hidden="true"
        >
          <span data-zoom-word="l" className="text-outline self-start">
            Acesso
          </span>
          <span data-zoom-word="r" className="self-end text-brand-500">
            Altura
          </span>
        </div>

        <div data-zoom-frame className="absolute inset-0 overflow-hidden">
          <RopeAccessArt data-zoom-img className="h-full w-full origin-[54%_48%]" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/35 to-transparent" />
        </div>

        <div data-zoom-caption className="container-x absolute inset-x-0 bottom-0 pb-12 sm:pb-16 lg:pb-20">
          <p className="eyebrow">Alpinismo industrial · NR-35</p>
          <h2 className="mt-4 max-w-4xl font-display text-[clamp(2.5rem,7vw,6.25rem)] leading-[0.88] font-extrabold tracking-[-0.02em] text-white uppercase">
            Do chão ao topo, <span className="text-brand-500">sem parar</span> a planta.
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
            Inspeção, medição de espessura, tratamento anticorrosivo, pintura e isolamento em altura — onde o andaime
            não chega ou o cronograma não permite paradas longas.
          </p>
        </div>
      </section>
    </div>
  )
}

export default Manifesto
