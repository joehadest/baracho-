# Cena "A linha": o trecho de vapor que aparece no topo do site.
#
#   blender --background --factory-startup --python blender/linha.py -- public/cena/linha.bin
#
# Nada aqui vira vídeo ou sequência de imagens. O script:
#   1. modela pipe-rack, tubulações, válvula, vaso e piso (tudo por código);
#   2. assa duas iluminações em cada vértice, com o Cycles:
#        luz   · céu + sol, usada na visão a olho nu
#        calor · radiação que sai do trecho descoberto e aquece o que está em volta
#   3. grava um binário compacto que o site desenha ao vivo em WebGL (src/cena).
#
# O que se move (lã, chapas e cintas) é gerado no navegador, em src/cena/pecas.js.
# Medidas em metros. X segue a linha, Y afasta da câmera, Z sobe.
#
# Opções: --blend salva linha.blend ao lado do script, para abrir e inspecionar.
import bpy
import gzip
import math
import struct
import sys
import time
from pathlib import Path

import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = Path(argv[0] if argv and not argv[0].startswith('--') else 'public/cena/linha.bin')
SAVE_BLEND = '--blend' in argv
TAU = math.tau

# Materiais (os mesmos números usados em src/cena/sombreadores.js)
PISO, ESTRUTURA, ACO, ALUMINIO, AMARELO, VERMELHO, PARAFUSO, VASO = range(8)

# A linha principal: 8" com 50 mm de lã (src/lib/calor.js usa as mesmas medidas)
LINHA_Z = 1.42
R_TUBO = 0.10955
R_ISOLADO = 0.1601
NU_DE, NU_ATE = -5.6, 6.4  # trecho descoberto


# ------------------------------------------------------------------ malha única
class Malha:
    """Junta todas as peças numa malha só, já com normais, costuras e temperatura."""

    def __init__(self):
        self.p, self.n, self.uv, self.t, self.m, self.f = [], [], [], [], [], []
        self.total = 0

    def add(self, p, n, f, mat, uv=None, t=0.0):
        p = np.asarray(p, dtype=np.float64).reshape(-1, 3)
        n = np.asarray(n, dtype=np.float64).reshape(-1, 3)
        n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        f = np.asarray(f, dtype=np.int64).reshape(-1, 3)
        # orientação: o lado de fora é o lado da normal
        a, b, c = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]
        face = np.cross(b - a, c - a)
        area = np.linalg.norm(face, axis=1)
        flip = np.einsum('ij,ij->i', face, n[f[:, 0]] + n[f[:, 1]] + n[f[:, 2]]) < 0
        f[flip] = f[flip][:, ::-1]
        f = f[area > 1e-10]
        self.p.append(p)
        self.n.append(n)
        self.uv.append(np.zeros((len(p), 2)) if uv is None else np.asarray(uv, dtype=np.float64).reshape(-1, 2))
        self.t.append(np.broadcast_to(np.asarray(t(p) if callable(t) else t, dtype=np.float64), (len(p),)).copy())
        self.m.append(np.full(len(p), mat, dtype=np.uint8))
        self.f.append(f + self.total)
        self.total += len(p)

    def close(self):
        return [np.concatenate(x) for x in (self.p, self.n, self.uv, self.t, self.m, self.f)]


M = Malha()


def base(axis):
    """Base ortonormal com o primeiro vetor no eixo pedido."""
    a = np.asarray(axis, dtype=np.float64)
    a = a / np.linalg.norm(a)
    ref = np.array([0.0, 0.0, 1.0]) if abs(a[2]) < 0.9 else np.array([0.0, -1.0, 0.0])
    e1 = ref - a * a.dot(ref)
    e1 /= np.linalg.norm(e1)
    return a, e1, np.cross(a, e1)


def grid_faces(nu, nv):
    i = np.arange(nu - 1)[:, None] * nv + np.arange(nv - 1)[None, :]
    i = i.ravel()
    return np.concatenate([np.stack([i, i + 1, i + nv + 1], 1), np.stack([i, i + nv + 1, i + nv], 1)])


def revolve(runs, origin, axis, seg, mat, t=0.0, u=None):
    """Sólido de revolução. Cada `run` é um trecho liso do perfil [(distância no eixo, raio)...];
    a quina entre um trecho e outro fica viva."""
    o = np.asarray(origin, dtype=np.float64)
    a, e1, e2 = base(axis)
    ang = np.linspace(0, TAU, seg + 1)
    ring = np.cos(ang)[:, None] * e1 + np.sin(ang)[:, None] * e2
    for run in runs:
        q = np.asarray(run, dtype=np.float64)
        d = np.diff(q, axis=0)
        sn = np.stack([-d[:, 1], d[:, 0]], 1)
        sn /= np.maximum(np.linalg.norm(sn, axis=1, keepdims=True), 1e-9)
        vn = np.concatenate([sn[:1], (sn[:-1] + sn[1:]), sn[-1:]])
        p = o + q[:, 0][:, None, None] * a + q[:, 1][:, None, None] * ring[None]
        n = vn[:, 0][:, None, None] * a + vn[:, 1][:, None, None] * ring[None]
        uu = np.zeros(len(q)) if u is None else np.array([u(x) for x in q[:, 0]])
        uv = np.stack(np.broadcast_arrays(uu[:, None], (ang / TAU)[None]), -1)
        M.add(p, n, grid_faces(len(q), seg + 1), mat, uv, t)


def box(center, size, mat, t=0.0, rot=None, cuts=(1, 1, 1)):
    c, s = np.asarray(center, dtype=np.float64), np.asarray(size, dtype=np.float64) / 2
    r = np.eye(3) if rot is None else np.asarray(rot)
    for ax in range(3):
        b, d = [i for i in range(3) if i != ax]
        nb, nd = cuts[b] + 1, cuts[d] + 1
        gb, gd = np.meshgrid(np.linspace(-1, 1, nb), np.linspace(-1, 1, nd), indexing='ij')
        for sign in (-1, 1):
            p = np.zeros((nb * nd, 3))
            p[:, ax], p[:, b], p[:, d] = sign * s[ax], gb.ravel() * s[b], gd.ravel() * s[d]
            n = np.zeros((nb * nd, 3))
            n[:, ax] = sign
            M.add(c + p @ r.T, n @ r.T, grid_faces(nb, nd), mat, None, t)


def i_beam(p0, p1, up, h=0.2, b=0.13, tw=0.009, tf=0.013, mat=ESTRUTURA, t=0.0, step=0.3):
    """Perfil I extrudado de p0 a p1, com cortes para receber a luz assada."""
    p0, p1 = np.asarray(p0, dtype=np.float64), np.asarray(p1, dtype=np.float64)
    axis = p1 - p0
    length = np.linalg.norm(axis)
    axis /= length
    up = np.asarray(up, dtype=np.float64)
    side = np.cross(axis, up)
    x, y, w = b / 2, h / 2, tw / 2
    f = y - tf
    outline = [(-x, y), (0, y), (x, y), (x, f), (w, f), (w, 0), (w, -f), (x, -f), (x, -y), (0, -y), (-x, -y),
               (-x, -f), (-w, -f), (-w, 0), (-w, f), (-x, f)]
    k = max(2, int(math.ceil(length / step)) + 1)
    s = np.linspace(0, length, k)
    for i, a in enumerate(outline):
        c = outline[(i + 1) % len(outline)]
        n2 = np.array([a[1] - c[1], c[0] - a[0]], dtype=np.float64)
        n2 = -n2 / np.linalg.norm(n2)
        n = n2[0] * side + n2[1] * up
        # aponta para fora do perfil
        mid = (np.array(a) + np.array(c)) / 2
        if (abs(mid[0]) > w + 1e-6 or abs(mid[1]) > f) and n2.dot(mid - np.array([0, mid[1] * (abs(mid[1]) <= f)])) < 0:
            n = -n
        if abs(mid[0]) > w + 1e-6 and abs(abs(mid[1]) - f) < 1e-6:
            n = -np.sign(mid[1]) * up
        if abs(abs(mid[0]) - w) < 1e-6 and abs(mid[1]) < f:
            n = np.sign(mid[0]) * side
        p = np.concatenate([p0 + s[:, None] * axis + q[0] * side + q[1] * up for q in (a, c)])
        M.add(p, np.broadcast_to(n, p.shape), grid_faces(2, k), mat, None, t)
    for end, sg in ((p0, -1), (p1, 1)):
        for r in ((-x, f, x, y), (-w, -f, w, f), (-x, -y, x, -f)):
            p = [end + q[0] * side + q[1] * up for q in ((r[0], r[1]), (r[2], r[1]), (r[0], r[3]), (r[2], r[3]))]
            M.add(p, np.broadcast_to(axis * sg, (4, 3)), [[0, 1, 3], [0, 3, 2]], mat, None, t)


def hexagon(center, axis, r, depth, mat, t=0.0):
    a, e1, e2 = base(axis)
    c = np.asarray(center, dtype=np.float64)
    ang = np.arange(7) / 6 * TAU
    ring = np.cos(ang)[:, None] * e1 + np.sin(ang)[:, None] * e2
    for i in range(6):
        n = ring[i] + ring[i + 1]
        p = [c + ring[i] * r, c + ring[i + 1] * r, c + ring[i] * r + a * depth, c + ring[i + 1] * r + a * depth]
        M.add(p, np.broadcast_to(n, (4, 3)), [[0, 1, 3], [0, 3, 2]], mat, None, t)
    p = np.concatenate([[c + a * depth], c + ring[:6] * r + a * depth])
    M.add(p, np.broadcast_to(a, (7, 3)), [[0, 1 + i, 1 + (i + 1) % 6] for i in range(6)], mat, None, t)


# ------------------------------------------------------------------ tubulação
CHAPA = 0.95  # comprimento de cada chapa de alumínio


def clad(p0, p1, r, seg=36, step=0.475, mat=ALUMINIO, phase=0.0):
    """Trecho reto já revestido. As emendas são desenhadas no sombreador, pela coordenada u."""
    p0, p1 = np.asarray(p0, dtype=np.float64), np.asarray(p1, dtype=np.float64)
    length = float(np.linalg.norm(p1 - p0))
    k = max(2, int(round(length / step)) + 1)
    s = np.linspace(0, length, k)
    revolve([[(x, r) for x in s]], p0, p1 - p0, seg, mat, u=lambda x: x / CHAPA + phase)


def cap(center, axis, r_in, r_out, mat=ALUMINIO, t=0.0, seg=36):
    """Tampa em anel na ponta de um trecho isolado."""
    revolve([[(0, r_out), (0.0001, r_in)]], center, axis, seg, mat, t)


def elbow(corner, d_in, d_out, bend, r, gores=6, seg=32, mat=ALUMINIO, u0=40.0):
    """Curva em gomos, como a caldeiraria monta. `corner` é o encontro dos dois eixos."""
    corner = np.asarray(corner, dtype=np.float64)
    d_in, d_out = np.asarray(d_in, dtype=np.float64), np.asarray(d_out, dtype=np.float64)
    center = corner - d_in * bend + d_out * bend
    ex, ey = -d_out, d_in  # raio inicial e direção de avanço
    ez = np.cross(ex, ey)
    phi = np.linspace(0, TAU, seg + 1)
    delta = (math.pi / 2) / gores / 2
    for g in range(gores):
        tm = (2 * g + 1) * delta
        er = math.cos(tm) * ex + math.sin(tm) * ey
        et = -math.sin(tm) * ex + math.cos(tm) * ey
        reach = (bend + r * np.cos(phi)) * math.tan(delta)
        rim = center + (bend + r * np.cos(phi))[:, None] * er + (r * np.sin(phi))[:, None] * ez
        n = np.cos(phi)[:, None] * er + np.sin(phi)[:, None] * ez
        p = np.concatenate([rim - reach[:, None] * et, rim + reach[:, None] * et])
        uv = np.stack([np.repeat([u0 + g, u0 + g + 1], seg + 1), np.tile(phi / TAU, 2)], 1)
        M.add(p, np.concatenate([n, n]), grid_faces(2, seg + 1), mat, uv)


def shoe(x, y, z_axis, r, hot):
    """Sapata: apoia o tubo na viga. Na linha quente ela conduz calor para baixo (ponte térmica)."""
    top, bottom = z_axis - r * 0.98, 1.2
    fall = (lambda p: 0.93 * np.exp(-np.maximum(z_axis - r - p[:, 2], 0) / 0.075)) if hot else 0.0
    mat = ACO if hot else ESTRUTURA
    box((x, y, (top + bottom) / 2), (0.26, 0.012, top - bottom), mat, fall, cuts=(2, 1, 4))
    box((x, y, bottom + 0.006), (0.28, 0.14, 0.012), mat, fall, cuts=(2, 2, 1))


# ---- linha principal, descoberta
def girth(x):
    return [(x - 0.007, R_TUBO), (x - 0.004, R_TUBO + 0.0022), (x, R_TUBO + 0.003), (x + 0.004, R_TUBO + 0.0022), (x + 0.007, R_TUBO)]


VALVE_X = 2.2
xs = np.arange(NU_DE - 0.3, VALVE_X - 0.30, 0.3)
hot_run = [(x, R_TUBO) for x in xs]
for weld in (-3.75, -0.9, 1.35):
    hot_run = [q for q in hot_run if abs(q[0] - weld) > 0.02] + girth(weld)
hot_run.sort()
hub = [(VALVE_X - 0.268, R_TUBO), (VALVE_X - 0.255, R_TUBO + 0.003), (VALVE_X - 0.24, 0.112), (VALVE_X - 0.185, 0.127)]
revolve([hot_run + hub], (0, 0, LINHA_Z), (1, 0, 0), 56, ACO, 0.97)
after = [(VALVE_X + 0.185, 0.127), (VALVE_X + 0.24, 0.112), (VALVE_X + 0.255, R_TUBO + 0.003), (VALVE_X + 0.268, R_TUBO)]
revolve([after + [(x, R_TUBO) for x in np.arange(VALVE_X + 0.5, NU_ATE + 0.4, 0.3)]], (0, 0, LINHA_Z), (1, 0, 0), 56, ACO, 0.97)


def flange(x0, x1, r, inner, origin, axis, t, seg=56):
    c = 0.003
    revolve([[(x0, inner), (x0, r - c)][::1], [(x0, r - c), (x0 + c, r)], [(x0 + c, r), (x1 - c, r)],
             [(x1 - c, r), (x1, r - c)], [(x1, r - c), (x1, inner)]], origin, axis, seg, ACO, t)


rim = lambda p: 0.95 - 0.9 * np.maximum(np.hypot(p[:, 1], p[:, 2] - LINHA_Z) - R_TUBO, 0)
for a, b in ((-0.185, -0.151), (-0.146, -0.112), (0.112, 0.146), (0.151, 0.185)):
    flange(VALVE_X + a, VALVE_X + b, 0.1715, 0.1, (0, 0, LINHA_Z), (1, 0, 0), rim)
for side in (-1, 1):
    for i in range(8):
        th = (i + 0.5) / 8 * TAU
        y, z = 0.149 * math.cos(th), LINHA_Z + 0.149 * math.sin(th)
        for x, d in ((VALVE_X + side * 0.185, side), (VALVE_X + side * 0.112, -side)):
            hexagon((x, y, z), (d, 0, 0), 0.0185, 0.017, PARAFUSO, 0.82)
            revolve([[(0, 0.0095), (0.034, 0.0095)], [(0.034, 0.0095), (0.0345, 0.0)]], (x, y, z), (d, 0, 0), 10, PARAFUSO, 0.78)

# ---- válvula gaveta, castelo inclinado para a câmera
TILT = math.radians(48)
V = np.array([0.0, -math.sin(TILT), math.cos(TILT)])
VO = np.array([VALVE_X, 0, LINHA_Z])
climb = lambda p: np.clip(0.96 - 0.9 * np.maximum((p - VO) @ V - 0.12, 0) / 0.62, 0.02, 1)
revolve([[(-0.112, 0.118), (-0.09, 0.122), (-0.055, 0.150), (-0.02, 0.166), (0.02, 0.166), (0.055, 0.150), (0.09, 0.122), (0.112, 0.118)]],
        VO, (1, 0, 0), 48, ACO, 0.96)
revolve([[(0.08, 0.128), (0.16, 0.112), (0.235, 0.108), (0.252, 0.116)]], VO, V, 40, ACO, climb)
revolve([[(0.252, 0.1), (0.252, 0.158)], [(0.252, 0.158), (0.277, 0.158)], [(0.277, 0.158), (0.277, 0.1)]], VO, V, 40, ACO, climb)
revolve([[(0.281, 0.1), (0.281, 0.158)], [(0.281, 0.158), (0.305, 0.158)], [(0.305, 0.158), (0.305, 0.07)],
         [(0.305, 0.075), (0.34, 0.062), (0.40, 0.045), (0.43, 0.042)], [(0.43, 0.042), (0.43, 0.0)]], VO, V, 40, ACO, climb)
va, v1, v2 = base(V)
for i in range(8):
    th = (i + 0.5) / 8 * TAU
    q = VO + 0.137 * (math.cos(th) * v1 + math.sin(th) * v2)
    hexagon(q + V * 0.305, V, 0.0165, 0.017, PARAFUSO, climb)
    hexagon(q + V * 0.252, -V, 0.0165, 0.015, PARAFUSO, climb)
ROT = np.stack([np.array([1.0, 0, 0]), np.cross(V, [1.0, 0, 0]), V], 1)
for s in (-1, 1):  # braços do castelo
    box(VO + V * 0.51 + np.array([s * 0.052, 0, 0]), (0.02, 0.036, 0.3), ACO, climb, ROT, (1, 1, 6))
box(VO + V * 0.665, (0.13, 0.05, 0.03), ACO, climb, ROT)
revolve([[(0.4, 0.013), (0.6, 0.013), (0.92, 0.013)], [(0.92, 0.013), (0.921, 0)]], VO, V, 14, PARAFUSO, climb)
# volante
WHEEL_AT, WHEEL_R = 0.715, 0.205
wa = np.linspace(0, TAU, 49)
wb = np.linspace(0, TAU, 13)
radial = np.cos(wa)[:, None] * v1 + np.sin(wa)[:, None] * v2
tube = np.cos(wb)[None, :, None] * radial[:, None] + np.sin(wb)[None, :, None] * V
M.add(VO + V * WHEEL_AT + radial[:, None] * WHEEL_R + tube * 0.0145, tube, grid_faces(49, 13), VERMELHO, None, 0.03)
revolve([[(WHEEL_AT - 0.02, 0.03), (WHEEL_AT + 0.02, 0.03)], [(WHEEL_AT + 0.02, 0.03), (WHEEL_AT + 0.021, 0)]], VO, V, 18, VERMELHO, 0.1)
for i in range(5):
    d = math.cos(i / 5 * TAU) * v1 + math.sin(i / 5 * TAU) * v2
    revolve([[(0.02, 0.0095), (WHEEL_R - 0.008, 0.0085)]], VO + V * WHEEL_AT, d, 10, VERMELHO, 0.04)

# ---- trechos da linha principal que já estavam isolados, à esquerda do trecho nu
clad((-15, 0, LINHA_Z), (NU_DE, 0, LINHA_Z), R_ISOLADO, 48)
cap((NU_DE, 0, LINHA_Z), (1, 0, 0), R_TUBO, R_ISOLADO, t=0.25, seg=48)

# ---- linhas vizinhas, isoladas. L2 e L3 sobem lado a lado, em gomos
X, Z = np.array([1.0, 0, 0]), np.array([0, 0, 1.0])
ALTO = 3.52
for y, z, r, xup, bend in ((0.62, 1.384, 0.134, -0.35, 0.40), (1.09, 1.357, 0.107, 0.62, 0.34)):
    clad((-15, y, z), (xup - bend, y, z), r)
    elbow((xup, y, z), X, Z, bend, r)
    clad((xup, y, z + bend), (xup, y, ALTO - bend), r)
    elbow((xup, y, ALTO), Z, X, bend, r)
    clad((xup + bend, y, ALTO), (11, y, ALTO), r)
clad((-15, 1.78, 1.4365), (11, 1.78, 1.4365), 0.1865)
clad((-15, 1.62, ALTO + 0.03), (-1.9, 1.62, ALTO + 0.03), 0.16)
elbow((-1.5, 1.62, ALTO + 0.03), X, -Z, 0.40, 0.16)
clad((-1.5, 1.62, ALTO - 0.37), (-1.5, 1.62, 1.62), 0.16)

# ------------------------------------------------------------------ estrutura
warm = lambda p: 0.20 * np.exp(-np.hypot(p[:, 1], np.maximum(1.2 - p[:, 2], 0)) / 0.10)
for x in (-12.0, -9.0, -6.0, -3.0, 0.0, 3.0, 6.0, 9.0):
    i_beam((x, -0.5, 1.1), (x, 2.75, 1.1), Z, t=warm if NU_DE < x < NU_ATE else 0.0, step=0.16)
    i_beam((x, -0.3, 0.0), (x, -0.3, 1.0), X, h=0.15, b=0.13, step=0.2)
    i_beam((x, 2.62, 0.0), (x, 2.62, 4.35), X, h=0.2, b=0.16, step=0.32)
    i_beam((x, 0.35, 3.3), (x, 2.52, 3.3), Z, h=0.16, b=0.11, step=0.3)
    box((x, -0.3, 0.01), (0.3, 0.3, 0.02), ESTRUTURA, cuts=(2, 2, 1))
    box((x, 2.62, 0.01), (0.36, 0.36, 0.02), ESTRUTURA, cuts=(2, 2, 1))
    shoe(x, 0.0, LINHA_Z, R_TUBO, NU_DE < x < NU_ATE)
    for y, z, r, until in ((0.62, 1.384, 0.084, -0.35), (1.09, 1.357, 0.057, 0.62), (1.78, 1.4365, 0.1365, 99)):
        if x < until:
            shoe(x, y, z, r, False)
i_beam((-12, 2.62, 4.25), (9, 2.62, 4.25), Z, h=0.16, b=0.11, step=0.6)
i_beam((-12, 2.62, 2.35), (9, 2.62, 2.35), Z, h=0.14, b=0.1, step=0.6)

# guarda-corpo
for z in (1.1, 0.58):
    revolve([[(s, 0.021) for s in np.linspace(0, 13.5, 28)]], (-3.75, 3.75, z), (1, 0, 0), 12, AMARELO)
for x in np.arange(-3.75, 9.8, 1.5):
    revolve([[(s, 0.021) for s in (0, 0.3, 0.58, 0.84, 1.1)]], (x, 3.75, 0), (0, 0, 1), 12, AMARELO)
box((3.0, 3.75, 0.09), (13.5, 0.006, 0.14), AMARELO, cuts=(27, 1, 1))

# ------------------------------------------------------------------ vaso com tampo em pétalas
VC = np.array([-5.3, 6.3, 2.45])
VR, PETALAS = 1.5, 40
clad(VC + [-7.5, 0, 0], VC, VR, 72, 0.6, VASO)
ang = np.linspace(0, TAU, PETALAS * 2 + 1)
prof = np.linspace(0, math.pi / 2, 13)
prof = prof[prof < math.radians(77)]
prof = np.append(prof, math.radians(77))
head_r, head_x = VR * np.cos(prof), VR * 0.52 * np.sin(prof)
nr, nx = np.cos(prof) / VR, np.sin(prof) / (VR * 0.52)
circ = np.stack([np.zeros_like(ang), np.cos(ang), np.sin(ang)], 1)
p = VC + head_x[:, None, None] * X + head_r[:, None, None] * circ[None]
n = nx[:, None, None] * X + nr[:, None, None] * circ[None]
uv = np.stack(np.broadcast_arrays((ang / TAU * PETALAS)[None], np.linspace(0.25, 0.75, len(prof))[:, None]), -1)
M.add(p, n, grid_faces(len(prof), len(ang)), VASO, uv)
disc = VC + X * head_x[-1]
revolve([[(0, head_r[-1] + 0.02), (0.012, head_r[-1] + 0.018)], [(0.012, head_r[-1] + 0.018), (0.034, 0.18), (0.04, 0.0)]], disc, X, 60, VASO, u=lambda x: 0.5)
for x in (-7.2, -11.0):
    box((x, VC[1], 0.5), (0.35, 2.1, 1.0), ESTRUTURA, cuts=(1, 5, 4))
revolve([[(0, 0.14), (0.42, 0.14)], [(0.42, 0.2), (0.46, 0.2)], [(0.42, 0.14), (0.42, 0.2)], [(0.46, 0.2), (0.46, 0.0)]],
        VC + [0.40, -0.75, -0.55], (1, 0, 0), 28, ESTRUTURA)

# tanques ao fundo, perdidos na névoa
for c, r, h in (((-13, 14.5, 0), 3.6, 8.5), ((-2.5, 17, 0), 3.0, 7.0)):
    revolve([[(z, r) for z in np.linspace(0, h, 10)], [(h, r), (h + 0.5, r * 0.55), (h + 0.75, 0)]], c, Z, 64, VASO, u=lambda x: x / 1.2)


# ------------------------------------------------------------------ piso
def lattice(lo, hi, dense_lo, dense_hi, fine, coarse):
    a = np.arange(dense_lo, dense_hi + 1e-6, fine)
    left = dense_lo - np.cumsum(np.geomspace(coarse * 0.5, coarse * 2.5, 9))
    right = dense_hi + np.cumsum(np.geomspace(coarse * 0.5, coarse * 2.5, 9))
    return np.unique(np.concatenate([[lo], left[left > lo], a, right[right < hi], [hi]]))


gx = lattice(-34, 26, -12.6, 9.6, 0.36, 1.2)
gy = lattice(-14, 32, -1.6, 4.4, 0.24, 1.0)
px, py = np.meshgrid(gx, gy, indexing='ij')
M.add(np.stack([px, py, np.zeros_like(px)], -1), np.broadcast_to(Z, (*px.shape, 3)), grid_faces(len(gx), len(gy)), PISO)

P, N, UV, T, MAT, F = M.close()
print(f'LINHA {len(P)} vértices · {len(F)} triângulos')

# ------------------------------------------------------------------ Blender: uma malha, dois bakes
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
me = bpy.data.meshes.new('Linha')
me.from_pydata(P.tolist(), [], F.tolist())
me.update()
obj = bpy.data.objects.new('Linha', me)
scene.collection.objects.link(obj)

matte = bpy.data.materials.new('Fosco')
matte.use_nodes = True
matte.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.55, 0.55, 0.55, 1)
matte.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1
glow = bpy.data.materials.new('Quente')
glow.use_nodes = True
bsdf = glow.node_tree.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (0.3, 0.3, 0.3, 1)
bsdf.inputs['Emission Color'].default_value = (1, 1, 1, 1)
bsdf.inputs['Emission Strength'].default_value = 0
me.materials.append(matte)
me.materials.append(glow)
hot_face = ((MAT[F] == ACO) & (T[F] > 0.7)).all(axis=1)
me.polygons.foreach_set('material_index', hot_face.astype(np.int32))
me.polygons.foreach_set('use_smooth', np.ones(len(F), dtype=bool))
me.normals_split_custom_set_from_vertices(N.tolist())

scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'OPTIX'
    scene.cycles.device = 'GPU'
except Exception as e:  # sem placa compatível: segue na CPU
    print('GPU indisponível:', e)
scene.cycles.samples = 768
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 3
scene.render.bake.target = 'VERTEX_COLORS'
scene.render.bake.use_pass_color = False
bpy.context.view_layer.objects.active = obj
obj.select_set(True)

world = bpy.data.worlds.new('Mundo')
scene.world = world
world.use_nodes = True
sky = world.node_tree.nodes['Background']
sun = bpy.data.lights.new('Sol', 'SUN')
sun.angle = math.radians(9)
sun_obj = bpy.data.objects.new('Sol', sun)
scene.collection.objects.link(sun_obj)
sun_obj.rotation_euler = (math.radians(38), math.radians(16), math.radians(-18))


def bake(name):
    attr = me.color_attributes.new(name, 'FLOAT_COLOR', 'POINT')
    me.color_attributes.active_color = attr
    t0 = time.time()
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
    data = np.empty(len(P) * 4, dtype=np.float32)
    me.color_attributes[name].data.foreach_get('color', data)
    value = data.reshape(-1, 4)[:, :3].mean(axis=1)
    print(f'BAKE {name}: {time.time() - t0:.1f}s · p50 {np.percentile(value, 50):.3f} p95 {np.percentile(value, 95):.3f} max {value.max():.3f}')
    return value


sky.inputs['Color'].default_value = (1, 1, 1, 1)
sky.inputs['Strength'].default_value = 0.72
sun.energy = 1.5
luz = bake('luz')

sky.inputs['Strength'].default_value = 0
sun.energy = 0
bsdf.inputs['Emission Strength'].default_value = 1
calor = bake('calor')

# O piso é o próprio fundo da página: normaliza pelo piso livre, longe de tudo
free = (MAT == PISO) & (np.abs(P[:, 0]) < 22) & (P[:, 1] < -5)
luz = np.clip(luz / np.median(luz[free]) * 0.8, 0, 1)
calor = np.clip(calor / np.percentile(calor[~((MAT == ACO) & (T > 0.7))], 99.6), 0, 1)

if SAVE_BLEND:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_suffix('.blend')))

# ------------------------------------------------------------------ binário
#   'BRL1' · uint32 vértices · uint32 índices · float32×3 mínimo · float32×3 tamanho
#   depois, um canal por vez, em delta e com os bytes altos separados dos baixos:
#   é isso que faz o gzip reduzir a malha a uma fração do tamanho
lo, size = P.min(axis=0), np.ptp(P, axis=0)
qp = np.round((P - lo) / size * 65535).astype(np.int64)


def octahedral(n):
    n = n / np.abs(n).sum(axis=1, keepdims=True)
    x, y = n[:, 0].copy(), n[:, 1].copy()
    under = n[:, 2] < 0
    sx, sy = np.where(x >= 0, 1.0, -1.0), np.where(y >= 0, 1.0, -1.0)
    x2, y2 = (1 - np.abs(y)) * sx, (1 - np.abs(x)) * sy
    x[under], y[under] = x2[under], y2[under]
    return np.round((np.stack([x, y], 1) * 0.5 + 0.5) * 65535).astype(np.int64)


def split(v):
    """Delta módulo 65536: a soma acumulada em uint16 reconstrói sem perda."""
    d = np.diff(v, prepend=0) & 0xFFFF
    s = np.where(d >= 32768, d - 65536, d)
    z = np.where(s >= 0, s * 2, -s * 2 - 1).astype(np.uint16)
    return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()


def bytes8(v):
    return (np.diff(v, prepend=0) & 255).astype(np.uint8).tobytes()


assert len(P) < 65536, 'passou de 65.535 vértices: os índices do site são de 16 bits'
oc = octahedral(N)  # 16 bits: com 8, o reflexo do alumínio fica facetado
body = b''.join([
    *(split(qp[:, i]) for i in range(3)),
    *(split(oc[:, i]) for i in range(2)),
    split(np.round((UV[:, 0] + 20) * 800).astype(np.int64)), split(np.round(UV[:, 1] * 60000).astype(np.int64)),
    bytes8(np.round(np.sqrt(luz) * 255).astype(np.int64)),
    bytes8(np.round(np.sqrt(calor) * 255).astype(np.int64)),
    bytes8(np.round(np.clip(T, 0, 1) * 255).astype(np.int64)),
    bytes8(MAT.astype(np.int64)),
    split(F.ravel()),
])
head = b'BRL1' + struct.pack('<II6f', len(P), F.size, *lo, *size)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_bytes(gzip.compress(head + body, 9, mtime=0))
print(f'SAIDA {OUT} · {len(head + body) / 1024:.0f} KB → {OUT.stat().st_size / 1024:.0f} KB')
