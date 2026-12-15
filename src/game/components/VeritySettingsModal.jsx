import React, { useState } from "react";
import { saveVerityConfig } from "../storage.js";

export default function VeritySettingsModal({ config, onSave, onClose, L }) {
  const [provider, setProvider] = useState(config.provider || "local");
  const [apiKey, setApiKey] = useState(config.apiKey || "");
  const [model, setModel] = useState(config.model || "gemini-2.5-flash");
  const [baseUrl, setBaseUrl] = useState(config.baseUrl || "https://api.openai.com/v1");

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
      model: model.trim() || (provider === "gemini" ? "gemini-2.5-flash" : "gpt-4o-mini"),
      baseUrl: baseUrl.trim() || "https://api.openai.com/v1",
    };
    saveVerityConfig(nextCfg);
    onSave(nextCfg);
    onClose();
  };

  return (
    <div className="shop-overlay" onClick={onClose}>
      <div className="shop-panel ai-settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="shop-title">
          <span>🤖 {L("Verity AI 設定", "Verity AI Settings")}</span>
        </div>
        <div className="shop-row-desc">
          {L(
            "API Key 僅儲存在你的瀏覽器本機，不會上傳到任何其他伺服器。",
            "Your API key is stored locally in your browser only."
          )}
        </div>

        <label className="ai-field">
          <span>{L("對話模式", "Provider")}</span>
          <select
            className="ai-input"
            value={provider}
            onChange={(e) => handleProviderChange(e.target.value)}
          >
            <option value="local">{L("🧠 智慧本地大腦（免費離線）", "🧠 Smart Local Brain (Offline)")}</option>
            <option value="gemini">{L("✨ Google Gemini API", "✨ Google Gemini API")}</option>
            <option value="openai">{L("⚡ OpenAI 相容 API（OpenAI / DeepSeek / Groq）", "⚡ OpenAI-Compatible API")}</option>
          </select>
        </label>

        {provider !== "local" && (
          <>
            <label className="ai-field">
              <span>API Key</span>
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
          <button className="shop-buy-btn" onClick={handleSave}>
            {L("儲存設定", "Save")}
          </button>
          <button className="shop-close-btn" style={{ marginTop: 0 }} onClick={onClose}>
            {L("取消", "Cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}
