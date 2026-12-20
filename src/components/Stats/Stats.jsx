import { useEffect, useRef, useState } from 'react'
import { partnerPlants } from '../../data/fieldCases'

const stats = [
  { value: 13, suffix: '+', label: 'Anos em operação', detail: 'Desde 22.02.2013' },
  { value: 10, suffix: '', label: 'Especialidades', detail: 'Do isolamento à caldeiraria' },
  { value: 5, suffix: '+', label: 'Estados atendidos', detail: 'RN · CE · AL · RJ · RS' },
  { value: 100, suffix: '%', label: 'Foco normativo', detail: 'NR-35 · NR-33 · NR-18' },
]

const easeOut = (t) => 1 - Math.pow(1 - t, 4)

const Counter = ({ value, suffix, run }) => {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!run) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(value)
      return
    }
    let frame
    const start = performance.now()
    const duration = 1700
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1)
      setCount(Math.round(easeOut(t) * value))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [run, value])

  return (
    <span className="tabular-nums">
      {count}
      <span className="text-brand-600">{suffix}</span>
    </span>
  )
}

const Stats = () => {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section
      ref={ref}
      data-surface="paper"
      aria-label="Indicadores e plantas atendidas"
      className="relative isolate overflow-hidden border-t border-paper-line-strong bg-paper-200 text-paper-ink"
    >
      {/* Indicadores numéricos */}
      <div className="container-x grid grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className={`reveal flex flex-col justify-between gap-3 py-12 sm:py-16 ${
              i % 2 === 1 ? 'border-l border-paper-line-strong pl-6 sm:pl-10' : 'pr-4'
            } ${i > 0 ? 'lg:border-l lg:border-paper-line-strong lg:pl-10' : ''} ${
              i < 2 ? 'border-b border-paper-line-strong lg:border-b-0' : ''
            }`}
          >
            <span className="font-display text-6xl leading-[0.88] font-extrabold tracking-[-0.03em] text-paper-ink sm:text-7xl xl:text-[5.5rem]">
              <Counter value={stat.value} suffix={stat.suffix} run={visible} />
            </span>
            <div>
              <span className="block font-mono text-[0.7rem] font-medium tracking-[0.18em] text-paper-ink uppercase">
                {stat.label}
              </span>
              <span className="mt-1 block font-mono text-[0.64rem] tracking-[0.12em] text-paper-muted uppercase">
                {stat.detail}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Registro de plantas e clientes reais atendidos */}
      <div className="border-t border-paper-line-strong bg-paper-100/80">
        <div className="container-x py-14 sm:py-16">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <p className="eyebrow-paper">Presença em campo</p>
            <p className="font-mono text-[0.65rem] tracking-[0.18em] text-paper-muted uppercase">
              Obras documentadas em operação industrial
            </p>
          </div>

          <ul className="mt-8 divide-y divide-paper-line border-y border-paper-line">
            {partnerPlants.map((plant, idx) => (
              <li
                key={`${plant.name}-${plant.site}`}
                className="grid gap-1.5 py-4 transition-colors hover:bg-paper-200/70 sm:grid-cols-[3rem_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.5fr)] sm:items-baseline sm:gap-6 sm:px-2"
              >
                <span className="font-mono text-xs text-brand-600">0{idx + 1}</span>
                <span className="font-display text-2xl font-bold tracking-[0.01em] text-paper-ink uppercase">
                  {plant.name}
                </span>
                <span className="font-mono text-xs tracking-[0.16em] text-paper-muted uppercase">{plant.site}</span>
                <span className="text-sm text-paper-muted sm:text-right">{plant.scope}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default Stats
