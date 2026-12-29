import { useEffect, useState } from 'preact/hooks'
import { EMAIL, TELEFONES, WHATSAPP } from '../../data/contato'
import { serviceOptions } from '../../data/services'
import Arrow from '../ui/Arrow'
import './contact.css'

const vazio = { name: '', email: '', phone: '', service: '', message: '' }

const Campo = ({ rotulo, dica, children }) => (
  <label class="campo">
    <span>{rotulo}{dica && <small>{dica}</small>}</span>
    {children}
  </label>
)

const Contact = () => {
  const [form, setForm] = useState(vazio)
  const [rascunho, setRascunho] = useState('')

  // Serviços e calculadora mandam o pedido adiantado: { service, message? }
  useEffect(() => {
    const receber = ({ detail: { service, message } }) => {
      setForm((f) => ({ ...f, service, message: message ?? f.message }))
      setRascunho('')
    }
    addEventListener('baracho:pedido', receber)
    return () => removeEventListener('baracho:pedido', receber)
  }, [])

  const digitar = ({ currentTarget: campo }) => {
    const { name, value } = campo
    setRascunho('')
    setForm((f) => ({ ...f, [name]: value }))
    let erro = ''
    if (value && !value.trim()) erro = 'Preencha este campo.'
    else if (name === 'phone' && value && !/^\+?[\d() .-]+$/.test(value.trim())) erro = 'Confira o número informado.'
    else if (name === 'phone' && value && !/^\d{10,15}$/.test(value.replace(/\D/g, ''))) erro = 'Informe um telefone com DDD.'
    campo.setCustomValidity(erro)
  }

  const enviar = (e) => {
    e.preventDefault()
    const texto = [
      `Olá, sou ${form.name.trim()}. Gostaria de um orçamento.`,
      '',
      `Serviço: ${form.service}`,
      form.message.trim(),
      '',
      `Telefone: ${form.phone.trim()}`,
      `E-mail: ${form.email.trim()}`,
    ].join('\n')
    const url = `${WHATSAPP}?text=${encodeURIComponent(texto)}`
    setRascunho(url)
    open(url, '_blank', 'noopener,noreferrer')
  }

  const campo = (name, extra) => ({ name, value: form[name], onInput: digitar, required: true, ...extra })
  const cheios = Object.values(form).filter((v) => v.trim()).length

  return (
    <section id="contact" class="contato" data-mundo="visivel">
      <h2>Qual é a obra?</h2>

      <address>
        <p>Conte qual é o serviço e onde ele será feito. Se já tiver as medidas e o prazo, inclua no pedido.</p>
        <p>
          <span>Comercial, com Assis Baracho</span>
          {TELEFONES.map(([numero, tel]) => <a key={tel} href={`tel:${tel}`}>{numero}</a>)}
          <a class="contato-email" href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </p>
        <a class="elo" href={WHATSAPP} target="_blank" rel="noopener noreferrer">Chamar no WhatsApp <Arrow direction="ne" size={17} /></a>
      </address>

      <form id="orcamento" onSubmit={enviar}>
        <Campo rotulo="Seu nome"><input {...campo('name', { autocomplete: 'name', maxLength: 100 })} /></Campo>
        <Campo rotulo="Telefone" dica="com DDD"><input {...campo('phone', { type: 'tel', autocomplete: 'tel', maxLength: 22 })} /></Campo>
        <Campo rotulo="E-mail"><input {...campo('email', { type: 'email', autocomplete: 'email', maxLength: 160 })} /></Campo>
        <Campo rotulo="Serviço">
          <select {...campo('service')}>
            <option value="" disabled>Selecione</option>
            {serviceOptions.map((s) => <option key={s}>{s}</option>)}
          </select>
          <Arrow direction="down" size={18} />
        </Campo>
        <Campo rotulo="A obra" dica="cidade, equipamento e o que precisa ser feito">
          <textarea {...campo('message', { maxLength: 1200, rows: 4 })} />
        </Campo>
        {/* esquenta conforme o pedido se completa */}
        <button type="submit" class="botao" style={{ '--base': (cheios / 5 - 1) * 1.25 }}>Continuar no WhatsApp <Arrow direction="ne" /></button>
        <p role="status">
          {rascunho
            ? <>Pedido pronto. Se o WhatsApp não abriu, <a class="elo" href={rascunho} target="_blank" rel="noopener noreferrer">abra a conversa aqui</a>.</>
            : 'Você revisa a mensagem no WhatsApp antes de enviar. Todos os campos são necessários.'}
        </p>
      </form>
    </section>
  )
}

export default Contact
