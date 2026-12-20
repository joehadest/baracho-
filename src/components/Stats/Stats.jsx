import { useEffect, useRef, useState } from 'react'

const now = new Date()
const anniversary = new Date(now.getFullYear(), 1, 22)
const years = now.getFullYear() - 2013 - Number(now < anniversary)
const stats = [
  { value: years, suffix: '', label: 'Anos em campo' },
  { value: 100, suffix: '+', label: 'Projetos concluídos' },
  { value: 100, suffix: '+', label: 'Clientes atendidos' },
  { value: 10, suffix: '', label: 'Áreas de atuação' },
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
    const duration = 1800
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
      { threshold: 0.35 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section ref={ref} aria-label="Baracho em números" className="bg-paper text-graphite">
      <div className="container-x">
        <dl className="grid grid-cols-2 gap-y-10 border-t border-black/25 pt-12 pb-(--section) lg:grid-cols-4 lg:pt-16">
          {stats.map((stat) => (
            <div key={stat.label} className="reveal flex flex-col-reverse gap-4 even:pl-3 lg:even:pl-0">
              <dt className="technical text-slate max-sm:text-[.62rem]">{stat.label}</dt>
              <dd className="font-display text-[clamp(4rem,10vw,11rem)] leading-[.9] font-bold tracking-[-.035em]">
                <span aria-hidden="true"><Counter value={stat.value} suffix={stat.suffix} run={visible} /></span>
                <span className="sr-only">{stat.value}{stat.suffix}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

export default Stats
