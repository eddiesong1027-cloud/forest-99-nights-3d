# 免費 Cloudflare Worker 安全代理設定指南（Verity 一鍵 Gemini）

為了讓所有玩到《森林 99 夜 3D》公開網站的朋友都能「**不用輸入任何 API Key、點一下 `✨ Google Gemini API` 按鈕就直接聊**」，同時又不會把你的真實 Gemini API Key 外洩到公開的 GitHub 原始碼中，可以用 Cloudflare 免費方案花 2 分鐘架設安全代理：

---

### 步驟一：建立 Cloudflare Worker
1. 登入 [Cloudflare Dashboard](https://dash.cloudflare.com/) → 左側點 **Workers & Pages** → **Create** → **Create Worker**。
2. 名稱可取 `verity-gemini-proxy`，點 **Deploy**，再點 **Edit code**。
3. 把本資料夾的 [`verity-gemini-proxy.js`](verity-gemini-proxy.js) 內容完整貼上，按 **Deploy**。

---

### 步驟二：安全填入秘密金鑰
1. 到 [Google AI Studio](https://aistudio.google.com/apikey) 建立一組 Gemini API Key。
2. 回到這個 Worker 的 **Settings → Variables and Secrets** → 點 **Add**。
3. 類型選擇 **Secret**，名稱填入 `GEMINI_API_KEY`，值貼上你的 Gemini API Key 後儲存。

---

### 步驟三：綁定到遊戲裡
你有兩種方法啟用這個代理網址（例如 `https://verity-gemini-proxy.<你的帳號>.workers.dev`）：
1. **永久生效給所有玩家**：把網址貼進 [`src/game/storage.js`](../src/game/storage.js) 的 `DEFAULT_GEMINI_PROXY_URL`（或直接把 `*.workers.dev` 網址貼回 Antigravity 對話，我會自動幫你更新並重新推送發佈到 GitHub Pages）。
2. **僅在自己瀏覽器測試**：在遊戲聊天室點右上角 `⚙️` → 展開「進階設定（選填 Proxy／個人 Key）」→ 把網址貼到「免費代理 Proxy URL」儲存即可。
