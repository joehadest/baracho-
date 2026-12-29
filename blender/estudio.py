"""Estúdio Baracho. Execute no Blender em modo background, com --factory-startup.
blender -b --factory-startup -P blender/estudio.py -- .temp/estudio [--test] [tubo|perfil|mosquetao]
Modelos ilustrativos para a página, sem dimensões ou especificações de fabricação.
"""
import math
import random
import sys
from math import pi, cos, sin, radians
from pathlib import Path
import bpy
from mathutils import Vector, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:]
dest = Path(argv[0]).resolve()
dest.mkdir(exist_ok=True, parents=True)
preview = '--test' in argv
models = [name for name in argv[1:] if not name.startswith('-')]


def color(hex_code):
    return (*[pow(int(hex_code[i:i + 2], 16) / 255, 2.2) for i in (0, 2, 4)], 1)


def material(name, base, metal=0, rough=.35, coat=0, texture=None):
    mat = bpy.data.materials.new(name)
    nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
    shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = color(base)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Coat Weight'].default_value = coat
    if texture:
        scale, depth, tint = texture
        coords = nodes.new('ShaderNodeTexCoord')
        xyz = nodes.new('ShaderNodeVectorMath')
        xyz.operation = 'MULTIPLY'
        xyz.inputs[1].default_value = scale
        link(coords.outputs['Object'], xyz.inputs[0])
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 1
        noise.inputs['Detail'].default_value = 5
        noise.inputs['Roughness'].default_value = .65
        link(xyz.outputs[0], noise.inputs[0])
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Distance'].default_value = depth
        bump.inputs['Strength'].default_value = .4
        link(noise.outputs[0], bump.inputs['Height'])
        link(bump.outputs[0], shader.inputs['Normal'])
        ramp = nodes.new('ShaderNodeValToRGB')
        a,b = ramp.color_ramp.elements
        a.position, b.position = .28, .72
        a.color, b.color = color(tint), color(base)
        link(noise.outputs[0], ramp.inputs[0])
        link(ramp.outputs[0], shader.inputs['Base Color'])
    return mat


def finish(obj, name, mat, width=0):
    obj.name = name
    obj.data.materials.append(mat)
    if width:
        mod = obj.modifiers.new('Arestas', 'BEVEL')
        mod.width, mod.segments, mod.harden_normals = width, 3, True
        obj.modifiers.new('Normais', 'WEIGHTED_NORMAL')
    return obj


def box(name, center, size, mat, bevel=.008, rx=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, scale=True, rotation=False)
    obj.rotation_euler[0] = rx
    return finish(obj, name, mat, bevel)


def cylinder(name, center, radius, depth, mat, n=64, bevel=.003, axis=(1,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=radius, depth=depth, location=center)
    obj = bpy.context.object
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = Vector((0,0,1)).rotation_difference(Vector(axis))
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4 and n > 12
    return finish(obj, name, mat, bevel)


def sleeve(name, x, end, inner, outer, mat, bevel=.004, offset=(0,0), n=192, arc=(0,360)):
    # Superfície de revolução com normais independentes nos cortes e nas faces curvas.
    y,z = offset
    start, stop = map(radians, arc)
    closed = arc == (0,360)
    size = n if closed else n+1
    points, faces = [], []
    for u,r in [(x,outer),(end,outer),(end,inner),(x,inner)]:
        points.extend((u, y+r*cos(start+(stop-start)*j/n), z+r*sin(start+(stop-start)*j/n)) for j in range(size))
    for band in range(4):
        a,b = band*size, ((band+1)%4)*size
        for j in range(n):
            k = (j+1)%size
            faces.append((a+j,a+k,b+k,b+j))
    if not closed:
        faces += [(0,size,2*size,3*size), (4*size-1,3*size-1,2*size-1,size-1)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points,[],faces)
    for i,face in enumerate(mesh.polygons):
        face.use_smooth = i//n in (0,2) and n>12
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    return finish(obj,name,mat,bevel)


def studio(camera, aim, roll, lens=64):
    global chrome, alu, steel, black, red, graphite
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    r = scene.render
    r.engine = 'CYCLES'
    cycles = scene.cycles
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX','CUDA','METAL','HIP'):
        if any(dev[0] == kind for dev in prefs.get_device_types(bpy.context)):
            prefs.compute_device_type = kind
            prefs.refresh_devices()
            if any(d.type == kind for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == kind
                cycles.device = 'GPU'
                break
    cycles.samples = 10 if preview else 96
    cycles.use_denoising = True
    cycles.max_bounces = 6
    cycles.diffuse_bounces = 2
    cycles.sample_clamp_indirect = 5
    r.resolution_x, r.resolution_y = (850,680) if preview else (2125,1700)
    r.resolution_percentage = 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world = bpy.data.worlds.new('Estúdio')
    scene.world.color = (.15,.16,.18)
    target = Vector(aim)
    def light(name, position, energy, w, h, tint):
        data = bpy.data.lights.new(name,'AREA')
        data.energy, data.shape, data.size, data.size_y = energy,'RECTANGLE',w,h
        data.color = color(tint)[:3]
        obj = bpy.data.objects.new(name,data)
        scene.collection.objects.link(obj)
        obj.location = position
        obj.rotation_euler = (target-obj.location).to_track_quat('-Z','Y').to_euler()
    light('Teto', (-2.8,-2.4,5.5), 305, 7,1.45,'fff4e7')
    light('Recorte', (2,1,3), 460, 6,.45,'f4f7ff')
    light('Reflexo lateral',(-4,2,.8), 200, 1.3,3.7,'e1eaff')
    light('Reflexo longo',(1,-4,.2), 112, 7,.45,'f3f8ff')
    light('Rebatimento',(-3,-2,-3), 70, 3,.6,'d8e5ff')
    light('Recorte vermelho',(1,1,-2.2), 370, 5,.85,'ff1209')
    light('Filete vermelho',(-.5,-3,-2), 48, 3,.12,'ff2216')
    cd = bpy.data.cameras.new('Objetiva')
    cd.lens = lens
    cam = bpy.data.objects.new('Câmera',cd)
    cam.location = camera
    scene.collection.objects.link(cam)
    cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = (target-cam.location).to_track_quat('-Z','Y') @ Quaternion((0,0,1),radians(roll))
    scene.camera = cam
    chrome = material('Inox polido','e2e3e7',1,.19,texture=((235,12,12),.00065,'a3a6a9'))
    alu = material('Alumínio escovado','d5d8de',.98,.29,texture=((410,5,5),.00048,'75797e'))
    steel = material('Aço usinado','94979c',1,.28,texture=((210,32,32),.0013,'484c51'))
    graphite = material('Aço carbono','464849',.82,.32,texture=((135,125,125),.001,'222322'))
    black = material('Borracha','101011',0,.48)
    red = material('Vermelho Baracho','df0a0e',.34,.26,.24,((65,65,65),.0007,'9f0505'))
    return scene

def tubo():
    scene = studio((-6.4,-7.2,3.4),(.1,0,0),-10,72)
    wool = material('Lã mineral','ebd7aa',0,.89,texture=((75,92,96),.042,'725331'))
    sleeve('Tubo',-1.72,5,.39,.48,steel,.009)
    sleeve('Aro interno',-1.74,-1.7,.386,.486,chrome)
    sleeve('Flange',-1.63,-1.45,.48,.89,steel,.016)
    sleeve('Assento',-1.698,-1.622,.481,.607,alu,.005)
    sleeve('Junta',-1.65,-1.623,.607,.625,black)
    sleeve('Aro',-1.642,-1.618,.844,.883,chrome)
    sleeve('Detalhe',-1.529,-1.507,.889,.891,graphite,.0007)
    for i in range(12):
        a = (i+.5)*pi/6
        y,z = .744*cos(a), .744*sin(a)
        cylinder('Arruela',(-1.65,y,z),.099,.04,graphite)
        cylinder('Porca',(-1.70,y,z),.085,.084,chrome,n=6,bevel=.005)
        cylinder('Rosca',(-1.76,y,z),.049,.06,steel)
        for k in range(5):
            cylinder('Filete',(-1.749-k*.008,y,z),.052,.005,alu,n=32,bevel=.001)
        cylinder('Contraporca',(-1.412,y,z),.09,.075,graphite,n=6)
        cylinder('Pino',(-1.36,y,z),.05,.047,chrome)
    for i in range(7):
        radius = .497+i*.015
        sleeve('Friso de usinagem',-1.699,-1.698,radius,radius+.003,steel,0)
    sleeve('Pescoço',-1.45,-1.33,.477,.53,alu,.014)
    sleeve('Aço pintado',-1.328,4,.478,.486,red)
    sleeve('Solda',-1.33,-1.294,.48,.497,steel,.006)
    sleeve('Manta',-.82,4,.485,.93,wool,.006)
    sleeve('Revestimento',-.09,5,.93,.958,alu)
    sleeve('Acabamento',-.105,-.04,.919,.965,chrome)
    sleeve('Friso',.035,.057,.957,.969,steel)
    sleeve('Faixa de identificação',.15,.39,.956,.967,red)
    for index in [0,1,2]:
        x = .52+1.18*index
        sleeve('Cinta base',x-.016,x+.128,.957,.976,graphite)
        sleeve('Cinta',x,x+.113,.973,.991,chrome,.003)
        for side in [0,.095]:
            sleeve('Rebordo',x+side,x+side+.018,.99,.995,alu,.002)
        a = 2.87
        box('Fecho',(x+.057,cos(a),sin(a)),(.153,.048,.208),steel,.007,a)
        box('Fecho dobrado',(x+.057,1.036*cos(a),1.036*sin(a)),(.169,.036,.154),chrome,.008,a)
        cylinder('Pino do fecho',(x+.057,1.063*cos(a),1.063*sin(a)),.043,.025,steel,6,.003,(0,cos(a),sin(a)))
    sleeve('Dobra longitudinal',-.04,4,.958,.965,steel,.002,n=12,arc=(198,200))
    for i in range(12):
        a = radians(199)
        cylinder('Rebite',(.075+i*.36,.97*cos(a),.97*sin(a)),.021,.014,chrome,24,.004,(0,cos(a),sin(a)))
    # Fios sobre a manta, inclusive na seção transversal.
    rng = random.Random(2013)
    fiber = bpy.data.curves.new('Fibras', 'CURVE')
    fiber.dimensions = '3D'
    fiber.bevel_depth = .0013
    fiber.bevel_resolution = 0
    for i in range(14000):
        angle = rng.uniform(0,2*pi)
        x,r = (-.822,rng.uniform(.49,.93)) if i%2 else (rng.uniform(-.82,-.09),.932)
        a = Vector((x,cos(angle)*r,sin(angle)*r))
        b = Vector((rng.uniform(-.01,.01),rng.uniform(-.036,.036),rng.uniform(-.036,.036)))
        strand = fiber.splines.new('POLY')
        strand.points.add(1)
        strand.points[0].co = (*a,1)
        strand.points[1].co = (*(a+b),1)
    fiber.materials.append(material('Fibra','bda172',.1,.9))
    scene.collection.objects.link(bpy.data.objects.new('Fibras da lã',fiber))
    return scene


def perfil():
    scene = studio((-6.4,-7.2,3.4),(.1,0,0),-7,68)
    paint = material('Revestimento','d3cfc4',.04,.62,texture=((89,102,100),.009,'9e9d97'))
    bpy.data.lights['Reflexo longo'].energy = 230
    bpy.data.lights['Filete vermelho'].energy = 138
    cut = material('Seção de aço','74757b',.9,.4,texture=((120,120,120),.005,'35363b'))
    for i,(x,w,h,t,web,mat) in enumerate([
        (-1.78,1.43,1.83,.12,.10,cut),
        (-1.28,1.454,1.854,.144,.124,red),
        (-.49,1.53,1.93,.22,.20,paint),
        (.61,1.56,1.96,.25,.23,graphite)
    ]):
        mid = (x+5)/2
        box('Alma',(mid,0,0),(5-x,web,h-2*t+.008),mat,.006)
        for sign in (-1,1):
            box('Mesa',(mid,0,sign*(h-t)/2),(5-x,w,t),mat,.01)
    box('Chapa de ligação',(1.46,-.154,0),(.92,.08,1.25),steel,.021)
    for x in (1.2,1.7):
        for z in (-.4,0,.4):
            cylinder('Arruela',(x,-.21,z),.127,.035,graphite,64,.006,(0,1,0))
            cylinder('Cabeça',(x,-.264,z),.1,.09,alu,6,.007,(0,1,0))
    for y in (-.52,.52):
        for x in (1.2,1.7):
            cylinder('Arruela',(x,y,.99),.101,.028,black,64,.003,(0,0,1))
            cylinder('Parafuso',(x,y,1.04),.075,.07,steel,6,.005,(0,0,1))
    return scene

def mosquetao():
    scene = studio((.95,-8.2,3.2),(0,0,.17),-31,70)
    rope_red = material('Poliamida','de1411',0,.66,texture=((288,253,252),.002,'9b100b'))
    rope_white = material('Marcação','e2d8ce',0,.62)

    def curve(name, points, mat, r, smooth=True):
        data = bpy.data.curves.new(name, 'CURVE')
        data.dimensions = '3D'
        data.resolution_u = 18
        data.bevel_depth = r
        data.bevel_resolution = 5 if smooth else 1
        data.use_fill_caps = True
        if smooth:
            line = data.splines.new('BEZIER')
            line.bezier_points.add(len(points)-1)
            for bp,p in zip(line.bezier_points,points):
                bp.co = p
                bp.handle_left_type = bp.handle_right_type = 'AUTO'
        else:
            line = data.splines.new('POLY')
            line.points.add(len(points)-1)
            for bp,p in zip(line.points,points):
                bp.co = (*p,1)
        data.materials.append(mat)
        ob = bpy.data.objects.new(name,data)
        scene.collection.objects.link(ob)
        return ob

    # Mosquetão D assimétrico e conjunto de trava.
    curve('Dorso', [(-.59,0,-.525),(-1.1,0,-.51),(-1.38,0,-.29),(-1.41,0,.06),
                    (-1.20,0,.41),(-.94,0,.506),(.94,0,.812),(1.29,0,.75),
                    (1.52,0,.548),(1.59,0,.11),(1.49,0,-.31),(1.22,0,-.51),
                    (.70,0,-.525)],alu,.147)
    def gate(label,x,end,r,m,bevel=.006,n=96):
        return cylinder(label,((x+end)/2,0,-.525),r,end-x,m,n,bevel)
    gate('Gatilho',-.75,.83,.144,graphite)
    gate('Bucha',-.795,-.483,.158,steel)
    gate('Ponta',.61,.87,.16,steel)
    gate('Trava de rosca',-.36,.565,.212,red,.025)
    for x in [-.365,-.309,.47,.53]:
        gate('Aro',x,x+.025,.214,chrome,.003)
    for x in [-.195,.278]:
        gate('Anel',x,x+.038,.215,black)
    for j in range(52):
        a = j*2*pi/52
        box('Estria',(.063,.212*cos(a),-.525+.212*sin(a)),(.418,.012,.011),red,.004,a)
    for j in range(6):
        gate('Rosca',-.48+j*.019,-.47+j*.019,.155,chrome,.003)
    for x in [-.65,.75]:
        cylinder('Pino',(x,-.155,-.525),.058,.027,chrome,64,.004,(0,1,0))
        cylinder('Pino',(x,-.171,-.525),.022,.012,graphite,6,.002,(0,1,0))

    # Corda dobrada em torno do dorso. Fios em sentidos opostos acompanham a curva.
    def track(t):
        u = max(0,min(t,pi))
        return Vector((1.59-.303*sin(u)+max(-t,t-pi,0)*.303, .303*cos(u), .117+max(-t,t-pi,0)*.042))

    lo,hi = -11,pi+11
    samples = [lo+(hi-lo)*i/1249 for i in range(1250)]
    path = [track(t) for t in samples]
    curve('Alma da corda',path,rope_red,.127,False)
    for k in range(32):
        pts = []
        for t,pt in zip(samples,path):
            u = max(0,min(pi,t))
            a = k*pi/8+(-1 if k%2 else 1)*t*2.75
            r = .123+.006*sin(a*16+pi*(k%2))
            pts.append(pt+r*(Vector((-sin(u),cos(u),0))*cos(a)+Vector((0,0,1))*sin(a)))
        curve('Trança',pts,rope_white if k%16==0 else rope_red,.016,False)
    return scene

if __name__ == '__main__':  # amostras.py importa os modelos daqui
    for name in models or ['tubo','perfil','mosquetao']:
        scene = globals()[name]()
        scene.render.filepath = str(dest / f'{name}.png')
        bpy.ops.render.render(write_still=True)
