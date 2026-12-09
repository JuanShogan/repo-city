/* ═══════════════════════════════════════════════════════════
   REPO CITY · GitHub API 测绘加载器 + 本地文件夹扫描引擎
   - 支持 owner/repo 与完整 github.com URL 解析
   - 15 分钟 localStorage 缓存，减少 API 消耗
   - 可选本地 Personal Access Token，提升限额至 5,000 次/小时
   - 本地目录扫描与拖拽（纯浏览器 FileReader，0 字节上传云端）
   ═══════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  var TOKEN_KEY = 'repocity_gh_token_v1';
  var CACHE_PREFIX = 'repocity_cache_v1_';
  var CACHE_TTL = 15 * 60 * 1000;

  var IGNORE_SEGMENTS = {
    '.git': true, 'node_modules': true, '.venv': true, 'venv': true,
    '__pycache__': true, '.pytest_cache': true, '.next': true, '.nuxt': true,
    'dist': false, 'build': false, '.idea': true, '.vscode': true, '.DS_Store': true
  };

  function getToken() {
    try { return (localStorage.getItem(TOKEN_KEY) || '').trim(); } catch (_) { return ''; }
  }

  function setToken(val) {
    var clean = String(val || '').trim();
    try {
      if (clean) { localStorage.setItem(TOKEN_KEY, clean); }
      else { localStorage.removeItem(TOKEN_KEY); }
    } catch (_) {}
    return clean;
  }

  function parseRepoInput(raw) {
    var s = String(raw || '').trim();
    if (!s) { return null; }
    // 支持 https://github.com/owner/repo(/tree/branch) 或 github.com/owner/repo
    var urlMatch = s.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i);
    if (urlMatch) {
      return {
        owner: urlMatch[1],
        repo: urlMatch[2].replace(/\.git$/i, '')
      };
    }
    var simple = s.replace(/^\/+|\/+$/g, '').split('/');
    if (simple.length === 2 && simple[0] && simple[1]) {
      return {
        owner: simple[0],
        repo: simple[1].replace(/\.git$/i, '')
      };
    }
    return null;
  }

  function buildHeaders() {
    var h = { Accept: 'application/vnd.github+json' };
    var tok = getToken();
    if (tok) { h.Authorization = 'Bearer ' + tok; }
    return h;
  }

  function readCache(fullName) {
    try {
      var raw = localStorage.getItem(CACHE_PREFIX + fullName.toLowerCase());
      if (!raw) { return null; }
      var obj = JSON.parse(raw);
      if (obj && obj.savedAt && (Date.now() - obj.savedAt < CACHE_TTL)) {
        return obj.data;
      }
    } catch (_) {}
    return null;
  }

  function writeCache(fullName, data) {
    try {
      // 超大树不写入 localStorage 避免撑爆配额
      if (data.files && data.files.length <= 1600) {
        localStorage.setItem(CACHE_PREFIX + fullName.toLowerCase(), JSON.stringify({
          savedAt: Date.now(),
          data: data
        }));
      }
    } catch (_) {}
  }

  function fetchGithubRepo(owner, repo, options) {
    var opts = options || {};
    var fullName = owner + '/' + repo;

    if (!opts.bypassCache) {
      var cached = readCache(fullName);
      if (cached) {
        return Promise.resolve({
          source: 'cached',
          repoData: cached
        });
      }
    }

    var headers = buildHeaders();
    var metaUrl = 'https://api.github.com/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repo);

    return fetch(metaUrl, { headers: headers }).then(function (resp) {
      if (resp.status === 403 || resp.status === 429) {
        var err = new Error('RATE_LIMIT');
        err.code = 'RATE_LIMIT';
        throw err;
      }
      if (resp.status === 404) {
        var e404 = new Error('NOT_FOUND');
        e404.code = 'NOT_FOUND';
        throw e404;
      }
      if (!resp.ok) {
        var eHttp = new Error('HTTP ' + resp.status);
        eHttp.code = 'HTTP';
        throw eHttp;
      }
      return resp.json();
    }).then(function (meta) {
      var branch = meta.default_branch || 'main';
      var treeUrl = 'https://api.github.com/repos/' +
        encodeURIComponent(meta.owner.login) + '/' +
        encodeURIComponent(meta.name) + '/git/trees/' +
        encodeURIComponent(branch) + '?recursive=1';

      return fetch(treeUrl, { headers: headers }).then(function (tResp) {
        if (tResp.status === 403 || tResp.status === 429) {
          var err = new Error('RATE_LIMIT');
          err.code = 'RATE_LIMIT';
          throw err;
        }
        if (!tResp.ok) {
          var eHttp = new Error('TREE HTTP ' + tResp.status);
          eHttp.code = 'HTTP';
          throw eHttp;
        }
        return tResp.json();
      }).then(function (treeJson) {
        var rawTree = Array.isArray(treeJson.tree) ? treeJson.tree : [];
        var files = [];
        for (var i = 0; i < rawTree.length; i++) {
          var item = rawTree[i];
          if (item.type !== 'blob' || !item.path) { continue; }
          if (shouldIgnorePath(item.path)) { continue; }
          files.push({
            path: item.path,
            size: typeof item.size === 'number' ? item.size : 600
          });
        }
        var data = {
          owner: meta.owner.login,
          repo: meta.name,
          fullName: meta.full_name,
          branch: branch,
          stars: meta.stargazers_count || 0,
          description: meta.description || '',
          url: meta.html_url || ('https://github.com/' + meta.full_name),
          truncated: Boolean(treeJson.truncated),
          files: files
        };
        writeCache(fullName, data);
        return { source: 'live', repoData: data };
      });
    });
  }

  function shouldIgnorePath(path) {
    var parts = String(path).replace(/\\/g, '/').split('/');
    for (var i = 0; i < parts.length; i++) {
      if (IGNORE_SEGMENTS[parts[i]]) { return true; }
    }
    return false;
  }

  // 在线拉取某个文件的文本源码前 90 行（优先 raw.githubusercontent.com，有 Token 时走 Contents API）
  function fetchFilePreview(repoData, filePath) {
    if (!repoData || !filePath) { return Promise.reject(new Error('Missing file')); }

    // 本地文件夹模式直接用 FileReader 零网络读取
    if (repoData.localFileMap && repoData.localFileMap[filePath]) {
      return readLocalFileSnippet(repoData.localFileMap[filePath]);
    }

    var owner = repoData.owner;
    var repo = repoData.repo;
    var branch = repoData.branch || 'main';
    var encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
    var tok = getToken();

    if (tok) {
      var apiUrl = 'https://api.github.com/repos/' + encodeURIComponent(owner) + '/' +
        encodeURIComponent(repo) + '/contents/' + encodedPath + '?ref=' + encodeURIComponent(branch);
      return fetch(apiUrl, {
        headers: {
          Accept: 'application/vnd.github.raw+json',
          Authorization: 'Bearer ' + tok
        }
      }).then(function (r) {
        if (!r.ok) { throw new Error('HTTP ' + r.status); }
        return r.text();
      }).then(trimSnippet);
    }

    var rawUrl = 'https://raw.githubusercontent.com/' + encodeURIComponent(owner) + '/' +
      encodeURIComponent(repo) + '/' + encodeURIComponent(branch) + '/' + encodedPath;
    return fetch(rawUrl).then(function (r) {
      if (!r.ok) { throw new Error('HTTP ' + r.status); }
      return r.text();
    }).then(trimSnippet);
  }

  function trimSnippet(text) {
    var lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
    var maxLines = 90;
    var sliced = lines.slice(0, maxLines);
    var numbered = sliced.map(function (ln, idx) {
      var num = String(idx + 1).padStart(3, ' ');
      return num + ' │ ' + ln;
    }).join('\n');
    if (lines.length > maxLines) {
      numbered += '\n    ⋮ (' + (lines.length - maxLines) + ' more lines…)';
    }
    return numbered;
  }

  function readLocalFileSnippet(fileObj) {
    return new Promise(function (resolve, reject) {
      var slice = fileObj.slice(0, 28000);
      var reader = new FileReader();
      reader.onload = function () { resolve(trimSnippet(reader.result)); };
      reader.onerror = function () { reject(new Error('Read failed')); };
      reader.readAsText(slice);
    });
  }

  // 解析 <input type="file" webkitdirectory> 返回的 FileList
  function buildFromFileList(fileList) {
    var arr = Array.prototype.slice.call(fileList || []);
    if (!arr.length) { return null; }

    var rootName = 'local-workspace';
    var firstRel = arr[0].webkitRelativePath || arr[0].name;
    if (firstRel && firstRel.indexOf('/') !== -1) {
      rootName = firstRel.split('/')[0];
    }

    var files = [];
    var localFileMap = Object.create(null);

    for (var i = 0; i < arr.length; i++) {
      var f = arr[i];
      var rel = (f.webkitRelativePath || f.name).replace(/\\/g, '/');
      if (rel.indexOf(rootName + '/') === 0) {
        rel = rel.slice(rootName.length + 1);
      }
      if (!rel || shouldIgnorePath(rel)) { continue; }
      files.push({ path: rel, size: f.size || 200 });
      localFileMap[rel] = f;
    }

    if (!files.length) { return null; }
    return {
      owner: 'local',
      repo: rootName,
      fullName: 'local/' + rootName,
      branch: 'workspace',
      stars: null,
      description: '本地代码目录实时测绘（浏览器离线解析 · 0 字节上传云端）',
      url: '',
      isLocal: true,
      localFileMap: localFileMap,
      files: files
    };
  }

  // 递归遍历拖入的文件夹 (DataTransferItemList)
  function scanDroppedItems(items) {
    var entries = [];
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (item.webkitGetAsEntry) {
        var entry = item.webkitGetAsEntry();
        if (entry) { entries.push(entry); }
      }
    }
    if (!entries.length) { return Promise.resolve(null); }

    var rootName = entries.length === 1 && entries[0].isDirectory ? entries[0].name : 'dropped-folder';
    var files = [];
    var localFileMap = Object.create(null);
    var MAX_SCAN = 2500;

    function walkEntry(entry, prefix) {
      if (files.length >= MAX_SCAN) { return Promise.resolve(); }
      if (IGNORE_SEGMENTS[entry.name]) { return Promise.resolve(); }

      if (entry.isFile) {
        return new Promise(function (resolve) {
          entry.file(function (fileObj) {
            var rel = prefix ? (prefix + '/' + entry.name) : entry.name;
            if (!shouldIgnorePath(rel)) {
              files.push({ path: rel, size: fileObj.size || 200 });
              localFileMap[rel] = fileObj;
            }
            resolve();
          }, function () { resolve(); });
        });
      }

      if (entry.isDirectory) {
        var nextPrefix = prefix ? (prefix + '/' + entry.name) : entry.name;
        // 若最外层就是单个根目录，去掉多余前缀
        if (entries.length === 1 && prefix === '' && entry.name === rootName) {
          nextPrefix = '';
        }
        var reader = entry.createReader();
        return readAllEntries(reader).then(function (children) {
          return children.reduce(function (p, child) {
            return p.then(function () { return walkEntry(child, nextPrefix); });
          }, Promise.resolve());
        });
      }
      return Promise.resolve();
    }

    function readAllEntries(reader) {
      return new Promise(function (resolve) {
        var acc = [];
        function step() {
          reader.readEntries(function (batch) {
            if (!batch || !batch.length) { resolve(acc); return; }
            acc = acc.concat(Array.prototype.slice.call(batch));
            if (acc.length > MAX_SCAN) { resolve(acc); return; }
            step();
          }, function () { resolve(acc); });
        }
        step();
      });
    }

    return entries.reduce(function (p, e) {
      return p.then(function () { return walkEntry(e, ''); });
    }, Promise.resolve()).then(function () {
      if (!files.length) { return null; }
      return {
        owner: 'local',
        repo: rootName,
        fullName: 'local/' + rootName,
        branch: 'workspace',
        stars: null,
        description: '本地拖入目录实时测绘（浏览器离线解析 · 0 字节上传云端）',
        url: '',
        isLocal: true,
        localFileMap: localFileMap,
        files: files
      };
    });
  }

  global.RepoCityLoader = {
    getToken: getToken,
    setToken: setToken,
    parseRepoInput: parseRepoInput,
    fetchGithubRepo: fetchGithubRepo,
    fetchFilePreview: fetchFilePreview,
    buildFromFileList: buildFromFileList,
    scanDroppedItems: scanDroppedItems
  };
})(window);
