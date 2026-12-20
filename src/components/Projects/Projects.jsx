import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { gsap, MQ, ScrollTrigger, primeTransforms, useGSAP, viewTransition } from '../../lib/motion'
import { allProjects, categoryLabel, projectFilters } from '../../data/projects'
import SectionHeading from '../ui/SectionHeading'
import { Arrow } from '../ui/Identity'
import { responsive, SIZES } from '../../lib/images'
import Lightbox, { openLightbox } from '../ui/Lightbox'
import './projects.css'

const filters = projectFilters.map((f) => ({
  ...f, count: f.id === 'all' ? allProjects.length : allProjects.filter((item) => item.category === f.id).length,
})).filter((f) => f.count)
const quick = ['all', 'isolamento-termico', 'alpinismo', 'pintura-industrial']
const firstPage = 6

const Projects = () => {
  const [active, setActive] = useState('all')
  const [selected, setSelected] = useState(null)
  const [expanded, setExpanded] = useState(false)
  const root = useRef(null)
  const transition = useRef(null)
  const filtered = active === 'all' ? allProjects : allProjects.filter((p) => p.category === active)
  const items = expanded || active !== 'all' ? filtered : filtered.slice(0, firstPage)
  const photos = items.filter((item) => !item.sheet)
  const sheets = items.filter((item) => item.sheet)

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add(MQ.motion, () => {
      primeTransforms(root.current, '[data-project]')
      gsap.set('[data-project]', { autoAlpha: 0, y: 54 })
      const triggers = ScrollTrigger.batch(root.current.querySelectorAll('[data-project]'), {
        start: 'top 94%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1, stagger: .075, overwrite: true }),
      })
      return () => triggers.forEach((t) => t.kill())
    })
  }, { scope: root })

  const change = (id, showAll = false) => {
    if (id === active && showAll === expanded) return
    const html = document.documentElement
    const update = () => {
      flushSync(() => {
        setActive(id)
        setExpanded(showAll)
      })
      gsap.set(root.current.querySelectorAll('[data-project]'), { autoAlpha: 1, y: 0, overwrite: true })
    }
    html.classList.add('vt-filter')
    const vt = viewTransition(update)
    transition.current = vt
    const done = () => {
      if (transition.current !== vt) return
      html.classList.remove('vt-filter')
      ScrollTrigger.refresh()
      if (showAll) root.current.querySelectorAll('[data-project]')[firstPage]?.focus({ preventScroll: true })
    }
    if (vt) vt.finished.then(done, done)
    else done()
  }

  const project = (item) => {
    const index = filtered.indexOf(item)
    return (
      <button key={item.image} data-project data-cursor="Ampliar" className={item.sheet ? 'sheet' : 'photo'}
        onClick={(e) => openLightbox(e.currentTarget.querySelector('img'), item.image, () => setSelected(index))}
        style={{ '--vt-name': `project-${allProjects.indexOf(item)}` }}>
        <span className="project-thumb">
          <img {...responsive(item.image, item.sheet ? '72px' : SIZES.grid)} alt="" loading="lazy" decoding="async" />
        </span>
        <span className="project-meta">
          <span className="technical">{item.location || categoryLabel(item)}</span>
          <strong>{item.title}</strong>
        </span>
        <Arrow direction="ne" size={22} />
      </button>
    )
  }

  return (
    <section ref={root} id="projects" className="projects py-(--section)">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <SectionHeading eyebrow="Portfólio" title="Projetos" />
          <p className="technical text-muted" aria-live="polite">
            {filtered.length === 1 ? '1 registro' : `${filtered.length} registros`}
          </p>
        </div>

        <div className="project-filters" role="group" aria-label="Filtrar projetos">
          {quick.map((id) => {
            const filter = filters.find((f) => f.id === id)
            return filter && (
              <button key={id} onClick={() => change(id)} aria-pressed={id === active}>
                {filter.label}<sup>{filter.count}</sup>
              </button>
            )
          })}
          <label>
            <span className="sr-only">Filtrar por área</span>
            <select id="project-filter" value={active} onChange={(e) => change(e.target.value)}>
              {filters.map((f) => (
                <option key={f.id} value={f.id}>{f.id === 'all' ? 'Todas as áreas' : f.label} ({f.count})</option>
              ))}
            </select>
            <Arrow direction="down" size={16} />
          </label>
        </div>

        {photos.length > 0 && <div className="photo-grid">{photos.map(project)}</div>}
        {sheets.length > 0 && (
          <div className="sheets">
            <h3 className="technical">Arquivo de projetos</h3>
            {sheets.map(project)}
          </div>
        )}
        {!items.length && (
          <div className="py-10">
            <p>Nenhum registro nesta área.</p>
            <button onClick={() => change('all')} className="text-link">Ver todos os projetos <Arrow /></button>
          </div>
        )}
        {filtered.length > items.length && (
          <div className="mt-14 flex justify-center sm:mt-20">
            <button type="button" className="btn more-projects" onClick={() => change('all', true)}>
              Ver todos os projetos <span aria-hidden="true">+</span>
            </button>
          </div>
        )}
      </div>
      <Lightbox items={filtered} index={selected} onClose={() => setSelected(null)} onChange={setSelected} />
    </section>
  )
}

export default Projects
