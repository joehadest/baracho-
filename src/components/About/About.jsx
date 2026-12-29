import './about.css'

// `largura`: font-stretch em que cada linha preenche a mesma medida (10,85 em). Ao mudar um texto,
// meça de novo: a largura cresce de 62% a 125% e o corpo da letra não muda.
const valores = [
  [['Amar a Deus acima de tudo', 84]],
  [['Excelência em produtos e serviços', 64]],
  [['Inovação constante', 115]],
  [['Sustentabilidade e', 123], ['economia de energia', 109.5]],
  [['Segurança como prioridade', 81.4]],
  [['Integridade e ética nas relações', 70]],
  [['Responsabilidade social', 93]],
]

const About = () => (
  <section id="about" class="sobre" data-mundo="visivel">
    <h2>Em campo desde 2013</h2>
    <div class="sobre-texto">
      <p>
        A Baracho nasceu em 22 de fevereiro de 2013. Hoje, nossas equipes trabalham em fábricas, terminais
        e estaleiros de todo o Brasil. São mais de 100 projetos concluídos.
      </p>
      <div>
        <h3>Missão</h3>
        <p>Cuidar de quem está em campo e dos equipamentos que mantêm a produção em movimento.</p>
      </div>
      <div>
        <h3>Visão</h3>
        <p>Ampliar nossa presença no Brasil ajudando a indústria a conservar suas instalações e a desperdiçar menos energia.</p>
      </div>
    </div>
    <h3 id="values">Nossos valores</h3>
    <ul class="valores">
      {valores.map((linhas) => (
        <li key={linhas[0][0]}>
          {linhas.map(([texto, largura]) => <span key={texto} style={{ '--l': `${largura}%` }}>{texto} </span>)}
        </li>
      ))}
    </ul>
  </section>
)

export default About
