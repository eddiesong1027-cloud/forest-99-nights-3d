# 公開發佈《森林 99 夜 3D》分享連結指南

本專案已於 v99 內建「零外部 CDN 單檔靜態輸出」流程，執行建置後會產生完全獨立、可直接分享遊玩的 `dist/index.html`。

## 產出可發佈檔案

```bash
npm run build
```

建置完成後，會在專案根目錄產生 `dist/index.html`（與 `dist/.nojekyll`），不依賴任何外部 CDN（React / Three.js / 字型均已內嵌）。

## 方式一：GitHub Pages 自動發佈（推薦）

1. 在專案中連接 GitHub 外掛並建立／推送至 `main` 分支。
2. 專案已內附 [deploy-pages.yml](.github/workflows/deploy-pages.yml)，推送後 GitHub Actions 會自動執行 `node scripts/build.mjs` 並部署至 GitHub Pages。
3. 至 GitHub 專案 **Settings → Pages** 確認 Source 設為 **GitHub Actions**，即可取得永久公開網址（例如 `https://<username>.github.io/<repo>/`）直接貼給朋友遊玩。

## 方式二：Netlify Drop / Cloudflare Pages 一鍵拖放

1. 下載本專案建置後的 `dist/` 資料夾。
2. 前往 Netlify Drop (`https://app.netlify.com/drop`) 或 Cloudflare Pages 上傳 `dist/` 資料夾。
3. 幾秒內即可拿到公開 HTTPS 分享連結，手機、平板、電腦皆可直接點開遊玩。
