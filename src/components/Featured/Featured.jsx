import { useCallback, useRef, useState } from 'react'
import { fieldCases } from '../../data/fieldCases'
import { gsap, MQ, primeTransforms, useGSAP } from '../../lib/motion'
import SectionHeading from '../ui/SectionHeading'
import Lightbox, { openLightbox } from '../ui/Lightbox'

const items = fieldCases
const pad = (n) => String(n).padStart(2, '0')

const ArrowButton = ({ dir, onClick, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={dir === 'prev' ? 'Obras anteriores' : 'Próximas obras'}
    className="grid size-11 place-items-center rounded-[2px] border border-line-strong text-white transition hover:border-brand-500 hover:bg-brand-500 disabled:pointer-events-none disabled:opacity-30"
  >
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={dir === 'prev' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </button>
)

/**
 * Obras reais em campo (plantas industriais pelo Brasil).
 * Desktop: seção fixada com rolagem horizontal + parallax interno nas fotografias.
 * Mobile/tablet: carrossel nativo com scroll-snap e controles.
 */
const Featured = () => {
  const root = useRef(null)
  const trackRef = useRef(null)
  const barRef = useRef(null)
  const currentRef = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: false })
  const [selected, setSelected] = useState(null)

  const paint = useCallback((progress) => {
    if (barRef.current) barRef.current.style.transform = `scaleX(${Math.max(0.06, progress)})`
    if (currentRef.current) currentRef.current.textContent = pad(Math.round(progress * (items.length - 1)) + 1)
  }, [])

  const onNativeScroll = () => {
    const el = trackRef.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    const max = el.scrollWidth - el.clientWidth
    const p = el.scrollLeft / max
    paint(p)
    const next = { start: p <= 0.001, end: p >= 0.999 }
    if (next.start !== edges.start || next.end !== edges.end) setEdges(next)
  }

  const scroll = (dir) => {
    const el = trackRef.current
    el?.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' })
  }

  useGSAP(
    () => {
      paint(0)
      primeTransforms(root.current, '[data-feat-card], [data-feat-img]')
      primeTransforms(null, trackRef.current)
      const mm = gsap.matchMedia()

      mm.add(MQ.desktop, () => {
        const track = trackRef.current
        const distance = () => {
          const last = track.lastElementChild
          const padLeft = parseFloat(getComputedStyle(track).paddingLeft)
          return Math.max(0, last.offsetLeft + last.offsetWidth + padLeft - track.clientWidth)
        }

        const slide = gsap.to(track, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: () => `+=${distance() * 0.8}`,
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => paint(self.progress),
          },
        })

        // Parallax suave interno nas fotografias reais de campo
        gsap.utils.toArray('[data-feat-img]', track).forEach((img) => {
          gsap.fromTo(
            img,
            { xPercent: -7 },
            {
              xPercent: 7,
              ease: 'none',
              scrollTrigger: {
                trigger: img.parentElement,
                containerAnimation: slide,
                start: 'left right',
                end: 'right left',
                scrub: true,
              },
            }
          )
        })

        gsap.from('[data-feat-card]', {
          yPercent: 24,
          autoAlpha: 0,
          stagger: 0.06,
          duration: 1.2,
          scrollTrigger: { trigger: root.current, start: 'top 72%', once: true },
        })
      })

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-feat-card]', {
          x: 64,
          autoAlpha: 0,
          stagger: 0.07,
          duration: 1.1,
          scrollTrigger: { trigger: trackRef.current, start: 'top 85%', once: true },
        })
      })
    },
    { scope: root }
  )

  const open = (index, e) => openLightbox(e.currentTarget.querySelector('img'), items[index].image, () => setSelected(index))

  return (
    <section
      ref={root}
      id="featured"
      className="relative scroll-mt-20 overflow-hidden bg-ink-950 py-24 sm:py-32 lg:flex lg:h-svh lg:flex-col lg:justify-center lg:py-0"
    >
      <div className="container-x lg:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <SectionHeading
            eyebrow="Obras em campo"
            title={
              <>
                Referências <span className="text-brand-500">nacionais</span>
              </>
            }
          >
            Registros reais de execução em refinarias, termelétricas, siderúrgicas e estaleiros — clique em qualquer
            obra para inspecionar os detalhes.
          </SectionHeading>
          <div className="flex gap-2 lg:hidden">
            <ArrowButton dir="prev" onClick={() => scroll(-1)} disabled={edges.start} />
            <ArrowButton dir="next" onClick={() => scroll(1)} disabled={edges.end} />
          </div>
          <p className="hidden items-center gap-3 font-mono text-[0.68rem] tracking-[0.22em] text-zinc-500 uppercase lg:flex">
            Role para percorrer as obras
            <svg width="28" height="12" viewBox="0 0 28 12" fill="none" aria-hidden="true" className="animate-nudge text-brand-500">
              <path d="M0 6h26m0 0l-5-5m5 5l-5 5" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </p>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={onNativeScroll}
        className="no-scrollbar relative mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-4 sm:scroll-px-6 sm:gap-6 sm:px-6 lg:mt-10 lg:snap-none lg:overflow-visible lg:px-[max(2.5rem,calc((100vw-90rem)/2+2.5rem))] lg:pb-0"
      >
        {items.map((project, index) => (
          <button
            key={project.image}
            type="button"
            data-feat-card
            data-cursor="Ver"
            onClick={(e) => open(index, e)}
            className="group flex w-[80%] shrink-0 flex-col self-start snap-start text-left sm:w-[46%] lg:w-[min(34rem,56svh)]"
          >
            <div className="relative aspect-[6/5] w-full overflow-hidden rounded-[2px] border border-line bg-ink-850 transition-colors duration-500 group-hover:border-brand-500/70">
              <img
                data-feat-img
                src={project.image}
                srcSet={`${project.image.replace('/images/cases/', '/images/cases/m/')} 540w, ${project.image} 900w`}
                sizes="(min-width: 1024px) 38vw, (min-width: 640px) 46vw, 80vw"
                alt={`${project.title} — ${project.client} (${project.location})`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 ease-(--ease-out-expo) lg:scale-[1.16] lg:group-hover:scale-[1.22]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/65 via-transparent to-ink-950/25" />

              {/* Tag de planta / estado (sem backdrop-blur para 60fps no mobile) */}
              <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 border border-white/15 bg-ink-950/92 px-2.5 py-1 font-mono text-[0.62rem] tracking-[0.18em] text-zinc-200 uppercase">
                <span className="text-brand-400">{project.state}</span>
                <span className="text-zinc-600">/</span>
                <span>{project.client}</span>
              </div>
            </div>

            <div className="mt-4 flex items-start justify-between gap-4 border-t border-line pt-3.5">
              <div className="flex items-start gap-3">
                <span className="pt-0.5 font-mono text-[0.68rem] text-brand-500">{pad(index + 1)}</span>
                <div>
                  <h3 className="font-display text-2xl leading-[0.98] font-bold tracking-[0.01em] text-white uppercase transition-colors group-hover:text-brand-400">
                    {project.title}
                  </h3>
                  <span className="mt-1 block font-mono text-[0.64rem] tracking-[0.18em] text-zinc-500 uppercase">
                    {project.categoryLabel} · {project.location}
                  </span>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="container-x mt-8 lg:mt-10">
        <div className="flex items-center gap-4 font-mono text-xs text-zinc-500 lg:pr-16">
          <span ref={currentRef} className="w-6 text-white tabular-nums">
            01
          </span>
          <div className="relative h-px flex-1 bg-line-strong">
            <div ref={barRef} className="absolute inset-0 origin-left bg-brand-500" style={{ transform: 'scaleX(0.06)' }} />
          </div>
          <span>{pad(items.length)}</span>
        </div>
      </div>

      <Lightbox items={items} index={selected} onClose={() => setSelected(null)} onChange={setSelected} />
    </section>
  )
}

export default Featured
