import { useRef } from 'react'
import { gsap, MQ, ScrollTrigger, primeTransforms, useGSAP } from '../../lib/motion'

const items = [
  'Isolamento Térmico',
  'Isolamento Acústico',
  'Proteção Passiva',
  'Alpinismo Industrial',
  'Pintura Industrial',
  'Solda e Caldeiraria',
  'Refratário',
  'Estrutura Metálica',
]

const DatumCross = ({ className }) => (
  <svg width="14" height="14" viewBox="0 0 16 16" className={className} aria-hidden="true">
    <path d="M8 1v14M1 8h14" stroke="currentColor" strokeWidth="1.5" />
  </svg>
)

const Row = ({ hidden, mark }) => (
  <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
    {items.map((item) => (
      <li
        key={item}
        className="flex items-center gap-8 pr-8 font-display text-2xl font-bold tracking-[0.03em] whitespace-nowrap uppercase sm:text-4xl"
      >
        {item}
        <DatumCross className={mark} />
      </li>
    ))}
  </ul>
)

/**
 * Duas faixas cruzadas em sentidos opostos.
 * Anima `rotation` diretamente na GPU (sem recalcular variáveis CSS no scroll).
 */
const Marquee = () => {
  const root = useRef(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MQ.motion, () => {
        primeTransforms(root.current, '[data-track], [data-band]')
        const tracks = gsap.utils.toArray('[data-track]')
        const loops = tracks.map((track, i) =>
          gsap
            .fromTo(
              track,
              { xPercent: i === 0 ? 0 : -50 },
              { xPercent: i === 0 ? -50 : 0, duration: 40, ease: 'none', repeat: -1 }
            )
            .totalTime(4000)
        )

        let direction = 1
        let lastBoostAt = 0
        const play = (self) => loops.forEach((loop) => (self.isActive ? loop.resume() : loop.pause()))
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: 'top bottom',
          end: 'bottom top',
          onToggle: play,
          onRefresh: play,
          onUpdate: (self) => {
            const now = performance.now()
            if (now - lastBoostAt < 60 && self.direction === direction) return
            lastBoostAt = now
            const v = self.getVelocity()
            if (self.direction !== direction) direction = self.direction
            const boost = gsap.utils.clamp(1, 5.5, 1 + Math.abs(v) / 260)
            loops.forEach((loop) => {
              gsap.to(loop, { timeScale: direction * boost, duration: 0.2, overwrite: true })
              gsap.to(loop, { timeScale: direction, duration: 1.1, delay: 0.2, ease: 'power2.out' })
            })
          },
        })

        // Inclinação pura em `rotation` (transform GPU, sem recalcular estilo CSS)
        gsap.fromTo(
          '[data-band="a"]',
          { rotation: -4 },
          { rotation: -1.25, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } }
        )
        gsap.fromTo(
          '[data-band="b"]',
          { rotation: 4 },
          { rotation: 1.25, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } }
        )

        return () => st.kill()
      })
    },
    { scope: root }
  )

  return (
    <div ref={root} className="relative z-10 -my-6 overflow-hidden py-16 sm:py-24">
      <div
        data-band="b"
        className="absolute inset-x-[-10%] top-1/2 -translate-y-1/2 rotate-2 border-y border-line-strong bg-ink-900 py-4 text-zinc-500 will-change-transform"
      >
        <div data-track className="flex w-max will-change-transform">
          <Row hidden mark="text-brand-500" />
          <Row hidden mark="text-brand-500" />
        </div>
      </div>
      <div
        data-band="a"
        className="relative mx-[-10%] -rotate-2 border-y border-brand-700 bg-brand-500 py-4 text-white shadow-[0_24px_48px_-20px_rgb(0_0_0/0.8)] will-change-transform"
      >
        <div data-track className="flex w-max will-change-transform">
          <Row mark="text-ink-950/75" />
          <Row hidden mark="text-ink-950/75" />
        </div>
      </div>
    </div>
  )
}

export default Marquee
