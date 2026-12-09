# 部署指南：从本地到 Cloudflare Pages / GitHub Pages

`repo-city` 是纯静态零构建项目（HTML + CSS + 原生 JS），无需 Node.js、无需打包步骤，免费托管即可上线。

## 方式一：Cloudflare Pages（推荐，自动随 `git push` 更新）

1. 在 [github.com/new](https://github.com/new) 新建空仓库 `repo-city`（**不要勾选** Add a README / .gitignore / license）。
2. 双击本目录下的 `push-to-github.bat`，按提示粘贴仓库地址（如 `https://github.com/JuanShogan/repo-city.git`）完成推送。
3. 打开 Cloudflare 控制台 → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → 选择 `repo-city`。
4. 构建设置：
   - **Framework preset**：`None`
   - **Build command**：留空
   - **Build output directory**：留空
5. 点击 **Save and Deploy**，约 30 秒后即可通过 `https://repo-city.pages.dev`（或自定义域名）访问。

## 方式二：GitHub Pages

1. 推送代码到 GitHub 的 `main` 分支。
2. 进入仓库 **Settings** → **Pages** → **Source** 选择 **Deploy from a branch** → 选择 `main` 与 `/ (root)` → 点击 **Save**。
3. 等待 1 分钟即可通过 `https://juanshogan.github.io/repo-city/` 访问。
