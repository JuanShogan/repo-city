/* ═══════════════════════════════════════════════════════════
   REPO CITY · 主交互控制器
   串联：测绘引擎、GitHub/本地扫描加载、语言筛选、建筑检视、
   在线源码预览、模糊寻楼飞镜、三皮肤切换、双语联动、海报导出与 URL 分享。
   ═══════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  var THEME_KEY = 'repocity_theme_v1';
  var THEME_META = { carbon: '#0c0d0f', braun: '#e7e5df', oscillo: '#070d0a' };

  var I18n = global.RepoCityI18n;
  var Sound = global.RepoCitySound;
  var Presets = global.RepoCityPresets;
  var Loader = global.RepoCityLoader;
  var Layout = global.RepoCityLayout;

  function t(k, v) { return I18n.t(k, v); }

  function formatBytes(bytes) {
    var b = Number(bytes) || 0;
    if (b < 1024) { return b + ' B'; }
    if (b < 1024 * 1024) { return (b / 1024).toFixed(1) + ' KB'; }
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // DOM 索引
  var canvas = document.getElementById('cityCanvas');
  var workspace = document.querySelector('.workspace');
  var viewport = document.getElementById('viewport');
  var repoForm = document.getElementById('repoForm');
  var repoInput = document.getElementById('repoInput');
  var localFolderInput = document.getElementById('localFolderInput');
  var dropOverlay = document.getElementById('dropOverlay');

  var sourceDot = document.getElementById('sourceDot');
  var sourceLabel = document.getElementById('sourceLabel');
  var loaderPill = document.getElementById('loaderPill');
  var loaderText = document.getElementById('loaderText');

  var teleSource = document.getElementById('teleSource');
  var teleBranch = document.getElementById('teleBranch');
  var teleRepoName = document.getElementById('teleRepoName');
  var teleRepoDesc = document.getElementById('teleRepoDesc');
  var statFiles = document.getElementById('statFiles');
  var statDistricts = document.getElementById('statDistricts');
  var statSize = document.getElementById('statSize');
  var statStars = document.getElementById('statStars');
  var langBar = document.getElementById('langBar');
  var legendChips = document.getElementById('legendChips');
  var legendClear = document.getElementById('legendClear');

  var hoverCard = document.getElementById('hoverCard');
  var hcDot = document.getElementById('hcDot');
  var hcName = document.getElementById('hcName');
  var hcLang = document.getElementById('hcLang');
  var hcPath = document.getElementById('hcPath');
  var hcSize = document.getElementById('hcSize');
  var hcLoc = document.getElementById('hcLoc');
  var hcType = document.getElementById('hcType');

  var inspector = document.getElementById('inspector');
  var inspClose = document.getElementById('inspClose');
  var inspArchetype = document.getElementById('inspArchetype');
  var inspTitle = document.getElementById('inspTitle');
  var inspPath = document.getElementById('inspPath');
  var inspLangDot = document.getElementById('inspLangDot');
  var inspLang = document.getElementById('inspLang');
  var inspSize = document.getElementById('inspSize');
  var inspLoc = document.getElementById('inspLoc');
  var inspShare = document.getElementById('inspShare');
  var inspDistrictName = document.getElementById('inspDistrictName');
  var inspSiblings = document.getElementById('inspSiblings');
  var loadCodeBtn = document.getElementById('loadCodeBtn');
  var inspCodeBox = document.getElementById('inspCodeBox');
  var inspOpenGithub = document.getElementById('inspOpenGithub');
  var inspCopyPath = document.getElementById('inspCopyPath');

  var searchModal = document.getElementById('searchModal');
  var searchInput = document.getElementById('searchInput');
  var searchList = document.getElementById('searchList');
  var searchCount = document.getElementById('searchCount');
  var searchTrigger = document.getElementById('searchTrigger');
  var searchClose = document.getElementById('searchClose');

  var tokenModal = document.getElementById('tokenModal');
  var tokenBtn = document.getElementById('tokenBtn');
  var tokenDot = document.getElementById('tokenDot');
  var tokenClose = document.getElementById('tokenClose');
  var tokenInput = document.getElementById('tokenInput');
  var tokenSaveBtn = document.getElementById('tokenSaveBtn');
  var tokenClearBtn = document.getElementById('tokenClearBtn');

  var soundToggle = document.getElementById('soundToggle');
  var langToggle = document.getElementById('langToggle');
  var exportBtn = document.getElementById('exportBtn');
  var shareBtn = document.getElementById('shareBtn');
  var brandReset = document.getElementById('brandReset');
  var toastEl = document.getElementById('toast');

  var rotLeftBtn = document.getElementById('rotLeftBtn');
  var rotRightBtn = document.getElementById('rotRightBtn');
  var zoomOutBtn = document.getElementById('zoomOutBtn');
  var zoomInBtn = document.getElementById('zoomInBtn');
  var autoOrbitBtn = document.getElementById('autoOrbitBtn');
  var resetCamBtn = document.getElementById('resetCamBtn');

  // 应用核心状态
  var state = {
    theme: 'carbon',
    renderMode: 'solid',
    scaleMode: 'code',
    langFilter: null,
    sourceKind: 'snapshot', // 'snapshot' | 'live' | 'cached' | 'local'
    repoData: null,
    city: null,
    selectedBuilding: null,
    searchResults: [],
    searchActiveIdx: 0
  };

  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) { return; }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2800);
  }

  function setBusy(busy, msg) {
    if (loaderPill) { loaderPill.hidden = !busy; }
    if (loaderText && msg) { loaderText.textContent = msg; }
    if (sourceDot) {
      sourceDot.classList.toggle('busy', busy);
    }
  }

  // 初始化 3D 城市渲染引擎
  var engine = new global.RepoCityEngine(canvas, {
    onHover: function (building, sx, sy, changed) {
      if (!building) {
        hoverCard.classList.remove('show');
        return;
      }
      if (changed) {
        Sound.tick();
        hcDot.style.background = building.color;
        hcName.textContent = building.name;
        hcLang.textContent = building.lang;
        hcPath.textContent = building.path;
        hcSize.textContent = formatBytes(building.size);
        hcLoc.textContent = building.estLines ? ('~' + building.estLines + ' ln') : 'BINARY';
        hcType.textContent = t('archShort.' + building.archetype);
      }
      var vw = viewport.clientWidth;
      var vh = viewport.clientHeight;
      var cardW = 240;
      var cardH = 88;
      var px = sx + 16;
      var py = sy - cardH - 12;
      if (px + cardW > vw - 12) { px = sx - cardW - 16; }
      if (py < 12) { py = sy + 18; }
      if (py + cardH > vh - 12) { py = vh - cardH - 12; }
      hoverCard.style.transform = 'translate3d(' + Math.round(px) + 'px,' + Math.round(py) + 'px,0)';
      hoverCard.classList.add('show');
    },
    onSelect: function (building) {
      if (building) {
        Sound.select();
        openInspector(building);
      } else {
        closeInspector();
      }
    }
  });

  // 监听容器尺寸变化（含检视抽屉开关）
  if ('ResizeObserver' in window) {
    new ResizeObserver(function () { engine.resize(); }).observe(viewport);
  } else {
    window.addEventListener('resize', function () { engine.resize(); });
  }

  /* ── 1. 皮肤切换 ── */
  function applyTheme(id, silent) {
    if (!THEME_META[id]) { id = 'carbon'; }
    state.theme = id;
    document.documentElement.setAttribute('data-theme', id);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) { meta.setAttribute('content', THEME_META[id]); }
    engine.setTheme(id);
    document.querySelectorAll('[data-theme-set]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-theme-set') === id);
    });
    try { localStorage.setItem(THEME_KEY, id); } catch (_) {}
    if (!silent) {
      Sound.click();
      showToast(t('toast.theme', { name: t('theme.' + id) }));
    }
  }

  document.querySelectorAll('[data-theme-set]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(btn.getAttribute('data-theme-set'), false);
    });
  });

  /* ── 2. 音效与语言 ── */
  function syncSoundBtn() {
    var on = Sound.isEnabled();
    soundToggle.classList.toggle('on', on);
    soundToggle.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  syncSoundBtn();
  soundToggle.addEventListener('click', function () {
    var on = Sound.toggle();
    syncSoundBtn();
    showToast(on ? t('toast.soundOn') : t('toast.soundOff'));
  });

  langToggle.addEventListener('click', function () {
    Sound.click();
    I18n.toggle();
    showToast(t('toast.lang'));
  });
  I18n.onChange(function () {
    updateStatusBadge();
    if (state.selectedBuilding) {
      renderInspector(state.selectedBuilding, false);
    }
  });

  /* ── 3. Token 状态 ── */
  function syncTokenDot() {
    var hasTok = Boolean(Loader.getToken());
    tokenDot.classList.toggle('active', hasTok);
  }
  syncTokenDot();

  function openTokenModal() {
    Sound.click();
    tokenInput.value = Loader.getToken();
    tokenModal.classList.add('open');
    tokenModal.setAttribute('aria-hidden', 'false');
    tokenInput.focus();
  }
  function closeTokenModal() {
    tokenModal.classList.remove('open');
    tokenModal.setAttribute('aria-hidden', 'true');
  }
  tokenBtn.addEventListener('click', openTokenModal);
  tokenClose.addEventListener('click', closeTokenModal);
  tokenModal.addEventListener('click', function (e) {
    if (e.target === tokenModal) { closeTokenModal(); }
  });
  tokenSaveBtn.addEventListener('click', function () {
    Loader.setToken(tokenInput.value);
    syncTokenDot();
    closeTokenModal();
    Sound.select();
    showToast(t('toast.tokenSaved'));
  });
  tokenClearBtn.addEventListener('click', function () {
    Loader.setToken('');
    tokenInput.value = '';
    syncTokenDot();
    closeTokenModal();
    Sound.click();
    showToast(t('toast.tokenCleared'));
  });

  /* ── 4. 建城与数据渲染 ── */
  function mountCity(repoData, sourceKind, keepCamera) {
    state.repoData = repoData;
    state.sourceKind = sourceKind;
    state.langFilter = null;
    state.selectedBuilding = null;

    var city = Layout.buildCity(repoData, { scaleMode: state.scaleMode });
    state.city = city;
    engine.setLangFilter(null);
    engine.setCity(city, keepCamera);
    closeInspector();

    // 同步输入框与预设激活态
    repoInput.value = repoData.fullName;
    syncPresetHighlight(repoData.fullName);

    // 同步遥测统计面板
    teleBranch.textContent = repoData.branch || 'main';
    teleRepoName.textContent = repoData.fullName;
    teleRepoDesc.textContent = repoData.description || '';
    statFiles.textContent = city.trimmed
      ? (city.shownCount + '/' + city.totalFileCount)
      : String(city.shownCount);
    statDistricts.textContent = String(city.districts.length);
    statSize.textContent = formatBytes(city.totalBytes);
    statStars.textContent = repoData.stars === null || repoData.stars === undefined
      ? 'LOCAL'
      : formatCount(repoData.stars);

    renderLanguageHud(city);
    updateStatusBadge();
    Sound.build();
  }

  function formatCount(n) {
    if (n >= 1000) { return (n / 1000).toFixed(1) + 'k'; }
    return String(n);
  }

  function updateStatusBadge() {
    var map = {
      snapshot: { kicker: 'OFFLINE SNAPSHOT', label: t('status.snapshot'), warn: false },
      live:     { kicker: 'GITHUB LIVE API',  label: t('status.live'),     warn: false },
      cached:   { kicker: 'GITHUB CACHED',    label: t('status.cached'),   warn: false },
      local:    { kicker: 'LOCAL DIRECTORY',  label: t('status.local'),    warn: false }
    };
    var info = map[state.sourceKind] || map.snapshot;
    teleSource.textContent = info.kicker;
    if (state.city && state.city.trimmed) {
      sourceLabel.textContent = t('status.trimmed', {
        shown: state.city.shownCount,
        total: state.city.totalFileCount
      });
    } else {
      sourceLabel.textContent = info.label;
    }
    sourceDot.classList.toggle('warn', info.warn);
  }

  function syncPresetHighlight(fullName) {
    var norm = String(fullName || '').toLowerCase();
    document.querySelectorAll('.preset-pill').forEach(function (btn) {
      var pKey = btn.getAttribute('data-preset');
      var lRepo = btn.getAttribute('data-live-repo');
      var matched = false;
      if (pKey && Presets.PRESETS[pKey]) {
        matched = Presets.PRESETS[pKey].fullName.toLowerCase() === norm;
      } else if (lRepo) {
        matched = lRepo.toLowerCase() === norm;
      }
      btn.classList.toggle('active', matched);
    });
  }

  function renderLanguageHud(city) {
    var langs = city.languages;
    langBar.innerHTML = langs.slice(0, 8).map(function (lg) {
      var pct = Math.max(2, lg.ratio * 100).toFixed(1);
      return '<i style="width:' + pct + '%;background:' + lg.color + '" title="' +
        escapeHtml(lg.lang + ' ' + Math.round(lg.ratio * 100) + '%') + '"></i>';
    }).join('');

    legendChips.innerHTML = langs.slice(0, 7).map(function (lg) {
      var pct = Math.max(1, Math.round(lg.ratio * 100));
      return (
        '<button type="button" class="lang-chip" data-lang-filter="' + escapeHtml(lg.lang) + '">' +
          '<i style="background:' + lg.color + '"></i>' +
          '<span>' + escapeHtml(lg.lang) + '</span>' +
          '<em>' + pct + '%</em>' +
        '</button>'
      );
    }).join('');

    legendClear.hidden = true;
    legendChips.querySelectorAll('.lang-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var lang = chip.getAttribute('data-lang-filter');
        setLangFilter(state.langFilter === lang ? null : lang);
      });
    });
  }

  function setLangFilter(lang) {
    Sound.click();
    state.langFilter = lang;
    engine.setLangFilter(lang);
    legendClear.hidden = !lang;
    legendChips.querySelectorAll('.lang-chip').forEach(function (chip) {
      var cLang = chip.getAttribute('data-lang-filter');
      chip.classList.toggle('active', Boolean(lang && cLang === lang));
      chip.classList.toggle('dimmed', Boolean(lang && cLang !== lang));
    });
  }
  legendClear.addEventListener('click', function () { setLangFilter(null); });

  /* ── 5. 预设加载与 GitHub 在线测绘 ── */
  function loadPreset(key) {
    var preset = Presets.PRESETS[key];
    if (!preset) { return; }
    mountCity(preset, 'snapshot', false);
  }

  function loadGithubRepository(rawInput, opts) {
    var parsed = Loader.parseRepoInput(rawInput);
    if (!parsed) {
      // 如果输入匹配本地预设 key，也允许直接打开
      var maybePreset = Presets.findPresetByRepo(rawInput);
      if (maybePreset) {
        mountCity(maybePreset, 'snapshot', false);
        return;
      }
      showToast(t('toast.invalidRepo'));
      return;
    }

    var fullName = parsed.owner + '/' + parsed.repo;
    setBusy(true, t('status.loading', { repo: fullName }));

    Loader.fetchGithubRepo(parsed.owner, parsed.repo, opts).then(function (res) {
      setBusy(false);
      mountCity(res.repoData, res.source, false);
    }).catch(function (err) {
      setBusy(false);
      // 若 GitHub 限流/离线且恰为内置预设仓库，无缝回落至本地高精度快照
      var fallback = Presets.findPresetByRepo(fullName);
      if (fallback) {
        mountCity(fallback, 'snapshot', false);
        showToast(t('toast.fallbackSnapshot', { repo: fallback.fullName }));
        return;
      }
      if (err && err.code === 'RATE_LIMIT') {
        showToast(t('toast.rateLimit'));
      } else if (err && err.code === 'NOT_FOUND') {
        showToast(t('toast.notFound', { repo: fullName }));
      } else {
        showToast(t('toast.netErr', { msg: err ? err.message : 'unknown' }));
      }
    });
  }

  repoForm.addEventListener('submit', function (e) {
    e.preventDefault();
    Sound.click();
    loadGithubRepository(repoInput.value, { bypassCache: false });
  });

  document.querySelectorAll('.preset-pill[data-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      Sound.click();
      loadPreset(btn.getAttribute('data-preset'));
    });
  });

  document.querySelectorAll('.preset-pill[data-live-repo]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      Sound.click();
      loadGithubRepository(btn.getAttribute('data-live-repo'), { bypassCache: false });
    });
  });

  /* ── 6. 本地目录选择与拖放建城 ── */
  localFolderInput.addEventListener('change', function () {
    if (!localFolderInput.files || !localFolderInput.files.length) { return; }
    setBusy(true, t('status.scanning'));
    window.setTimeout(function () {
      var data = Loader.buildFromFileList(localFolderInput.files);
      setBusy(false);
      localFolderInput.value = '';
      if (!data) {
        showToast(t('toast.localEmpty'));
        return;
      }
      mountCity(data, 'local', false);
      showToast(t('toast.localLoaded', { count: state.city.shownCount }));
    }, 30);
  });

  var dragCounter = 0;
  viewport.addEventListener('dragenter', function (e) {
    e.preventDefault();
    dragCounter += 1;
    dropOverlay.classList.add('show');
  });
  viewport.addEventListener('dragover', function (e) {
    e.preventDefault();
  });
  viewport.addEventListener('dragleave', function (e) {
    e.preventDefault();
    dragCounter = Math.max(0, dragCounter - 1);
    if (dragCounter === 0) { dropOverlay.classList.remove('show'); }
  });
  viewport.addEventListener('drop', function (e) {
    e.preventDefault();
    dragCounter = 0;
    dropOverlay.classList.remove('show');
    if (!e.dataTransfer || !e.dataTransfer.items) { return; }
    setBusy(true, t('status.scanning'));
    Loader.scanDroppedItems(e.dataTransfer.items).then(function (data) {
      setBusy(false);
      if (!data) {
        showToast(t('toast.localEmpty'));
        return;
      }
      mountCity(data, 'local', false);
      showToast(t('toast.localLoaded', { count: state.city.shownCount }));
    });
  });

  /* ── 7. 底部仪表台（渲染模式 / 高度算法 / 视角操控） ── */
  document.querySelectorAll('.dock-btn[data-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      Sound.click();
      var mode = btn.getAttribute('data-mode');
      state.renderMode = mode;
      engine.setRenderMode(mode);
      document.querySelectorAll('.dock-btn[data-mode]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
    });
  });

  document.querySelectorAll('.dock-btn[data-scale]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      Sound.click();
      var sc = btn.getAttribute('data-scale');
      if (sc === state.scaleMode) { return; }
      state.scaleMode = sc;
      document.querySelectorAll('.dock-btn[data-scale]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      if (state.repoData) {
        mountCity(state.repoData, state.sourceKind, true);
      }
    });
  });

  rotLeftBtn.addEventListener('click', function () { Sound.rotate(); engine.rotateStep(-1); });
  rotRightBtn.addEventListener('click', function () { Sound.rotate(); engine.rotateStep(1); });
  zoomOutBtn.addEventListener('click', function () { Sound.tick(); engine.zoomBy(1 / 1.24); });
  zoomInBtn.addEventListener('click', function () { Sound.tick(); engine.zoomBy(1.24); });
  resetCamBtn.addEventListener('click', function () { Sound.click(); engine.resetCamera(true); });
  brandReset.addEventListener('click', function (e) {
    e.preventDefault();
    Sound.click();
    engine.resetCamera(true);
  });

  autoOrbitBtn.addEventListener('click', function () {
    Sound.click();
    var next = !engine.autoOrbit;
    engine.setAutoOrbit(next);
    autoOrbitBtn.classList.toggle('active', next);
    autoOrbitBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
  });

  /* ── 8. 右侧建筑检视抽屉与源码预览 ── */
  function openInspector(building) {
    state.selectedBuilding = building;
    engine.setSelected(building);
    inspector.classList.add('open');
    inspector.setAttribute('aria-hidden', 'false');
    if (workspace) { workspace.classList.add('insp-open'); }
    renderInspector(building, true);
  }

  function closeInspector() {
    state.selectedBuilding = null;
    engine.setSelected(null);
    inspector.classList.remove('open');
    inspector.setAttribute('aria-hidden', 'true');
    if (workspace) { workspace.classList.remove('insp-open'); }
  }

  function renderInspector(b, resetCode) {
    inspArchetype.textContent = t('arch.' + b.archetype);
    inspTitle.textContent = b.name;
    inspPath.textContent = b.path;
    inspLangDot.style.background = b.color;
    inspLang.textContent = b.lang;
    inspSize.textContent = formatBytes(b.size);
    inspLoc.textContent = b.estLines ? ('~' + b.estLines.toLocaleString()) : 'BINARY';
    inspShare.textContent = (b.share * 100).toFixed(1) + '%';
    inspDistrictName.textContent = b.districtLabel;

    // 渲染同街区邻居文件
    var dist = state.city.districts.filter(function (d) { return d.name === b.district; })[0];
    var sibs = dist ? dist.buildings.slice().sort(function (a, c) { return c.size - a.size; }) : [];
    inspSiblings.innerHTML = sibs.slice(0, 14).map(function (s) {
      var cls = 'sibling-item' + (s.id === b.id ? ' active' : '');
      return (
        '<button type="button" class="' + cls + '" data-sib-id="' + s.id + '">' +
          '<span class="sibling-name"><i style="background:' + s.color + '"></i>' + escapeHtml(s.name) + '</span>' +
          '<span class="sibling-size">' + formatBytes(s.size) + '</span>' +
        '</button>'
      );
    }).join('');

    inspSiblings.querySelectorAll('.sibling-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-sib-id');
        var target = state.city.buildings.filter(function (x) { return x.id === id; })[0];
        if (target) {
          Sound.select();
          engine.focusBuilding(target);
          openInspector(target);
        }
      });
    });

    // GitHub 外链按钮
    var repo = state.repoData;
    if (repo && repo.isLocal) {
      inspOpenGithub.style.opacity = '0.5';
      inspOpenGithub.style.pointerEvents = 'none';
      inspOpenGithub.querySelector('span').textContent = t('insp.openLocal');
    } else if (repo && repo.isDemo) {
      inspOpenGithub.style.opacity = '1';
      inspOpenGithub.style.pointerEvents = 'auto';
      inspOpenGithub.querySelector('span').textContent = t('insp.openDemo');
      inspOpenGithub.href = repo.url || 'https://github.com/JuanShogan';
    } else if (repo) {
      inspOpenGithub.style.opacity = '1';
      inspOpenGithub.style.pointerEvents = 'auto';
      inspOpenGithub.querySelector('span').textContent = t('insp.openGh');
      var base = repo.url || ('https://github.com/' + repo.fullName);
      var enc = b.path.split('/').map(encodeURIComponent).join('/');
      inspOpenGithub.href = base + '/blob/' + encodeURIComponent(repo.branch || 'main') + '/' + enc;
    }

    if (resetCode) {
      if (!b.isText) {
        loadCodeBtn.hidden = true;
        setCodePreview(t('insp.codeBinary'), true);
      } else if (repo && repo.isDemo) {
        loadCodeBtn.hidden = true;
        setCodePreview(t('insp.codeDemo'), true);
      } else if (repo && repo.isLocal) {
        loadCodeBtn.hidden = true;
        fetchSelectedCode(b);
      } else {
        loadCodeBtn.hidden = false;
        setCodePreview(state.sourceKind === 'snapshot' ? t('insp.codeSnapshot') : t('insp.codeIdle'), true);
      }
    }
  }

  function setCodePreview(text, isNotice) {
    inspCodeBox.classList.toggle('is-notice', Boolean(isNotice));
    inspCodeBox.innerHTML = '<code>' + escapeHtml(text) + '</code>';
  }

  function fetchSelectedCode(b) {
    if (!b || !state.repoData) { return; }
    setCodePreview(t('insp.codeLoading'), true);
    Loader.fetchFilePreview(state.repoData, b.path).then(function (snippet) {
      if (state.selectedBuilding && state.selectedBuilding.id === b.id) {
        setCodePreview(snippet, false);
      }
    }).catch(function () {
      if (state.selectedBuilding && state.selectedBuilding.id === b.id) {
        setCodePreview(t('insp.codeFail'), true);
      }
    });
  }

  loadCodeBtn.addEventListener('click', function () {
    Sound.click();
    if (state.selectedBuilding) { fetchSelectedCode(state.selectedBuilding); }
  });
  inspClose.addEventListener('click', function () {
    Sound.click();
    closeInspector();
  });
  inspCopyPath.addEventListener('click', function () {
    if (!state.selectedBuilding) { return; }
    copyText(state.selectedBuilding.path, t('toast.copiedPath', { path: state.selectedBuilding.path }));
  });

  /* ── 9. 寻楼模糊搜索面板 (/ 或 Ctrl+K) ── */
  function openSearch() {
    if (!state.city) { return; }
    Sound.click();
    searchModal.classList.add('open');
    searchModal.setAttribute('aria-hidden', 'false');
    searchInput.value = '';
    updateSearchResults('');
    searchInput.focus();
  }
  function closeSearch() {
    searchModal.classList.remove('open');
    searchModal.setAttribute('aria-hidden', 'true');
  }

  function updateSearchResults(query) {
    var kw = String(query || '').trim().toLowerCase();
    var all = state.city ? state.city.buildings : [];
    var matched = !kw
      ? all.slice().sort(function (a, b) { return b.size - a.size; }).slice(0, 24)
      : all.filter(function (b) {
          return (b.path + ' ' + b.lang + ' ' + b.district).toLowerCase().indexOf(kw) !== -1;
        }).slice(0, 30);

    state.searchResults = matched;
    state.searchActiveIdx = 0;
    searchCount.textContent = matched.length + ' / ' + all.length;
    renderSearchList();
  }

  function renderSearchList() {
    if (!state.searchResults.length) {
      searchList.innerHTML = '<li class="search-empty">' + escapeHtml(t('search.empty')) + '</li>';
      return;
    }
    searchList.innerHTML = state.searchResults.map(function (b, idx) {
      var cls = 'search-item' + (idx === state.searchActiveIdx ? ' active' : '');
      return (
        '<li class="' + cls + '" role="option" data-s-idx="' + idx + '">' +
          '<div class="search-item-main">' +
            '<i style="background:' + b.color + '"></i>' +
            '<div class="search-item-text">' +
              '<strong>' + escapeHtml(b.name) + '</strong>' +
              '<span>' + escapeHtml(b.path) + '</span>' +
            '</div>' +
          '</div>' +
          '<span class="search-item-meta">' + escapeHtml(b.lang) + ' · ' + formatBytes(b.size) + '</span>' +
        '</li>'
      );
    }).join('');
  }

  function jumpToSearchResult(idx) {
    var b = state.searchResults[idx];
    if (!b) { return; }
    closeSearch();
    Sound.select();
    engine.focusBuilding(b);
    openInspector(b);
  }

  searchTrigger.addEventListener('click', openSearch);
  searchClose.addEventListener('click', closeSearch);
  searchModal.addEventListener('click', function (e) {
    if (e.target === searchModal) { closeSearch(); }
  });
  searchInput.addEventListener('input', function () { updateSearchResults(searchInput.value); });
  searchList.addEventListener('click', function (e) {
    var li = e.target.closest('.search-item[data-s-idx]');
    if (li) { jumpToSearchResult(parseInt(li.getAttribute('data-s-idx'), 10) || 0); }
  });

  /* ── 10. 导出 2× 精密测绘海报 & 分享链接 ── */
  exportBtn.addEventListener('click', function () {
    Sound.select();
    var dataUrl = engine.exportPosterPng(formatBytes);
    if (!dataUrl) { return; }
    var a = document.createElement('a');
    var slug = (state.repoData ? state.repoData.repo : 'city').replace(/[^a-zA-Z0-9_-]/g, '-');
    a.download = 'repo-city-' + slug + '.png';
    a.href = dataUrl;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast(t('toast.exported'));
  });

  shareBtn.addEventListener('click', function () {
    var url = new URL(global.location.href);
    if (state.repoData && !state.repoData.isLocal) {
      url.searchParams.set('repo', state.repoData.fullName);
    }
    url.searchParams.set('theme', state.theme);
    url.searchParams.set('mode', state.renderMode);
    copyText(url.toString(), t('toast.copiedShare'));
  });

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        Sound.select();
        showToast(okMsg);
      }).catch(function () { fallbackCopy(text, okMsg); });
    } else {
      fallbackCopy(text, okMsg);
    }
  }
  function fallbackCopy(text, okMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
    Sound.select();
    showToast(okMsg);
  }

  /* ── 11. 全局键盘快捷键 ── */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea';

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchModal.classList.contains('open')) { closeSearch(); }
      else { openSearch(); }
      return;
    }

    if (e.key === 'Escape') {
      if (searchModal.classList.contains('open')) { closeSearch(); return; }
      if (tokenModal.classList.contains('open')) { closeTokenModal(); return; }
      if (inspector.classList.contains('open')) { closeInspector(); return; }
      return;
    }

    if (searchModal.classList.contains('open')) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.searchActiveIdx = (state.searchActiveIdx + 1) % Math.max(1, state.searchResults.length);
        renderSearchList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.searchActiveIdx = (state.searchActiveIdx - 1 + state.searchResults.length) % Math.max(1, state.searchResults.length);
        renderSearchList();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        jumpToSearchResult(state.searchActiveIdx);
      }
      return;
    }

    if (typing) { return; }

    var k = e.key.toLowerCase();
    if (k === '/') { e.preventDefault(); openSearch(); }
    else if (k === 'q') { Sound.rotate(); engine.rotateStep(-1); }
    else if (k === 'e') { Sound.rotate(); engine.rotateStep(1); }
    else if (k === 'r') { Sound.click(); engine.resetCamera(true); }
    else if (k === 'o') { autoOrbitBtn.click(); }
    else if (k === '+' || k === '=') { Sound.tick(); engine.zoomBy(1.22); }
    else if (k === '-') { Sound.tick(); engine.zoomBy(1 / 1.22); }
  });

  /* ── 12. 启动初始化（读取 URL 参数与持久化皮肤） ── */
  function bootstrap() {
    I18n.applyDom();

    var params = new URLSearchParams(global.location.search);
    var initTheme = params.get('theme');
    if (!initTheme) {
      try { initTheme = localStorage.getItem(THEME_KEY); } catch (_) {}
    }
    applyTheme(initTheme || 'carbon', true);

    var initMode = params.get('mode');
    if (initMode && (initMode === 'solid' || initMode === 'blueprint' || initMode === 'heatmap')) {
      state.renderMode = initMode;
      engine.setRenderMode(initMode);
      document.querySelectorAll('.dock-btn[data-mode]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-mode') === initMode);
      });
    }

    var initRepo = params.get('repo');
    if (initRepo) {
      var presetHit = Presets.findPresetByRepo(initRepo);
      if (presetHit) {
        mountCity(presetHit, 'snapshot', false);
      } else {
        loadGithubRepository(initRepo, { bypassCache: false });
      }
    } else {
      // 默认首屏即刻渲染 Hyperion 96 楼大都会还是用户自己的 tools-showcase？
      // 默认展示用户自己的 JuanShogan/tools-showcase 真实代码城市！
      loadPreset('tools-showcase');
    }
  }

  bootstrap();
})(window);
