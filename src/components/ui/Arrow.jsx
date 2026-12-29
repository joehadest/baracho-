const giro = { right: 0, down: 90, left: 180, up: -90, ne: -45 }

const Arrow = ({ direction = 'right', size = 20 }) => (
  <svg class="arrow" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ rotate: `${giro[direction]}deg` }}>
    <path d="M2 12h19m-8-8 8 8-8 8" stroke="currentColor" stroke-width="2.2" />
  </svg>
)

export default Arrow
