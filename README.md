# REPO CITY · 代码微缩城市测绘仪

> **SHOGAN LAB // NO.02** — 把任意 GitHub 仓库或本地代码目录，实时测绘成一座发光的工业风等距立体微缩城市。

纯静态零构建（HTML + CSS + 原生 HiDPI Canvas 2D），**双击 `index.html` 即可离线运行**，无任何外部依赖或打包步骤，可直接托管于 Cloudflare Pages / GitHub Pages。

## 核心特性

- **Squarified Treemap 街区规划（`assets/city-layout.js`）**
  - 按真实目录层级自动切分城区与十字路网，保证每栋建筑纵横比克制协调。
  - 按文件角色自动匹配 6 种工业建筑原型：**代码摩天楼（带透视窗灯与地标尖塔）**、**界面退台楼**、**测试/脚本信号基站塔（带呼吸航空灯）**、**配置数据机房**、**文档档案楼**、**媒体资源展馆**。
- **60fps HiDPI 360° 等距立体引擎（`assets/city-engine.js`）**
  - 任意角度自由环绕旋转 + `Q`/`E` 90° 经典建筑轴测角吸附 + 指针锚点缩放 + 自动巡航。
  - **三种测绘材质模式**：`实体 (Solid)` / `蓝图 (Blueprint)` / `热力 (Heatmap)`。
  - **两种楼高映射算法**：`代码优先 (Code First)` 与 `纯体积 (Raw Size)`。
  - 开场激光扫描波、径向弹簧生长动画、沿路网穿梭的微缩发光数据车流。
- **三种数据来源，在线离线全覆盖（`assets/github-loader.js`）**
  - **GitHub 实时测绘**：输入任意 `owner/repo` 或完整 GitHub 链接，自带 15 分钟 `localStorage` 缓存，并支持本地可选 Personal Access Token 解除匿名限流。
  - **本地目录零上传直连**：点击「本地目录」或直接将任意文件夹拖入画布，纯浏览器本地解析建城，0 字节上传云端，并可直接预览本地源码。
  - **4 套内置高精度离线预设**：`JuanShogan/tools-showcase`、`JuanShogan/cn-lab-report`、`JuanShogan/repo-city`（元结构自映照）与 `Hyperion Engine` 99 栋多语言示范大都会。
- **建筑检视、语言滤镜与寻楼飞镜**
  - 点击任意建筑展开右侧精密检视抽屉：语言色标、文件体积、估算行数、仓库占比、同街区快跳列表与前 90 行在线/本地源码预览。
  - 点击左下角语言标签一键高亮对应建筑群；按 `/` 或 `Ctrl+K` 模糊搜索文件名，回车摄像机平滑飞镜锁定。
- **SHOGAN LAB 工业美学与一键出图**
  - 3 套工业皮肤：`carbon`（曜石信号橙）/ `braun`（博朗暖灰）/ `oscillo`（示波器绿），支持中英双语切换与零音频文件 Web Audio 机械触感微音。
  - 一键离屏合成 **2× 高清（1920 × 1200）工业风建筑测绘海报 PNG**，附仓库标题、建筑统计、语言色带与四角定位标，支持 `?repo=...&theme=...&mode=...` URL 分享。

## 快捷键

| 按键 | 功能 |
|---|---|
| `左键拖拽` | 平移城市视角 |
| `右键拖拽` / `Shift + 拖拽` | 360° 自由环绕城市 |
| `滚轮` / `+` `-` | 指针锚点缩放 |
| `Q` / `E` | 逆/顺时针旋转 90° 轴测角 |
| `O` | 开启/关闭自动环绕巡航 |
| `R` | 平滑重置居中视角 |
| `/` 或 `Ctrl + K` | 打开模糊寻楼面板，回车飞镜定位 |
| `ESC` | 关闭弹窗或检视抽屉 |

## 目录结构

```text
repo-city/
├── index.html              # 主界面、HUD 仪表台、检视抽屉与弹窗
├── assets/
│   ├── style.css           # 三套精密工业皮肤与响应式布局
│   ├── i18n.js             # 中英双语切换引擎
│   ├── sound.js            # 零文件 Web Audio 机械微音引擎
│   ├── presets.js          # 20 类语言色标与 4 套内置高精度城市预设
│   ├── github-loader.js    # GitHub API 拉取、缓存、源码预览与本地文件夹扫描
│   ├── city-layout.js      # Squarified Treemap 街区规划与路网生成
│   ├── city-engine.js      # 60fps HiDPI 等距立体渲染与 2× 海报导出器
│   └── app.js              # 主控制器与快捷键联动
├── DEPLOY.md               # Cloudflare Pages / GitHub Pages 零配置部署指南
├── push-to-github.bat      # Windows 一键推送脚本
└── LICENSE                 # MIT License
```

## 本地预览与部署

- **本地预览**：直接双击 `index.html` 即可离线运行。
- **免费部署**：参考 [DEPLOY.md](DEPLOY.md)，零构建直接托管到 Cloudflare Pages 或 GitHub Pages。
