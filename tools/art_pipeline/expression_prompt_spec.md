# 立绘微表情差分提示词与控幅宪法（内置 `image-generator` 专用 · 正向零粉色大象版）

> **永久结论**：角色微表情差分一律由内置 `image-generator` 生成，配合 **路径 A（对齐融合原图纯不透明内部区域，严禁 AI 抠图，100% 沿用用户原手抠 Alpha）**。

---

## 一、核心避坑铁律：严禁「粉色大象效应（Pink Elephant Ban）」

实测教训表明：在给多模态生图模型写提示词时，如果堆砌大量否定词（例如 `DO NOT draw smug / villainous smirk / droopy half-closed eyelids / angry V-brows`），模型注意力会被这些负面关键词直接吸走，反而画出邪魅冷笑、下压眼皮或怒眉！

因此所有差分提示词必须严格遵守 **三项铁律**：
1. **100% 正向极简描述（Zero Negative-Emotion Words）**：只描述你**想要看到的 1–2 处正面微变化**，全文绝不出现 `smug`、`smirk`、`half-lidded`、`droopy`、`angry`、`frown`、`grin`、`blush`、`squint` 等任何禁止表情词（哪怕前面加了 `NO`/`DO NOT` 也绝对禁止出现！）。
2. **明确声明未提及部位保持原样**：用简短中性句锁定其余区域（`Keep her exact original eyes, eyelashes, eyebrows, hair, pose, outfit, lighting, and solid white background unchanged.`）。
3. **路径 A 局部精准 ROI 融合 + 必过逐像素验眼**：
   - 对于**仅唇角微动的面瘫极轻度表情**（如艾诺「冰山轻度微融笑」），路径 A 支持使用**下脸/口部精准羽化 ROI**，从像素级物理锁死原图 100.00% 原始眉眼零变形；
   - 凡涉及眉眼变动的差分，融合前必须由主代理亲眼放大 `2.5×` 与原图叠看眼睑线高度，严禁走过场放行。

---

## 二、角色两档分级与正向提示词配方

| 档位 | 适用角色 | 控幅策略 |
|---|---|---|
| **Tier 1 · 常规情绪角色** | 贝阿特丽丝、诺艾儿、海伦娜、阿琼、易容希尔维亚（眷寒渔）、克劳德、索菲亚、雷纳德、药神、风神 | 自然温和微表情，允许眼眉唇轻度联动，保持优雅西幻轻小说质感。 |
| **Tier 2 · 面瘫 / 冰山 / 极克制角色** | **艾诺（Aino）、常态希尔维亚、爱丽丝（Alice）、夏洛特（Charlotte）、法神（Fashen）** | **单点正向极简微调**：远看仍保持清冷克制感，只给极轻柔的 1 处微变化，绝不堆砌负面禁词。 |

### Tier 2 面瘫角色正向提示词模板（纯净零负向词）

1. **`smile`（冰山轻度微融笑）**
   ```text
   Exact pixel-locked portrait edit of the reference anime character on a pure solid white background.
   Keep her exact original clear open eyes, eyelashes, gaze, calm eyebrows, silver hair, head angle, navy snowflake outfit, hand pose, lighting, and lineart style completely identical to the reference image.
   Make only one delicate, minimal edit to her closed mouth: gently soften her tiny neutral mouth into a very faint, quiet, peaceful closed-lip smile, symmetrical and serene.
   ```
   *(若需要「中度浅笑」，将末尾改为 `a gentle, warm, soft closed-lip smile, serene and clear-eyed` 即可。)*

2. **`serious`（清冷警戒 / 专注）**
   ```text
   Exact pixel-locked portrait edit of the reference anime character on a pure solid white background.
   Keep her exact original hair, face contour, head angle, outfit, hand pose, lighting, and crisp lineart identical to the reference image.
   Make only a subtle, calm composure shift: give her clear icy eyes a slightly sharper, steady forward focus, bring the inner tips of her eyebrows subtly closer by a tiny fraction for quiet concentration, and keep her tiny closed mouth calm, straight, and composed.
   ```

3. **`shy`（克制微移目 / 极淡耳颊粉意）**
   ```text
   Exact pixel-locked portrait edit of the reference anime character on a pure solid white background.
   Keep her exact original calm eyebrows, tiny closed neutral mouth, hair, outfit, lighting, and crisp lineart identical to the reference image.
   Make only two delicate micro-edits: shift her clear irises gently a tiny step to one side in a quiet averted glance, and add a whisper-faint touch of soft pastel rose warmth along her outer cheekbones.
   ```

4. **`sad`（清冷微垂 / 静默失落）**
   ```text
   Exact pixel-locked portrait edit of the reference anime character on a pure solid white background.
   Keep her exact original hair, outfit, hand pose, lighting, and crisp lineart identical to the reference image.
   Make only a subtle, quiet expression shift: soften her gaze slightly downward in peaceful melancholy, lift the very inner ends of her eyebrows by a tiny fraction, and keep her small closed mouth still and quiet.
   ```

---

## 三、零 AI 抠图后处理（路径 A 强制流程）
1. 严禁对生图结果运行任何自动抠图脚本；
2. 以用户手抠原图 `assets/portraits/<id>_normal.webp` 为画布，高精度平移对齐后，按表情类型选择：
   - **嘴部单点微动型**（如面瘫 `micro_smile`）：仅在鼻底至下巴纯不透明内部做软羽化融合，100% 物理锁死原始眼眉；
   - **眼眉口联动型**（如 `serious` / `shy` / `sad` / 常规 `smile`）：在脸部内部纯不透明区域（`base.alpha == 255`）软羽化融合；
3. 校验 `alpha_exact == True` 并亲眼放大 `2.5×` 逐像素复核眼睑、眉峰、嘴角均无崩坏后，无损导出 `.webp` 入库。
