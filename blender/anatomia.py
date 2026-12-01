# Cena 3D "Anatomia do isolamento térmico" — gera a sequência de quadros do site.
#
#   blender --background --factory-startup --python blender/anatomia.py -- <saida_dir> [--test] [--frames a-b]
#
# Tubo de aço com flange → calhas de isolante (lã mineral) se fecham → cintas →
# revestimento de alumínio envolve tudo. Fundo transparente (o site aplica a cor).
import bpy
import bmesh
import math
import sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else '//frames/'
TEST = '--test' in argv
CHECK = '--check' in argv  # só mede o enquadramento, sem renderizar nem salvar
FRAMES = None
if '--frames' in argv:
    a, b = argv[argv.index('--frames') + 1].split('-')
    FRAMES = (int(a), int(b))

FPS = 24
END = 144
RES = 1200

# ---------------------------------------------------------------- cena limpa
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, END
scene.render.fps = FPS


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*lin, 1.0)


# ---------------------------------------------------------------- geometria
def shell(name, r_in, r_out, length, a0=0.0, a1=360.0, seg=96, x0=None):
    """Casca cilíndrica (anel ou setor) ao longo do eixo X, fechada e com normais suaves."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    full = abs(a1 - a0) >= 360
    n = seg if full else max(8, int(seg * abs(a1 - a0) / 360)) + 1
    xa = -length / 2 if x0 is None else x0
    xb = xa + length
    rings = []
    for x in (xa, xb):
        inner, outer = [], []
        for i in range(n):
            t = math.radians(a0 + (a1 - a0) * i / (seg if full else n - 1))
            outer.append(bm.verts.new((x, r_out * math.cos(t), r_out * math.sin(t))))
            inner.append(bm.verts.new((x, r_in * math.cos(t), r_in * math.sin(t))))
        rings.append((inner, outer))
    (ia, oa), (ib, ob) = rings
    rng = range(n) if full else range(n - 1)
    curved = []
    for i in rng:
        j = (i + 1) % n
        curved.append(bm.faces.new((oa[i], oa[j], ob[j], ob[i])))  # externa
        curved.append(bm.faces.new((ia[j], ia[i], ib[i], ib[j])))  # interna
        bm.faces.new((ia[i], ia[j], oa[j], oa[i]))  # topo A
        bm.faces.new((ob[i], ob[j], ib[j], ib[i]))  # topo B
    if not full:  # tampas laterais do setor
        bm.faces.new((ia[0], oa[0], ob[0], ib[0]))
        bm.faces.new((oa[-1], ia[-1], ib[-1], ob[-1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in curved:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    ob_ = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob_)
    bev = ob_.modifiers.new('bevel', 'BEVEL')
    bev.width, bev.segments, bev.limit_method = min(0.004, (r_out - r_in) / 3), 2, 'ANGLE'
    return ob_


def cylinder(name, r, depth, loc, rot=(0, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    bpy.ops.object.shade_smooth()
    return o


# ---------------------------------------------------------------- materiais
def principled(name, color, metallic=0.0, rough=0.5, aniso=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(color)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    if aniso:
        b.inputs['Anisotropic'].default_value = aniso
    if coat:
        b.inputs['Coat Weight'].default_value = coat
    return m


def add_bump(mat, scale, strength, kind='NOISE', detail=8.0):
    nt = mat.node_tree
    b = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexNoise' if kind == 'NOISE' else 'ShaderNodeTexWave')
    tex.inputs['Scale'].default_value = scale
    if kind == 'NOISE':
        tex.inputs['Detail'].default_value = detail
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    nt.links.new(tex.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return tex


steel = principled('Aco', '#7a7d85', metallic=1.0, rough=0.3)
add_bump(steel, 60, 0.05)
steel_dark = principled('AcoEscuro', '#232327', metallic=1.0, rough=0.5)

wool = principled('LaMineral', '#b8923f', metallic=0.0, rough=1.0)
wool.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = 0.35
wool.node_tree.nodes['Principled BSDF'].inputs['Sheen Roughness'].default_value = 0.6
# fibras: ruído alongado no eixo X + variação de cor
nt = wool.node_tree
coord = nt.nodes.new('ShaderNodeTexCoord')
mapn = nt.nodes.new('ShaderNodeMapping')
mapn.inputs['Scale'].default_value = (26.0, 26.0, 26.0)  # pontilhado sem direção (lã de rocha)
nt.links.new(coord.outputs['Object'], mapn.inputs['Vector'])
noise = nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 3.0
noise.inputs['Detail'].default_value = 15.0
noise.inputs['Roughness'].default_value = 0.7
nt.links.new(mapn.outputs['Vector'], noise.inputs['Vector'])
ramp = nt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color = srgb('#6b5a26')
ramp.color_ramp.elements[1].color = srgb('#c8a850')
ramp.color_ramp.elements[0].position = 0.3
ramp.color_ramp.elements[1].position = 0.75
nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
bump = nt.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = 1.0
bump.inputs['Distance'].default_value = 0.004
nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'], nt.nodes['Principled BSDF'].inputs['Normal'])

alu = principled('Aluminio', '#d6d9de', metallic=1.0, rough=0.22, aniso=0.6)
add_bump(alu, 900, 0.015)  # escovado fino
strap = principled('Cinta', '#e8eaee', metallic=1.0, rough=0.15)
brand = principled('Marca', '#e31e24', metallic=0.0, rough=0.35, coat=0.6)

# ---------------------------------------------------------------- peças
L = 3.2
pipe = shell('Tubo', 0.13, 0.15, L, seg=128)
pipe.data.materials.append(steel)

flange = shell('Flange', 0.15, 0.34, 0.06, seg=128, x0=-L / 2)
flange.data.materials.append(steel_dark)
for i in range(8):
    t = math.radians(22.5 + i * 45)
    for side, dx in (('a', -0.035), ('b', 0.095)):
        bolt = cylinder(f'Parafuso_{i}{side}', 0.022, 0.05, (-L / 2 + dx, 0.27 * math.cos(t), 0.27 * math.sin(t)), rot=(0, math.pi / 2, 0), verts=6)
        bolt.data.materials.append(steel_dark)
        bolt.parent = flange

INS_X0 = -L / 2 + 0.22
INS_L = L - 0.22
ins_top = shell('Isolante_Sup', 0.152, 0.275, INS_L, 0, 180, seg=128, x0=INS_X0)
ins_bot = shell('Isolante_Inf', 0.152, 0.275, INS_L, 180, 360, seg=128, x0=INS_X0)
for o in (ins_top, ins_bot):
    o.data.materials.append(wool)

JAC_X0 = INS_X0 + 0.05
JAC_L = INS_L - 0.05
jac_front = shell('Revestimento_A', 0.278, 0.284, JAC_L, -100, 95, seg=160, x0=JAC_X0)
jac_back = shell('Revestimento_B', 0.2785, 0.2845, JAC_L, 85, 265, seg=160, x0=JAC_X0)
for o in (jac_front, jac_back):
    o.data.materials.append(alu)

straps = []
for k, x in enumerate([INS_X0 + 0.35 + i * 0.62 for i in range(5)]):
    s = shell(f'Cinta_{k}', 0.2855, 0.291, 0.035, seg=128, x0=x)
    s.data.materials.append(strap)
    straps.append(s)

# anel vermelho da marca na ponta (detalhe "assinatura")
ring = shell('Anel_Marca', 0.284, 0.292, 0.03, seg=128, x0=INS_X0 + INS_L - 0.06)
ring.data.materials.append(brand)

# Tudo num "pai" girado na diagonal — o tubo atravessa o quadro
rig = bpy.data.objects.new('Rig', None)
scene.collection.objects.link(rig)
for o in [pipe, flange, ins_top, ins_bot, jac_front, jac_back, ring, *straps]:
    o.parent = rig
rig.rotation_euler = (math.radians(0), math.radians(-14), math.radians(-32))
rig.location = (0.0, 0, 0)

# ---------------------------------------------------------------- animação
def key(o, frame, **props):
    for p, v in props.items():
        setattr(o, p, v)
        o.keyframe_insert(p, frame=frame)


# Calhas: entram por cima/baixo (eixo Z local) e fecham — quadros 24 → 58
key(ins_top, 1, location=(0, 0, 3.6))
key(ins_top, 24, location=(0, 0, 3.6))
key(ins_top, 58, location=(0, 0, 0))
key(ins_bot, 1, location=(0, 0, -3.6))
key(ins_bot, 28, location=(0, 0, -3.6))
key(ins_bot, 60, location=(0, 0, 0))

# Revestimento: as duas metades chegam de frente e de trás e se fecham — 64 → 98
key(jac_front, 1, location=(0, -3.4, 2.8), rotation_euler=(math.radians(-50), 0, 0))
key(jac_front, 64, location=(0, -3.4, 2.8), rotation_euler=(math.radians(-50), 0, 0))
key(jac_front, 94, location=(0, 0, 0), rotation_euler=(0, 0, 0))
key(jac_back, 1, location=(0, 1.2, -4.2), rotation_euler=(math.radians(60), 0, 0))
key(jac_back, 70, location=(0, 1.2, -4.2), rotation_euler=(math.radians(60), 0, 0))
key(jac_back, 98, location=(0, 0, 0), rotation_euler=(0, 0, 0))

# Cintas: deslizam pelo tubo a partir da ponta, em cascata, por cima do alumínio — 100 → 130
for k, s in enumerate(straps):
    start = 100 + k * 4
    key(s, 1, location=(L + 2.4, 0, 0), scale=(1, 1.25, 1.25))
    key(s, start, location=(L + 2.4, 0, 0), scale=(1, 1.25, 1.25))
    key(s, start + 14, location=(0, 0, 0), scale=(1, 1, 1))

# Anel vermelho (assinatura) aparece no fim — 128 → 138
key(ring, 1, scale=(1, 0.001, 0.001))
key(ring, 128, scale=(1, 0.001, 0.001))
key(ring, 138, scale=(1, 1, 1))

# Peça inteira gira levemente durante a montagem (sensação de câmera viva)
key(rig, 1, rotation_euler=(math.radians(6), math.radians(-30), math.radians(-38)))
key(rig, END, rotation_euler=(math.radians(-2), math.radians(-28), math.radians(-30)))

# curvas: entrada/saída suaves em tudo
for o in bpy.data.objects:
    ad = o.animation_data
    if ad and ad.action:
        for layer in getattr(ad.action, 'layers', []):
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for fc in bag.fcurves:
                        for kp in fc.keyframe_points:
                            kp.interpolation = 'BEZIER'
                            kp.easing = 'AUTO'
        for fc in getattr(ad.action, 'fcurves', []) or []:
            for kp in fc.keyframe_points:
                kp.interpolation = 'BEZIER'

# ---------------------------------------------------------------- câmera
cam_data = bpy.data.cameras.new('Camera')
cam_data.lens = 52
cam_data.dof.use_dof = True
cam_data.dof.aperture_fstop = 4.0
cam = bpy.data.objects.new('Camera', cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
focus = bpy.data.objects.new('Foco', None)
scene.collection.objects.link(focus)
focus.location = (0.05, 0, 0.02)
cam_data.dof.focus_object = focus
track = cam.constraints.new('TRACK_TO')
track.target = focus
track.track_axis, track.up_axis = 'TRACK_NEGATIVE_Z', 'UP_Y'
key(cam, 1, location=(-1.1, -5.0, 2.3))
key(cam, 72, location=(0.1, -5.3, 1.7))
key(cam, END, location=(1.1, -5.1, 1.1))

# ---------------------------------------------------------------- luz
world = bpy.data.worlds.new('Estudio')
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wl = world.node_tree.links
bg = wn['Background']
tc = wn.new('ShaderNodeTexCoord')
sep = wn.new('ShaderNodeSeparateXYZ')
wl.new(tc.outputs['Generated'], sep.inputs['Vector'])
# faixa clara horizontal para os reflexos nos metais
wramp = wn.new('ShaderNodeValToRGB')
els = wramp.color_ramp.elements
els[0].position, els[0].color = 0.38, (0.01, 0.01, 0.012, 1)
els[1].position, els[1].color = 0.7, (0.01, 0.01, 0.012, 1)
mid = els.new(0.52)
mid.color = (0.9, 0.92, 1.0, 1)
mid2 = els.new(0.6)
mid2.color = (0.12, 0.12, 0.14, 1)
wl.new(sep.outputs['Z'], wramp.inputs['Fac'])
wl.new(wramp.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 2.6


def area(name, energy, color, size, loc, size_y=None):
    d = bpy.data.lights.new(name, 'AREA')
    d.energy = energy
    d.color = color[:3]
    d.shape = 'RECTANGLE'
    d.size = size
    d.size_y = size_y or size
    o = bpy.data.objects.new(name, d)
    scene.collection.objects.link(o)
    o.location = loc
    c = o.constraints.new('TRACK_TO')
    c.target = focus
    c.track_axis, c.up_axis = 'TRACK_NEGATIVE_Z', 'UP_Y'
    return o


area('Chave', 900, srgb('#fff4e8'), 3.0, (-3.0, -3.0, 4.0), 1.2)
area('Recorte_Vermelho', 1400, srgb('#ff2a2f'), 2.5, (3.2, 3.0, 1.2), 0.6)
area('Topo_Frio', 350, srgb('#cfe0ff'), 5.0, (0.5, 1.5, 5.0), 0.4)
area('Preenchimento', 120, srgb('#ffffff'), 4.0, (0.0, -6.0, 0.2), 2.0)
area('Softbox', 1600, srgb('#ffffff'), 8.0, (0.5, -3.8, 3.4), 3.0)

# ---------------------------------------------------------------- render
r = scene.render
r.engine = 'CYCLES'
r.resolution_x = r.resolution_y = RES
r.resolution_percentage = 50 if TEST else 100
r.film_transparent = True
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGBA'
r.image_settings.color_depth = '8'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Punchy'
cy = scene.cycles
cy.samples = 48 if TEST else 160
cy.use_denoising = True
cy.denoiser = 'OPTIX'
cy.use_adaptive_sampling = True
cy.max_bounces = 8
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'OPTIX'
    cy.device = 'GPU'
except Exception as e:  # sem GPU: segue na CPU
    print('GPU indisponível:', e)

r.filepath = OUT if OUT.endswith(('/', '\\')) else OUT + '/'

if CHECK:  # limites (0–1 na tela) das peças montadas ao longo da animação
    from bpy_extras.object_utils import world_to_camera_view
    import json
    report = {}
    for f in (1, 36, 72, 108, 144):
        scene.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        xs, ys = [], []
        for o in (pipe, flange):
            ev = o.evaluated_get(dg)
            for v in list(ev.data.vertices)[::5]:
                p_ = world_to_camera_view(scene, cam, ev.matrix_world @ v.co)
                xs.append(p_.x)
                ys.append(p_.y)
        report[f] = [round(min(xs), 2), round(max(xs), 2), round(min(ys), 2), round(max(ys), 2)]
    print('CHECK', json.dumps(report))
    sys.exit(0)

bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath('//anatomia.blend') if bpy.data.filepath else str(__import__('pathlib').Path(__file__).with_suffix('.blend')))

if TEST:
    for f in (1, 45, 75, 110, 144):
        scene.frame_set(f)
        r.filepath = f"{OUT.rstrip('/\\')}/teste_{f:03d}.png"
        bpy.ops.render.render(write_still=True)
else:
    if FRAMES:
        scene.frame_start, scene.frame_end = FRAMES
    r.filepath = OUT.rstrip('/\\') + '/f_'
    bpy.ops.render.render(animation=True)
