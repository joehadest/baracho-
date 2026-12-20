import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap, MQ, reducedMotion, ScrollTrigger, useGSAP } from '../../lib/motion'
import { createSequence } from '../../lib/sequence'

const SpecimenViewer = lazy(() => import('./SpecimenViewer'))

// Sequência renderizada no Blender (blender/anatomia.py → npm run sequence)
const SEQ = { name: 'anatomia', frames: 144 }

// Etapas da montagem e especificação técnica de cada camada
const steps = [
  {
    title: 'Tubulação',
    spec: 'Aço carbono · Vapor e óleo térmico até 450 °C',
    text: 'Linhas de processo em alta temperatura onde perda térmica e segurança operacional exigem contenção rigorosa.',
    frame: 0,
  },
  {
    title: 'Isolante térmico',
    spec: 'Lã de rocha · Densidade 60–140 kg/m³',
    text: 'Calhas bipartidas de lã mineral envolvem o tubo, reduzindo dissipação térmica e risco de queimadura em operação.',
    frame: 24,
  },
  {
    title: 'Revestimento metálico',
    spec: 'Alumínio liso ou corrugado · 0,5 a 0,8 mm',
    text: 'Chapas calandradas com sobreposição drenante protegem o isolante contra chuva, impactos mecânicos e radiação UV.',
    frame: 64,
  },
  {
    title: 'Cintas de fixação',
    spec: 'Aço inox AISI 304 · Selo de travamento',
    text: 'Cintas tensionadas travam o conjunto sob dilatação térmica contínua — acabamento firme e pronto para operar.',
    frame: 100,
  },
]

const stepAt = (frame) => steps.reduce((acc, s, i) => (frame >= s.frame ? i : acc), 0)
const pad = (n) => String(n).padStart(3, '0')

/**
 * "Anatomia do isolamento térmico":
 * - Modo padrão: seção fixada no scroll montando, quadro a quadro (144 frames Cycles), o tubo isolado.
 * - Modo interativo 3D: carrega sob demanda o modelo GLB (Blender) em Three.js para inspeção livre 360°.
 */
const Anatomy = () => {
  const root = useRef(null)
  const canvasRef = useRef(null)
  const counterRef = useRef(null)
  const seqRef = useRef(null)
  const [active, setActive] = useState(0)
  const [still, setStill] = useState(false)
  const [inspect3D, setInspect3D] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const seq = createSequence({ ...SEQ, canvas, background: '#09090b' })
    seqRef.current = seq
    seq.resize()

    if (reducedMotion()) {
      setStill(true)
      setActive(steps.length - 1)
      seq.load([SEQ.frames - 1])
      seq.seek(1)
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seq.load()
        io.disconnect()
      },
      { rootMargin: window.innerWidth < 1024 ? '55% 0px' : '110% 0px' }
    )
    io.observe(root.current)

    const ro = new ResizeObserver(() => seq.resize())
    ro.observe(canvas)
    return () => {
      io.disconnect()
      ro.disconnect()
      seq.destroy()
    }
  }, [])

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MQ.motion, () => {
        let last = -1
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: 'top top',
          end: () => `+=${window.innerHeight * (window.innerWidth < 1024 ? 1.85 : 2.5)}`,
          pin: true,
          scrub: 0.4,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const seq = seqRef.current
            seq?.seek(self.progress)
            const frame = seq?.frame ?? 0
            if (counterRef.current) counterRef.current.textContent = pad(frame + 1)
            const s = stepAt(frame)
            if (s !== last) {
              last = s
              setActive(s)
            }
            gsap.set('[data-anat-fill]', { scaleY: self.progress })
          },
        })

        gsap.fromTo(
          '[data-anat-stage]',
          { scale: 0.92, autoAlpha: 0.25 },
          {
            scale: 1,
            autoAlpha: 1,
            ease: 'none',
            scrollTrigger: { trigger: root.current, start: 'top 90%', end: 'top top', scrub: true },
          }
        )
        return () => st.kill()
      })
    },
    { scope: root }
  )

  return (
    <section ref={root} id="anatomia" className="relative bg-ink-950" aria-label="Anatomia do isolamento térmico">
      <div data-anat-pin className="relative flex h-svh flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-blueprint opacity-35" />

        <div className="container-x relative grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] gap-4 pt-20 pb-6 lg:grid-cols-[0.86fr_1.14fr] lg:grid-rows-1 lg:items-center lg:gap-12 lg:py-0">
          {/* Coluna de engenharia */}
          <div className="lg:py-20">
            <p className="eyebrow">
              <span className="text-zinc-500">02</span>
              Engenharia em camadas
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.15rem,4.8vw,4.35rem)] leading-[0.89] font-extrabold tracking-[-0.02em] text-white uppercase">
              Anatomia do <span className="text-brand-500">isolamento térmico</span>
            </h2>
            <p className="mt-4 hidden max-w-md text-base leading-relaxed text-zinc-400 lg:block">
              Role para montar o conjunto camada por camada — ou abra o inspetor WebGL para orbitar nossa curva isolada
              de 90° em tempo real.
            </p>

            {/* Etapas (desktop) */}
            <ol className="mt-8 hidden gap-0.5 lg:grid">
              {steps.map((s, i) => (
                <li
                  key={s.title}
                  className={`grid grid-cols-[2.75rem_1fr] border-t border-line py-3.5 transition-opacity duration-500 ${
                    i === active ? 'opacity-100' : still ? 'opacity-90' : 'opacity-32'
                  }`}
                >
                  <span className={`font-mono text-xs pt-1 transition-colors ${i <= active ? 'text-brand-400' : 'text-zinc-600'}`}>
                    0{i + 1}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-2xl font-bold text-white uppercase">{s.title}</h3>
                      <span className="font-mono text-[0.6rem] tracking-[0.14em] text-mineral uppercase">{s.spec}</span>
                    </div>
                    <p
                      className={`grid text-sm leading-relaxed text-zinc-400 transition-all duration-500 ease-(--ease-out-expo) ${
                        i === active || still ? 'mt-1.5 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <span className="overflow-hidden">{s.text}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Palco 3D (Sequência Cycles 144 quadros ↔ Inspetor WebGL GLB interativo) */}
          <div data-anat-stage className="relative min-h-0 self-stretch lg:self-center">
            <div className="relative mx-auto aspect-square h-full max-h-[76svh] max-w-full border border-line bg-ink-950 lg:h-auto lg:w-full">
              {/* Sequência 3D montada pelo scroll (permanece montada para não perder cache) */}
              <canvas
                ref={canvasRef}
                className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${
                  inspect3D ? 'pointer-events-none opacity-0' : 'opacity-100'
                }`}
                role="img"
                aria-label="Tubo industrial recebendo isolante térmico, revestimento de alumínio e cintas metálicas"
              />

              {/* Modo WebGL 3D Interativo (carregamento sob demanda do .glb gerado no Blender) */}
              {inspect3D && (
                <div className="absolute inset-0 z-10">
                  <Suspense
                    fallback={
                      <div className="grid h-full w-full place-items-center bg-ink-950 font-mono text-xs tracking-[0.2em] text-zinc-400 uppercase">
                        Inicializando motor WebGL…
                      </div>
                    }
                  >
                    <SpecimenViewer onExit={() => setInspect3D(false)} />
                  </Suspense>
                </div>
              )}

              {/* Cantoneiras técnicas 1px */}
              <span className="pointer-events-none absolute top-2 left-2 z-20 size-3.5 border-t border-l border-line-strong" />
              <span className="pointer-events-none absolute top-2 right-2 z-20 size-3.5 border-t border-r border-line-strong" />
              <span className="pointer-events-none absolute bottom-2 left-2 z-20 size-3.5 border-b border-l border-line-strong" />
              <span className="pointer-events-none absolute right-2 bottom-2 z-20 size-3.5 border-r border-b border-line-strong" />

              {/* HUD superior: contador de quadros + alternador 3D interativo */}
              <div className="absolute inset-x-4 top-3.5 z-20 flex items-center justify-between gap-3">
                <p className="font-mono text-[0.62rem] tracking-[0.2em] text-zinc-500 uppercase">
                  {inspect3D ? (
                    <span className="text-brand-400">GLB · CURVA 90° INTERATIVA</span>
                  ) : (
                    <>
                      Corte ·{' '}
                      <span ref={counterRef} className="text-zinc-200 tabular-nums">
                        {still ? pad(SEQ.frames) : '001'}
                      </span>
                      /{pad(SEQ.frames)}
                    </>
                  )}
                </p>

                {!inspect3D && (
                  <button
                    type="button"
                    onClick={() => setInspect3D(true)}
                    className="inline-flex items-center gap-2 rounded-[2px] border border-white/25 bg-ink-900 px-3 py-1.5 font-mono text-[0.64rem] tracking-[0.16em] text-white uppercase transition hover:border-brand-500 hover:bg-brand-500"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                      <path d="M3 7l9 5 9-5M12 12v10" stroke="currentColor" strokeWidth="1.8" />
                    </svg>
                    Orbitar 3D
                  </button>
                )}
              </div>
            </div>

            {/* Barra de progresso vertical (desktop) */}
            <div className="absolute top-1/2 -right-3 hidden h-44 w-px -translate-y-1/2 bg-line-strong lg:block">
              <div data-anat-fill className="h-full w-full origin-top scale-y-0 bg-brand-500" />
            </div>
          </div>

          {/* Etapa ativa (celular/tablet) */}
          <div className="lg:hidden" aria-live="polite">
            <div className="flex items-center gap-2">
              {steps.map((s, i) => (
                <span key={s.title} className={`h-0.5 flex-1 transition-colors duration-500 ${i <= active ? 'bg-brand-500' : 'bg-line-strong'}`} />
              ))}
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <p className="font-mono text-xs text-brand-400">
                0{active + 1} / 0{steps.length}
              </p>
              <p className="font-mono text-[0.6rem] tracking-[0.14em] text-mineral uppercase">{steps[active].spec}</p>
            </div>
            <h3 className="mt-1 font-display text-3xl font-bold text-white uppercase">{steps[active].title}</h3>
            <p className="mt-1 text-sm text-zinc-400">{steps[active].text}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Anatomy
