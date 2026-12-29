import { useRef } from 'react'
import { gsap, MQ, SplitText, primeTransforms, useGSAP } from '../../lib/motion'
import RopeAccessArt from './RopeAccessArt'

const statement =
  'Em uma linha de vapor, o desafio é conter o calor. Em um tanque de aço, é proteger a superfície contra a corrosão.'
const highlights = ['calor.', 'corrosão.']

/**
 * 1) Manifesto: as palavras "acendem" uma a uma conforme o scroll (scrub).
 * 2) Zoom: a foto fixa no centro cresce de um recorte até ocupar a tela inteira.
 */
const Manifesto = () => {
  const root = useRef(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add(MQ.motion, () => {
        // --- Palavras acendendo
        const split = SplitText.create('[data-manifesto]', { type: 'words', wordsClass: 'mf-word' })
        primeTransforms(root.current, '[data-zoom-img], [data-climber], [data-annot], [data-zoom-word], [data-zoom-caption] > *')
        gsap.fromTo(
          split.words,
          { opacity: 0.12 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.1,
            scrollTrigger: { trigger: '[data-manifesto]', start: 'top 80%', end: 'bottom 45%', scrub: true },
          }
        )

        // --- Zoom fixado
        const zoom = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: '[data-zoom]',
            start: 'top top',
            end: '+=130%',
            invalidateOnRefresh: true,
            pin: true,
            scrub: 0.7,
            anticipatePin: 1,
          },
        })
        const startClip = () =>
          window.innerWidth < 768 ? 'inset(25% 6% 25% 6% round 2px)' : 'inset(25% 27% 25% 27% round 2px)'
        zoom
          .fromTo('[data-zoom-frame]', { clipPath: startClip }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1 })
          .fromTo('[data-zoom-img]', { scale: 1.3 }, { scale: 1, duration: 1 }, 0)
          .fromTo('[data-climber]', { y: -40 }, { y: 60, stagger: 0.06, duration: 1.1 }, 0)
          .fromTo('[data-annot]', { y: -40, autoAlpha: 0 }, { y: 60, autoAlpha: 1, duration: 1.1 }, 0.18)
          .to('[data-zoom-word="l"]', { yPercent: -80, xPercent: -15, autoAlpha: 0, duration: 0.7 }, 0)
          .to('[data-zoom-word="r"]', { yPercent: 80, xPercent: 15, autoAlpha: 0, duration: 0.7 }, 0)
          .from('[data-zoom-caption] > *', { autoAlpha: 0, y: 50, stagger: 0.08, duration: 0.35 }, 0.75)
          .to({}, { duration: 0.25 })

        return () => split.revert()
      })
    },
    { scope: root }
  )

  return (
    <div ref={root}>
      {/* Manifesto */}
      <section id="campo" className="bg-paper pt-16 pb-24 text-graphite sm:py-32 xl:py-44" aria-label="Em campo">
        <div className="container-x grid items-start gap-8 lg:grid-cols-[1fr_3.4fr]">
          <div className="lg:pt-3"><p className="eyebrow">Em campo</p></div>
          <p data-manifesto className="max-w-[24em] text-[clamp(2rem,4.3vw,5.1rem)] leading-[1.06] font-medium tracking-[-.042em]">
            {statement.split(' ').map((word, i) => (
              <span key={i} className={highlights.includes(word) ? 'text-brand-600' : undefined}>{word}{' '}</span>
            ))}
          </p>
        </div>
      </section>

      {/* Zoom fixado */}
      <section data-zoom className="relative h-svh min-h-96 overflow-hidden bg-ink-950" aria-label="Alpinismo industrial">
        <div
          className="absolute inset-0 flex flex-col justify-between px-4 py-[6svh] font-display text-[clamp(3.5rem,21vw,9rem)] leading-[0.8] font-extrabold tracking-tight uppercase sm:px-8 md:py-[3svh] md:text-[min(13vw,19svh)]"
          aria-hidden="true"
        >
          <span data-zoom-word="l" className="text-outline self-start motion-reduce:hidden">Acesso</span>
          <span data-zoom-word="r" className="self-end text-brand-500 motion-reduce:hidden">Por cordas</span>
        </div>

        <div data-zoom-frame className="absolute inset-0 overflow-hidden">
          <RopeAccessArt data-zoom-img className="h-full w-full origin-[55%_50%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/30 to-transparent" />
        </div>

        <div data-zoom-caption className="container-x absolute inset-x-0 bottom-0 pb-[max(2rem,6svh)]">
          <p className="eyebrow">Alpinismo industrial</p>
          <h2 className="mt-4 max-w-3xl font-display text-[clamp(2.5rem,7vw,6.25rem)] leading-[0.9] font-extrabold text-white uppercase">
            Trabalho em altura
          </h2>
          <p className="mt-4 max-w-md text-base text-zinc-200 sm:text-lg">
            Com acesso por cordas, nossa equipe inspeciona e trata a superfície de tanques, torres e chaminés.
          </p>
        </div>
      </section>
    </div>
  )
}

export default Manifesto
