import { useRef, useState } from 'react'
import { gsap, MQ, scrollToTarget, ScrollTrigger, useGSAP } from '../../lib/motion'
import { createSequence } from '../../lib/sequence'
import './anatomy.css'

// Sequência renderizada no Blender (blender/anatomia.py → npm run sequence)
const SEQ = { name: 'anatomia', frames: 144 }

// Etapas da montagem e o quadro em que cada uma começa
const steps = [
  {
    title: 'Tubulação',
    text: 'O tubo conduz vapor, óleo térmico ou outro fluido do processo industrial.',
    frame: 0,
  },
  {
    title: 'Isolante térmico',
    text: 'As calhas de lã mineral envolvem o tubo e reduzem a perda de calor.',
    frame: 24,
  },
  {
    title: 'Revestimento metálico',
    text: 'As chapas de alumínio resguardam a manta da chuva e de impactos.',
    frame: 64,
  },
  {
    title: 'Cintas de fixação',
    text: 'As cintas prendem as chapas ao redor do tubo e mantêm o revestimento no lugar.',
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
  const fillRef = useRef(null)
  const seqRef = useRef(null)
  const [active, setActive] = useState(0)
  const stRef = useRef(null)
  const atStep = [0, 54, 94, SEQ.frames - 1]

  const showStep = (i) => {
    const st = stRef.current
    const p = atStep[i] / (SEQ.frames - 1)
    if (st) scrollToTarget(st.start + (st.end - st.start) * p, { duration: .72 })
    else {
      seqRef.current?.seek(p)
      if (counterRef.current) counterRef.current.textContent = pad(atStep[i] + 1)
      if (fillRef.current) fillRef.current.style.transform = `scaleY(${p})`
      setActive(i)
    }
  }

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add({ motion: MQ.motion, all: 'all', tall: '(min-height: 550px)' }, (context) => {
      const { motion, tall } = context.conditions
      const still = !motion || !tall || navigator.connection?.saveData
      const canvas = canvasRef.current
      const seq = createSequence({ ...SEQ, canvas, still })
      seqRef.current = seq
      seq.resize()
      const ro = new ResizeObserver(() => seq.resize())
      ro.observe(canvas)
      const io = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          seq.load()
          io.disconnect()
        }
      }, { rootMargin: '90% 0px' })
      io.observe(root.current)

      let last = -1
      const fill = gsap.quickSetter(root.current.querySelector('[data-anat-fill]'), 'scaleY')
      const update = (p) => {
        seq.seek(p)
        const frame = seq.frame
        if (counterRef.current) counterRef.current.textContent = pad(frame + 1)
        const step = stepAt(frame)
        if (last !== step) setActive(last = step)
        fill(p)
      }
      update(still ? 1 : 0)
      if (!still) {
        stRef.current = ScrollTrigger.create({
          trigger: root.current,
          start: 'top top',
          end: () => `+=${window.innerHeight * 2.45}`,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => update(self.progress),
          onRefresh: (self) => update(self.progress),
        })
        gsap.fromTo('[data-anat-stage]', { scale: .9, autoAlpha: .25 }, {
          scale: 1, autoAlpha: 1, ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top 90%', end: 'top top', scrub: true },
        })
        gsap.fromTo('[data-anat-glow]', { opacity: .22 }, {
          opacity: 1, ease: 'none',
          scrollTrigger: { trigger: root.current, start: () => `top+=${window.innerHeight * 1.45} top`, end: () => `+=${window.innerHeight}`, scrub: true },
        })
      }

      return () => {
        stRef.current = null
        io.disconnect()
        ro.disconnect()
        seq.destroy()
      }
    })
  }, { scope: root })

  return (
    <section ref={root} id="anatomia" className="anatomy" aria-label="Anatomia do isolamento térmico">
      <div className="pointer-events-none absolute inset-0 bg-blueprint opacity-35" />
      <div className="container-x anatomy-layout">
        <div className="anatomy-title">
          <p className="eyebrow">Montagem em camadas</p>
          <h2 className="heading-xl">Anatomia do isolamento</h2>
        </div>
        <div data-anat-stage className="anatomy-stage">
          <div data-anat-glow />
          <canvas ref={canvasRef} role="img" aria-label={`Montagem do isolamento térmico. Etapa ${active + 1} — ${steps[active].title}.`} />
          <span className="technical anatomy-frame" aria-hidden="true">
            Quadro <span ref={counterRef}>001</span> / {SEQ.frames}
          </span>
          <div className="anatomy-line"><div ref={fillRef} data-anat-fill /></div>
        </div>
        <div className="anatomy-steps">
          <ol aria-label="Etapas da montagem">
            {steps.map((step, i) => (
              <li key={step.title}>
                <button type="button" aria-label={`Etapa ${i + 1}, ${step.title}`} aria-pressed={active === i} onClick={() => showStep(i)}>
                  <span className="technical">0{i+1}</span><span>{step.title}</span>
                </button>
                <div className="step-details" aria-hidden={active !== i}><p>{step.text}</p></div>
              </li>
            ))}
          </ol>
          <div className="step-summary" aria-live="polite">
            <h3>{steps[active].title}</h3>
            <p>{steps[active].text}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Anatomy
