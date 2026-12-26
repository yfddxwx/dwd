# 程序化 3D / MG 视频自动化生产工坊（`dwd`）

一套**零实拍、纯代码驱动**的程序化视频渲染与音画自动化生产合集：基于 HTML5 Canvas / 手写 WebGL2 GLSL / Three.js PBR 2.0 图形引擎、无头浏览器 CDP 确定性逐帧抓拍、Node.js 纯代码音频合成、阿里云百炼 TTS 自动对轨与 FFmpeg 广播级混音封装。

仓库包含 **2 大产品线 · 7 套独立工程**：
- **《零基础装机必修课》11 集长教程系列**（`pc-build-series/` · 16:9 1920×1080 · **Three.js PBR 2.0 明亮科技摄影棚**）
- **AI 旗舰模型宣传短片合集**（6 套工程 · 涵盖 1080×1080 60fps 苹果发布会风、1080×1920 9:16 抖音竖屏配音版、IMAX 科幻大片版、单文件离线 MG 版）

---

## 一、《零基础装机必修课》11 集全流程 3D 教程（`pc-build-series/`）

> **画质规格**：`1920×1080`（16:9 横屏）· 30fps / 60fps 可选 · TV-range `BT.709 / yuv420p` H.264 High@L4.2 · 48kHz 256kbps AAC
> **渲染管线**：Three.js `0.172` 明亮科技摄影棚 PBR 2.0（6 软箱 PMREM HDRI + `HemisphereLight` + `ACESFilmicToneMapping` + 4× MSAA + `UnrealBloomPass` + 广播级 2D HUD 与双色关键词字幕）
> **配音对轨**：阿里云百炼 CLI（`qwen-audio-3.1-tts-flash` · 许南川 `xunanchuan_v3.1`）+ `ffprobe` 自动对轨 + 108 BPM 程序化配乐 + `sidechaincompress` 侧链闪避 + EBU R128 `-14 LUFS` 母带 + `.srt` 外挂字幕

### 全系列 11 集目录（已全部升级交付 Three.js PBR 2.0）

| 集数 | 目录 ID | 标题 | 核心知识点与避坑重点 | PBR 2.0 工程 |
| :--- | :--- | :--- | :--- | :--- |
| **EP00** | `ep00-buying-guide` | **装机物料采购指南** | 预算黄金比、Intel/AMD 平台兼容与 DDR5 防买错、机箱限长限高与电源功率、避坑矿卡翻新与开箱验货 | `three-pbr2/ep00-buying-guide/` |
| **EP01** | `ep01-overview` | **装机全景图：八大件与 5 铁律** | 八大核心硬件分工、主板四大核心区、风道方向、工具与防静电、新手必背 5 条红线 | `three-pbr2/ep01-overview/` |
| **EP02** | `ep02-cpu-mobo` | **CPU 与主板安装** | Intel LGA1700/1851 vs AMD AM5 压杆、金三角对齐、严禁按压、压杆声与黑盖弹飞保修 | `three-ep02/` |
| **EP03** | `ep03-ram-ssd` | **内存与 M.2 固态** | 双通道 A2/B2 插槽原理、防呆缺口与咔哒锁止、M.2 30° 斜插、撕导热垫蓝膜 | `three-pbr2/ep03-ram-ssd/` |
| **EP04** | `ep04-cooler-paste` | **散热器与硅脂** | 铜底保护膜必撕铁律、五点涂法、风冷塔体风道朝向、360 水冷冷排高位防气阻、CPU_FAN 接线 | `three-pbr2/ep04-cooler-paste/` |
| **EP05** | `ep05-case-standoff` | **机箱与铜柱** | ATX 9 颗黄铜铜柱核对与拆多余防短路、分体式 I/O 挡板弹片避坑、斜插落座与对角锁 M3 螺丝 | `three-pbr2/ep05-case-standoff/` |
| **EP06** | `ep06-psu-cables` | **电源与模组线** | 严禁跨品牌混线、CPU 4+4Pin / PCIe 6+2Pin / 12V-2x6 辨别、风扇朝下进风、背线三预穿 | `three-pbr2/ep06-psu-cables/` |
| **EP07** | `ep07-gpu-install` | **显卡安装与防烧** | PCIe×16 钢铁装甲槽与尾扣锁止、12V-2x6 零缝隙零露黄 + 35mm 留直、防弯支架、双 8Pin 独立线 | `three-pbr2/ep07-gpu-install/` |
| **EP08** | `ep08-front-panel` | **机箱跳线与理线** | F_PANEL 9 针矩阵、HD_AUDIO vs USB 2.0 防呆空针、USB 3.0 19 针垂直防弯、5V ARGB 防烧、三通道理线 | `three-pbr2/ep08-front-panel/` |
| **EP09** | `ep09-first-boot` | **首次通电排障** | 电源 I/O 开关确认、显示线插独显而非主板、DDR5 自检训练、EZ Debug 四色自检灯速查 | `three-pbr2/ep09-first-boot/` |
| **EP10** | `ep10-bios-os` | **BIOS 必改三项与装系统** | XMP/EXPO 满血频率、ReBAR、PWM 静音风扇曲线、官网纯净 Win11、驱动顺序与高刷新率 | `three-pbr2/ep10-bios-os/` |

### 常用构建与导出命令

```bash
# 0. 安装 Three.js 依赖（唯一 npm 依赖）
npm --prefix pc-build-series ci

# 1. 生成百炼配音、自动对轨、程序化 BGM 与侧链混音母带（master.wav + .srt）
node pc-build-series/tools/generate-vo.mjs --ep ep04-cooler-paste
node pc-build-series/tools/render-bgm.mjs --ep ep04-cooler-paste
node pc-build-series/tools/mix-episode.mjs --ep ep04-cooler-paste --wav-only

# 2. Three.js PBR 2.0 关键帧验收 / 1080p 视频导出（EP00, EP01, EP03–EP10）
node pc-build-series/tools/render-three-episode.mjs --ep ep04-cooler-paste --mode snap
node pc-build-series/tools/render-three-episode.mjs --ep ep04-cooler-paste --mode video --fps 30

#    EP02 独立 PBR 2.0 舞台导出：
node pc-build-series/tools/render-three-ep02.mjs --mode video --fps 30

# 3. 批量导出全套 12 张 16:9 电影感封面（总封面 + EP00–EP10，支持 Windows / Linux / macOS）
node pc-build-series/tools/render-covers.mjs
```

更多细节参见 [pc-build-series/README.md](pc-build-series/README.md) 与 [pc-build-series/SERIES_PLAN.md](pc-build-series/SERIES_PLAN.md)。

---

## 二、AI 旗舰模型宣传短片合集（6 套工程）

### 1. Gemini Helium · Google 9:16 抖音竖屏 60fps 配音版（`gemini-helium-google-9x16/`）
- **规格**：`1080×1920`（9:16 竖屏）· 36.36s · **真 60fps** · 132 BPM · 含纯电音版与百炼科技旁白侧链混音版（`-14 LUFS`）
- **构建与导出**：
  ```bash
  node gemini-helium-google-9x16/tools/render-helium-audio.mjs
  node gemini-helium-google-9x16/tools/render-helium-video.mjs --mode video --fps 60
  node gemini-helium-google-9x16/tools/mix-helium-vo.mjs
  ```

### 2. Claude Fable 5.2 · 暖调陶釉 3D 60fps 版（`claude-fable-5.2/`）
- **规格**：`1080×1080` · 36.61s · **真 60fps** · 118 BPM · 暖羊皮纸 × 陶土橙 × 拉丝黄铜品牌视觉语言
- **亮点**：512×512 `R16F` 浮点 SDF 3D 窑变陶釉 Claude 星芒雕塑、3D 陶瓷思维推杆与陶釉基准柱（`app/claude-3d-gl.js`）
- **构建与导出**：
  ```bash
  node claude-fable-5.2/tools/render-claude-audio.mjs
  node claude-fable-5.2/tools/render-claude-video.mjs --mode video --fps 60
  ```

### 3. Gemini 4 · 3D 苹果发布会 60fps 版（`gemini-4-apple/`）
- **规格**：`1080×1080` · 33.75s · **真 60fps** · 128 BPM · H.264 High@L4.2 BT.709 · 48kHz AAC
- **亮点**：纯解析 float32 WebGL2 3D PBR 蓝宝石星芒雕塑、Carbon/Neon/Hydrogen 铂金轨道、3D 玻璃四档思维推杆与 Bento Wall
- **构建与导出**：
  ```bash
  node gemini-4-apple/tools/render-gemini-audio.mjs
  node gemini-4-apple/tools/render-gemini-video.mjs --mode video --fps 60
  ```

### 4. GPT-6.3 Astra · 3D 苹果发布会 60fps 版（`gpt-6.3-astra-apple/`）
- **规格**：`1080×1080` · 33.75s · **真 60fps** · 128 BPM · H.264 High@L4.2 BT.709 · 48kHz AAC
- **亮点**：官方 OpenAI 六瓣互锁花结 512×512 欧氏 SDF 实时挤出 3D 拉丝钛金雕塑、Apple Bento Wall 与触感 UI 音效
- **构建与导出**：
  ```bash
  node gpt-6.3-astra-apple/tools/render-apple-audio.mjs
  node gpt-6.3-astra-apple/tools/render-apple-video.mjs --mode video --fps 60
  ```

### 5. GPT-6.3 Astra · IMAX 院线科幻大片版（`gpt-6.3-astra-blockbuster/`）
- **规格**：`1080×1080` · 45.6s · 30fps · 3 幕 8K 概念底板 + 3 幕实时 GLSL 3D Raymarching + 5 段中文电影旁白 + 管弦铜管 BRAAAM 侧链混音
- **构建与导出**：
  ```bash
  node gpt-6.3-astra-blockbuster/tools/pack-plates.mjs
  node gpt-6.3-astra-blockbuster/tools/render-score.mjs
  node gpt-6.3-astra-blockbuster/tools/mix-master.mjs
  node gpt-6.3-astra-blockbuster/tools/render-cinema.mjs --mode video --fps 30
  ```

### 6. GPT-6.3 Astra · 商业 MG 动态图形交互版（`gpt-6.3-astra-promo/`）
- **规格**：`1080×1080` · 48.0s · 30fps · 零依赖单文件离线网页 `dist/index.html`（支持 `←/→`、`Space`、`O`、`M`、`F`）
- **构建与导出**：
  ```bash
  node gpt-6.3-astra-promo/tools/build.mjs
  node gpt-6.3-astra-promo/tools/render-audio.mjs
  node gpt-6.3-astra-promo/tools/capture.mjs --mode video --fps 30
  ```

---

## 三、大文件管理规范（避免触及 GitHub 100 MiB 单文件限制）

- 根目录 `.gitignore` 已默认忽略所有新增 `*.mp4` 文件，且已清理 `pc-build-series/` 下被 PBR 2.0 取代的 10 个旧版 WebGL2 成片（释放约 558 MiB）。
- 建议在本机使用 **GitHub Releases** 托管全部终版 MP4 成片，随后将 `.mp4` 从 Git 追踪中移除：
  ```bash
  # 1. 将 11 集 PBR 2.0 终版成片与 AI 宣传片上传至 GitHub Releases
  gh release create pc-build-series-v2.0 --title "零基础装机必修课 11 集 PBR 2.0 终版成片" \
    pc-build-series/episodes/*/final/*-PBR2-1080p30-VO.mp4 \
    pc-build-series/three-demo/final/EP02-ThreeJS-Photoreal-1080p60.mp4

  gh release create ai-promos-v1.0 --title "AI 旗舰模型宣传短片合集 v1.0" \
    gemini-helium-google-9x16/final/*.mp4 \
    claude-fable-5.2/final/*.mp4 \
    gemini-4-apple/final/*.mp4 \
    gpt-6.3-astra-apple/final/*.mp4 \
    gpt-6.3-astra-blockbuster/final/*.mp4 \
    gpt-6.3-astra-promo/dist/*.mp4

  # 2. 确认 Releases 上传完成后，仅取消 Git 追踪（保留本地磁盘文件）
  git rm --cached "**/*.mp4"
  git commit -m "chore: move MP4 deliverables to GitHub Releases"
  ```
