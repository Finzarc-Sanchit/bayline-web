"""Render a silent original Grand Tourer camera study using Blender.

Run from the repository: blender -b -t 6 --python scripts/render-motion.py -- /tmp/monolith-motion
Then encode frame_%04d.png with FFmpeg at 12 fps (see ASSETS.md).
No third-party geometry or imagery is used.
"""
import bpy
import math
import os
import sys
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(args[0] if args else "/tmp/monolith-motion")
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.eevee.taa_render_samples = 8
scene.render.resolution_x = 640
scene.render.resolution_y = 360
scene.render.resolution_percentage = 100
scene.render.fps = 12
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.filepath = os.path.join(OUT, "frame_")
scene.frame_start = 1
scene.frame_end = 60
scene.world = bpy.data.worlds.new("Obsidian ambience")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.13,.12,.11,1)
scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .23

bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "public/assets/models/optimized/monolith-gt.glb"))
def finish(name, **values):
    material = bpy.data.materials.get(name)
    shader = material.node_tree.nodes.get("Principled BSDF")
    for key, value in values.items():
        shader.inputs[key.replace("_"," ")].default_value = value

finish("bodyPaint", Coat_Weight=.48, Coat_Roughness=.145)
finish("glass", Base_Color=(.007,.012,.019,1), Metallic=.16, Roughness=.15)
finish("wheels", Metallic=.91, Roughness=.26)
finish("tyres", Metallic=0, Roughness=.8)

def material(name, colour, metal=0, rough=.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*colour,1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    return m

def box(name, location, scale, mat):
    bpy.ops.mesh.primitive_cube_add(size=1,location=location)
    o=bpy.context.object
    o.name=name
    o.dimensions=scale
    o.data.materials.append(mat)
    return o

floor=material("Satin graphite",(.055,.051,.046),.24,.34)
concrete=material("Warm cast concrete",(.10,.083,.069),.05,.70)
box("Floor",(0,0,-.065),(28,36,.12),floor)
box("Rear wall",(0,6,3),(28,.35,6.2),concrete)
box("Side wall",(-7,0,3),(.35,25,6.1),concrete)
for x in (-5.9,-3.9,-1.9,.1,2.1,4.1,6.1):
    box("Recessed wall return",(x,5.72,2.9),(.10,.38,5.8),concrete)

def area(name, loc, target, power, size, height, colour):
    light=bpy.data.lights.new(name,"AREA")
    light.energy=power
    light.shape="RECTANGLE"
    light.size=size
    light.size_y=height
    light.color=colour
    o=bpy.data.objects.new(name,light)
    scene.collection.objects.link(o)
    o.location=loc
    o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler()
    return o

area("Long softbox",(1.9,-.7,4.8),(0,0,.5),1800,7.5,1.25,(1,.89,.75))
area("Front key",(3.5,-4.8,2.8),(0,-.6,.5),850,2.4,3.1,(1,.92,.80))
area("Shoulder kicker",(-3.8,2.3,3.4),(0,.2,.7),1100,4.5,.75,(.82,.89,1))
area("Wall wash",(1.8,4.1,4.6),(0,5.8,1.8),1200,5.5,.8,(1,.72,.42))
area("Low edge",(4.5,1.5,1.15),(0,.4,.5),140,4,.32,(1,.83,.63))
camera_data=bpy.data.cameras.new("Editorial camera")
camera=bpy.data.objects.new("Editorial camera",camera_data)
scene.collection.objects.link(camera)
scene.camera=camera
camera_data.lens=48
for f,t in ((1,0),(30,.5),(60,1)):
    # A smooth, modest dolly around the nose, keeping the entire car in frame.
    angle=math.radians(-24-25*t)
    distance=8.6-.45*t
    camera.location=(math.cos(angle)*distance,math.sin(angle)*distance,1.48+.16*t)
    camera.rotation_euler=(Vector((0,-.05,.63))-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.keyframe_insert(data_path="location",frame=f)
    camera.keyframe_insert(data_path="rotation_euler",frame=f)

scene.view_settings.view_transform="AgX"
scene.frame_set(1)
if "--preview" in args:
    scene.render.filepath=os.path.join(OUT,"preview.png")
    bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
