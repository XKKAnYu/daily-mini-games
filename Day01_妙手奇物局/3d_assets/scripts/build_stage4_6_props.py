"""
Day 01《借点光！》第 4~6 关专业 3D 道具与封闭场景打包脚本 (Blender 5.3)
- 第 4 关：桌面阳光玻璃鱼缸 + 河卵石/水草 + 可爱胖金鱼 + 竹柄捞鱼网
- 第 5 关：教室/客厅视力海报画板 + 桌面老花书本 + 木质验光镜片托盘（真·双凹透镜 / 平光镜 / 双凸透镜）
- 第 6 关：全封闭阳光小区 L 型拐角小院（四面围墙+绿篱+蓝天包围绝不露虚空）+ 镜杆 + 普通平面镜 + 橙色球面凸面镜 + 3 个盲区可爱目标（小黄鸭 / 小红踏板车 / 橙色路锥）

严格遵循《美术风格与资产规范》：公制 1m=1unit、硬表面 Bevel、平滑法线、程序化暖阳 PBR、零恐怖元素。
输出：
- blend/Day01_Stage46_Props.blend
- exports/Stage46_Props.glb
"""
import os, math, bpy, bmesh
from mathutils import Vector, Euler

OUT_GLB = r"d:\Gemini\每天一个小游\Day01_借点光\3d_assets\exports\Stage46_Props.glb"
OUT_BLEND = r"d:\Gemini\每天一个小游\Day01_借点光\3d_assets\blend\Day01_Stage46_Props.blend"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
col = bpy.context.scene.collection


def hex_rgba(h, a=1.0):
    h = h.lstrip("#")
    vals = [int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in vals) + (a,)


def make_mat(name, col_hex, rough=0.55, metal=0.0, trans=0.0, ior=1.45, coat=0.0, emit_hex=None, emit_str=0.0):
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


def cyl(name, r1, r2, d, loc, mat, rot=(0, 0, 0), segs=24, bev=0.005, parent=None):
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
    bmesh.ops.create_uvsphere(bm, u_segments=22, v_segments=14, radius=r)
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
        major_segments=28, minor_segments=12,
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
    """支持双凸 (c_thick > e_thick)、双凹 (c_thick < e_thick)、平光 (c_thick == e_thick)"""
    mesh = bpy.data.meshes.new(name + "_M")
    bm = bmesh.new()
    r_steps, a_steps = 8, 32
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
    "wood_mid":     make_mat("M_WoodMid", "#C9935B", rough=0.52),
    "wood_dark":    make_mat("M_WoodDark", "#7A4D2C", rough=0.45),
    "wood_light":   make_mat("M_WoodLight", "#E5C69A", rough=0.58),
    "bamboo":       make_mat("M_Bamboo", "#DEC08A", rough=0.55),
    "brass":        make_mat("M_Brass", "#E0AC4C", rough=0.22, metal=0.90),
    "steel":        make_mat("M_Steel", "#94A3B8", rough=0.30, metal=0.85),
    "iron":         make_mat("M_Iron", "#334155", rough=0.45, metal=0.78),
    "glass_tank":   make_mat("M_TankGlass", "#E0F4FF", rough=0.04, trans=0.86, ior=1.50),
    "water":        make_mat("M_Water", "#7DD3FC", rough=0.06, trans=0.75, ior=1.333),
    "pebble_a":     make_mat("M_PebbleA", "#CBD5E1", rough=0.72),
    "pebble_b":     make_mat("M_PebbleB", "#D6C5B0", rough=0.75),
    "plant":        make_mat("M_Plant", "#4ADE80", rough=0.60),
    "plant_dark":   make_mat("M_PlantDark", "#22C55E", rough=0.62),
    "fish_orange":  make_mat("M_FishOrange", "#FB923C", rough=0.28, coat=0.5),
    "fish_fin":     make_mat("M_FishFin", "#FDE047", rough=0.35),
    "eye_black":    make_mat("M_EyeBlack", "#1E293B", rough=0.15),
    "net_mesh":     make_mat("M_NetMesh", "#F8FAFC", rough=0.70, trans=0.45),
    "concave_lens": make_mat("M_ConcaveGlass", "#C4B5FD", rough=0.04, trans=0.85, ior=1.52),
    "convex_lens":  make_mat("M_ConvexGlass", "#BAE6FD", rough=0.04, trans=0.85, ior=1.52),
    "flat_lens":    make_mat("M_FlatGlass", "#E2E8F0", rough=0.04, trans=0.88, ior=1.50),
    "paper":        make_mat("M_Paper", "#FFFDF7", rough=0.85),
    "board_face":   make_mat("M_BoardFace", "#FEFCE8", rough=0.78),
    "wall_cream":   make_mat("M_WallCream", "#F4EAD8", rough=0.82),
    "wall_cap":     make_mat("M_WallCap", "#D9A066", rough=0.62),
    "pave_light":   make_mat("M_PaveLight", "#E7DFD3", rough=0.78),
    "pave_road":    make_mat("M_PaveRoad", "#CBD5E1", rough=0.80),
    "zebra":        make_mat("M_Zebra", "#FFFFFF", rough=0.72),
    "grass":        make_mat("M_Grass", "#86EFAC", rough=0.78),
    "hedge":        make_mat("M_Hedge", "#4ADE80", rough=0.74),
    "sky":          make_mat("M_SkyDome", "#BAE6FD", rough=1.0, emit_hex="#CBE9FF", emit_str=0.85),
    "road_orange":  make_mat("M_RoadOrange", "#F97316", rough=0.30, coat=0.4),
    "mirror_surf":  make_mat("M_MirrorSurf", "#EAF7FF", rough=0.05, metal=0.92),
    "duck_yellow":  make_mat("M_DuckYellow", "#FACC15", rough=0.32, coat=0.35),
    "duck_beak":    make_mat("M_DuckBeak", "#F97316", rough=0.40),
    "scooter_red":  make_mat("M_ScooterRed", "#EF4444", rough=0.28, coat=0.45),
    "cone_orange":  make_mat("M_ConeOrange", "#FB923C", rough=0.42),
    "cone_white":   make_mat("M_ConeWhite", "#F8FAFC", rough=0.50),
}

# ==============================================================================
# 1. 第 4 关道具：桌面阳光玻璃鱼缸 + 真金鱼 + 竹柄捞鱼网
# ==============================================================================
aq_root = bpy.data.objects.new("Prop_Aquarium_Root", None)
col.objects.link(aq_root)
# 鱼缸尺寸：宽 1.16m (X), 深 0.52m (Y), 高 0.48m (Z), 原点在缸底中心
box("Aq_WoodBase", (1.20, 0.56, 0.032), (0, 0, 0.016), mats["wood_dark"], bev=0.008, parent=aq_root)
# 四角立柱边框（极细，绝不遮挡正面观测折射）
for sx in (-0.58, 0.58):
    for sy in (-0.26, 0.26):
        box(f"Aq_Post_{sx}_{sy}", (0.018, 0.018, 0.48), (sx, sy, 0.26), mats["wood_mid"], bev=0.004, parent=aq_root)
# 水底河卵石与水草
pebble_coords = [
    (-0.42, -0.10, 0.05), (-0.30, 0.08, 0.06), (-0.12, -0.12, 0.055),
    (0.05, 0.11, 0.05), (0.24, -0.09, 0.06), (0.42, 0.08, 0.055),
    (-0.22, -0.04, 0.045), (0.34, -0.02, 0.045), (0.14, -0.14, 0.05),
]
for idx, (px, py, pr) in enumerate(pebble_coords):
    sphere(f"Aq_Pebble_{idx}", pr, (px, py, 0.046), mats["pebble_a" if idx % 2 == 0 else "pebble_b"],
           scale=(1.2, 0.9, 0.52), parent=aq_root)
# 两侧水草（中间留空方便清晰观察金鱼和光路！）
for idx, (wx, wy, wh) in enumerate([(-0.46, 0.14, 0.26), (-0.38, 0.16, 0.20), (0.44, 0.13, 0.25), (0.36, 0.15, 0.19)]):
    cyl(f"Aq_Weed_{idx}", 0.016, 0.005, wh, (wx, wy, 0.035 + wh * 0.5),
        mats["plant" if idx % 2 == 0 else "plant_dark"], rot=(0.08, -0.06 if wx < 0 else 0.06, 0), segs=10, bev=0, parent=aq_root)
# 四壁透明玻璃（后、左、右、前）
box("Aq_GlassBack",  (1.16, 0.008, 0.46), (0,  0.26, 0.26), mats["glass_tank"], bev=0, parent=aq_root)
box("Aq_GlassFront", (1.16, 0.008, 0.46), (0, -0.26, 0.26), mats["glass_tank"], bev=0, parent=aq_root)
box("Aq_GlassLeft",  (0.008, 0.52, 0.46), (-0.58, 0, 0.26), mats["glass_tank"], bev=0, parent=aq_root)
box("Aq_GlassRight", (0.008, 0.52, 0.46), ( 0.58, 0, 0.26), mats["glass_tank"], bev=0, parent=aq_root)
# 透明水体块（水面高 Z = 0.42m）
box("Aq_WaterVolume", (1.14, 0.50, 0.39), (0, 0, 0.225), mats["water"], bev=0, parent=aq_root)

# 可爱圆润 3D 小金鱼（单独根节点，游戏里会克隆 1 条作视觉虚像！）
fish_root = bpy.data.objects.new("Prop_Goldfish_Root", None)
col.objects.link(fish_root)
sphere("Fish_Body", 0.056, (0, 0, 0), mats["fish_orange"], scale=(1.35, 0.72, 0.92), parent=fish_root)
# 大扇形尾鳍（朝 +X 方向，鱼头朝 -X）
cyl("Fish_TailUpper", 0.005, 0.042, 0.068, (0.088, 0, 0.022), mats["fish_fin"], rot=(0, math.radians(65), 0), segs=12, bev=0, parent=fish_root)
cyl("Fish_TailLower", 0.005, 0.038, 0.062, (0.086, 0, -0.020), mats["fish_fin"], rot=(0, math.radians(115), 0), segs=12, bev=0, parent=fish_root)
sphere("Fish_Dorsal", 0.026, (0.01, 0, 0.048), mats["fish_fin"], scale=(1.2, 0.25, 0.8), parent=fish_root)
for sy in (-0.036, 0.036):
    sphere(f"Fish_Eye_{sy}", 0.011, (-0.045, sy, 0.014), mats["eye_black"], parent=fish_root)

# 竹柄小捞鱼网（原点在网兜中心，方便游戏精准控制网兜落点！）
net_root = bpy.data.objects.new("Prop_FishNet_Root", None)
col.objects.link(net_root)
torus("Net_Rim", 0.075, 0.009, (0, 0, 0), mats["brass"], rot=(0, 0, 0), parent=net_root)
cyl("Net_Pocket", 0.028, 0.070, 0.095, (0, 0, -0.048), mats["net_mesh"], segs=18, bev=0, parent=net_root)
# 长竹柄沿 (-X, +Z) 斜向上伸出
cyl("Net_Pole", 0.011, 0.013, 0.72, (-0.29, 0, 0.23), mats["bamboo"], rot=(0, math.radians(-52), 0), segs=14, bev=0.002, parent=net_root)

# ==============================================================================
# 2. 第 5 关道具：墙面视力板 + 桌面老花故事书 + 3 枚可佩戴眼镜片（凹/平/凸）
# ==============================================================================
board_root = bpy.data.objects.new("Prop_VisionBoard_Root", None)
col.objects.link(board_root)
# 原点在画板背面中心，宽 1.18m, 高 0.72m
box("VisionBoard_Frame", (1.24, 0.04, 0.78), (0, 0.02, 0), mats["wood_mid"], bev=0.012, parent=board_root)
box("VisionBoard_Face",  (1.14, 0.01, 0.68), (0, -0.002, 0), mats["board_face"], bev=0, parent=board_root)

book_root = bpy.data.objects.new("Prop_StoryBook_Root", None)
col.objects.link(book_root)
# 原点在书底中心，微倾朝向玩家方便阅读
box("Book_Cover", (0.48, 0.34, 0.022), (0, 0, 0.011), mats["wood_dark"], bev=0.006, parent=book_root)
box("Book_PageL", (0.22, 0.31, 0.018), (-0.115, 0, 0.024), mats["paper"], rot=(0, math.radians(-4), 0), bev=0.003, parent=book_root)
box("Book_PageR", (0.22, 0.31, 0.018), ( 0.115, 0, 0.024), mats["paper"], rot=(0, math.radians(4), 0), bev=0.003, parent=book_root)

# 单片手持/眼前验光镜（共 3 枚独立根节点：凹透镜 / 平光镜 / 凸透镜，镜心在原点，镜面法线朝 Y 轴）
def build_eyeglass_lens(root_name, lens_type, mat_glass):
    r = bpy.data.objects.new(root_name, None)
    col.objects.link(r)
    torus(root_name + "_Rim", 0.145, 0.012, (0, 0, 0), mats["brass"], rot=(math.pi / 2, 0, 0), parent=r)
    # 两侧小鼻托与镜柄
    cyl(root_name + "_Stem", 0.010, 0.013, 0.16, (0.16, 0, -0.14), mats["wood_dark"],
        rot=(0, math.radians(38), 0), segs=12, bev=0.003, parent=r)
    if lens_type == "concave":
        optical_lens(root_name + "_Glass", 0.138, 0.010, 0.044, (0, 0, 0), mat_glass, rot=(math.pi / 2, 0, 0), parent=r)
    elif lens_type == "convex":
        optical_lens(root_name + "_Glass", 0.138, 0.048, 0.010, (0, 0, 0), mat_glass, rot=(math.pi / 2, 0, 0), parent=r)
    else:
        optical_lens(root_name + "_Glass", 0.138, 0.016, 0.016, (0, 0, 0), mat_glass, rot=(math.pi / 2, 0, 0), parent=r)
    return r

build_eyeglass_lens("Prop_LensConcave_Root", "concave", mats["concave_lens"])
build_eyeglass_lens("Prop_LensFlat_Root",    "flat",    mats["flat_lens"])
build_eyeglass_lens("Prop_LensConvex_Root",  "convex",  mats["convex_lens"])

# ==============================================================================
# 3. 第 6 关全封闭阳光小区 L 型拐角小院 + 两种路镜 + 3 个盲区目标
# ==============================================================================
corner_root = bpy.data.objects.new("Prop_CornerStreet_Root", None)
col.objects.link(corner_root)

# 地面与温馨蓝天外围环（封闭小院 11m x 11m，高 3.0m 暖阳围墙 + 蓝天圆筒，绝对看不到虚空！）
box("Corner_Ground", (12.0, 12.0, 0.12), (0, 0, -0.06), mats["pave_light"], bev=0, parent=corner_root)
# L 型沥青小区慢行道：南段 X∈[-2.8, 0.2], Y∈[-4.8, 1.4]；东段 X∈[-0.4, 4.8], Y∈[-0.2, 2.4]
box("Corner_RoadS", (2.6, 6.2, 0.02), (-1.2, -1.7, 0.01), mats["pave_road"], bev=0, parent=corner_root)
box("Corner_RoadE", (5.4, 2.6, 0.02), ( 2.2,  1.1, 0.01), mats["pave_road"], bev=0, parent=corner_root)
# 几条可爱斑马线
for i in range(4):
    box(f"Corner_Zebra_{i}", (0.34, 1.0, 0.025), (-2.0 + i * 0.55, -2.5, 0.013), mats["zebra"], bev=0, parent=corner_root)

# 关键 L 型盲区转角墙（挡住玩家直视右侧盲区小巷！位于 X∈[0.15, 5.2], Y∈[-4.8, -0.25]）
box("Corner_BlindWall_N", (5.0, 0.36, 2.25), (2.65, -0.35, 1.125), mats["wall_cream"], bev=0.02, parent=corner_root)
box("Corner_BlindWall_W", (0.36, 4.6, 2.25), (0.32, -2.55, 1.125), mats["wall_cream"], bev=0.02, parent=corner_root)
box("Corner_BlindCap_N",  (5.1, 0.44, 0.12), (2.65, -0.35, 2.30),  mats["wall_cap"],   bev=0.015, parent=corner_root)
box("Corner_BlindCap_W",  (0.44, 4.7, 0.12), (0.32, -2.55, 2.30),  mats["wall_cap"],   bev=0.015, parent=corner_root)

# 小院四面外围暖色花园围墙（完全围合整个视野，杜绝穿帮看到虚空！）
box("Corner_OuterN", (11.2, 0.35, 2.6), (0.0,  3.2, 1.3), mats["wall_cream"], bev=0.02, parent=corner_root)
box("Corner_OuterS", (11.2, 0.35, 2.6), (0.0, -5.2, 1.3), mats["wall_cream"], bev=0.02, parent=corner_root)
box("Corner_OuterW", (0.35, 8.8,  2.6), (-3.4, -1.0, 1.3), mats["wall_cream"], bev=0.02, parent=corner_root)
box("Corner_OuterE", (0.35, 8.8,  2.6), ( 5.2, -1.0, 1.3), mats["wall_cream"], bev=0.02, parent=corner_root)
# 墙头阳光瓦檐
box("Corner_OuterCapN", (11.3, 0.44, 0.12), (0.0,  3.2, 2.65), mats["wall_cap"], bev=0.015, parent=corner_root)
box("Corner_OuterCapW", (0.44, 8.9,  0.12), (-3.4, -1.0, 2.65), mats["wall_cap"], bev=0.015, parent=corner_root)
box("Corner_OuterCapE", (0.44, 8.9,  0.12), ( 5.2, -1.0, 2.65), mats["wall_cap"], bev=0.015, parent=corner_root)

# 几丛柔和圆润绿篱/小灌木点缀角落
for idx, (hx, hy, hr) in enumerate([(-2.8, 2.5, 0.55), (-2.2, 2.7, 0.45), (4.4, 2.5, 0.55), (-2.8, -0.6, 0.42), (1.0, -1.0, 0.45)]):
    sphere(f"Corner_Bush_{idx}", hr, (hx, hy, hr * 0.72), mats["hedge"], scale=(1.1, 1.0, 0.85), parent=corner_root)

# 拐角立柱底座（镜子装在 X=-2.25, Y=2.25 对角处，正对南来骑手和东侧盲区小巷！）
cyl("Corner_PostBase", 0.16, 0.18, 0.14, (-2.15, 2.15, 0.07), mats["iron"], bev=0.01, parent=corner_root)
cyl("Corner_PostPole", 0.055, 0.055, 2.25, (-2.15, 2.15, 1.15), mats["steel"], bev=0.004, parent=corner_root)

# 3 个盲区可爱 3D 目标（在 Blender 坐标系里先放在原点附近，游戏里按精确 Three.js 坐标摆放或随 corner_root 定位）
# 注意：Blender (x, y, z) -> glTF/Three.js (x, z, -y)！
# 所以 Blender Y = +1.1m 对应 Three.js Z = -1.1m，Blender Y = -0.35m 对应 Three.js Z = +0.35m！
# 我们把 3 个目标和 2 面可切换路镜做成独立根节点，方便 Three.js 精确控制与高亮动画！

# 目标 1：胖乎乎小黄鸭
duck_root = bpy.data.objects.new("Prop_TargetDuck_Root", None)
col.objects.link(duck_root)
sphere("Duck_Body", 0.24, (0, 0, 0.22), mats["duck_yellow"], scale=(1.22, 0.92, 0.88), parent=duck_root)
sphere("Duck_Head", 0.16, (-0.18, 0, 0.44), mats["duck_yellow"], parent=duck_root)
sphere("Duck_Beak", 0.08, (-0.33, 0, 0.42), mats["duck_beak"], scale=(1.1, 0.85, 0.45), parent=duck_root)
for sy in (-0.11, 0.11):
    sphere(f"Duck_Eye_{sy}", 0.025, (-0.27, sy, 0.49), mats["eye_black"], parent=duck_root)

# 目标 2：小红滑板车
scooter_root = bpy.data.objects.new("Prop_TargetScooter_Root", None)
col.objects.link(scooter_root)
box("Scooter_Deck", (0.72, 0.22, 0.06), (0, 0, 0.15), mats["scooter_red"], bev=0.015, parent=scooter_root)
cyl("Scooter_WheelF", 0.11, 0.11, 0.07, (-0.32, 0, 0.11), mats["iron"], rot=(math.pi / 2, 0, 0), bev=0.008, parent=scooter_root)
cyl("Scooter_WheelB", 0.11, 0.11, 0.07, ( 0.32, 0, 0.11), mats["iron"], rot=(math.pi / 2, 0, 0), bev=0.008, parent=scooter_root)
cyl("Scooter_Stem", 0.024, 0.024, 0.78, (-0.28, 0, 0.54), mats["steel"], rot=(0, math.radians(-10), 0), bev=0.003, parent=scooter_root)
cyl("Scooter_Bar", 0.022, 0.022, 0.42, (-0.34, 0, 0.92), mats["scooter_red"], rot=(math.pi / 2, 0, 0), bev=0.006, parent=scooter_root)

# 目标 3：醒目橙白安全路锥
cone_root = bpy.data.objects.new("Prop_TargetCone_Root", None)
col.objects.link(cone_root)
box("Cone_Base", (0.44, 0.44, 0.05), (0, 0, 0.025), mats["cone_orange"], bev=0.01, parent=cone_root)
cyl("Cone_Body", 0.18, 0.045, 0.62, (0, 0, 0.34), mats["cone_orange"], segs=24, bev=0.006, parent=cone_root)
cyl("Cone_Stripe", 0.132, 0.095, 0.15, (0, 0, 0.36), mats["cone_white"], segs=24, bev=0, parent=cone_root)

# 第 6 关路镜 A：普通矩形平面镜（镜面法线朝 Blender -Y，即 Three.js +Z！）
flat_m_root = bpy.data.objects.new("Prop_CornerFlatMirror_Root", None)
col.objects.link(flat_m_root)
box("CornerFlat_Back",  (0.92, 0.05, 0.68), (0, 0.03, 0), mats["steel"], bev=0.015, parent=flat_m_root)
box("CornerFlat_Glass", (0.84, 0.01, 0.60), (0, 0.0,  0), mats["mirror_surf"], bev=0, parent=flat_m_root)

# 第 6 关路镜 B：橙色遮阳檐大球面凸面镜（镜面凸向 Blender -Y，即 Three.js +Z！）
conv_m_root = bpy.data.objects.new("Prop_CornerConvexMirror_Root", None)
col.objects.link(conv_m_root)
torus("CornerConv_Rim", 0.48, 0.055, (0, 0.02, 0), mats["road_orange"], rot=(math.pi / 2, 0, 0), parent=conv_m_root)
cyl("CornerConv_Back", 0.48, 0.44, 0.09, (0, 0.08, 0), mats["road_orange"], rot=(math.pi / 2, 0, 0), segs=32, bev=0.015, parent=conv_m_root)
# 橙色顶部遮阳檐（只盖在镜框上方，绝不遮挡镜面！）
box("CornerConv_Hood", (0.78, 0.20, 0.06), (0, -0.09, 0.49), mats["road_orange"], rot=(math.radians(10), 0, 0), bev=0.02, parent=conv_m_root)
# 光亮凸面镜面（微凸球冠）
sphere("CornerConv_Glass", 0.45, (0, 0.03, 0), mats["mirror_surf"], scale=(1.0, 0.18, 1.0), parent=conv_m_root)

bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_apply=True)
print("STAGE46_PROPS_READY:", OUT_GLB)
