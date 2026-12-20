import { useRef } from 'react'
import { gsap, MQ, primeTransforms, useGSAP } from '../../lib/motion'
import SectionHeading from '../ui/SectionHeading'

const pillars = [
  {
    title: 'Trajetória',
    text: 'Fundada em fevereiro de 2013 em Natal (RN), a Baracho construiu sua reputação direto no chão de fábrica — atendendo paradas programadas e contratos contínuos em refinarias, usinas, estaleiros e plantas industriais.',
  },
  {
    title: 'Missão',
    text: 'Executar serviços de isolamento, proteção passiva, alpinismo, pintura e caldeiraria com precisão técnica, segurança de equipe e eficiência energética real para a planta do cliente.',
  },
  {
    title: 'Visão',
    text: 'Consolidar-se como referência nacional em engenharia de campo, reconhecida pela disciplina operacional, durabilidade das montagens e respeito absoluto às pessoas e ao meio ambiente.',
  },
]

const values = [
  'Amar a Deus acima de tudo',
  'Excelência em produtos e serviços',
  'Inovação constante em campo',
  'Sustentabilidade e economia de energia',
  'Segurança como prioridade absoluta',
  'Integridade e ética nas relações',
  'Responsabilidade social',
]

const About = () => {
  const root = useRef(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MQ.desktop, () => {
        primeTransforms(root.current, '[data-about-img], [data-about-badge]')
        gsap.fromTo(
          '[data-about-photo]',
          { clipPath: 'inset(100% 0% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 1.5,
            ease: 'expo.inOut',
            scrollTrigger: { trigger: '[data-about-photo]', start: 'top 82%', once: true },
          }
        )
        gsap.fromTo(
          '[data-about-img]',
          { yPercent: -8, scale: 1.2 },
          {
            yPercent: 8,
            scale: 1.08,
            ease: 'none',
            scrollTrigger: { trigger: '[data-about-photo]', start: 'top bottom', end: 'bottom top', scrub: true },
          }
        )
      })
      mm.add(MQ.motion, () => {
        primeTransforms(root.current, '[data-about-badge], [data-pillar-line], [data-pillar-in], [data-value]')
        gsap.from('[data-about-badge]', {
          yPercent: 30,
          autoAlpha: 0,
          duration: 0.9,
          scrollTrigger: { trigger: '[data-about-photo]', start: 'top 82%', once: true },
        })

        // Pilares: linha desenha e conteúdo sobe
        gsap.utils.toArray('[data-pillar]').forEach((el) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 86%', once: true } })
          tl.from(el.querySelector('[data-pillar-line]'), { scaleX: 0, duration: 1.3, ease: 'expo.inOut' }).from(
            el.querySelectorAll('[data-pillar-in]'),
            { y: 34, autoAlpha: 0, stagger: 0.08, duration: 1.05 },
            '<0.25'
          )
        })

        gsap.from('[data-value]', {
          y: 22,
          autoAlpha: 0,
          stagger: 0.055,
          duration: 0.9,
          scrollTrigger: { trigger: '[data-values]', start: 'top 84%', once: true },
        })
      })
    },
    { scope: root }
  )

  return (
    <section
      ref={root}
      id="about"
      data-surface="paper"
      className="relative scroll-mt-20 overflow-hidden bg-paper-100 py-24 text-paper-ink sm:py-32"
    >
      <div className="pointer-events-none absolute top-0 right-0 h-[36rem] w-[36rem] bg-blueprint-paper opacity-70" />

      <div className="container-x relative">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Coluna esquerda: título + retrato real de campo da equipe Baracho */}
          <div className="lg:col-span-5">
            <SectionHeading
              index="03"
              eyebrow="A empresa"
              surface="paper"
              title={
                <>
                  Experiência que <span className="text-brand-600">sustenta</span> a planta
                </>
              }
            >
              Equipe própria, mobilização ágil e controle rigoroso em cada etapa — do levantamento técnico em campo à
              entrega documentada da obra.
            </SectionHeading>

            <figure className="mt-10">
              <div
                data-about-photo
                className="relative overflow-hidden rounded-[2px] border border-paper-line-strong bg-paper-200"
              >
                <img
                  data-about-img
                  src="/images/cases/arcelormittal-turbina.webp"
                  alt="Técnico da Baracho inspecionando isolamento térmico de linhas de vapor na ArcelorMittal CTE Energia"
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/4.3] w-full object-cover object-center"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ink-950/75 to-transparent" />
                <div
                  data-about-badge
                  className="absolute inset-x-4 bottom-4 flex items-end justify-between border-t border-white/20 pt-3 text-white"
                >
                  <div>
                    <p className="font-mono text-[0.6rem] tracking-[0.22em] text-zinc-300 uppercase">Fundada em</p>
                    <p className="mt-0.5 font-display text-3xl leading-none font-bold">22.02.2013</p>
                  </div>
                  <p className="text-right font-mono text-[0.6rem] tracking-[0.18em] text-zinc-300 uppercase">
                    ArcelorMittal · CE
                    <br />
                    Equipe Baracho
                  </p>
                </div>
              </div>
            </figure>
          </div>

          {/* Coluna direita: pilares editoriais numerados */}
          <div className="flex flex-col justify-end lg:col-span-7 lg:pl-6">
            <ol className="border-b border-paper-line-strong">
              {pillars.map((p, i) => (
                <li key={p.title} data-pillar className="group relative grid grid-cols-[3rem_1fr] gap-4 py-8 sm:py-9">
                  <span data-pillar-line className="absolute inset-x-0 top-0 h-px origin-left bg-paper-line-strong" />
                  <span data-pillar-in className="pt-1 font-mono text-xs font-medium text-brand-600">
                    0{i + 1}
                  </span>
                  <div data-pillar-in>
                    <h3 className="font-display text-3xl font-bold tracking-[-0.01em] text-paper-ink uppercase transition-colors group-hover:text-brand-600 sm:text-4xl">
                      {p.title}
                    </h3>
                    <p className="mt-2.5 max-w-2xl text-base leading-relaxed text-paper-muted">{p.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Ledger arquitetônico de valores (01–07 + assinatura de direção técnica fechando o grid 4×2 sem órfão) */}
        <div data-values className="mt-20 border-t border-paper-line-strong pt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h3 className="eyebrow-paper">Princípios e valores</h3>
            <span className="font-mono text-[0.65rem] tracking-[0.2em] text-paper-muted uppercase">
              07 diretrizes inegociáveis
            </span>
          </div>

          <ol className="mt-8 grid border-t border-l border-paper-line sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value, i) => (
              <li
                key={value}
                data-value
                className="flex flex-col justify-between gap-6 border-r border-b border-paper-line bg-paper-100 p-6 transition-colors duration-300 hover:bg-paper-200/70"
              >
                <span className="font-mono text-xs font-medium text-brand-600">0{i + 1}</span>
                <p className="font-display text-2xl leading-[1.04] font-bold text-paper-ink uppercase">{value}</p>
              </li>
            ))}

            {/* 8ª célula: selo de direção técnica equilibrando perfeitamente a grade */}
            <li
              data-value
              className="flex flex-col justify-between gap-6 border-r border-b border-paper-line bg-paper-ink p-6 text-paper-100"
            >
              <span className="font-mono text-[0.62rem] tracking-[0.22em] text-brand-400 uppercase">Direção técnica</span>
              <div>
                <p className="font-display text-2xl leading-none font-bold uppercase">Assis Baracho</p>
                <p className="mt-1.5 font-mono text-[0.65rem] tracking-[0.16em] text-zinc-400 uppercase">
                  Natal / RN · Operação Nacional
                </p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>
  )
}

export default About
