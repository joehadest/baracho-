// O desenho do símbolo está em index.html (#simbolo). A parte clara segue a cor do texto,
// então a marca funciona sobre o escuro e sobre o alumínio.
const Logo = ({ onClick }) => (
  <a href="#home" onClick={onClick} class="logo" aria-label="Baracho Soluções e Serviços, início">
    <svg viewBox="0 0 80.9 100" aria-hidden="true"><use href="#simbolo" /></svg>
    <span>Baracho</span>
  </a>
)

export default Logo
