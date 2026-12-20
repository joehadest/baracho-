import { useRef } from 'react'
import { gsap, MQ, SplitText, primeTransforms, useGSAP } from '../../lib/motion'

/**
 * Título de seção com revelação linha a linha (SplitText com máscara),
 * disparada quando entra na tela.
 */
const SectionHeading = ({ index, eyebrow, title, children, align = 'left', surface = 'dark', className = '' }) => {
  const centered = align === 'center'
  const isPaper = surface === 'paper'
  const root = useRef(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MQ.motion, () => {
        const trigger = { trigger: root.current, start: 'top 85%', once: true }
        primeTransforms(root.current, '[data-sh-eyebrow], [data-sh-text]')

        gsap.from('[data-sh-eyebrow]', { autoAlpha: 0, x: -24, duration: 1, scrollTrigger: trigger })
        gsap.from('[data-sh-text]', { autoAlpha: 0, y: 24, duration: 1.2, delay: 0.35, scrollTrigger: trigger })

        const split = SplitText.create('[data-sh-title]', {
          type: 'lines',
          mask: 'lines',
          linesClass: 'split-line',
          autoSplit: true,
          onSplit: (self) => {
            primeTransforms(null, self.lines)
            return gsap.from(self.lines, {
              yPercent: 110,
              duration: 1.3,
              stagger: 0.1,
              scrollTrigger: trigger,
            })
          },
        })
        return () => split.revert()
      })
    },
    { scope: root }
  )

  return (
    <div ref={root} className={`${centered ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl'} ${className}`}>
      <span data-sh-eyebrow className={isPaper ? 'eyebrow-paper' : 'eyebrow'}>
        {index && <span className={isPaper ? 'text-paper-muted' : 'text-zinc-500'}>{index}</span>}
        {eyebrow}
      </span>
      <h2 data-sh-title className={`heading-xl mt-5 ${isPaper ? 'text-paper-ink' : 'text-white'}`}>
        {title}
      </h2>
      {children && (
        <p data-sh-text className={`mt-6 text-lg leading-relaxed ${isPaper ? 'text-paper-muted' : 'text-zinc-400'} ${centered ? 'mx-auto max-w-2xl' : 'max-w-2xl'}`}>
          {children}
        </p>
      )}
    </div>
  )
}

export default SectionHeading
