"""
Day 01《借点光！》专业 Blender 5.3 建模、布景、导出与渲染脚本
- 严格遵循公制尺度 (1m = 1 Unity/WebGL Unit)
- Collection 分层清晰，所有硬表面均施加规范 Bevel 与平滑着色
- 零外部贴图依赖，全程序化精细 PBR 材质 + 真实光学玻璃 (IOR=1.52)
- 输出：
  1. blend/Day01_Stage01_SunnyCourtyard.blend
  2. exports/Day01_Stage01_Diorama.glb
  3. exports/Kit_OpticalProps.glb
  4. renders/01_hero_isometric.png
  5. renders/02_kit_of_parts_sheet.png
  6. renders/03_closeup_mirror_cat.png
"""
import os
import math
import bpy
import bmesh
from mathutils import Vector, Euler

BASE_DIR = r"d:\Gemini\每天一个小游\Day01_借点光\3d_assets"
BLEND_DIR = os.path.join(BASE_DIR, "blend")
EXPORT_DIR = os.path.join(BASE_DIR, "exports")
RENDER_DIR = os.path.join(BASE_DIR, "renders")
for d in (BLEND_DIR, EXPORT_DIR, RENDER_DIR):
    os.makedirs(d, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_collection(name, parent=None):
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def link_to(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def hex_rgba(hex_str, alpha=1.0):
    h = hex_str.lstrip("#")
    r = int(h[0:2], 16) / 255.0
    g = int(h[2:4], 16) / 255.0
    b = int(h[4:6], 16) / 255.0
    # sRGB -> Linear
    def s2l(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (s2l(r), s2l(g), s2l(b), alpha)


def make_mat(name, color_hex, roughness=0.65, metallic=0.0, bump_scale=0.0, bump_strength=0.0,
             subsurface=0.0, transmission=0.0, ior=1.45, emission_hex=None, emission_strength=0.0,
             alpha=1.0, coat=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba(color_hex)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["IOR"].default_value = ior
    bsdf.inputs["Alpha"].default_value = alpha
    if subsurface > 0:
        bsdf.inputs["Subsurface Weight"].default_value = subsurface
        bsdf.inputs["Subsurface Scale"].default_value = 0.04
    if transmission > 0:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.12
    if emission_hex and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = hex_rgba(emission_hex)
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    if bump_scale > 0 and bump_strength > 0:
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = bump_scale
        noise.inputs["Detail"].default_value = 5.0
        noise.inputs["Roughness"].default_value = 0.65
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.015
        nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def make_beam_mat(name, color_hex, strength=3.5, alpha=0.22):
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    trans = nt.nodes.new("ShaderNodeBsdfTransparent")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = hex_rgba(color_hex)
    emit.inputs["Strength"].default_value = strength
    # Fresnel / LayerWeight 让光束中间明亮边缘羽化柔和！
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.45
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = alpha
    nt.links.new(lw.outputs["Facing"], inv.inputs[1])
    nt.links.new(inv.outputs["Value"], mul.inputs[0])
    nt.links.new(mul.outputs["Value"], mix.inputs["Fac"])
    nt.links.new(trans.outputs["BSDF"], mix.inputs[1])
    nt.links.new(emit.outputs["Emission"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def set_smooth(obj):
    if obj.type != "MESH" or not obj.data:
        return
    for p in obj.data.polygons:
        p.use_smooth = True


def add_bevel(obj, width=0.02, segments=3):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(32)
    mod.harden_normals = False
    set_smooth(obj)
    return mod


def add_subsurf(obj, levels=2):
    mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    set_smooth(obj)
    return mod


def create_box(name, size, loc, col, mat, rot=(0, 0, 0), bevel=0.02, segments=3, parent=None):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    if mat:
        obj.data.materials.append(mat)
    link_to(obj, col)
    if parent:
        obj.parent = parent
    if bevel > 0:
        add_bevel(obj, bevel, segments)
    else:
        set_smooth(obj)
    return obj


def create_cyl(name, radius, depth, loc, col, mat, rot=(0, 0, 0), verts=32, bevel=0.012, parent=None):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=verts,
        radius1=radius, radius2=radius, depth=depth
    )
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    if mat:
        obj.data.materials.append(mat)
    link_to(obj, col)
    if parent:
        obj.parent = parent
    if bevel > 0:
        add_bevel(obj, bevel, 2)
    else:
        set_smooth(obj)
    return obj


def create_sphere(name, radius, loc, col, mat, scale=(1, 1, 1), rot=(0, 0, 0), segs=24, rings=16, parent=None):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    if mat:
        obj.data.materials.append(mat)
    link_to(obj, col)
    if parent:
        obj.parent = parent
    set_smooth(obj)
    return obj


def create_torus_ring(name, major_r, minor_r, loc, col, mat, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=32, minor_segments=14,
        major_radius=major_r, minor_radius=minor_r,
        location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    link_to(obj, col)
    if parent:
        obj.parent = parent
    set_smooth(obj)
    return obj


def create_optical_lens_mesh(name, radius, center_thick, edge_thick, col, mat, loc, rot=(0, 0, 0), parent=None):
    """
    通过真实回转体轮廓精确生成双凸透镜 (center_thick > edge_thick)
    或双凹透镜 (center_thick < edge_thick)，干净全四边形网格！
    """
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    radial_steps = 12
    angle_steps = 40

    def half_z(r_norm):
        # 抛物球面近似：中心到边缘平滑曲率变化
        t = r_norm * r_norm
        return 0.5 * (center_thick * (1.0 - t) + edge_thick * t)

    top_rings = []
    bot_rings = []
    v_top_center = bm.verts.new((0.0, 0.0, half_z(0.0)))
    v_bot_center = bm.verts.new((0.0, 0.0, -half_z(0.0)))

    for ri in range(1, radial_steps + 1):
        rn = ri / radial_steps
        r = radius * rn
        hz = half_z(rn)
        tr = []
        br = []
        for ai in range(angle_steps):
            ang = 2.0 * math.pi * ai / angle_steps
            x = r * math.cos(ang)
            y = r * math.sin(ang)
            tr.append(bm.verts.new((x, y, hz)))
            br.append(bm.verts.new((x, y, -hz)))
        top_rings.append(tr)
        bot_rings.append(br)

    # 顶面和底面扇区
    for ai in range(angle_steps):
        an = (ai + 1) % angle_steps
        bm.faces.new((v_top_center, top_rings[0][ai], top_rings[0][an]))
        bm.faces.new((v_bot_center, bot_rings[0][an], bot_rings[0][ai]))

    for ri in range(radial_steps - 1):
        for ai in range(angle_steps):
            an = (ai + 1) % angle_steps
            bm.faces.new((top_rings[ri][ai], top_rings[ri + 1][ai], top_rings[ri + 1][an], top_rings[ri][an]))
            bm.faces.new((bot_rings[ri][an], bot_rings[ri + 1][an], bot_rings[ri + 1][ai], bot_rings[ri][ai]))

    # 外侧柱面边沿
    outer_t = top_rings[-1]
    outer_b = bot_rings[-1]
    for ai in range(angle_steps):
        an = (ai + 1) % angle_steps
        bm.faces.new((outer_t[ai], outer_b[ai], outer_b[an], outer_t[an]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    if mat:
        obj.data.materials.append(mat)
    link_to(obj, col)
    if parent:
        obj.parent = parent
    set_smooth(obj)
    return obj


# ==================== 模块化核心资产构造器 ====================

def build_rotatable_mirror(prefix, loc, yaw_rad, col, mats):
    """Hero Prop 1: 专业可旋转庭院小圆镜（轴心精准在底座与旋转中心）"""
    root = bpy.data.objects.new(prefix + "_Root", None)
    root.location = Vector(loc)
    root.rotation_euler = Euler((0, 0, yaw_rad), "XYZ")
    link_to(root, col)

    # 铸铁阶梯底座
    create_cyl(prefix + "_BaseLow", 0.34, 0.08, (0, 0, 0.04), col, mats["iron"], bevel=0.015, parent=root)
    create_cyl(prefix + "_BaseMid", 0.24, 0.07, (0, 0, 0.11), col, mats["iron"], bevel=0.012, parent=root)
    # 黄铜立柱与旋转轴套
    create_cyl(prefix + "_Stem", 0.045, 0.36, (0, 0, 0.30), col, mats["brass"], bevel=0.008, parent=root)
    # U 型黄铜托架
    create_box(prefix + "_YokeBar", (0.94, 0.07, 0.055), (0, 0, 0.46), col, mats["brass"], bevel=0.012, parent=root)
    create_box(prefix + "_YokeArmL", (0.055, 0.07, 0.48), (-0.445, 0, 0.70), col, mats["brass"], bevel=0.012, parent=root)
    create_box(prefix + "_YokeArmR", (0.055, 0.07, 0.48), (0.445, 0, 0.70), col, mats["brass"], bevel=0.012, parent=root)

    # 圆镜主体（中心高度 Z=0.92m，镜面朝 +Y 法线方向）
    mirror_z = 0.92
    # 实木圆背框
    create_cyl(prefix + "_FrameBack", 0.42, 0.065, (0, -0.02, mirror_z), col, mats["wood_dark"],
               rot=(math.pi / 2, 0, 0), verts=40, bevel=0.015, parent=root)
    # 黄铜精致外环
    create_torus_ring(prefix + "_BrassRim", 0.415, 0.032, (0, 0.01, mirror_z), col, mats["brass"],
                      rot=(math.pi / 2, 0, 0), parent=root)
    # 真实高反射平面镜面
    create_cyl(prefix + "_MirrorGlass", 0.39, 0.018, (0, 0.022, mirror_z), col, mats["mirror"],
               rot=(math.pi / 2, 0, 0), verts=40, bevel=0.003, parent=root)
    # 两侧可抓握的暖金圆环旋钮（呼应游戏交互把手！）
    create_cyl(prefix + "_KnobShaftL", 0.022, 0.14, (-0.50, 0, mirror_z), col, mats["brass"],
               rot=(0, math.pi / 2, 0), bevel=0.004, parent=root)
    create_cyl(prefix + "_KnobShaftR", 0.022, 0.14, (0.50, 0, mirror_z), col, mats["brass"],
               rot=(0, math.pi / 2, 0), bevel=0.004, parent=root)
    create_torus_ring(prefix + "_HandleRingL", 0.085, 0.022, (-0.59, 0, mirror_z), col, mats["handle_gold"],
                      rot=(math.pi / 2, 0, 0), parent=root)
    create_torus_ring(prefix + "_HandleRingR", 0.085, 0.022, (0.59, 0, mirror_z), col, mats["handle_gold"],
                      rot=(math.pi / 2, 0, 0), parent=root)
    return root


def build_magnifying_glass(prefix, loc, col, mats):
    """Hero Prop 2: 木柄黄铜双凸放大镜（真实双凸玻璃实体 IOR=1.52）"""
    root = bpy.data.objects.new(prefix + "_Root", None)
    root.location = Vector(loc)
    link_to(root, col)

    # 底座滑轨座
    create_box(prefix + "_Stand", (0.48, 0.24, 0.08), (0, 0, 0.04), col, mats["wood_mid"], bevel=0.016, parent=root)
    # 车削木手柄
    create_cyl(prefix + "_Handle", 0.055, 0.42, (0, 0, 0.27), col, mats["wood_dark"], bevel=0.015, parent=root)
    create_cyl(prefix + "_Collar", 0.068, 0.06, (0, 0, 0.49), col, mats["brass"], bevel=0.008, parent=root)
    # 黄铜外圈 + 真实双凸玻璃透镜
    lens_z = 0.94
    create_torus_ring(prefix + "_Rim", 0.42, 0.036, (0, 0, lens_z), col, mats["brass"],
                      rot=(math.pi / 2, 0, 0), parent=root)
    create_optical_lens_mesh(prefix + "_ConvexGlass", 0.40, 0.14, 0.025, col, mats["glass_convex"],
                             (0, 0, lens_z), rot=(math.pi / 2, 0, 0), parent=root)
    return root


def build_concave_lens_prop(prefix, loc, col, mats):
    """Hero Prop 3: 紫铜框双凹透镜（近视镜原理主角，中间薄两边厚！）"""
    root = bpy.data.objects.new(prefix + "_Root", None)
    root.location = Vector(loc)
    link_to(root, col)

    create_box(prefix + "_Stand", (0.48, 0.24, 0.08), (0, 0, 0.04), col, mats["wood_mid"], bevel=0.016, parent=root)
    create_cyl(prefix + "_Stem", 0.042, 0.42, (0, 0, 0.27), col, mats["violet_metal"], bevel=0.008, parent=root)
    lens_z = 0.94
    create_torus_ring(prefix + "_Rim", 0.42, 0.042, (0, 0, lens_z), col, mats["violet_metal"],
                      rot=(math.pi / 2, 0, 0), parent=root)
    # 中心 0.03m 薄，边缘 0.14m 厚！
    create_optical_lens_mesh(prefix + "_ConcaveGlass", 0.40, 0.028, 0.14, col, mats["glass_concave"],
                             (0, 0, lens_z), rot=(math.pi / 2, 0, 0), parent=root)
    return root


def build_convex_road_mirror(prefix, loc, col, mats):
    """Hero Prop 4: 街头橘色广角凸面镜（带遮雨帽沿与斑马纹立柱）"""
    root = bpy.data.objects.new(prefix + "_Root", None)
    root.location = Vector(loc)
    link_to(root, col)

    create_cyl(prefix + "_Base", 0.26, 0.09, (0, 0, 0.045), col, mats["iron"], bevel=0.015, parent=root)
    # 黑黄安全警示立柱
    for i in range(5):
        m = mats["safety_yellow"] if i % 2 == 0 else mats["iron"]
        create_cyl(f"{prefix}_Pole_{i}", 0.042, 0.17, (0, 0, 0.17 + i * 0.17), col, m, bevel=0.004, parent=root)

    mz = 1.06
    # 橘色外壳背碗
    create_sphere(prefix + "_OrangeShell", 0.43, (0, -0.04, mz), col, mats["safety_orange"],
                  scale=(1.0, 0.45, 1.0), parent=root)
    # 顶部小遮雨檐
    create_torus_ring(prefix + "_OrangeRim", 0.42, 0.04, (0, 0.02, mz), col, mats["safety_orange"],
                      rot=(math.pi / 2, 0, 0), parent=root)
    # 外凸球面高反射镜面
    create_sphere(prefix + "_ConvexMirror", 0.39, (0, 0.02, mz), col, mats["mirror"],
                  scale=(1.0, 0.34, 1.0), parent=root)
    return root


def build_sleeping_orange_cat(loc, yaw_rad, col, mats):
    """Hero Character: 温暖可爱的蜷睡小橘猫（柔和细分塑形，零恐怖）"""
    root = bpy.data.objects.new("Hero_OrangeCat_Root", None)
    root.location = Vector(loc)
    root.rotation_euler = Euler((0, 0, yaw_rad), "XYZ")
    link_to(root, col)

    # 蜷成一团的饱满橘猫身体
    body = create_sphere("Cat_Body", 0.30, (0, 0, 0.19), col, mats["cat_orange"], scale=(1.18, 0.92, 0.72), parent=root)
    add_subsurf(body, 1)
    # 背部 3 道深橘虎斑条纹
    for i, x_off in enumerate((-0.11, 0.0, 0.11)):
        create_sphere(f"Cat_Stripe_{i}", 0.22, (x_off, 0, 0.24), col, mats["cat_stripe"],
                      scale=(0.24, 0.88, 0.65), parent=root)
    # 白毛绒胸脯与前爪
    create_sphere("Cat_Chest", 0.16, (0.20, 0.12, 0.13), col, mats["cat_cream"], scale=(0.9, 0.85, 0.72), parent=root)
    create_sphere("Cat_PawL", 0.08, (0.31, 0.09, 0.065), col, mats["cat_cream"], scale=(1.2, 0.85, 0.65), parent=root)
    create_sphere("Cat_PawR", 0.08, (0.28, -0.05, 0.065), col, mats["cat_cream"], scale=(1.2, 0.85, 0.65), parent=root)

    # 微微侧头靠爪睡觉的大圆脑袋
    hx, hy, hz = 0.24, 0.14, 0.24
    head = create_sphere("Cat_Head", 0.21, (hx, hy, hz), col, mats["cat_orange"], scale=(1.02, 1.05, 0.92), parent=root)
    add_subsurf(head, 1)
    # 奶白小脸颊
    create_sphere("Cat_Muzzle", 0.11, (hx + 0.12, hy + 0.06, hz - 0.04), col, mats["cat_cream"],
                  scale=(0.85, 1.0, 0.72), parent=root)
    # 粉嫩小三角鼻
    create_sphere("Cat_Nose", 0.028, (hx + 0.19, hy + 0.08, hz - 0.02), col, mats["cat_pink"],
                  scale=(0.8, 1.1, 0.8), parent=root)
    # 闭眼微笑小眼线
    create_box("Cat_EyeL", (0.015, 0.06, 0.012), (hx + 0.16, hy + 0.13, hz + 0.02), col, mats["iron"],
               rot=(0.15, 0, 0.3), bevel=0.004, parent=root)
    create_box("Cat_EyeR", (0.015, 0.06, 0.012), (hx + 0.17, hy - 0.01, hz + 0.02), col, mats["iron"],
               rot=(-0.15, 0, -0.2), bevel=0.004, parent=root)

    # 一对圆润三角猫耳 + 粉内耳
    for side, sgn in (("L", 1), ("R", -1)):
        ex = hx - 0.02
        ey = hy + sgn * 0.13
        ez = hz + 0.16
        mesh = bpy.data.meshes.new(f"Cat_Ear_{side}_Mesh")
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.08, radius2=0.015, depth=0.14)
        bm.to_mesh(mesh)
        bm.free()
        ear = bpy.data.objects.new(f"Cat_Ear_{side}", mesh)
        ear.location = Vector((ex, ey, ez))
        ear.rotation_euler = Euler((sgn * 0.35, -0.18, 0.2), "XYZ")
        ear.data.materials.append(mats["cat_orange"])
        link_to(ear, col)
        ear.parent = root
        set_smooth(ear)

        # 粉内耳
        create_sphere(f"Cat_InnerEar_{side}", 0.042, (ex + 0.025, ey - sgn * 0.01, ez - 0.01),
                      col, mats["cat_pink"], scale=(0.5, 0.8, 1.1), parent=root)

    # 围在身边的蓬松大尾巴（多球平滑过渡）
    tail_pts = [(-0.28, -0.05, 0.11), (-0.34, 0.08, 0.09), (-0.26, 0.24, 0.085),
                (-0.12, 0.31, 0.08), (0.04, 0.31, 0.08)]
    for i, tp in enumerate(tail_pts):
        m = mats["cat_cream"] if i == len(tail_pts) - 1 else (mats["cat_stripe"] if i % 2 == 1 else mats["cat_orange"])
        create_sphere(f"Cat_Tail_{i}", 0.072 - i * 0.004, tp, col, m, scale=(1.15, 0.95, 0.85), parent=root)

    return root


def build_sunflower_pot(name, loc, scale_f, col, mats):
    """红陶花盆 + 16片立体暖黄花瓣向日葵"""
    root = bpy.data.objects.new(name + "_Root", None)
    root.location = Vector(loc)
    root.scale = Vector((scale_f, scale_f, scale_f))
    link_to(root, col)

    # 锥形红陶盆 + 盆口厚翻边
    mesh = bpy.data.meshes.new(name + "_PotMesh")
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.16, radius2=0.22, depth=0.30)
    bm.to_mesh(mesh)
    bm.free()
    pot = bpy.data.objects.new(name + "_Pot", mesh)
    pot.location = Vector((0, 0, 0.15))
    pot.data.materials.append(mats["terracotta"])
    link_to(pot, col)
    pot.parent = root
    add_bevel(pot, 0.012, 2)

    create_torus_ring(name + "_PotRim", 0.22, 0.028, (0, 0, 0.295), col, mats["terracotta"], parent=root)
    create_cyl(name + "_Soil", 0.195, 0.04, (0, 0, 0.275), col, mats["soil"], bevel=0.005, parent=root)

    # 绿茎 + 两片大叶子
    create_cyl(name + "_Stem", 0.024, 0.56, (0, 0, 0.55), col, mats["stem_green"], bevel=0.004, parent=root)
    create_sphere(name + "_LeafL", 0.11, (-0.11, 0.02, 0.52), col, mats["leaf_light"],
                  scale=(1.35, 0.75, 0.18), rot=(0, -0.35, 0.2), parent=root)
    create_sphere(name + "_LeafR", 0.11, (0.11, -0.02, 0.62), col, mats["leaf_light"],
                  scale=(1.35, 0.75, 0.18), rot=(0, 0.35, -0.2), parent=root)

    # 向日葵花盘朝向微倾斜
    head_empty = bpy.data.objects.new(name + "_Head", None)
    head_empty.location = Vector((0, 0, 0.85))
    head_empty.rotation_euler = Euler((math.radians(65), 0, math.radians(-28)), "XYZ")
    link_to(head_empty, col)
    head_empty.parent = root

    create_sphere(name + "_Center", 0.13, (0, 0, 0), col, mats["sunflower_brown"], scale=(1, 1, 0.42), parent=head_empty)
    petals = 16
    for i in range(petals):
        a = 2 * math.pi * i / petals
        px = math.cos(a) * 0.19
        py = math.sin(a) * 0.19
        create_sphere(f"{name}_Petal_{i}", 0.085, (px, py, -0.01), col, mats["sunflower_yellow"],
                      scale=(1.3, 0.48, 0.16), rot=(0, 0, a), parent=head_empty)
    return root


def build_bush_cluster(name, loc, scale_f, col, mats):
    """云朵般柔和低多边形微缩灌木丛"""
    root = bpy.data.objects.new(name, None)
    root.location = Vector(loc)
    root.scale = Vector((scale_f, scale_f, scale_f))
    link_to(root, col)
    blobs = [
        ((0, 0, 0.28), 0.34, mats["bush_dark"]),
        ((0.26, 0.12, 0.22), 0.26, mats["bush_mid"]),
        ((-0.24, 0.14, 0.24), 0.25, mats["bush_mid"]),
        ((0.06, -0.22, 0.21), 0.24, mats["bush_light"]),
        ((-0.08, 0.04, 0.44), 0.23, mats["bush_light"])
    ]
    for i, (p, r, m) in enumerate(blobs):
        create_sphere(f"{name}_B{i}", r, p, col, m, scale=(1.08, 1.04, 0.88), segs=18, rings=12, parent=root)
    return root


def build_light_beam_cylinder(name, p1, p2, radius, col, mat):
    """在两点之间构建柔和体积光束圆柱"""
    v1 = Vector(p1)
    v2 = Vector(p2)
    diff = v2 - v1
    length = diff.length
    mid = (v1 + v2) * 0.5
    quat = diff.to_track_quat("Z", "Y")
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=28, radius1=radius, radius2=radius * 1.18, depth=length)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = mid
    obj.rotation_euler = quat.to_euler()
    obj.data.materials.append(mat)
    # 关闭阴影投射，避免光束自己挡住阳光！
    obj.visible_shadow = False
    link_to(obj, col)
    set_smooth(obj)
    return obj


# ==================== 主建造流程 ====================

def build_all():
    clear_scene()
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    # Collection 分层
    col_cam = ensure_collection("00_Cameras_Lights")
    col_base = ensure_collection("01_Diorama_Base")
    col_arch = ensure_collection("02_Architecture")
    col_hero = ensure_collection("03_Hero_Optical_Props")
    col_char = ensure_collection("04_Characters_Foliage")
    col_kit = ensure_collection("05_Kit_Of_Parts_Stage")

    # 统一低饱和暖阳光 PBR 材质库
    mats = {
        "grass":            make_mat("M_Grass", "#7AB562", roughness=0.88, bump_scale=35, bump_strength=0.08),
        "soil":             make_mat("M_Soil", "#855C3E", roughness=0.92, bump_scale=28, bump_strength=0.14),
        "wood_frame":       make_mat("M_WoodFrame", "#A66E44", roughness=0.52, bump_scale=18, bump_strength=0.05),
        "wood_mid":         make_mat("M_WoodMid", "#C9925D", roughness=0.56, bump_scale=22, bump_strength=0.05),
        "wood_dark":        make_mat("M_WoodDark", "#7C4E2C", roughness=0.46, bump_scale=20, bump_strength=0.05),
        "stone":            make_mat("M_StonePath", "#E5DDD0", roughness=0.82, bump_scale=24, bump_strength=0.10),
        "brick":            make_mat("M_BrickWall", "#D27958", roughness=0.78, bump_scale=30, bump_strength=0.12),
        "roof_tile":        make_mat("M_RoofTile", "#C75E3E", roughness=0.68, bump_scale=24, bump_strength=0.08),
        "terracotta":       make_mat("M_Terracotta", "#CF6E4C", roughness=0.72, bump_scale=32, bump_strength=0.08),
        "cushion":          make_mat("M_CushionCream", "#F7EBD5", roughness=0.86, bump_scale=45, bump_strength=0.05),
        "cushion_trim":     make_mat("M_CushionRed", "#D96652", roughness=0.82),
        "iron":             make_mat("M_CastIron", "#3B4452", roughness=0.42, metallic=0.85),
        "brass":            make_mat("M_BrushedBrass", "#DDA94A", roughness=0.22, metallic=0.92),
        "handle_gold":      make_mat("M_HandleGold", "#F5BE3D", roughness=0.26, metallic=0.82, coat=0.4),
        "violet_metal":     make_mat("M_VioletMetal", "#7C63C9", roughness=0.30, metallic=0.75),
        "safety_orange":    make_mat("M_SafetyOrange", "#EC6B24", roughness=0.32, metallic=0.08, coat=0.35),
        "safety_yellow":    make_mat("M_SafetyYellow", "#F4C430", roughness=0.36),
        "mirror":           make_mat("M_MirrorGlass", "#F6FBFF", roughness=0.015, metallic=1.0),
        "glass_convex":     make_mat("M_GlassConvex", "#C8EEFF", roughness=0.03, transmission=0.92, ior=1.52, coat=0.5),
        "glass_concave":    make_mat("M_GlassConcave", "#E0D1FF", roughness=0.03, transmission=0.92, ior=1.52, coat=0.5),
        "cat_orange":       make_mat("M_CatOrange", "#EE9442", roughness=0.76, subsurface=0.25),
        "cat_stripe":       make_mat("M_CatStripe", "#C46322", roughness=0.78, subsurface=0.18),
        "cat_cream":        make_mat("M_CatCream", "#FFF5E4", roughness=0.80, subsurface=0.22),
        "cat_pink":         make_mat("M_CatPink", "#F2A1A8", roughness=0.62, subsurface=0.30),
        "stem_green":       make_mat("M_StemGreen", "#5A9B47", roughness=0.72),
        "leaf_light":       make_mat("M_LeafLight", "#7AC257", roughness=0.68),
        "sunflower_brown":  make_mat("M_SunflowerBrown", "#5A3821", roughness=0.90, bump_scale=60, bump_strength=0.18),
        "sunflower_yellow": make_mat("M_SunflowerYellow", "#F8C42B", roughness=0.58),
        "bush_dark":        make_mat("M_BushDark", "#4E8D47", roughness=0.84),
        "bush_mid":         make_mat("M_BushMid", "#69AD56", roughness=0.82),
        "bush_light":       make_mat("M_BushLight", "#88C968", roughness=0.80),
        "studio_bg":        make_mat("M_StudioBg", "#F4EFE6", roughness=0.88),
        "sun_beam":         make_beam_mat("M_SunBeam", "#FFE680", strength=4.2, alpha=0.16),
        "sun_beam_core":    make_beam_mat("M_SunBeamCore", "#FFF7CC", strength=7.5, alpha=0.34),
        "sun_spot":         make_beam_mat("M_SunSpot", "#FFF099", strength=4.5, alpha=0.30),
    }

    # ==================== 1. 微缩展示盒底座 (8.0m × 5.2m) ====================
    create_box("Base_WoodFrame", (8.24, 5.44, 0.14), (0, 0, -0.35), col_base, mats["wood_frame"], bevel=0.035)
    create_box("Base_SoilLayer", (8.00, 5.20, 0.28), (0, 0, -0.14), col_base, mats["soil"], bevel=0.03)
    create_box("Base_GrassTop", (8.08, 5.28, 0.10), (0, 0, 0.03), col_base, mats["grass"], bevel=0.035)

    # 蜿蜒石板小径（从西侧花窗通向圆镜再到凉亭）
    stones = [
        (-2.9, -0.8, 0.72, 0.56, 0.12),
        (-2.0, -0.7, 0.68, 0.52, -0.08),
        (-1.1, -0.6, 0.74, 0.58, 0.06),
        (0.55, -0.35, 0.66, 0.50, 0.24),
        (1.12, -0.18, 0.64, 0.48, 0.32),
    ]
    for i, (sx, sy, sw, sd, srot) in enumerate(stones):
        create_box(f"Path_Stone_{i}", (sw, sd, 0.06), (sx, sy, 0.075), col_base, mats["stone"],
                   rot=(0, 0, srot), bevel=0.025)

    # ==================== 2. 庭院建筑：阳光木凉亭 + 红砖矮墙 ====================
    # 2a. 阳光木凉亭 (右上角 x=2.25, y=0.95)
    px, py = 2.25, 0.95
    pav = bpy.data.objects.new("Pavilion_Root", None)
    pav.location = Vector((px, py, 0.08))
    link_to(pav, col_arch)

    # 抬高木甲板 + 台阶
    create_box("Pav_Deck", (2.35, 2.15, 0.16), (0, 0, 0.08), col_arch, mats["wood_mid"], bevel=0.02, parent=pav)
    create_box("Pav_Step", (0.95, 0.36, 0.08), (-0.45, -1.16, 0.04), col_arch, mats["wood_mid"], bevel=0.015, parent=pav)

    # 4 根木柱 + 石柱础
    for i, (cx, cy) in enumerate(((-0.98, -0.88), (0.98, -0.88), (-0.98, 0.88), (0.98, 0.88))):
        create_box(f"Pav_Plinth_{i}", (0.24, 0.24, 0.12), (cx, cy, 0.20), col_arch, mats["stone"], bevel=0.02, parent=pav)
        create_box(f"Pav_Post_{i}", (0.14, 0.14, 1.92), (cx, cy, 1.18), col_arch, mats["wood_dark"], bevel=0.018, parent=pav)

    # 顶部横梁
    create_box("Pav_BeamF", (2.28, 0.14, 0.16), (0, -0.88, 2.14), col_arch, mats["wood_dark"], bevel=0.018, parent=pav)
    create_box("Pav_BeamB", (2.28, 0.14, 0.16), (0, 0.88, 2.14), col_arch, mats["wood_dark"], bevel=0.018, parent=pav)
    create_box("Pav_BeamL", (0.14, 2.08, 0.16), (-0.98, 0, 2.14), col_arch, mats["wood_dark"], bevel=0.018, parent=pav)
    create_box("Pav_BeamR", (0.14, 2.08, 0.16), (0.98, 0, 2.14), col_arch, mats["wood_dark"], bevel=0.018, parent=pav)

    # 双坡叠层陶土瓦屋顶（人字坡）
    slope_ang = math.radians(24)
    create_box("Pav_RoofL", (2.75, 1.38, 0.09), (0, -0.58, 2.46), col_arch, mats["roof_tile"],
               rot=(slope_ang, 0, 0), bevel=0.02, parent=pav)
    create_box("Pav_RoofR", (2.75, 1.38, 0.09), (0, 0.58, 2.46), col_arch, mats["roof_tile"],
               rot=(-slope_ang, 0, 0), bevel=0.02, parent=pav)
    # 屋脊圆瓦
    create_cyl("Pav_Ridge", 0.09, 2.80, (0, 0, 2.74), col_arch, mats["roof_tile"],
               rot=(0, math.pi / 2, 0), bevel=0.015, parent=pav)
    # 瓦楞条细节
    for ri in range(-5, 6):
        rx = ri * 0.24
        create_cyl(f"Pav_RibF_{ri}", 0.032, 1.34, (rx, -0.58, 2.51), col_arch, mats["terracotta"],
                   rot=(math.pi / 2 + slope_ang, 0, 0), verts=12, bevel=0, parent=pav)
        create_cyl(f"Pav_RibB_{ri}", 0.032, 1.34, (rx, 0.58, 2.51), col_arch, mats["terracotta"],
                   rot=(math.pi / 2 - slope_ang, 0, 0), verts=12, bevel=0, parent=pav)

    # 凉亭内温暖软坐垫
    create_box("Pav_Cushion", (1.28, 1.08, 0.14), (-0.05, -0.05, 0.23), col_arch, mats["cushion"],
               bevel=0.06, segments=4, parent=pav)
    create_box("Pav_CushionBand", (1.30, 0.22, 0.145), (-0.05, -0.05, 0.23), col_arch, mats["cushion_trim"],
               bevel=0.04, segments=3, parent=pav)

    # 2b. 北侧与西侧红砖庭院矮墙（带阳光花窗缺口）
    # 北墙段（西半段）
    create_box("Wall_North_W", (3.95, 0.34, 1.18), (-1.75, 2.28, 0.65), col_arch, mats["brick"], bevel=0.02)
    create_box("Wall_North_Cap", (4.05, 0.42, 0.10), (-1.75, 2.28, 1.28), col_arch, mats["stone"], bevel=0.02)
    # 西墙两段（中间留阳光入射花窗缺口！）
    create_box("Wall_West_N", (0.34, 1.45, 1.18), (-3.68, 1.50, 0.65), col_arch, mats["brick"], bevel=0.02)
    create_box("Wall_West_CapN", (0.42, 1.54, 0.10), (-3.68, 1.50, 1.28), col_arch, mats["stone"], bevel=0.02)
    create_box("Wall_West_S", (0.34, 1.45, 0.72), (-3.68, -1.48, 0.42), col_arch, mats["brick"], bevel=0.02)
    create_box("Wall_West_CapS", (0.42, 1.54, 0.10), (-3.68, -1.48, 0.82), col_arch, mats["stone"], bevel=0.02)

    # 院角小木长椅
    bench = bpy.data.objects.new("Courtyard_Bench", None)
    bench.location = Vector((-1.95, 1.55, 0.08))
    link_to(bench, col_arch)
    create_box("Bench_Seat", (1.35, 0.44, 0.07), (0, 0, 0.42), col_arch, mats["wood_mid"], bevel=0.015, parent=bench)
    create_box("Bench_Back", (1.35, 0.06, 0.34), (0, 0.18, 0.68), col_arch, mats["wood_mid"], rot=(-0.15, 0, 0), bevel=0.014, parent=bench)
    create_box("Bench_LegL", (0.08, 0.38, 0.40), (-0.52, 0, 0.20), col_arch, mats["wood_dark"], bevel=0.01, parent=bench)
    create_box("Bench_LegR", (0.08, 0.38, 0.40), (0.52, 0, 0.20), col_arch, mats["wood_dark"], bevel=0.01, parent=bench)

    # ==================== 3. 核心交互圆镜 + 真实反射阳光光束 ====================
    mirror_pos = Vector((-0.35, -0.55, 0.08))
    mirror_center = mirror_pos + Vector((0, 0, 0.92))
    sun_entry = Vector((-3.95, 0.65, 2.25))  # 左侧高处射入阳光起点
    cat_world = Vector((2.20, 0.90, 0.56))   # 凉亭内瞌睡小橘猫中心

    # 严格按入射与反射角平分线计算镜面法线朝向！
    v_in = (sun_entry - mirror_center).normalized()
    v_out = (cat_world - mirror_center).normalized()
    normal_xy = Vector((v_in.x + v_out.x, v_in.y + v_out.y, 0)).normalized()
    # 默认镜面朝 +Y，故绕 Z 旋转 yaw 使 (0,1) -> normal_xy
    mirror_yaw = math.atan2(normal_xy.y, normal_xy.x) - math.pi / 2

    build_rotatable_mirror("Hero_Mirror_Stage01", mirror_pos, mirror_yaw, col_hero, mats)

    # 光束精准落在镜面玻璃前表面 (+0.045m)，绝不捅穿木背板！
    beam_hit = mirror_center + normal_xy * 0.045
    build_light_beam_cylinder("SunBeam_In_Outer", sun_entry, beam_hit, 0.095, col_hero, mats["sun_beam"])
    build_light_beam_cylinder("SunBeam_In_Core", sun_entry, beam_hit, 0.036, col_hero, mats["sun_beam_core"])
    build_light_beam_cylinder("SunBeam_Out_Outer", beam_hit, cat_world, 0.105, col_hero, mats["sun_beam"])
    build_light_beam_cylinder("SunBeam_Out_Core", beam_hit, cat_world, 0.040, col_hero, mats["sun_beam_core"])
    spot = create_cyl("SunSpot_Glow", 0.44, 0.008, (cat_world.x, cat_world.y, 0.386), col_hero, mats["sun_spot"], bevel=0)
    spot.visible_shadow = False

    # ==================== 4. 瞌睡小橘猫 + 向日葵盆栽 + 灌木布景 ====================
    build_sleeping_orange_cat((2.20, 0.90, 0.38), math.radians(-125), col_char, mats)

    build_sunflower_pot("Sunflower_A", (-2.75, 1.65, 0.08), 1.05, col_char, mats)
    build_sunflower_pot("Sunflower_B", (-0.62, 1.72, 0.08), 0.92, col_char, mats)
    build_sunflower_pot("Sunflower_C", (3.35, -0.75, 0.08), 0.96, col_char, mats)

    build_bush_cluster("Bush_NW", (-3.25, 1.85, 0.05), 1.05, col_char, mats)
    build_bush_cluster("Bush_NE", (0.55, 1.98, 0.05), 0.95, col_char, mats)
    build_bush_cluster("Bush_SW", (-3.15, -1.95, 0.05), 0.88, col_char, mats)
    build_bush_cluster("Bush_SE", (3.30, -1.75, 0.05), 1.02, col_char, mats)

    # ==================== 5. 专业 Kit-of-Parts 光学核心道具棚拍区 (Y = -12m) ====================
    kit_y = -12.0
    # 浅米色棚拍台面与宽幅弧形背板
    create_box("Studio_Floor", (12.0, 5.4, 0.16), (0, kit_y, -0.08), col_kit, mats["studio_bg"], bevel=0.02)
    create_box("Studio_Backdrop", (12.0, 0.18, 4.4), (0, kit_y + 2.4, 2.0), col_kit, mats["studio_bg"], bevel=0.04)

    # 4 件核心光学道具居中完整排布，并微转立体角度展现镜片真实厚度！
    kit_mirror = build_rotatable_mirror("Kit_PlaneMirror", (-2.25, kit_y, 0.0), math.radians(-156), col_kit, mats)
    kit_convex = build_magnifying_glass("Kit_ConvexLens", (-0.75, kit_y, 0.0), col_kit, mats)
    kit_convex.rotation_euler = Euler((0, 0, math.radians(-22)), "XYZ")
    kit_concave = build_concave_lens_prop("Kit_ConcaveLens", (0.75, kit_y, 0.0), col_kit, mats)
    kit_concave.rotation_euler = Euler((0, 0, math.radians(22)), "XYZ")
    kit_road = build_convex_road_mirror("Kit_RoadConvexMirror", (2.25, kit_y, 0.0), col_kit, mats)
    kit_road.rotation_euler = Euler((0, 0, math.radians(-156)), "XYZ")

    # ==================== 6. 电影级暖阳光打光与世界环境 ====================
    world = bpy.data.worlds.new("SunnyWorld")
    scene.world = world
    wnt = world.node_tree
    bg = wnt.nodes.get("Background")
    bg.inputs["Color"].default_value = hex_rgba("#CBE7FA")
    bg.inputs["Strength"].default_value = 0.72

    # 主暖阳 Sun Light (3800K 午后阳光)
    sun_data = bpy.data.lights.new("Light_WarmSun", type="SUN")
    sun_data.energy = 4.2
    sun_data.color = (1.0, 0.90, 0.72)
    sun_data.angle = math.radians(3.2)  # 柔和温暖阴影边缘
    sun_obj = bpy.data.objects.new("Light_WarmSun", sun_data)
    sun_obj.location = Vector((-6, 4, 8))
    sun_obj.rotation_euler = Euler((math.radians(46), math.radians(-22), math.radians(-38)), "XYZ")
    link_to(sun_obj, col_cam)

    # 天空淡蓝柔光补光（给阴影注入清澈空气感，绝不脏黑！）
    fill_data = bpy.data.lights.new("Light_SkyFill", type="AREA")
    fill_data.energy = 160
    fill_data.color = (0.76, 0.90, 1.0)
    fill_data.size = 6.0
    fill_obj = bpy.data.objects.new("Light_SkyFill", fill_data)
    fill_obj.location = Vector((4.5, -5.5, 6.2))
    fill_obj.rotation_euler = (Vector((0, 0, 0.5)) - fill_obj.location).to_track_quat("-Z", "Y").to_euler()
    link_to(fill_obj, col_cam)

    # 橘猫身上的暖光点补光（模拟真实镜面反射暖光照亮凉亭内猫咪！）
    bounce_data = bpy.data.lights.new("Light_ReflectedBounce", type="SPOT")
    bounce_data.energy = 140
    bounce_data.color = (1.0, 0.88, 0.55)
    bounce_data.spot_size = math.radians(34)
    bounce_data.spot_blend = 0.55
    bounce_obj = bpy.data.objects.new("Light_ReflectedBounce", bounce_data)
    bounce_obj.location = mirror_center
    bounce_obj.rotation_euler = (cat_world - mirror_center).to_track_quat("-Z", "Y").to_euler()
    link_to(bounce_obj, col_cam)

    # 棚拍区专属三点柔光
    kit_key = bpy.data.lights.new("Light_StudioKey", type="AREA")
    kit_key.energy = 280
    kit_key.color = (1.0, 0.95, 0.86)
    kit_key.size = 4.5
    kit_key_obj = bpy.data.objects.new("Light_StudioKey", kit_key)
    kit_key_obj.location = Vector((-2.5, kit_y - 4.2, 3.8))
    kit_key_obj.rotation_euler = (Vector((0, kit_y, 0.7)) - kit_key_obj.location).to_track_quat("-Z", "Y").to_euler()
    link_to(kit_key_obj, col_cam)

    # ==================== 7. 三台专业摄影机配置 ====================
    def add_cam(name, loc, target, lens=46, dof_fstop=None):
        cdata = bpy.data.cameras.new(name)
        cdata.lens = lens
        if dof_fstop:
            cdata.dof.use_dof = True
            cdata.dof.focus_distance = (Vector(target) - Vector(loc)).length
            cdata.dof.aperture_fstop = dof_fstop
        cobj = bpy.data.objects.new(name, cdata)
        cobj.location = Vector(loc)
        cobj.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        link_to(cobj, col_cam)
        return cobj

    cam_hero = add_cam("Cam_01_HeroIsometric", (-4.7, -10.5, 7.6), (0.0, 0.15, 0.55), lens=42)
    cam_kit = add_cam("Cam_02_KitOfParts", (0.0, kit_y - 6.8, 1.50), (0.0, kit_y, 0.68), lens=38)
    cam_close = add_cam("Cam_03_CloseupMirrorCat", (-2.4, 2.1, 2.25), (1.05, 0.25, 0.68), lens=44, dof_fstop=4.5)

    # ==================== 8. 保存专业 .blend 源文件 ====================
    scene.camera = cam_hero
    blend_path = os.path.join(BLEND_DIR, "Day01_Stage01_SunnyCourtyard.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print("SAVED BLEND:", blend_path)

    # ==================== 9. 导出标准 glTF 2.0 (.glb) 引擎资产包 ====================
    def export_collections_glb(cols, out_path):
        bpy.ops.object.select_all(action="DESELECT")
        for c in cols:
            for o in c.objects:
                o.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            use_selection=True,
            export_apply=True
        )
        print("EXPORTED GLB:", out_path)

    export_collections_glb([col_base, col_arch, col_hero, col_char],
                           os.path.join(EXPORT_DIR, "Day01_Stage01_Diorama.glb"))
    export_collections_glb([col_kit], os.path.join(EXPORT_DIR, "Kit_OpticalProps.glb"))

    # ==================== 10. Cycles 降噪多角度实拍渲染 ====================
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 6
    scene.view_settings.view_transform = "AgX"
    scene.render.image_settings.file_format = "PNG"

    shots = [
        (cam_hero, 1280, 800, os.path.join(RENDER_DIR, "01_hero_isometric.png")),
        (cam_kit, 1280, 720, os.path.join(RENDER_DIR, "02_kit_of_parts_sheet.png")),
        (cam_close, 1280, 800, os.path.join(RENDER_DIR, "03_closeup_mirror_cat.png")),
    ]
    for cam, w, h, out_file in shots:
        scene.camera = cam
        scene.render.resolution_x = w
        scene.render.resolution_y = h
        scene.render.filepath = out_file
        bpy.ops.render.render(write_still=True)
        print("RENDERED:", out_file)


if __name__ == "__main__":
    build_all()
