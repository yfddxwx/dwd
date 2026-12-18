# GPT-6.3 Astra · 1080×1080 宣传短片项目

本项目包含两套原生 **1080×1080** 方形规格的 **GPT-6.3 Astra** 宣传短片制作工程与成片：

## 1. IMAX 院线大片版（`gpt-6.3-astra-blockbuster/`）

- **最终成片**：`gpt-6.3-astra-blockbuster/final/GPT-6.3-Astra-IMAX-1080x1080.mp4`（45.6s · 30fps · H.264 High@L4.1 BT.709 · 48kHz AAC 立体声）
- **技术管线**：
  - 3 幕 8K 影视概念实拍底板（`keyframes/`）+ RTX GPU WebGL2/GLSL 实时体积光/声波畸变/超光速穿梭特效
  - 3 幕纯 GPU 实时 3D Raymarching 奇观（24H 熔金 `∞` 黑海雕塑、相对论 Gargantua 黑洞、液态铬金六芒星极光海镜）
  - 5 段真人质感中文电影旁白（`audio/vo01..05.wav`）+ 46s 管弦铜管 BRAAAM 配乐（`tools/render-score.mjs`）+ FFmpeg 侧链闪避混音母带（`tools/mix-master.mjs`）

### 重新构建与导出
```powershell
node gpt-6.3-astra-blockbuster/tools/pack-plates.mjs
node gpt-6.3-astra-blockbuster/tools/render-score.mjs
node gpt-6.3-astra-blockbuster/tools/mix-master.mjs
node gpt-6.3-astra-blockbuster/tools/render-cinema.mjs --mode video --fps 30
```

## 2. 商业 MG 动态图形交互版（`gpt-6.3-astra-promo/`）

- **单文件离线网页版**：`gpt-6.3-astra-promo/dist/index.html`（零依赖，双击浏览器可播放，支持 `←/→`、`空格`、`O`、`M`、`F`）
- **MP4 成片**：`gpt-6.3-astra-promo/dist/GPT-6.3-Astra-Promo-1080x1080.mp4`（48.0s · 30fps · 1080×1080）

### 重新构建与导出
```powershell
node gpt-6.3-astra-promo/tools/build.mjs
node gpt-6.3-astra-promo/tools/render-audio.mjs
node gpt-6.3-astra-promo/tools/capture.mjs --mode video --fps 30
```
