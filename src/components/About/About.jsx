import { useRef } from 'react'
import { gsap, MQ, primeTransforms, useGSAP } from '../../lib/motion'
import SectionHeading from '../ui/SectionHeading'
import { responsive, SIZES } from '../../lib/images'

const pillars = [
  {
    title: 'Nossa história',
    text: 'A Baracho nasceu em 22 de fevereiro de 2013. Hoje, nossas equipes trabalham em fábricas, terminais e estaleiros de todo o Brasil.',
  },
  {
    title: 'Nossa missão',
    text: 'Cuidar de quem está em campo e dos equipamentos que mantêm a produção em movimento.',
  },
  {
    title: 'Nossa visão',
    text: 'Ampliar nossa presença no Brasil ajudando a indústria a conservar suas instalações e a desperdiçar menos energia.',
  },
]

const values = [
  'Amar a Deus acima de tudo',
  'Excelência em produtos e serviços',
  'Inovação constante',
  'Sustentabilidade e economia de energia',
  'Segurança como prioridade',
  'Integridade e ética nas relações',
  'Responsabilidade social',
]

const About = () => {
  const root = useRef(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MQ.motion, () => {
        primeTransforms(root.current, '[data-about-img], [data-about-badge], [data-pillar-line], [data-pillar-in], [data-value]')
        // Foto revelada por uma "cortina" + parallax interno
        gsap.fromTo(
          '[data-about-photo]',
          { clipPath: 'inset(100% 0% 0% 0% round 2px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 2px)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: '[data-about-photo]', start: 'top 80%', once: true } }
        )
        gsap.fromTo(
          '[data-about-img]',
          { yPercent: -10, scale: 1.25 },
          { yPercent: 7, scale: 1.16, ease: 'none', scrollTrigger: { trigger: '[data-about-photo]', start: 'top bottom', end: 'bottom top', scrub: true } }
        )
        gsap.from('[data-about-badge]', {
          xPercent: -40,
          autoAlpha: 0,
          duration: 1.2,
          delay: 0.9,
          scrollTrigger: { trigger: '[data-about-photo]', start: 'top 80%', once: true },
        })

        // Pilares: linha desenha e conteúdo sobe
        gsap.utils.toArray('[data-pillar]').forEach((el) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } })
          tl.from(el.querySelector('[data-pillar-line]'), { scaleX: 0, duration: 1.4, ease: 'expo.inOut' })
            .from(el.querySelectorAll('[data-pillar-in]'), { y: 40, autoAlpha: 0, stagger: 0.08, duration: 1.1 }, '<0.3')
        })

        gsap.from('[data-value]', {
          x: -20,
          autoAlpha: 0,
          stagger: 0.06,
          duration: 0.9,
          scrollTrigger: { trigger: '[data-values]', start: 'top 80%', once: true },
        })
      })
    },
    { scope: root }
  )

  return (
    <section ref={root} id="about" className="bg-paper py-(--section) text-graphite">
      <div className="container-x">
        <div className="grid items-end gap-10 lg:grid-cols-[1.13fr_1fr] lg:gap-[7%]">
          <div>
            <SectionHeading eyebrow="Quem somos" title="A Baracho" />
            <div data-about-photo className="relative mt-9 overflow-hidden bg-ink-850 lg:mt-14">
              <img data-about-img {...responsive('/images/projects/pintura industrial/pintura industrial 1.jpg', SIZES.about)}
                alt="Profissional com equipamento de proteção trabalhando numa viga de aço."
                className="aspect-[1.25] w-full object-cover object-[70%_center] lg:aspect-[1.1]" loading="lazy" decoding="async" />
              <div data-about-badge className="absolute right-0 bottom-0 flex items-center gap-4 bg-brand-600 px-5 py-4 text-white sm:px-7">
                <span className="technical">Desde</span>
                <span className="font-display text-4xl leading-none font-semibold tracking-tight">2013</span>
              </div>
            </div>
          </div>

          <div>
            <ol>
              {pillars.map((p, i) => (
                <li key={p.title} data-pillar className="relative grid grid-cols-[2rem_1fr] gap-3 py-6 sm:grid-cols-[2.8rem_1fr] lg:py-[2vw]">
                  <span data-pillar-line className="absolute inset-x-0 top-0 h-px origin-left bg-black/25" />
                  <span data-pillar-in className="technical mt-2 text-brand-600">0{i + 1}</span>
                  <div data-pillar-in>
                    <h3 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{p.title}</h3>
                    <p className="mt-3 max-w-[34em] text-base leading-relaxed text-slate xl:text-lg">{p.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div data-values id="values" className="reveal mt-14 grid gap-7 border-t border-black/25 pt-9 lg:mt-24 lg:grid-cols-[1fr_3.4fr]">
          <h3 className="eyebrow self-start">Nossos valores</h3>
          <ul className="grid gap-x-6 gap-y-3 text-base sm:grid-cols-2 sm:gap-y-4 xl:text-lg">
            {values.map((value) => (
              <li key={value} data-value className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-[.58em] size-[.34em] shrink-0 -skew-x-12 bg-brand-600" />
                {value}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default About
