import { criarPintor } from '../../lib/pintor'

/**
 * Corte transversal do tubo: a metade esquerda sem isolamento, a direita com.
 * Cada pixel é uma temperatura: vapor, aço, perfil logarítmico dentro da lã e a
 * camada de ar quente que sobe em volta. Um fragment shader, sem geometria.
 */
const F = `
uniform vec2 uMeia;    // metade da vista, em metros
uniform float uR1, uR2, uTempo, uPx;
uniform vec4 uT;       // fluido, superfície nua, superfície isolada, ambiente

// Quanto do calor da superfície o ar tem neste ponto (0 a 1). q em raios da peça
float pluma(vec2 q, float forca) {
  float d = length(q) - 1.;
  float sobe = .5 + .5 * q.y / max(length(q), .001);
  float t = uTempo * .9;
  float dobra = (turbulento(vec2(q.x * .8 + 4., q.y * .9 - t * 1.1)) - .5);
  float camada = exp(-max(d, 0.) / mix(.07, .24, sobe * sobe) * (1. + dobra * .5));
  float alto = max(q.y - .7, 0.);
  float w = .30 + .15 * alto;
  float x = abs(q.x) + dobra * min(alto, 1.8) * .85;
  float coluna = exp(-x * x / (w * w)) * smoothstep(.45, 1.2, q.y) * exp(-alto * .30);
  coluna *= .42 + .95 * turbulento(vec2(q.x * 1.7, q.y * 1.25 - t * 1.9));
  return 1. - (1. - camada) * (1. - coluna * forca);
}

void main() {
  vec2 p = vTela * uMeia + vec2(0., uMeia.y * .24);
  float r = length(p), px = uPx;
  float T;
  bool nu = p.x < 0.;
  float parede = uR1 * .92;
  if (r < parede) T = uT.x * (1. - .035 * turbulento(p / uR1 * 2.4 + vec2(uTempo * .35, uTempo * .12)));
  else if (r < uR1) T = mix(uT.x, nu ? uT.y : uT.x - 1., .5) * .965;
  else if (nu) T = mix(uT.w, uT.y, pluma(p / uR1, .85));
  else if (r < uR2) T = mix(uT.x, uT.z, log(r / uR1) / log(uR2 / uR1)) + (ruido(p * 900.) - .5) * 5.;
  else T = mix(uT.w, uT.z, pluma(p / uR2, .7));

  float t = pow(clamp((T - 18.) / (uT.x * 1.02 - 18.), 0., 1.), .82);
  vec3 c = termica(t, uTempo);

  // contornos: parede do tubo e chapa de alumínio
  float linha = smoothstep(1.4 * px, .4 * px, abs(r - uR1)) * .55 + smoothstep(1.2 * px, .3 * px, abs(r - parede)) * .3;
  float chapa = nu ? 0. : smoothstep(2.6 * px, 1.4 * px, abs(r - uR2));
  c = mix(c, vec3(.03, .012, .10), linha);
  c = mix(c, vec3(.84, .86, .87), chapa);
  c = mix(c, vec3(1., .965, .875), smoothstep(1.5 * px, .5 * px, abs(p.x))); // divisão
  cor = vec4(c, 1.);
}`

export const criarCorte = async (canvas) => {
  let alvo = null
  let v = null // valores na tela: perseguem os da conta, e o desenho se deforma até eles
  const pintor = await criarPintor(canvas, F, ({ gl, u, w, h, escala, dt, tempo, calmo }) => {
    if (!alvo) return
    const k = !v || calmo ? 1 : 1 - Math.exp(-dt * 9)
    v = alvo.map((a, i) => (v ? v[i] + (a - v[i]) * k : a))
    const [r1, r2, fluido, nu, isolado, ambiente] = v
    const meia = Math.max(r2 * 2.05, (r2 * 1.5 * h) / w)
    gl.uniform2f(u.uMeia, (meia * w) / h, meia)
    gl.uniform1f(u.uR1, r1)
    gl.uniform1f(u.uR2, r2)
    gl.uniform1f(u.uPx, ((2 * meia) / h) * Math.max(1, escala))
    gl.uniform4f(u.uT, fluido, nu, isolado, ambiente)
    gl.uniform1f(u.uTempo, tempo)
    return 0
  })
  return pintor && {
    mostrar: (valores) => { alvo = valores; pintor.pedir() },
    destruir: pintor.destruir,
  }
}
