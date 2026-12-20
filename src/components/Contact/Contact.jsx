import { useEffect, useRef, useState } from 'react'
import SectionHeading from '../ui/SectionHeading'
import { Arrow } from '../ui/Identity'
import Roll from '../ui/Roll'
import { serviceOptions } from '../../data/services'
import './contact.css'

const WHATSAPP = 'https://wa.me/5584999263052'
const emptyForm = { name: '', email: '', phone: '', service: '', message: '' }

const Field = ({ label, children }) => (
  <label className="contact-field">
    <span>{label}</span>
    {children}
  </label>
)

const Contact = () => {
  const [form, setForm] = useState(emptyForm)
  const [draft, setDraft] = useState('')
  const formRef = useRef(null)

  useEffect(() => {
    const onPick = (event) => {
      if (!serviceOptions.includes(event.detail)) return
      setForm((f) => ({ ...f, service: event.detail }))
      setDraft('')
    }
    window.addEventListener('baracho:service', onPick)
    return () => window.removeEventListener('baracho:service', onPick)
  }, [])

  useEffect(() => {
    const el = formRef.current
    const io = new IntersectionObserver(([entry]) => el.toggleAttribute('data-inview', entry.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const handleChange = ({ target }) => {
    setDraft('')
    setForm((f) => ({ ...f, [target.name]: target.value }))
    let error = ''
    if (target.value && !target.value.trim()) error = 'Preencha este campo.'
    else if (target.name === 'phone' && target.value && !/^\+?[\d() .-]+$/.test(target.value.trim())) error = 'Confira o número informado.'
    else if (target.name === 'phone' && target.value && !/^\d{10,15}$/.test(target.value.replace(/\D/g, ''))) error = 'Informe um telefone com DDD.'
    target.setCustomValidity(error)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const message = [
      `Olá, sou ${form.name.trim()}. Gostaria de um orçamento.`,
      '',
      `Serviço: ${form.service}`,
      form.message.trim(),
      '',
      `Telefone: ${form.phone.trim()}`,
      `E-mail: ${form.email.trim()}`,
    ].join('\n')
    const url = `${WHATSAPP}?text=${encodeURIComponent(message)}`
    setDraft(url)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <section id="contact" className="contact py-(--section)">
      <div className="container-x contact-layout">
        <div>
          <SectionHeading eyebrow="Contato" title="Pedir orçamento">
            Qual é o serviço e onde fica a obra? Se já tiver as medidas e o prazo, inclua esses dados no pedido.
          </SectionHeading>
          <address className="reveal contact-details">
            <div>
              <span className="technical">Comercial · Assis Baracho</span>
              <a href="tel:+5584999263052">(84) 99926-3052</a>
              <a href="tel:+5584999074059">(84) 99907-4059</a>
            </div>
            <div>
              <span className="technical">E-mail</span>
              <a href="mailto:comercial@barachorn.com">comercial@barachorn.com</a>
            </div>
            <a href={WHATSAPP} className="text-link" target="_blank" rel="noopener noreferrer">
              Chamar no WhatsApp <Arrow direction="ne" size={18}/>
            </a>
          </address>
        </div>
        <div className="reveal scroll-mt-20" id="orcamento">
          <form onSubmit={handleSubmit} ref={formRef} className="border-spin quote-form">
            <div>
              <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">Dados do pedido</h3>
              <p className="mt-2 text-sm text-muted">Todos os campos são obrigatórios.</p>
            </div>
            <Field label="Nome completo">
              <input name="name" value={form.name} onChange={handleChange} required autoComplete="name" maxLength={100} placeholder="Seu nome" />
            </Field>
            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="E-mail">
                <input type="email" name="email" value={form.email} onChange={handleChange} required autoComplete="email" maxLength={160} placeholder="voce@empresa.com" />
              </Field>
              <Field label="Telefone com DDD">
                <input type="tel" name="phone" value={form.phone} onChange={handleChange} required autoComplete="tel" maxLength={22} placeholder="(00) 00000-0000" />
              </Field>
            </div>
            <Field label="Serviço">
              <span className="relative">
                <select name="service" value={form.service} onChange={handleChange} required>
                  <option value="" disabled>Selecione o serviço</option>
                  {serviceOptions.map((s) => <option key={s}>{s}</option>)}
                </select>
                <Arrow direction="down" size={17} />
              </span>
            </Field>
            <Field label="Detalhes da obra">
              <textarea name="message" value={form.message} onChange={handleChange} maxLength={1200} required rows={3}
                placeholder="Cidade, tipo de equipamento e o que precisa ser feito" />
            </Field>
            <button type="submit" className="btn btn-primary">
              <Roll>Continuar no WhatsApp</Roll><Arrow direction="ne"/>
            </button>
            <p role="status" className="text-sm leading-relaxed text-muted">
              {draft ? <>Pedido preparado. Se o WhatsApp não abriu, <a href={draft} target="_blank" rel="noopener noreferrer" className="text-white underline underline-offset-4">abra a conversa aqui</a>.</>
                : 'Você poderá revisar a mensagem no WhatsApp antes de enviá-la.'}
            </p>
          </form>
        </div>
      </div>
    </section>
  )
}

export default Contact
