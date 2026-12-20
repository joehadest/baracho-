import { useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { gsap, MQ, ScrollTrigger, primeTransforms, useGSAP, viewTransition } from '../../lib/motion'
import { allProjects, categoryLabel, projectFilters } from '../../data/projects'
import SectionHeading from '../ui/SectionHeading'
import { responsive, SIZES } from '../../lib/images'
import Lightbox, { openLightbox } from '../ui/Lightbox'

const pad = (n) => String(n).padStart(2, '0')

const Projects = () => {
  const [activeFilter, setActiveFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const root = useRef(null)

  const counts = useMemo(() => {
    const map = { all: allProjects.length }
    allProjects.forEach((p) => (map[p.category] = (map[p.category] || 0) + 1))
    return map
  }, [])

  const filters = projectFilters.filter((f) => counts[f.id])

  const filtered = useMemo(
    () => (activeFilter === 'all' ? allProjects : allProjects.filter((p) => p.category === activeFilter)),
    [activeFilter]
  )

  // Cards entram em lotes conforme aparecem na tela
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MQ.motion, () => {
        primeTransforms(root.current, '[data-project]')
        gsap.set('[data-project]', { autoAlpha: 0, y: 56 })
        const triggers = ScrollTrigger.batch('[data-project]', {
          start: 'top 92%',
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.06, overwrite: true }),
        })
        return () => triggers.forEach((t) => t.kill())
      })
    },
    { scope: root }
  )

  // Filtro com View Transitions: cada card desliza para sua nova posição
  const changeFilter = (id) => {
    if (id === activeFilter) return
    const html = document.documentElement
    const update = () => {
      flushSync(() => setActiveFilter(id))
      gsap.set('[data-project]', { autoAlpha: 1, y: 0 })
    }
    html.classList.add('vt-filter')
    const vt = viewTransition(update)
    const done = () => {
      html.classList.remove('vt-filter')
      ScrollTrigger.refresh()
    }
    if (vt) vt.finished.finally(done)
    else done()
  }

  const open = (index, e) => openLightbox(e.currentTarget.querySelector('img'), filtered[index].image, () => setSelected(index))

  return (
    <section ref={root} id="projects" className="relative scroll-mt-20 border-t border-line bg-ink-950 py-24 sm:py-32">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <SectionHeading
            index="04"
            eyebrow="Acervo técnico"
            title={
              <>
                Catálogo de <span className="text-brand-500">execuções</span>
              </>
            }
          >
            Especialidades aplicadas em plataformas offshore, plantas químicas, caldeiras e estruturas industriais.
            Filtre por frente de serviço e clique para ampliar.
          </SectionHeading>

          <p className="font-mono text-[0.68rem] tracking-[0.2em] text-zinc-500 uppercase tabular-nums">
            Exibindo <span className="text-white">{pad(filtered.length)}</span> / {pad(allProjects.length)} registros
          </p>
        </div>

        {/* Barra de filtros arquitetônica (sem pílulas genéricas) */}
        <div
          className="reveal no-scrollbar -mx-4 mt-12 flex gap-1 overflow-x-auto border-y border-line px-4 sm:mx-0 sm:flex-wrap sm:px-0"
          role="toolbar"
          aria-label="Filtrar projetos por especialidade"
        >
          {filters.map((filter) => {
            const active = activeFilter === filter.id
            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => changeFilter(filter.id)}
                aria-pressed={active}
                className={`relative flex shrink-0 items-baseline gap-2 px-3.5 py-3.5 text-xs font-medium tracking-[0.06em] whitespace-nowrap uppercase transition-colors ${
                  active ? 'text-white' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <span>{filter.label}</span>
                <span className={`font-mono text-[0.62rem] tabular-nums ${active ? 'text-brand-400' : 'text-zinc-600'}`}>
                  {pad(counts[filter.id])}
                </span>
                <span
                  className={`absolute inset-x-0 bottom-0 h-0.5 origin-left bg-brand-500 transition-transform duration-400 ease-(--ease-out-expo) ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            )
          })}
        </div>

        {/* Galeria com enquadramento 2:3 preservando integralmente os cartões verticais */}
        <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((project, index) => (
            <button
              key={project.image}
              type="button"
              data-project
              data-cursor="Ver"
              onClick={(e) => open(index, e)}
              className="group flex flex-col self-start text-left"
              style={{ '--vt-name': `project-${allProjects.indexOf(project)}` }}
            >
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[2px] border border-line bg-ink-900 transition-colors duration-500 group-hover:border-brand-500/70">
                <img
                  {...responsive(project.image, SIZES.grid)}
                  alt={project.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center transition-transform duration-700 ease-(--ease-out-expo) group-hover:scale-[1.04]"
                />
                <span className="absolute top-2.5 right-2.5 hidden size-8 place-items-center rounded-[2px] border border-white/15 bg-ink-950/90 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:grid">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>

              <div className="mt-3.5 border-t border-line pt-3">
                <div className="flex items-center justify-between gap-2 font-mono text-[0.6rem] tracking-[0.18em] uppercase sm:text-[0.64rem]">
                  <span className="text-brand-400">{categoryLabel(project)}</span>
                  <span className="text-zinc-600 tabular-nums">{pad(index + 1)}</span>
                </div>
                <h3 className="mt-1 font-display text-lg leading-[1.02] font-bold text-white uppercase transition-colors group-hover:text-brand-400 sm:text-2xl">
                  {project.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 hidden text-sm leading-snug text-zinc-500 sm:block">{project.description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <Lightbox items={filtered} index={selected} onClose={() => setSelected(null)} onChange={setSelected} />
    </section>
  )
}

export default Projects
