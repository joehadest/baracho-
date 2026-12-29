import { outros, services } from '../../data/services'
import Arrow from '../ui/Arrow'
import './services.css'

const pedir = (service) => () => dispatchEvent(new CustomEvent('baracho:pedido', { detail: { service } }))

const Services = () => (
  <section id="services" class="servicos" data-mundo="visivel">
    <h2>O que a Baracho faz</h2>
    <ul class="servicos-lista">
      {services.map(({ id, title, nome, description, alt }) => (
        <li key={id} id={`servico-${id}`} class="servico">
          <div>
            <h3>{title[0]} <span>{title[1]}</span></h3>
            <p>{description}</p>
            <a class="elo" href="#contact" onClick={pedir(nome)} aria-label={`Pedir orçamento de ${nome.toLowerCase()}`}>
              Pedir orçamento <Arrow size={17} />
            </a>
          </div>
          <img src={`/images/servicos/${id}-1400.webp`} srcset={`/images/servicos/${id}-720.webp 720w, /images/servicos/${id}-1400.webp 1400w`}
            sizes="(min-width: 60rem) 56vw, 100vw" width="1400" height="1120" alt={alt} loading="lazy" decoding="async" />
        </li>
      ))}
    </ul>
    <div class="servicos-outros">
      <h3>Também atendemos</h3>
      <ul>{outros.map((o) => <li key={o}>{o}</li>)}</ul>
    </div>
  </section>
)

export default Services
