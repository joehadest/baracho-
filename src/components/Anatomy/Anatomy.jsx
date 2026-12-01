import { useEffect, useRef, useState } from 'react'
import { gsap, MQ, reducedMotion, ScrollTrigger, useGSAP } from '../../lib/motion'
import { createSequence } from '../../lib/sequence'

// Sequência renderizada no Blender (blender/anatomia.py → npm run sequence)
const SEQ = { name: 'anatomia', frames: 144 }

// Etapas da montagem e o quadro em que cada uma começa
const steps = [
  {
    title: 'Tubulação',
    text: 'Linhas de vapor, óleo térmico e processos que operam em alta temperatura.',
    frame: 0,
  },
  {
    title: 'Isolante térmico',
    text: 'Calhas de lã mineral envolvem o tubo, reduzindo a perda de calor e o risco de queimaduras.',
    frame: 24,
  },
  {
    title: 'Revestimento metálico',
    text: 'Chapas de alumínio protegem o isolante contra chuva, impactos e raios UV.',
    frame: 64,
  },
  {
    title: 'Cintas de fixação',
    text: 'Cintas metálicas fecham o conjunto — firme e pronto para operar.',
    frame: 100,
  },
]

const stepAt = (frame) => steps.reduce((acc, s, i) => (frame >= s.frame ? i : acc), 0)
const pad = (n) => String(n).padStart(3, '0')

/**
 * "Anatomia do isolamento térmico": a seção fica fixada e o scroll monta,
 * camada por camada, um tubo isolado renderizado em 3D.
 */
const Anatomy = () => {
  const root = useRef(null)
  const canvasRef = useRef(null)
  const counterRef = useRef(null)
  const seqRef = useRef(null)
  const [active, setActive] = useState(0)
  const [still, setStill] = useState(false) // "reduzir movimento": mostra a peça montada

  // Cria o player e só baixa os quadros quando a seção estiver chegando
  useEffect(() => {
    const canvas = canvasRef.current
    const seq = createSequence({ ...SEQ, canvas })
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
      { rootMargin: '150% 0px' }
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
          end: () => `+=${window.innerHeight * 2.6}`,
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

        // Entrada: o palco cresce de leve e o brilho vermelho aumenta no fim da montagem
        gsap.fromTo('[data-anat-stage]', { scale: 0.9, autoAlpha: 0.2 }, {
          scale: 1,
          autoAlpha: 1,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top 90%', end: 'top top', scrub: true },
        })
        gsap.fromTo('[data-anat-glow]', { opacity: 0.25 }, {
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: () => `top+=${window.innerHeight * 1.6} top`, end: () => `+=${window.innerHeight}`, scrub: true },
        })
        return () => st.kill()
      })
    },
    { scope: root }
  )

  return (
    <section ref={root} id="anatomia" className="relative bg-ink-950" aria-label="Anatomia do isolamento térmico">
      <div data-anat-pin className="relative flex h-svh flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-blueprint opacity-40" />

        <div className="container-x relative grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] gap-4 pt-20 pb-6 lg:grid-cols-[0.85fr_1.15fr] lg:grid-rows-1 lg:items-center lg:gap-12 lg:py-0">
          {/* Texto */}
          <div className="lg:py-24">
            <p className="eyebrow">Engenharia em camadas</p>
            <h2 className="mt-4 font-display text-[clamp(2.2rem,5vw,4.5rem)] leading-[0.92] font-bold tracking-tight text-white uppercase">
              Anatomia do <span className="text-brand-500">isolamento térmico</span>
            </h2>
            <p className="mt-5 hidden max-w-md text-lg leading-relaxed text-zinc-400 lg:block">
              Role a página e veja como cada camada é montada — do tubo ao acabamento final.
            </p>

            {/* Etapas (desktop) */}
            <ol className="mt-10 hidden gap-1 lg:grid">
              {steps.map((s, i) => (
                <li
                  key={s.title}
                  className={`grid grid-cols-[3rem_1fr] border-t border-line py-4 transition-opacity duration-500 ${
                    i === active ? 'opacity-100' : still ? 'opacity-90' : 'opacity-35'
                  }`}
                >
                  <span className={`font-mono text-sm transition-colors ${i <= active ? 'text-brand-400' : 'text-zinc-600'}`}>
                    0{i + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white uppercase">{s.title}</h3>
                    <p
                      className={`grid text-zinc-400 transition-all duration-500 ease-(--ease-out-expo) ${
                        i === active || still ? 'mt-1 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <span className="overflow-hidden">{s.text}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Palco 3D */}
          <div data-anat-stage className="relative min-h-0 self-stretch lg:self-center">
            <div
              data-anat-glow
              className="pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(227_30_36/0.22),transparent_65%)]"
            />
            <div className="relative mx-auto aspect-square h-full max-h-[78svh] max-w-full lg:h-auto lg:w-full">
              <canvas ref={canvasRef} className="absolute inset-0 h-full w-full mix-blend-lighten" role="img" aria-label="Tubo industrial recebendo isolante, revestimento de alumínio e cintas" />
              {/* HUD técnico */}
              <span className="absolute top-2 left-2 size-4 border-t border-l border-line-strong" />
              <span className="absolute top-2 right-2 size-4 border-t border-r border-line-strong" />
              <span className="absolute bottom-2 left-2 size-4 border-b border-l border-line-strong" />
              <span className="absolute right-2 bottom-2 size-4 border-r border-b border-line-strong" />
              <p className="absolute top-3 left-8 font-mono text-[0.65rem] tracking-[0.2em] text-zinc-500 uppercase">
                Corte · <span ref={counterRef} className="text-zinc-300 tabular-nums">{still ? pad(SEQ.frames) : '001'}</span>/{pad(SEQ.frames)}
              </p>
            </div>
            {/* Barra de progresso vertical (desktop) */}
            <div className="absolute top-1/2 -right-2 hidden h-40 w-px -translate-y-1/2 bg-line-strong lg:block">
              <div data-anat-fill className="h-full w-full origin-top scale-y-0 bg-brand-500" />
            </div>
          </div>

          {/* Etapa ativa (celular) */}
          <div className="lg:hidden" aria-live="polite">
            <div className="flex items-center gap-3">
              {steps.map((s, i) => (
                <span key={s.title} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= active ? 'bg-brand-500' : 'bg-line-strong'}`} />
              ))}
            </div>
            <p className="mt-4 font-mono text-xs text-brand-400">0{active + 1} / 0{steps.length}</p>
            <h3 className="mt-1 font-display text-3xl font-bold text-white uppercase">{steps[active].title}</h3>
            <p className="mt-1 text-zinc-400">{steps[active].text}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Anatomy
