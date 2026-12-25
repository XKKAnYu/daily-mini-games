"""
Day 01《借点光！》第一人称封闭温馨阳光房间 (Blender 5.3)
坐标系说明（Blender Z-up -> glTF/Three.js Y-up: (bx, by, bz) -> (bx, bz, -by)）：
- 房间范围：X ∈ [-2.6, +2.6] (宽 5.2m), Y ∈ [-2.4, +2.2] (深 4.6m), Z ∈ [0, 3.0] (高 3.0m)
- 玩家第一人称站位：Blender (0.0, -2.05, 1.48) -> Three (0.0, 1.48, +2.05)，正对 +Y (Three -Z) 北墙！
- 西墙 (X = -2.6)：宽大阳光窗，午后阳光从 Blender (-2.55, -0.55, 1.74) 射向桌上圆镜
- 北墙前书桌：黄铜小圆镜中心 Blender (-0.35, +1.35, 1.18) -> Three (-0.35, 1.18, -1.35)，镜面正对玩家 (-Y -> Three +Z)！
- 东侧阴凉布艺沙发：蜷睡小橘猫中心 Blender (+1.65, +0.05, 0.72) -> Three (+1.65, 0.72, -0.05)，与镜子、阳光完美同框！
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


def ensure_col(name):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c


def link_to(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def hex_rgba(hex_str, alpha=1.0):
    h = hex_str.lstrip("#")
    r, g, b = int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0
    def s2l(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (s2l(r), s2l(g), s2l(b), alpha)


def make_mat(name, color_hex, roughness=0.65, metallic=0.0, bump_scale=0.0, bump_strength=0.0,
             subsurface=0.0, emission_hex=None, emission_strength=0.0, coat=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba(color_hex)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if subsurface > 0:
        bsdf.inputs["Subsurface Weight"].default_value = subsurface
        bsdf.inputs["Subsurface Scale"].default_value = 0.03
    if coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.14
    if emission_hex and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = hex_rgba(emission_hex)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if bump_scale > 0 and bump_strength > 0:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        ns = nt.nodes.new("ShaderNodeTexNoise")
        ns.inputs["Scale"].default_value = bump_scale
        ns.inputs["Detail"].default_value = 4.5
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump_strength
        bp.inputs["Distance"].default_value = 0.012
        nt.links.new(tc.outputs["Object"], ns.inputs["Vector"])
        nt.links.new(ns.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def set_smooth(obj):
    if obj.type == "MESH" and obj.data:
        for p in obj.data.polygons:
            p.use_smooth = True


def add_bevel(obj, width=0.015, segs=3):
    m = obj.modifiers.new("Bevel", "BEVEL")
    m.width = width
    m.segments = segs
    m.limit_method = "ANGLE"
    m.angle_limit = math.radians(32)
    set_smooth(obj)
    return m


def create_box(name, size, loc, col, mat, rot=(0, 0, 0), bevel=0.014, segs=3, parent=None):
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
        add_bevel(obj, bevel, segs)
    else:
        set_smooth(obj)
    return obj


def create_cyl(name, r1, r2, depth, loc, col, mat, rot=(0, 0, 0), verts=32, bevel=0.008, parent=None):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r1, radius2=r2, depth=depth)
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


def create_torus(name, major_r, minor_r, loc, col, mat, rot=(0, 0, 0), parent=None):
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


def build_desk_mirror(loc, col, mats):
    """精致桌面可旋转黄铜小圆镜（默认镜面朝 -Y 方向，导出到 Three.js 即 +Z 正对玩家！）"""
    root = bpy.data.objects.new("Hero_RoomMirror_Root", None)
    root.location = Vector(loc)
    link_to(root, col)

    # 沉稳铸铁圆底座 + 黄铜立柱 + U型托架
    create_cyl("Mirror_BaseLow", 0.21, 0.23, 0.045, (0, 0, 0.022), col, mats["iron"], bevel=0.008, parent=root)
    create_cyl("Mirror_BaseTop", 0.15, 0.17, 0.035, (0, 0, 0.06), col, mats["iron"], bevel=0.007, parent=root)
    create_cyl("Mirror_Stem", 0.026, 0.026, 0.16, (0, 0, 0.14), col, mats["brass"], bevel=0.004, parent=root)
    create_box("Mirror_YokeBar", (0.64, 0.045, 0.038), (0, 0, 0.21), col, mats["brass"], bevel=0.008, parent=root)
    create_box("Mirror_YokeL", (0.038, 0.045, 0.28), (-0.30, 0, 0.35), col, mats["brass"], bevel=0.008, parent=root)
    create_box("Mirror_YokeR", (0.038, 0.045, 0.28), (0.30, 0, 0.35), col, mats["brass"], bevel=0.008, parent=root)

    # 镜心 Z = 0.42m（加上桌面 Z = 0.76m => 世界高度 Z = 1.18m！）
    mz = 0.42
    # 胡桃木圆背板（在 +Y 背面）
    create_cyl("Mirror_WoodBack", 0.275, 0.275, 0.042, (0, 0.015, mz), col, mats["wood_dark"],
               rot=(math.pi / 2, 0, 0), verts=40, bevel=0.009, parent=root)
    # 拉丝黄铜外圈
    create_torus("Mirror_BrassRim", 0.272, 0.022, (0, -0.005, mz), col, mats["brass"],
                 rot=(math.pi / 2, 0, 0), parent=root)
    # 亮银镜面（朝 -Y，即 Three.js +Z 正对玩家！）
    create_cyl("Mirror_Glass", 0.255, 0.255, 0.014, (0, -0.014, mz), col, mats["mirror"],
               rot=(math.pi / 2, 0, 0), verts=40, bevel=0.002, parent=root)
    # 两侧金色大抓手圆环
    create_cyl("Mirror_PinL", 0.015, 0.015, 0.10, (-0.34, 0, mz), col, mats["brass"], rot=(0, math.pi / 2, 0), bevel=0.003, parent=root)
    create_cyl("Mirror_PinR", 0.015, 0.015, 0.10, (0.34, 0, mz), col, mats["brass"], rot=(0, math.pi / 2, 0), bevel=0.003, parent=root)
    create_torus("Mirror_RingL", 0.056, 0.015, (-0.41, 0, mz), col, mats["handle_gold"], rot=(math.pi / 2, 0, 0), parent=root)
    create_torus("Mirror_RingR", 0.056, 0.015, (0.41, 0, mz), col, mats["handle_gold"], rot=(math.pi / 2, 0, 0), parent=root)
    return root


def build_cozy_cat(loc, yaw_rad, col, mats):
    """蜷在沙发上的温暖可爱小橘猫"""
    root = bpy.data.objects.new("Hero_RoomCat_Root", None)
    root.location = Vector(loc)
    root.rotation_euler = Euler((0, 0, yaw_rad), "XYZ")
    link_to(root, col)

    body = create_sphere("Cat_Body", 0.27, (0, 0, 0.17), col, mats["cat_orange"], scale=(1.18, 0.92, 0.72), parent=root)
    m = body.modifiers.new("Subsurf", "SUBSURF")
    m.levels = m.render_levels = 1
    for i, xo in enumerate((-0.10, 0.0, 0.10)):
        create_sphere(f"Cat_Stripe_{i}", 0.20, (xo, 0, 0.22), col, mats["cat_stripe"], scale=(0.24, 0.88, 0.65), parent=root)
    create_sphere("Cat_Chest", 0.14, (0.18, 0.10, 0.12), col, mats["cat_cream"], scale=(0.9, 0.85, 0.72), parent=root)
    create_sphere("Cat_PawL", 0.072, (0.28, 0.08, 0.06), col, mats["cat_cream"], scale=(1.2, 0.85, 0.65), parent=root)
    create_sphere("Cat_PawR", 0.072, (0.25, -0.05, 0.06), col, mats["cat_cream"], scale=(1.2, 0.85, 0.65), parent=root)

    hx, hy, hz = 0.22, 0.12, 0.22
    head = create_sphere("Cat_Head", 0.19, (hx, hy, hz), col, mats["cat_orange"], scale=(1.02, 1.05, 0.92), parent=root)
    m2 = head.modifiers.new("Subsurf", "SUBSURF")
    m2.levels = m2.render_levels = 1
    create_sphere("Cat_Muzzle", 0.095, (hx + 0.11, hy + 0.05, hz - 0.035), col, mats["cat_cream"], scale=(0.85, 1.0, 0.72), parent=root)
    create_sphere("Cat_Nose", 0.024, (hx + 0.17, hy + 0.07, hz - 0.02), col, mats["cat_pink"], scale=(0.8, 1.1, 0.8), parent=root)
    create_box("Cat_EyeL", (0.014, 0.055, 0.011), (hx + 0.14, hy + 0.11, hz + 0.02), col, mats["iron"], rot=(0.15, 0, 0.3), bevel=0.003, parent=root)
    create_box("Cat_EyeR", (0.014, 0.055, 0.011), (hx + 0.15, hy - 0.01, hz + 0.02), col, mats["iron"], rot=(-0.15, 0, -0.2), bevel=0.003, parent=root)

    for side, sgn in (("L", 1), ("R", -1)):
        ex, ey, ez = hx - 0.02, hy + sgn * 0.12, hz + 0.14
        ear = create_cyl(f"Cat_Ear_{side}", 0.072, 0.012, 0.13, (ex, ey, ez), col, mats["cat_orange"],
                         rot=(sgn * 0.35, -0.18, 0.2), verts=14, bevel=0, parent=root)
        create_sphere(f"Cat_InnerEar_{side}", 0.036, (ex + 0.022, ey - sgn * 0.01, ez - 0.01),
                      col, mats["cat_pink"], scale=(0.5, 0.8, 1.1), parent=root)

    tail_pts = [(-0.25, -0.05, 0.10), (-0.30, 0.07, 0.085), (-0.23, 0.21, 0.08),
                (-0.10, 0.28, 0.075), (0.03, 0.28, 0.075)]
    for i, tp in enumerate(tail_pts):
        mt = mats["cat_cream"] if i == len(tail_pts) - 1 else (mats["cat_stripe"] if i % 2 == 1 else mats["cat_orange"])
        create_sphere(f"Cat_Tail_{i}", 0.065 - i * 0.003, tp, col, mt, scale=(1.15, 0.95, 0.85), parent=root)
    return root


def build_potted_plant(name, loc, scale_f, col, mats):
    root = bpy.data.objects.new(name, None)
    root.location = Vector(loc)
    root.scale = Vector((scale_f, scale_f, scale_f))
    link_to(root, col)
    create_cyl(name + "_Pot", 0.14, 0.19, 0.28, (0, 0, 0.14), col, mats["terracotta"], bevel=0.01, parent=root)
    create_torus(name + "_Rim", 0.19, 0.024, (0, 0, 0.27), col, mats["terracotta"], parent=root)
    create_cyl(name + "_Soil", 0.17, 0.17, 0.03, (0, 0, 0.25), col, mats["soil"], bevel=0, parent=root)
    # 5 枝错落舒展的圆润绿叶
    leaf_cfgs = [
        (0.0, 0.0, 0.56, 0.2, 0.1, 0.0),
        (0.16, 0.10, 0.48, 0.45, -0.35, 0.6),
        (-0.16, 0.08, 0.50, 0.35, 0.45, -0.5),
        (0.08, -0.16, 0.45, -0.45, -0.25, 2.2),
        (-0.12, -0.14, 0.44, -0.4, 0.35, -2.4),
    ]
    for i, (lx, ly, lz, rx, ry, rz) in enumerate(leaf_cfgs):
        create_cyl(f"{name}_Stem_{i}", 0.014, 0.010, lz - 0.24, (lx * 0.45, ly * 0.45, 0.24 + (lz - 0.24) * 0.5),
                   col, mats["leaf_dark"], rot=(rx * 0.5, ry * 0.5, rz), verts=10, bevel=0, parent=root)
        create_sphere(f"{name}_Leaf_{i}", 0.12, (lx, ly, lz), col, mats["leaf_mid"] if i % 2 == 0 else mats["leaf_light"],
                      scale=(1.25, 0.85, 0.18), rot=(rx, ry, rz), parent=root)
    return root


def build_room():
    clear_scene()
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"

    col_cam = ensure_col("00_Cameras_Lights")
    col_shell = ensure_col("01_Room_Shell")
    col_ceil = ensure_col("02_Room_Ceiling")   # 独立分层：切俯视看原理时一键隐藏天花板！
    col_furn = ensure_col("03_Furniture_Decor")
    col_hero = ensure_col("04_Hero_Mirror_Cat")
    col_out = ensure_col("05_Outside_View")

    mats = {
        "wall":         make_mat("M_WallCream", "#F5EFE4", roughness=0.88, bump_scale=40, bump_strength=0.03),
        "wall_accent":  make_mat("M_WallSage", "#E6EEE2", roughness=0.86, bump_scale=38, bump_strength=0.03),
        "ceiling":      make_mat("M_Ceiling", "#FAF8F3", roughness=0.92),
        "floor":        make_mat("M_OakFloor", "#CFA271", roughness=0.48, bump_scale=18, bump_strength=0.04, coat=0.18),
        "baseboard":    make_mat("M_Baseboard", "#FFFFFF", roughness=0.60),
        "wood_mid":     make_mat("M_DeskOak", "#C9935B", roughness=0.50, bump_scale=22, bump_strength=0.04),
        "wood_dark":    make_mat("M_Walnut", "#7A4D2C", roughness=0.44, bump_scale=20, bump_strength=0.04),
        "rug":          make_mat("M_CozyRug", "#EFE4D1", roughness=0.94, bump_scale=55, bump_strength=0.08),
        "rug_stripe":   make_mat("M_RugTrim", "#DE9E66", roughness=0.92),
        "sofa":         make_mat("M_SofaFabric", "#F6EFE4", roughness=0.90, bump_scale=50, bump_strength=0.06),
        "pillow_coral": make_mat("M_PillowCoral", "#E5836B", roughness=0.88),
        "pillow_mint":  make_mat("M_PillowMint", "#9AC8B0", roughness=0.88),
        "curtain":      make_mat("M_Curtain", "#FAF4E8", roughness=0.86, subsurface=0.35),
        "window_frame": make_mat("M_WindowWood", "#A66F42", roughness=0.48),
        "iron":         make_mat("M_Iron", "#3B4452", roughness=0.40, metallic=0.85),
        "brass":        make_mat("M_Brass", "#E0AC4C", roughness=0.22, metallic=0.92),
        "handle_gold":  make_mat("M_GoldRing", "#F6C23E", roughness=0.26, metallic=0.84, coat=0.4),
        "mirror":       make_mat("M_Mirror", "#F4FBFF", roughness=0.015, metallic=1.0),
        "cat_orange":   make_mat("M_CatOrange", "#EE9442", roughness=0.76, subsurface=0.25),
        "cat_stripe":   make_mat("M_CatStripe", "#C46322", roughness=0.78, subsurface=0.18),
        "cat_cream":    make_mat("M_CatCream", "#FFF5E4", roughness=0.80, subsurface=0.22),
        "cat_pink":     make_mat("M_CatPink", "#F2A1A8", roughness=0.62, subsurface=0.30),
        "terracotta":   make_mat("M_Terracotta", "#CF6E4C", roughness=0.72, bump_scale=30, bump_strength=0.07),
        "soil":         make_mat("M_Soil", "#6E4D36", roughness=0.94),
        "leaf_dark":    make_mat("M_LeafDark", "#4E8E49", roughness=0.72),
        "leaf_mid":     make_mat("M_LeafMid", "#6AB35A", roughness=0.68),
        "leaf_light":   make_mat("M_LeafLight", "#89CA6A", roughness=0.66),
        "book_blue":    make_mat("M_BookBlue", "#5B9BD5", roughness=0.68),
        "book_yellow":  make_mat("M_BookYellow", "#F4C44E", roughness=0.68),
        "book_coral":   make_mat("M_BookCoral", "#E57A67", roughness=0.68),
        "mug_white":    make_mat("M_MugWhite", "#FFFBF5", roughness=0.25, coat=0.6),
        "art_sky":      make_mat("M_ArtSky", "#9AD1F5", roughness=0.78),
        "art_sun":      make_mat("M_ArtSun", "#F7B955", roughness=0.72),
        "outside_sky":  make_mat("M_OutSky", "#BCE2FA", roughness=1.0, emission_hex="#D2EDFF", emission_strength=1.4),
        "outside_tree": make_mat("M_OutTree", "#73B85D", roughness=0.85),
    }

    # ==================== 1. 完整封闭室内结构（无浮空底座穿帮！） ====================
    # 地板 (X: -2.6..2.6, Y: -2.4..2.2)
    create_box("Room_Floor", (5.4, 4.8, 0.16), (0.0, -0.1, -0.08), col_shell, mats["floor"], bevel=0)
    # 木地板拼接细缝饰条（增加真实室内质感）
    for i in range(-5, 6):
        create_box(f"Floor_Plank_{i}", (0.008, 4.6, 0.004), (i * 0.48, -0.1, 0.002), col_shell, mats["wood_dark"], bevel=0)

    # 温暖客厅地毯
    create_box("Room_Rug", (2.65, 1.95, 0.018), (0.25, 0.10, 0.009), col_shell, mats["rug"], bevel=0.008, segs=2)
    create_box("Room_RugTrim", (2.50, 0.14, 0.020), (0.25, 0.85, 0.010), col_shell, mats["rug_stripe"], bevel=0.004, segs=2)
    create_box("Room_RugTrim2", (2.50, 0.14, 0.020), (0.25, -0.65, 0.010), col_shell, mats["rug_stripe"], bevel=0.004, segs=2)

    # 北墙 (正面主墙 Y = +2.2，柔和淡鼠尾草暖绿，衬托金色光线极舒服！)
    create_box("Wall_North", (5.4, 0.18, 3.1), (0.0, 2.29, 1.50), col_shell, mats["wall_accent"], bevel=0)
    # 东墙 (右侧沙发墙 X = +2.6)
    create_box("Wall_East", (0.18, 4.8, 3.1), (2.69, -0.1, 1.50), col_shell, mats["wall"], bevel=0)
    # 南墙 (玩家背后 Y = -2.4，彻底封闭防 360° 穿帮！)
    create_box("Wall_South", (5.4, 0.18, 3.1), (0.0, -2.49, 1.50), col_shell, mats["wall"], bevel=0)

    # 西墙 (左侧阳光大窗墙 X = -2.6，留出 2.1m 宽 × 1.65m 高大采光窗洞：Y ∈ [-1.35, +0.75], Z ∈ [0.70, 2.35])
    create_box("Wall_West_Bot", (0.18, 4.8, 0.72), (-2.69, -0.1, 0.36), col_shell, mats["wall"], bevel=0)
    create_box("Wall_West_Top", (0.18, 4.8, 0.70), (-2.69, -0.1, 2.70), col_shell, mats["wall"], bevel=0)
    create_box("Wall_West_N",   (0.18, 1.65, 1.70), (-2.69, 1.55, 1.52), col_shell, mats["wall"], bevel=0)
    create_box("Wall_West_S",   (0.18, 1.25, 1.70), (-2.69, -1.95, 1.52), col_shell, mats["wall"], bevel=0)

    # 精致木框大窗户 + 窗台板 + 窗格木棂 + 两侧温暖米白窗帘
    create_box("Win_Sill", (0.30, 2.24, 0.06), (-2.56, -0.30, 0.70), col_shell, mats["window_frame"], bevel=0.012)
    create_box("Win_FrameTop", (0.16, 2.16, 0.08), (-2.62, -0.30, 2.35), col_shell, mats["window_frame"], bevel=0.01)
    create_box("Win_FrameN",   (0.16, 0.08, 1.68), (-2.62, 0.74, 1.52), col_shell, mats["window_frame"], bevel=0.01)
    create_box("Win_FrameS",   (0.16, 0.08, 1.68), (-2.62, -1.34, 1.52), col_shell, mats["window_frame"], bevel=0)
    create_box("Win_MullionV", (0.06, 0.05, 1.64), (-2.62, -0.30, 1.52), col_shell, mats["window_frame"], bevel=0.008)
    create_box("Win_MullionH", (0.06, 2.08, 0.05), (-2.62, -0.30, 1.62), col_shell, mats["window_frame"], bevel=0.008)
    # 窗帘杆与两侧柔和窗帘
    create_cyl("Curtain_Rod", 0.022, 0.022, 2.65, (-2.46, -0.30, 2.52), col_shell, mats["brass"],
               rot=(math.pi / 2, 0, 0), bevel=0.005)
    for side, cy in (("N", 0.92), ("S", -1.52)):
        for fold in range(3):
            create_cyl(f"Curtain_{side}_{fold}", 0.08, 0.095, 2.25,
                       (-2.45, cy + (fold - 1) * 0.11, 1.38), col_shell, mats["curtain"], bevel=0.01)

    # 白色踢脚线（瞬间提升真实家装精致度！）
    create_box("Baseboard_N", (5.24, 0.04, 0.11), (0.0, 2.18, 0.055), col_shell, mats["baseboard"], bevel=0.006)
    create_box("Baseboard_E", (0.04, 4.64, 0.11), (2.58, -0.1, 0.055), col_shell, mats["baseboard"], bevel=0.006)
    create_box("Baseboard_W", (0.04, 4.64, 0.11), (-2.58, -0.1, 0.055), col_shell, mats["baseboard"], bevel=0.006)

    # 独立天花板（单独放进 02_Room_Ceiling，切俯视看原理时一键隐藏！）
    create_box("Room_Ceiling", (5.4, 4.8, 0.16), (0.0, -0.1, 3.06), col_ceil, mats["ceiling"], bevel=0)

    # 窗外晴空背景板 + 柔和绿树冠剪影（从窗户往外看是明媚蓝天绿树！）
    create_box("Outside_SkyBackdrop", (0.12, 8.5, 6.2), (-5.2, -0.2, 2.0), col_out, mats["outside_sky"], bevel=0)
    for i, (ty, tz, tr) in enumerate(((-1.2, 1.35, 0.72), (-0.2, 1.65, 0.85), (0.9, 1.45, 0.78), (0.3, 0.95, 0.68))):
        create_sphere(f"Outside_Tree_{i}", tr, (-4.1, ty, tz), col_out, mats["outside_tree"], scale=(0.6, 1.1, 1.0))

    # ==================== 2. 家具与温馨居家装饰 ====================
    # 2a. 正前方橡木书桌（桌面顶面高度 Z = 0.76m，圆镜摆在 (-0.35, +1.35, 0.76)）
    desk = bpy.data.objects.new("Furniture_Desk_Root", None)
    desk.location = Vector((-0.35, 1.52, 0.0))
    link_to(desk, col_furn)
    create_box("Desk_Top", (1.68, 0.84, 0.06), (0, 0, 0.73), col_furn, mats["wood_mid"], bevel=0.016, parent=desk)
    create_box("Desk_DrawerBox", (1.52, 0.70, 0.10), (0, 0, 0.65), col_furn, mats["wood_dark"], bevel=0.01, parent=desk)
    for i, (lx, ly) in enumerate(((-0.74, -0.32), (0.74, -0.32), (-0.74, 0.32), (0.74, 0.32))):
        create_cyl(f"Desk_Leg_{i}", 0.032, 0.040, 0.68, (lx, ly, 0.34), col_furn, mats["wood_dark"], bevel=0.006, parent=desk)
    # 桌上小摆件：叠放精装书 + 暖白马克杯（放在镜子左右两侧不挡光路）
    create_box("Desk_Book1", (0.28, 0.21, 0.036), (-0.58, 0.14, 0.778), col_furn, mats["book_blue"], rot=(0, 0, 0.18), bevel=0.006, parent=desk)
    create_box("Desk_Book2", (0.25, 0.19, 0.032), (-0.57, 0.13, 0.812), col_furn, mats["book_yellow"], rot=(0, 0, -0.10), bevel=0.006, parent=desk)
    create_cyl("Desk_Mug", 0.048, 0.052, 0.11, (0.58, 0.08, 0.815), col_furn, mats["mug_white"], bevel=0.008, parent=desk)

    # 2b. 北墙两幅暖色框画（正对玩家视野，极有居家氛围！）
    for i, (ax, aw, ah, inner_m) in enumerate(((-0.65, 0.64, 0.50, mats["art_sky"]), (0.12, 0.46, 0.56, mats["art_sun"]))):
        create_box(f"Art_Frame_{i}", (aw, 0.035, ah), (ax, 2.18, 1.88), col_furn, mats["wood_dark"], bevel=0.008)
        create_box(f"Art_Canvas_{i}", (aw - 0.08, 0.042, ah - 0.08), (ax, 2.175, 1.88), col_furn, inner_m, bevel=0.003)

    # 2c. 右后角矮书柜 (X = 1.65, Y = 1.85)
    shelf = bpy.data.objects.new("Furniture_Shelf_Root", None)
    shelf.location = Vector((1.65, 1.92, 0.0))
    link_to(shelf, col_furn)
    create_box("Shelf_Back", (1.28, 0.04, 1.38), (0, 0.18, 0.69), col_furn, mats["wood_mid"], bevel=0.008, parent=shelf)
    create_box("Shelf_SideL", (0.05, 0.38, 1.38), (-0.62, 0, 0.69), col_furn, mats["wood_mid"], bevel=0.01, parent=shelf)
    create_box("Shelf_SideR", (0.05, 0.38, 1.38), (0.62, 0, 0.69), col_furn, mats["wood_mid"], bevel=0.01, parent=shelf)
    for si, sz in enumerate((0.06, 0.48, 0.92, 1.35)):
        create_box(f"Shelf_Board_{si}", (1.24, 0.36, 0.04), (0, 0, sz), col_furn, mats["wood_mid"], bevel=0.008, parent=shelf)
    # 书架上错落摆着彩色书籍
    book_mats = [mats["book_coral"], mats["book_blue"], mats["book_yellow"], mats["pillow_mint"]]
    for bi in range(6):
        create_box(f"Shelf_BookA_{bi}", (0.055, 0.22, 0.26 + (bi % 3) * 0.03),
                   (-0.46 + bi * 0.08, 0.02, 0.63), col_furn, book_mats[bi % 4], bevel=0.006, parent=shelf)
    for bi in range(4):
        create_box(f"Shelf_BookB_{bi}", (0.055, 0.22, 0.25 + (bi % 2) * 0.04),
                   (0.12 + bi * 0.08, 0.02, 1.07), col_furn, book_mats[(bi + 2) % 4], bevel=0.006, parent=shelf)

    # 2d. 东侧奶白蓬松布艺小沙发（靠东墙 X = 1.80, Y = 0.05，面朝房间西侧 -X，正对玩家右前方！）
    sofa = bpy.data.objects.new("Furniture_Sofa_Root", None)
    sofa.location = Vector((1.88, 0.05, 0.0))
    link_to(sofa, col_furn)
    # 4 只圆润木沙发脚
    for i, (lx, ly) in enumerate(((-0.42, -0.78), (0.42, -0.78), (-0.42, 0.78), (0.42, 0.78))):
        create_cyl(f"Sofa_Leg_{i}", 0.032, 0.045, 0.16, (lx, ly, 0.08), col_furn, mats["wood_dark"], bevel=0.006, parent=sofa)
    # 沙发底框 + 厚实软坐垫（坐垫顶面高度 Z = 0.54m！）
    create_box("Sofa_Base", (1.02, 1.86, 0.22), (0, 0, 0.27), col_furn, mats["sofa"], bevel=0.045, segs=4, parent=sofa)
    create_box("Sofa_SeatL", (0.86, 0.80, 0.18), (-0.06, -0.41, 0.45), col_furn, mats["sofa"], bevel=0.06, segs=4, parent=sofa)
    create_box("Sofa_SeatR", (0.86, 0.80, 0.18), (-0.06, 0.41, 0.45), col_furn, mats["sofa"], bevel=0.06, segs=4, parent=sofa)
    # 靠背（在 +X 贴东墙侧）+ 左右蓬松扶手
    create_box("Sofa_Back", (0.28, 1.82, 0.72), (0.39, 0, 0.68), col_furn, mats["sofa"], bevel=0.07, segs=4, parent=sofa)
    create_box("Sofa_ArmN", (0.98, 0.20, 0.50), (0, 0.85, 0.52), col_furn, mats["sofa"], bevel=0.06, segs=4, parent=sofa)
    create_box("Sofa_ArmS", (0.98, 0.20, 0.50), (0, -0.85, 0.52), col_furn, mats["sofa"], bevel=0.06, segs=4, parent=sofa)
    # 两个温暖撞色抱枕
    create_box("Sofa_Pillow1", (0.18, 0.44, 0.40), (0.16, 0.56, 0.72), col_furn, mats["pillow_coral"],
               rot=(0.12, -0.22, -0.18), bevel=0.07, segs=4, parent=sofa)
    create_box("Sofa_Pillow2", (0.16, 0.38, 0.36), (0.18, -0.58, 0.70), col_furn, mats["pillow_mint"],
               rot=(-0.10, -0.20, 0.16), bevel=0.06, segs=4, parent=sofa)

    # 室内盆栽绿植（左下窗角 + 右前沙发旁）
    build_potted_plant("Plant_WindowCorner", (-1.92, 1.55, 0.0), 1.25, col_furn, mats)
    build_potted_plant("Plant_SofaSide", (1.92, -1.25, 0.0), 1.05, col_furn, mats)

    # ==================== 3. 核心交互主角：桌上黄铜圆镜 + 沙发蜷睡小橘猫 ====================
    # 圆镜置于书桌偏左：Blender (-0.35, 1.35, 0.76) => 镜心 Z = 1.18m
    build_desk_mirror((-0.35, 1.35, 0.76), col_hero, mats)
    # 小橘猫蜷在沙发中央偏前：Blender (1.65, 0.05, 0.54) => 猫心 Z = 0.72m，头朝玩家左前方
    build_cozy_cat((1.65, 0.05, 0.54), math.radians(-145), col_hero, mats)

    # ==================== 4. Cycles 实拍预览用光照与第一人称主相机 ====================
    world = bpy.data.worlds.new("RoomWorld")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = hex_rgba("#D6ECFA")
    bg.inputs["Strength"].default_value = 0.65

    # 窗外暖阳光穿窗照进书桌
    sun_d = bpy.data.lights.new("Sun_Outdoor", type="SUN")
    sun_d.energy = 5.5
    sun_d.color = (1.0, 0.90, 0.72)
    sun_d.angle = math.radians(2.5)
    sun_o = bpy.data.objects.new("Sun_Outdoor", sun_d)
    sun_o.location = Vector((-4.5, -1.5, 3.2))
    sun_o.rotation_euler = (Vector((-0.35, 1.35, 1.18)) - Vector((-2.55, -0.55, 1.74))).to_track_quat("-Z", "Y").to_euler()
    link_to(sun_o, col_cam)

    # 窗口天光面光（给温暖室内注入柔和自然漫反射！）
    win_l = bpy.data.lights.new("Window_SkyPortal", type="AREA")
    win_l.energy = 140
    win_l.color = (0.86, 0.95, 1.0)
    win_l.shape = "RECTANGLE"
    win_l.size = 2.0
    win_l.size_y = 1.5
    win_o = bpy.data.objects.new("Window_SkyPortal", win_l)
    win_o.location = Vector((-2.35, -0.30, 1.52))
    win_o.rotation_euler = Euler((0, math.radians(-90), 0), "XYZ")
    link_to(win_o, col_cam)

    # 室内顶棚柔和补光（保证阴凉沙发角也明亮治愈、零暗沉！）
    room_fill = bpy.data.lights.new("Room_SoftFill", type="AREA")
    room_fill.energy = 75
    room_fill.color = (1.0, 0.97, 0.92)
    room_fill.size = 3.2
    rf_o = bpy.data.objects.new("Room_SoftFill", room_fill)
    rf_o.location = Vector((0.3, 0.0, 2.85))
    link_to(rf_o, col_cam)

    # 第一人称正对平视主摄影机（Blender (0.0, -2.05, 1.48) 看向 (0.25, 1.20, 1.02)）
    cam_d = bpy.data.cameras.new("Cam_FirstPerson")
    cam_d.lens = 28  # 约 55° 舒适自然人眼室内广角，同框窗户 + 书桌圆镜 + 右侧沙发小橘猫！
    cam_o = bpy.data.objects.new("Cam_FirstPerson", cam_d)
    cam_o.location = Vector((0.0, -2.05, 1.48))
    cam_o.rotation_euler = (Vector((0.25, 1.20, 1.00)) - cam_o.location).to_track_quat("-Z", "Y").to_euler()
    link_to(cam_o, col_cam)
    scene.camera = cam_o

    # 保存 .blend
    blend_path = os.path.join(BLEND_DIR, "Day01_Stage01_SunnyRoom_FP.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print("SAVED FP BLEND:", blend_path)

    # 导出游戏专用 GLB（包含全部室内结构、独立天花板、家具、圆镜、橘猫与窗外景）
    bpy.ops.object.select_all(action="DESELECT")
    for c in (col_shell, col_ceil, col_furn, col_hero, col_out):
        for o in c.objects:
            o.select_set(True)
    glb_path = os.path.join(EXPORT_DIR, "Day01_Stage01_Room_GameReady.glb")
    bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", use_selection=True, export_apply=True)
    print("EXPORTED FP GLB:", glb_path)

    # Cycles 实拍第一人称室内效果图
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.view_settings.view_transform = "AgX"
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 760
    scene.render.filepath = os.path.join(RENDER_DIR, "04_firstperson_room.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED FP:", scene.render.filepath)


if __name__ == "__main__":
    build_room()
