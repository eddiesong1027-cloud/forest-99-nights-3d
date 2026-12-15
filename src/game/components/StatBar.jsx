import React from "react";
import { clamp } from "../worldUtils.js";

export default function StatBar({ icon: Icon, label, value, max = 100, color, glow }) {
  const safeMax = Math.max(1, max);
  const pct = clamp((value / safeMax) * 100, 0, 100);
  const displayVal = Math.max(0, Math.round(value));
  return (
    <div className="stat-row" title={label}>
      <div className="stat-icon" style={{ color }}>
        <Icon size={14} strokeWidth={2} />
      </div>
      <div className="stat-track">
        <div
          className="stat-fill"
          style={{
            width: `${pct}%`,
            background: color,
            boxShadow: glow ? `0 0 8px ${color}` : "none",
          }}
        />
      </div>
      <div className="stat-value">
        {safeMax > 100 ? `${displayVal}/${safeMax}` : displayVal}
      </div>
    </div>
  );
}
