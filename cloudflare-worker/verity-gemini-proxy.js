const ALLOWED_MODELS = new Set([
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
]);

const DEFAULT_ORIGINS = [
  "https://eddiesong1027-cloud.github.io",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

function getCorsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const extra = (env.ALLOWED_ORIGIN || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const allowed = new Set([...DEFAULT_ORIGINS, ...extra]);
  const allowOrigin = allowed.has(origin) ? origin : DEFAULT_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

export default {
  async fetch(request, env) {
    const cors = getCorsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const origin = request.headers.get("Origin") || "";
    const extra = (env.ALLOWED_ORIGIN || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const allowed = new Set([...DEFAULT_ORIGINS, ...extra]);
    if (origin && !allowed.has(origin)) {
      return new Response(JSON.stringify({ error: "Forbidden origin" }), {
        status: 403,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (!env.GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEY secret is not configured" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const rawText = typeof body?.text === "string" ? body.text.trim().slice(0, 600) : "";
    if (!rawText) {
      return new Response(JSON.stringify({ error: "Missing text" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const requestedModel = typeof body?.model === "string" ? body.model.trim() : "gemini-2.5-flash";
    const model = ALLOWED_MODELS.has(requestedModel) ? requestedModel : "gemini-2.5-flash";
    const system = typeof body?.system === "string" ? body.system.slice(0, 4000) : "";
    const rawHistory = Array.isArray(body?.history) ? body.history.slice(-8) : [];

    const contents = [
      ...rawHistory
        .filter((m) => m && typeof m.content === "string")
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content.slice(0, 600) }],
        })),
      { role: "user", parts: [{ text: rawText }] },
    ];

    const payload = {
      contents,
      generationConfig: { maxOutputTokens: 320, temperature: 0.7 },
    };
    if (system) {
      payload.systemInstruction = { parts: [{ text: system }] };
    }

    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );

    if (!upstream.ok) {
      return new Response(JSON.stringify({ error: "Upstream Gemini request failed", status: upstream.status }), {
        status: 502,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const data = await upstream.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const reply = parts.map((p) => p.text || "").join("").trim();

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  },
};
