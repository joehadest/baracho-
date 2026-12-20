export const Logo = ({ onClick }) => (
  <a href="#home" onClick={onClick} className="brand" aria-label="Baracho Soluções e Serviços, início">
    <img src="/images/logo/simbolo.png" alt="" width="129" height="160" />
    <span>Baracho<small>Soluções e Serviços</small></span>
  </a>
)

export const Arrow = ({ direction = 'right', size = 20 }) => (
  <svg className={`arrow arrow--${direction}`} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M2 12h19m-8-8 8 8-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="miter" />
  </svg>
)

export const Slashes = () => (
  <svg width="24" height="13" viewBox="0 0 24 13" aria-hidden="true" fill="currentColor">
    <path d="M5 0h4L4 13H0zm7.5 0h4l-5 13h-4zM20 0h4l-5 13h-4z" />
  </svg>
)
