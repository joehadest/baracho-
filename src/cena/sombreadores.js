/**
 * Sombreadores da linha de vapor (GLSL ES 3.00).
 *
 * Um mesmo fragmento sabe se mostrar de dois jeitos: acima do corte (uCorte) ele
 * devolve a TEMPERATURA da superfície; abaixo, a COR a olho nu. A composição final
 * passa a temperatura pela escala térmica. É a mesma cena, a mesma câmera, dois olhos.
 *
 * Materiais: 0 piso · 1 estrutura · 2 aço da linha · 3 alumínio · 4 amarelo ·
 *            5 vermelho · 6 parafuso · 7 vaso · 8 lã · 9 chapa · 10 cinta · 11 tampa · 12 jaqueta
 */
import { FAIXA } from '../lib/termico'

const V = '#version 300 es\nprecision highp float;\n'

const COMUM = /* glsl */ `
float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float acaso3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float ruido(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(acaso3(i), acaso3(i + vec3(1, 0, 0)), f.x), mix(acaso3(i + vec3(0, 1, 0)), acaso3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(acaso3(i + vec3(0, 0, 1)), acaso3(i + vec3(1, 0, 1)), f.x), mix(acaso3(i + vec3(0, 1, 1)), acaso3(i + 1.), f.x), f.y), f.z);
}
`

/* ------------------------------------------------------------ peças fixas */
export const FIXO_V = V + /* glsl */ `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aNor;
layout(location = 2) in vec2 aUv;
layout(location = 3) in vec4 aDado;
uniform mat4 uVP;
uniform vec3 uMin, uTam;
out vec3 vP, vN;
out vec2 vUv;
out vec3 vD;
flat out int vMat;
void main() {
  vP = uMin + aPos * uTam;
  vec2 e = aNor * 2. - 1.;
  vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y));
  if (n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.);
  vN = n;
  vUv = vec2(aUv.x * 81.91875 - 20., aUv.y * 1.09225);
  vD = vec3(aDado.x * aDado.x, aDado.y * aDado.y, aDado.z);
  vMat = int(aDado.w * 255. + .5);
  gl_Position = uVP * vec4(vP, 1.);
}`

/* ------------------------------------------------------------ peças que se movem */
export const MOVEL_V = V + /* glsl */ `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
layout(location = 2) in vec2 aUv;
uniform mat4 uVP;
uniform int uTipo;      // 8 lã · 9 chapa · 10 cinta · 11 tampa · 12 jaqueta
uniform float uX[24];   // início de cada peça
uniform float uT[24];   // 0 = ainda não chegou, 1 = montada
uniform float uZ, uRaio;
out vec3 vP, vN;
out vec2 vUv;
out vec3 vD;
flat out int vMat;

float suave(float t) { t = clamp(t, 0., 1.); return t * t * t * (t * (t * 6. - 15.) + 10.); }
float solta(float t) { t = 1. - clamp(t, 0., 1.); return 1. - t * t * t; }

void main() {
  int k = uTipo == 8 ? gl_InstanceID / 2 : gl_InstanceID;
  float t = uT[k];
  vec3 p, n;
  if (uTipo == 8) {
    // duas meias calhas articuladas no topo: descem abertas e se fecham no tubo
    float lado = gl_InstanceID % 2 == 0 ? 1. : -1.;
    float a = (1. - suave((t - .34) / .62 - (lado < 0. ? .05 : 0.))) * 1.28;
    float queda = (1. - solta(t / .55)) * .95;
    vec2 q = aPos.yz - vec2(0., uRaio);
    q = vec2(q.x * cos(a) + q.y * sin(a), -q.x * sin(a) + q.y * cos(a)) + vec2(0., uRaio + queda);
    vec2 m = vec2(aNor.y * cos(a) + aNor.z * sin(a), -aNor.y * sin(a) + aNor.z * cos(a));
    p = vec3(aPos.x + .002, lado * q.x, q.y);
    n = vec3(aNor.x, lado * m.x, m.y);
  } else if (uTipo == 11) {
    p = aPos * vec3(1., vec2(step(.5, t)));
    n = aNor;
  } else if (uTipo == 12) {
    // a jaqueta abraça a válvula pela frente e fecha atrás
    float f = suave(t);
    float a = aPos.y * mix(.3, 1., f);
    vec3 eixo = aUv.x < .5 ? vec3(1., 0., 0.) : vec3(0., -.7431, .6691); // o castelo aponta 48° para a câmera
    vec3 frente = aUv.x < .5 ? vec3(0., -1., 0.) : vec3(0., -.6691, -.7431);
    vec3 fora = frente * cos(a) + cross(eixo, frente) * sin(a);
    p = eixo * aPos.x + fora * aPos.z - frente * (1. - f) * -.34;
    n = eixo * aNor.x + fora * aNor.z;
  } else {
    // a chapa chega quase plana e enrola: curvatura de ~0 até 1/raio
    float fecho = uTipo == 9 ? suave((t - .22) / .74) : suave((t - .15) / .8);
    float c = mix(uTipo == 9 ? .5 : 2.2, 1. / uRaio, fecho);
    float queda = (1. - solta(t / .5)) * (uTipo == 9 ? .85 : .35);
    float a = aPos.y * c;
    float r = 1. / c + aPos.z;
    vec3 fora = vec3(0., sin(a), cos(a)), volta = vec3(0., cos(a), -sin(a));
    p = vec3(aPos.x, r * sin(a), uRaio + r * cos(a) - 1. / c + queda);
    n = vec3(aNor.x, 0., 0.) + volta * aNor.y + fora * aNor.z;
  }
  vP = vec3(uX[k], 0., uZ) + p;
  vN = n;
  vUv = uTipo == 12 ? vec2(aPos.x, aUv.y) : vec2(aUv.x + (uTipo == 9 ? float(k) : 0.), aUv.y);
  vD = vec3(1., uTipo == 12 ? aUv.x : 0., t);
  vMat = uTipo;
  gl_Position = t <= 0. ? vec4(2., 2., 2., 1.) : uVP * vec4(vP, 1.);
}`

/* ------------------------------------------------------------ superfície: temperatura ou cor */
export const SUPERFICIE_F = V + COMUM + /* glsl */ `
in vec3 vP, vN;
in vec2 vUv;
in vec3 vD;             // luz assada, calor irradiado, temperatura própria (ou estágio da peça)
flat in int vMat;
uniform vec3 uOlho;
uniform float uCorte;   // em pixels, a partir de baixo
uniform float uFrente;  // até onde a lã já chegou, em X
uniform float uFim;     // 1 = o trecho depois da válvula também foi isolado
uniform float uVapor;   // até onde o vapor já correu, em X (a linha esquenta na abertura)
uniform vec3 uGraus;    // tubo nu, tubo isolado, ambiente
uniform vec3 uPagina;   // cor da página (sRGB)
out vec4 cor;

// Junta entre chapas: distância com sinal, em metros, e a direção em que ela cresce
vec4 junta(vec3 N) {
  vec3 px = dFdx(vP), py = dFdy(vP);
  vec3 a = cross(py, N), b = cross(N, px);
  float det = dot(px, a);
  vec3 g = (a * dFdx(vUv.x) + b * dFdy(vUv.x)) / (abs(det) < 1e-12 ? 1e-12 : det);
  float m = max(length(g), 1e-4);
  return vec4(g / m, (fract(vUv.x + .5) - .5) / m);
}

float temperatura(vec3 N, vec3 E, float dist) {
  float amb = uGraus.z;
  float vapor = smoothstep(uVapor + .2, uVapor - 2.6, vP.x);
  float nu = smoothstep(uFrente - .4, uFrente + 1., vP.x) * (1. - uFim) * vapor; // quanto do trecho ainda irradia
  float quente = (uGraus.x - amb) * vapor;
  float irradia = pow(vD.y, .72) * nu * 96.;
  float raso = 1. - max(dot(N, E), 0.);
  vec3 R = reflect(-E, N);
  // metal polido enxerga o céu frio e o piso morno: é isso que dá volume às peças frias
  float reflexo = mix(5., -13., smoothstep(-.35, .85, R.z));
  float T = amb;
  if (vMat == 2 || vMat == 6) {
    float mancha = ruido(vP * vec3(5., 16., 16.)) * .6 + ruido(vP * vec3(19., 50., 50.)) * .4;
    // carepa e ferrugem emitem diferente do aço limpo: o tubo nunca aparece liso na câmera
    T = amb + quente * vD.z * (1.02 - .13 * smoothstep(.3, .8, mancha)) + irradia * .25;
    T -= (T - amb) * .30 * pow(raso, 2.4);
    if (vD.z < .9) T = mix(T, amb + (T - amb) * .5, 1. - nu * step(vP.z, 1.32) - step(1.32, vP.z));
  } else if (vMat == 3 || vMat == 7) {
    vec4 j = junta(N);
    float fio = exp(-abs(j.w) * 95.) * exp(-dist * .11);
    T = (vMat == 3 ? uGraus.y - 4. : amb + 9.) + reflexo * 1.15 + (.5 - vD.x) * 7. + fio * 9. + irradia;
  } else if (vMat == 8) {
    // lã: quente por dentro, fria por fora. O calor leva um tempo para atravessar
    float dentro = vUv.x < .999 ? pow(1. - vUv.x, 1.25) : 0.;
    float perto = smoothstep(.25, 1., vD.z);
    T = amb + 2. + quente * .92 * dentro * perto + perto * 17. * (.7 + .6 * ruido(vP * 9.));
    T += (1. - perto) * (1. - vUv.x) * 40.;
  } else if (vMat == 12) {
    // jaqueta: morna, com as costuras e o fecho um pouco mais quentes
    float vestida = smoothstep(.7, 1., vD.z);
    float gomo = abs(fract(vUv.y * 10. + .5) - .5);
    T = mix(amb + quente * .5, uGraus.y + 1. + reflexo * .35 + 7. * ruido(vP * 11.) + 9. * smoothstep(.09, .0, gomo), vestida);
  } else if (vMat >= 9) {
    float assentada = smoothstep(.75, 1., vD.z);
    T = mix(amb + reflexo * .9 + 6. * max(-N.z, 0.), uGraus.y + reflexo * .55, assentada);
    if (vMat == 9) T += exp(-abs(junta(N).w) * 80.) * 8. * assentada;
  } else {
    T = amb + (vMat == 0 ? -2. : 1.) + reflexo * .55 + (.45 - vD.x) * 9. + irradia + (vMat == 1 ? vD.z * 105. * nu : vD.z * 60.);
  }
  return pow(clamp((T - ${FAIXA[0]}.) / ${FAIXA[1] - FAIXA[0]}., 0., 1.), .82);
}

// O que o metal reflete: céu claro, faixa de estruturas no horizonte, piso
vec3 entorno(vec3 r, float rugoso) {
  float w = .03 + rugoso * .34;
  vec3 ceu = mix(vec3(1.08, 1.12, 1.16), vec3(.25, .36, .54), smoothstep(.02, .98, r.z));
  ceu += vec3(1., .95, .87) * 2.6 * exp(-pow((r.z - .56) / (.09 + rugoso * .3), 2.)) * smoothstep(-.7, .4, -r.y);
  vec3 chao = mix(vec3(.045, .038, .075), vec3(.58, .58, .60), smoothstep(.0, -.8, r.z));
  float az = atan(r.y, r.x); // estruturas em volta, em ângulos irregulares
  float colunas = (exp(-pow((az + 2.05) * 6., 2.)) + exp(-pow((az + 1.15) * 3.4, 2.)) * .8 + exp(-pow((az - .7) * 4.5, 2.)) + exp(-pow((az - 2.3) * 2.6, 2.)) * .7)
                * exp(-pow((r.z - .06) / .26, 2.)) * (1. - rugoso);
  vec3 c = mix(chao, ceu, smoothstep(-w, w, r.z));
  return c * (1. - .58 * min(colunas, 1.));
}

vec3 aOlhoNu(vec3 N, vec3 E, float dist) {
  float luz = vD.x;
  vec3 sol = normalize(vec3(-.25, -.62, .74));
  float difusa = max(dot(N, sol), 0.) * .75 + .5 + .28 * N.z;
  vec3 c;
  if (vMat == 3 || vMat == 7 || (vMat >= 9 && vMat != 12)) {
    // alumínio: cada chapa assenta num ângulo próprio e tem ondulação de martelo
    vec4 j = junta(N);
    float id = floor(vUv.x + .5 * step(0., vUv.x) * 0.) + float(vMat) * 7.;
    float perto = exp(-dist * .16);
    vec3 q = vP * vec3(2.1, 5.5, 5.5);
    vec3 onda = vec3(ruido(q), ruido(q + 17.), ruido(q + 31.)) - .5;
    float torto = acaso(vec2(id, 3.7)) - .5;
    float fina = min(1., .0048 / max(fwidth(j.w) * .8, 1e-6)); // de longe a emenda alarga até um pixel e clareia, em vez de pontilhar
    float h = j.w * 145. * fina;
    float friso = h * exp(-h * h) * .95 * fina; // meia-cana na emenda
    vec3 M = normalize(N + onda * (vMat == 7 ? .05 : .085) * (.25 + .75 * perto) + j.xyz * (torto * .06 + friso * (vMat == 10 || vMat == 11 ? 0. : 1.)));
    float rugoso = vMat == 10 ? .12 : .24 + .16 * ruido(vP * vec3(3., 3., 3.));
    vec3 R = reflect(-E, M);
    float f = pow(1. - max(dot(M, E), 0.), 4.);
    c = entorno(R, rugoso) * mix(vec3(.80, .815, .83), vec3(1.), f);
    c *= .93 + .1 * acaso(vec2(id, 9.1));
    float sombra = 1. - .55 * fina * exp(-pow((j.w + .006) * 210. * fina, 2.)) * perto * float(vMat != 10 && vMat != 11);
    // rebites: costura longitudinal e emendas, só de perto
    if (vMat == 9) {
      float along = fract(vUv.x * 6.) - .5, around = (vUv.y - .285) * 1.006;
      float rb = length(vec2(along * .156, around));
      sombra *= 1. - .6 * smoothstep(.0065, .004, rb) * perto;
      sombra *= 1. - .5 * exp(-pow((around + .011) * 420., 2.)) * perto;
      c += .35 * smoothstep(.0045, .002, length(vec2(along * .156 + .001, around - .0014))) * perto;
    }
    c *= sombra * mix(.38, 1., smoothstep(0., .62, luz));
  } else if (vMat == 12) {
    // tecido siliconado: gomos costurados, três cintas com fivela
    float gomo = abs(fract(vUv.y * 10. + .5) - .5);
    float u = vUv.x;
    float cinta = vD.y < .5 ? min(min(abs(u + .2), abs(u - .2)), abs(u)) : abs(u - .24);
    float sobre = smoothstep(.0155, .0145, cinta);
    vec3 M = normalize(N + (ruido(vP * vec3(26., 26., 26.)) - .5) * .22 + (ruido(vP * vec3(9., 9., 9.) + 7.) - .5) * .34);
    float trama = .94 + .06 * sin(u * 2600.) * sin(vUv.y * 5200.) * exp(-dist * .8);
    vec3 pano = mix(vec3(.33, .35, .38), vec3(.045, .042, .06), sobre) * trama;
    pano *= 1. - .45 * smoothstep(.045, .0, gomo) * (1. - sobre);
    c = pano * (max(dot(M, sol), 0.) * 1.1 + .42 + .3 * M.z) + entorno(reflect(-E, M), .5) * .1;
    c *= 1. - .4 * smoothstep(.022, .0155, cinta) * (1. - sobre);
  } else if (vMat == 8) {
    float fibra = ruido(vP * vec3(60., 170., 170.)) * .5 + ruido(vP * vec3(150., 420., 420.)) * .32 + ruido(vP * 14.) * .18;
    c = mix(vec3(.30, .20, .07), vec3(.86, .66, .30), fibra) * difusa * (.62 + .38 * vUv.x);
  } else if (vMat == 2) {
    float r = ruido(vP * vec3(7., 24., 24.)) * .65 + ruido(vP * vec3(40., 90., 90.)) * .35;
    vec3 R = reflect(-E, N);
    c = mix(vec3(.135, .118, .122), vec3(.215, .142, .108), smoothstep(.36, .8, r)) * difusa + entorno(R, .55) * .085;
    c *= mix(.3, 1., smoothstep(0., .6, luz));
  } else if (vMat == 0) {
    c = vec3(0.);
  } else {
    vec3 tinta = vMat == 1 ? vec3(.105, .088, .175) : vMat == 4 ? vec3(.93, .52, .02) : vMat == 5 ? vec3(.72, .018, .022) : vec3(.42, .43, .46);
    vec3 R = reflect(-E, N);
    float f = .045 + .5 * pow(1. - max(dot(N, E), 0.), 5.);
    c = tinta * (luz * 1.1 + .08) + entorno(R, .35) * f * smoothstep(.05, .7, luz);
  }
  c = c * (1. + c * .12) / (1. + c * .42);          // ombro suave nos claros
  c = pow(max(c, 0.), vec3(1. / 2.2));
  if (vMat == 0) c = uPagina * mix(.42, 1., smoothstep(.04, .8, luz)); // o piso é a própria página, só com as sombras
  return mix(uPagina, c, exp(-pow(max(dist - 6., 0.) / 18., 2.)));
}

void main() {
  vec3 E = uOlho - vP;
  float dist = length(E);
  E /= dist;
  vec3 N = normalize(vN);
  if (dot(N, E) < 0.) N = -N;
  if (gl_FragCoord.y < uCorte) cor = vec4(aOlhoNu(N, E, dist), 1.);
  else {
    float t = temperatura(N, E, dist);
    float nevoa = 1. - exp(-pow(dist / 13.5, 2.));
    cor = vec4(0., 0., 0., mix(t, .135, nevoa));
  }
}`

/* ------------------------------------------------------------ fundo */
export const TELA_V = V + /* glsl */ `
out vec2 vTela;
void main() {
  vTela = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(vTela, .99999, 1.);
}`

export const FUNDO_F = V + /* glsl */ `
in vec2 vTela;
uniform vec3 uFrenteCam, uDireita, uCima, uPagina;
uniform float uCorte;
out vec4 cor;
void main() {
  vec3 r = normalize(uFrenteCam + uDireita * vTela.x + uCima * vTela.y);
  if (gl_FragCoord.y < uCorte) cor = vec4(uPagina, 1.);
  else cor = vec4(0., 0., 0., mix(.135, .045, smoothstep(0., .75, r.z)));
}`

/* ------------------------------------------------------------ rastro de calor do ponteiro */
export const RASTRO_F = V + /* glsl */ `
in vec2 vTela;
uniform sampler2D uAntes;
uniform vec2 uPixel, uDe, uAte;
uniform float uAspecto, uForca, uPerda, uEspalha;
out vec4 cor;
void main() {
  vec2 uv = vTela * .5 + .5;
  float c = texture(uAntes, uv).r;
  float viz = texture(uAntes, uv + vec2(uPixel.x, 0.)).r + texture(uAntes, uv - vec2(uPixel.x, 0.)).r
            + texture(uAntes, uv + vec2(0., uPixel.y)).r + texture(uAntes, uv - vec2(0., uPixel.y)).r;
  c = mix(c, viz * .25, uEspalha) * uPerda;
  vec2 a = uDe, b = uAte, e = vec2(uAspecto, 1.);
  vec2 pa = (uv - a) * e, ba = (b - a) * e;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0., 1.);
  float d = length(pa - ba * h);
  c += uForca * exp(-d * d * 640.);
  cor = vec4(min(c, 1.4), 0., 0., 1.);
}`

/* ------------------------------------------------------------ halo da lente térmica */
export const HALO_F = V + /* glsl */ `
in vec2 vTela;
uniform sampler2D uFonte;
uniform vec2 uPasso;
uniform int uPrimeiro;
out vec4 cor;
float ler(vec2 uv) {
  if (uPrimeiro == 0) return texture(uFonte, uv).r;
  float t = texture(uFonte, uv).a;
  return max(t - .42, 0.) * 1.6 * step(texture(uFonte, uv).r + texture(uFonte, uv).g, .001);
}
void main() {
  vec2 uv = vTela * .5 + .5;
  float s = ler(uv) * .1964 + (ler(uv + uPasso * 1.41) + ler(uv - uPasso * 1.41)) * .2969
          + (ler(uv + uPasso * 3.29) + ler(uv - uPasso * 3.29)) * .0945 + (ler(uv + uPasso * 5.2) + ler(uv - uPasso * 5.2)) * .0104;
  cor = vec4(s, 0., 0., 1.);
}`

/* ------------------------------------------------------------ composição */
// O calor da mão aparece na parede fria, mas não muda a leitura de um tubo a 177 °C
const MAO = /* glsl */ `
float comMao(float t, float rastro) { return t + rastro * clamp(1.12 - t * 1.5, 0., 1.); }`

export const FINAL_F = V + COMUM + MAO + /* glsl */ `
in vec2 vTela;
uniform sampler2D uCena, uHalo, uRastro, uEscala;
uniform vec2 uTela;     // tamanho em pixels
uniform float uCorte, uTempo, uRastroForca, uPx;
out vec4 cor;
void main() {
  vec2 uv = vTela * .5 + .5;
  float y = gl_FragCoord.y;
  if (y < uCorte) {
    cor = vec4(texture(uCena, uv).rgb, 1.);
  } else {
    // a óptica térmica é menos nítida que a comum
    vec2 d = 1.15 * uPx / uTela;
    float t = texture(uCena, uv).a * .36
            + (texture(uCena, uv + d).a + texture(uCena, uv - d).a + texture(uCena, uv + vec2(d.x, -d.y)).a + texture(uCena, uv + vec2(-d.x, d.y)).a) * .16;
    t += texture(uHalo, uv).r * .62 * (1. - smoothstep(.12, .82, t)); // espalha em volta, sem lavar a peça
    t = comMao(t, texture(uRastro, uv).r * uRastroForca);
    float grao = acaso(floor(gl_FragCoord.xy / max(uPx, 1.)) + fract(uTempo) * 91.7) - .5;
    float coluna = acaso(vec2(floor(gl_FragCoord.x / max(uPx * 2., 1.)), 4.)) - .5;
    t += grao * .016 + coluna * .004;
    vec2 q = vTela * vTela;
    t *= 1. - .16 * dot(q, q);
    cor = vec4(texture(uEscala, vec2(clamp(t, 0., 1.) * .996 + .002, .5)).rgb, 1.);
  }
  // a linha do corte brilha: é onde a câmera troca de olho
  float b = abs(y - uCorte) / uPx;
  if (uCorte > 0. && uCorte < uTela.y) {
    cor.rgb = mix(cor.rgb, vec3(1., .97, .88), smoothstep(1.6, .6, b));
    if (y > uCorte) cor.rgb += vec3(1., .42, .08) * exp(-b * .085) * .34;
  }
}`

/** Lê a temperatura de um ponto da tela e guarda em 16 bits (r alto, g baixo). */
export const LEITURA_F = V + MAO + /* glsl */ `
uniform sampler2D uCena, uRastro;
uniform vec2 uPonto;
uniform float uRastroForca;
out vec4 cor;
void main() {
  float t = clamp(comMao(texture(uCena, uPonto).a, texture(uRastro, uPonto).r * uRastroForca), 0., 1.) * 65535.;
  cor = vec4(floor(t / 256.) / 255., mod(floor(t), 256.) / 255., 0., 1.);
}`
