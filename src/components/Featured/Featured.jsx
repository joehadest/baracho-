import { useCallback, useRef, useState } from 'react'
import { featured as items } from '../../data/fieldwork'
import { Arrow } from '../ui/Identity'
import './featured.css'
import { gsap, MQ, primeTransforms, useGSAP, reducedMotion, scrollToTarget } from '../../lib/motion'
import SectionHeading from '../ui/SectionHeading'
import { responsive, SIZES } from '../../lib/images'
import Lightbox, { openLightbox } from '../ui/Lightbox'

const pad = (n) => String(n).padStart(2, '0')

const ArrowButton = ({ dir, onClick, disabled }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    aria-label={dir === 'prev' ? 'Projetos anteriores' : 'Próximos projetos'}
    className="circle"
  >
    <Arrow direction={dir === 'prev' ? 'left' : 'right'} />
  </button>
)

/**
 * Desktop: a seção fica fixada e o scroll vertical move a faixa na horizontal,
 * com parallax interno em cada foto.
 * Mobile/tablet: carrossel nativo com scroll-snap + setas.
 */
const Featured = () => {
  const root = useRef(null)
  const trackRef = useRef(null)
  const pin = useRef(null)
  const barRef = useRef(null)
  const currentRef = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: false })
  const [selected, setSelected] = useState(null)

  const paint = useCallback((progress) => {
    const p = Math.max(0, Math.min(1, progress))
    if (barRef.current) barRef.current.style.transform = `scaleX(${(1 + p * (items.length - 1)) / items.length})`
    const label = pad(Math.round(p * (items.length - 1)) + 1)
    if (currentRef.current && currentRef.current.textContent !== label) currentRef.current.textContent = label
    const start = p <= .001, end = p >= .999
    setEdges((prev) => prev.start === start && prev.end === end ? prev : { start, end })
  }, [])

  const onNativeScroll = () => {
    const el = trackRef.current
    if (pin.current || el.scrollWidth <= el.clientWidth) return
    paint(el.scrollLeft / (el.scrollWidth - el.clientWidth))
  }

  const scroll = (direction) => {
    const track = trackRef.current
    const st = pin.current
    if (st) {
      const p = gsap.utils.clamp(0, 1, st.progress + direction / (items.length - 1))
      scrollToTarget(st.start + p * (st.end - st.start), { duration: .55 })
    } else {
      const step = track.children[1].offsetLeft - track.children[0].offsetLeft
      track.scrollBy({ left: direction * step, behavior: reducedMotion() ? 'instant' : 'smooth' })
    }
  }

  const revealFocused = (event, index) => {
    const st = pin.current
    if (!st || !event.currentTarget.matches(':focus-visible')) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.left >= 0 && rect.right <= window.innerWidth && rect.top >= 0 && rect.bottom <= window.innerHeight) return
    scrollToTarget(st.start + index / (items.length - 1) * (st.end - st.start), { immediate: true })
  }

  useGSAP(
    () => {
      paint(0)
      primeTransforms(root.current, '[data-feat-card], [data-feat-img]')
      primeTransforms(null, trackRef.current)
      const mm = gsap.matchMedia()

      mm.add(`${MQ.desktop} and (min-height: 620px)`, () => {
        const track = trackRef.current
        track.scrollLeft = 0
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
            end: () => `+=${distance() * 0.75}`,
            pin: true,
            scrub: .55,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => paint(self.progress),
          },
        })

        pin.current = slide.scrollTrigger
        // Parallax dentro de cada card, guiado pelo movimento horizontal
        gsap.utils.toArray('[data-feat-img]', track).forEach((img) => {
          gsap.fromTo(
            img,
            { xPercent: -9 },
            {
              xPercent: 9,
              ease: 'none',
              scrollTrigger: { trigger: img.parentElement, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true },
            }
          )
        })

        // Os cards entram em cascata na primeira vez
        gsap.from('[data-feat-card]', {
          yPercent: 30,
          autoAlpha: 0,
          stagger: 0.07,
          duration: 1.3,
          scrollTrigger: { trigger: root.current, start: 'top 70%', once: true },
        })
        return () => {
          pin.current = null
          paint(0)
        }
      })

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-feat-card]', {
          x: 80,
          autoAlpha: 0,
          stagger: 0.08,
          duration: 1.2,
          scrollTrigger: { trigger: trackRef.current, start: 'top 85%', once: true },
        })
      })
    },
    { scope: root }
  )

  const open = (index, e) => openLightbox(e.currentTarget.querySelector('img'), items[index].image, () => setSelected(index))

  return (
    <section ref={root} className="featured" id="destaques" aria-label="Obras em destaque">
      <div className="container-x flex items-end justify-between gap-4">
        <SectionHeading eyebrow="Obras em destaque" title="De perto" />
        <div className="flex gap-2">
          <ArrowButton dir="prev" onClick={() => scroll(-1)} disabled={edges.start} />
          <ArrowButton dir="next" onClick={() => scroll(1)} disabled={edges.end} />
        </div>
      </div>
      <div ref={trackRef} onScroll={onNativeScroll} className="featured-track no-scrollbar" data-lenis-prevent-horizontal>
        {items.map((project, index) => (
          <button key={project.image} data-feat-card data-cursor="Ampliar" className="group"
            onFocus={(event) => revealFocused(event, index)} onClick={(e) => open(index, e)}>
            <span className="featured-image">
              <img data-feat-img {...responsive(project.image, SIZES.featured)} alt="" loading="lazy" decoding="async" />
            </span>
            <span className="mt-5 flex items-start justify-between gap-2">
              <span>
                <strong className="block text-xl leading-tight font-semibold tracking-tight sm:text-2xl">{project.title}</strong>
                <span className="technical mt-2 block text-muted">{project.location}</span>
              </span>
              <Arrow direction="ne" />
            </span>
          </button>
        ))}
      </div>
      <div className="container-x featured-meter technical">
        <span ref={currentRef}>01</span>
        <div className="h-px flex-1 bg-line-strong">
          <div ref={barRef} className="h-full origin-left bg-brand-400" />
        </div>
        <span>{pad(items.length)}</span>
        <a className="text-link ml-3" href="#projects">Ver portfólio <Arrow direction="se" size={17} /></a>
      </div>
      <Lightbox items={items} index={selected} onClose={() => setSelected(null)} onChange={setSelected} />
    </section>
  )
}

export default Featured
