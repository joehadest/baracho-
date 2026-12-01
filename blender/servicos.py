# Imagens estáticas (4:5) dos serviços sem foto real, no estilo da seção Anatomia.
#
#   blender --background --factory-startup --python blender/servicos.py -- <saida_dir> [--test]
#
# Gera: protecao-passiva.png (viga metálica com pintura intumescente) e
#       isolamento-acustico.png (duto em corte com manta acústica e chapa perfurada)
import bpy
import bmesh
import math
import sys

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = (argv[0] if argv else '//servicos').rstrip('/\\')
TEST = '--test' in argv


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], 1.0)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def mat(name, color, metallic=0.0, rough=0.5, aniso=0.0, bump=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(color)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    if aniso:
        b.inputs['Anisotropic'].default_value = aniso
    if bump:
        scale, strength = bump
        tex = nt.nodes.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value = scale
        tex.inputs['Detail'].default_value = 10.0
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = strength
        nt.links.new(tex.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def box(name, size, loc, material, bevel=0.004, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width, b.segments = bevel, 2
    o.data.materials.append(material)
    if parent:
        o.parent = parent
    return o


def studio(scene, focus_loc=(0, 0, 0), cam_loc=(2.2, -4.6, 2.0), lens=58):
    """Mesmo estúdio da Anatomia: fundo transparente, chave quente, recorte vermelho."""
    focus = bpy.data.objects.new('Foco', None)
    scene.collection.objects.link(focus)
    focus.location = focus_loc
    cd = bpy.data.cameras.new('Camera')
    cd.lens = lens
    cd.dof.use_dof = True
    cd.dof.focus_object = focus
    cd.dof.aperture_fstop = 5.6
    cam = bpy.data.objects.new('Camera', cd)
    scene.collection.objects.link(cam)
    cam.location = cam_loc
    t = cam.constraints.new('TRACK_TO')
    t.target, t.track_axis, t.up_axis = focus, 'TRACK_NEGATIVE_Z', 'UP_Y'
    scene.camera = cam

    w = bpy.data.worlds.new('Estudio')
    scene.world = w
    w.use_nodes = True
    wn, wl = w.node_tree.nodes, w.node_tree.links
    tc = wn.new('ShaderNodeTexCoord')
    sep = wn.new('ShaderNodeSeparateXYZ')
    wl.new(tc.outputs['Generated'], sep.inputs['Vector'])
    ramp = wn.new('ShaderNodeValToRGB')
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.38, (0.01, 0.01, 0.012, 1)
    e[1].position, e[1].color = 0.7, (0.01, 0.01, 0.012, 1)
    e.new(0.52).color = (0.9, 0.92, 1.0, 1)
    wl.new(sep.outputs['Z'], ramp.inputs['Fac'])
    wl.new(ramp.outputs['Color'], wn['Background'].inputs['Color'])
    wn['Background'].inputs['Strength'].default_value = 2.2

    def area(name, energy, color, size, loc, size_y=None):
        d = bpy.data.lights.new(name, 'AREA')
        d.energy, d.color, d.shape, d.size, d.size_y = energy, color[:3], 'RECTANGLE', size, size_y or size
        o = bpy.data.objects.new(name, d)
        scene.collection.objects.link(o)
        o.location = loc
        c = o.constraints.new('TRACK_TO')
        c.target, c.track_axis, c.up_axis = focus, 'TRACK_NEGATIVE_Z', 'UP_Y'

    area('Chave', 900, srgb('#fff4e8'), 3.0, (-3.0, -3.0, 4.0), 1.2)
    area('Recorte_Vermelho', 520, srgb('#ff2a2f'), 2.5, (3.2, 3.0, 1.4), 0.6)
    area('Topo_Frio', 350, srgb('#cfe0ff'), 5.0, (0.5, 1.5, 5.0), 0.4)
    area('Softbox', 1400, srgb('#ffffff'), 8.0, (0.5, -3.8, 3.4), 3.0)

    r = scene.render
    r.engine = 'CYCLES'
    r.resolution_x, r.resolution_y = 1000, 1250
    r.resolution_percentage = 50 if TEST else 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Punchy'
    scene.view_settings.exposure = -0.55
    cy = scene.cycles
    cy.samples = 32 if TEST else 192
    cy.use_denoising = True
    cy.denoiser = 'OPTIX'
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'OPTIX'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == 'OPTIX'
        cy.device = 'GPU'
    except Exception as ex:
        print('GPU indisponível:', ex)


def render(scene, name):
    scene.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)


# =========================================================== 1) Proteção passiva
scene = reset()
steel = mat('Aco', '#3a3b40', metallic=1.0, rough=0.35, bump=(60, 0.05))
coat = mat('Intumescente', '#6c6e6a', rough=0.8, bump=(28, 1.0))  # textura casca de laranja
primer = mat('PrimerVermelho', '#8f1014', rough=0.55, bump=(40, 0.08))
rig = bpy.data.objects.new('Rig', None)
scene.collection.objects.link(rig)

L, H, B, TW, TF = 3.0, 0.42, 0.26, 0.022, 0.032  # perfil I (comprimento, altura, mesa, alma, mesa)


def profile(prefix, x0, length, material, grow=0.0):
    """Perfil I ao longo de X; `grow` engrossa (camada de pintura por cima do aço)."""
    g = grow
    xc = x0 + length / 2
    box(f'{prefix}_alma', (length, TW + 2 * g, H - 2 * TF), (xc, 0, 0), material, parent=rig)
    box(f'{prefix}_mesa_sup', (length, B + 2 * g, TF + 2 * g), (xc, 0, H / 2 - TF / 2), material, parent=rig)
    box(f'{prefix}_mesa_inf', (length, B + 2 * g, TF + 2 * g), (xc, 0, -H / 2 + TF / 2), material, parent=rig)


# aço nu → faixa de primer → pintura intumescente (camada grossa) na maior parte
profile('Aco', -L / 2, 0.55, steel)
profile('Primer', -L / 2 + 0.55, 0.35, primer, grow=0.002)
profile('Revest', -L / 2 + 0.9, L - 0.9, coat, grow=0.012)
# chapa de ligação com parafusos na ponta nua
plate = box('Chapa', (0.03, B + 0.12, H + 0.12), (-L / 2 - 0.015, 0, 0), steel, bevel=0.006, parent=rig)
for i, (y, z) in enumerate([(-0.11, 0.16), (0.11, 0.16), (-0.11, -0.16), (0.11, -0.16)]):
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.022, depth=0.05, location=(-L / 2 - 0.04, y, z), rotation=(0, math.pi / 2, 0))
    bolt = bpy.context.active_object
    bolt.data.materials.append(steel)
    bolt.parent = rig
rig.rotation_euler = (math.radians(12), math.radians(-52), math.radians(-40))
studio(scene, focus_loc=(0.0, 0, 0.0), cam_loc=(1.2, -4.0, 1.4), lens=52)
render(scene, 'protecao-passiva')

# =========================================================== 2) Isolamento acústico
scene = reset()
galv = mat('Galvanizado', '#c4c8ce', metallic=1.0, rough=0.26, aniso=0.4, bump=(300, 0.02))
wool = mat('MantaAcustica', '#2c2c30', rough=1.0, bump=(45, 0.9))  # espuma/manta acústica escura
# chapa perfurada: furos como pontos escuros num padrão regular (textura de ondas cruzadas)
perf = bpy.data.materials.new('ChapaPerfurada')
perf.use_nodes = True
nt = perf.node_tree
b = nt.nodes['Principled BSDF']
b.inputs['Metallic'].default_value = 1.0
b.inputs['Roughness'].default_value = 0.3
coord = nt.nodes.new('ShaderNodeTexCoord')
mp = nt.nodes.new('ShaderNodeMapping')
mp.inputs['Scale'].default_value = (14, 14, 14)
nt.links.new(coord.outputs['Object'], mp.inputs['Vector'])
vor = nt.nodes.new('ShaderNodeTexVoronoi')
vor.inputs['Randomness'].default_value = 0.0
nt.links.new(mp.outputs['Vector'], vor.inputs['Vector'])
ramp = nt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.25, (0.01, 0.01, 0.01, 1)
ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.28, srgb('#c9cdd3')
nt.links.new(vor.outputs['Distance'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])

rig = bpy.data.objects.new('Rig', None)
scene.collection.objects.link(rig)
DL, W2, H2, T = 3.0, 0.9, 0.62, 0.012  # duto: comprimento, largura, altura, chapa
LIN = 0.07  # espessura da manta


def duct_walls(prefix, w, h, t, material, x0, length, open_top=False):
    xc = x0 + length / 2
    box(f'{prefix}_base', (length, w, t), (xc, 0, -h / 2), material, bevel=0.002, parent=rig)
    box(f'{prefix}_esq', (length, t, h), (xc, -w / 2, 0), material, bevel=0.002, parent=rig)
    box(f'{prefix}_dir', (length, t, h), (xc, w / 2, 0), material, bevel=0.002, parent=rig)
    if not open_top:
        box(f'{prefix}_topo', (length, w, t), (xc, 0, h / 2), material, bevel=0.002, parent=rig)


# trecho fechado (galvanizado) + trecho em corte sem tampa, mostrando manta e chapa perfurada
duct_walls('Fechado', W2, H2, T, galv, -DL / 2, 1.1)
duct_walls('Corte', W2, H2, T, galv, -DL / 2 + 1.1, DL - 1.1, open_top=True)
duct_walls('Manta', W2 - 2 * LIN, H2 - 2 * LIN, LIN, wool, -DL / 2 + 1.1, DL - 1.1, open_top=True)
duct_walls('Perfurada', W2 - 4 * LIN + 0.02, H2 - 4 * LIN + 0.02, 0.006, perf, -DL / 2 + 1.3, DL - 1.3, open_top=True)
# flange de junção (anel vermelho da marca)
for k, x in enumerate((-DL / 2 + 1.1,)):
    box(f'Flange_{k}', (0.04, W2 + 0.06, H2 + 0.06), (x, 0, 0), mat('FlangeAco', '#2a2b30', metallic=1.0, rough=0.4), bevel=0.004, parent=rig)
rig.rotation_euler = (math.radians(10), math.radians(-30), math.radians(-42))
studio(scene, focus_loc=(0.15, 0, 0), cam_loc=(1.3, -3.9, 2.4), lens=56)
render(scene, 'isolamento-acustico')
