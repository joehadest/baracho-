import { useRef, useState } from 'react'
import { gsap, MQ, onIntroDone, SplitText, primeTransforms, useGSAP } from '../../lib/motion'
import { Arrow, Slashes } from '../ui/Identity'
import Roll from '../ui/Roll'
import HeroVideo from './HeroVideo'
import './hero.css'

const slides = [
  {
    title: ['Isolamento', 'industrial'],
    copy: 'Isolamento térmico e acústico para tubulações, tanques e equipamentos em todo o Brasil.',
    model: 'tubo',
    caption: 'Isolamento térmico',
    alt: 'Corte de uma tubulação com lã mineral, revestimento de alumínio e flange de aço.',
  },
  {
    title: ['Proteção', 'passiva'],
    copy: 'Revestimentos de proteção contra incêndio para vigas, pilares e estruturas metálicas.',
    model: 'perfil',
    caption: 'Aço revestido',
    alt: 'Perfil de aço em corte com as camadas de proteção da estrutura.',
  },
  {
    title: ['Alpinismo', 'industrial'],
    copy: 'Usamos o acesso por cordas para inspecionar, limpar, pintar e isolar estruturas em altura.',
    model: 'mosquetao',
    caption: 'Acesso por cordas',
    alt: 'Mosquetão com trava de rosca e corda de acesso industrial.',
  },
]

const Hero = () => {
  const root = useRef(null)
  const [current, setCurrent] = useState(0)
  const [paused, setPaused] = useState(false)
  const [playing, setPlaying] = useState(false)
  const entered = useRef(false)
  const start = useRef(null)
  const slide = slides[current]
  const advance = (step) => setCurrent((i) => (i + step + slides.length) % slides.length)

  // A abertura do vídeo e a saída em parallax são independentes da troca de especialidade.
  useGSAP(() => {
    const mm = gsap.matchMedia()
    const build = (fine) => {
      primeTransforms(root.current, '[data-hero-fade], [data-hero-media], [data-hero-img], [data-hero-feature], [data-hero-parallax], [data-hero-content], [data-hero-strip]')
      gsap.set('[data-hero-fade]', { autoAlpha: 0, y: fine ? 28 : 16 })
      gsap.set('[data-hero-img]', { scale: fine ? 1.28 : 1.08 })
      gsap.set('[data-hero-feature]', { autoAlpha: 0, y: fine ? 28 : 12 })
      if (fine) gsap.set('[data-hero-media]', { clipPath: 'inset(14% 14% 14% 14%)' })

      const intro = gsap.timeline({ paused: true })
      if (fine) intro.to('[data-hero-media]', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.42, ease: 'expo.inOut' })
      intro
        .to('[data-hero-img]', { scale: 1.05, duration: fine ? 2.2 : 1.4, ease: 'expo.out' }, fine ? 0.15 : 0)
        .to('[data-hero-fade]', { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08 }, fine ? 0.7 : 0.2)
        .to('[data-hero-feature]', { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.06 }, '<0.1')
      let alive = true
      onIntroDone(() => { if (alive) entered.current ? intro.progress(1) : intro.play() })

      gsap.timeline({
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      })
        .to('[data-hero-parallax]', { yPercent: fine ? 12 : 6, ease: 'none' }, 0)
        .to('[data-hero-content]', { yPercent: fine ? -16 : -8, autoAlpha: 0, ease: 'none' }, 0)
        .to('[data-hero-strip]', { autoAlpha: 0, ease: 'none' }, 0)
      return () => { alive = false }
    }
    mm.add(`${MQ.motion} and (min-width: 1024px)`, () => build(true))
    mm.add(`${MQ.motion} and (max-width: 1023px)`, () => build(false))
  }, { scope: root })

  // SplitText só divide o título visível. A mídia continua em loop durante a navegação.
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add(MQ.motion, () => {
      const fine = window.innerWidth >= 1024
      const first = !entered.current
      const split = SplitText.create('[data-hero-line]', {
        type: fine ? 'chars' : 'words', charsClass: 'hero-char', wordsClass: 'hero-char',
      })
      const pieces = fine ? split.chars : split.words
      primeTransforms(root.current, '.hero-char, [data-hero-object], [data-copy]')
      const title = gsap.timeline({ paused: true })
        .from(pieces, {
          yPercent: 115, rotate: fine ? 5 : 0, duration: first ? 1.05 : 0.72, stagger: fine ? 0.018 : 0.05,
        }, first && fine ? 0.45 : 0.04)
        .from('[data-hero-object]', {
          xPercent: fine ? 13 : 5, yPercent: -5, rotate: 3, scale: 1.04, opacity: 0, duration: first ? 1.5 : 0.95,
        }, first && fine ? 0.5 : 0)
        .from('[data-copy]', { autoAlpha: 0, y: 18, duration: 0.76 }, first && fine ? 0.87 : 0.18)
      let alive = true
      onIntroDone(() => {
        if (!alive) return
        entered.current = true
        title.play()
      })
      return () => { alive = false; split.revert() }
    })
  }, { scope: root, dependencies: [current], revertOnUpdate: true })

  return (
    <section ref={root} id="home" className="hero" aria-label="Especialidades da Baracho" aria-roledescription="carrossel">
      <div data-hero-parallax className="hero-scene">
        <div data-hero-media className="absolute inset-0 overflow-hidden">
          <div data-hero-img className="absolute inset-0">
            <HeroVideo paused={paused} onPlayingChange={setPlaying} />
          </div>
        </div>
      </div>

      <div className="container-x hero-layout">
        <div data-hero-content className="hero-main">
          <div className="hero-editorial">
            <p data-hero-fade className="hero-kicker"><Slashes /> Serviços industriais <span/> Desde 2013</p>
            <div aria-live="polite" aria-atomic="true">
              <h1 key={slide.model} aria-label={slide.title.join(' ')}>
                {slide.title.map((line) => (
                  <span key={line} className="line-clip block" aria-hidden="true">
                    <span data-hero-line className="block">{line}</span>
                  </span>
                ))}
              </h1>
              <p data-copy className="hero-copy">{slide.copy}</p>
            </div>
            <div data-hero-fade className="hero-actions">
              <a href="#services" className="btn btn-primary" data-magnetic="0.18">
                <Roll>Ver serviços</Roll><Arrow direction="se" />
              </a>
              <a href="#projects" className="text-link"><Roll>Ver projetos</Roll><Arrow direction="ne" size={17} /></a>
            </div>
          </div>

          <figure className={`hero-piece piece-${slide.model}`}
            onTouchStart={(event) => { start.current = event.touches[0].clientX }}
            onTouchEnd={(event) => {
              if (start.current === null) return
              const delta = event.changedTouches[0].clientX - start.current
              if (Math.abs(delta) > 48) advance(delta < 0 ? 1 : -1)
              start.current = null
            }}>
            <div data-hero-object key={slide.model} className="hero-model">
              <img src={`/images/estudio/${slide.model}.webp`}
                srcSet={`/images/estudio/${slide.model}-sm.webp 760w, /images/estudio/${slide.model}.webp 1700w`}
                sizes="(max-width: 760px) 100vw, 67vw" fetchPriority="high" alt={slide.alt} />
            </div>
          </figure>
        </div>

        <div data-hero-strip className="hero-controls">
          <a href="#campo" aria-label="Explorar o trabalho em campo" data-hero-feature className="explore"><Arrow direction="down" size={18}/><span>Role para explorar</span></a>
          <div data-hero-feature className="hero-paging">
            <p className="slide-label">{slide.caption}</p>
            <span className="slide-index">0{current+1}</span>
            <span className="slide-progress"><span style={{ transform: `scaleX(${(current+1)/slides.length})` }} /></span>
            <span className="slide-count">0{slides.length}</span>
            <div className="flex gap-2">
              <button className="circle" aria-label="Especialidade anterior" onClick={() => advance(-1)}><Arrow direction="left"/></button>
              <button className="circle" aria-label="Próxima especialidade" onClick={() => advance(1)}><Arrow /></button>
            </div>
          </div>
          {playing && <button className="play-control" aria-label={paused ? 'Reproduzir vídeo' : 'Pausar vídeo'} onClick={() => setPaused(!paused)}>
            <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true">
              <path d={paused ? 'M4 2L14 8L4 14Z' : 'M4 2H6V14H4ZM10 2H12V14H10Z'} />
            </svg>
          </button>}
        </div>
      </div>
    </section>
  )
}

export default Hero
