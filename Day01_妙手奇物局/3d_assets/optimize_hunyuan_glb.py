"""
Blender 5.3 批量精修 + 减面 + 尺寸归一化 + PBR 贴图压缩打包 GLB 工具 (v2)
支持对腾讯混元 3D 3.6 导出的 200 万面 4K PBR 高模进行：
1. 焊缝合并 (remove_doubles 保留完整 UV 接缝)，杜绝减面破洞
2. 专属工艺精修：
   - edison_lamp: 自动剔除分离飘浮的乳白玻璃泡，仅保留完美黄铜底座+灯口+钨丝支架，并精确归中
   - mirror: 自动探测圆镜中心与内圈半径，正面覆贴零裂纹物理银镜面 (Mirror_Glass)、背面补古董黄铜背板
   - magnifier: 自动掏空黄铜框内不透明圆片，原位嵌入高精度透明双凸透镜 (Mag_ConvexGlass)
3. 底部中心归正至 (0,0,0) 并按真实米制物理高度缩放
4. Decimate 压面至 Web 60fps 级别 + 3 通道 PBR 贴图降采样 JPEG 打包输出
"""
import sys
import os
import math
import argparse
import bpy
import bmesh
from mathutils import Vector

argv = sys.argv
argv = argv[argv.index("--") + 1:] if "--" in argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--input", required=True)
ap.add_argument("--output", required=True)
ap.add_argument("--faces", type=int, default=6000)
ap.add_argument("--tex-size", type=int, default=768)
ap.add_argument("--target-height", type=float, default=0.0)
ap.add_argument("--special", default="none", choices=["none", "edison_lamp", "mirror", "magnifier"])
args = ap.parse_args(argv)

bpy.ops.wm.read_factory_settings(use_empty=True)

in_path = os.path.abspath(args.input)
bpy.ops.import_scene.gltf(filepath=in_path)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
if not meshes:
    raise RuntimeError(f"No mesh objects found in {in_path}")

bpy.ops.object.select_all(action="DESELECT")
for m in meshes:
    m.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1:
    bpy.ops.object.join()

obj = bpy.context.view_layer.objects.active
obj.name = os.path.splitext(os.path.basename(args.output))[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

before_faces = len(obj.data.polygons)

# 1. 焊接 Hunyuan 导出的 UV 分块顶点裂缝（保持 loop UV 完好），同时为灯具拆岛做准备
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.remove_doubles(threshold=0.0004)
bpy.ops.object.mode_set(mode="OBJECT")

# 2A. 爱迪生灯泡精修：自动剔除悬空分离的乳白玻璃壳（min_z > 0.12），只保留落地的黄铜灯座+钨丝架
if args.special == "edison_lamp":
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="LOOSE")
    bpy.ops.object.mode_set(mode="OBJECT")
    parts = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    keep = []
    removed = 0
    for pt in parts:
        bb = [pt.matrix_world @ Vector(c) for c in pt.bound_box]
        min_z = min(v.z for v in bb)
        if min_z < 0.10 and len(pt.data.polygons) > 1000:
            keep.append(pt)
        else:
            bpy.data.objects.remove(pt, do_unlink=True)
            removed += 1
    if not keep:
        raise RuntimeError("edison_lamp: failed to find grounded pedestal island")
    bpy.ops.object.select_all(action="DESELECT")
    for k in keep:
        k.select_set(True)
    bpy.context.view_layer.objects.active = keep[0]
    if len(keep) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = os.path.splitext(os.path.basename(args.output))[0]
    print(f"  [edison_lamp] removed {removed} floating island(s), kept grounded lamp+filament")

# 3. 底部中心归正至 (0,0,0) + 按真实物理高度等比缩放
def recenter_and_scale(target_obj, target_h):
    bb = [target_obj.matrix_world @ Vector(c) for c in target_obj.bound_box]
    min_x = min(v.x for v in bb); max_x = max(v.x for v in bb)
    min_y = min(v.y for v in bb); max_y = max(v.y for v in bb)
    min_z = min(v.z for v in bb); max_z = max(v.z for v in bb)
    target_obj.location = Vector((-(min_x + max_x) * 0.5, -(min_y + max_y) * 0.5, -min_z))
    bpy.ops.object.transform_apply(location=True)
    if target_h > 0:
        cur_h = max(1e-4, max_z - min_z)
        sc = target_h / cur_h
        target_obj.scale = (sc, sc, sc)
        bpy.ops.object.transform_apply(scale=True)
    bb2 = [target_obj.matrix_world @ Vector(c) for c in target_obj.bound_box]
    return (
        Vector((min(v.x for v in bb2), min(v.y for v in bb2), min(v.z for v in bb2))),
        Vector((max(v.x for v in bb2), max(v.y for v in bb2), max(v.z for v in bb2))),
    )

bmin, bmax = recenter_and_scale(obj, args.target_height)
dims = bmax - bmin

# 4. 减面至 Web 60fps 级别（在插入精密镜面/透镜前减面，确保精密光学面保持完美平滑！）
cur_faces = len(obj.data.polygons)
if cur_faces > args.faces:
    mod = obj.modifiers.new("DecimateWeb", "DECIMATE")
    mod.ratio = max(0.002, args.faces / float(cur_faces))
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
after_faces = len(obj.data.polygons)

extra_objs = []

def make_simple_pbr_mat(name, rgba, metal=0.0, rough=0.5, alpha=1.0):
    m = bpy.data.materials.new(name)
    if not getattr(m, "node_tree", None):
        m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = rough
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND" if hasattr(m, "blend_method") else "HASHED"
    return m

# 2B. 黄铜圆镜精修：自动测量圆镜中心与内圈半径，正反面贴零裂纹物理镜面 + 做旧黄铜背板
if args.special == "mirror":
    verts = [v.co for v in obj.data.vertices]
    # 找镜框最宽处的 Z 高度（即圆镜水平中轴）
    best_z = dims.z * 0.62
    best_w = 0.0
    for k in range(30):
        z_lo = dims.z * (0.45 + k * 0.015)
        z_hi = z_lo + 0.018
        xs = [v.x for v in verts if z_lo <= v.z <= z_hi]
        if len(xs) > 10:
            w = max(xs) - min(xs)
            if w > best_w:
                best_w = w
                best_z = (z_lo + z_hi) * 0.5
    # 找中轴附近薄镜片的 Y 范围及内圈半径
    center_ys = [v.y for v in verts if math.hypot(v.x, v.z - best_z) < best_w * 0.14]
    y_front = min(center_ys) if center_ys else -0.012
    y_back  = max(center_ys) if center_ys else  0.012
    # 沿半径扫出镜片变厚（遇到黄铜框）的位置
    r_inner = best_w * 0.38
    base_thick = max(0.010, y_back - y_front)
    for step in range(12, 46):
        r0 = best_w * (step * 0.01)
        r1 = r0 + 0.010
        ys = [v.y for v in verts if r0 <= math.hypot(v.x, v.z - best_z) <= r1]
        if len(ys) > 8 and (max(ys) - min(ys)) > base_thick + 0.022:
            r_inner = r0 + 0.006
            break
    print(f"  [mirror] cz={best_z:.3f}, r_inner={r_inner:.3f}, y=[{y_front:.3f},{y_back:.3f}]")

    # 正面零裂纹银镜面（法线朝 Blender -Y = Three.js +Z）
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r_inner, depth=0.006,
                                        location=(0, y_front - 0.003, best_z),
                                        rotation=(math.pi / 2, 0, 0))
    glass = bpy.context.active_object
    glass.name = "Mirror_Glass"
    glass.data.materials.append(make_simple_pbr_mat("Mat_MirrorSilver", (0.92, 0.96, 1.0, 1.0), metal=0.96, rough=0.04))
    extra_objs.append(glass)

    # 背面做旧拉丝黄铜背板（盖住背面 UV 接缝，彻底无裂纹）
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r_inner, depth=0.006,
                                        location=(0, y_back + 0.003, best_z),
                                        rotation=(math.pi / 2, 0, 0))
    backp = bpy.context.active_object
    backp.name = "Mirror_BrassBack"
    backp.data.materials.append(make_simple_pbr_mat("Mat_MirrorBackBrass", (0.48, 0.36, 0.18, 1.0), metal=0.82, rough=0.34))
    extra_objs.append(backp)

# 2C. 放大镜精修：掏空黄铜框内不透明圆片，原位嵌入真透明双凸透镜 (Mag_ConvexGlass)
if args.special == "magnifier":
    verts = [v.co for v in obj.data.vertices]
    upper_verts = [v for v in verts if v.z > dims.z * 0.52]
    max_x_up = max(v.x for v in upper_verts)
    min_x_up = min(v.x for v in upper_verts)
    lens_d = max_x_up - min_x_up
    cz = bmax.z - lens_d * 0.5
    cx = (max_x_up + min_x_up) * 0.5
    cy_list = [v.y for v in upper_verts if math.hypot(v.x - cx, v.z - cz) < lens_d * 0.25]
    cy = (min(cy_list) + max(cy_list)) * 0.5 if cy_list else 0.0
    r_cut = lens_d * 0.415
    print(f"  [magnifier] center=({cx:.3f},{cy:.3f},{cz:.3f}), lens_d={lens_d:.3f}, r_cut={r_cut:.3f}")

    # 用 bmesh 精准删除镜框内部不透明圆片，保留外部完整黄铜圈与胡桃木手柄底座
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    to_del = [f for f in bm.faces if math.hypot(f.calc_center_median().x - cx, f.calc_center_median().z - cz) < r_cut]
    bmesh.ops.delete(bm, geom=to_del, context="FACES")
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

    # 生成高精度双凸光学镜片 (Mag_ConvexGlass)
    bm_l = bmesh.new()
    segs = 36
    rings = 10
    r_lens = r_cut + 0.008
    c_thick = 0.044
    e_thick = 0.010
    def hz(rn): return 0.5 * (c_thick * (1.0 - rn * rn) + e_thick * rn * rn)
    top_c = bm_l.verts.new((0, -hz(0), 0))
    bot_c = bm_l.verts.new((0,  hz(0), 0))
    top_r, bot_r = [], []
    for ri in range(1, rings + 1):
        rn = ri / rings
        rr = r_lens * rn
        yy = hz(rn)
        tr, br = [], []
        for si in range(segs):
            a = 2.0 * math.pi * si / segs
            tr.append(bm_l.verts.new((rr * math.cos(a), -yy, rr * math.sin(a))))
            br.append(bm_l.verts.new((rr * math.cos(a),  yy, rr * math.sin(a))))
        top_r.append(tr); bot_r.append(br)
    for si in range(segs):
        sn = (si + 1) % segs
        bm_l.faces.new((top_c, top_r[0][si], top_r[0][sn]))
        bm_l.faces.new((bot_c, bot_r[0][sn], bot_r[0][si]))
    for ri in range(rings - 1):
        for si in range(segs):
            sn = (si + 1) % segs
            bm_l.faces.new((top_r[ri][si], top_r[ri + 1][si], top_r[ri + 1][sn], top_r[ri][sn]))
            bm_l.faces.new((bot_r[ri][sn], bot_r[ri + 1][sn], bot_r[ri + 1][si], bot_r[ri][si]))
    for si in range(segs):
        sn = (si + 1) % segs
        bm_l.faces.new((top_r[-1][si], bot_r[-1][si], bot_r[-1][sn], top_r[-1][sn]))
    bmesh.ops.recalc_face_normals(bm_l, faces=bm_l.faces)
    mesh_l = bpy.data.meshes.new("Mag_ConvexGlass")
    bm_l.to_mesh(mesh_l)
    bm_l.free()
    lens_obj = bpy.data.objects.new("Mag_ConvexGlass", mesh_l)
    bpy.context.collection.objects.link(lens_obj)
    lens_obj.location = (cx, cy, cz)
    for p in lens_obj.data.polygons:
        p.use_smooth = True
    lens_obj.data.materials.append(make_simple_pbr_mat("Mat_ConvexGlass", (0.80, 0.93, 1.0, 0.34), metal=0.05, rough=0.05, alpha=0.34))
    extra_objs.append(lens_obj)

# 5. 压缩内嵌 PBR 贴图至目标尺寸以内并打包为轻量 JPEG
for img in bpy.data.images:
    w, h = img.size[0], img.size[1]
    if w > args.tex_size or h > args.tex_size:
        scale_f = args.tex_size / float(max(w, h))
        nw = max(64, int(round(w * scale_f)))
        nh = max(64, int(round(h * scale_f)))
        img.scale(nw, nh)
    try:
        img.pack()
    except Exception:
        pass

bpy.ops.object.select_all(action="DESELECT")
obj.select_set(True)
for eo in extra_objs:
    eo.select_set(True)
bpy.context.view_layer.objects.active = obj

os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=os.path.abspath(args.output),
    export_format="GLB",
    export_image_format="JPEG",
    export_jpeg_quality=82,
    export_draco_mesh_compression_enable=False,
    use_selection=True,
)
size_kb = os.path.getsize(args.output) / 1024.0
print(f"[OK] {os.path.basename(args.output)} | faces: {before_faces} -> {after_faces} | dims=({dims.x:.3f},{dims.y:.3f},{dims.z:.3f}) | size: {size_kb:.1f} KB")
