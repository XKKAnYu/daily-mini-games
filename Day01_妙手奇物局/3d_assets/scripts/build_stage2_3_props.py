"""
Day 01《借点光！》第 2 关（多镜叠光烧开茶壶 100°C）与第 3 关（放大镜聚光烤棉花糖 260°C）
专业 3D 道具打包脚本 (Blender 5.3)
输出：exports/Stage23_Props.glb（包含：复古铜茶壶 + 木圆茶几 + 棉花糖木架 + 木柄黄铜双凸放大镜）
"""
import os, math, bpy, bmesh
from mathutils import Vector, Euler

OUT_GLB = r"d:\Gemini\每天一个小游\Day01_借点光\3d_assets\exports\Stage23_Props.glb"
OUT_BLEND = r"d:\Gemini\每天一个小游\Day01_借点光\3d_assets\blend\Day01_Stage23_Props.blend"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
col = bpy.context.scene.collection


def hex_rgba(h, a=1.0):
    h = h.lstrip("#")
    vals = [int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in vals) + (a,)


def make_mat(name, col_hex, rough=0.55, metal=0.0, trans=0.0, ior=1.45, coat=0.0):
    m = bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba(col_hex)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["IOR"].default_value = ior
    if trans > 0:
        bsdf.inputs["Transmission Weight"].default_value = trans
    if coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
    return m


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def add_bevel(obj, w=0.01, s=2):
    m = obj.modifiers.new("Bevel", "BEVEL")
    m.width = w
    m.segments = s
    m.limit_method = "ANGLE"
    smooth(obj)


def box(name, size, loc, mat, rot=(0, 0, 0), bev=0.01, parent=None):
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bm.to_mesh(mesh); bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.location = Vector(loc); o.rotation_euler = Euler(rot, "XYZ")
    o.data.materials.append(mat)
    col.objects.link(o)
    if parent: o.parent = parent
    if bev > 0: add_bevel(o, bev, 2)
    else: smooth(o)
    return o


def cyl(name, r1, r2, d, loc, mat, rot=(0, 0, 0), segs=28, bev=0.006, parent=None):
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r1, radius2=r2, depth=d)
    bm.to_mesh(mesh); bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.location = Vector(loc); o.rotation_euler = Euler(rot, "XYZ")
    o.data.materials.append(mat)
    col.objects.link(o)
    if parent: o.parent = parent
    if bev > 0: add_bevel(o, bev, 2)
    else: smooth(o)
    return o


def sphere(name, r, loc, mat, scale=(1, 1, 1), rot=(0, 0, 0), parent=None):
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bm.to_mesh(mesh); bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.location = Vector(loc); o.rotation_euler = Euler(rot, "XYZ")
    o.data.materials.append(mat)
    col.objects.link(o)
    if parent: o.parent = parent
    smooth(o)
    return o


def torus(name, maj, minr, loc, mat, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=32, minor_segments=14,
        major_radius=maj, minor_radius=minr,
        location=loc, rotation=rot
    )
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    if parent: o.parent = parent
    smooth(o)
    return o


def optical_lens(name, radius, c_thick, e_thick, loc, mat, rot=(0, 0, 0), parent=None):
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    r_steps, a_steps = 10, 36
    def hz(rn): return 0.5 * (c_thick * (1 - rn * rn) + e_thick * rn * rn)
    vt = bm.verts.new((0, 0, hz(0))); vb = bm.verts.new((0, 0, -hz(0)))
    trings, brings = [], []
    for ri in range(1, r_steps + 1):
        rn = ri / r_steps; r = radius * rn; z = hz(rn)
        tr, br = [], []
        for ai in range(a_steps):
            a = 2 * math.pi * ai / a_steps
            tr.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
            br.append(bm.verts.new((r * math.cos(a), r * math.sin(a), -z)))
        trings.append(tr); brings.append(br)
    for ai in range(a_steps):
        an = (ai + 1) % a_steps
        bm.faces.new((vt, trings[0][ai], trings[0][an]))
        bm.faces.new((vb, brings[0][an], brings[0][ai]))
    for ri in range(r_steps - 1):
        for ai in range(a_steps):
            an = (ai + 1) % a_steps
            bm.faces.new((trings[ri][ai], trings[ri + 1][ai], trings[ri + 1][an], trings[ri][an]))
            bm.faces.new((brings[ri][an], brings[ri + 1][an], brings[ri + 1][ai], brings[ri][ai]))
    for ai in range(a_steps):
        an = (ai + 1) % a_steps
        bm.faces.new((trings[-1][ai], brings[-1][ai], brings[-1][an], trings[-1][an]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh); bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.location = Vector(loc); o.rotation_euler = Euler(rot, "XYZ")
    o.data.materials.append(mat)
    col.objects.link(o)
    if parent: o.parent = parent
    smooth(o)
    return o


mats = {
    "copper":     make_mat("M_Copper", "#D97A4A", rough=0.26, metal=0.88),
    "brass":      make_mat("M_Brass", "#E0AC4C", rough=0.22, metal=0.92),
    "iron":       make_mat("M_Iron", "#3B4452", rough=0.42, metal=0.82),
    "wood_mid":   make_mat("M_WoodMid", "#C9935B", rough=0.52),
    "wood_dark":  make_mat("M_WoodDark", "#7A4D2C", rough=0.45),
    "bamboo":     make_mat("M_Bamboo", "#DEC08A", rough=0.62),
    "mallow":     make_mat("M_Marshmallow", "#FFF9EE", rough=0.88),
    "glass":      make_mat("M_ConvexGlass", "#CBEFFF", rough=0.04, trans=0.88, ior=1.52, coat=0.5),
}

# 1. 第 2 关道具：圆木小茶几 + 复古红铜烧水茶壶 (原点在地面中心)
kettle_root = bpy.data.objects.new("Prop_TeaKettle_Root", None)
col.objects.link(kettle_root)
# 小圆茶几 (高 0.42m)
cyl("KettleTable_Top", 0.36, 0.36, 0.04, (0, 0, 0.40), mats["wood_mid"], bev=0.012, parent=kettle_root)
for i in range(3):
    a = i * 2 * math.pi / 3
    cyl(f"KettleTable_Leg_{i}", 0.024, 0.032, 0.39, (math.cos(a) * 0.22, math.sin(a) * 0.22, 0.195),
        mats["wood_dark"], bev=0.004, parent=kettle_root)
# 复古铜壶身（坐于 Z = 0.42m）
kz = 0.42
cyl("Kettle_Base", 0.17, 0.19, 0.05, (0, 0, kz + 0.025), mats["copper"], bev=0.01, parent=kettle_root)
sphere("Kettle_Body", 0.19, (0, 0, kz + 0.15), mats["copper"], scale=(1.0, 1.0, 0.84), parent=kettle_root)
cyl("Kettle_Lid", 0.11, 0.10, 0.04, (0, 0, kz + 0.295), mats["brass"], bev=0.008, parent=kettle_root)
sphere("Kettle_Knob", 0.032, (0, 0, kz + 0.335), mats["wood_dark"], parent=kettle_root)
# 壶嘴（朝向 -X）
cyl("Kettle_Spout", 0.032, 0.020, 0.19, (-0.21, 0, kz + 0.20), mats["copper"], rot=(0, math.radians(-48), 0), bev=0.003, parent=kettle_root)
# 拱形提手
torus("Kettle_Handle", 0.16, 0.016, (0, 0, kz + 0.27), mats["iron"], rot=(math.pi / 2, 0, 0), parent=kettle_root)

# 2. 第 3 关道具 A：木柄黄铜双凸放大镜（可沿桌面左右滑动，镜心高 0.36m）
lens_root = bpy.data.objects.new("Prop_Magnifier_Root", None)
col.objects.link(lens_root)
box("Mag_Base", (0.14, 0.24, 0.04), (0, 0, 0.02), mats["wood_dark"], bev=0.01, parent=lens_root)
cyl("Mag_Handle", 0.028, 0.032, 0.17, (0, 0, 0.11), mats["wood_mid"], bev=0.008, parent=lens_root)
cyl("Mag_Collar", 0.038, 0.038, 0.03, (0, 0, 0.195), mats["brass"], bev=0.004, parent=lens_root)
# 镜面朝 X 轴（左右透光，方便阳光从左侧照入、向右聚焦烤棉花糖！）
torus("Mag_Rim", 0.18, 0.020, (0, 0, 0.36), mats["brass"], rot=(0, math.pi / 2, 0), parent=lens_root)
optical_lens("Mag_ConvexGlass", 0.172, 0.068, 0.014, (0, 0, 0.36), mats["glass"], rot=(0, math.pi / 2, 0), parent=lens_root)

# 3. 第 3 关道具 B：桌面棉花糖支架（3 颗白白胖胖软糖，高 0.36m 与放大镜光轴对齐！）
mallow_root = bpy.data.objects.new("Prop_Marshmallow_Root", None)
col.objects.link(mallow_root)
box("Mallow_Stand", (0.16, 0.16, 0.035), (0, 0, 0.0175), mats["wood_dark"], bev=0.008, parent=mallow_root)
cyl("Mallow_Stick", 0.010, 0.010, 0.44, (0, 0, 0.24), mats["bamboo"], bev=0.002, parent=mallow_root)
for i, mz in enumerate((0.28, 0.36, 0.44)):
    cyl(f"Mallow_Puff_{i}", 0.052, 0.052, 0.068, (0, 0, mz), mats["mallow"], segs=24, bev=0.018, parent=mallow_root)

bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_apply=True)
print("STAGE23_PROPS_READY:", OUT_GLB)
