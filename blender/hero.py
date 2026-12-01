# Cena 3D do hero: travessia lenta por dentro de um rack de tubulações industriais.
#
#   blender --background --factory-startup --python blender/hero.py -- <saida_dir> [--test] [--frames a-b] [--res 1920x1080]
#
# Loop perfeito: toda a estrutura se repete a cada MODULE metros e a câmera anda
# exatamente MODULE metros por ciclo — o último quadro emenda no primeiro.
import bpy
import math
import sys
import pathlib

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else '//hero/'
TEST = '--test' in argv
FRAMES = None
if '--frames' in argv:
    a, b = argv[argv.index('--frames') + 1].split('-')
    FRAMES = (int(a), int(b))
RES = (1920, 1080)
if '--res' in argv:
    RES = tuple(int(v) for v in argv[argv.index('--res') + 1].split('x'))

FPS = 24
LOOP = 168          # 7 s
MODULE = 3.0        # distância entre pórticos (m)
DEPTH = 90.0        # comprimento visível do rack

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, LOOP
scene.render.fps = FPS


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], 1.0)


def mat(name, color, metallic=0.0, rough=0.5, aniso=0.0, emission=None, strength=0.0, coat=0.0):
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
    if emission:
        b.inputs['Emission Color'].default_value = srgb(emission)
        b.inputs['Emission Strength'].default_value = strength
    return m


alu = mat('Aluminio', '#d3d6db', metallic=1.0, rough=0.24, aniso=0.5)
strap_m = mat('Cinta', '#eef0f3', metallic=1.0, rough=0.12)
steel = mat('Estrutura', '#2a2b30', metallic=0.6, rough=0.55)
red = mat('TuboVermelho', '#c3161c', metallic=0.0, rough=0.25, coat=1.0)
grey = mat('TuboCinza', '#55575e', metallic=0.3, rough=0.4)
lamp = mat('Luminaria', '#ffffff', emission='#ffe9cf', strength=40.0)
lamp_red = mat('LuzVermelha', '#ff2a2f', emission='#ff2a2f', strength=25.0)

# Piso de concreto molhado: rugosidade varia (poças refletem as luzes)
floor_m = mat('PisoMolhado', '#16161a', metallic=0.0, rough=0.5)
nt = floor_m.node_tree
noise = nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 0.6
noise.inputs['Detail'].default_value = 6.0
ramp = nt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.45, (0.05, 0.05, 0.05, 1)
ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.6, (0.75, 0.75, 0.75, 1)
nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
nt.links.new(ramp.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Roughness'])


def box(name, size, loc, material):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(material)
    return o


def tube(name, r, x, z, material, verts=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=DEPTH, location=(x, DEPTH / 2 - 8, z), rotation=(math.pi / 2, 0, 0))
    o = bpy.context.active_object
    o.name = name
    bpy.ops.object.shade_smooth()
    o.data.materials.append(material)
    return o


def repeat(o, count, step):
    arr = o.modifiers.new('repetir', 'ARRAY')
    arr.use_relative_offset = False
    arr.use_constant_offset = True
    arr.constant_offset_displace = (0, step, 0)
    arr.count = count
    return o


N = int(DEPTH / MODULE) + 2
Y0 = -8.0

# ---------------------------------------------------------------- pórticos (repetem a cada MODULE)
W = 3.4
for side in (-1, 1):
    repeat(box(f'Coluna_{side}', (0.22, 0.22, 5.2), (side * W, Y0, 2.6), steel), N, MODULE)
repeat(box('Viga_Baixa', (2 * W + 0.22, 0.2, 0.22), (0, Y0, 1.15), steel), N, MODULE)
repeat(box('Viga_Alta', (2 * W + 0.22, 0.2, 0.22), (0, Y0, 3.25), steel), N, MODULE)
repeat(box('Viga_Topo', (2 * W + 0.22, 0.2, 0.22), (0, Y0, 5.1), steel), N, MODULE)
# luminárias penduradas sob a viga alta, alternando lados
repeat(box('Luminaria_A', (0.9, 0.12, 0.05), (-1.6, Y0 + 0.0, 3.08), lamp), N, MODULE)
repeat(box('Luminaria_B', (0.9, 0.12, 0.05), (1.6, Y0 + 0.0, 3.08), lamp), N, MODULE)
# filete vermelho no pé das colunas (assinatura da marca)
for side in (-1, 1):
    repeat(box(f'Filete_{side}', (0.05, 0.05, 0.9), (side * (W - 0.14), Y0 + 0.12, 0.5), lamp_red), N, MODULE)

# ---------------------------------------------------------------- tubulações
lower = [(-2.75, 0.34, alu), (-1.95, 0.22, alu), (-1.35, 0.16, grey), (-0.8, 0.26, alu), (1.0, 0.3, alu), (1.75, 0.18, red), (2.55, 0.28, alu)]
upper = [(-2.6, 0.24, alu), (-1.85, 0.3, alu), (1.4, 0.2, grey), (2.2, 0.32, alu), (2.9, 0.14, alu)]
for lvl, (rows, z_base) in enumerate(((lower, 1.26), (upper, 3.36))):
    for k, (x, r, m) in enumerate(rows):
        z = z_base + r
        tube(f'Tubo_{lvl}_{k}', r, x, z, m)
        if m is alu:  # cintas a cada MODULE/2 (mantém o loop perfeito)
            bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r + 0.006, depth=0.035, location=(x, Y0 + 0.4, z), rotation=(math.pi / 2, 0, 0))
            s = bpy.context.active_object
            s.name = f'Cinta_{lvl}_{k}'
            bpy.ops.object.shade_smooth()
            s.data.materials.append(strap_m)
            repeat(s, N * 2, MODULE / 2)

# piso
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, DEPTH / 2 - 8, 0))
fl = bpy.context.active_object
fl.name = 'Piso'
fl.scale = (40, DEPTH + 20, 1)
fl.data.materials.append(floor_m)

# ---------------------------------------------------------------- câmera (anda exatamente 1 módulo)
cam_data = bpy.data.cameras.new('Camera')
cam_data.lens = 24
cam_data.clip_end = 200
cam = bpy.data.objects.new('Camera', cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
cam.rotation_euler = (math.radians(88), 0, math.radians(0))
# olhando para +Y: rotação X=90° aponta para +Y; leve inclinação para cima
cam.rotation_euler = (math.radians(91.5), 0, math.radians(180 + 180))
cam.location = (0.25, Y0 + 1.2, 2.2)
cam.keyframe_insert('location', frame=1)
cam.location = (0.25, Y0 + 1.2 + MODULE, 2.2)
cam.keyframe_insert('location', frame=LOOP + 1)
for fc in (cam.animation_data.action.fcurves if hasattr(cam.animation_data.action, 'fcurves') and cam.animation_data.action.fcurves else []):
    for kp in fc.keyframe_points:
        kp.interpolation = 'LINEAR'
try:  # Blender 5.x: canais dentro de camadas/strips
    for layer in cam.animation_data.action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    for kp in fc.keyframe_points:
                        kp.interpolation = 'LINEAR'
except AttributeError:
    pass

# ---------------------------------------------------------------- mundo e névoa de profundidade
world = bpy.data.worlds.new('Noite')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = srgb('#050506')
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
# névoa leve: dá profundidade e faz as luzes "respirarem"
vol = world.node_tree.nodes.new('ShaderNodeVolumePrincipled')
vol.inputs['Density'].default_value = 0.012
vol.inputs['Color'].default_value = srgb('#9aa0aa')
world.node_tree.links.new(vol.outputs['Volume'], world.node_tree.nodes['World Output'].inputs['Volume'])

# ---------------------------------------------------------------- render
r = scene.render
r.engine = 'CYCLES'
r.resolution_x, r.resolution_y = RES
r.resolution_percentage = 50 if TEST else 100
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Punchy'
scene.view_settings.exposure = 0.3
cy = scene.cycles
cy.samples = 32 if TEST else 128
cy.use_denoising = True
cy.denoiser = 'OPTIX'
cy.use_adaptive_sampling = True
cy.volume_step_rate = 4.0
cy.max_bounces = 6
cy.volume_bounces = 0
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'OPTIX'
    cy.device = 'GPU'
except Exception as e:
    print('GPU indisponível:', e)

bpy.ops.wm.save_as_mainfile(filepath=str(pathlib.Path(__file__).with_suffix('.blend')))

if TEST:
    for f in (1, 60, 120):
        scene.frame_set(f)
        r.filepath = f"{OUT.rstrip('/\\')}/teste_{f:03d}.png"
        bpy.ops.render.render(write_still=True)
else:
    if FRAMES:
        scene.frame_start, scene.frame_end = FRAMES
    r.filepath = OUT.rstrip('/\\') + '/h_'
    bpy.ops.render.render(animation=True)
