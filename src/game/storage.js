export const SAVE_KEY = "forest99-save-v1";
export const VERITY_AI_CONFIG_KEY = "forest99-verity-ai-config-v1";
export const SETTINGS_KEY = "forest99-settings-v1";

export async function storageGet(key) {
  if (typeof window !== "undefined" && window.storage && typeof window.storage.get === "function") {
    try {
      const res = await window.storage.get(key, false);
      if (res && res.value != null) return res.value;
    } catch {
      /* fallback to localStorage */
    }
  }
  try {
    return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

export async function storageSet(key, value) {
  if (typeof window !== "undefined" && window.storage && typeof window.storage.set === "function") {
    try {
      await window.storage.set(key, value, false);
      return;
    } catch {
      /* fallback to localStorage */
    }
  }
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
  } catch {
    /* ignore quota/private-mode errors */
  }
}

export async function storageDelete(key) {
  if (typeof window !== "undefined" && window.storage && typeof window.storage.delete === "function") {
    try {
      await window.storage.delete(key, false);
      return;
    } catch {
      /* fallback to localStorage */
    }
  }
  try {
    if (typeof localStorage !== "undefined") localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

// 若已部署免費 Cloudflare Worker 代理（見 cloudflare-worker/README.md），將網址貼在這裡即可讓所有玩家免填 Key 直接用 Gemini：
export const DEFAULT_GEMINI_PROXY_URL = "";

export const DEFAULT_VERITY_CONFIG = {
  provider: "local", // "local" | "gemini" | "openai"
  apiKey: "",
  proxyUrl: "",
  model: "gemini-2.5-flash",
  baseUrl: "https://api.openai.com/v1",
};

export function loadVerityConfig() {
  try {
    if (typeof localStorage === "undefined") return { ...DEFAULT_VERITY_CONFIG };
    const raw = localStorage.getItem(VERITY_AI_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_VERITY_CONFIG };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_VERITY_CONFIG, ...parsed };
  } catch {
    return { ...DEFAULT_VERITY_CONFIG };
  }
}

export function saveVerityConfig(cfg) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(VERITY_AI_CONFIG_KEY, JSON.stringify({ ...DEFAULT_VERITY_CONFIG, ...cfg }));
    }
  } catch {
    /* ignore */
  }
}

export function loadGraphicsQuality() {
  try {
    if (typeof localStorage === "undefined") return "high";
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return "high";
    const parsed = JSON.parse(raw);
    return parsed.quality === "low" ? "low" : "high";
  } catch {
    return "high";
  }
}

export function saveGraphicsQuality(quality) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ quality: quality === "low" ? "low" : "high" }));
    }
  } catch {
    /* ignore */
  }
}
