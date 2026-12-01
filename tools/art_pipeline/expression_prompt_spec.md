# 立绘微表情差分提示词与两档控幅宪法（内置 `image-generator` 专用）

> **永久结论**：角色微表情差分一律由内置 `image-generator` 生成，配合 **路径 A（仅对齐融合原图人脸纯不透明区，严禁 AI 抠图，100% 沿用用户原手抠 Alpha）**，保证画风/线稿/睫毛清晰度与底图一致、零轮廓抖动。

## 一、角色性格两档控幅分类

| 档位 | 适用角色 | 核心控幅目标 |
|---|---|---|
| **Tier 1 · 常规情绪角色** | 贝阿特丽丝、诺艾儿、海伦娜、阿琼、易容希尔维亚（眷寒渔）、克劳德、索菲亚、雷纳德、药神、风神等 | 沿用标准「表情幅度小」自然微表情约束：拒绝欧美/二次元搞笑大表情，保留温和优雅、符合西幻轻小说质感的真实眉眼嘴微调。 |
| **Tier 2 · 面瘫 / 冰山 / 极克制角色** | **艾诺（Aino）、常态希尔维亚（幼年/少年）、爱丽丝（Alice）、夏洛特（Charlotte）、法神（Fashen）** | **必须注入「超克制面瘫微动（Ultra-Deadpan Micro-Shift）」强约束**：远看 95%+ 仍维持原图冷淡扑克脸，仅在近景/推镜下察觉 **1–2px 像素级极微肌肉松动**，彻底压制内置生图工具爱把眉眼画太夸张的惯性。 |

---

## 二、Tier 2 面瘫角色「超克制微动」硬提示词模板（必须整段注入）

### 通用硬锁头（每次必带）
```text
EXACT PIXEL-LOCKED MICRO-EXPRESSION EDIT of the reference anime portrait.
STRICT ULTRA-DEADPAN KUUDERE RULE: This character is an extremely stoic, poker-faced ice-beauty. Keep 96% of her exact neutral facial structure, head pose, hair strands, lighting, outfit, and pure white/clean framing IDENTICAL to the reference image.
CRITICAL ANTI-EXAGGERATION CONSTRAINTS (MUST OBEY):
- DO NOT draw big emotional anime expressions.
- DO NOT angle eyebrows sharply into an angry V-shape or troubled arc.
- DO NOT widen the mouth into a U-shaped smile, grin, open mouth, or downturned frown.
- DO NOT squint eyes into happy arcs or widen eyes dramatically.
- DO NOT add heavy cheek blush, sweat drops, anime symbols, or extra dramatic face shadows.
- At normal viewing distance, she MUST still look cool, composed, and nearly poker-faced; only upon careful inspection should the subtle 1-2 millimeter micro-shift be noticeable.
```

### 各情绪单点微动配方（每次仅允许 1 个主微动 + 最多 1 个极微辅助）

> **⚠️ 视觉红线（实测教训）：凡画 `smile`（任何幅度微笑），绝对禁止写 `half-lidded`（半垂眼）或压低上眼睑！** 上眼睑下压叠加嘴角上扬会产生极其油腻违和的**“邪魅反派冷笑 / smug smirk”**。微笑必须严格锁定原图的**纯净自然睁眼高度**（仅靠下眼睑微柔与唇角微调传达暖意）。

1. **`smile`（冰山轻度微融笑 · 区别于「中度浅笑」）**
   - `EYES & BROWS (STRICT ANTI-SMUG LOCK)`: **KEEP EXACT ORIGINAL EYE OPENING HEIGHT AND UPPER EYELID POSITION 100% IDENTICAL TO THE REFERENCE!** DO NOT lower or droop the upper eyelids! DO NOT draw half-lidded, sleepy, squinting, or smug/villainous bedroom-eyes! Keep her gaze completely clean, pure, clear, and innocent-cool — ONLY soften the lower lash line by 3–5% at most. Eyebrows stay 100% calm and natural (zero tilted/cocky brow).
   - `MOUTH`: Keep her mouth TINY, closed, delicate, and narrow (nearly the same short width as the neutral reference) — ONLY lift the outer tips softly by **1–2 pixels** into a pure, quiet, gentle thaw (not a wide smile, and NEVER an asymmetric or cocky smirk!).
   - `CHEEKS`: Zero blush (or barely perceptible warmth). Overall impression: a pure, quiet, restrained ice-girl whose frost barely softens — zero smugness, zero villainous vibe.
   - *(注：如需更明显一档的「中度浅笑」，保持同样纯净睁眼高度，允许唇线自然展宽成柔和闭口微笑弧度，绝不压眼皮。)*

2. **`serious`（冷峻警戒 / 极微沉静）**
   - `BROWS`: Keep eyebrows almost horizontal and calm — ONLY draw the inner tips down/inward by **1–2 millimeters** (barely perceptible focus, NEVER furrowed angry V-brows or frowning glare!).
   - `EYES`: Keep the exact eye shape — sharpen pupil focus slightly straight ahead, upper eyelid lowered by at most 1–2 pixels for quiet composure (NOT angry squinting!).
   - `MOUTH`: Keep the exact tiny neutral closed mouth (same short width, flat and firm — NEVER stretched wider or pulled downward into an angry grimace!). Overall impression: silent, icy, unshakeable alertness, NOT anger.

3. **`shy`（极微移目 / 极淡耳颊粉晕）**
   - `MOUTH & BROWS`: Keep her tiny closed mouth and flat calm eyebrows **99% identical** to neutral (NO flustered mouth, NO troubled/curved brows!).
   - `EYES`: Shift only the irises/pupils **2–3 pixels slightly to one side** (subtle guarded averted gaze while keeping the exact cool half-lidded eye shape).
   - `BLUSH`: Add ONLY a whisper-faint, translucent pastel-pink tint (`10–15%` opacity max) near the outer upper cheeks / ear edge — NEVER heavy blush streaks or flustered anime blushing. Overall impression: she is trying hard to hide any reaction behind her poker face.

4. **`sad`（冷寂微垂 / 极克制失落）**
   - `EYES & BROWS`: Lower the upper eyelid by **2–3 pixels** (slightly more downcast cool gaze) with barely a 1-millimeter lift at the very inner brow tip (NO dramatic crying brows, NO tears unless specifically scripted!).
   - `MOUTH`: Keep her tiny closed mouth completely calm and slightly still (zero dramatic quiver or exaggerated frown). Overall impression: quiet, hollow, restrained solitude.

---

## 三、Tier 1 常规角色微表情提示词摘要
- 保持 `EXACT PIXEL-LOCKED MICRO-EXPRESSION EDIT`，锁定头身姿态、发型、光影与衣装 100% 一致；
- 维持当前已验证有效的自然微幅标准：嘴角/眉眼可做轻柔自然的优雅微调（闭口浅笑、轻蹙眉、自然柔和淡颊红），严禁二次元搞笑夸张五官、大嘴露齿或破坏原图线条清晰度。

---

## 四、零 AI 抠图后处理（路径 A 强制流程）
1. 严禁对生图结果运行任何自动抠图脚本；
2. 以用户手抠的原图 `assets/portraits/<id>_normal.webp` 为原始画布，将 `image-generator` 输出做高精度五官特征对齐后，**仅把脸部内部纯不透明区（`base.alpha == 255` 且位于眼眉嘴颊软羽化 ROI 内）融合进底图**；
3. 校验 `alpha_exact == True`（Alpha 通道逐像素等于原手抠图）及边缘抖动 `= 0` 后，无损导出 `.webp` 入库。
