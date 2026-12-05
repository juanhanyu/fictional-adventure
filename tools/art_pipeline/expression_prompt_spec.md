# 立绘微表情差分提示词与控幅宪法（内置 `image-generator` 专用 · 精细多词后缀 · 最低腮红零粉色大象版）

> **永久结论**：角色微表情差分一律由内置 `image-generator` 生成，配合 **路径 A（对齐融合原图纯不透明内部区域，严禁 AI 抠图，100% 沿用用户原手抠 Alpha）**。

---

## 一、四项永久红线（精细后缀 · 最低腮红 · 全员克制 · 零粉色大象）

实测教训表明：
1. 粗粒度单后缀（如 `_happy`、`_sad`、`_serious`、`_shy`）完全无法区分具体场景中的真实微情绪（例如同样是笑，逗趣浅笑、姐系柔笑、劫后释然笑、强撑窄笑完全不同）；
2. 内置生图工具极容易过度渲染大块厚重二次元腮红；
3. 提示词堆砌否定词（如 `DO NOT draw smug / frown / blush`）会触发「粉色大象效应」，反向画出禁止表情。

因此所有新建与返修差分必须严格遵守 **四项铁律**：
1. **强制 2–4 词场景精细语义后缀（废除单词粗后缀）**：
   - 命名统一采用 `<底图前缀>_<2~4词英文场景微表情后缀>`（如 `sylvia_teenage_quiet_amused_smile`、`beatrice_teenage_brave_held_narrow_smile`、`alice_teenage_silent_grief_tears_glint`），每枚差分必须先绑定真实剧本行号与原著情绪语境，绝不再笼统命名为 `_happy` / `_sad` / `_serious` / `_shy`。
2. **腮红压至最低程度（仅两档）**：
   - **常规情绪（85%–90%+，含所有笑、严肃、悲伤、含泪、决意）**：**零腮红锁原肤**——严禁出现 `blush`、`flushed`、`rosy`、`red cheeks`、`pink cheeks`、`peach warmth` 等任何词，并显式锁定：`Keep her/his cheeks completely clean, pale, and even-toned, matching the exact natural skin tone of the reference image.`
   - **极少数微窘移目镜头**：**极微弱 5% 最低档**——以「轻微移目 + 微收唇角」为主表达窘意，同样禁用 `blush / flushed / rosy / pink / red`，颊面仅用中性极微描述：`Maintain clean, natural porcelain skin almost identical to the reference image, with at most an ultra-faint, barely perceptible veil of pale warm undertone on the upper outer cheekbones.`
3. **全员整体极克制 + 100% 正向极简描述（Zero Negative-Emotion Words）**：
   - 全员表情拒绝夸张变形（闭唇微笑控制在 1–3mm、警戒眉心轻收 1–2px、含泪仅下睑缘一线细清光、3/4 侧脸严格像素锁死原头角与下颌轮廓及两眼坐标）；
   - 提示词全文只描述要画的 1–2 处细微正向肌肉/目光变化，绝不出现任何负向情绪词或 `do not / don't / without / avoid / never` 等否定触发句式。
4. **路径 A 局部精准 ROI 融合 + 必过 `2.5×` 逐像素验眼**：
   - 仅唇角微动表情（如面瘫浅笑、`sylvia_teenage` 三种闭唇浅笑）强制走 **`mouth` 模式**，物理锁死 100.00% 原始眉眼与下颌线；
   - 涉及眉眼变动的差分走 **`face` 模式**（仅开放纯不透明内部区域），融合前必须亲眼放大 `2.5×` 叠看原图眼睑、眉峰、下颌与唇角，核验 `alpha_diff == 0`。

---

## 二、角色两档分级与正向提示词配方

| 档位 | 适用角色 | 控幅策略 |
|---|---|---|
| **Tier 1 · 常规情绪角色** | 贝阿特丽丝、诺艾儿、海伦娜、阿琼、易容希尔维亚（眷寒渔）、克劳德、索菲亚、雷纳德、药神、风神 | 自然温和微表情，允许眼眉唇轻度联动，保持优雅西幻轻小说质感。 |
| **Tier 2 · 面瘫 / 冰山 / 极克制角色** | **艾诺（Aino）、常态希尔维亚、爱丽丝（Alice）、夏洛特（Charlotte）、法神（Fashen）** | **单点正向极简微调**：远看仍保持清冷克制感，只给极轻柔的 1 处微变化，绝不堆砌负面禁词。 |

### Tier 2 面瘫角色正向提示词模板（精细多词后缀 · 零重腮红 · 纯净零负向词）

1. **`quiet_micro_smile`（冰山轻度微融笑 · `mouth` 模式 · 零腮红锁原肤）**
   ```text
   Make a precise local expression edit of this anime portrait using the full 3:4 reference image as the canvas. Keep the exact framing, scale, placement, pure white background, hair, accessories, outfit, pose, lighting, and linework.
   Preserve her exact original head angle, jawline silhouette, nose bridge, and both eye coordinates pixel for pixel.
   Edit only her closed mouth: lift the corners of her closed lips by about one pixel into a faint, quiet, peaceful closed-lip curve, preserving the original lip width.
   Keep her cheeks completely clean, pale, and even-toned, matching the exact natural skin tone of the reference image.
   ```

2. **`cold_guarded_focus`（清冷警戒 / 专注 · `face` 模式 · 零腮红锁原肤）**
   ```text
   Make a precise local expression edit of this anime portrait using the full 3:4 reference image as the canvas. Keep the exact framing, scale, placement, pure white background, hair, accessories, outfit, pose, lighting, and linework.
   Preserve her exact head angle, nose bridge, jawline silhouette, facial proportions, and eye placement.
   Give her gaze a steady single-point focus at eye level, draw the inner brow tips inward by one pixel for quiet concentration, and hold her small closed mouth level and composed.
   Keep her cheeks completely clean, pale, and even-toned, matching the exact natural skin tone of the reference image.
   ```

3. **`subtle_averted_glance`（克制移目微窘 · `face` 模式 · 极微弱 5% 最低档）**
   ```text
   Make a precise local expression edit of this anime portrait using the full 3:4 reference image as the canvas. Keep the exact framing, scale, placement, pure white background, hair, accessories, outfit, pose, lighting, and linework.
   Preserve her exact head angle, nose bridge, jawline silhouette, facial proportions, and eye placement.
   Shift her irises gently one pixel down and aside in a quiet averted glance, and draw one closed lip corner inward by a single pixel, keeping her brows calm and steady.
   Maintain clean, natural porcelain skin almost identical to the reference image, with at most an ultra-faint, barely perceptible veil of pale warm undertone on the upper outer cheekbones.
   ```

4. **`quiet_downcast_melancholy`（清冷微垂 / 静默失落 · `face` 模式 · 零腮红锁原肤）**
   ```text
   Make a precise local expression edit of this anime portrait using the full 3:4 reference image as the canvas. Keep the exact framing, scale, placement, pure white background, hair, accessories, outfit, pose, lighting, and linework.
   Preserve her exact head angle, nose bridge, jawline silhouette, facial proportions, and eye placement.
   Settle her irises one pixel lower within the original eye openings, lift the inner brow tips by a tiny fraction, and keep her small closed mouth still and quiet.
   Keep her cheeks completely clean, pale, and even-toned, matching the exact natural skin tone of the reference image.
   ```

---

## 三、零 AI 抠图后处理（路径 A 强制流程）
1. 严禁对生图结果运行任何自动抠图脚本；
2. 以用户手抠原图 `assets/portraits/<id>_normal.webp` 为画布，高精度平移对齐后，按表情类型选择：
   - **嘴部单点微动型**（如面瘫 `micro_smile`）：仅在鼻底至下巴纯不透明内部做软羽化融合，100% 物理锁死原始眼眉；
   - **眼眉口联动型**（如 `serious` / `shy` / `sad` / 常规 `smile`）：在脸部内部纯不透明区域（`base.alpha == 255`）软羽化融合；
3. 校验 `alpha_exact == True` 并亲眼放大 `2.5×` 逐像素复核眼睑、眉峰、嘴角均无崩坏后，无损导出 `.webp` 入库。
