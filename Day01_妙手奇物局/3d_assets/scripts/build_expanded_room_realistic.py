"""
Day 01《借点光！》稍微写实版 (Semi-Realistic PBR) 扩建阳光大客厅
Blender 5.3 专业建模脚本（带完整 UV、写实家居比例、布褶窗帘、缝线布艺沙发、真叶片绿植、写实体态小猫）

保持与 V1 扩建大客厅 100% 一致的五大功能区坐标，确保全部 6 关物理参数无缝衔接！
输出：
- blend/Day01_RealisticLoft.blend
- exports/Day01_RealisticLoft_GameReady.glb
"""
import os, math, bpy, bmesh
from mathutils import Vector, Euler

OUT_BLEND = r"d:\Gemini\每天一个小游\Day01_借点光\3d_assets\blend\Day01_RealisticLoft.blend"
OUT_GLB   = r"d:\Gemini\每天一个小游\Day01_借点光\3d_assets\exports\Day01_RealisticLoft_GameReady.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
col = bpy.context.scene.collection


def hex_rgba(h, a=1.0):
    h = h.lstrip("#")
    vals = [int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in vals) + (a,)


def make_mat(name, col_hex, rough=0.60, metal=0.0, coat=0.0, emit_hex=None, emit_str=0.0):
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


def apply_box_uv(bm, scale=1.0):
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            v = loop.vert.co
            if az >= ax and az >= ay:
                loop[uv_layer].uv = (v.x * scale, v.y * scale)
            elif ax >= ay:
                loop[uv_layer].uv = (v.y * scale, v.z * scale)
            else:
                loop[uv_layer].uv = (v.x * scale, v.z * scale)


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def add_bevel(obj, w=0.008, s=2):
    m = obj.modifiers.new("Bevel", "BEVEL")
    m.width = w
    m.segments = s
    m.limit_method = "ANGLE"
    smooth(obj)


# Three.js (tx, ty_up, tz) -> Blender (tx, -tz, ty_up)
def t2b(tx, ty, tz):
    return (tx, -tz, ty)


def box_t(name, size_t, loc_t, mat, rot=(0, 0, 0), bev=0.008, uv_scale=1.0, parent=None):
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((size_t[0], size_t[2], size_t[1])), verts=bm.verts)
    apply_box_uv(bm, uv_scale)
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


def cyl_b(name, r1, r2, d, loc_b, mat, rot=(0, 0, 0), segs=28, bev=0.004, uv_scale=1.2, parent=None):
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r1, radius2=r2, depth=d)
    apply_box_uv(bm, uv_scale)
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


def sphere_b(name, r, loc_b, mat, scale=(1, 1, 1), rot=(0, 0, 0), u=24, v=16, parent=None):
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    apply_box_uv(bm, 2.0)
    bm.to_mesh(mesh); bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.location = Vector(loc_b)
    o.rotation_euler = Euler(rot, "XYZ")
    o.data.materials.append(mat)
    col.objects.link(o)
    if parent: o.parent = parent
    smooth(o)
    return o


def torus_b(name, maj, minr, loc_b, mat, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=36, minor_segments=16,
        major_radius=maj, minor_radius=minr,
        location=loc_b, rotation=rot
    )
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    if parent: o.parent = parent
    smooth(o)
    return o


def draped_curtain(name, center_t, width_z, height_y, folds, mat):
    """写实竖向波浪褶皱亚麻窗帘网格（带真实 UV）"""
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    nz, ny = 28, 12
    grid = []
    cx, cy, cz = center_t
    for iy in range(ny + 1):
        v = iy / ny
        row = []
        for iz in range(nz + 1):
            u = iz / nz
            # 顶部挂环收束，底部垂坠自然舒展波浪
            amp = 0.032 + v * 0.022
            wave = math.sin(u * folds * math.pi * 2) * amp
            x = cx + wave
            y = cy + (0.5 - v) * height_y
            z = cz + (u - 0.5) * width_z
            row.append(bm.verts.new(t2b(x, y, z)))
        grid.append(row)
    uv = bm.loops.layers.uv.verify()
    for iy in range(ny):
        for iz in range(nz):
            f = bm.faces.new((grid[iy][iz], grid[iy][iz + 1], grid[iy + 1][iz + 1], grid[iy + 1][iz]))
            for loop in f.loops:
                loop[uv].uv = (iz / nz * 2.0, iy / ny * 4.0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh); bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.data.materials.append(mat)
    col.objects.link(o)
    solid = o.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.012
    smooth(o)
    return o


def realistic_plant(prefix, base_t, height_scale=1.0):
    """写实室内陶盆琴叶榕/龟背竹盆栽（真实弯曲枝干 + 弧形大叶片，告别卡通球！）"""
    px, py, pz = base_t
    cyl_b(prefix + "_Pot", 0.13, 0.18, 0.30 * height_scale, t2b(px, py + 0.15 * height_scale, pz),
          mats["ceramic_pot"], segs=28, bev=0.01)
    cyl_b(prefix + "_Rim", 0.19, 0.19, 0.035, t2b(px, py + 0.30 * height_scale, pz),
          mats["ceramic_pot"], segs=28, bev=0.008)
    cyl_b(prefix + "_Soil", 0.165, 0.165, 0.02, t2b(px, py + 0.285 * height_scale, pz),
          mats["soil"], segs=20, bev=0)
    # 弯曲木质主干 + 7 片写实舒展弧形叶片
    cyl_b(prefix + "_Trunk", 0.022, 0.014, 0.56 * height_scale, t2b(px, py + 0.52 * height_scale, pz),
          mats["wood_walnut"], rot=(0.06, -0.05, 0), segs=14, bev=0)
    leaf_specs = [
        (0.0, 0.52, 0.22, 0.45), (1.0, 0.62, 0.24, 0.38), (2.1, 0.72, 0.23, 0.35),
        (3.2, 0.60, 0.25, 0.42), (4.3, 0.78, 0.21, 0.30), (5.3, 0.68, 0.24, 0.40),
        (0.5, 0.86, 0.18, 0.24)
    ]
    for idx, (ang, hy, rad, tilt) in enumerate(leaf_specs):
        lx = px + math.cos(ang) * rad * 0.72 * height_scale
        lz = pz + math.sin(ang) * rad * 0.72 * height_scale
        ly = py + hy * height_scale
        # 细叶柄
        cyl_b(f"{prefix}_Stem_{idx}", 0.005, 0.004, rad * 0.85 * height_scale,
              t2b(px + math.cos(ang) * rad * 0.32 * height_scale, ly - 0.04, pz + math.sin(ang) * rad * 0.32 * height_scale),
              mats["leaf_dark"], rot=(math.sin(ang) * 0.7, math.cos(ang) * 0.7, 0), segs=8, bev=0)
        # 弧形薄叶片（微弯双曲面椭圆叶）
        mesh = bpy.data.meshes.new(f"{prefix}_Leaf_{idx}_M")
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=4, y_segments=6, size=0.14 * height_scale)
        for v in bm.verts:
            u = v.co.x / (0.14 * height_scale)
            w = v.co.y / (0.14 * height_scale)
            # 叶片轮廓收窄 + 自然下垂拱弧
            taper = math.sqrt(max(0.05, 1.0 - w * w))
            v.co.x *= taper * 0.78
            v.co.y *= 1.32
            v.co.z = -0.025 * (w * w) - 0.012 * (u * u)
        apply_box_uv(bm, 4.0)
        bm.to_mesh(mesh); bm.free()
        o = bpy.data.objects.new(f"{prefix}_Leaf_{idx}", mesh)
        o.location = Vector(t2b(lx, ly, lz))
        o.rotation_euler = Euler((tilt, 0.12 * math.sin(idx), ang + math.pi / 2), "XYZ")
        o.data.materials.append(mats["leaf_rich" if idx % 2 == 0 else "leaf_dark"])
        col.objects.link(o)
        smooth(o)


# 语义化写实材质槽位（Three.js 启动时会自动按材质名挂上高清离线 PBR 木纹/布艺/拉丝金属/灰泥贴图 + 法线/粗糙度！）
mats = {
    "wall_plaster":   make_mat("Mat_PlasterWall", "#EFE9DE", rough=0.90),
    "wall_accent":    make_mat("Mat_PlasterAccent", "#E5DDD0", rough=0.88),
    "ceiling":        make_mat("Mat_CeilingMatte", "#F7F4EE", rough=0.94),
    "floor_oak":      make_mat("Mat_OakFloor", "#B88C5D", rough=0.48),
    "baseboard":      make_mat("Mat_Baseboard", "#F4F0E8", rough=0.40),
    "wood_oak":       make_mat("Mat_OakWood", "#B98856", rough=0.45),
    "wood_walnut":    make_mat("Mat_WalnutWood", "#5E3D26", rough=0.38),
    "wood_birch":     make_mat("Mat_BirchWood", "#D4B388", rough=0.48),
    "linen_curtain":  make_mat("Mat_LinenCurtain", "#F5F0E6", rough=0.88),
    "rug_wool":       make_mat("Mat_WoolRug", "#DDD3C2", rough=0.94),
    "rug_border":     make_mat("Mat_RugBorder", "#B59C7A", rough=0.92),
    "sofa_linen":     make_mat("Mat_SofaLinen", "#E8E2D7", rough=0.86),
    "pillow_rust":    make_mat("Mat_PillowRust", "#B8664B", rough=0.84),
    "pillow_sage":    make_mat("Mat_PillowSage", "#7A9482", rough=0.84),
    "throw_blanket":  make_mat("Mat_ThrowBlanket", "#C89B6E", rough=0.90),
    "cat_fur":        make_mat("Mat_CatGinger", "#C97D42", rough=0.82),
    "cat_cream":      make_mat("Mat_CatCream", "#EFE2CE", rough=0.84),
    "cat_stripe":     make_mat("Mat_CatStripe", "#9A5424", rough=0.84),
    "cat_nose":       make_mat("Mat_CatNose", "#C9857E", rough=0.50),
    "cat_eye":        make_mat("Mat_CatAmberEye", "#B87A24", rough=0.06, coat=1.0),
    "cat_whisker":    make_mat("Mat_CatWhisker", "#F4ECE0", rough=0.45),
    "art_botanical":  make_mat("Mat_ArtBotanical", "#FFFFFF", rough=0.72),
    "art_landscape":  make_mat("Mat_ArtLandscape", "#FFFFFF", rough=0.72),
    "eye_dark":       make_mat("Mat_EyeDark", "#1F242B", rough=0.14),
    "brass":          make_mat("Mat_BrushedBrass", "#CFA14A", rough=0.24, metal=0.92),
    "iron":           make_mat("Mat_MatteIron", "#2C333D", rough=0.46, metal=0.84),
    "mirror":         make_mat("Mat_MirrorGlass", "#EBF5FA", rough=0.04, metal=0.96),
    "ceramic_pot":    make_mat("Mat_CeramicPot", "#C5B9A8", rough=0.58),
    "soil":           make_mat("Mat_Soil", "#3B2D22", rough=0.95),
    "leaf_rich":      make_mat("Mat_LeafRich", "#457A4B", rough=0.46, coat=0.25),
    "leaf_dark":      make_mat("Mat_LeafDark", "#335E39", rough=0.50, coat=0.20),
    "book_navy":      make_mat("Mat_BookNavy", "#374C66", rough=0.68),
    "book_ochre":     make_mat("Mat_BookOchre", "#B5843E", rough=0.68),
    "book_olive":     make_mat("Mat_BookOlive", "#5B6E52", rough=0.68),
    "book_burgundy":  make_mat("Mat_BookBurgundy", "#7D4242", rough=0.68),
    "lamp_shade":     make_mat("Mat_LampShade", "#F5ECD8", rough=0.80, emit_hex="#FFF1D0", emit_str=0.35),
    "sky":            make_mat("Mat_OutsideSky", "#B7D9F2", rough=1.0, emit_hex="#C6E2F7", emit_str=0.85),
    "tree_out":       make_mat("Mat_OutsideTree", "#4E7F4F", rough=0.82),
}

# ==============================================================================
# 1. 写实建筑外壳（实木地板 + 顶角线/天花木梁 + 沉降实木窗框 + 褶皱亚麻窗帘）
# ==============================================================================
box_t("Room_Floor",   (7.8, 0.12, 6.0), (0.0, -0.06, -0.1), mats["floor_oak"], bev=0, uv_scale=0.55)
box_t("Room_Ceiling", (7.8, 0.14, 6.0), (0.0, 3.32, -0.1), mats["ceiling"], bev=0, uv_scale=0.5)
# 顶部 3 根温暖橡木横梁（瞬间提升写实建筑层次感！）
for bz in (-1.9, -0.1, 1.7):
    box_t(f"Ceiling_Beam_{bz}", (7.6, 0.13, 0.14), (0.0, 3.19, bz), mats["wood_oak"], bev=0.008, uv_scale=0.8)

# 四面细腻灰泥实墙
box_t("Wall_North", (7.8, 3.35, 0.18), (0.0, 1.65, -3.09), mats["wall_plaster"], bev=0, uv_scale=0.5)
box_t("Wall_South", (7.8, 3.35, 0.18), (0.0, 1.65,  2.89), mats["wall_accent"], bev=0, uv_scale=0.5)
box_t("Wall_East",  (0.18, 3.35, 6.0), (3.89, 1.65, -0.1), mats["wall_accent"], bev=0, uv_scale=0.5)

# 西墙超大落地观景窗洞 (Z ∈ [-1.75, +2.05], Y ∈ [0.65, 2.70])
box_t("Wall_West_Bot",   (0.18, 0.65, 6.0), (-3.89, 0.325, -0.1), mats["wall_plaster"], bev=0, uv_scale=0.5)
box_t("Wall_West_Top",   (0.18, 0.65, 6.0), (-3.89, 2.975, -0.1), mats["wall_plaster"], bev=0, uv_scale=0.5)
box_t("Wall_West_North", (0.18, 2.15, 1.35), (-3.89, 1.68, -2.425), mats["wall_plaster"], bev=0, uv_scale=0.5)
box_t("Wall_West_South", (0.18, 2.15, 0.85), (-3.89, 1.68,  2.475), mats["wall_plaster"], bev=0, uv_scale=0.5)

# 精细胡桃木窗套 + 宽橡木飘窗台 + 细金属窗格
box_t("Win_Sill",   (0.32, 0.055, 3.98), (-3.76, 0.655, 0.15), mats["wood_oak"], bev=0.012, uv_scale=1.0)
box_t("Win_Head",   (0.24, 0.075, 3.96), (-3.82, 2.68, 0.15),  mats["wood_walnut"], bev=0.01, uv_scale=1.0)
box_t("Win_PostN",  (0.20, 2.04, 0.075), (-3.82, 1.67, -1.75), mats["wood_walnut"], bev=0.008, uv_scale=1.0)
box_t("Win_PostS",  (0.20, 2.04, 0.075), (-3.82, 1.67,  2.05), mats["wood_walnut"], bev=0.008, uv_scale=1.0)
box_t("Win_MullV1", (0.045, 2.02, 0.038), (-3.85, 1.67, -0.45), mats["iron"], bev=0.003)
box_t("Win_MullV2", (0.045, 2.02, 0.038), (-3.85, 1.67,  0.80), mats["iron"], bev=0.003)
box_t("Win_MullH",  (0.045, 0.038, 3.80), (-3.85, 1.98,  0.15), mats["iron"], bev=0.003)

# 金属窗帘轨道 + 真实垂坠波浪褶皱亚麻窗帘！
cyl_b("Curtain_Rod", 0.014, 0.014, 4.42, t2b(-3.66, 2.86, 0.15), mats["iron"], rot=(math.pi / 2, 0, 0), bev=0.002)
draped_curtain("Curtain_Left",  (-3.64, 1.48, -1.92), 0.52, 2.74, 4, mats["linen_curtain"])
draped_curtain("Curtain_Right", (-3.64, 1.48,  2.22), 0.52, 2.74, 4, mats["linen_curtain"])

# 窗外自然天空与多层次院落树冠（柔和写实自然色调）
box_t("Outside_SkyBackdrop", (0.1, 9.0, 15.0), (-7.4, 2.6, 0.0), mats["sky"], bev=0)
for idx, (tz, ty, tr) in enumerate([(-2.3, 1.35, 1.05), (-0.6, 1.85, 1.25), (1.2, 1.45, 1.10), (2.7, 1.75, 1.0)]):
    sphere_b(f"Outside_Tree_{idx}", tr, t2b(-5.6, ty, tz), mats["tree_out"], scale=(0.85, 1.15, 0.92))

# 四周精致双阶踢脚线
box_t("Base_N", (7.6, 0.11, 0.028), (0.0, 0.055, -2.98), mats["baseboard"], bev=0.004)
box_t("Base_S", (7.6, 0.11, 0.028), (0.0, 0.055,  2.78), mats["baseboard"], bev=0.004)
box_t("Base_E", (0.028, 0.11, 5.8), (3.78, 0.055, -0.1), mats["baseboard"], bev=0.004)
box_t("Base_W", (0.028, 0.11, 5.8), (-3.78, 0.055, -0.1), mats["baseboard"], bev=0.004)

# 中央手工编织羊毛大地毯
box_t("Room_Rug",      (3.46, 0.016, 2.86), (0.45, 0.008, 0.25), mats["rug_wool"], bev=0.006, uv_scale=1.2)
box_t("Room_RugTrim1", (3.26, 0.018, 0.13), (0.45, 0.009, -0.96), mats["rug_border"], bev=0.003, uv_scale=1.2)
box_t("Room_RugTrim2", (3.26, 0.018, 0.13), (0.45, 0.009,  1.46), mats["rug_border"], bev=0.003, uv_scale=1.2)

# ==============================================================================
# 2. 五大功能区北欧现代实木家具（斜锥实木桌腿 + 倒角桌面 + 黄铜拉手）
# ==============================================================================
def make_nordic_desk(prefix, cx, cz, w, d, top_mat, leg_mat):
    box_t(prefix + "_Top",   (w, 0.038, d), (cx, 0.741, cz), top_mat, bev=0.010, uv_scale=0.9)
    box_t(prefix + "_Apron", (w - 0.14, 0.075, d - 0.14), (cx, 0.688, cz), leg_mat, bev=0.006, uv_scale=1.0)
    hx, hz = w * 0.5 - 0.10, d * 0.5 - 0.10
    for sx in (-1, 1):
        for sz in (-1, 1):
            cyl_b(f"{prefix}_Leg_{sx}_{sz}", 0.018, 0.028, 0.72,
                  t2b(cx + sx * hx, 0.355, cz + sz * hz), leg_mat,
                  rot=(sz * 0.06, -sx * 0.06, 0), segs=16, bev=0.003)

# 区域 1：胡桃木三足圆边几 (X=-1.55, Z=+0.35, Y=0.76)
cyl_b("Zone1_MirrorStandTop", 0.39, 0.39, 0.036, t2b(-1.55, 0.742, 0.35), mats["wood_oak"], segs=36, bev=0.010)
for i in range(3):
    a = i * 2 * math.pi / 3
    cyl_b(f"Zone1_StandLeg_{i}", 0.018, 0.028, 0.73,
          t2b(-1.55 + math.cos(a) * 0.24, 0.36, 0.35 + math.sin(a) * 0.24),
          mats["wood_walnut"], rot=(-math.sin(a) * 0.08, -math.cos(a) * 0.08, 0), segs=16)

# 区域 2：北中三镜胡桃木长案 (X=-0.35, Z=-2.35)
make_nordic_desk("Zone2_MirrorConsole", -0.35, -2.35, 1.78, 0.68, mats["wood_oak"], mats["wood_walnut"])

# 区域 3：西南大窗边白桦手工长桌 (X=-2.45, Z=+1.75)
make_nordic_desk("Zone3_CraftDesk", -2.45, 1.75, 1.68, 0.76, mats["wood_birch"], mats["wood_walnut"])

# 区域 4：西北角实木鱼缸餐边柜 (X=-2.65, Z=-2.35，带双门缝 + 黄铜圆拉手 + 短木脚)
box_t("Zone4_AqCabinet", (1.38, 0.64, 0.72), (-2.65, 0.44, -2.35), mats["wood_oak"], bev=0.012, uv_scale=0.9)
box_t("Zone4_AqDoorL",   (0.62, 0.56, 0.025), (-2.98, 0.44, -1.98), mats["wood_birch"], bev=0.008, uv_scale=1.0)
box_t("Zone4_AqDoorR",   (0.62, 0.56, 0.025), (-2.32, 0.44, -1.98), mats["wood_birch"], bev=0.008, uv_scale=1.0)
sphere_b("Zone4_KnobL", 0.018, t2b(-2.72, 0.46, -1.95), mats["brass"])
sphere_b("Zone4_KnobR", 0.018, t2b(-2.58, 0.46, -1.95), mats["brass"])
for sx in (-0.58, 0.58):
    for sz in (-0.28, 0.28):
        cyl_b(f"Zone4_Foot_{sx}_{sz}", 0.022, 0.030, 0.12, t2b(-2.65 + sx, 0.06, -2.35 + sz), mats["wood_walnut"], segs=14)

# 区域 5：东北角书房配镜实木大书桌 (X=+2.35, Z=-2.30) + 温馨小黄铜台灯
make_nordic_desk("Zone5_StudyDesk", 2.35, -2.30, 1.98, 0.80, mats["wood_oak"], mats["wood_walnut"])
cyl_b("StudyLamp_Base",  0.075, 0.085, 0.026, t2b(3.18, 0.773, -2.56), mats["brass"], segs=24)
cyl_b("StudyLamp_Stem",  0.010, 0.010, 0.34,  t2b(3.18, 0.95,  -2.56), mats["brass"], segs=16)
cyl_b("StudyLamp_Shade", 0.13,  0.085, 0.16,  t2b(3.18, 1.15,  -2.56), mats["lamp_shade"], segs=28, bev=0.004)

# ==============================================================================
# 3. 写实布艺双人沙发（胡桃木底框 + 分体缝线坐垫 + 斜靠软枕 + 披毯）+ 自然睡姿橘猫
# ==============================================================================
sx, sz = 3.05, 1.15
# 胡桃木底框与 4 根锥形木脚
box_t("Sofa_WoodFrame", (0.94, 0.10, 1.92), (sx, 0.21, sz), mats["wood_walnut"], bev=0.012, uv_scale=1.0)
for fx in (-0.38, 0.38):
    for fz in (-0.86, 0.86):
        cyl_b(f"Sofa_Leg_{fx}_{fz}", 0.020, 0.030, 0.16, t2b(sx + fx, 0.08, sz + fz), mats["wood_walnut"], segs=14)
# 两块饱满分体亚麻坐垫（带大倒角柔边）
box_t("Sofa_CushionN", (0.86, 0.22, 0.82), (sx - 0.04, 0.38, sz - 0.43), mats["sofa_linen"], bev=0.055, uv_scale=1.6)
box_t("Sofa_CushionS", (0.86, 0.22, 0.82), (sx - 0.04, 0.38, sz + 0.43), mats["sofa_linen"], bev=0.055, uv_scale=1.6)
# 靠背软包 + 两侧柔和扶手
box_t("Sofa_BackFrame", (0.18, 0.66, 1.92), (sx + 0.39, 0.60, sz), mats["sofa_linen"], bev=0.045, uv_scale=1.4)
box_t("Sofa_BackCushN", (0.22, 0.42, 0.80), (sx + 0.24, 0.67, sz - 0.43), mats["sofa_linen"], rot=(0, -0.14, 0), bev=0.06, uv_scale=1.6)
box_t("Sofa_BackCushS", (0.22, 0.42, 0.80), (sx + 0.24, 0.67, sz + 0.43), mats["sofa_linen"], rot=(0, -0.14, 0), bev=0.06, uv_scale=1.6)
box_t("Sofa_ArmN", (0.92, 0.36, 0.16), (sx, 0.46, sz - 0.89), mats["sofa_linen"], bev=0.045, uv_scale=1.5)
box_t("Sofa_ArmS", (0.92, 0.36, 0.16), (sx, 0.46, sz + 0.89), mats["sofa_linen"], bev=0.045, uv_scale=1.5)
# 搭在北侧扶手上的针织暖驼色披毯 + 两个莫兰迪色抱枕
box_t("Sofa_Blanket", (0.52, 0.035, 0.26), (sx - 0.12, 0.64, sz - 0.88), mats["throw_blanket"], bev=0.015, uv_scale=2.0)
box_t("Sofa_PillowRust", (0.14, 0.34, 0.36), (sx + 0.12, 0.65, sz - 0.56), mats["pillow_rust"], rot=(0.12, -0.22, 0.18), bev=0.055, uv_scale=2.0)
box_t("Sofa_PillowSage", (0.14, 0.32, 0.34), (sx + 0.12, 0.64, sz + 0.58), mats["pillow_sage"], rot=(-0.10, -0.20, -0.15), bev=0.055, uv_scale=2.0)

# 更写实体态的蜷睡橘纹小猫（Hero_RoomCat_Root，自然蜷卧脊背、收爪、条纹与垂尾）
cat_root = bpy.data.objects.new("Hero_RoomCat_Root", None)
cat_root.location = Vector(t2b(2.88, 0.50, 1.15))
col.objects.link(cat_root)
sphere_b("Cat_Torso",   0.175, (0.02, 0.0, 0.105), mats["cat_fur"], scale=(1.15, 1.48, 0.72), parent=cat_root)
sphere_b("Cat_Shoulder", 0.135, (-0.08, 0.08, 0.12), mats["cat_fur"], scale=(1.0, 1.05, 0.82), parent=cat_root)
sphere_b("Cat_Chest",   0.11, (-0.11, 0.04, 0.08), mats["cat_cream"], scale=(0.95, 1.0, 0.70), parent=cat_root)
# 背部三条柔和深橘虎斑
for si, sy in enumerate((-0.10, 0.0, 0.09)):
    sphere_b(f"Cat_Stripe_{si}", 0.085, (0.03, sy, 0.165), mats["cat_stripe"], scale=(1.35, 0.28, 0.55), parent=cat_root)
# 头部、吻部、自然尖耳、微闭睡眼与小前爪
sphere_b("Cat_Head",   0.118, (-0.17, 0.05, 0.175), mats["cat_fur"], scale=(1.05, 1.02, 0.92), parent=cat_root)
sphere_b("Cat_Muzzle", 0.055, (-0.255, 0.05, 0.155), mats["cat_cream"], scale=(0.95, 1.15, 0.78), parent=cat_root)
sphere_b("Cat_Nose",   0.015, (-0.295, 0.05, 0.170), mats["cat_nose"], parent=cat_root)
for ey in (-0.062, 0.162):
    cyl_b(f"Cat_Ear_{ey}", 0.036, 0.008, 0.068, (-0.155, ey, 0.265), mats["cat_fur"],
          rot=(0.18 if ey > 0.05 else -0.18, 0.12, 0), segs=12, bev=0.004, parent=cat_root)
for ey in (0.005, 0.095):
    sphere_b(f"Cat_Eye_{ey}", 0.015, (-0.258, ey, 0.190), mats["cat_eye"], scale=(0.75, 1.18, 0.72), parent=cat_root)
    sphere_b(f"Cat_Pupil_{ey}", 0.007, (-0.268, ey, 0.190), mats["eye_dark"], scale=(0.5, 0.45, 1.15), parent=cat_root)
# 写实纤细小胡须（左右各 3 根）
for side in (-1, 1):
    for wi, ang in enumerate((-0.18, 0.0, 0.18)):
        cyl_b(f"Cat_Whisker_{side}_{wi}", 0.0014, 0.0006, 0.085,
              (-0.268, 0.05 + side * 0.068, 0.156 + ang * 0.03),
              mats["cat_whisker"], rot=(math.pi / 2 + side * 0.15, 0, side * ang * 0.6), segs=6, bev=0, parent=cat_root)
for py in (-0.02, 0.12):
    sphere_b(f"Cat_Paw_{py}", 0.042, (-0.21, py, 0.042), mats["cat_cream"], scale=(1.45, 0.85, 0.55), parent=cat_root)
torus_b("Cat_Tail", 0.135, 0.028, (0.08, -0.15, 0.065), mats["cat_fur"], rot=(0.12, 0.05, 0.55), parent=cat_root)

# 第 1 关写实黄铜台镜（Hero_RoomMirror_Root，带旋钮夹扣与阶梯重底座）
mir_root = bpy.data.objects.new("Hero_RoomMirror_Root", None)
mir_root.location = Vector(t2b(-1.55, 0.76, 0.35))
col.objects.link(mir_root)
cyl_b("Mirror_BaseBot", 0.165, 0.155, 0.026, (0, 0, 0.013), mats["iron"], segs=36, bev=0.005, parent=mir_root)
cyl_b("Mirror_BaseTop", 0.125, 0.095, 0.024, (0, 0, 0.036), mats["brass"], segs=36, bev=0.005, parent=mir_root)
cyl_b("Mirror_Stem",    0.018, 0.022, 0.18,  (0, 0, 0.135), mats["brass"], segs=24, bev=0.003, parent=mir_root)
torus_b("Mirror_Rim",   0.265, 0.022, (0, 0, 0.42), mats["brass"], rot=(math.pi / 2, 0, 0), parent=mir_root)
for kx in (-0.295, 0.295):
    cyl_b(f"Mirror_Knob_{kx}", 0.018, 0.018, 0.032, (kx, 0, 0.42), mats["brass"], rot=(0, math.pi / 2, 0), segs=16, parent=mir_root)
cyl_b("Mirror_Back",    0.256, 0.256, 0.022, (0, 0.014, 0.42), mats["wood_walnut"], rot=(math.pi / 2, 0, 0), segs=36, bev=0.005, parent=mir_root)
cyl_b("Mirror_Glass",   0.246, 0.246, 0.008, (0, -0.003, 0.42), mats["mirror"], rot=(math.pi / 2, 0, 0), segs=36, bev=0, parent=mir_root)

# ==============================================================================
# 4. 写实软装（开放式橡木书架 + 莫兰迪色精装书 + 2 盆写实大叶绿植 + 实木框装饰画）
# ==============================================================================
box_t("Shelf_SideN", (0.38, 1.48, 0.035), (3.52, 0.74, -1.26), mats["wood_oak"], bev=0.006, uv_scale=1.0)
box_t("Shelf_SideS", (0.38, 1.48, 0.035), (3.52, 0.74, -0.24), mats["wood_oak"], bev=0.006, uv_scale=1.0)
box_t("Shelf_Back",  (0.02, 1.44, 1.02),  (3.70, 0.74, -0.75), mats["wood_walnut"], bev=0, uv_scale=1.0)
for sy in (0.14, 0.56, 0.98, 1.46):
    box_t(f"Shelf_Row_{sy}", (0.38, 0.032, 1.02), (3.52, sy, -0.75), mats["wood_oak"], bev=0.005, uv_scale=1.0)

book_mats = [mats["book_navy"], mats["book_ochre"], mats["book_olive"], mats["book_burgundy"]]
for i in range(7):
    bh = 0.24 + (i % 3) * 0.035
    box_t(f"Shelf_BookA_{i}", (0.21, bh, 0.055), (3.50, 0.575 + bh * 0.5, -1.14 + i * 0.085), book_mats[i % 4], bev=0.005)
for i in range(6):
    bh = 0.23 + ((i + 1) % 3) * 0.03
    box_t(f"Shelf_BookB_{i}", (0.21, bh, 0.060), (3.50, 0.995 + bh * 0.5, -1.10 + i * 0.095), book_mats[(i + 2) % 4], bev=0.005)
# 书架顶陶瓷装饰花瓶
cyl_b("Shelf_Vase", 0.065, 0.042, 0.24, t2b(3.52, 1.59, -0.58), mats["ceramic_pot"], segs=24, bev=0.008)

# 两盆真实大叶片室内绿植
realistic_plant("Plant_SE", (3.28, 0.0, 2.32), height_scale=1.12)
realistic_plant("Plant_W",  (-3.32, 0.0, -0.55), height_scale=0.98)

# 北墙装饰画（简约胡桃木相框 + 哑光留白卡纸 + 正向 UV 水彩艺术画芯！）
def art_plane(name, w, h, loc_t, mat):
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    v0 = bm.verts.new((-w/2, 0, -h/2))
    v1 = bm.verts.new(( w/2, 0, -h/2))
    v2 = bm.verts.new(( w/2, 0,  h/2))
    v3 = bm.verts.new((-w/2, 0,  h/2))
    f = bm.faces.new((v0, v1, v2, v3))
    uv = bm.loops.layers.uv.verify()
    coords = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for loop, c in zip(f.loops, coords):
        loop[uv].uv = c
    bm.to_mesh(mesh); bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.location = Vector(t2b(*loc_t))
    o.data.materials.append(mat)
    col.objects.link(o)
    return o

box_t("WallArt_Frame1", (0.62, 0.48, 0.035), (-0.78, 1.88, -2.97), mats["wood_walnut"], bev=0.006)
box_t("WallArt_Mat1",   (0.54, 0.40, 0.012), (-0.78, 1.88, -2.95), mats["linen_curtain"], bev=0)
art_plane("WallArt_Pic1", 0.42, 0.30, (-0.78, 1.88, -2.942), mats["art_botanical"])

box_t("WallArt_Frame2", (0.48, 0.58, 0.035), ( 0.06, 1.88, -2.97), mats["wood_walnut"], bev=0.006)
box_t("WallArt_Mat2",   (0.40, 0.50, 0.012), ( 0.06, 1.88, -2.95), mats["linen_curtain"], bev=0)
art_plane("WallArt_Pic2", 0.30, 0.38, ( 0.06, 1.88, -2.942), mats["art_landscape"])

bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_apply=True)
print("REALISTIC_LOFT_READY:", OUT_GLB)
