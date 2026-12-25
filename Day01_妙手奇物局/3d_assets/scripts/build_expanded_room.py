"""
Day 01《借点光！》扩建版阳光大客厅（全 5 个室内关卡永久共存 · 全景一览无余）
Blender 5.3 专业建模脚本

房间内径（Three.js 坐标系：X左右, Y高度, Z前后；Blender 对应 (X, -Z, Y)）：
- X ∈ [-3.80, +3.80]（宽 7.60m）
- Z ∈ [-3.00, +2.80]（深 5.80m）
- Y ∈ [0.00, +3.25]（高 3.25m，四面封闭实墙+天花板+西侧超大落地阳光窗+窗外蓝天绿树，绝不露虚空！）

五大室内关卡专属功能区（互不遮挡，高角全景一眼看全！）：
1. 东偏南舒适沙发区 (+2.90, Z=+1.15)：奶油沙发 + 靠枕 + 瞌睡橘猫 + 独立暖猫黄铜圆镜桌 (-1.55, Z=+0.35)
2. 北中三镜烧茶区 (X=-0.35, Z=-2.35 长案 + 中央大暖阳地毯茶几 +0.35, Z=-0.55)
3. 西南窗边手工烤糖桌 (X=-2.45, Z=+1.75)：紧邻西侧大窗直采 5 道平行阳光
4. 西北角玻璃鱼缸低柜 (X=-2.65, Z=-2.35)：稳固木柜承托透明鱼缸
5. 东北角书房配镜区 (X=+2.35, Z=-2.35 书桌 + 北墙视力看板挂位)

输出：
- blend/Day01_ExpandedSunnyLoft.blend
- exports/Day01_ExpandedLoft_GameReady.glb
"""
import os, math, bpy, bmesh
from mathutils import Vector, Euler

OUT_BLEND = r"d:\Gemini\每天一个小游\Day01_借点光\3d_assets\blend\Day01_ExpandedSunnyLoft.blend"
OUT_GLB   = r"d:\Gemini\每天一个小游\Day01_借点光\3d_assets\exports\Day01_ExpandedLoft_GameReady.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
col = bpy.context.scene.collection


def hex_rgba(h, a=1.0):
    h = h.lstrip("#")
    vals = [int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in vals) + (a,)


def make_mat(name, col_hex, rough=0.55, metal=0.0, coat=0.0, emit_hex=None, emit_str=0.0):
    m = bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba(col_hex)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emit_hex and emit_str > 0:
        bsdf.inputs["Emission Color"].default_value = hex_rgba(emit_hex)
        bsdf.inputs["Emission Strength"].default_value = emit_str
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


# 辅助：把 Three.js (tx, ty_up, tz) 转为 Blender (bx, by, bz) = (tx, -tz, ty_up)
def t2b(tx, ty, tz):
    return (tx, -tz, ty)


def box_t(name, size_t, loc_t, mat, rot=(0, 0, 0), bev=0.01, parent=None):
    # size_t = (sx, sy_up, sz) -> Blender (sx, sz, sy_up)
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((size_t[0], size_t[2], size_t[1])), verts=bm.verts)
    bm.to_mesh(mesh); bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.location = Vector(t2b(*loc_t)) if parent is None else Vector(loc_t)
    o.rotation_euler = Euler(rot, "XYZ")
    o.data.materials.append(mat)
    col.objects.link(o)
    if parent: o.parent = parent
    if bev > 0: add_bevel(o, bev, 2)
    else: smooth(o)
    return o


def cyl_b(name, r1, r2, d, loc_b, mat, rot=(0, 0, 0), segs=24, bev=0.005, parent=None):
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r1, radius2=r2, depth=d)
    bm.to_mesh(mesh); bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.location = Vector(loc_b)
    o.rotation_euler = Euler(rot, "XYZ")
    o.data.materials.append(mat)
    col.objects.link(o)
    if parent: o.parent = parent
    if bev > 0: add_bevel(o, bev, 2)
    else: smooth(o)
    return o


def sphere_b(name, r, loc_b, mat, scale=(1, 1, 1), parent=None):
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=22, v_segments=14, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bm.to_mesh(mesh); bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.location = Vector(loc_b)
    o.data.materials.append(mat)
    col.objects.link(o)
    if parent: o.parent = parent
    smooth(o)
    return o


def torus_b(name, maj, minr, loc_b, mat, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=32, minor_segments=14,
        major_radius=maj, minor_radius=minr,
        location=loc_b, rotation=rot
    )
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    if parent: o.parent = parent
    smooth(o)
    return o


mats = {
    "wall":         make_mat("M_WallWarm", "#F5EFE4", rough=0.88),
    "wall_accent":  make_mat("M_WallAccent", "#EDE4D3", rough=0.86),
    "ceiling":      make_mat("M_Ceiling", "#FAF7F2", rough=0.92),
    "floor_oak":    make_mat("M_FloorOak", "#D3A470", rough=0.52),
    "floor_line":   make_mat("M_FloorLine", "#BC8D5A", rough=0.60),
    "baseboard":    make_mat("M_Baseboard", "#FFFDF9", rough=0.45),
    "wood_mid":     make_mat("M_WoodMid", "#C9935B", rough=0.48),
    "wood_dark":    make_mat("M_WoodDark", "#7A4D2C", rough=0.42),
    "wood_light":   make_mat("M_WoodLight", "#E2BD8C", rough=0.52),
    "curtain":      make_mat("M_Curtain", "#FFF9F0", rough=0.85),
    "rug_main":     make_mat("M_RugMain", "#F3E6D0", rough=0.92),
    "rug_trim":     make_mat("M_RugTrim", "#E5B26E", rough=0.90),
    "sofa":         make_mat("M_SofaCream", "#FBF7F0", rough=0.82),
    "pillow_coral": make_mat("M_PillowCoral", "#F4976C", rough=0.80),
    "pillow_mint":  make_mat("M_PillowMint", "#8FD3B6", rough=0.80),
    "cat_orange":   make_mat("M_CatOrange", "#F2994A", rough=0.72),
    "cat_belly":    make_mat("M_CatBelly", "#FFF4E3", rough=0.78),
    "cat_pink":     make_mat("M_CatPink", "#F5A3A3", rough=0.55),
    "eye_black":    make_mat("M_EyeBlack", "#1E293B", rough=0.18),
    "brass":        make_mat("M_Brass", "#E0AC4C", rough=0.22, metal=0.92),
    "iron":         make_mat("M_Iron", "#334155", rough=0.40, metal=0.82),
    "mirror":       make_mat("M_MirrorGlass", "#EAF7FF", rough=0.05, metal=0.95),
    "pot":          make_mat("M_PotClay", "#D4734E", rough=0.68),
    "leaf":         make_mat("M_LeafGreen", "#5DBE74", rough=0.58),
    "book_blue":    make_mat("M_BookBlue", "#60A5FA", rough=0.65),
    "book_yellow":  make_mat("M_BookYellow", "#FBBF24", rough=0.65),
    "book_coral":   make_mat("M_BookCoral", "#F87171", rough=0.65),
    "book_mint":    make_mat("M_BookMint", "#34D399", rough=0.65),
    "sky":          make_mat("M_OutsideSky", "#BEE6FF", rough=1.0, emit_hex="#CBEBFF", emit_str=0.9),
    "tree_foliage": make_mat("M_TreeFoliage", "#6AD47D", rough=0.75),
}

# ==============================================================================
# 1. 扩建大客厅封闭建筑外壳 (X∈[-3.8,3.8], Y∈[0,3.25], Z∈[-3.0,2.8])
# ==============================================================================
# 地板与木地板拼缝条纹
box_t("Room_Floor", (7.8, 0.12, 6.0), (0.0, -0.06, -0.1), mats["floor_oak"], bev=0)
for ix in range(-3, 4):
    box_t(f"Floor_Seam_{ix}", (0.02, 0.004, 5.8), (ix * 0.95, 0.002, -0.1), mats["floor_line"], bev=0)

# 天花板（高 3.25m）
box_t("Room_Ceiling", (7.8, 0.14, 6.0), (0.0, 3.32, -0.1), mats["ceiling"], bev=0)

# 北墙 (Z = -3.0)、南墙 (Z = +2.8)、东墙 (X = +3.8)
box_t("Wall_North", (7.8, 3.35, 0.18), (0.0, 1.65, -3.09), mats["wall"], bev=0)
box_t("Wall_South", (7.8, 3.35, 0.18), (0.0, 1.65,  2.89), mats["wall_accent"], bev=0)
box_t("Wall_East",  (0.18, 3.35, 6.0), (3.89, 1.65, -0.1), mats["wall_accent"], bev=0)

# 西墙 (X = -3.8)：开超大阳光落地观景窗 (Z ∈ [-1.75, +2.05], Y ∈ [0.65, 2.70])，让 1/2/3 关阳光毫无阻挡！
box_t("Wall_West_Bot",   (0.18, 0.65, 6.0), (-3.89, 0.325, -0.1), mats["wall"], bev=0)
box_t("Wall_West_Top",   (0.18, 0.65, 6.0), (-3.89, 2.975, -0.1), mats["wall"], bev=0)
box_t("Wall_West_North", (0.18, 2.15, 1.35), (-3.89, 1.68, -2.425), mats["wall"], bev=0)
box_t("Wall_West_South", (0.18, 2.15, 0.85), (-3.89, 1.68,  2.475), mats["wall"], bev=0)

# 西窗暖木窗框与窗格
box_t("Win_Sill",   (0.28, 0.06, 3.92), (-3.80, 0.66, 0.15), mats["wood_mid"], bev=0.01)
box_t("Win_Head",   (0.24, 0.08, 3.92), (-3.82, 2.68, 0.15), mats["wood_mid"], bev=0.01)
box_t("Win_PostN",  (0.20, 2.04, 0.08), (-3.82, 1.67, -1.75), mats["wood_mid"], bev=0.008)
box_t("Win_PostS",  (0.20, 2.04, 0.08), (-3.82, 1.67,  2.05), mats["wood_mid"], bev=0.008)
box_t("Win_MullV1", (0.06, 2.02, 0.05), (-3.84, 1.67, -0.45), mats["wood_mid"], bev=0.004)
box_t("Win_MullV2", (0.06, 2.02, 0.05), (-3.84, 1.67,  0.80), mats["wood_mid"], bev=0.004)
box_t("Win_MullH",  (0.06, 0.05, 3.80), (-3.84, 1.95,  0.15), mats["wood_mid"], bev=0.004)

# 窗帘杆与两侧柔白窗帘
cyl_b("Curtain_Rod", 0.018, 0.018, 4.30, t2b(-3.68, 2.82, 0.15), mats["wood_dark"], rot=(math.pi / 2, 0, 0))
box_t("Curtain_Left",  (0.14, 2.45, 0.36), (-3.68, 1.58, -1.90), mats["curtain"], bev=0.03)
box_t("Curtain_Right", (0.14, 2.45, 0.36), (-3.68, 1.58,  2.20), mats["curtain"], bev=0.03)

# 窗外温暖蓝天背景板与几簇圆润绿树（透过大窗看到阳光花园，绝不露黑虚空！）
box_t("Outside_SkyBackdrop", (0.1, 8.0, 14.0), (-7.2, 2.5, 0.0), mats["sky"], bev=0)
for idx, (tz, ty, tr) in enumerate([(-2.2, 1.3, 0.95), (-0.5, 1.7, 1.15), (1.3, 1.4, 1.05), (2.8, 1.6, 0.95)]):
    sphere_b(f"Outside_Tree_{idx}", tr, t2b(-5.5, ty, tz), mats["tree_foliage"], scale=(0.8, 1.1, 1.0))

# 四周白色踢脚线
box_t("Base_N", (7.6, 0.10, 0.03), (0.0, 0.05, -2.98), mats["baseboard"], bev=0.004)
box_t("Base_S", (7.6, 0.10, 0.03), (0.0, 0.05,  2.78), mats["baseboard"], bev=0.004)
box_t("Base_E", (0.03, 0.10, 5.8), (3.78, 0.05, -0.1), mats["baseboard"], bev=0.004)
box_t("Base_W", (0.03, 0.10, 5.8), (-3.78, 0.05, -0.1), mats["baseboard"], bev=0.004)

# 中央暖阳大客厅地毯（串联茶几区与沙发区）
box_t("Room_Rug",      (3.40, 0.014, 2.80), (0.45, 0.007, 0.25), mats["rug_main"], bev=0.005)
box_t("Room_RugTrim1", (3.20, 0.016, 0.14), (0.45, 0.008, -0.95), mats["rug_trim"], bev=0.003)
box_t("Room_RugTrim2", (3.20, 0.016, 0.14), (0.45, 0.008,  1.45), mats["rug_trim"], bev=0.003)

# ==============================================================================
# 2. 五大室内关卡专属家具底座（全部永久共存，桌面统一高度 Y = 0.76m！）
# ==============================================================================
def make_desk(prefix, cx, cz, w, d, top_mat, leg_mat):
    box_t(prefix + "_Top", (w, 0.045, d), (cx, 0.738, cz), top_mat, bev=0.012)
    hx, hz = w * 0.5 - 0.07, d * 0.5 - 0.07
    for sx in (-1, 1):
        for sz in (-1, 1):
            box_t(f"{prefix}_Leg_{sx}_{sz}", (0.055, 0.72, 0.055),
                  (cx + sx * hx, 0.36, cz + sz * hz), leg_mat, bev=0.008)

# 区域 1 家具：暖猫专用小圆镜台 (X=-1.55, Z=+0.35, Y=0.76)
cyl_b("Zone1_MirrorStandTop", 0.38, 0.38, 0.04, t2b(-1.55, 0.74, 0.35), mats["wood_mid"], bev=0.01)
for i in range(3):
    a = i * 2 * math.pi / 3
    cyl_b(f"Zone1_StandLeg_{i}", 0.024, 0.032, 0.72,
          t2b(-1.55 + math.cos(a) * 0.23, 0.36, 0.35 + math.sin(a) * 0.23), mats["wood_dark"], bev=0.004)

# 区域 2 家具：北中三镜烧茶长案 (X=-0.35, Z=-2.35, 宽 1.75m 深 0.68m)
make_desk("Zone2_MirrorConsole", -0.35, -2.35, 1.75, 0.68, mats["wood_mid"], mats["wood_dark"])

# 区域 3 家具：西南窗边烤棉花糖手工桌 (X=-2.45, Z=+1.75, 宽 1.65m 深 0.76m)
make_desk("Zone3_CraftDesk", -2.45, 1.75, 1.65, 0.76, mats["wood_light"], mats["wood_dark"])

# 区域 4 家具：西北角玻璃鱼缸低柜 (X=-2.65, Z=-2.35, 宽 1.36m 深 0.72m)
box_t("Zone4_AqCabinet", (1.36, 0.76, 0.72), (-2.65, 0.38, -2.35), mats["wood_mid"], bev=0.015)
box_t("Zone4_AqDoorL",   (0.60, 0.60, 0.03), (-2.97, 0.38, -1.98), mats["wood_light"], bev=0.008)
box_t("Zone4_AqDoorR",   (0.60, 0.60, 0.03), (-2.33, 0.38, -1.98), mats["wood_light"], bev=0.008)

# 区域 5 家具：东北角书房配镜大书桌 (X=+2.35, Z=-2.30, 宽 1.95m 深 0.80m)
make_desk("Zone5_StudyDesk", 2.35, -2.30, 1.95, 0.80, mats["wood_mid"], mats["wood_dark"])

# ==============================================================================
# 3. 东侧奶油大沙发 + 瞌睡小橘猫（Hero_RoomCat_Root）+ 暖猫黄铜圆镜（Hero_RoomMirror_Root）
# ==============================================================================
# 奶油沙发（靠东墙 X=+3.05, Z=+1.15，面向 -X）
sx, sz = 3.05, 1.15
box_t("Sofa_Base",  (0.92, 0.36, 1.85), (sx, 0.24, sz), mats["sofa"], bev=0.06)
box_t("Sofa_Seat",  (0.86, 0.16, 1.65), (sx - 0.04, 0.46, sz), mats["sofa"], bev=0.05)
box_t("Sofa_Back",  (0.24, 0.68, 1.85), (sx + 0.36, 0.72, sz), mats["sofa"], bev=0.06)
box_t("Sofa_ArmN",  (0.92, 0.44, 0.18), (sx, 0.48, sz - 0.86), mats["sofa"], bev=0.04)
box_t("Sofa_ArmS",  (0.92, 0.44, 0.18), (sx, 0.48, sz + 0.86), mats["sofa"], bev=0.04)
box_t("Sofa_Pillow1", (0.16, 0.34, 0.38), (sx + 0.14, 0.68, sz - 0.52), mats["pillow_coral"], rot=(0, 0.15, 0.1), bev=0.05)
box_t("Sofa_Pillow2", (0.16, 0.30, 0.34), (sx + 0.14, 0.66, sz + 0.56), mats["pillow_mint"], rot=(0, 0.15, -0.1), bev=0.05)

# 瞌睡胖橘猫（Hero_RoomCat_Root，坐于沙发座面 Y=0.54, X=+2.90, Z=+1.15）
cat_root = bpy.data.objects.new("Hero_RoomCat_Root", None)
cat_root.location = Vector(t2b(2.90, 0.54, 1.15))
col.objects.link(cat_root)
sphere_b("Cat_Body",  0.22, (0, 0, 0.14), mats["cat_orange"], scale=(1.1, 1.32, 0.82), parent=cat_root)
sphere_b("Cat_Belly", 0.16, (-0.08, 0, 0.10), mats["cat_belly"], scale=(0.9, 1.1, 0.7), parent=cat_root)
sphere_b("Cat_Head",  0.15, (-0.16, 0.04, 0.22), mats["cat_orange"], scale=(1.02, 1.05, 0.94), parent=cat_root)
for ey in (-0.09, 0.11):
    cyl_b(f"Cat_Ear_{ey}", 0.042, 0.008, 0.075, (-0.15, ey, 0.34), mats["cat_orange"], segs=12, bev=0.005, parent=cat_root)
for ey in (-0.04, 0.08):
    sphere_b(f"Cat_Eye_{ey}", 0.015, (-0.29, ey, 0.24), mats["eye_black"], parent=cat_root)
sphere_b("Cat_Nose",  0.018, (-0.305, 0.02, 0.21), mats["cat_pink"], parent=cat_root)
torus_b("Cat_Tail",   0.14, 0.036, (0.12, -0.14, 0.11), mats["cat_orange"], rot=(0.2, 0, 0.6), parent=cat_root)

# 第 1 关可转动黄铜圆镜（Hero_RoomMirror_Root，坐于区域 1 圆镜台 X=-1.55, Y=0.76, Z=+0.35）
mir_root = bpy.data.objects.new("Hero_RoomMirror_Root", None)
mir_root.location = Vector(t2b(-1.55, 0.76, 0.35))
col.objects.link(mir_root)
cyl_b("Mirror_Base",    0.16, 0.18, 0.04, (0, 0, 0.02), mats["iron"], bev=0.008, parent=mir_root)
cyl_b("Mirror_Stem",    0.022, 0.026, 0.22, (0, 0, 0.14), mats["brass"], bev=0.004, parent=mir_root)
torus_b("Mirror_Rim",   0.26, 0.024, (0, 0, 0.42), mats["brass"], rot=(math.pi / 2, 0, 0), parent=mir_root)
cyl_b("Mirror_Back",    0.25, 0.25, 0.025, (0, 0.015, 0.42), mats["wood_dark"], rot=(math.pi / 2, 0, 0), segs=32, bev=0.005, parent=mir_root)
cyl_b("Mirror_Glass",   0.242, 0.242, 0.01, (0, -0.004, 0.42), mats["mirror"], rot=(math.pi / 2, 0, 0), segs=32, bev=0, parent=mir_root)

# ==============================================================================
# 4. 温馨软装点缀（书架、彩色书、绿植、挂画，不占任何实验区！）
# ==============================================================================
# 东墙北侧书架 (X=+3.48, Z=-0.75)
box_t("Shelf_Body", (0.42, 1.38, 1.05), (3.52, 0.69, -0.75), mats["wood_mid"], bev=0.012)
for sy in (0.42, 0.86, 1.28):
    box_t(f"Shelf_Row_{sy}", (0.38, 0.03, 0.96), (3.48, sy, -0.75), mats["wood_dark"], bev=0.004)
book_mats = [mats["book_blue"], mats["book_yellow"], mats["book_coral"], mats["book_mint"]]
for i in range(6):
    box_t(f"Shelf_BookA_{i}", (0.20, 0.28, 0.08), (3.46, 0.58, -1.05 + i * 0.11), book_mats[i % 4], bev=0.006)
for i in range(5):
    box_t(f"Shelf_BookB_{i}", (0.20, 0.26, 0.09), (3.46, 1.01, -0.95 + i * 0.12), book_mats[(i + 1) % 4], bev=0.006)

# 角落绿植盆栽 2 盆（西南角 + 东南角）
for idx, (px, pz) in enumerate([(3.25, 2.35), (-3.30, -0.55)]):
    cyl_b(f"Plant_Pot_{idx}", 0.14, 0.19, 0.28, t2b(px, 0.14, pz), mats["pot"], bev=0.008)
    for j in range(4):
        a = j * math.pi / 2 + 0.4
        sphere_b(f"Plant_Leaf_{idx}_{j}", 0.14, t2b(px + math.cos(a) * 0.14, 0.40 + (j % 2) * 0.08, pz + math.sin(a) * 0.14),
                 mats["leaf"], scale=(1.2, 0.9, 0.42))

# 北墙装饰双幅小画（挂在区域 2 三镜案上方，和区域 5 视力墙错开！）
box_t("WallArt_Frame1", (0.58, 0.44, 0.04), (-0.75, 1.88, -2.97), mats["wood_dark"], bev=0.008)
box_t("WallArt_Pic1",   (0.50, 0.36, 0.01), (-0.75, 1.88, -2.94), mats["book_blue"], bev=0)
box_t("WallArt_Frame2", (0.44, 0.54, 0.04), ( 0.05, 1.88, -2.97), mats["wood_dark"], bev=0.008)
box_t("WallArt_Pic2",   (0.36, 0.46, 0.01), ( 0.05, 1.88, -2.94), mats["book_yellow"], bev=0)

bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_apply=True)
print("EXPANDED_LOFT_READY:", OUT_GLB)
