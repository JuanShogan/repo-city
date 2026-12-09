/* ═══════════════════════════════════════════════════════════
   REPO CITY · Squarified Treemap 街区规划与建筑生成引擎
   将扁平文件路径树转化为：
   - 分区规整的目录街区（Districts）与路网
   - 纵横比健康的建筑群（Buildings）
   - 沿道路自动穿梭的数据光点车流轨道（Traffic Lanes）
   ═══════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  var CITY_SIZE = 100;
  var MAX_BUILDINGS = 260;

  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
  }

  // 标准 Squarified Treemap（Bruls-Huizing-van Wijk）
  function squarify(items, rect) {
    if (!items || !items.length || rect.w <= 0.001 || rect.h <= 0.001) {
      return [];
    }
    var sorted = items.slice().sort(function (a, b) { return b.areaWeight - a.areaWeight; });
    var totalW = 0;
    for (var i = 0; i < sorted.length; i++) {
      totalW += Math.max(0.0001, sorted[i].areaWeight);
    }
    var scaleArea = (rect.w * rect.h) / totalW;
    var scaled = sorted.map(function (it) {
      return { item: it, area: Math.max(0.0001, it.areaWeight) * scaleArea };
    });

    var out = [];
    var cur = { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
    var idx = 0;

    function worstRatio(row, side) {
      if (!row.length || side <= 0.0001) { return Infinity; }
      var sum = 0;
      var maxA = 0;
      var minA = Infinity;
      for (var k = 0; k < row.length; k++) {
        var a = row[k].area;
        sum += a;
        if (a > maxA) { maxA = a; }
        if (a < minA) { minA = a; }
      }
      var s2 = side * side;
      var sum2 = sum * sum;
      return Math.max((s2 * maxA) / sum2, sum2 / (s2 * minA));
    }

    function layoutRow(row) {
      var sum = 0;
      for (var k = 0; k < row.length; k++) { sum += row[k].area; }
      if (cur.w >= cur.h) {
        // 沿左边竖直排列一列
        var colW = cur.h > 0.0001 ? sum / cur.h : 0;
        var yPos = cur.y;
        for (var j = 0; j < row.length; j++) {
          var bh = colW > 0.0001 ? row[j].area / colW : 0;
          out.push({ item: row[j].item, x: cur.x, y: yPos, w: colW, h: bh });
          yPos += bh;
        }
        cur.x += colW;
        cur.w = Math.max(0, cur.w - colW);
      } else {
        // 沿顶边水平排列一行
        var rowH = cur.w > 0.0001 ? sum / cur.w : 0;
        var xPos = cur.x;
        for (var j2 = 0; j2 < row.length; j2++) {
          var bw = rowH > 0.0001 ? row[j2].area / rowH : 0;
          out.push({ item: row[j2].item, x: xPos, y: cur.y, w: bw, h: rowH });
          xPos += bw;
        }
        cur.y += rowH;
        cur.h = Math.max(0, cur.h - rowH);
      }
    }

    while (idx < scaled.length) {
      var side = Math.min(cur.w, cur.h);
      var row = [scaled[idx]];
      idx += 1;
      while (idx < scaled.length) {
        var next = scaled[idx];
        if (worstRatio(row.concat([next]), side) <= worstRatio(row, side)) {
          row.push(next);
          idx += 1;
        } else {
          break;
        }
      }
      layoutRow(row);
    }
    return out;
  }

  function resolveDistrictKey(filePath, topCounts) {
    var parts = filePath.split('/');
    if (parts.length === 1) { return 'root'; }
    var top = parts[0];
    // 如果某个顶级目录下有二级子目录，且顶级目录文件较多（或整个仓库顶级目录很少），按两级拆分更有城市层次
    if (parts.length >= 3 && (topCounts[top] >= 10 || Object.keys(topCounts).length <= 3)) {
      return top + '/' + parts[1];
    }
    return top;
  }

  function buildCity(repoData, options) {
    var opts = options || {};
    var scaleMode = opts.scaleMode || 'code'; // 'code' | 'log'
    var classify = global.RepoCityPresets.classifyFile;

    var rawFiles = Array.isArray(repoData.files) ? repoData.files : [];
    var totalFileCount = rawFiles.length;

    // 1. 分类并计算指标
    var enriched = [];
    var totalBytes = 0;
    var langTotals = Object.create(null);

    for (var i = 0; i < rawFiles.length; i++) {
      var f = rawFiles[i];
      var size = Math.max(40, Number(f.size) || 200);
      var info = classify(f.path, size);
      totalBytes += size;

      if (!langTotals[info.lang]) {
        langTotals[info.lang] = { lang: info.lang, color: info.color, bytes: 0, count: 0 };
      }
      langTotals[info.lang].bytes += size;
      langTotals[info.lang].count += 1;

      var priorityScore = Math.log1p(size) * (info.weight || 1);
      enriched.push({
        id: 'b_' + i,
        path: f.path,
        name: f.path.split('/').pop() || f.path,
        size: size,
        lang: info.lang,
        color: info.color,
        weight: info.weight,
        archetype: info.archetype,
        isText: info.isText,
        estLines: info.estLines,
        priority: priorityScore,
        seed: hashStr(f.path)
      });
    }

    // 超大仓库精选最具架构代表性的前 MAX_BUILDINGS 栋建筑，确保 60fps
    var trimmed = false;
    var activeFiles = enriched;
    if (enriched.length > MAX_BUILDINGS) {
      trimmed = true;
      activeFiles = enriched.slice().sort(function (a, b) {
        return b.priority - a.priority;
      }).slice(0, MAX_BUILDINGS);
    }

    // 2. 统计顶级目录规模，构建街区分组
    var topCounts = Object.create(null);
    for (var t = 0; t < activeFiles.length; t++) {
      var segs = activeFiles[t].path.split('/');
      var topDir = segs.length > 1 ? segs[0] : 'root';
      topCounts[topDir] = (topCounts[topDir] || 0) + 1;
    }

    var districtMap = Object.create(null);
    for (var j = 0; j < activeFiles.length; j++) {
      var item = activeFiles[j];
      var dKey = resolveDistrictKey(item.path, topCounts);
      item.district = dKey;
      if (!districtMap[dKey]) {
        districtMap[dKey] = {
          name: dKey,
          label: dKey === 'root' ? 'ROOT /' : dKey.toUpperCase() + '/',
          files: [],
          totalBytes: 0,
          areaWeight: 0
        };
      }
      districtMap[dKey].files.push(item);
      districtMap[dKey].totalBytes += item.size;
      // 单栋占地权重使用柔和的幂次，避免大文件吞噬小文件空间
      var footWeight = 1.0 + Math.pow(Math.log1p(item.size / 256), 1.25) * 0.65;
      item.areaWeight = footWeight;
      districtMap[dKey].areaWeight += footWeight;
    }

    var districtList = Object.keys(districtMap).map(function (k) {
      var d = districtMap[k];
      // 给小街区适度下限权重，避免被压扁
      d.areaWeight = Math.max(d.areaWeight, 3.2);
      return d;
    });

    // 3. 外层 Treemap 划分城区地块
    var outerPad = 3.2;
    var cityRect = {
      x: outerPad,
      y: outerPad,
      w: CITY_SIZE - outerPad * 2,
      h: CITY_SIZE - outerPad * 2
    };
    var districtBoxes = squarify(districtList, cityRect);

    // 4. 高度归一化基准
    var rawScores = activeFiles.map(function (f) {
      var lg = Math.log1p(f.size / 90);
      return scaleMode === 'log' ? lg : lg * f.weight;
    });
    var minScore = Infinity;
    var maxScore = 0.001;
    for (var s = 0; s < rawScores.length; s++) {
      if (rawScores[s] < minScore) { minScore = rawScores[s]; }
      if (rawScores[s] > maxScore) { maxScore = rawScores[s]; }
    }
    var scoreSpan = Math.max(0.5, maxScore - minScore);

    var scoreMap = Object.create(null);
    for (var sm = 0; sm < activeFiles.length; sm++) {
      scoreMap[activeFiles[sm].id] = rawScores[sm];
    }

    // 5. 生成街区底盘 & 每栋建筑的精确三维坐标
    var districts = [];
    var buildings = [];
    var streetGap = districtList.length > 1 ? 1.55 : 0.8;

    for (var dIdx = 0; dIdx < districtBoxes.length; dIdx++) {
      var db = districtBoxes[dIdx];
      var dObj = db.item;

      // 留出主干道缝隙
      var dx = db.x + streetGap * 0.5;
      var dy = db.y + streetGap * 0.5;
      var dw = Math.max(2, db.w - streetGap);
      var dh = Math.max(2, db.h - streetGap);

      // 街区主导色
      var domLang = getDominantLang(dObj.files);

      var districtNode = {
        id: 'd_' + dIdx,
        name: dObj.name,
        label: dObj.label,
        x: dx,
        y: dy,
        w: dw,
        d: dh,
        fileCount: dObj.files.length,
        totalBytes: dObj.totalBytes,
        accent: domLang.color,
        buildings: []
      };
      districts.push(districtNode);

      // 街区内部人行道内边距
      var innerPad = Math.min(1.35, Math.min(dw, dh) * 0.12);
      var innerRect = {
        x: dx + innerPad,
        y: dy + innerPad,
        w: Math.max(1, dw - innerPad * 2),
        h: Math.max(1, dh - innerPad * 2)
      };

      var lotBoxes = squarify(dObj.files, innerRect);

      for (var bIdx = 0; bIdx < lotBoxes.length; bIdx++) {
        var lb = lotBoxes[bIdx];
        var bf = lb.item;

        var alley = Math.min(0.68, Math.min(lb.w, lb.h) * 0.16);
        var bw = Math.max(0.75, lb.w - alley * 2);
        var bd = Math.max(0.75, lb.h - alley * 2);

        // 限制最大纵横比（避免出现怪异细长薄片楼）
        var maxAspect = 1.75;
        if (bw > bd * maxAspect) { bw = bd * maxAspect; }
        else if (bd > bw * maxAspect) { bd = bw * maxAspect; }

        // 适度限制单栋楼最大占地（小仓库时建筑更精致像独立摩天楼，而非巨无霸砖头）
        var maxFoot = activeFiles.length <= 24 ? 11.5 : (activeFiles.length <= 50 ? 9.5 : 8.2);
        if (bw > maxFoot) { bw = maxFoot; }
        if (bd > maxFoot) { bd = maxFoot; }

        var bx = lb.x + (lb.w - bw) * 0.5;
        var by = lb.y + (lb.h - bd) * 0.5;

        var norm = (scoreMap[bf.id] - minScore) / scoreSpan; // 0..1
        // 富有建筑层次的非线性拉伸，让核心巨型模块高耸入云、辅模块错落有致
        var curved = Math.pow(Math.max(0, norm), 1.82);
        var hMin = 0.85;
        var hMax = 19.2;
        var bh = hMin + curved * (hMax - hMin);

        // 不同建筑原型微调体量比例
        if (bf.archetype === 'pavilion') { bh = Math.min(bh, 3.2); }
        else if (bf.archetype === 'datacenter') { bh = Math.min(bh, 4.6); }
        else if (bf.archetype === 'archive') { bh = Math.min(bh, 6.4); }

        // 距城市中心的距离，用于开场波浪生长动画延迟
        var cx = bx + bw * 0.5;
        var cy = by + bd * 0.5;
        var distFromCenter = Math.hypot(cx - CITY_SIZE * 0.5, cy - CITY_SIZE * 0.5) / (CITY_SIZE * 0.72);

        var building = {
          id: bf.id,
          path: bf.path,
          name: bf.name,
          district: dObj.name,
          districtLabel: dObj.label,
          size: bf.size,
          share: totalBytes > 0 ? (bf.size / totalBytes) : 0,
          lang: bf.lang,
          color: bf.color,
          archetype: bf.archetype,
          isText: bf.isText,
          estLines: bf.estLines,
          seed: bf.seed,
          heat: norm,
          x: bx,
          y: by,
          w: bw,
          d: bd,
          h: bh,
          cx: cx,
          cy: cy,
          growDelay: distFromCenter * 0.42
        };

        buildings.push(building);
        districtNode.buildings.push(building);
      }
    }

    // 6. 提取城市语言统计（按文件数与字节数排序）
    var languages = Object.keys(langTotals).map(function (k) {
      var entry = langTotals[k];
      return {
        lang: entry.lang,
        color: entry.color,
        bytes: entry.bytes,
        count: entry.count,
        ratio: totalBytes > 0 ? entry.bytes / totalBytes : 0
      };
    }).sort(function (a, b) { return b.bytes - a.bytes; });

    // 7. 沿城区道路边缘自动生成发光数据车流轨道
    var traffic = generateTraffic(districts);

    return {
      citySize: CITY_SIZE,
      repo: repoData,
      totalFileCount: totalFileCount,
      shownCount: buildings.length,
      trimmed: trimmed,
      totalBytes: totalBytes,
      districts: districts,
      buildings: buildings,
      languages: languages,
      traffic: traffic
    };
  }

  function getDominantLang(files) {
    var tally = Object.create(null);
    var best = { lang: 'Other', color: '#ff4f00', bytes: -1 };
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      tally[f.lang] = (tally[f.lang] || 0) + f.size;
      if (tally[f.lang] > best.bytes) {
        best = { lang: f.lang, color: f.color, bytes: tally[f.lang] };
      }
    }
    return best;
  }

  function generateTraffic(districts) {
    var segments = [];
    // 外环大道
    var m = 1.9;
    var s = CITY_SIZE - m;
    segments.push({ x1: m, y1: m, x2: s, y2: m });
    segments.push({ x1: s, y1: m, x2: s, y2: s });
    segments.push({ x1: s, y1: s, x2: m, y2: s });
    segments.push({ x1: m, y1: s, x2: m, y2: m });

    // 街区内部道路中线
    for (var i = 0; i < districts.length; i++) {
      var d = districts[i];
      var pad = 0.72;
      if (d.w > 10) {
        segments.push({ x1: d.x, y1: d.y - pad, x2: d.x + d.w, y2: d.y - pad });
      }
      if (d.d > 10) {
        segments.push({ x1: d.x - pad, y1: d.y, x2: d.x - pad, y2: d.y + d.d });
      }
    }

    var particles = [];
    var count = Math.min(34, Math.max(14, segments.length * 2));
    for (var p = 0; p < count; p++) {
      var seg = segments[p % segments.length];
      var rev = p % 2 === 1;
      particles.push({
        x1: rev ? seg.x2 : seg.x1,
        y1: rev ? seg.y2 : seg.y1,
        x2: rev ? seg.x1 : seg.x2,
        y2: rev ? seg.y1 : seg.y2,
        t: (p * 0.273) % 1,
        speed: 0.08 + ((p * 37) % 10) * 0.014,
        hot: p % 4 === 0
      });
    }
    return particles;
  }

  global.RepoCityLayout = {
    CITY_SIZE: CITY_SIZE,
    MAX_BUILDINGS: MAX_BUILDINGS,
    buildCity: buildCity
  };
})(window);
