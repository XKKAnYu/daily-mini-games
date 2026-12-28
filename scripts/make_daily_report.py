# -*- coding: utf-8 -*-
"""
《每天一个小游》每日学习汇报 .docx 生成器
严格复刻参考模板（微软雅黑、A4 边距 2.03/2.4cm、1.25 行距、蓝标题 + 粗体双引号核心名词呼应）。
"""
import os
import re
import docx
from docx.shared import Pt, Cm, RGBColor
from docx.oxml.ns import qn


def set_run_font(run, size_pt, color_hex, bold=False):
    run.bold = bold
    run.font.name = '微软雅黑'
    run.font.size = Pt(size_pt)
    run.font.color.rgb = RGBColor.from_string(color_hex)
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn('w:rFonts'))
    if rfonts is None:
        rfonts = docx.oxml.OxmlElement('w:rFonts')
        rpr.insert(0, rfonts)
    rfonts.set(qn('w:ascii'), '微软雅黑')
    rfonts.set(qn('w:hAnsi'), '微软雅黑')
    rfonts.set(qn('w:eastAsia'), '微软雅黑')
    rfonts.set(qn('w:cs'), '微软雅黑')


def add_styled_paragraph(doc, text_or_parts, size_pt=11.0, color_hex='1E293B',
                         bold=False, space_before=2.25, space_after=3.75, line_spacing=1.25):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line_spacing
    if isinstance(text_or_parts, str):
        # 自动把 “...” 里面的内容加粗并加深色，确保与模板视觉一致
        tokens = re.split(r'(“[^”]+”)', text_or_parts)
        for tk in tokens:
            if not tk:
                continue
            is_term = tk.startswith('“') and tk.endswith('”')
            r = p.add_run(tk)
            set_run_font(r, size_pt, '0F172A' if is_term else color_hex, bold=(bold or is_term))
    else:
        for txt, is_b, col in text_or_parts:
            r = p.add_run(txt)
            set_run_font(r, size_pt, col or color_hex, bold=is_b)
    return p


def build_report(out_path, date_str, weekday_str, stage_progress, done_items, terms, tomorrow_plan):
    doc = docx.Document()
    sec = doc.sections[0]
    sec.top_margin = Cm(2.03)
    sec.bottom_margin = Cm(2.03)
    sec.left_margin = Cm(2.4)
    sec.right_margin = Cm(2.4)

    # 标题与日期元信息
    add_styled_paragraph(
        doc, [(f'AI 学习每日汇报（{date_str}）', True, '0F172A')],
        size_pt=17.0, space_before=0, space_after=3.0
    )
    add_styled_paragraph(
        doc, [(f'汇报日期：{date_str}（{weekday_str}）  ｜  阶段进度：{stage_progress}', False, '475569')],
        size_pt=10.0, space_before=0, space_after=7.0
    )

    # 一、今日做了什么
    add_styled_paragraph(
        doc, [('一、今日做了什么（每件事一句话总结）', True, '1D4ED8')],
        size_pt=13.0, space_before=5.0, space_after=4.0
    )
    for idx, item in enumerate(done_items, 1):
        add_styled_paragraph(doc, f'{idx}. {item}', size_pt=11.0, color_hex='1E293B')

    # 二、今日核心新名词与解释
    add_styled_paragraph(
        doc, [('二、今日核心新名词与解释', True, '1D4ED8')],
        size_pt=13.0, space_before=7.0, space_after=4.0
    )
    for idx, (term, desc) in enumerate(terms, 1):
        add_styled_paragraph(
            doc,
            [
                (f'{idx}. ', False, '1E293B'),
                (f'“{term}”', True, '0F172A'),
                (f'：{desc}', False, '1E293B'),
            ],
            size_pt=11.0
        )

    # 明日预告
    add_styled_paragraph(
        doc, [(f'明日预告：{tomorrow_plan}', False, '475569')],
        size_pt=10.5, space_before=8.0, space_after=0
    )

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    doc.save(out_path)
    print('Generated:', out_path)


if __name__ == '__main__':
    out = r'd:\Gemini\每天一个小游\reports\学习汇报_2026-12-25.docx'
    build_report(
        out_path=out,
        date_str='2026-12-25',
        weekday_str='周五',
        stage_progress='Day 01《妙手奇物局》全流程收官与公网上线（跨模型立项、3D 写实 PBR 管线、全 8 关物理实战、性能提速、手机适配与 GitHub Pages 连载大厅发布）',
        done_items=[
            '启用“跨模型对抗策划（Cross-Model Swarm Critique）”，拉起 Claude Opus 5.5 毒舌评审多轮互怼纠偏，果断否决说教问答与抽象旧案，拍板《每天一个小游》面向 12–60 岁全年龄、传统学科内核、零做题零恐怖、现实真有用的产品铁律，并将首作从局限于光学的《借点光！》正式升级重命名为《妙手奇物局》。',
            '先通过灰盒验证玩法直觉，再实测砍掉容差割裂的冗余 2D 分支专注纯 3D 路线，保留卡通初版存档后搭建“离线程序化 PBR 管线（Offline Procedural PBR Pipeline）”，以 Blender 5.3 规范建模搭配离线多通道贴图，将橘猫毛发、金鱼鳞片、精装书、水彩挂画、胡桃木与锻打红铜推升至半写实光影质感。',
            '围绕多轮一线实机试玩持续打磨空间与交互体验，落地“三态视角与一屋多景架构（Tri-View & Multi-Zone Loft）”，将光学 1–5 关与南墙新增的第 7 关电磁学《隔空来电》、第 8 关声学《震碎高脚杯》永久融合在同一间扩建阳光大客厅，同时果断删去过于深奥的风洞失速关与鸡肋小锤子，并在第 5 关实装“径向挖孔光学遮罩（Projected Radial Clarity Mask）”实现仅镜片内高清、镜外保持近视/老花模糊。',
            '针对网页首开假死与开局首次滑动掉帧痛点，落地“着色器预编译与静态阴影烘焙（Shader Pre-Compile & Baked Shadows）”，配合点光源精简、贴图瘦身与分帧异步加载彻底根治首滑卡顿，同时锁死顶栏零跳动、大幅拉展 3D 视口并借无头浏览器实拍修复画布白屏隐患。',
            '完成手机竖屏自适应排版、竖屏 FOV 自动加宽与双指捏合漫步交互，同步产出零依赖单文件直开包解决手机本地打开丢样式难题，并封装“清单驱动公网大厅（Manifest-Driven Static Portal）”搭配一键发版体检脚本，正式将 Day 01《妙手奇物局》发布上线至 GitHub Pages 公网。',
        ],
        terms=[
            (
                '跨模型对抗策划（Cross-Model Swarm Critique）',
                '让不同大模型分别扮演「制作人」与「毒舌评审」围绕同一设计方案多轮挑刺交锋；既避免单一模型陷入自说自话，也能在写代码前提前暴露“像做题、太抽象、玩家玩不懂”等致命短板。'
            ),
            (
                '离线程序化 PBR 管线（Offline Procedural PBR Pipeline）',
                '不依赖外部大图和网络 CDN，纯靠本地算法实时生成漫反射、凹凸与粗糙度多通道材质贴图，再叠加室内物理环境反射球（PMREM），让轻量化离线网页也能呈现接近写实 3D 引擎的木纹、毛发与金属质感。'
            ),
            (
                '三态视角与一屋多景架构（Tri-View & Multi-Zone Loft）',
                '将多套关卡作为互不重叠的功能区永久共存于同一间大空间里，玩家既能在自由视角下漫步环顾获得沉浸感，也能一键切至本关专属 2D 感物理剖面图看清底层规律，或切至全屋全景纵览全局。'
            ),
            (
                '径向挖孔光学遮罩（Projected Radial Clarity Mask）',
                '将 3D 手持镜片的中心与半径实时投影到屏幕像素坐标，在背景虚焦模糊层上动态挖出一个跟随镜框移动的清晰圆孔——让玩家亲眼看到“只有透过镜片玻璃的区域随度数变高清，镜外世界依然模糊”的真实配镜体验。'
            ),
            (
                '着色器预编译与静态阴影烘焙（Shader Pre-Compile & Baked Shadows）',
                '在撤下加载遮罩前预先把全场景 WebGL 着色器编译进显存，并将不会移动的家具阴影改为按需烘焙而非每帧 60 次重复重绘——直接消除 3D 网页“开局第一下滑动巨卡、滑完才变顺”的冷编译与 GPU 过载顽疾。'
            ),
            (
                '清单驱动公网大厅（Manifest-Driven Static Portal）',
                '面向长期持续连载的静态站点封装模式：公网大厅首页不写死具体游戏，而是自动读取一份结构化清单文件生成卡片与入口；后续每天上线 Day 02、Day 03 时只需追加一条清单记录并推送，公网大厅即可全自动上新。'
            ),
        ],
        tomorrow_plan='沿用《妙手奇物局》沉淀下来的 3D 写实 PBR 管线、手机双端自适应标准与一键公网发布流程，正式启动 Day 02 全新学科小游的立项策划、灰盒验证与上线迭代。'
    )
