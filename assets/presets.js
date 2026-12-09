/* ═══════════════════════════════════════════════════════════
   REPO CITY · 语言色标系统与 4 套内置高精度城市预设
   包含：
   1. JuanShogan/tools-showcase（真实公开文件结构）
   2. JuanShogan/cn-lab-report（cn-academic-report 真实结构）
   3. JuanShogan/repo-city（本项目自身元城市）
   4. shogan-lab/hyperion-engine（96 栋多语言标志性微缩大都会）
   ═══════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  var LANG_SPEC = {
    JavaScript: { color: '#f1c40f', weight: 1.38, archetype: 'tower',      bytesPerLine: 36, text: true },
    TypeScript: { color: '#3b82f6', weight: 1.42, archetype: 'tower',      bytesPerLine: 38, text: true },
    Python:     { color: '#38bdf8', weight: 1.45, archetype: 'tower',      bytesPerLine: 34, text: true },
    Rust:       { color: '#f97316', weight: 1.50, archetype: 'tower',      bytesPerLine: 36, text: true },
    Go:         { color: '#06b6d4', weight: 1.42, archetype: 'tower',      bytesPerLine: 32, text: true },
    'C/C++':    { color: '#a855f7', weight: 1.45, archetype: 'tower',      bytesPerLine: 35, text: true },
    Java:       { color: '#ef4444', weight: 1.36, archetype: 'tower',      bytesPerLine: 40, text: true },
    Shader:     { color: '#ec4899', weight: 1.40, archetype: 'tower',      bytesPerLine: 34, text: true },
    CSS:        { color: '#8b5cf6', weight: 1.24, archetype: 'stepped',    bytesPerLine: 32, text: true },
    HTML:       { color: '#fb7185', weight: 1.26, archetype: 'stepped',    bytesPerLine: 44, text: true },
    Vue:        { color: '#10b981', weight: 1.32, archetype: 'stepped',    bytesPerLine: 38, text: true },
    Shell:      { color: '#22c55e', weight: 1.15, archetype: 'antenna',    bytesPerLine: 34, text: true },
    YAML:       { color: '#eab308', weight: 0.92, archetype: 'datacenter', bytesPerLine: 30, text: true },
    JSON:       { color: '#94a3b8', weight: 0.85, archetype: 'datacenter', bytesPerLine: 32, text: true },
    TOML:       { color: '#cbd5e1', weight: 0.88, archetype: 'datacenter', bytesPerLine: 30, text: true },
    SQL:        { color: '#14b8a6', weight: 1.22, archetype: 'datacenter', bytesPerLine: 36, text: true },
    Markdown:   { color: '#e2e8f0', weight: 0.96, archetype: 'archive',    bytesPerLine: 56, text: true },
    Config:     { color: '#64748b', weight: 0.78, archetype: 'datacenter', bytesPerLine: 34, text: true },
    Asset:      { color: '#f59e0b', weight: 0.54, archetype: 'pavilion',   bytesPerLine: 0,  text: false },
    Other:      { color: '#71717a', weight: 0.80, archetype: 'datacenter', bytesPerLine: 40, text: true }
  };

  var EXT_MAP = {
    js: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript', jsx: 'JavaScript',
    ts: 'TypeScript', tsx: 'TypeScript', mts: 'TypeScript', dts: 'TypeScript',
    py: 'Python', pyi: 'Python', ipynb: 'Python',
    rs: 'Rust',
    go: 'Go',
    c: 'C/C++', h: 'C/C++', cc: 'C/C++', cpp: 'C/C++', hpp: 'C/C++', cxx: 'C/C++',
    java: 'Java', kt: 'Java', kts: 'Java', scala: 'Java', cs: 'Java', swift: 'Java',
    glsl: 'Shader', wgsl: 'Shader', vert: 'Shader', frag: 'Shader', hlsl: 'Shader',
    css: 'CSS', scss: 'CSS', sass: 'CSS', less: 'CSS',
    html: 'HTML', htm: 'HTML', xml: 'HTML',
    vue: 'Vue', svelte: 'Vue', astro: 'Vue',
    sh: 'Shell', bash: 'Shell', zsh: 'Shell', bat: 'Shell', cmd: 'Shell', ps1: 'Shell',
    yml: 'YAML', yaml: 'YAML',
    json: 'JSON', jsonc: 'JSON', jsonl: 'JSON',
    toml: 'TOML', ini: 'TOML', cfg: 'TOML',
    sql: 'SQL',
    md: 'Markdown', mdx: 'Markdown', txt: 'Markdown', rst: 'Markdown',
    png: 'Asset', jpg: 'Asset', jpeg: 'Asset', webp: 'Asset', gif: 'Asset',
    svg: 'Asset', ico: 'Asset', bmp: 'Asset', avif: 'Asset',
    mp3: 'Asset', wav: 'Asset', ogg: 'Asset', mp4: 'Asset', webm: 'Asset',
    woff: 'Asset', woff2: 'Asset', ttf: 'Asset', otf: 'Asset', pdf: 'Asset',
    zip: 'Asset', wasm: 'Asset'
  };

  function classifyFile(filePath, size) {
    var clean = String(filePath || '').replace(/\\/g, '/');
    var name = clean.split('/').pop() || clean;
    var lower = name.toLowerCase();
    var lowerPath = clean.toLowerCase();

    var lang = 'Other';
    if (lower === 'dockerfile' || lower === 'makefile' || lower === '.gitignore' ||
        lower === '.gitattributes' || lower === '.editorconfig' || lower === '.env' ||
        lower.indexOf('.env.') === 0) {
      lang = 'Config';
    } else if (lower === 'license' || lower === 'copying' || lower === 'changelog') {
      lang = 'Markdown';
    } else {
      var dot = lower.lastIndexOf('.');
      if (dot > 0) {
        var ext = lower.slice(dot + 1);
        lang = EXT_MAP[ext] || 'Other';
      }
    }

    var spec = LANG_SPEC[lang] || LANG_SPEC.Other;
    var archetype = spec.archetype;

    // 测试文件与 CI/脚本工作流升级为带天线的信号基站塔
    if (/(^|\/)(test|tests|__tests__|spec|specs|\.github\/workflows)\//.test(lowerPath) ||
        /(^|[_.-])(test|spec)\.[a-z0-9]+$/.test(lower)) {
      archetype = 'antenna';
    }

    var estLines = spec.text && spec.bytesPerLine > 0
      ? Math.max(1, Math.round((size || 0) / spec.bytesPerLine))
      : 0;

    return {
      lang: lang,
      color: spec.color,
      weight: spec.weight,
      archetype: archetype,
      isText: spec.text,
      estLines: estLines
    };
  }

  function makeFiles(list) {
    return list.map(function (row) {
      return { path: row[0], size: row[1] };
    });
  }

  // 4 套内置高精度预设仓库
  var PRESETS = {
    'tools-showcase': {
      key: 'tools-showcase',
      owner: 'JuanShogan',
      repo: 'tools-showcase',
      fullName: 'JuanShogan/tools-showcase',
      branch: 'main',
      stars: 1,
      description: 'SHOGAN LAB · 精密造物所 — 个人开源工具展示站、名画交互画廊与零后端迷你实验台',
      url: 'https://github.com/JuanShogan/tools-showcase',
      files: makeFiles([
        ['index.html', 52835],
        ['README.md', 4742],
        ['DEPLOY.md', 4171],
        ['push-to-github.bat', 2693],
        ['.gitignore', 132],
        ['assets/style.css', 113156],
        ['assets/script.js', 69126],
        ['assets/i18n.js', 52751],
        ['assets/art-cinema.js', 41588],
        ['assets/swarm-build.js', 29699],
        ['assets/workbench.js', 25907],
        ['assets/frog-hopper.js', 15905],
        ['assets/sound.js', 4845],
        ['assets/frog-hopper.webp', 9528],
        ['assets/art/p1-sky.jpg', 151167],
        ['assets/art/p1-sky-etch.webp', 229886],
        ['assets/art/p1-left.webp', 29682],
        ['assets/art/p1-left-etch.webp', 56980],
        ['assets/art/p1-right.webp', 48552],
        ['assets/art/p1-right-etch.webp', 106892],
        ['assets/art/p1-board.webp', 21312],
        ['assets/art/p1-board-etch.webp', 27506],
        ['assets/art/p2-cosmos.jpg', 240513],
        ['assets/art/p2-armillary.webp', 91932],
        ['assets/art/p2-artisan.webp', 57818],
        ['assets/art/p2-laptop.webp', 25380]
      ])
    },

    'cn-lab-report': {
      key: 'cn-lab-report',
      owner: 'JuanShogan',
      repo: 'cn-lab-report',
      fullName: 'JuanShogan/cn-lab-report',
      branch: 'main',
      stars: 1,
      description: 'cn-academic-report · 中文学术论文级报告技能与零依赖 Word/OMML 排版工具集',
      url: 'https://github.com/JuanShogan/cn-lab-report',
      files: makeFiles([
        ['SKILL.md', 15332],
        ['prompt.md', 8827],
        ['README.md', 7361],
        ['AGENTS.md', 2202],
        ['LICENSE', 1109],
        ['pyproject.toml', 446],
        ['.gitignore', 99],
        ['.gitattributes', 45],
        ['.github/workflows/test.yml', 1228],
        ['assets/docx_check.py', 42691],
        ['assets/docx_helpers.py', 40176],
        ['assets/latex_omml.py', 24418],
        ['assets/code_highlight.py', 15919],
        ['examples/demo_report.py', 21649],
        ['skills/rep/SKILL.md', 1551],
        ['tests/test_docx_helpers.py', 26695]
      ])
    },

    'repo-city': {
      key: 'repo-city',
      owner: 'JuanShogan',
      repo: 'repo-city',
      fullName: 'JuanShogan/repo-city',
      branch: 'main',
      stars: 1,
      description: 'REPO CITY · 开源仓库等距微缩城市测绘仪 — 正在可视化的正是你此刻运行的项目本身',
      url: 'https://github.com/JuanShogan/repo-city',
      files: makeFiles([
        ['index.html', 16729],
        ['README.md', 4460],
        ['DEPLOY.md', 1245],
        ['LICENSE', 1080],
        ['push-to-github.bat', 1560],
        ['.gitignore', 68],
        ['assets/city-engine.js', 42394],
        ['assets/app.js', 33097],
        ['assets/style.css', 30434],
        ['assets/presets.js', 14348],
        ['assets/city-layout.js', 14167],
        ['assets/i18n.js', 14066],
        ['assets/github-loader.js', 12696],
        ['assets/sound.js', 4405]
      ])
    },

    'hyperion-engine': {
      key: 'hyperion-engine',
      owner: 'shogan-lab',
      repo: 'hyperion-engine',
      fullName: 'shogan-lab/hyperion-engine',
      branch: 'main',
      stars: 2840,
      isDemo: true,
      description: 'Hyperion Spatial Engine · 99 栋多语言建筑群示范大都会（Rust / TS / WGSL / Python / Infra）',
      url: 'https://github.com/JuanShogan',
      files: makeFiles([
        // Root
        ['README.md', 14800], ['Cargo.toml', 2840], ['package.json', 3120],
        ['turbo.json', 1240], ['LICENSE', 1090], ['Makefile', 3680],
        // core/ (Rust 摩天主城区)
        ['core/engine.rs', 78400], ['core/scene_graph.rs', 54200], ['core/ecs_world.rs', 61800],
        ['core/spatial_bvh.rs', 48900], ['core/memory_arena.rs', 36400], ['core/job_scheduler.rs', 42100],
        ['core/asset_pipeline.rs', 33800], ['core/transform.rs', 19400], ['core/camera.rs', 24800],
        ['core/collision.rs', 44200], ['core/physics_step.rs', 51300], ['core/serializer.rs', 29100],
        ['core/lib.rs', 8600], ['core/Cargo.toml', 1420],
        // renderer/ (WGSL / C++ 着色器与光追区)
        ['renderer/pbr_pipeline.rs', 64100], ['renderer/raymarch.wgsl', 38200],
        ['renderer/gi_probe.wgsl', 44900], ['renderer/shadow_cascade.wgsl', 28700],
        ['renderer/post_bloom.wgsl', 21600], ['renderer/atmosphere.wgsl', 31400],
        ['renderer/water_fft.wgsl', 35800], ['renderer/sdf_terrain.wgsl', 29300],
        ['renderer/mesh_batch.cpp', 52400], ['renderer/gpu_buffer.cpp', 34200],
        ['renderer/vulkan_ctx.cpp', 47600], ['renderer/frame_graph.hpp', 18400],
        // runtime/ (TypeScript 交互与编辑器城区)
        ['runtime/studio_app.ts', 58900], ['runtime/viewport_ctrl.ts', 41200],
        ['runtime/node_editor.ts', 49800], ['runtime/timeline.ts', 34600],
        ['runtime/inspector_store.ts', 27400], ['runtime/command_bus.ts', 22900],
        ['runtime/wasm_bridge.ts', 36100], ['runtime/gizmo_3d.ts', 31800],
        ['runtime/keybindings.ts', 14200], ['runtime/undo_stack.ts', 19500],
        ['runtime/plugin_host.ts', 28400], ['runtime/telemetry.ts', 12900],
        ['runtime/index.ts', 5200], ['runtime/tsconfig.json', 1180],
        // web/ (HTML/CSS/Vue 界面区)
        ['web/index.html', 12400], ['web/studio.css', 46200], ['web/tokens.css', 16800],
        ['web/ViewportShell.vue', 34100], ['web/HierarchyTree.vue', 26800],
        ['web/MaterialKnob.vue', 21400], ['web/ShaderGraph.vue', 39200],
        ['web/TimelineBar.vue', 24600], ['web/ConsoleDrawer.vue', 17300],
        // ml/ (Python 神经网络渲染研究区)
        ['ml/nerf_trainer.py', 62300], ['ml/gaussian_splat.py', 54800],
        ['ml/dataset_loader.py', 28400], ['ml/loss_metrics.py', 19600],
        ['ml/export_onnx.py', 23100], ['ml/pose_estimator.py', 37200],
        ['ml/config_sweep.yaml', 4800], ['ml/pyproject.toml', 1650],
        // server/ (Go 实时协同与资产同步区)
        ['server/sync_hub.go', 48200], ['server/crdt_state.go', 39600],
        ['server/room_router.go', 27400], ['server/auth_jwt.go', 18900],
        ['server/storage_s3.go', 24100], ['server/schema.sql', 14200],
        ['server/migrations.sql', 9800], ['server/main.go', 11400],
        // tests/ (信号基站塔集群)
        ['tests/ecs_bench_test.rs', 28400], ['tests/bvh_ray_test.rs', 31200],
        ['tests/wasm_bridge.spec.ts', 22600], ['tests/node_editor.spec.ts', 19400],
        ['tests/test_splat_grad.py', 24800], ['tests/sync_hub_test.go', 21300],
        ['.github/workflows/ci.yml', 6400], ['.github/workflows/release.yml', 4900],
        // infra/ (数据机房与脚本区)
        ['infra/Dockerfile', 2900], ['infra/docker-compose.yml', 3800],
        ['infra/k8s-cluster.yaml', 8400], ['infra/deploy-edge.sh', 6200],
        ['infra/bench-gpu.sh', 5400], ['infra/prometheus.yml', 3200],
        ['infra/grafana-board.json', 18600],
        // docs/ (文档档案区)
        ['docs/architecture.md', 26400], ['docs/render-graph.md', 19800],
        ['docs/wasm-sdk.md', 16200], ['docs/shader-guide.md', 22100],
        ['docs/changelog.md', 14300], ['docs/contributing.md', 8400],
        // assets/ (媒体展馆区)
        ['assets/studio-hdri.webp', 186000], ['assets/matcap-chrome.png', 74000],
        ['assets/grid-noise.png', 48000], ['assets/logo-mark.svg', 8600],
        ['assets/ui-icons.svg', 24200], ['assets/preview-poster.webp', 132000],
        ['assets/click-sfx.wav', 38000]
      ])
    }
  };

  function findPresetByRepo(fullName) {
    var norm = String(fullName || '').trim().toLowerCase();
    var keys = Object.keys(PRESETS);
    for (var i = 0; i < keys.length; i++) {
      var p = PRESETS[keys[i]];
      if (p.fullName.toLowerCase() === norm || p.key.toLowerCase() === norm) {
        return p;
      }
    }
    // 兼容 cn-academic-report 别名映射到 cn-lab-report
    if (norm === 'juanshogan/cn-academic-report') {
      return PRESETS['cn-lab-report'];
    }
    return null;
  }

  global.RepoCityPresets = {
    LANG_SPEC: LANG_SPEC,
    PRESETS: PRESETS,
    classifyFile: classifyFile,
    findPresetByRepo: findPresetByRepo
  };
})(window);
