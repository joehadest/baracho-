"""Amostras dos seis serviços, à luz do dia, com fundo transparente.

blender -b --factory-startup -P blender/amostras.py -- .temp/amostras [--test] [termico acustico protecao alpinismo pintura solda]
Depois: node scripts/amostras.mjs (recorta, converte e grava em public/images/servicos)

Tubo, perfil e mosquetão são os modelos de estudio.py; aqui eles ganham outra luz.
Modelos ilustrativos, sem dimensões ou especificações de fabricação.
"""
import math
import sys
from math import cos, pi, radians, sin
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.append(str(Path(__file__).resolve().parent))
import estudio as e  # noqa: E402

CAMERA, MIRA = (-6.4, -7.2, 3.4), (.1, 0, 0)


def malha(nome, pontos, faces, mat, suave=True):
    m = bpy.data.meshes.new(nome)
    m.from_pydata(pontos, [], faces)
    if suave:
        for f in m.polygons:
            f.use_smooth = True
    o = bpy.data.objects.new(nome, m)
    bpy.context.scene.collection.objects.link(o)
    m.materials.append(mat)
    return o


def nos(mat):
    n = mat.node_tree
    return n.nodes, n.links.new, next(x for x in n.nodes if x.type == 'BSDF_PRINCIPLED')


def luz_do_dia(cena, brilho=1.0, sombra=-1.34, exposicao=-.28):
    """Céu claro, horizonte escuro e piso claro: o que o metal da página reflete."""
    for o in [o for o in cena.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o)
    mundo = cena.world
    mundo.use_nodes = True
    n, liga = mundo.node_tree.nodes, mundo.node_tree.links.new
    fundo = next(x for x in n if x.type == 'BACKGROUND')
    coord, xyz, rampa = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeValToRGB')
    soma = n.new('ShaderNodeMath')
    soma.operation, soma.inputs[1].default_value = 'MULTIPLY_ADD', .5
    soma.inputs[2].default_value = .5
    liga(coord.outputs['Generated'], xyz.inputs[0])
    liga(xyz.outputs['Z'], soma.inputs[0])
    liga(soma.outputs[0], rampa.inputs[0])
    tons = [(0, .62), (.36, .74), (.47, .20), (.505, .05), (.535, .30), (.60, .98), (.78, .80), (1, .42)]
    el = rampa.color_ramp.elements
    while len(el) < len(tons):
        el.new(.5)
    for x, (pos, v) in zip(el, tons):
        x.position, x.color = pos, (v * .96, v * .985, v * 1.03, 1)
    liga(rampa.outputs[0], fundo.inputs['Color'])
    fundo.inputs['Strength'].default_value = .78 * brilho

    alvo = Vector(MIRA)

    def area(pos, energia, w, h, cor=(1, .97, .92)):
        d = bpy.data.lights.new('Luz', 'AREA')
        d.energy, d.shape, d.size, d.size_y, d.color = energia * brilho, 'RECTANGLE', w, h, cor
        o = bpy.data.objects.new('Luz', d)
        cena.collection.objects.link(o)
        o.location = pos
        o.rotation_euler = (alvo - o.location).to_track_quat('-Z', 'Y').to_euler()

    area((-3.4, -3.6, 6.2), 620, 2.6, 2.6)
    area((-7, -1.5, 1.2), 170, .7, 4.5, (.93, .96, 1))
    area((2.5, -6, .4), 120, 7, .5, (1, 1, 1))

    # só a sombra do piso entra na imagem
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, sombra))
    piso = bpy.context.object
    piso.is_shadow_catcher = True
    cena.view_settings.view_transform = 'Khronos PBR Neutral'  # o AgX lava o amarelo e o vermelho
    cena.view_settings.look = 'None'
    cena.view_settings.exposure = exposicao
    cena.cycles.samples = 24 if e.preview else 200
    r = cena.render
    r.resolution_x, r.resolution_y = (700, 560) if e.preview else (1700, 1360)


def acustico():
    cena = e.studio(CAMERA, MIRA, -8, 70)
    galv = e.material('Galvanizado', 'cfd4d8', .92, .33, texture=((7, 7, 7), .0003, 'b3b9bf'))
    la = e.material('Lã de vidro', 'e0b64f', 0, .95, texture=((38, 74, 74), .06, '8a5f1c'))
    escuro = e.material('Fundo dos furos', '3a2a12', 0, .9)
    a = 1.12
    e.box('Costas', (2.2, .47, 0), (7.9, .035, 2 * a), galv, .006)
    e.box('Lã', (2.35, .22, 0), (7.4, .45, 2 * a - .1), la, .03)
    e.box('Véu', (2.8, -.012, 0), (6.6, .012, 2 * a - .12), escuro, 0)
    for s in (-1, 1):  # perfis U em cima e embaixo
        e.box('Perfil', (2.75, .2, s * (a - .012)), (6.8, .56, .03), galv, .006)
        e.box('Aba', (2.75, -.072, s * (a - .075)), (6.8, .03, .15), galv, .006)
    # chapa perfurada: furos alternados, malha de verdade
    passo, raio, lados = .118, .037, 20
    x0, linhas, colunas = -.42, 20, 50
    dz = passo * .866
    z0 = -linhas * dz / 2
    pts, fs = [], []
    for i in range(linhas):
        for j in range(colunas):
            cx, cz = x0 + (j + .5 + (i % 2) * .5) * passo, z0 + (i + .5) * dz
            b = len(pts)
            for k in range(lados):
                t = (k + .5) / lados * 2 * pi
                c, s = cos(t), sin(t)
                m = max(abs(c), abs(s))
                pts.append((cx + c / m * passo / 2, 0, cz + s / m * dz / 2))
                pts.append((cx + c * raio, 0, cz + s * raio))
            for k in range(lados):
                q, w = b + 2 * k, b + 2 * ((k + 1) % lados)
                fs.append((q, w, w + 1, q + 1))
    chapa = malha('Chapa perfurada', pts, fs, galv, False)
    chapa.location.y = -.085
    m = chapa.modifiers.new('Espessura', 'SOLIDIFY')
    m.thickness, m.offset = .016, 0
    e.box('Borda', (x0 - .012, -.085, 0), (.15, .017, 2 * a - .2), galv, .004)
    for i in range(12):
        for s in (-1, 1):
            e.cylinder('Rebite', (-.36 + i * .52, -.092, s * (a - .075)), .024, .02, e.chrome, 24, .006, (0, 1, 0))
    return cena


def pintura():
    cena = e.studio(CAMERA, MIRA, -8, 68)
    ferrugem = e.material('Aço enferrujado', '8a4522', .1, .9, texture=((19, 19, 19), .02, '4a2212'))
    jateado = e.material('Aço jateado', 'b9bcc0', .75, .62, texture=((150, 150, 150), .006, '9a9da1'))
    primario = e.material('Fundo', '8e2f22', 0, .7, texture=((90, 90, 90), .001, '7f281c'))
    meio = e.material('Intermediário', 'b7bcc0', 0, .5, texture=((70, 70, 70), .0008, 'aeb4b8'))
    final = e.material('Acabamento', 'ffb800', 0, .2, .35, texture=((26, 26, 26), .0010, 'fdb200'))
    arco, d, y, z = (84, 214), .06, .5, -.32
    r = 1.36
    for nome, x, fim, s, mat in (('Ferrugem', -2.0, -1.12, 0, ferrugem), ('Jato', -1.12, 6, -.002, jateado), ('Fundo', -.42, 6, .006, primario),
                                 ('Intermediário', .36, 6, .014, meio), ('Acabamento', 1.16, 6, .024, final)):
        e.sleeve(nome, x, fim, r - d, r + s, mat, .005, (y, z), 200, arco)
    return cena


def solda():
    cena = e.studio(CAMERA, MIRA, -8, 70)
    inox = e.material('Inox', 'cfd2d6', 1, .24, texture=((170, 10, 10), .0009, 'aeb2b7'))
    onde = .12
    n, liga, sh = nos(inox)
    coord, xyz = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ')
    liga(coord.outputs['Object'], xyz.inputs[0])
    ruido = n.new('ShaderNodeTexNoise')
    ruido.inputs['Scale'].default_value = 3.2
    liga(coord.outputs['Object'], ruido.inputs[0])

    def conta(op, a, b):
        m = n.new('ShaderNodeMath')
        m.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                m.inputs[i].default_value = v
            elif v is not None:
                liga(v, m.inputs[i])
        return m.outputs[0]

    dist = conta('ABSOLUTE', conta('SUBTRACT', xyz.outputs['X'], onde), None)
    dist = conta('ADD', dist, conta('MULTIPLY', conta('SUBTRACT', ruido.outputs[0], .5), .13))
    # cores de revenido: o calor da solda fica desenhado no inox
    rampa = n.new('ShaderNodeValToRGB')
    tons = [(0, '5c6067'), (.11, '6d7683'), (.17, '2f62b0'), (.235, '5a3f9e'), (.29, 'a33c74'), (.345, 'c7772f'), (.41, 'd9b25a'), (.52, 'd6cfb8'), (.66, 'cfd2d6')]
    el = rampa.color_ramp.elements
    while len(el) < len(tons):
        el.new(.5)
    for x, (p, c) in zip(el, tons):
        x.position, x.color = p, e.color(c)
    liga(dist, rampa.inputs[0])
    liga(rampa.outputs[0], sh.inputs['Base Color'])

    def giro(nome, perfil, mat, lados=220):
        pts = [(x, r * cos(2 * pi * j / lados), r * sin(2 * pi * j / lados)) for x, r in perfil for j in range(lados)]
        k = len(perfil)
        fs = [(a * lados + j, a * lados + (j + 1) % lados, ((a + 1) % k) * lados + (j + 1) % lados, ((a + 1) % k) * lados + j) for a in range(k) for j in range(lados)]
        o = malha(nome, pts, fs, mat)
        b = o.modifiers.new('Arestas', 'BEVEL')
        b.width, b.segments, b.limit_method, b.angle_limit = .008, 3, 'ANGLE', radians(20)
        o.modifiers.new('Normais', 'WEIGHTED_NORMAL')
        return o

    usinado = e.material('Chanfro', 'd9dbde', 1, .2, texture=((20, 300, 300), .001, 'b4b8bd'))
    ri, ro = .86, 1.06
    giro('Tubo da frente', [(-1.62, ri), (-1.62, ri + .035), (-1.44, ro), (onde - .012, ro), (onde - .012, ri)], inox)
    giro('Chanfro', [(-1.6205, ri + .001), (-1.6205, ri + .036), (-1.4405, ro + .0008), (-1.41, ro - .02), (-1.55, ri + .001)], usinado)
    giro('Tubo de trás', [(onde + .012, ri), (onde + .012, ro), (6, ro), (6, ri)], inox)
    # cordão: escamas que se sobrepõem, como numa solda TIG
    voltas, secao = 3000, 26
    escamas = 118
    pts, fs = [], []
    for j in range(voltas):
        t = j / voltas
        for k in range(secao):
            u = k / (secao - 1) * 2 - 1
            f = (t * escamas - .55 * (1 - u * u)) % 1
            onda = (1 - f) ** 1.6 * .017 + .004 * sin(t * 2 * pi * 9)
            larg = .098 + .006 * sin(t * escamas * 2 * pi) + .004 * sin(t * 2 * pi * 23)
            h = max(1 - u * u, 0) ** .55 * (.036 + onda) - .006
            a = 2 * pi * t
            pts.append((onde + u * larg, (ro + h) * cos(a), (ro + h) * sin(a)))
    for j in range(voltas):
        q = (j + 1) % voltas
        fs += [(j * secao + k, j * secao + k + 1, q * secao + k + 1, q * secao + k) for k in range(secao - 1)]
    malha('Cordão', pts, fs, e.material('Cordão', 'b4b6bb', 1, .27, texture=((60, 60, 60), .0012, '8b8e95')))
    return cena


def termico():
    return e.tubo()


def protecao():
    return e.perfil()


def alpinismo():
    return e.mosquetao()


SOMBRA = {'alpinismo': -1.5, 'pintura': -1.45, 'protecao': -1.3, 'solda': -1.3, 'acustico': -1.34, 'termico': -1.3}
for nome in e.models or list(SOMBRA):
    cena = globals()[nome]()
    luz_do_dia(cena, sombra=SOMBRA[nome])
    cena.render.filepath = str(e.dest / f'{nome}.png')
    bpy.ops.render.render(write_still=True)
