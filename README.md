# AI 旗舰模型 · 1080×1080 宣传短片合集

本项目包含四套原生 **1080×1080** 方形规格的 AI 旗舰模型（**Google DeepMind Gemini 4** & **OpenAI GPT-6.3 Astra**）宣传短片工程与成品：

## 1. Gemini 4 · 3D 苹果发布会 60fps 版（`gemini-4-apple/`）

- **最终成片**：`gemini-4-apple/final/Gemini-4-Apple-1080x1080-60fps.mp4`（33.75s · **真 60fps** · 128 BPM · H.264 High@L4.2 BT.709 · 48kHz AAC 立体声）
- **核心亮点**：
  - 官方 Google Gemini 四段精确圆弧星芒矢量与纯解析 float32 WebGL2 3D PBR 蓝宝石晶雕雕塑 + 三元素（Carbon · Neon · Hydrogen）铂金轨道光珠与无缝黑镜舞台倒影（`app/gemini-logo.js`、`app/gemini-3d-gl.js`）
  - 3D 倾斜悬浮铝合金元素工作站、CNC 倒角 3D 玻璃四档思维推杆（`LOW → MEDIUM → HIGH → XHIGH`）→ 3D 谷歌色谱推理三环、3D 飞越 Gemini 4 Bento Wall（1,048,576 上下文 / 77.4% HLE / 65.2% Terminal-Bench 4.1）、白棚 3D 玻璃圆柱基准对比（`app/gemini-3d-stage.js`）
  - 128 BPM 律动电音 + 阶梯升调 UI 交互音效（`tools/render-gemini-audio.mjs`）

### 重新构建与导出
```powershell
node gemini-4-apple/tools/render-gemini-audio.mjs
node gemini-4-apple/tools/render-gemini-video.mjs --mode video --fps 60
```

## 2. GPT-6.3 Astra · 3D 苹果发布会 60fps 版（`gpt-6.3-astra-apple/`）

- **最终成片**：`gpt-6.3-astra-apple/final/GPT-6.3-Astra-Apple-1080x1080-60fps.mp4`（33.75s · **真 60fps** · 128 BPM · H.264 High@L4.2 BT.709 · 48kHz AAC 立体声）
- **核心亮点**：
  - 官方 OpenAI 六瓣互锁花结精确矢量路径与 512×512 欧氏 SDF 实时挤出 3D 拉丝钛金雕塑（`app/openai-logo.js`、`app/apple-3d-gl.js`）
  - 3D 倾斜悬浮钛金显示设备、3D 雕刻玻璃开关与 Z 轴错落三环计时盘、3D 飞越 Apple Bento Wall、白棚 3D 玻璃圆柱基准对比（`app/apple-3d-stage.js`）
  - 128 BPM 律动电音 + 毫秒级苹果触感 UI 音效（`tools/render-apple-audio.mjs`）

### 重新构建与导出
```powershell
node gpt-6.3-astra-apple/tools/render-apple-audio.mjs
node gpt-6.3-astra-apple/tools/render-apple-video.mjs --mode video --fps 60
```

## 3. GPT-6.3 Astra · IMAX 院线科幻大片版（`gpt-6.3-astra-blockbuster/`）

- **最终成片**：`gpt-6.3-astra-blockbuster/final/GPT-6.3-Astra-IMAX-1080x1080.mp4`（45.6s · 30fps · H.264 High@L4.1 BT.709 · 48kHz AAC 立体声）
- **技术管线**：3 幕 8K 概念底板 + 3 幕 RTX GPU 实时 3D Raymarching 奇观 + 5 段中文电影旁白（`audio/vo01..05.wav`）+ 46s 管弦铜管 BRAAAM 侧链混音母带。

### 重新构建与导出
```powershell
node gpt-6.3-astra-blockbuster/tools/pack-plates.mjs
node gpt-6.3-astra-blockbuster/tools/render-score.mjs
node gpt-6.3-astra-blockbuster/tools/mix-master.mjs
node gpt-6.3-astra-blockbuster/tools/render-cinema.mjs --mode video --fps 30
```

## 4. GPT-6.3 Astra · 商业 MG 动态图形交互版（`gpt-6.3-astra-promo/`）

- **单文件离线网页版**：`gpt-6.3-astra-promo/dist/index.html`（零依赖，双击可播，支持 `←/→`、`空格`、`O`、`M`、`F`）
- **MP4 成片**：`gpt-6.3-astra-promo/dist/GPT-6.3-Astra-Promo-1080x1080.mp4`（48.0s · 30fps · 1080×1080）

### 重新构建与导出
```powershell
node gpt-6.3-astra-promo/tools/build.mjs
node gpt-6.3-astra-promo/tools/render-audio.mjs
node gpt-6.3-astra-promo/tools/capture.mjs --mode video --fps 30
```
