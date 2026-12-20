/**
 * Cena arquitetônica 3D de tanque industrial (renderizada no Blender em Cycles)
 * com camada técnica minimalista de telemetria e linhas de elevação NR-35.
 * Mantém os seletores [data-climber] e [data-annot] consumidos pelo GSAP no Manifesto.
 */
const RopeAccessArt = ({ className = '', ...rest }) => (
  <div className={`relative overflow-hidden bg-ink-950 ${className}`} {...rest}>
    {/* Render 3D Cycles do tanque industrial (versão 840w leve no mobile, 1600w no desktop) */}
    <img
      src="/images/scenes/alpinismo-tank-3d.webp"
      srcSet="/images/scenes/alpinismo-tank-3d-m.webp 840w, /images/scenes/alpinismo-tank-3d.webp 1600w"
      sizes="100vw"
      alt="Tanque industrial metálico com sistema de acesso por cordas, guarda-corpo perimetral e rack de tubulações isoladas"
      loading="lazy"
      decoding="async"
      className="h-full w-full object-cover object-center"
    />

    {/* Vinheta editorial sutil para assentar a tipografia sem escurecer o metal do tanque */}
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_54%_42%,transparent_34%,rgb(9_9_11/0.62)_100%)]" />

    {/* Telemetria técnica minimalista alinhada às cordas do render 3D */}
    <svg
      viewBox="0 0 1600 1000"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {/* Escala vertical de cota arquitetônica à direita */}
      <g fontFamily="JetBrains Mono, ui-monospace, monospace" fontSize="11" letterSpacing="2.4" fill="#a1a1aa" opacity="0.65">
        <path d="M1480 120 V860" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1" />
        {[
          { y: 140, label: '+36.0M · COROAMENTO' },
          { y: 360, label: '+24.0M · COSTADO SUP.' },
          { y: 710, label: '+10.0M · ZONA DE PINTURA' },
          { y: 860, label: '+00.0M · BASE' },
        ].map((tick) => (
          <g key={tick.label}>
            <path d={`M1466 ${tick.y} H1488`} stroke="#e31e24" strokeOpacity="0.7" strokeWidth="1.2" />
            <text x="1454" y={tick.y + 4} textAnchor="end">
              {tick.label}
            </text>
          </g>
        ))}
      </g>

      {/* Marcadores cinéticos de descida nas cordas reais do tanque (animados pelo GSAP [data-climber]) */}
      <g data-climber>
        <g transform="translate(772 340)">
          <circle r="18" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" />
          <circle r="4" fill="#e31e24" />
          <path d="M22 0 H54" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" />
          <text x="62" y="4" fontFamily="JetBrains Mono, ui-monospace, monospace" fontSize="11" letterSpacing="2.2" fill="#e4e4e7">
            LINHA 01 · INSPEÇÃO
          </text>
        </g>
      </g>

      <g data-climber>
        <g transform="translate(924 495)">
          <circle r="22" fill="none" stroke="#e31e24" strokeOpacity="0.75" strokeWidth="1.2" strokeDasharray="4 4" />
          <circle r="4.5" fill="#e31e24" />
        </g>
      </g>

      {/* Anotação técnica principal (revelada no fim do zoom via [data-annot]) */}
      <g data-annot fontFamily="JetBrains Mono, ui-monospace, monospace">
        <circle cx="924" cy="495" r="88" fill="none" stroke="#e31e24" strokeOpacity="0.45" strokeDasharray="5 7" />
        <path d="M1012 495 H1068" stroke="#e31e24" strokeOpacity="0.75" strokeWidth="1.2" />
        <circle cx="1068" cy="495" r="3.5" fill="#e31e24" />
        <text x="1082" y="490" fontSize="14" letterSpacing="3" fill="#ffffff">
          ACESSO POR CORDAS · NR-35
        </text>
        <text x="1082" y="512" fontSize="11" letterSpacing="2.5" fill="#a1a1aa">
          INSPEÇÃO · TRATAMENTO · PINTURA
        </text>
      </g>
    </svg>
  </div>
)

export default RopeAccessArt
