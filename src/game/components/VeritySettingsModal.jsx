import React, { useEffect, useState } from "react";
import { saveVerityConfig } from "../storage.js";
import { checkBrowserBuiltInGeminiReady, detectGeminiBackendStatus } from "../verityAI.js";

export default function VeritySettingsModal({ config, onSave, onClose, L }) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [provider, setProvider] = useState(config.provider || "local");
  const [apiKey, setApiKey] = useState(config.apiKey || "");
  const [proxyUrl, setProxyUrl] = useState(config.proxyUrl || "");
  const [model, setModel] = useState(config.model || "gemini-2.5-flash");
  const [baseUrl, setBaseUrl] = useState(config.baseUrl || "https://api.openai.com/v1");
  const [builtInReady, setBuiltInReady] = useState(false);

  const syncStatus = detectGeminiBackendStatus(config);

  useEffect(() => {
    let cancelled = false;
    if (syncStatus === "fallback") {
      checkBrowserBuiltInGeminiReady().then((ready) => {
        if (!cancelled) setBuiltInReady(ready);
      });
    } else {
      setBuiltInReady(false);
    }
    return () => {
      cancelled = true;
    };
  }, [syncStatus]);

  const backendStatus = syncStatus !== "fallback" ? syncStatus : builtInReady ? "builtin" : "fallback";

  const selectMode = (nextProvider) => {
    const nextModel =
      nextProvider === "gemini" && (!config.model || config.model.startsWith("gpt"))
        ? "gemini-2.5-flash"
        : config.model || "gemini-2.5-flash";
    const nextCfg = {
      ...config,
      provider: nextProvider,
      model: nextModel,
    };
    saveVerityConfig(nextCfg);
    onSave(nextCfg);
    onClose();
  };

  const handleProviderChange = (next) => {
    setProvider(next);
    if (next === "gemini" && (!model || model.startsWith("gpt"))) {
      setModel("gemini-2.5-flash");
    } else if (next === "openai" && (!model || model.startsWith("gemini"))) {
      setModel("gpt-4o-mini");
    }
  };

  const handleSave = () => {
    const nextCfg = {
      provider,
      apiKey: apiKey.trim(),
      proxyUrl: proxyUrl.trim(),
      model: model.trim() || (provider === "gemini" ? "gemini-2.5-flash" : "gpt-4o-mini"),
      baseUrl: baseUrl.trim() || "https://api.openai.com/v1",
    };
    saveVerityConfig(nextCfg);
    onSave(nextCfg);
    onClose();
  };

  const statusText =
    backendStatus === "proxy"
      ? L("✅ 已連結免費雲端 Gemini 代理，點擊即可直接對話（免填 Key）。", "✅ Cloud Gemini proxy active (zero API key needed).")
      : backendStatus === "key"
        ? L("✅ 已綁定個人 Gemini API Key（僅保存於本機瀏覽器）。", "✅ Personal Gemini API key saved locally in browser.")
        : backendStatus === "builtin"
          ? L("✅ 偵測到瀏覽器內建 Gemini Nano，點擊即可免 Key 體驗！", "✅ Browser built-in Gemini Nano detected!")
          : L(
              "⚠️ 目前尚未綁定雲端代理網址或個人 API Key；切換到 Gemini 模式後若無可用後端，會先以離線大腦回覆（點下方「⚙️ 進階設定」即可貼上免費 Proxy 網址或個人 Key）。",
              "⚠️ No cloud proxy URL or personal API key is linked yet; Gemini mode will fall back to Local Brain until one is added in Advanced Settings below."
            );

  return (
    <div className="shop-overlay" onClick={onClose}>
      <div className="shop-panel ai-settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="shop-title">
          <span>🤖 {L("Verity AI 模式切換", "Verity AI Mode")}</span>
        </div>

        <div className="ai-mode-list">
          <button
            type="button"
            className={`ai-mode-btn gemini ${config.provider === "gemini" ? "active" : ""}`}
            onClick={() => selectMode("gemini")}
          >
            <div className="ai-mode-title">
              <span>✨ Google Gemini API</span>
              {config.provider === "gemini" && <span className="ai-mode-badge">{L("目前使用中", "Active")}</span>}
            </div>
            <div className="ai-mode-sub">
              {L("不用輸入任何東西，點一下直接切換至 Gemini 模式", "One click to switch to Gemini — no input required")}
            </div>
          </button>

          <button
            type="button"
            className={`ai-mode-btn local ${config.provider === "local" ? "active" : ""}`}
            onClick={() => selectMode("local")}
          >
            <div className="ai-mode-title">
              <span>{L("🧠 智慧本地大腦（免費離線）", "🧠 Smart Local Brain (Offline)")}</span>
              {config.provider === "local" && <span className="ai-mode-badge">{L("目前使用中", "Active")}</span>}
            </div>
            <div className="ai-mode-sub">
              {L("離線攻略建議、遊戲即時問答與數學計算", "Offline survival tips, game Q&A, and math solver")}
            </div>
          </button>
        </div>

        <div className="ai-status-note">{statusText}</div>

        <button
          type="button"
          className="ai-advanced-toggle"
          onClick={() => setShowAdvanced((v) => !v)}
        >
          {showAdvanced
            ? L("▲ 收起進階設定（選填 Proxy／API Key）", "▲ Hide Advanced Settings (Optional)")
            : L("⚙️ 進階設定（選填 Proxy／個人 Key）", "⚙️ Advanced Settings (Optional Proxy / Key)")}
        </button>

        {showAdvanced && (
          <>
            <label className="ai-field">
              <span>{L("對話引擎", "Provider")}</span>
              <select
                className="ai-input"
                value={provider}
                onChange={(e) => handleProviderChange(e.target.value)}
              >
                <option value="gemini">{L("✨ Google Gemini API", "✨ Google Gemini API")}</option>
                <option value="local">{L("🧠 智慧本地大腦（免費離線）", "🧠 Smart Local Brain (Offline)")}</option>
                <option value="openai">{L("⚡ OpenAI 相容 API（OpenAI / DeepSeek / Groq）", "⚡ OpenAI-Compatible API")}</option>
              </select>
            </label>

            {provider === "gemini" && (
              <label className="ai-field">
                <span>{L("免費代理 Proxy URL（選填）", "Gemini Proxy URL (Optional)")}</span>
                <input
                  type="text"
                  className="ai-input"
                  value={proxyUrl}
                  onChange={(e) => setProxyUrl(e.target.value)}
                  placeholder="https://your-worker.workers.dev"
                />
              </label>
            )}

            {provider !== "local" && (
              <>
                <label className="ai-field">
                  <span>{L("個人 API Key（選填）", "Personal API Key (Optional)")}</span>
                  <input
                    type="password"
                    className="ai-input"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={provider === "gemini" ? "AIza..." : "sk-..."}
                  />
                </label>
                <label className="ai-field">
                  <span>{L("模型名稱", "Model")}</span>
                  <input
                    type="text"
                    className="ai-input"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder={provider === "gemini" ? "gemini-2.5-flash" : "gpt-4o-mini"}
                  />
                </label>
                {provider === "openai" && (
                  <label className="ai-field">
                    <span>Base URL</span>
                    <input
                      type="text"
                      className="ai-input"
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                      placeholder="https://api.openai.com/v1"
                    />
                  </label>
                )}
              </>
            )}

            <div className="ai-actions">
              <button type="button" className="shop-buy-btn" onClick={handleSave}>
                {L("儲存進階設定", "Save Advanced")}
              </button>
            </div>
          </>
        )}

        <button type="button" className="shop-close-btn" onClick={onClose}>
          {L("關閉", "Close")}
        </button>
      </div>
    </div>
  );
}
