/* ═══════════════════════════════════════════════════════════
   REPO CITY · 60fps HiDPI 360° 等距立体城市渲染引擎
   特性：
   - 任意角度平滑等距/轴测投影（支持 90° 吸附旋转 + 360° 自由环绕）
   - 实时三向工业光照、地面投影、玻璃幕墙透视窗灯、阶梯退台、信号塔天线与航空灯
   - 3 种渲染材质模式：SOLID（实体） / BLUEPRINT（蓝图） / HEATMAP（热力）
   - 开场激光扫描 + 建筑径向弹簧生长动画 + 道路数据车流
   - 逆序多边形精确命中拾取（Hover & Click 绝不偏移）
   - 2× 高清精密建筑测绘海报 PNG 离屏合成导出
   ═══════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  var PITCH_SIN = 0.515;
  var ELEV_SCALE = 0.92;

  var THEME_PALETTES = {
    carbon: {
      bg: '#0a0b0e',
      bgGrad: '#12151c',
      grid: 'rgba(242, 241, 237, 0.045)',
      gridMajor: 'rgba(242, 241, 237, 0.09)',
      slabTop: '#14171e',
      slabLeft: '#0e1016',
      slabRight: '#090b0f',
      slabEdge: 'rgba(242, 241, 237, 0.16)',
      districtFill: '#1a1e27',
      districtStroke: 'rgba(242, 241, 237, 0.11)',
      districtLabel: 'rgba(242, 241, 237, 0.48)',
      shadow: 'rgba(0, 0, 0, 0.34)',
      accent: '#ff4f00',
      accentHi: '#ff7a3d',
      windowOff: 'rgba(6, 8, 12, 0.42)',
      windowOn: 'rgba(255, 236, 198, 0.78)',
      windowAccent: 'rgba(255, 110, 48, 0.85)',
      traffic: 'rgba(242, 241, 237, 0.62)',
      trafficHot: '#ff5c14',
      blueprintFill: 'rgba(255, 79, 0, 0.06)',
      blueprintStroke: 'rgba(255, 122, 61, 0.78)',
      blueprintInner: 'rgba(255, 122, 61, 0.25)',
      posterInk: '#f2f1ed',
      posterMuted: '#989ba2',
      mixBase: '#232834',
      mixRatio: 0.34
    },
    braun: {
      bg: '#dedbd3',
      bgGrad: '#e9e6df',
      grid: 'rgba(21, 22, 24, 0.055)',
      gridMajor: 'rgba(21, 22, 24, 0.11)',
      slabTop: '#eeece5',
      slabLeft: '#d5d1c6',
      slabRight: '#bfbab0',
      slabEdge: 'rgba(21, 22, 24, 0.18)',
      districtFill: '#e4e1d8',
      districtStroke: 'rgba(21, 22, 24, 0.14)',
      districtLabel: 'rgba(21, 22, 24, 0.78)',
      shadow: 'rgba(28, 26, 22, 0.16)',
      accent: '#e04400',
      accentHi: '#ff5c14',
      windowOff: 'rgba(24, 27, 34, 0.24)',
      windowOn: 'rgba(255, 255, 255, 0.76)',
      windowAccent: 'rgba(224, 68, 0, 0.82)',
      traffic: 'rgba(21, 22, 24, 0.5)',
      trafficHot: '#e04400',
      blueprintFill: 'rgba(21, 22, 24, 0.045)',
      blueprintStroke: 'rgba(21, 22, 24, 0.72)',
      blueprintInner: 'rgba(21, 22, 24, 0.22)',
      posterInk: '#151618',
      posterMuted: '#555860',
      mixBase: '#d8d4ca',
      mixRatio: 0.26
    },
    oscillo: {
      bg: '#050a07',
      bgGrad: '#0a1610',
      grid: 'rgba(46, 229, 157, 0.055)',
      gridMajor: 'rgba(46, 229, 157, 0.12)',
      slabTop: '#0a1610',
      slabLeft: '#06100b',
      slabRight: '#040a07',
      slabEdge: 'rgba(46, 229, 157, 0.34)',
      districtFill: '#0d1d15',
      districtStroke: 'rgba(46, 229, 157, 0.22)',
      districtLabel: 'rgba(130, 250, 200, 0.76)',
      shadow: 'rgba(0, 6, 3, 0.46)',
      accent: '#2ee59d',
      accentHi: '#74f7c3',
      windowOff: 'rgba(3, 10, 7, 0.55)',
      windowOn: 'rgba(110, 245, 191, 0.84)',
      windowAccent: 'rgba(46, 229, 157, 0.96)',
      traffic: 'rgba(110, 245, 191, 0.72)',
      trafficHot: '#2ee59d',
      blueprintFill: 'rgba(46, 229, 157, 0.07)',
      blueprintStroke: 'rgba(46, 229, 157, 0.85)',
      blueprintInner: 'rgba(46, 229, 157, 0.26)',
      posterInk: '#dff7ea',
      posterMuted: '#7ba892',
      mixBase: '#0d261a',
      mixRatio: 0.46
    }
  };

  function parseRgb(color) {
    if (Array.isArray(color)) { return color; }
    var s = String(color || '#888888').trim();
    if (s.indexOf('rgb') === 0) {
      var m = s.match(/(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)/);
      if (m) { return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])]; }
    }
    var h = s.replace('#', '');
    if (h.length === 3) { h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; }
    var n = parseInt(h, 16);
    if (isNaN(n)) { return [128, 128, 128]; }
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToCss(r, g, b, a) {
    var ri = Math.max(0, Math.min(255, Math.round(r)));
    var gi = Math.max(0, Math.min(255, Math.round(g)));
    var bi = Math.max(0, Math.min(255, Math.round(b)));
    return a === undefined ? ('rgb(' + ri + ',' + gi + ',' + bi + ')')
      : ('rgba(' + ri + ',' + gi + ',' + bi + ',' + a + ')');
  }

  function mixRgb(c1, c2, t) {
    var a = parseRgb(c1);
    var b = parseRgb(c2);
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  }

  function shadeColor(color, factor, alpha) {
    var c = parseRgb(color);
    if (factor >= 1) {
      var k = Math.min(1, factor - 1);
      return rgbToCss(
        c[0] + (255 - c[0]) * k,
        c[1] + (255 - c[1]) * k,
        c[2] + (255 - c[2]) * k,
        alpha
      );
    }
    return rgbToCss(c[0] * factor, c[1] * factor, c[2] * factor, alpha);
  }

  function heatRgb(t) {
    var stops = [
      [37, 99, 235],   // 0.00 深冷蓝
      [6, 182, 212],   // 0.35 工业青
      [245, 184, 46],  // 0.70 警示琥珀
      [255, 79, 0]     // 1.00 炽热信号橙
    ];
    var v = Math.max(0, Math.min(1, t)) * (stops.length - 1);
    var i = Math.min(stops.length - 2, Math.floor(v));
    var f = v - i;
    var a = stops[i];
    var b = stops[i + 1];
    return [
      a[0] + (b[0] - a[0]) * f,
      a[1] + (b[1] - a[1]) * f,
      a[2] + (b[2] - a[2]) * f
    ];
  }

  function easeOutBack(t) {
    var c1 = 1.25;
    var c3 = c1 + 1;
    var x = Math.max(0, Math.min(1, t)) - 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  }

  function pointInPoly(px, py, pts) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1];
      var xj = pts[j][0], yj = pts[j][1];
      var intersect = ((yi > py) !== (yj > py)) &&
        (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-6) + xi);
      if (intersect) { inside = !inside; }
    }
    return inside;
  }

  function CityEngine(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks || {};

    this.width = 1;
    this.height = 1;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.city = null;
    this.theme = 'carbon';
    this.renderMode = 'solid'; // 'solid' | 'blueprint' | 'heatmap'
    this.langFilter = null;

    // 摄像机状态（支持平滑目标插值）
    this.cam = {
      yaw: Math.PI / 4,
      targetYaw: Math.PI / 4,
      zoom: 1,
      targetZoom: 1,
      panX: 0,
      panY: 0,
      targetPanX: 0,
      targetPanY: 0
    };
    this.baseScale = 6.5;
    this.autoOrbit = false;

    // 交互与动画状态
    this.hovered = null;
    this.selected = null;
    this.hitList = [];
    this.animStart = performance.now();
    this.lastTime = performance.now();
    this.elapsed = 0;

    // 拖拽手势状态
    this.pointer = {
      down: false,
      mode: 'pan', // 'pan' | 'orbit'
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      moved: false,
      screenX: -999,
      screenY: -999
    };

    this._bindEvents();
    this.resize();
    this._loop = this._loop.bind(this);
    this._raf = window.requestAnimationFrame(this._loop);
  }

  CityEngine.prototype.resize = function () {
    var rect = this.canvas.parentElement.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.baseScale = Math.min(this.width * 0.72, this.height * 1.04) / 145;
  };

  CityEngine.prototype.setCity = function (city, keepCamera) {
    this.city = city;
    this.hovered = null;
    this.selected = null;
    this.animStart = performance.now();
    if (!keepCamera) {
      this.resetCamera(false);
    }
  };

  CityEngine.prototype.setTheme = function (theme) {
    if (THEME_PALETTES[theme]) { this.theme = theme; }
  };

  CityEngine.prototype.setRenderMode = function (mode) {
    this.renderMode = mode || 'solid';
  };

  CityEngine.prototype.setLangFilter = function (lang) {
    this.langFilter = lang || null;
  };

  CityEngine.prototype.setSelected = function (building) {
    this.selected = building || null;
  };

  CityEngine.prototype.setAutoOrbit = function (on) {
    this.autoOrbit = Boolean(on);
  };

  CityEngine.prototype.rotateStep = function (dir) {
    // 吸附到最近的 45°+k*90° 经典轴测角后再旋转 90°
    var step = Math.PI / 2;
    var base = Math.round((this.cam.targetYaw - Math.PI / 4) / step) * step + Math.PI / 4;
    this.cam.targetYaw = base + dir * step;
  };

  CityEngine.prototype.zoomBy = function (factor, anchorX, anchorY) {
    var next = Math.max(0.45, Math.min(3.8, this.cam.targetZoom * factor));
    if (anchorX !== undefined && anchorY !== undefined) {
      var cx = this.width * 0.5 + this.cam.targetPanX;
      var cy = this.height * 0.54 + this.cam.targetPanY;
      var ratio = next / this.cam.targetZoom;
      this.cam.targetPanX = (anchorX - (anchorX - cx) * ratio) - this.width * 0.5;
      this.cam.targetPanY = (anchorY - (anchorY - cy) * ratio) - this.height * 0.54;
    }
    this.cam.targetZoom = next;
  };

  CityEngine.prototype.resetCamera = function (animate) {
    this.cam.targetYaw = Math.PI / 4;
    this.cam.targetZoom = 1.0;
    this.cam.targetPanX = 0;
    this.cam.targetPanY = 0;
    if (animate === false) {
      this.cam.yaw = this.cam.targetYaw;
      this.cam.zoom = this.cam.targetZoom;
      this.cam.panX = 0;
      this.cam.panY = 0;
    }
  };

  // 飞镜平滑聚焦至指定建筑
  CityEngine.prototype.focusBuilding = function (b) {
    if (!b || !this.city) { return; }
    this.selected = b;
    var half = this.city.citySize * 0.5;
    var rx = b.cx - half;
    var ry = b.cy - half;
    var cos = Math.cos(this.cam.targetYaw);
    var sin = Math.sin(this.cam.targetYaw);
    var u = rx * cos - ry * sin;
    var v = rx * sin + ry * cos;
    var targetZ = Math.max(1.55, Math.min(2.4, this.cam.targetZoom));
    var sc = this.baseScale * targetZ;
    this.cam.targetZoom = targetZ;
    this.cam.targetPanX = -u * sc;
    this.cam.targetPanY = -(v * PITCH_SIN - b.h * 0.45 * ELEV_SCALE) * sc;
  };

  CityEngine.prototype._project = function (wx, wy, wz, ctxState) {
    var rx = wx - ctxState.half;
    var ry = wy - ctxState.half;
    var u = rx * ctxState.cos - ry * ctxState.sin;
    var v = rx * ctxState.sin + ry * ctxState.cos;
    return [
      ctxState.ox + u * ctxState.scale,
      ctxState.oy + (v * PITCH_SIN - wz * ELEV_SCALE) * ctxState.scale
    ];
  };

  CityEngine.prototype._loop = function (now) {
    var dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed = now / 1000;

    if (this.autoOrbit && !this.pointer.down) {
      this.cam.targetYaw += dt * 0.22;
    }

    var ease = 1 - Math.exp(-dt * 11);
    this.cam.yaw += (this.cam.targetYaw - this.cam.yaw) * ease;
    this.cam.zoom += (this.cam.targetZoom - this.cam.zoom) * ease;
    this.cam.panX += (this.cam.targetPanX - this.cam.panX) * ease;
    this.cam.panY += (this.cam.targetPanY - this.cam.panY) * ease;

    // 推进道路车流粒子
    if (this.city && this.city.traffic) {
      for (var i = 0; i < this.city.traffic.length; i++) {
        var tr = this.city.traffic[i];
        tr.t = (tr.t + dt * tr.speed) % 1;
      }
    }

    this._renderFrame(this.ctx, this.width, this.height, this.dpr, {
      ox: this.width * 0.5 + this.cam.panX,
      oy: this.height * 0.54 + this.cam.panY,
      scale: this.baseScale * this.cam.zoom,
      yaw: this.cam.yaw,
      animAge: (now - this.animStart) / 1000,
      recordHits: true
    });

    this._raf = window.requestAnimationFrame(this._loop);
  };

  CityEngine.prototype._renderFrame = function (ctx, W, H, dpr, opt) {
    var pal = THEME_PALETTES[this.theme] || THEME_PALETTES.carbon;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. 工业径向背景与精密坐标网格
    var bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    bgGrad.addColorStop(0, pal.bgGrad);
    bgGrad.addColorStop(1, pal.bg);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    this._drawBgGrid(ctx, W, H, pal);

    if (!this.city) {
      ctx.restore();
      return;
    }

    var half = this.city.citySize * 0.5;
    var cs = {
      half: half,
      ox: opt.ox,
      oy: opt.oy,
      scale: opt.scale,
      cos: Math.cos(opt.yaw),
      sin: Math.sin(opt.yaw),
      yaw: opt.yaw
    };

    // 2. 立体精密城市基座底板（带厚度斜切侧边与刻度标尺）
    this._drawBaseplate(ctx, cs, pal, this.city.citySize);

    // 3. 街区地基与街道网格
    this._drawDistricts(ctx, cs, pal);

    // 4. 沿街区路网穿梭的微缩发光数据车流
    this._drawTraffic(ctx, cs, pal);

    // 5. 扫描雷达光束（建城开场 0..1.15s）
    var scanProgress = opt.animAge / 1.05;
    if (scanProgress < 1.15) {
      this._drawScanWave(ctx, cs, pal, Math.min(1, scanProgress));
    }

    // 6. 建筑按相机深度从远到近严格画家排序
    var blds = this.city.buildings;
    var sorted = new Array(blds.length);
    for (var i = 0; i < blds.length; i++) {
      var b = blds[i];
      var rx = b.cx - half;
      var ry = b.cy - half;
      var depthV = rx * cs.sin + ry * cs.cos;
      sorted[i] = { b: b, depth: depthV };
    }
    sorted.sort(function (a, c) { return a.depth - c.depth; });

    if (opt.recordHits) { this.hitList = []; }

    for (var j = 0; j < sorted.length; j++) {
      var bld = sorted[j].b;
      var rawGrow = opt.staticPose ? 1 : (opt.animAge - bld.growDelay) / 0.56;
      if (rawGrow <= 0) { continue; }
      var grow = rawGrow >= 1 ? 1 : easeOutBack(rawGrow);
      var curH = Math.max(0.12, bld.h * grow);

      var isDim = Boolean(this.langFilter && bld.lang !== this.langFilter);
      var isHover = this.hovered && this.hovered.id === bld.id;
      var isSel = this.selected && this.selected.id === bld.id;

      var hitPolys = this._drawBuilding(ctx, cs, pal, bld, curH, isDim, isHover, isSel);
      if (opt.recordHits && hitPolys) {
        this.hitList.push({ building: bld, polys: hitPolys });
      }
    }

    // 7. 选中建筑的顶部锁定光束与测绘高度标尺
    if (this.selected && !opt.hideOverlays) {
      this._drawSelectionBeacon(ctx, cs, pal, this.selected);
    }

    ctx.restore();
  };

  CityEngine.prototype._drawBgGrid = function (ctx, W, H, pal) {
    var step = 36;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var x = (W * 0.5) % step; x < W; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (var y = (H * 0.5) % step; y < H; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.strokeStyle = pal.grid;
    ctx.stroke();

    // 每 4 格大坐标十字点
    var major = step * 4;
    ctx.fillStyle = pal.gridMajor;
    for (var mx = (W * 0.5) % major; mx < W; mx += major) {
      for (var my = (H * 0.5) % major; my < H; my += major) {
        ctx.fillRect(mx - 3, my - 0.5, 6, 1);
        ctx.fillRect(mx - 0.5, my - 3, 1, 6);
      }
    }
  };

  CityEngine.prototype._drawBaseplate = function (ctx, cs, pal, S) {
    var thick = 2.6;
    var cornersTop = [
      this._project(0, 0, 0, cs),
      this._project(S, 0, 0, cs),
      this._project(S, S, 0, cs),
      this._project(0, S, 0, cs)
    ];
    var cornersBot = [
      this._project(0, 0, -thick, cs),
      this._project(S, 0, -thick, cs),
      this._project(S, S, -thick, cs),
      this._project(0, S, -thick, cs)
    ];

    // 底座下方柔和投影
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cornersBot[0][0], cornersBot[0][1] + 10);
    ctx.lineTo(cornersBot[1][0], cornersBot[1][1] + 10);
    ctx.lineTo(cornersBot[2][0], cornersBot[2][1] + 14);
    ctx.lineTo(cornersBot[3][0], cornersBot[3][1] + 10);
    ctx.closePath();
    ctx.fillStyle = pal.shadow;
    ctx.fill();
    ctx.restore();

    // 底板 4 个外立面中朝向相机的两个侧面
    var sideNormals = [
      { i0: 0, i1: 1, nx: 0, ny: -1 },
      { i0: 1, i1: 2, nx: 1, ny: 0 },
      { i0: 2, i1: 3, nx: 0, ny: 1 },
      { i0: 3, i1: 0, nx: -1, ny: 0 }
    ];
    for (var s = 0; s < 4; s++) {
      var sn = sideNormals[s];
      var nv = sn.nx * cs.sin + sn.ny * cs.cos;
      if (nv > 0) {
        var nu = sn.nx * cs.cos - sn.ny * cs.sin;
        ctx.beginPath();
        ctx.moveTo(cornersTop[sn.i0][0], cornersTop[sn.i0][1]);
        ctx.lineTo(cornersTop[sn.i1][0], cornersTop[sn.i1][1]);
        ctx.lineTo(cornersBot[sn.i1][0], cornersBot[sn.i1][1]);
        ctx.lineTo(cornersBot[sn.i0][0], cornersBot[sn.i0][1]);
        ctx.closePath();
        ctx.fillStyle = nu < 0 ? pal.slabLeft : pal.slabRight;
        ctx.fill();
        ctx.strokeStyle = pal.slabEdge;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    // 底板顶面
    ctx.beginPath();
    ctx.moveTo(cornersTop[0][0], cornersTop[0][1]);
    ctx.lineTo(cornersTop[1][0], cornersTop[1][1]);
    ctx.lineTo(cornersTop[2][0], cornersTop[2][1]);
    ctx.lineTo(cornersTop[3][0], cornersTop[3][1]);
    ctx.closePath();
    ctx.fillStyle = pal.slabTop;
    ctx.fill();
    ctx.strokeStyle = pal.slabEdge;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 精密底板内部细网格与边缘坐标刻度
    ctx.save();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (var g = 10; g < S; g += 10) {
      var a1 = this._project(g, 0, 0, cs);
      var a2 = this._project(g, S, 0, cs);
      ctx.moveTo(a1[0], a1[1]);
      ctx.lineTo(a2[0], a2[1]);
      var b1 = this._project(0, g, 0, cs);
      var b2 = this._project(S, g, 0, cs);
      ctx.moveTo(b1[0], b1[1]);
      ctx.lineTo(b2[0], b2[1]);
    }
    ctx.stroke();

    // 指北针标记 N
    var nPt = this._project(S * 0.5, -3.5, 0, cs);
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = pal.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N ▲', nPt[0], nPt[1]);
    ctx.restore();
  };

  CityEngine.prototype._drawDistricts = function (ctx, cs, pal) {
    var ds = this.city.districts;
    for (var i = 0; i < ds.length; i++) {
      var d = ds[i];
      var p0 = this._project(d.x, d.y, 0.05, cs);
      var p1 = this._project(d.x + d.w, d.y, 0.05, cs);
      var p2 = this._project(d.x + d.w, d.y + d.d, 0.05, cs);
      var p3 = this._project(d.x, d.y + d.d, 0.05, cs);

      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.closePath();
      ctx.fillStyle = pal.districtFill;
      ctx.fill();
      ctx.strokeStyle = this.renderMode === 'blueprint' ? pal.blueprintInner : pal.districtStroke;
      ctx.lineWidth = 1;
      ctx.stroke();

      // 街区角落等宽铭牌（带微底签，避免与道路或邻区碰撞）
      var cornerPts = [p0, p1, p2, p3];
      var lowest = cornerPts[0];
      for (var c = 1; c < 4; c++) {
        if (cornerPts[c][1] > lowest[1]) { lowest = cornerPts[c]; }
      }
      if (cs.scale * Math.min(d.w, d.d) > 48) {
        ctx.save();
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        var txt = d.label;
        var tw = ctx.measureText(txt).width;
        ctx.fillStyle = pal.slabTop;
        ctx.globalAlpha = 0.84;
        roundRectPath(ctx, lowest[0] - tw * 0.5 - 5, lowest[1] + 2, tw + 10, 14, 3);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = pal.districtLabel;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, lowest[0], lowest[1] + 9);
        ctx.restore();
      }
    }
  };

  CityEngine.prototype._drawTraffic = function (ctx, cs, pal) {
    var list = this.city.traffic;
    if (!list || !list.length) { return; }
    ctx.save();
    for (var i = 0; i < list.length; i++) {
      var tr = list[i];
      var wx = tr.x1 + (tr.x2 - tr.x1) * tr.t;
      var wy = tr.y1 + (tr.y2 - tr.y1) * tr.t;
      var tx = tr.x1 + (tr.x2 - tr.x1) * Math.max(0, tr.t - 0.045);
      var ty = tr.y1 + (tr.y2 - tr.y1) * Math.max(0, tr.t - 0.045);

      var head = this._project(wx, wy, 0.14, cs);
      var tail = this._project(tx, ty, 0.14, cs);

      ctx.strokeStyle = tr.hot ? pal.trafficHot : pal.traffic;
      ctx.lineWidth = tr.hot ? 2.1 : 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tail[0], tail[1]);
      ctx.lineTo(head[0], head[1]);
      ctx.stroke();

      if (tr.hot) {
        ctx.fillStyle = pal.accentHi;
        ctx.beginPath();
        ctx.arc(head[0], head[1], 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  CityEngine.prototype._drawScanWave = function (ctx, cs, pal, p) {
    var yLine = p * this.city.citySize;
    var a = this._project(0, yLine, 0.25, cs);
    var b = this._project(this.city.citySize, yLine, 0.25, cs);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p * 0.9);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = pal.accent;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    ctx.restore();
  };

  CityEngine.prototype._drawBoxPrism = function (ctx, cs, pal, x, y, w, d, z0, z1, baseColor, opts) {
    var b0 = this._project(x, y, z0, cs);
    var b1 = this._project(x + w, y, z0, cs);
    var b2 = this._project(x + w, y + d, z0, cs);
    var b3 = this._project(x, y + d, z0, cs);

    var t0 = this._project(x, y, z1, cs);
    var t1 = this._project(x + w, y, z1, cs);
    var t2 = this._project(x + w, y + d, z1, cs);
    var t3 = this._project(x, y + d, z1, cs);

    var bot = [b0, b1, b2, b3];
    var top = [t0, t1, t2, t3];

    var faces = [
      { i0: 0, i1: 1, nx: 0, ny: -1 },
      { i0: 1, i1: 2, nx: 1, ny: 0 },
      { i0: 2, i1: 3, nx: 0, ny: 1 },
      { i0: 3, i1: 0, nx: -1, ny: 0 }
    ];

    var hitPolys = [];
    var isBlueprint = this.renderMode === 'blueprint';
    var alpha = opts.dim ? 0.2 : 1;

    ctx.save();
    ctx.globalAlpha = alpha;

    // 蓝图模式下先画背面虚线辅助轮廓
    if (isBlueprint) {
      ctx.strokeStyle = pal.blueprintInner;
      ctx.lineWidth = 0.7;
      ctx.setLineDash([2.5, 2.5]);
      for (var bf = 0; bf < 4; bf++) {
        var fBack = faces[bf];
        if (fBack.nx * cs.sin + fBack.ny * cs.cos <= 0) {
          ctx.beginPath();
          ctx.moveTo(bot[fBack.i0][0], bot[fBack.i0][1]);
          ctx.lineTo(top[fBack.i0][0], top[fBack.i0][1]);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
    }

    // 绘制可见侧面
    for (var f = 0; f < 4; f++) {
      var face = faces[f];
      var nv = face.nx * cs.sin + face.ny * cs.cos;
      if (nv <= 0) { continue; }
      var nu = face.nx * cs.cos - face.ny * cs.sin;

      var quad = [bot[face.i0], bot[face.i1], top[face.i1], top[face.i0]];
      hitPolys.push(quad);

      ctx.beginPath();
      ctx.moveTo(quad[0][0], quad[0][1]);
      ctx.lineTo(quad[1][0], quad[1][1]);
      ctx.lineTo(quad[2][0], quad[2][1]);
      ctx.lineTo(quad[3][0], quad[3][1]);
      ctx.closePath();

      if (isBlueprint) {
        ctx.fillStyle = opts.highlight ? 'rgba(255, 79, 0, 0.22)' : pal.blueprintFill;
        ctx.fill();
        ctx.strokeStyle = opts.highlight ? pal.accentHi : pal.blueprintStroke;
        ctx.lineWidth = opts.highlight ? 1.5 : 0.95;
        ctx.stroke();
      } else {
        // 根据左侧受光法向平滑计算明暗
        var shade = 0.56 + 0.26 * (-nu);
        if (opts.highlight) { shade += 0.16; }
        ctx.fillStyle = shadeColor(baseColor, shade);
        ctx.fill();

        // 摩天楼透视窗格矩阵（仅在足够大且非降暗时绘制）
        if (opts.windows && !opts.dim && (z1 - z0) > 1.8) {
          this._drawFacadeWindows(ctx, quad, pal, z1 - z0, opts.seed + f * 0.37, cs.scale);
        }

        ctx.strokeStyle = opts.highlight ? pal.accentHi : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = opts.highlight ? 1.4 : 0.65;
        ctx.stroke();
      }
    }

    // 绘制顶面
    var topQuad = [t0, t1, t2, t3];
    hitPolys.push(topQuad);

    ctx.beginPath();
    ctx.moveTo(t0[0], t0[1]);
    ctx.lineTo(t1[0], t1[1]);
    ctx.lineTo(t2[0], t2[1]);
    ctx.lineTo(t3[0], t3[1]);
    ctx.closePath();

    if (isBlueprint) {
      ctx.fillStyle = opts.highlight ? 'rgba(255, 79, 0, 0.3)' : pal.blueprintFill;
      ctx.fill();
      ctx.strokeStyle = opts.highlight ? pal.accentHi : pal.blueprintStroke;
      ctx.lineWidth = opts.highlight ? 1.6 : 1.05;
      ctx.stroke();
    } else {
      ctx.fillStyle = shadeColor(baseColor, opts.highlight ? 1.24 : 1.08);
      ctx.fill();
      ctx.strokeStyle = opts.highlight ? pal.accentHi : 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = opts.highlight ? 1.6 : 0.8;
      ctx.stroke();
    }

    ctx.restore();
    return { hitPolys: hitPolys, top: topQuad };
  };

  // 双线性插值在任意等距侧面上绘制精致微缩窗格
  CityEngine.prototype._drawFacadeWindows = function (ctx, quad, pal, heightUnits, seed, scale) {
    var facePxW = Math.hypot(quad[1][0] - quad[0][0], quad[1][1] - quad[0][1]);
    var facePxH = Math.hypot(quad[3][0] - quad[0][0], quad[3][1] - quad[0][1]);
    if (facePxW < 10 || facePxH < 14) { return; }

    var cols = Math.max(2, Math.min(5, Math.floor(facePxW / 7.5)));
    var rows = Math.max(2, Math.min(11, Math.floor(heightUnits * 1.15)));
    if (facePxH / rows < 4.5) { rows = Math.max(2, Math.floor(facePxH / 4.8)); }

    function bilerp(u, v) {
      var bx = quad[0][0] + (quad[1][0] - quad[0][0]) * u;
      var by = quad[0][1] + (quad[1][1] - quad[0][1]) * u;
      var tx = quad[3][0] + (quad[2][0] - quad[3][0]) * u;
      var ty = quad[3][1] + (quad[2][1] - quad[3][1]) * u;
      return [bx + (tx - bx) * v, by + (ty - by) * v];
    }

    var padU = 0.14;
    var padV = 0.09;
    var cellU = (1 - padU * 2) / cols;
    var cellV = (1 - padV * 2) / rows;
    var winW = cellU * 0.56;
    var winH = cellV * 0.5;

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var u0 = padU + c * cellU + (cellU - winW) * 0.5;
        var v0 = padV + r * cellV + (cellV - winH) * 0.5;
        var hash = Math.abs(Math.sin((seed * 127.1 + r * 31.7 + c * 17.3) * 43.1)) % 1;

        var lit = hash > 0.62;
        if (lit) {
          var flicker = 0.72 + 0.28 * Math.sin(this.elapsed * (1.1 + hash * 1.4) + r + c);
          ctx.fillStyle = hash > 0.9 ? pal.windowAccent : pal.windowOn;
          ctx.globalAlpha = flicker * 0.85;
        } else {
          ctx.fillStyle = pal.windowOff;
          ctx.globalAlpha = 0.75;
        }

        var p0 = bilerp(u0, v0);
        var p1 = bilerp(u0 + winW, v0);
        var p2 = bilerp(u0 + winW, v0 + winH);
        var p3 = bilerp(u0, v0 + winH);

        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };

  CityEngine.prototype._drawBuilding = function (ctx, cs, pal, b, h, isDim, isHover, isSel) {
    var highlight = isHover || isSel;
    var rawColor = this.renderMode === 'heatmap'
      ? heatRgb(b.heat)
      : mixRgb(b.color, pal.mixBase, pal.mixRatio);

    // 地面接触阴影（实体与热力模式下增强落位质感）
    if (this.renderMode !== 'blueprint' && !isDim) {
      var off = Math.min(1.6, 0.35 + h * 0.08);
      var s0 = this._project(b.x + off, b.y + off, 0.06, cs);
      var s1 = this._project(b.x + b.w + off, b.y + off, 0.06, cs);
      var s2 = this._project(b.x + b.w + off, b.y + b.d + off, 0.06, cs);
      var s3 = this._project(b.x + off, b.y + b.d + off, 0.06, cs);
      ctx.beginPath();
      ctx.moveTo(s0[0], s0[1]);
      ctx.lineTo(s1[0], s1[1]);
      ctx.lineTo(s2[0], s2[1]);
      ctx.lineTo(s3[0], s3[1]);
      ctx.closePath();
      ctx.fillStyle = pal.shadow;
      ctx.fill();
    }

    var allHits = [];

    if (b.archetype === 'stepped' && h > 2.2) {
      // 阶梯退台式建筑（UI/CSS/HTML）
      var h1 = h * 0.62;
      var p1 = this._drawBoxPrism(ctx, cs, pal, b.x, b.y, b.w, b.d, 0.08, h1, rawColor, {
        dim: isDim, highlight: highlight, windows: true, seed: b.seed
      });
      allHits = allHits.concat(p1.hitPolys);

      var insetW = b.w * 0.2;
      var insetD = b.d * 0.2;
      var p2 = this._drawBoxPrism(ctx, cs, pal, b.x + insetW, b.y + insetD, b.w - insetW * 2, b.d - insetD * 2, h1, h, rawColor, {
        dim: isDim, highlight: highlight, windows: false, seed: b.seed + 0.5
      });
      allHits = allHits.concat(p2.hitPolys);
    } else {
      var main = this._drawBoxPrism(ctx, cs, pal, b.x, b.y, b.w, b.d, 0.08, h, rawColor, {
        dim: isDim,
        highlight: highlight,
        windows: b.archetype === 'tower' || b.archetype === 'antenna',
        seed: b.seed
      });
      allHits = allHits.concat(main.hitPolys);

      // 根据原型添加精致屋顶工业结构细节
      if (!isDim && this.renderMode !== 'blueprint') {
        this._drawRoofDetail(ctx, cs, pal, b, h, rawColor);
      }
    }

    return allHits;
  };

  CityEngine.prototype._drawRoofDetail = function (ctx, cs, pal, b, h, baseColor) {
    if (b.archetype === 'tower' && h > 7.2 && Math.min(b.w, b.d) > 2.0) {
      // 摩天楼顶机电间小块
      var mw = b.w * 0.42;
      var md = b.d * 0.42;
      this._drawBoxPrism(
        ctx, cs, pal,
        b.x + (b.w - mw) * 0.5, b.y + (b.d - md) * 0.5,
        mw, md, h, h + 0.72, baseColor,
        { dim: false, highlight: false, windows: false, seed: b.seed }
      );
      if (h > 14.2) {
        // 仅超高地标摩天楼顶立信号针，保持天际线清爽鹤立鸡群
        var mastBase = this._project(b.cx, b.cy, h + 0.72, cs);
        var mastTip = this._project(b.cx, b.cy, h + 2.8, cs);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(mastBase[0], mastBase[1]);
        ctx.lineTo(mastTip[0], mastTip[1]);
        ctx.stroke();

        var pulse = 0.55 + 0.45 * Math.sin(this.elapsed * 3.2 + b.seed * 6);
        ctx.fillStyle = pal.accent;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(mastTip[0], mastTip[1], 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    } else if (b.archetype === 'antenna') {
      // 测试与脚本信号基站塔：天线杆 + 横臂 + 呼吸航空灯
      var a0 = this._project(b.cx, b.cy, h, cs);
      var a1 = this._project(b.cx, b.cy, h + 2.6, cs);
      var armL = this._project(b.cx - 0.55, b.cy, h + 1.85, cs);
      var armR = this._project(b.cx + 0.55, b.cy, h + 1.85, cs);

      ctx.strokeStyle = pal.accentHi;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(a0[0], a0[1]);
      ctx.lineTo(a1[0], a1[1]);
      ctx.moveTo(armL[0], armL[1]);
      ctx.lineTo(armR[0], armR[1]);
      ctx.stroke();

      var blink = 0.4 + 0.6 * Math.abs(Math.sin(this.elapsed * 3.4 + b.seed * 10));
      ctx.save();
      ctx.fillStyle = pal.accent;
      ctx.globalAlpha = blink;
      ctx.shadowColor = pal.accent;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(a1[0], a1[1], 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (b.archetype === 'datacenter') {
      // 数据机房散热格栅线
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.lineWidth = 1;
      for (var k = 1; k <= 3; k++) {
        var ry = b.y + b.d * (k / 4);
        var l1 = this._project(b.x + b.w * 0.16, ry, h + 0.02, cs);
        var l2 = this._project(b.x + b.w * 0.84, ry, h + 0.02, cs);
        ctx.beginPath();
        ctx.moveTo(l1[0], l1[1]);
        ctx.lineTo(l2[0], l2[1]);
        ctx.stroke();
      }
    } else if (b.archetype === 'archive') {
      // 文档档案楼天窗内框
      var m = 0.22;
      var c0 = this._project(b.x + b.w * m, b.y + b.d * m, h + 0.03, cs);
      var c1 = this._project(b.x + b.w * (1 - m), b.y + b.d * m, h + 0.03, cs);
      var c2 = this._project(b.x + b.w * (1 - m), b.y + b.d * (1 - m), h + 0.03, cs);
      var c3 = this._project(b.x + b.w * m, b.y + b.d * (1 - m), h + 0.03, cs);
      ctx.beginPath();
      ctx.moveTo(c0[0], c0[1]);
      ctx.lineTo(c1[0], c1[1]);
      ctx.lineTo(c2[0], c2[1]);
      ctx.lineTo(c3[0], c3[1]);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.fill();
    } else if (b.archetype === 'pavilion') {
      // 媒体展馆斜向采光棱线
      var d0 = this._project(b.x + b.w * 0.15, b.y + b.d * 0.15, h + 0.02, cs);
      var d2 = this._project(b.x + b.w * 0.85, b.y + b.d * 0.85, h + 0.02, cs);
      var d1 = this._project(b.x + b.w * 0.85, b.y + b.d * 0.15, h + 0.02, cs);
      var d3 = this._project(b.x + b.w * 0.15, b.y + b.d * 0.85, h + 0.02, cs);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(d0[0], d0[1]);
      ctx.lineTo(d2[0], d2[1]);
      ctx.moveTo(d1[0], d1[1]);
      ctx.lineTo(d3[0], d3[1]);
      ctx.stroke();
    }
  };

  CityEngine.prototype._drawSelectionBeacon = function (ctx, cs, pal, b) {
    var topPt = this._project(b.cx, b.cy, b.h, cs);
    var skyPt = this._project(b.cx, b.cy, b.h + 5.2, cs);

    ctx.save();
    var grad = ctx.createLinearGradient(topPt[0], topPt[1], skyPt[0], skyPt[1]);
    grad.addColorStop(0, pal.accent);
    grad.addColorStop(1, 'rgba(255,79,0,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(topPt[0], topPt[1]);
    ctx.lineTo(skyPt[0], skyPt[1]);
    ctx.stroke();
    ctx.setLineDash([]);

    // 测绘锁定胶囊标签
    var label = b.name;
    ctx.font = '600 11px "JetBrains Mono", monospace';
    var tw = ctx.measureText(label).width;
    var bx = skyPt[0] - tw * 0.5 - 9;
    var by = skyPt[1] - 20;
    ctx.fillStyle = pal.slabTop;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, bx, by, tw + 18, 20, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.posterInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, skyPt[0], by + 10);
    ctx.restore();
  };

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  CityEngine.prototype._pickAt = function (sx, sy) {
    for (var i = this.hitList.length - 1; i >= 0; i--) {
      var entry = this.hitList[i];
      for (var p = 0; p < entry.polys.length; p++) {
        if (pointInPoly(sx, sy, entry.polys[p])) {
          return entry.building;
        }
      }
    }
    return null;
  };

  CityEngine.prototype._bindEvents = function () {
    var self = this;
    var el = this.canvas;

    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    el.addEventListener('pointerdown', function (e) {
      el.setPointerCapture(e.pointerId);
      self.pointer.down = true;
      self.pointer.mode = (e.button === 2 || e.shiftKey) ? 'orbit' : 'pan';
      self.pointer.startX = e.clientX;
      self.pointer.startY = e.clientY;
      self.pointer.lastX = e.clientX;
      self.pointer.lastY = e.clientY;
      self.pointer.moved = false;
      el.parentElement.classList.add('dragging');
    });

    el.addEventListener('pointermove', function (e) {
      var rect = el.getBoundingClientRect();
      var sx = e.clientX - rect.left;
      var sy = e.clientY - rect.top;
      self.pointer.screenX = sx;
      self.pointer.screenY = sy;

      if (self.pointer.down) {
        var dx = e.clientX - self.pointer.lastX;
        var dy = e.clientY - self.pointer.lastY;
        self.pointer.lastX = e.clientX;
        self.pointer.lastY = e.clientY;
        if (Math.hypot(e.clientX - self.pointer.startX, e.clientY - self.pointer.startY) > 4) {
          self.pointer.moved = true;
        }
        if (self.pointer.mode === 'orbit') {
          self.cam.targetYaw += dx * 0.0085;
        } else {
          self.cam.targetPanX += dx;
          self.cam.targetPanY += dy;
        }
        return;
      }

      var hit = self._pickAt(sx, sy);
      var changed = (hit && !self.hovered) || (!hit && self.hovered) ||
        (hit && self.hovered && hit.id !== self.hovered.id);
      self.hovered = hit;
      el.parentElement.classList.toggle('hovering', Boolean(hit));
      if (self.cb.onHover) {
        self.cb.onHover(hit, sx, sy, changed);
      }
    });

    el.addEventListener('pointerup', function (e) {
      if (!self.pointer.down) { return; }
      self.pointer.down = false;
      el.parentElement.classList.remove('dragging');
      if (!self.pointer.moved && e.button === 0) {
        var rect = el.getBoundingClientRect();
        var hit = self._pickAt(e.clientX - rect.left, e.clientY - rect.top);
        self.selected = hit;
        if (self.cb.onSelect) { self.cb.onSelect(hit); }
      }
    });

    el.addEventListener('pointerleave', function () {
      if (!self.pointer.down) {
        self.hovered = null;
        el.parentElement.classList.remove('hovering');
        if (self.cb.onHover) { self.cb.onHover(null, 0, 0, true); }
      }
    });

    el.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rect = el.getBoundingClientRect();
      var factor = e.deltaY < 0 ? 1.12 : (1 / 1.12);
      self.zoomBy(factor, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });
  };

  // 离屏合成 2× 精密建筑测绘海报 PNG（1920 × 1200）
  CityEngine.prototype.exportPosterPng = function (formatBytesFn) {
    if (!this.city) { return null; }
    var PW = 1920;
    var PH = 1200;
    var off = document.createElement('canvas');
    off.width = PW;
    off.height = PH;
    var octx = off.getContext('2d');
    var pal = THEME_PALETTES[this.theme] || THEME_PALETTES.carbon;

    var scale = Math.min(PW * 0.68, PH * 0.88) / 145;
    this._renderFrame(octx, PW, PH, 1, {
      ox: PW * 0.5,
      oy: PH * 0.54,
      scale: scale,
      yaw: this.cam.yaw,
      animAge: 10,
      staticPose: true,
      recordHits: false,
      hideOverlays: true
    });

    // 外框精密测绘装饰与元数据条
    octx.save();
    octx.strokeStyle = pal.slabEdge;
    octx.lineWidth = 2;
    octx.strokeRect(36, 36, PW - 72, PH - 72);

    // 四角裁切十字
    var marks = [[36, 36], [PW - 36, 36], [36, PH - 36], [PW - 36, PH - 36]];
    octx.strokeStyle = pal.accent;
    octx.lineWidth = 2.5;
    for (var m = 0; m < marks.length; m++) {
      var mx = marks[m][0], my = marks[m][1];
      octx.beginPath();
      octx.moveTo(mx - 12, my); octx.lineTo(mx + 12, my);
      octx.moveTo(mx, my - 12); octx.lineTo(mx, my + 12);
      octx.stroke();
    }

    // 顶部左侧标题铭牌
    octx.fillStyle = pal.accent;
    octx.font = '700 18px "JetBrains Mono", monospace';
    octx.fillText('SHOGAN LAB // REPO CITY TOPOGRAPHY', 72, 86);

    octx.fillStyle = pal.posterInk;
    octx.font = '700 44px "JetBrains Mono", monospace';
    octx.fillText(this.city.repo.fullName, 72, 138);

    if (this.city.repo.description) {
      octx.fillStyle = pal.posterMuted;
      octx.font = '500 20px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
      var desc = this.city.repo.description;
      if (desc.length > 74) { desc = desc.slice(0, 72) + '…'; }
      octx.fillText(desc, 72, 174);
    }

    // 顶部右侧序列编号
    octx.textAlign = 'right';
    octx.fillStyle = pal.posterMuted;
    octx.font = '600 16px "JetBrains Mono", monospace';
    var dateStr = new Date().toISOString().slice(0, 10);
    octx.fillText('SURVEY DATE · ' + dateStr, PW - 72, 86);
    octx.fillText('MODE · ' + this.renderMode.toUpperCase() + '  /  CHASSIS · ' + this.theme.toUpperCase(), PW - 72, 114);

    // 底部信息条
    octx.textAlign = 'left';
    var footY = PH - 96;
    octx.fillStyle = pal.posterInk;
    octx.font = '700 24px "JetBrains Mono", monospace';
    var bytesStr = formatBytesFn ? formatBytesFn(this.city.totalBytes) : (Math.round(this.city.totalBytes / 1024) + ' KB');
    var statsLine = this.city.shownCount + ' BUILDINGS   ·   ' +
      this.city.districts.length + ' DISTRICTS   ·   ' + bytesStr;
    octx.fillText(statsLine, 72, footY);

    // 语言色带与图例
    var barX = 72;
    var barY = PH - 74;
    var barW = 760;
    var barH = 10;
    var langs = this.city.languages.slice(0, 6);
    var curX = barX;
    for (var l = 0; l < langs.length; l++) {
      var segW = Math.max(8, barW * langs[l].ratio);
      octx.fillStyle = langs[l].color;
      octx.fillRect(curX, barY, segW - 2, barH);
      curX += segW;
    }

    // 右下角语言列表
    octx.textAlign = 'right';
    octx.font = '600 16px "JetBrains Mono", monospace';
    var legendStr = langs.slice(0, 4).map(function (lg) {
      return lg.lang + ' ' + Math.round(lg.ratio * 100) + '%';
    }).join('   ·   ');
    octx.fillStyle = pal.posterMuted;
    octx.fillText(legendStr, PW - 72, PH - 68);

    octx.restore();
    return off.toDataURL('image/png');
  };

  global.RepoCityEngine = CityEngine;
})(window);
