# 《零基础装机必修课》视频自动化生产工程（`pc-build-series/`）

一套专为 **16:9 横屏（1920×1080）多集硬件装机教程** 设计的零实拍程序化视频引擎：
- **精密 2.5D/3D 硬件工程图解**（自研 `engine/hw-kit.js`：主板、CPU、DDR5 内存、M.2 固态、三风扇显卡、双塔散热、全模组电源、机箱风道、防呆放大镜、避坑红框）
- **百炼免费 TTS 一键批量配音 + `ffprobe` 全自动音画对轨**（无需手动调速卡点）
- **48kHz 教程向律动 BGM + 机械卡扣/提示音效自动打点**
- **侧链闪避混音（EBU R128 -14 LUFS）+ 同步关键词字幕 + 自动导出 `.srt`**

---

## 快速上手（以 EP01 为例）

### 1. 直接使用本机已登录的百炼 CLI（零配置即用！）
脚本默认自动调用本机 `bailian.cmd speech synthesize`（`qwen-audio-3.1-tts-flash` + 许南川 `xunanchuan_v3.1` 沉稳科技男声）：
```powershell
# 完整流程（百炼 CLI 配音 → 自动对轨 → 渲染 BGM → 渲染 1080p 视频 → 侧链混音 + SRT）
node pc-build-series/tools/build-episode.mjs --ep ep01-overview --fps 30

# 如需 60fps 终极丝滑发布版：
node pc-build-series/tools/build-episode.mjs --ep ep01-overview --fps 60
```

> 如需在无百炼 CLI 的机器上使用纯 HTTP 接口，也可复制 `.env.example` 为 `.env` 填入 `DASHSCOPE_API_KEY` 并传 `--backend http`。

### 3. 常用分步命令
```powershell
# A. 仅用百炼免费模型生成配音并自动计算 timeline.json（支持跳过已生成缓存，加 --force 强制重跑）
node pc-build-series/tools/generate-vo.mjs --ep ep01-overview --model qwen3-tts-flash --voice Ethan

#    无 API Key 时，可先估算口播时间轴用于画面预览/无声母版渲染：
node pc-build-series/tools/generate-vo.mjs --ep ep01-overview --estimate

#    若你用百炼控制台网页手工下载了 vo_01.wav .. vo_N.wav 放到 episodes/<ep>/audio/，运行同步即可：
node pc-build-series/tools/generate-vo.mjs --ep ep01-overview --sync-only

# B. 渲染教程配乐 + 按时间轴精准打点的机械/提示音效
node pc-build-series/tools/render-bgm.mjs --ep ep01-overview

# C. 截取全集关键帧 QA 截图（输出到 episodes/<ep>/snaps/）
node pc-build-series/tools/render-video.mjs --ep ep01-overview --mode snap

# D. 渲染 1920×1080 视频流（支持 --fps 60 或 --fps 30）
node pc-build-series/tools/render-video.mjs --ep ep01-overview --mode video --fps 60

# E. 广播级人声增强 + BGM 侧链闪避 + 无损视频合流 + 生成外挂 SRT 字幕
node pc-build-series/tools/mix-episode.mjs --ep ep01-overview
```

### 4. 浏览器实时交互预览
直接用 Chrome / Edge 打开 `pc-build-series/engine/index.html?ep=ep01-overview`（或本地静态服务打开），支持：
- `Space` 播放 / 暂停
- `←` / `→` 快退 / 快进 2 秒
- `S` 显示 / 隐藏内嵌字幕
- 底部进度条拖动任意定位

---

## 输出产物位置
- **PBR 2.0 终版成片**：`episodes/<ep>/final/<ep>-PBR2-1080p30-VO.mp4`
- **外挂字幕**：`episodes/<ep>/final/<ep>.srt`
- **全套 12 张 16:9 封面**：`covers/final/`（总封面 + `EP00`–`EP10`）
- **质检关键帧**：`three-pbr2/<ep>/snaps/` / `episodes/<ep>/snaps/`

### Three.js PBR 2.0 渲染与封面导出
```powershell
# 安装 Three.js 依赖（仅需一次）
npm --prefix pc-build-series ci

# 渲染 EP00、EP01、EP03–EP10 任意分集 PBR 2.0 关键帧 / 视频
node pc-build-series/tools/render-three-episode.mjs --ep ep04-cooler-paste --mode snap
node pc-build-series/tools/render-three-episode.mjs --ep ep04-cooler-paste --mode video --fps 30

# 渲染 EP02 独立 PBR 2.0 舞台
node pc-build-series/tools/render-three-ep02.mjs --mode video --fps 30

# 批量导出全套 12 张 16:9 封面（支持 Windows / Linux / macOS）
node pc-build-series/tools/render-covers.mjs
```

