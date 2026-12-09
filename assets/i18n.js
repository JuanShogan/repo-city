/* ═══════════════════════════════════════════════════════════
   REPO CITY · 中英双语引擎（零依赖原生 JS）
   ═══════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  var STORAGE_KEY = 'repocity_lang_v1';

  var DICT = {
    'zh-CN': {
      'meta.title': 'REPO CITY · 代码微缩城市测绘仪 — SHOGAN LAB',
      'top.repoPlaceholder': 'owner/repo 或粘贴 GitHub 链接…',
      'top.build': '测绘建城',
      'top.local': '本地目录',
      'top.localTip': '选择本地代码目录，零上传浏览器直出 3D 城市',
      'top.search': '寻楼',
      'top.searchTip': '搜索建筑与文件 (Ctrl+K 或 /)',
      'top.sound': '音效',
      'top.soundTip': '切换机械触感微音',
      'top.tokenTip': '配置可选 GitHub Token 解除匿名限流',
      'top.export': '海报',
      'top.exportTip': '导出 2× 精密建筑测绘海报 PNG',
      'top.shareTip': '复制当前城市分享链接',

      'theme.carbon': '曜石信号橙',
      'theme.braun': '博朗暖灰',
      'theme.oscillo': '示波器绿',

      'preset.label': '快捷预设',
      'preset.hyperion': 'Hyperion 大都会 (99 楼)',
      'preset.live': '在线热仓',

      'drop.title': '松开鼠标 · 扫描本地代码目录',
      'drop.sub': '全部解析在浏览器本地完成，0 字节上传云端',

      'stat.buildings': '建筑 / 文件',
      'stat.districts': '目录街区',
      'stat.volume': '代码总量',
      'stat.stars': 'Stars',

      'legend.title': '语言滤镜',
      'legend.clear': '显示全部',

      'mode.solid': '实体',
      'mode.blueprint': '蓝图',
      'mode.heatmap': '热力',

      'scale.code': '代码优先',
      'scale.codeTip': '代码文件权重更高，突出核心架构',
      'scale.log': '纯体积',
      'scale.logTip': '纯按文件字节大小对数缩放',

      'cam.orbit': '巡航',
      'cam.reset': '居中',

      'hint.drag': '左键平移',
      'hint.orbit': '右键/Shift 环绕',
      'hint.wheel': '滚轮缩放',
      'hint.click': '点击建筑检视源码',

      'arch.tower': 'TOWER // 代码摩天楼',
      'arch.stepped': 'STEPPED // 界面退台楼',
      'arch.antenna': 'RELAY // 测试与脚本信号塔',
      'arch.datacenter': 'DATA // 配置数据机房',
      'arch.archive': 'ARCHIVE // 文档档案楼',
      'arch.pavilion': 'PAVILION // 媒体资源展馆',

      'archShort.tower': '摩天楼',
      'archShort.stepped': '退台楼',
      'archShort.antenna': '信号塔',
      'archShort.datacenter': '数据机房',
      'archShort.archive': '档案楼',
      'archShort.pavilion': '展馆',

      'insp.lang': '语言类型',
      'insp.size': '文件体积',
      'insp.lines': '估算行数',
      'insp.share': '仓库占比',
      'insp.district': '同街区建筑',
      'insp.preview': '源码片段预览',
      'insp.fetchCode': '拉取源码',
      'insp.openGh': '在 GitHub 查看此文件 ↗',
      'insp.openLocal': '本地扫描文件（零上传）',
      'insp.openDemo': '示范大都会 · 查看 @JuanShogan ↗',
      'insp.copyPath': '复制路径',
      'insp.codeIdle': '// 点击右上角「拉取源码」在线预览前 90 行代码',
      'insp.codeLoading': '// 正在从 GitHub 拉取文件源码…',
      'insp.codeBinary': '// 此建筑属于二进制媒体或非文本资源，暂不支持源码文本预览。',
      'insp.codeDemo': '// 当前建筑来自内置多语言示范都市（Hyperion Engine），用于展示大规模代码都市的街区与天际线效果。输入任意真实 GitHub 仓库或拖入本地文件夹即可直读真实源码！',
      'insp.codeSnapshot': '// 当前为离线预设快照。若需查看真实源码，请点击「拉取源码」尝试直连 GitHub。',
      'insp.codeFail': '// 源码拉取失败（可能受限于 GitHub 匿名限流或文件不存在）。可配置 Token 或改用本地目录扫描。',

      'search.placeholder': '输入文件名、路径或语言，回车自动飞镜定位…',
      'search.hint': '↑↓ 选择建筑 · Enter 飞镜聚焦 · ESC 关闭',
      'search.empty': '未找到匹配的建筑文件',

      'token.title': 'GitHub API 令牌（可选）',
      'token.desc': 'GitHub 匿名访问限额为每小时 60 次。若遇到 403 限流或想浏览私有仓库，可填入只读 Personal Access Token，将限额提升至 5,000 次/小时。令牌仅存于当前浏览器 localStorage，只会直接发往 api.github.com。',
      'token.save': '保存到本地',
      'token.clear': '清除令牌',

      'status.snapshot': '本地高精度快照',
      'status.live': 'GitHub 实时测绘',
      'status.cached': 'GitHub 缓存命中',
      'status.local': '本地目录直连（零上传）',
      'status.loading': '正在连接 GitHub 测绘 {repo}…',
      'status.scanning': '正在扫描本地目录…',
      'status.trimmed': '已精选展示核心 {shown} / {total} 栋建筑',

      'toast.soundOn': '机械触感微音已开启',
      'toast.soundOff': '机械触感微音已静音',
      'toast.theme': '已切换工业皮肤：{name}',
      'toast.lang': '界面语言已切换：简体中文',
      'toast.copiedPath': '已复制文件路径：{path}',
      'toast.copiedShare': '已复制城市分享链接',
      'toast.exported': '已导出 2× 高清建筑测绘海报 PNG',
      'toast.tokenSaved': 'GitHub Token 已保存至本地浏览器',
      'toast.tokenCleared': '已清除本地 GitHub Token',
      'toast.invalidRepo': '请输入 owner/repo 格式或完整 GitHub 仓库链接',
      'toast.rateLimit': 'GitHub 匿名 API 已达限流，可点击右上角 API 填入 Token 或拖入本地目录',
      'toast.fallbackSnapshot': 'GitHub 接口受限，已自动加载 {repo} 本地高精度快照',
      'toast.notFound': '未找到仓库 {repo}（或为私有仓库需配置 Token）',
      'toast.netErr': '网络请求失败：{msg}',
      'toast.localLoaded': '本地目录建城完成：{count} 栋建筑 · 零云端上传',
      'toast.localEmpty': '未在所选目录中找到可识别的文件'
    },

    'en': {
      'meta.title': 'REPO CITY · Isometric Code Metropolis — SHOGAN LAB',
      'top.repoPlaceholder': 'owner/repo or paste GitHub URL…',
      'top.build': 'Survey',
      'top.local': 'Local Dir',
      'top.localTip': 'Scan a local folder directly in browser (zero upload)',
      'top.search': 'Find',
      'top.searchTip': 'Search buildings & files (Ctrl+K or /)',
      'top.sound': 'Audio',
      'top.soundTip': 'Toggle tactile mechanical Web Audio',
      'top.tokenTip': 'Optional GitHub Token to bypass 60/hr rate limit',
      'top.export': 'Poster',
      'top.exportTip': 'Export 2× high-res architectural survey poster PNG',
      'top.shareTip': 'Copy shareable city URL',

      'theme.carbon': 'Carbon Signal',
      'theme.braun': 'Braun Warm Grey',
      'theme.oscillo': 'Oscillo Green',

      'preset.label': 'Presets',
      'preset.hyperion': 'Hyperion Metro (99)',
      'preset.live': 'Live GitHub',

      'drop.title': 'Drop folder to survey locally',
      'drop.sub': 'Parsed 100% inside your browser — 0 bytes uploaded',

      'stat.buildings': 'Buildings',
      'stat.districts': 'Districts',
      'stat.volume': 'Code Mass',
      'stat.stars': 'Stars',

      'legend.title': 'Language Filter',
      'legend.clear': 'Show All',

      'mode.solid': 'Solid',
      'mode.blueprint': 'Blueprint',
      'mode.heatmap': 'Heatmap',

      'scale.code': 'Code First',
      'scale.codeTip': 'Weight source code higher to highlight architecture',
      'scale.log': 'Raw Size',
      'scale.logTip': 'Scale purely by logarithmic file byte size',

      'cam.orbit': 'Orbit',
      'cam.reset': 'Reset',

      'hint.drag': 'Drag to pan',
      'hint.orbit': 'Right-drag / Shift orbit',
      'hint.wheel': 'Scroll zoom',
      'hint.click': 'Click tower to inspect',

      'arch.tower': 'TOWER // Core Code Skyscraper',
      'arch.stepped': 'STEPPED // UI & Style Terrace',
      'arch.antenna': 'RELAY // Test & Script Mast',
      'arch.datacenter': 'DATA // Config Substation',
      'arch.archive': 'ARCHIVE // Docs & Spec Hall',
      'arch.pavilion': 'PAVILION // Media Asset Hall',

      'archShort.tower': 'Tower',
      'archShort.stepped': 'Terrace',
      'archShort.antenna': 'Relay',
      'archShort.datacenter': 'Data Hub',
      'archShort.archive': 'Archive',
      'archShort.pavilion': 'Pavilion',

      'insp.lang': 'Language',
      'insp.size': 'File Size',
      'insp.lines': 'Est. Lines',
      'insp.share': 'Repo Share',
      'insp.district': 'District Neighbors',
      'insp.preview': 'Source Snippet',
      'insp.fetchCode': 'Fetch Source',
      'insp.openGh': 'Open file on GitHub ↗',
      'insp.openLocal': 'Local Folder File (Offline)',
      'insp.openDemo': 'Demo Metropolis · @JuanShogan ↗',
      'insp.copyPath': 'Copy Path',
      'insp.codeIdle': '// Click "Fetch Source" to preview the first 90 lines.',
      'insp.codeLoading': '// Fetching source snippet from GitHub…',
      'insp.codeBinary': '// Binary or media asset — text preview unavailable.',
      'insp.codeDemo': '// This tower belongs to the built-in Hyperion Engine demo city showcasing multi-language district architecture. Enter any real GitHub repo or drop a local folder to inspect live source code!',
      'insp.codeSnapshot': '// Loaded from built-in snapshot. Click "Fetch Source" to pull live from GitHub.',
      'insp.codeFail': '// Could not fetch source (rate limit or unavailable). Try adding a Token or scanning locally.',

      'search.placeholder': 'Type filename, path, or language — Enter to fly camera…',
      'search.hint': '↑↓ Select · Enter Fly To · ESC Close',
      'search.empty': 'No matching buildings found',

      'token.title': 'GitHub API Token (Optional)',
      'token.desc': 'Anonymous GitHub API requests are capped at 60/hour. Add a read-only Personal Access Token to raise the limit to 5,000/hour or inspect private repos. Stored only in localStorage and sent directly to api.github.com.',
      'token.save': 'Save Locally',
      'token.clear': 'Clear Token',

      'status.snapshot': 'Offline Snapshot',
      'status.live': 'Live GitHub Survey',
      'status.cached': 'GitHub Cache Hit',
      'status.local': 'Local Folder (Zero Upload)',
      'status.loading': 'Surveying {repo} on GitHub…',
      'status.scanning': 'Scanning local directory…',
      'status.trimmed': 'Showing top {shown} / {total} core buildings',

      'toast.soundOn': 'Mechanical tactile audio enabled',
      'toast.soundOff': 'Mechanical audio muted',
      'toast.theme': 'Industrial chassis: {name}',
      'toast.lang': 'Language switched: English',
      'toast.copiedPath': 'Copied path: {path}',
      'toast.copiedShare': 'Shareable city link copied',
      'toast.exported': 'Exported 2× architectural survey poster PNG',
      'toast.tokenSaved': 'GitHub Token saved to browser storage',
      'toast.tokenCleared': 'GitHub Token cleared',
      'toast.invalidRepo': 'Enter owner/repo or a full GitHub repository URL',
      'toast.rateLimit': 'GitHub rate limit reached. Add an API token or drop a local folder.',
      'toast.fallbackSnapshot': 'GitHub rate-limited — loaded built-in snapshot for {repo}',
      'toast.notFound': 'Repository {repo} not found (or private)',
      'toast.netErr': 'Network error: {msg}',
      'toast.localLoaded': 'Local city built: {count} buildings · 0 bytes uploaded',
      'toast.localEmpty': 'No supported files found in the selected folder'
    }
  };

  var currentLang = 'zh-CN';
  var listeners = [];

  function detectLang() {
    try {
      var params = new URLSearchParams(global.location.search);
      var q = params.get('lang');
      if (q && (q === 'en' || q === 'zh-CN')) { return q; }
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved && DICT[saved]) { return saved; }
    } catch (_) {}
    var nav = (navigator.language || 'zh-CN').toLowerCase();
    return nav.indexOf('zh') === 0 ? 'zh-CN' : 'en';
  }

  currentLang = detectLang();

  function t(key, vars) {
    var pack = DICT[currentLang] || DICT['zh-CN'];
    var str = pack[key] || DICT['zh-CN'][key] || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
      });
    }
    return str;
  }

  function applyDom() {
    document.documentElement.lang = currentLang;
    document.title = t('meta.title');
    var badge = document.getElementById('langBadge');
    if (badge) { badge.textContent = currentLang === 'zh-CN' ? 'ZH' : 'EN'; }

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
    });
  }

  function setLang(code) {
    if (!DICT[code]) { return currentLang; }
    currentLang = code;
    try { localStorage.setItem(STORAGE_KEY, code); } catch (_) {}
    applyDom();
    listeners.forEach(function (fn) { fn(code); });
    return code;
  }

  global.RepoCityI18n = {
    t: t,
    getLang: function () { return currentLang; },
    setLang: setLang,
    toggle: function () { return setLang(currentLang === 'zh-CN' ? 'en' : 'zh-CN'); },
    applyDom: applyDom,
    onChange: function (fn) { listeners.push(fn); }
  };
})(window);
