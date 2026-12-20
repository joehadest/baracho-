import { useEffect, useState } from 'react'
import SectionHeading from '../ui/SectionHeading'
import Roll from '../ui/Roll'

const WHATSAPP_NUMBER = '5584999263052'

const serviceOptions = [
  'Isolamento Térmico',
  'Isolamento Acústico',
  'Proteção Passiva',
  'Alpinismo Industrial',
  'Pintura Industrial',
  'Solda e Caldeira',
  'Outro',
]

// Mapeia rótulos curtos vindos do portfólio/lightbox para as opções oficiais do formulário
const normalizeService = (raw) => {
  if (!raw) return ''
  if (serviceOptions.includes(raw)) return raw
  const lower = raw.toLowerCase()
  if (lower.includes('alpinismo')) return 'Alpinismo Industrial'
  if (lower.includes('térmico') || lower.includes('termico')) return 'Isolamento Térmico'
  if (lower.includes('acústico') || lower.includes('acustico')) return 'Isolamento Acústico'
  if (lower.includes('passiva')) return 'Proteção Passiva'
  if (lower.includes('pintura')) return 'Pintura Industrial'
  if (lower.includes('solda') || lower.includes('caldeira') || lower.includes('refrat')) return 'Solda e Caldeira'
  return 'Outro'
}

const channels = [
  {
    code: '01',
    label: 'Comercial · WhatsApp',
    items: [
      { text: '(84) 9 9926-3052', href: 'tel:+5584999263052', copy: '84999263052' },
      { text: '(84) 9 9907-4059', href: 'tel:+5584999074059', copy: '84999074059' },
    ],
  },
  {
    code: '02',
    label: 'Propostas e escopos técnicos',
    items: [{ text: 'comercial@barachorn.com', href: 'mailto:comercial@barachorn.com', copy: 'comercial@barachorn.com' }],
  },
  {
    code: '03',
    label: 'Base e mobilização',
    items: [{ text: 'Natal / RN — Atendimento em todo o Brasil' }],
  },
  {
    code: '04',
    label: 'Direção técnica',
    items: [{ text: 'Assis Baracho' }],
  },
]

const emptyForm = { name: '', company: '', email: '', phone: '', service: '', message: '' }

const fieldClass =
  'w-full rounded-[2px] border border-line-strong bg-ink-950 px-3.5 py-3 text-sm text-white placeholder:text-zinc-600 transition outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/40 user-invalid:border-brand-400'

const Field = ({ label, required, children }) => (
  <label className="flex flex-col gap-1.5">
    <span className="font-mono text-[0.65rem] tracking-[0.18em] text-zinc-400 uppercase">
      {label}
      {required && <span className="ml-1 text-brand-500">*</span>}
    </span>
    {children}
  </label>
)

const Contact = () => {
  const [form, setForm] = useState(emptyForm)
  const [copied, setCopied] = useState(null)
  const [sentNotice, setSentNotice] = useState(false)

  // Vindo do índice de serviços ou do lightbox: já pré-seleciona a disciplina
  useEffect(() => {
    const onPick = (e) => {
      const matched = normalizeService(e.detail)
      if (matched) setForm((f) => ({ ...f, service: matched }))
    }
    window.addEventListener('baracho:service', onPick)
    return () => window.removeEventListener('baracho:service', onPick)
  }, [])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const copyValue = async (val) => {
    try {
      await navigator.clipboard.writeText(val)
      setCopied(val)
      setTimeout(() => setCopied((cur) => (cur === val ? null : cur)), 1800)
    } catch {
      /* ambiente sem clipboard */
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const lines = [
      '*Solicitação de Proposta Técnica — Baracho*',
      '',
      `*Nome:* ${form.name}`,
      form.company ? `*Empresa / Planta:* ${form.company}` : null,
      `*Telefone:* ${form.phone}`,
      `*E-mail:* ${form.email}`,
      `*Disciplina:* ${form.service || 'Não especificada'}`,
      `*Escopo:* ${form.message}`,
    ].filter(Boolean)

    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener')
    setForm(emptyForm)
    setSentNotice(true)
    setTimeout(() => setSentNotice(false), 5000)
  }

  return (
    <section id="contact" className="relative isolate scroll-mt-20 border-t border-line bg-ink-950 py-24 sm:py-32">
      <div className="container-x grid gap-14 lg:grid-cols-12 lg:gap-16">
        {/* Diretório direto */}
        <div className="lg:col-span-5">
          <SectionHeading
            index="05"
            eyebrow="Contato técnico"
            title={
              <>
                Solicite sua <span className="text-brand-500">proposta</span>
              </>
            }
          >
            Envie o escopo da parada, planta ou serviço. A solicitação abre formatada direto no WhatsApp da nossa equipe
            comercial, sem burocracia.
          </SectionHeading>

          <dl className="mt-12 divide-y divide-line border-y border-line">
            {channels.map((c) => (
              <div key={c.code} className="reveal grid grid-cols-[2.5rem_1fr] gap-3 py-5">
                <dt className="pt-0.5 font-mono text-xs text-brand-500">{c.code}</dt>
                <dd>
                  <p className="font-mono text-[0.64rem] tracking-[0.2em] text-zinc-500 uppercase">{c.label}</p>
                  <div className="mt-1.5 space-y-1">
                    {c.items.map((item) => (
                      <div key={item.text} className="flex flex-wrap items-center justify-between gap-2">
                        {item.href ? (
                          <a href={item.href} className="text-lg font-medium text-white transition-colors hover:text-brand-400">
                            {item.text}
                          </a>
                        ) : (
                          <p className="text-base font-medium text-zinc-200 sm:text-lg">{item.text}</p>
                        )}
                        {item.copy && (
                          <button
                            type="button"
                            onClick={() => copyValue(item.copy)}
                            className="font-mono text-[0.6rem] tracking-[0.16em] text-zinc-500 uppercase transition-colors hover:text-white"
                          >
                            {copied === item.copy ? 'Copiado ✓' : 'Copiar'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Folha técnica de briefing (sem bordas neon girando ou blobs) */}
        <div className="reveal self-start lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="relative flex flex-col gap-5 rounded-[2px] border border-line-strong bg-ink-900 p-6 sm:p-10"
          >
            {/* Miras técnicas nos cantos */}
            <span className="datum-mark absolute top-2.5 left-3" aria-hidden="true">+</span>
            <span className="datum-mark absolute top-2.5 right-3" aria-hidden="true">+</span>
            <span className="datum-mark absolute bottom-2.5 left-3" aria-hidden="true">+</span>
            <span className="datum-mark absolute right-3 bottom-2.5" aria-hidden="true">+</span>

            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-5">
              <div>
                <p className="font-mono text-[0.62rem] tracking-[0.22em] text-brand-400 uppercase">RFQ · Briefing rápido</p>
                <h3 className="mt-1 font-display text-3xl font-bold text-white uppercase">Dados do projeto</h3>
              </div>
              <span className="font-mono text-[0.64rem] tracking-[0.18em] text-zinc-500 uppercase">
                Atendimento direto · WhatsApp
              </span>
            </div>

            {/* Seletor rápido de disciplina por chips arquitetônicos */}
            <fieldset>
              <legend className="font-mono text-[0.65rem] tracking-[0.18em] text-zinc-400 uppercase">
                Disciplina principal <span className="text-brand-500">*</span>
              </legend>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {serviceOptions.map((option) => {
                  const selected = form.service === option
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, service: option }))}
                      aria-pressed={selected}
                      className={`rounded-[2px] border px-3 py-2 font-mono text-[0.66rem] tracking-[0.12em] uppercase transition ${
                        selected
                          ? 'border-brand-500 bg-brand-500 text-white'
                          : 'border-line-strong bg-ink-950 text-zinc-400 hover:border-white/35 hover:text-white'
                      }`}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
              {/* Input oculto para manter validação nativa HTML caso nada tenha sido clicado */}
              <input
                tabIndex={-1}
                aria-hidden="true"
                name="service"
                value={form.service}
                onChange={() => {}}
                required
                className="sr-only"
              />
            </fieldset>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Seu nome" required>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  autoComplete="name"
                  placeholder="Nome completo"
                  className={fieldClass}
                />
              </Field>
              <Field label="Empresa / Planta">
                <input
                  type="text"
                  name="company"
                  value={form.company}
                  onChange={handleChange}
                  autoComplete="organization"
                  placeholder="Opcional (ex.: Usina / Refinaria)"
                  className={fieldClass}
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="E-mail" required>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                  placeholder="nome@empresa.com.br"
                  className={fieldClass}
                />
              </Field>
              <Field label="Telefone / WhatsApp" required>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  required
                  autoComplete="tel"
                  placeholder="(84) 9 9999-9999"
                  className={fieldClass}
                />
              </Field>
            </div>

            <Field label="Escopo, localização e prazo estimado" required>
              <textarea
                name="message"
                value={form.message}
                onChange={handleChange}
                required
                rows={4}
                placeholder="Descreva o equipamento, metragem estimada, cidade/estado da planta ou data de parada..."
                className={`${fieldClass} min-h-28 resize-y [field-sizing:content]`}
              />
            </Field>

            {sentNotice && (
              <p role="status" className="border-l-2 border-brand-500 bg-ink-950 px-3.5 py-2.5 font-mono text-xs text-zinc-200">
                Mensagem estruturada enviada para o WhatsApp da Baracho. Caso a janela não tenha aberto, use (84) 9 9926-3052.
              </p>
            )}

            <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="submit" className="btn btn-primary min-h-12 w-full uppercase sm:w-auto sm:px-8" data-magnetic="0.2">
                <Roll>Enviar escopo via WhatsApp</Roll>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 12h14m0 0l-6-6m6 6l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <p className="font-mono text-[0.62rem] tracking-[0.14em] text-zinc-500 uppercase">
                Retorno técnico direto · Sem intermediários
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}

export default Contact
