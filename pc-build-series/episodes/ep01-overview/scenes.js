/* =========================================================================
   episodes/ep01-overview/scenes.js —— 真 3D WebGL2 PBR 电影级硬件教程舞台（EP01）
   - 底层 #gl3d：全实体 3D 硬件建模 + 摄影棚三点软箱金属反光 + 黑镜地板实时倒影 + 3D 立体流光风道
   - 上层 #stage：3D 投影死锁激光标线 + 磨砂暗玻璃悬浮 HUD 卡片 + 广播级关键词同步字幕
   ========================================================================= */
(function () {
  'use strict';

  const K = window.HW_KIT;
  const P = K.PAL;

  function drawSectionHeader(ctx, tag, title, accent = P.cyan) {
    ctx.save();
    ctx.font = `800 15px ${K.FONT_MONO}`;
    const pillW = Math.max(216, Math.ceil(ctx.measureText(tag).width) + 38);
    K.rrect(ctx, 56, 98, pillW, 34, 8);
    ctx.fillStyle = K.hexAlpha(accent, 0.18);
    ctx.fill();
    ctx.strokeStyle = K.hexAlpha(accent, 0.72);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.fillText(tag, 56 + pillW / 2, 121);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 34px ${K.FONT_CN}`;
    ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 14;
    ctx.fillText(title, 56 + pillW + 20, 126);
    ctx.restore();
  }

  /* 轻盈玻璃态浮动信息卡（绝不喧宾夺主，衬托 3D 实体硬件！） */
  function drawGlassCard(ctx, x, y, w, h, opts = {}) {
    const col = opts.color || P.cyan;
    const active = opts.active ?? true;
    ctx.save();
    ctx.shadowColor = active ? K.hexAlpha(col, 0.25) : 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = active ? 24 : 14;
    K.rrect(ctx, x, y, w, h, opts.r ?? 14);
    ctx.fillStyle = active ? 'rgba(9, 15, 28, 0.78)' : 'rgba(7, 11, 20, 0.56)';
    ctx.fill();
    ctx.restore();

    K.rrect(ctx, x, y, w, h, opts.r ?? 14);
    ctx.strokeStyle = active ? K.hexAlpha(col, 0.72) : 'rgba(148,163,184,0.20)';
    ctx.lineWidth = active ? 2 : 1.2;
    ctx.stroke();

    // 顶部玻璃细高光边
    const hl = ctx.createLinearGradient(x, y, x + w, y);
    hl.addColorStop(0, 'rgba(255,255,255,0)');
    hl.addColorStop(0.5, active ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.08)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl;
    ctx.fillRect(x + 14, y + 1, w - 28, 1.5);
  }

  /* 3D 屏幕投影激光标线 + 精致浮窗 */
  function draw3DCallout(ctx, pt2d, bx, by, title, sub, color, prog = 1, alignRight = false) {
    if (!pt2d || !pt2d.visible || prog <= 0.02) return;
    K.drawCallout(ctx, pt2d.x, pt2d.y, bx, by, title, sub, color, prog, alignRight);
  }

  /* 炫酷镜头冷青暗角 + 顶部柔光晕（让 WebGL2 3D 画面更具院线棚拍质感） */
  function drawStudioVignette(ctx, W, H, accent = P.cyan) {
    ctx.save();
    const vg = ctx.createRadialGradient(W * 0.54, H * 0.48, H * 0.30, W * 0.5, H * 0.5, W * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(3, 6, 12, 0.56)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // 微弱主题顶部光幕
    const topGlow = ctx.createRadialGradient(W * 0.62, 60, 20, W * 0.62, 60, 680);
    topGlow.addColorStop(0, K.hexAlpha(accent, 0.14));
    topGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, H * 0.55);
    ctx.restore();
  }

  /* ==================== SCENE 01: 3D 八大硬件悬浮爆炸奇观 ==================== */
  function renderIntro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 1.1, localT));
    const explode = K.easeOutCubic(K.inv(0.25, 1.85, localT));

    // 电影级慢速环绕仰拍镜头（广角完整容纳右侧 3D 悬浮硬件星座与倒影）
    const camYaw = -0.32 + Math.sin(t * 0.42) * 0.14;
    const camR = 8.45 - enter * 0.40;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(camYaw) * camR - 1.55, 2.45 + Math.sin(t * 0.6) * 0.16, Math.cos(camYaw) * camR],
      target: [-0.95, 0.05, 0.0],
      fov: 36,
      floorY: -2.25,
      accent: [0.12, 0.82, 1.0]
    });

    // 中央 3D ATX 主板：42° 倾斜展示金属 VRM + LGA 插槽 + RGB 装甲
    const mbY = 0.08 + Math.sin(t * 1.9) * 0.07;
    const mbRoot = M4.compose(0.95, mbY, -0.15, 0.70, -0.30 + Math.sin(t * 0.5) * 0.08, 0.04, 0.86, 0.86, 0.86);
    gl3d.drawMotherboard3D(mbRoot, { highlight: 'all', ramA2B2: true });

    // 周围 6 大真 3D 硬件沿 3D 空间深度爆炸悬浮环绕（精准错开标签零重叠！）
    const orbitParts = [
      {
        label: 'CPU 处理器', col: P.cyan,
        pos: [0.95 - 1.85 * explode, 1.38 * explode + Math.sin(t * 2.3) * 0.08, 0.90 * explode],
        draw: p => gl3d.drawCPU3D(M4.compose(p[0], p[1], p[2], 0.62, t * 0.75, 0.18, 1.32, 1.32, 1.32), { glow: 1 })
      },
      {
        label: 'DDR5 RGB 内存', col: P.cyanBright,
        pos: [0.95 + 1.95 * explode, 1.24 * explode + Math.sin(t * 2.1 + 1.2) * 0.08, 0.55 * explode],
        draw: p => {
          const base = M4.compose(p[0], p[1], p[2], 0.25, -0.55 + Math.sin(t * 0.8) * 0.20, -0.18, 1.05, 1.05, 1.05);
          gl3d.drawRAM3D(M4.mul(base, M4.translate(-0.14, 0, 0)));
          gl3d.drawRAM3D(M4.mul(base, M4.translate(0.14, 0, 0)));
        }
      },
      {
        label: 'M.2 NVMe 固态', col: P.amber,
        pos: [0.95 - 2.15 * explode, -0.05 + Math.sin(t * 2.4 + 2.1) * 0.07, 1.35 * explode],
        draw: p => gl3d.drawM2SSD3D(M4.compose(p[0], p[1], p[2], 0.52, 0.42 + Math.sin(t * 0.7) * 0.18, 0.10, 1.36, 1.36, 1.36), { glow: true })
      },
      {
        label: '双塔热管散热', col: P.violet,
        pos: [0.95 + 2.15 * explode, 0.06 + Math.sin(t * 2.0 + 3.1) * 0.07, -0.25 * explode],
        draw: p => gl3d.drawCooler3D(M4.compose(p[0], p[1], p[2], 0.16, -0.65 + t * 0.35, 0, 0.82, 0.82, 0.82))
      },
      {
        label: 'RTX 三风扇显卡', col: P.emerald,
        pos: [0.95 - 0.95 * explode, -1.06 * explode + Math.sin(t * 2.2 + 4.0) * 0.06, 1.48 * explode],
        draw: p => gl3d.drawGPU3D(M4.compose(p[0], p[1], p[2], 0.38, -0.22 + Math.sin(t * 0.6) * 0.12, 0.05, 0.88, 0.88, 0.88), { spin: 6.5, fansOnTop: true })
      },
      {
        label: 'ATX 3.1 全模组电源', col: P.amber,
        pos: [0.95 + 2.05 * explode, -1.16 * explode + Math.sin(t * 1.8 + 5.1) * 0.06, 0.65 * explode],
        draw: p => gl3d.drawPSU3D(M4.compose(p[0], p[1], p[2], 0.18, -0.58 + Math.sin(t * 0.5) * 0.10, 0, 0.80, 0.80, 0.80))
      }
    ];

    const screenTags = [];
    for (const part of orbitParts) {
      part.draw(part.pos);
      const sp = gl3d.project3D([part.pos[0], part.pos[1] - 0.55, part.pos[2]]);
      screenTags.push({ label: part.label, col: part.col, sp });
    }
    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.cyan);

    // 3D 硬件浮空名称微标签（紧跟各自 3D 实体投影）
    ctx.save();
    ctx.globalAlpha = K.inv(0.55, 1.35, localT);
    for (const tg of screenTags) {
      if (!tg.sp.visible) continue;
      ctx.font = `700 15px ${K.FONT_CN}`;
      const tw = Math.max(114, ctx.measureText(tg.label).width + 30);
      const tx = tg.sp.x - tw / 2, ty = tg.sp.y;
      K.rrect(ctx, tx, ty, tw, 28, 14);
      ctx.fillStyle = 'rgba(7, 11, 20, 0.82)'; ctx.fill();
      ctx.strokeStyle = K.hexAlpha(tg.col, 0.75); ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.fillText(tg.label, tg.sp.x, ty + 19);
    }
    ctx.restore();

    // 左侧电影感主标题锁屏（通透磨砂，不压迫右侧 3D 大片舞台）
    ctx.save();
    ctx.globalAlpha = enter;
    ctx.translate(-30 * (1 - enter), 0);

    K.rrect(ctx, 76, 178, 368, 40, 20);
    ctx.fillStyle = 'rgba(14, 165, 233, 0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = P.cyanBright;
    ctx.font = `800 16px ${K.FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('●  3D HARDWARE LAB · EP01 / 10', 100, 204);

    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 84px ${K.FONT_CN}`;
    ctx.fillText('零基础装机', 72, 322);
    const titleGrad = ctx.createLinearGradient(72, 340, 560, 430);
    titleGrad.addColorStop(0, '#38BDF8');
    titleGrad.addColorStop(0.55, '#22D3EE');
    titleGrad.addColorStop(1, '#34D399');
    ctx.fillStyle = titleGrad;
    ctx.fillText('3D 全景教程', 72, 420);
    ctx.shadowBlur = 0;

    drawGlassCard(ctx, 76, 466, 608, 72, { color: P.amber, r: 12 });
    ctx.fillStyle = P.amber;
    ctx.fillRect(76, 466, 6, 72);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 26px ${K.FONT_CN}`;
    ctx.fillText('8 大核心硬件拆解  ·  5 条防翻车铁律', 102, 511);

    const pills = [
      { n: '01', txt: '真 3D 接口拆解', col: P.cyan },
      { n: '02', txt: '立体风道与供电', col: P.emerald },
      { n: '03', txt: '一次点亮避坑表', col: P.amber }
    ];
    pills.forEach((b, i) => {
      const bp = K.easeOutCubic(K.inv(0.75 + i * 0.2, 1.35 + i * 0.2, localT));
      ctx.save();
      ctx.globalAlpha = bp;
      const bx = 76 + i * 208, by = 576 + (1 - bp) * 20;
      drawGlassCard(ctx, bx, by, 194, 86, { color: b.col, r: 12 });
      ctx.fillStyle = b.col;
      ctx.font = `800 17px ${K.FONT_MONO}`;
      ctx.fillText(b.n, bx + 16, by + 30);
      ctx.fillStyle = '#F1F5F9';
      ctx.font = `700 20px ${K.FONT_CN}`;
      ctx.fillText(b.txt, bx + 16, by + 63);
      ctx.restore();
    });

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 14px ${K.FONT_MONO}`;
    ctx.fillText('ATX 3.1 · DDR5 · PCIe 5.0 · REAL-TIME 3D PBR STUDIO', 76, 712);
    ctx.restore();
  }

  /* ==================== SCENE 02: 3D 主板环绕特写 + 投影死锁激光标线 ==================== */
  function renderMotherboard(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c0 = sceneCues[0] ? sceneCues[0].start - st.scene.start : 0;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 7.5;

    const pCpu = K.inv(c0 + 0.8, c0 + 2.0, localT);
    const pRam = K.inv(c0 + 3.2, c0 + 4.4, localT);
    const pM2 = K.inv(c1 + 0.3, c1 + 1.5, localT);
    const pPcie = K.inv(c1 + 2.6, c1 + 3.8, localT);

    let hi = 'all';
    if (localT < c1) hi = pRam > 0.35 ? 'ram' : 'cpu';
    else hi = pPcie > 0.35 ? 'pcie' : 'm2';

    // 电影感双焦段轨道运镜：前半程聚焦上半区 CPU+内存，后半程滑向 M.2+PCIe！
    const focusPhase = K.easeInOutCubic(K.inv(c1 - 0.4, c1 + 1.1, localT));
    const orbitYaw = K.lerp(-0.22, 0.24, K.easeInOutCubic(K.inv(0, st.duration, localT)));
    const camY = K.lerp(2.75, 2.15, focusPhase);
    const targetY = K.lerp(0.28, -0.36, focusPhase);

    gl3d.beginFrame({
      t,
      eye: [Math.sin(orbitYaw) * 7.25, camY, Math.cos(orbitYaw) * 7.25],
      target: [0, targetY, 0],
      fov: 34,
      floorY: -2.15,
      accent: hi === 'm2' ? [1.0, 0.65, 0.12] : (hi === 'pcie' ? [0.12, 0.92, 0.62] : [0.18, 0.82, 1.0])
    });

    // 主板 54° 大仰角悬浮展示，整块主板完整落于上下安全区中央
    const mbRoot = M4.compose(0, 0.02 + Math.sin(t * 1.8) * 0.04, 0, 0.94, -0.06 + Math.sin(t * 0.5) * 0.06, 0, 0.96, 0.96, 0.96);
    const anchors = gl3d.drawMotherboard3D(mbRoot, { highlight: hi, ramA2B2: pRam > 0.25 });

    // 投影 4 个精确 3D 世界坐标到 1920×1080 屏幕坐标
    const sCpu = gl3d.project3D(anchors.cpu);
    const sRam = gl3d.project3D(anchors.ram);
    const sM2 = gl3d.project3D(anchors.m2);
    const sPcie = gl3d.project3D(anchors.pcie);

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.cyan);
    drawSectionHeader(ctx, 'STEP 01 · 3D ANATOMY', '主板四大核心区 · 3D 透视精准定位', P.cyan);

    // 4 条 3D 锚点死锁激光标线（随镜头运镜动态跟随主板旋转！）
    draw3DCallout(ctx, sCpu, 465, 265, '① CPU LGA 精密插槽', '左下角金三角防呆 · 铬钢压杆锁定', P.cyan, pCpu, true);
    draw3DCallout(ctx, sRam, 1455, 265, '② DDR5 四条内存通道', '双条优先插 A2 / B2（第 2、4 槽）', P.mint, pRam, false);
    draw3DCallout(ctx, sM2, 465, 575, '③ M.2 NVMe 固态槽', 'CPU 直连满速通道 · 30° 斜插锁螺丝', P.amber, pM2, true);
    draw3DCallout(ctx, sPcie, 1455, 605, '④ PCIe ×16 钢铁装甲槽', '金属加固承重 · 右侧金色解锁尾扣', P.emerald, pPcie, false);

    // 右下角直连口诀玻璃提示卡
    if (pM2 > 0.25) {
      ctx.save();
      ctx.globalAlpha = K.easeOutCubic(pM2);
      drawGlassCard(ctx, 1455, 720, 398, 122, { color: P.cyanBright, r: 12 });
      ctx.fillStyle = P.cyanBright;
      ctx.font = `800 15px ${K.FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.fillText('PRO TIP · 通道识别口诀', 1478, 752);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `800 22px ${K.FONT_CN}`;
      ctx.fillText('离 CPU 越近的插槽，速度越快！', 1478, 790);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 15px ${K.FONT_CN}`;
      ctx.fillText('第一条 M.2 与顶部 PCIe×16 均为 CPU 直连', 1478, 822);
      ctx.restore();
    }
  }

  /* ==================== SCENE 03: 算力四大件 3D 空降装配大片！ ==================== */
  function renderCore4(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c0 = sceneCues[0] ? sceneCues[0].start - st.scene.start : 0;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;

    const pCpu = K.easeOutCubic(K.inv(c0 + 0.6, c0 + 2.5, localT));
    const pRam = K.easeOutCubic(K.inv(c0 + 3.4, c0 + 5.2, localT));
    const pSsd = K.easeOutCubic(K.inv(c1 + 0.2, c1 + 2.0, localT));
    const pGpu = K.easeOutCubic(K.inv(c1 + 2.6, c1 + 4.6, localT));

    const camYaw = -0.36 + Math.sin(t * 0.35) * 0.14;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(camYaw) * 6.8 + 0.65, 3.25, Math.cos(camYaw) * 6.8],
      target: [0.65, -0.05, 0.10],
      fov: 35,
      floorY: -1.85,
      accent: [0.12, 0.94, 0.64]
    });

    // 主板平置于左中舞台（微微倾斜方便看清全部 3D 元件飞入落位！）
    const mbRoot = M4.compose(-0.85, -0.25, 0.05, 0.34, 0.24, -0.05, 1.06, 1.06, 1.06);
    const hi = pGpu > 0.3 ? 'pcie' : pSsd > 0.3 ? 'm2' : pRam > 0.3 ? 'ram' : 'cpu';
    gl3d.drawMotherboard3D(mbRoot, { highlight: hi, ramA2B2: true });

    // 1) 3D CPU 从正上方垂直落入 LGA 插槽
    if (pCpu > 0.01) {
      const lift = (1 - pCpu) * 2.4;
      const cpuM = M4.mul(mbRoot, M4.compose(-0.18, 0.14 + lift, -0.48, 0, (1 - pCpu) * 0.4, 0));
      gl3d.drawCPU3D(cpuM, { glow: pCpu > 0.9 ? 1.2 : 0.6 });
    }

    // 2) 两根 3D DDR5 RGB 内存同步空降插入 A2 / B2！
    if (pRam > 0.01) {
      const lift = (1 - pRam) * 2.2;
      gl3d.drawRAM3D(M4.mul(mbRoot, M4.compose(0.44 + 0.155 * 1, 0.18 + lift, -0.50)));
      gl3d.drawRAM3D(M4.mul(mbRoot, M4.compose(0.44 + 0.155 * 3, 0.18 + lift, -0.50)));
    }

    // 3) 3D M.2 固态以真实 25° 倾角斜插后压平贴合主板！
    if (pSsd > 0.01) {
      const slide = (1 - pSsd) * -1.4;
      const tiltZ = (1 - pSsd) * -0.42; // 真实 25° 斜插压平动作！
      const ssdM = M4.mul(mbRoot, M4.compose(-0.22 + slide, 0.11 + (1 - pSsd) * 0.55, 0.24, 0, 0, tiltZ));
      gl3d.drawM2SSD3D(ssdM, { glow: pSsd > 0.9 });
    }

    // 4) 旗舰三风扇 RTX 3D 显卡空降插入钢铁 PCIe ×16 插槽（三把旋转轴流风扇直接朝向镜头超炫酷！）
    if (pGpu > 0.01) {
      const lift = (1 - pGpu) * 2.3;
      const gpuM = M4.mul(mbRoot, M4.compose(-0.10, 0.64 + lift, 0.66, Math.PI / 2, 0, 0, 0.88, 0.88, 0.88));
      gl3d.drawGPU3D(gpuM, { spin: pGpu > 0.85 ? 7.0 : 1.5, fansOnBoth: true });
    }

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.emerald);
    drawSectionHeader(ctx, 'STEP 02 · 3D ASSEMBLY', '算力与存储四大件 · 3D 直插装配演示', P.emerald);

    // 右侧通透磨砂四大件分工进度卡
    const cards = [
      { prog: pCpu, num: '01', name: 'CPU 处理器', role: '大脑 · 核心逻辑运算', spec: '直接决定系统流畅度与游戏帧率下限', col: P.cyan },
      { prog: pRam, num: '02', name: 'DDR5 RGB 内存', role: '高速工作台 · 临时暂存', spec: '运行程序的实时缓存，优先 A2/B2 双通道', col: P.mint },
      { prog: pSsd, num: '03', name: 'M.2 NVMe 固态', role: '极速仓库 · 永久存储', spec: '30° 斜插压平锁螺丝，直连 PCIe 高速通道', col: P.amber },
      { prog: pGpu, num: '04', name: '独立显卡 (GPU)', role: '视觉引擎 · 3D & AI 算力', spec: '三风扇巨兽直插钢铁 PCIe×16，强力渲染', col: P.emerald }
    ];

    cards.forEach((c, i) => {
      const cx = 1135, cy = 190 + i * 176, cw = 720, ch = 152;
      const active = c.prog > 0.04;
      ctx.save();
      ctx.globalAlpha = active ? 1 : 0.36;
      drawGlassCard(ctx, cx, cy, cw, ch, { color: c.col, active, r: 14 });

      K.rrect(ctx, cx + 20, cy + 28, 62, 96, 10);
      ctx.fillStyle = K.hexAlpha(c.col, active ? 0.22 : 0.08); ctx.fill();
      ctx.fillStyle = c.col;
      ctx.font = `900 26px ${K.FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(c.num, cx + 51, cy + 84);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `800 26px ${K.FONT_CN}`;
      ctx.fillText(c.name, cx + 104, cy + 56);

      K.rrect(ctx, cx + 356, cy + 28, 250, 32, 16);
      ctx.fillStyle = K.hexAlpha(c.col, 0.18); ctx.fill();
      ctx.fillStyle = c.col;
      ctx.font = `700 15px ${K.FONT_CN}`;
      ctx.textAlign = 'center';
      ctx.fillText(c.role, cx + 481, cy + 49);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `500 19px ${K.FONT_CN}`;
      ctx.fillText(c.spec, cx + 104, cy + 106);

      if (c.prog > 0.92) {
        K.drawCheckBadge(ctx, cx + cw - 40, cy + 44, 17, c.col, (c.prog - 0.92) * 12);
      }
      ctx.restore();
    });
  }

  /* ==================== SCENE 04: 3D 全透视中塔机箱与立体流光风道 ==================== */
  function renderCoolingPower(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.5;
    const airflowOn = localT > (c1 - 0.9);

    // 3/4 斜侧仰拍 3D 中塔钢化玻璃机箱（适度拉远，冷风吸入胶囊与右侧卡片完美留白）
    const yaw = -0.32 + Math.sin(t * 0.45) * 0.20;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 8.4 + 1.15, 1.45 + Math.sin(t * 0.5) * 0.18, Math.cos(yaw) * 8.4],
      target: [1.15, -0.05, 0],
      fov: 36,
      floorY: -2.18,
      accent: [0.06, 0.86, 1.0]
    });

    const caseM = M4.compose(-1.12, -0.06, 0, 0.04, 0.24, 0, 0.84, 0.84, 0.84);
    gl3d.drawCase3D(caseM, { showAirflow: airflowOn });

    const pIntake = gl3d.project3D(M4.transformPoint(caseM, [2.15, 0.15, 0.35]));
    const pExhaust = gl3d.project3D(M4.transformPoint(caseM, [-1.95, 1.85, 0.10]));

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.cyanBright);
    drawSectionHeader(ctx, 'STEP 03 · 3D THERMAL FLOW', '散热器 · 全模组电源 · 3D 黄金风道闭环', P.cyanBright);

    // 3D 风道进排风浮空标签（严守右侧玻璃卡片左边界 X <= 1110）
    if (airflowOn) {
      const ap = K.easeOutCubic(K.inv(c1 - 0.8, c1 + 0.3, localT));
      ctx.save();
      ctx.globalAlpha = ap;
      if (pIntake.visible) {
        const ix = Math.min(926, pIntake.x - 10);
        drawGlassCard(ctx, ix, pIntake.y - 34, 178, 66, { color: P.cyanBright, r: 10 });
        ctx.fillStyle = P.cyanBright; ctx.font = `800 18px ${K.FONT_CN}`; ctx.textAlign = 'center';
        ctx.fillText('◀ 冷风吸入', ix + 89, pIntake.y - 6);
        ctx.fillStyle = '#CBD5E1'; ctx.font = `600 13px ${K.FONT_CN}`;
        ctx.fillText('前面板 3×进风扇', ix + 89, pIntake.y + 18);
      }
      if (pExhaust.visible) {
        drawGlassCard(ctx, Math.max(48, pExhaust.x - 165), Math.max(150, pExhaust.y - 52), 178, 66, { color: P.coral, r: 10 });
        const ex = Math.max(48, pExhaust.x - 165), ey = Math.max(150, pExhaust.y - 52);
        ctx.fillStyle = P.coral; ctx.font = `800 18px ${K.FONT_CN}`; ctx.textAlign = 'center';
        ctx.fillText('▲ 热风排出', ex + 89, ey + 28);
        ctx.fillStyle = '#CBD5E1'; ctx.font = `600 13px ${K.FONT_CN}`;
        ctx.fillText('机箱尾部 + 顶部', ex + 89, ey + 52);
      }
      ctx.restore();
    }

    // 右侧三张通透磨砂后勤详解卡
    const items = [
      {
        start: 0.3, col: P.violet, tag: '05 · 双塔热管散热 (COOLER)',
        title: '6 热管压制 CPU 高频瞬时发热',
        l1: '• 风冷高性价比免维护，水冷颜控压旗舰处理器',
        l2: '• 风扇朝向务必「从前向后吹」，绝不反向对冲'
      },
      {
        start: 3.2, col: P.amber, tag: '06 · ATX 3.1 全模组电源 (PSU)',
        title: '为全机输送纯净稳定直流电',
        l1: '• 优选 80+ 金牌全模组，按需插线清爽易理线',
        l2: '• 不同品牌电源模组线针脚定义不同，严禁混用'
      },
      {
        start: Math.max(5.5, c1 - 0.2), col: P.cyanBright, tag: '07 · 机箱立体风道 (AIRFLOW)',
        title: '前进后出 · 下进上出黄金法则',
        l1: '• 冷风从前下涌入直吹显卡与散热塔，热风从尾顶排出',
        l2: '• 进风略大于排风形成微正压，大幅减少机箱积灰'
      }
    ];
    items.forEach((it, idx) => {
      const p = K.easeOutCubic(K.inv(it.start, it.start + 0.75, localT));
      const x = 1135, y = 186 + idx * 238, w = 720, h = 212;
      ctx.save();
      ctx.globalAlpha = K.lerp(0.22, 1, p);
      ctx.translate((1 - p) * 24, 0);
      drawGlassCard(ctx, x, y, w, h, { color: it.col, active: p > 0.2, r: 14 });
      ctx.fillStyle = it.col;
      ctx.fillRect(x, y + 18, 6, h - 36);
      ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(it.tag, x + 26, y + 42);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 27px ${K.FONT_CN}`;
      ctx.fillText(it.title, x + 26, y + 86);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 19px ${K.FONT_CN}`;
      ctx.fillText(it.l1, x + 26, y + 134);
      ctx.fillText(it.l2, x + 26, y + 172);
      ctx.restore();
    });
  }

  /* ==================== SCENE 05: 3D 装机工具与纸盒防静电工作台 ==================== */
  function renderToolsPrep(ctx, st) {
    const { W, H, t, localT, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const c1 = sceneCues[1] ? sceneCues[1].start - st.scene.start : 8.0;

    const camYaw = -0.25 + Math.sin(t * 0.45) * 0.16;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(camYaw) * 6.8 + 0.75, 2.35, Math.cos(camYaw) * 6.8],
      target: [0.75, -0.15, 0],
      fov: 35,
      floorY: -1.85,
      accent: [1.0, 0.65, 0.12]
    });

    // 左侧 3D 英雄区：上方悬浮旋转的 PH2 + PH1 磁吸螺丝刀，下方主板稳放在 3D 原装防静电硬纸盒上！
    const sd1 = M4.compose(-1.05, 0.92 + Math.sin(t * 2.2) * 0.08, 0.35, 0.25, t * 0.55, -0.22, 0.92, 0.92, 0.92);
    gl3d.drawScrewdriver3D(sd1);

    const sd2 = M4.compose(-0.55, 0.35 + Math.sin(t * 2.5 + 1.4) * 0.07, 1.05, 0.18, -0.4 + t * 0.48, -0.14, 0.62, 0.62, 0.62);
    gl3d.drawScrewdriver3D(sd2);

    // 3D 主板包装硬纸盒（暖棕瓦楞质感）+ 上方平置 3D 主板
    const boxRoot = M4.compose(-0.95, -0.95, -0.10, 0.05, 0.28 + Math.sin(t * 0.4) * 0.08, 0);
    gl3d.box(boxRoot, 0, 0, 0, 2.75, 0.56, 3.15, { color: [0.36, 0.19, 0.06], met: 0.06, rough: 0.78, tex: 10 });
    gl3d.box(boxRoot, 0, 0.285, 1.56, 2.74, 0.04, 0.04, { color: [1.0, 0.66, 0.12], emis: [1.0, 0.62, 0.08], emisStr: 0.7 });
    gl3d.drawMotherboard3D(M4.mul(boxRoot, M4.compose(0, 0.33, 0, 0, 0, 0, 0.86, 0.86, 0.86)), { highlight: 'cpu' });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.amber);
    drawSectionHeader(ctx, 'STEP 04 · 3D WORKBENCH', '动手前极简 4 件套与防静电准备', P.amber);

    // 右侧 4 项清单玻璃卡片
    const cards = [
      { start: 0.3, col: P.amber, num: '01 · 主力工具', title: 'PH2 磁性十字螺丝刀', desc: '覆盖主板、电源、机箱 95% 螺丝；带磁性防螺丝滑落短路' },
      { start: 2.5, col: P.cyan, num: '02 · 精密辅助', title: 'PH1 小螺丝刀 + 理线扎带', desc: '专拧 M.2 固态细小固定螺丝，扎带让背线清爽工整' },
      { start: c1 + 0.1, col: P.coral, num: '03 · 安全必做', title: '开箱前摸金属释放人体静电', desc: '先摸未涂漆金属机箱壳或水龙头放静电，远离干燥地毯' },
      { start: c1 + 2.2, col: P.emerald, num: '04 · 绝缘工作台', title: '主板原装纸盒当临时装机台', desc: '主板直接垫在干燥纸盒上装 CPU/内存，切勿垫在银色静电袋上通电' }
    ];
    cards.forEach((cd, i) => {
      const x = 1090, y = 186 + i * 176, w = 768, h = 152;
      const p = K.easeOutCubic(K.inv(cd.start, cd.start + 0.75, localT));
      ctx.save();
      ctx.globalAlpha = K.lerp(0.22, 1, p);
      ctx.translate((1 - p) * 26, 0);
      drawGlassCard(ctx, x, y, w, h, { color: cd.col, active: p > 0.2, r: 14 });
      ctx.fillStyle = cd.col;
      ctx.fillRect(x, y + 18, 6, h - 36);
      ctx.font = `800 15px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText(cd.num, x + 26, y + 42);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 28px ${K.FONT_CN}`;
      ctx.fillText(cd.title, x + 26, y + 84);
      ctx.fillStyle = '#CBD5E1'; ctx.font = `500 18px ${K.FONT_CN}`;
      ctx.fillText(cd.desc, x + 26, y + 124);
      if (p > 0.85) K.drawCheckBadge(ctx, x + w - 40, y + 44, 18, P.emerald, (p - 0.85) * 6.5);
      ctx.restore();
    });
  }

  /* ==================== SCENE 06: 5 条新手防翻车铁律（每条专属 3D 电影微距特写！） ==================== */
  function renderFiveRules(ctx, st) {
    const { W, H, t, localT, activeCueIdx, sceneCues, gl3d } = st;
    const M4 = gl3d.M4;
    const ruleIdx = K.clamp(activeCueIdx, 0, 4);
    const activeCue = sceneCues[ruleIdx];
    const ruleT = activeCue ? Math.max(0, st.t - activeCue.start) : localT;

    const ruleMeta = [
      {
        num: '01', short: '看准防呆口，严禁硬捅', col: P.red, accent3: [0.96, 0.24, 0.34],
        badge: 'DANGER · 物理损坏高发区',
        title: '对准金三角与防呆缺口，绝不使蛮力！',
        sub: 'CPU 金三角对齐插座角、内存金手指偏心缺口一一对应；插不进去 99% 是方向反了！'
      },
      {
        num: '02', short: '散热底座保护膜必须撕', col: P.coral, accent3: [1.0, 0.36, 0.30],
        badge: 'DANGER · 满载秒撞 100°C 元凶',
        title: '装散热器前，必须撕净铜底透明保护膜！',
        sub: '塑料膜完全阻断导热，忘撕开机瞬间过热降频；撕膜涂硅脂直降近 40°C！'
      },
      {
        num: '03', short: 'CPU 与显卡供电禁混插', col: P.red, accent3: [1.0, 0.42, 0.16],
        badge: 'FATAL · 短路烧毁红线',
        title: 'CPU 4+4Pin 与 PCIe 6+2Pin 几何相反，严禁混插！',
        sub: '实体 3D 方孔与 D 型倒角排列截然不同，认准接头刻字「CPU」接主板、「PCIe」接显卡！'
      },
      {
        num: '04', short: '双内存优先插 2、4 槽', col: P.emerald, accent3: [0.10, 0.94, 0.62],
        badge: 'PRO TIP · 高频双通道秘诀',
        title: '两根内存优先插第 2、4 槽（A2 / B2）',
        sub: '菊花链布线末端信号反射最小，稳定跑满 DDR5 XMP / EXPO 高频率！'
      },
      {
        num: '05', short: '入箱前先在纸盒裸机点亮', col: P.cyanBright, accent3: [0.14, 0.86, 1.0],
        badge: 'SMART · 省去拆装返工半小时',
        title: '拧进机箱前，先在纸盒上「裸机点亮」自检！',
        sub: '接好核心配件短接开机，显示器确认 POST PASS 亮屏再安心装入机箱！'
      }
    ];
    const cur = ruleMeta[ruleIdx];

    // 针对 5 条铁律分别布置 5 套震撼 3D 电影微距镜头（偏向右中舞台，左侧留出纤细导航轨）
    if (ruleIdx === 0) {
      // 铁律 01：3D CPU 金三角悬浮对位微距 + 右侧横向 3D DDR5 内存正对镜头露出偏心金手指缺口！
      const yaw = -0.14 + Math.sin(ruleT * 0.7) * 0.18;
      gl3d.beginFrame({
        t, eye: [Math.sin(yaw) * 6.2 - 0.65, 2.25, Math.cos(yaw) * 6.2],
        target: [-0.65, -0.15, 0], fov: 34, floorY: -1.75, accent: cur.accent3
      });
      // 左微距：主板局部插座 + 悬浮 3D CPU 缓慢下沉对准金三角！
      const mbM = M4.compose(-0.65, -0.82, 0.0, 0.34, 0.28, 0, 1.24, 1.24, 1.24);
      gl3d.drawMotherboard3D(mbM, { highlight: 'cpu' });
      const hover = 0.42 + Math.sin(ruleT * 2.8) * 0.16;
      gl3d.drawCPU3D(M4.mul(mbM, M4.compose(-0.18, 0.16 + hover, -0.48, 0, 0, 0, 1.04, 1.04, 1.04)), { glow: 1.4 });
      // 金三角对齐垂直激光束
      gl3d.cyl(mbM, -0.50, 0.16 + hover * 0.5, -0.16, 0.018, hover, { color: [1.0, 0.86, 0.14], emis: [1.0, 0.82, 0.08], emisStr: 2.2 });

      // 右微距：横向正对镜头的 3D DDR5 内存特写（清晰暴露底部两段金手指之间的物理偏心缺口！）
      const ramM = M4.compose(1.85, -0.12 + Math.sin(ruleT * 2.2) * 0.07, 0.55, 0.12, Math.PI / 2 - 0.25 + Math.sin(ruleT * 0.7) * 0.22, 0.06, 1.48, 1.48, 1.48);
      gl3d.drawRAM3D(ramM);
      // 缺口下方发光金色防呆定位柱
      gl3d.box(ramM, 0, -0.16, 0.095, 0.06, 0.20, 0.06, { color: [1.0, 0.82, 0.15], emis: [1.0, 0.80, 0.10], emisStr: 2.2 });
      gl3d.endFrame({ showFloor: true });

    } else if (ruleIdx === 1) {
      // 铁律 02：适度拉远居中构图，完整展示 16层金属鳍片 + 铜热管 + 铜底红膜 3D 卷曲撕下！
      const peel = K.easeInOutCubic(K.clamp((ruleT - 0.5) / 2.5, 0, 1));
      const yaw = -0.24 + Math.sin(ruleT * 0.55) * 0.22;
      gl3d.beginFrame({
        t, eye: [Math.sin(yaw) * 6.0 - 0.65, -0.15, Math.cos(yaw) * 6.0],
        target: [-0.65, -0.22, 0], fov: 35, floorY: -2.05, accent: cur.accent3
      });
      const coolM = M4.compose(0.15, -0.18, 0.0, -0.40, -0.48 + Math.sin(ruleT * 0.5) * 0.18, 0.12, 1.18, 1.18, 1.18);
      gl3d.drawCooler3D(coolM, { peelProgress: peel });
      gl3d.endFrame({ showFloor: true });

    } else if (ruleIdx === 2) {
      // 铁律 03：两大巨型微距 3D 电源插头完整居中展示方孔 vs D孔防呆几何（绝不裁边！）
      const rot = Math.sin(ruleT * 0.85) * 0.26;
      gl3d.beginFrame({
        t, eye: [-0.75, 0.45, 7.15],
        target: [-0.75, -0.18, 0], fov: 35, floorY: -1.85, accent: cur.accent3
      });
      // 左插头：CPU 4+4Pin (琥珀金)
      const cpuPlugM = M4.compose(-0.68, -0.28 + Math.sin(ruleT * 2.0) * 0.06, 0.1, 0.12, 0.26 + rot, 0, 0.86, 0.86, 0.86);
      gl3d.drawConnectorPlug3D(cpuPlugM, true);
      // 右插头：PCIe 6+2Pin (翡翠绿)
      const gpuPlugM = M4.compose(1.62, -0.28 + Math.sin(ruleT * 2.0 + 1.5) * 0.06, 0.1, 0.12, -0.26 + rot, 0, 0.86, 0.86, 0.86);
      gl3d.drawConnectorPlug3D(gpuPlugM, false);
      // 中间发光警示隔离光墙
      gl3d.box(M4.compose(0.47, -0.28, 0.1), 0, 0, 0, 0.045, 1.55, 1.15, {
        color: [1.0, 0.12, 0.22], emis: [1.0, 0.12, 0.22], emisStr: 2.2, transparent: true, alpha: 0.48
      });
      gl3d.endFrame({ showFloor: true });

    } else if (ruleIdx === 3) {
      // 铁律 04：超低机位横扫 4 条 3D DDR5 插槽，2根发光 RGB 3D 内存精准落入 A2 / B2！
      const drop = K.easeOutCubic(K.inv(0.4, 2.2, ruleT));
      const yaw = 0.42 + Math.sin(ruleT * 0.5) * 0.18;
      gl3d.beginFrame({
        t, eye: [Math.sin(yaw) * 4.9 - 0.65, 2.05, Math.cos(yaw) * 4.9],
        target: [-0.65, -0.10, 0], fov: 34, floorY: -1.65, accent: cur.accent3
      });
      const mbM = M4.compose(-0.25, -0.45, 0.15, 0.18, -0.25, 0, 1.48, 1.48, 1.48);
      gl3d.drawMotherboard3D(mbM, { highlight: 'ram', ramA2B2: true });
      const lift = (1 - drop) * 1.45;
      gl3d.drawRAM3D(M4.mul(mbM, M4.compose(0.44 + 0.155 * 1, 0.18 + lift, -0.50)));
      gl3d.drawRAM3D(M4.mul(mbM, M4.compose(0.44 + 0.155 * 3, 0.18 + lift, -0.50)));
      gl3d.endFrame({ showFloor: true });

    } else {
      // 铁律 05：3D 裸机点亮测试全场景（显卡三风扇正对镜头 + 3D 亮屏显示器！）
      const yaw = -0.22 + Math.sin(ruleT * 0.45) * 0.16;
      gl3d.beginFrame({
        t, eye: [Math.sin(yaw) * 7.2 - 0.75, 2.20, Math.cos(yaw) * 7.2],
        target: [-0.75, -0.18, 0], fov: 35, floorY: -1.58, accent: cur.accent3
      });
      const benchM = M4.compose(-0.35, -1.15, 0.25, 0, 0.18, 0, 0.88, 0.88, 0.88);
      gl3d.box(benchM, 0, 0, 0, 2.75, 0.56, 3.15, { color: [0.34, 0.17, 0.05], met: 0.05, rough: 0.78, tex: 10 });
      const mbTop = M4.mul(benchM, M4.compose(0, 0.33, 0, 0, 0, 0, 0.88, 0.88, 0.88));
      gl3d.drawMotherboard3D(mbTop, { highlight: 'all', ramA2B2: true });
      gl3d.drawCPU3D(M4.mul(mbTop, M4.compose(-0.18, 0.14, -0.48)));
      gl3d.drawRAM3D(M4.mul(mbTop, M4.compose(0.44 + 0.155 * 1, 0.18, -0.50)));
      gl3d.drawRAM3D(M4.mul(mbTop, M4.compose(0.44 + 0.155 * 3, 0.18, -0.50)));
      gl3d.drawGPU3D(M4.mul(mbTop, M4.compose(-0.10, 0.64, 0.66, Math.PI / 2, 0, 0, 0.84, 0.84, 0.84)), { spin: 7.5, fansOnBoth: true });
      gl3d.drawPSU3D(M4.compose(-1.85, -1.10, 1.35, 0, 0.45, 0, 0.78, 0.78, 0.78));
      gl3d.drawMonitor3D(M4.compose(2.15, -0.82, -0.35, 0, -0.36, 0, 1.05, 1.05, 1.05));
      gl3d.endFrame({ showFloor: true });
    }

    drawStudioVignette(ctx, W, H, cur.col);
    drawSectionHeader(ctx, 'CRITICAL · 5 GOLDEN RULES', '新手必背 5 条 3D 防翻车铁律', P.coral);

    // 左侧紧凑磨砂玻璃导航轨（宽度仅 440px，把绝大部分 1920×1080 舞台留给 3D 微距大片！）
    ruleMeta.forEach((r, i) => {
      const rx = 56, ry = 176 + i * 134, rw = 438, rh = 114;
      const isAct = i === ruleIdx;
      const isDone = i < ruleIdx;
      drawGlassCard(ctx, rx, ry, rw, rh, { color: isAct ? r.col : (isDone ? P.emerald : P.slate), active: isAct, r: 12 });
      if (isAct) {
        ctx.fillStyle = r.col;
        K.rrect(ctx, rx, ry + 12, 6, rh - 24, 3);
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(rx + 42, ry + rh / 2, 22, 0, Math.PI * 2);
      ctx.fillStyle = isAct ? r.col : (isDone ? 'rgba(16,185,129,0.22)' : '#1E293B'); ctx.fill();
      ctx.fillStyle = isAct ? '#060A12' : (isDone ? P.mint : '#94A3B8');
      ctx.font = `900 17px ${K.FONT_MONO}`; ctx.textAlign = 'center';
      ctx.fillText(isDone ? '✓' : r.num, rx + 42, ry + rh / 2 + 6);

      ctx.fillStyle = isAct ? '#F8FAFC' : (isDone ? '#94A3B8' : '#64748B');
      ctx.font = `${isAct ? 800 : 600} 21px ${K.FONT_CN}`; ctx.textAlign = 'left';
      ctx.fillText(r.short, rx + 80, ry + rh / 2 + 8);
    });

    // 右上方悬浮玻璃警示横幅（绝不遮挡中央 3D 微距硬件特写！）
    const bx = 530, by = 166, bw = 1334, bh = 136;
    drawGlassCard(ctx, bx, by, bw, bh, { color: cur.col, active: true, r: 14 });
    ctx.fillStyle = cur.col;
    ctx.fillRect(bx, by + 16, 6, bh - 32);

    ctx.font = `800 15px ${K.FONT_MONO}`;
    const bgW = Math.max(240, ctx.measureText(cur.badge).width + 36);
    K.rrect(ctx, bx + 26, by + 18, bgW, 30, 6);
    ctx.fillStyle = K.hexAlpha(cur.col, 0.22); ctx.fill();
    ctx.strokeStyle = cur.col; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = cur.col; ctx.textAlign = 'center';
    ctx.fillText(cur.badge, bx + 26 + bgW / 2, by + 39);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 32px ${K.FONT_CN}`;
    ctx.textAlign = 'left';
    ctx.fillText(cur.title, bx + 26, by + 86);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 19px ${K.FONT_CN}`;
    ctx.fillText(cur.sub, bx + 26, by + 118);

    // 针对铁律 02 / 03 / 05 补上简洁的浮空参数角标
    if (ruleIdx === 1) {
      drawGlassCard(ctx, 1468, 635, 388, 198, { color: P.coral, r: 14 });
      ctx.fillStyle = P.coral; ctx.font = `900 22px ${K.FONT_MONO}`; ctx.textAlign = 'left';
      ctx.fillText('⚠ REMOVE BEFORE USE', 1494, 676);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `700 16px ${K.FONT_CN}`;
      ctx.fillText('忘撕保护膜：100°C 撞墙降频', 1494, 714);
      K.rrect(ctx, 1494, 726, 332, 12, 6); ctx.fillStyle = '#1E293B'; ctx.fill();
      K.rrect(ctx, 1494, 726, 320, 12, 6); ctx.fillStyle = P.red; ctx.fill();
      ctx.fillStyle = P.mint;
      ctx.fillText('撕膜 + 涂硅脂：62°C 冷静满血', 1494, 774);
      K.rrect(ctx, 1494, 786, 332, 12, 6); ctx.fillStyle = '#1E293B'; ctx.fill();
      K.rrect(ctx, 1494, 786, 174, 12, 6); ctx.fillStyle = P.emerald; ctx.fill();
    } else if (ruleIdx === 2) {
      drawGlassCard(ctx, 780, 778, 300, 56, { color: P.amber, r: 12 });
      ctx.fillStyle = P.amber; ctx.font = `800 22px ${K.FONT_MONO}`; ctx.textAlign = 'center';
      ctx.fillText('CPU 4+4Pin · 主板左上', 930, 814);
      drawGlassCard(ctx, 1344, 778, 316, 56, { color: P.emerald, r: 12 });
      ctx.fillStyle = P.mint;
      ctx.fillText('PCIe 6+2Pin · 独立显卡', 1502, 814);
    } else if (ruleIdx === 4) {
      drawGlassCard(ctx, 1405, 766, 420, 74, { color: P.emerald, r: 12 });
      ctx.fillStyle = P.mint; ctx.font = `900 24px ${K.FONT_MONO}`; ctx.textAlign = 'center';
      ctx.fillText('✓ POST PASS · 亮屏再入箱', 1615, 812);
    }
  }

  /* ==================== SCENE 07: 总结清单 & EP02 3D CPU 落位预告 ==================== */
  function renderOutro(ctx, st) {
    const { W, H, t, localT, gl3d } = st;
    const M4 = gl3d.M4;
    const enter = K.easeOutCubic(K.inv(0, 0.8, localT));

    const yaw = -0.22 + Math.sin(t * 0.5) * 0.20;
    gl3d.beginFrame({
      t,
      eye: [Math.sin(yaw) * 6.5 - 1.15, 2.35, Math.cos(yaw) * 6.5],
      target: [-1.15, 0.0, 0],
      fov: 34,
      floorY: -1.78,
      accent: [0.12, 0.86, 1.0]
    });

    // 右侧：EP02 主角 3D 主板 LGA 插槽 + 巨型镀镍 3D CPU 精准悬浮对准金三角（严守上下标题窗之间）
    const mbM = M4.compose(0.45, -0.58, 0.15, 0.28, -0.35 + Math.sin(t * 0.45) * 0.14, 0, 0.98, 0.98, 0.98);
    gl3d.drawMotherboard3D(mbM, { highlight: 'cpu' });
    const hover = 0.56 + Math.sin(t * 2.6) * 0.16;
    gl3d.drawCPU3D(M4.mul(mbM, M4.compose(-0.18, 0.16 + hover, -0.48, 0, 0, 0, 1.06, 1.06, 1.06)), { glow: 1.5 });
    gl3d.cyl(mbM, -0.50, 0.16 + hover * 0.5, -0.16, 0.018, hover, { color: [1.0, 0.86, 0.16], emis: [1.0, 0.80, 0.08], emisStr: 2.3 });

    gl3d.endFrame({ showFloor: true });
    drawStudioVignette(ctx, W, H, P.cyan);
    drawSectionHeader(ctx, 'COMPLETE · EP01', '装机全局已打通！准备进入 EP02 实战', P.emerald);

    // 左侧：8 大核心硬件已掌握清单
    ctx.save();
    ctx.globalAlpha = enter;
    drawGlassCard(ctx, 64, 178, 760, 672, { color: P.emerald, r: 16 });
    ctx.fillStyle = P.mint;
    ctx.font = `800 17px ${K.FONT_MONO}`; ctx.textAlign = 'left';
    ctx.fillText('EP01 CHECKLIST · 八大核心硬件全掌握', 96, 224);

    const list8 = [
      ['01 主板', '整机骨架与高速总线'], ['02 CPU', '核心逻辑运算大脑'],
      ['03 内存', '优先 A2/B2 双通道'], ['04 固态', 'M.2 直连高速仓库'],
      ['05 显卡', '3D 渲染与 AI 引擎'], ['06 散热', '撕膜涂脂压住高温'],
      ['07 电源', '严禁 CPU/PCIe 混插'], ['08 机箱', '前进后出黄金风道']
    ];
    list8.forEach(([title, sub], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const bx = 96 + col * 356, by = 256 + row * 138;
      const bp = K.easeOutCubic(K.inv(0.15 + i * 0.08, 0.55 + i * 0.08, localT));
      ctx.save();
      ctx.globalAlpha = bp;
      K.rrect(ctx, bx, by, 336, 114, 12);
      ctx.fillStyle = 'rgba(7, 11, 20, 0.78)'; ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)'; ctx.lineWidth = 1.4; ctx.stroke();
      K.drawCheckBadge(ctx, bx + 34, by + 57, 17, P.emerald, bp);
      ctx.fillStyle = '#F8FAFC'; ctx.font = `800 23px ${K.FONT_CN}`;
      ctx.fillText(title, bx + 68, by + 48);
      ctx.fillStyle = '#94A3B8'; ctx.font = `500 16px ${K.FONT_CN}`;
      ctx.fillText(sub, bx + 68, by + 84);
      ctx.restore();
    });
    ctx.restore();

    // 右上方 EP02 预告标题 + 右下方收藏 CTA（中间留空完整展示 3D CPU 对位动画！）
    const np = K.easeOutCubic(K.inv(0.45, 1.25, localT));
    ctx.save();
    ctx.globalAlpha = np;
    drawGlassCard(ctx, 900, 178, 956, 152, { color: P.cyanBright, r: 16 });
    K.rrect(ctx, 928, 200, 212, 34, 17);
    ctx.fillStyle = P.cyan; ctx.fill();
    ctx.fillStyle = '#06111F'; ctx.font = `900 16px ${K.FONT_MONO}`; ctx.textAlign = 'center';
    ctx.fillText('NEXT EPISODE · EP02', 1034, 223);
    ctx.fillStyle = '#FFFFFF'; ctx.font = `900 42px ${K.FONT_CN}`; ctx.textAlign = 'left';
    ctx.fillText('CPU 与主板安装实战', 928, 286);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `600 20px ${K.FONT_CN}`;
    ctx.fillText('LGA 针脚防歪指南 · 金三角精准落位 · 压杆手感解析', 928, 316);

    drawGlassCard(ctx, 900, 764, 956, 78, { color: P.amber, r: 14 });
    ctx.fillStyle = P.gold; ctx.font = `800 26px ${K.FONT_CN}`; ctx.textAlign = 'center';
    ctx.fillText('★ 收藏《零基础装机必修课》合集 · 跟着 3D 图解一步步一次点亮', 1378, 812);
    ctx.restore();
  }

  window.EPISODE_SCENES = {
    renderScene(ctx, st) {
      switch (st.scene.id) {
        case 'intro': return renderIntro(ctx, st);
        case 'motherboard': return renderMotherboard(ctx, st);
        case 'core4': return renderCore4(ctx, st);
        case 'cooling_power': return renderCoolingPower(ctx, st);
        case 'tools_prep': return renderToolsPrep(ctx, st);
        case 'five_rules': return renderFiveRules(ctx, st);
        case 'outro': return renderOutro(ctx, st);
        default: return renderIntro(ctx, st);
      }
    }
  };
})();
