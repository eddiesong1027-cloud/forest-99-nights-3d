import React from "react";

export default function Styles() {
  return (
    <style>{`
      * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }

      .app {
        position: relative;
        width: 100%;
        min-height: 640px;
        font-family: 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', system-ui, sans-serif;
        color: #dbe5d6;
        background: radial-gradient(ellipse at 50% 0%, #16281a 0%, #0a140d 55%, #060b07 100%);
        overflow: hidden;
        border-radius: 12px;
        display: flex;
        flex-direction: column;
      }

      .title-screen, .end-screen {
        align-items: center; justify-content: center; text-align: center; padding: 36px 24px; gap: 4px;
      }
      .title-content { max-width: 480px; display:flex; flex-direction:column; align-items:center; gap:12px; }
      .title-eyebrow { letter-spacing: 0.25em; font-size: 12px; color: #8fae76; font-weight: 500; }
      .title-heading { font-family:'Noto Serif TC',serif; font-weight:900; font-size:40px; margin:0; color:#f2ead9; text-shadow:0 0 24px rgba(224,138,74,0.25); }
      .title-desc { color:#a8b8a0; font-size:14px; line-height:1.8; margin:4px 0; }
      .v98-whatsnew {
        background: rgba(95, 216, 255, 0.1);
        border: 1px solid rgba(95, 216, 255, 0.32);
        border-radius: 10px;
        padding: 8px 14px;
        font-size: 12px;
        color: #cdeeff;
        line-height: 1.6;
      }
      .controls-box { background: rgba(122,155,94,0.08); border:1px solid rgba(122,155,94,0.25); border-radius:10px; padding:12px 16px; font-size:12.5px; color:#b7c4ae; line-height:1.9; width:100%; }
      .controls-box b { color:#e2984a; }
      .end-icon { color:#e2984a; margin-bottom:4px; }
      .lose-screen .end-icon { color:#a13a3a; }

      .btn { font-family:'Noto Sans TC',sans-serif; border:none; cursor:pointer; border-radius:999px; font-weight:600; transition: transform .15s, box-shadow .15s; }
      .lang-toggle { position:absolute; top:16px; right:16px; z-index:20; padding:7px 14px; border-radius:999px; border:1px solid rgba(245,230,200,0.35); background:rgba(20,20,20,0.45); color:#f5e6c8; font-size:12px; font-weight:600; cursor:pointer; letter-spacing:0.5px; pointer-events:auto; }
      .lang-toggle-ingame { top:12px; right:12px; }
      .mute-toggle { top:54px; right:12px; padding:6px 11px; font-size:15px; }
      .quality-toggle { top:96px; right:12px; padding:6px 10px; font-size:11.5px; }
      .mic-toggle { top:138px; right:12px; padding:6px 11px; font-size:15px; }
      .voice-status { position:absolute; top:138px; right:64px; max-width:62vw; padding:8px 12px; border-radius:12px; background:rgba(10,14,10,0.88); color:#fff; font-size:13px; line-height:1.45; z-index:21; border:1px solid rgba(255,226,58,0.55); pointer-events:none; }
      .mic-toggle.listening { background:rgba(220,60,60,0.75); border-color:#ffb0b0; animation: micPulse 1s ease-in-out infinite; }
      @keyframes micPulse { 0%,100% { box-shadow:0 0 0 0 rgba(255,90,90,0.6); } 50% { box-shadow:0 0 0 8px rgba(255,90,90,0); } }
      .lang-toggle:active { transform: scale(0.94); }
      .btn:active { transform: scale(0.96); }
      .btn:disabled { opacity:0.4; cursor:not-allowed; }
      .btn-primary { padding:13px 32px; font-size:15px; background: linear-gradient(180deg,#e6a05a,#c9793a); color:#22140a; box-shadow:0 6px 20px rgba(201,121,58,0.35); }
      .btn-secondary { padding:13px 32px; font-size:15px; background: linear-gradient(180deg,#7a8fa6,#4d5f74); color:#eef2f6; box-shadow:0 6px 20px rgba(45,60,80,0.35); }
      .death-choice-panel { display:flex; flex-direction:column; align-items:center; gap:12px; text-align:center; }

      .play-screen { padding: 0; }
      .canvas-mount { position:absolute; inset:0; outline:none; }
      .canvas-mount canvas { display:block; cursor: crosshair; touch-action: none; }

      .hud-overlay { position:absolute; inset:0; pointer-events:none; display:flex; flex-direction:column; padding:14px; font-family:'Noto Sans TC',sans-serif; }
      .hud-top { position:relative; z-index:9; display:flex; justify-content:space-between; align-items:flex-start; gap:12px; padding-right:74px; }
      .hud-left-col { display:flex; flex-direction:column; gap:6px; }
      .hud-stats { width: 196px; background: rgba(6,12,7,0.52); border:1px solid rgba(122,155,94,0.25); border-radius:10px; padding:10px 12px; display:flex; flex-direction:column; gap:6px; backdrop-filter: blur(4px); }
      .stat-row { display:flex; align-items:center; gap:7px; }
      .stat-icon { width:16px; display:flex; align-items:center; justify-content:center; }
      .stat-track { flex:1; height:6px; background:rgba(255,255,255,0.1); border-radius:4px; overflow:hidden; }
      .stat-fill { height:100%; border-radius:4px; transition: width .22s ease; }
      .stat-value { min-width:34px; text-align:right; font-size:11px; color:#cdd8c6; font-variant-numeric: tabular-nums; }

      .biome-pill {
        display:flex; align-items:center; justify-content:space-between; gap:8px;
        width: 196px; padding: 6px 10px; border-radius: 9px;
        background: rgba(6,12,7,0.52); border:1px solid rgba(122,155,94,0.22);
        font-size: 11px; color: #dbe5d6; backdrop-filter: blur(4px);
      }
      .biome-compass { color: #e2984a; font-variant-numeric: tabular-nums; font-size: 10.5px; }

      .boss-bar-wrap {
        position:absolute; top:12px; left:50%; transform:translateX(-50%);
        width: min(320px, 56vw); z-index:12;
        background: rgba(14, 10, 18, 0.75); border: 1px solid rgba(120, 210, 255, 0.55);
        border-radius: 10px; padding: 7px 12px; text-align: center;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45);
      }
      .boss-bar-title { font-size: 12px; font-weight: 600; color: #e8f6ff; margin-bottom: 5px; display:flex; justify-content:space-between; }
      .boss-bar-track { width:100%; height:8px; background:rgba(255,255,255,0.12); border-radius:999px; overflow:hidden; }
      .boss-bar-fill { height:100%; background: linear-gradient(90deg, #56c2ff, #a864ff); transition: width .2s ease; }

      .hud-night { background: rgba(6,12,7,0.52); border:1px solid rgba(226,152,74,0.28); border-radius:10px; padding:9px 12px; text-align:right; min-width:136px; pointer-events:auto; backdrop-filter: blur(4px); }
      .night-num { display:inline-block; font-family:'Noto Serif TC',serif; font-size:24px; font-weight:900; color:#f2ead9; line-height:1; }
      .night-total { display:inline-block; font-size:11px; color:#8b9884; margin-left:3px; }
      .phase-badge { margin-top:4px; display:inline-flex; align-items:center; gap:4px; font-size:11px; padding:2px 8px; border-radius:999px; }
      .phase-badge.day { background:rgba(226,152,74,0.22); color:#f2c98a; }
      .phase-badge.night { background:rgba(127,163,201,0.22); color:#a8c8ea; }
      .bloodmoon-badge { margin-top:4px; font-size:10.5px; padding:2px 7px; border-radius:999px; background:rgba(190,40,40,0.35); color:#ffb5b5; }
      .phase-track { margin-top:6px; height:4px; background:rgba(255,255,255,0.1); border-radius:999px; overflow:hidden; }
      .phase-fill { height:100%; background:linear-gradient(90deg,#e2984a,#f2c98a); transition: width .25s linear; }

      .inv-toggle {
        margin-top:7px; width:100%; display:flex; align-items:center; justify-content:center; gap:5px;
        font-family:'Noto Sans TC',sans-serif; font-size:11.5px; padding:5px 8px; border-radius:8px;
        background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.16); color:#f2ead9; cursor:pointer;
      }
      .inv-panel {
        margin-top:6px; width:215px; max-height:46vh; overflow-y:auto; text-align:left;
        background:rgba(8,14,9,0.94); border:1px solid rgba(226,152,74,0.35); border-radius:10px;
        padding:8px 10px; display:flex; flex-direction:column; gap:4px;
      }
      .inv-title { font-size:11px; color:#e2984a; font-weight:600; margin-bottom:2px; }
      .inv-slot { display:flex; align-items:center; gap:6px; font-size:11.5px; color:#96a68e; padding:4px 6px; border-radius:6px; background:rgba(255,255,255,0.04); }
      .inv-slot.filled { color:#f2ead9; background:rgba(226,152,74,0.16); }
      .inv-slot-btn { border:none; width:100%; font-family:'Noto Sans TC',sans-serif; cursor:pointer; text-align:left; }
      .inv-slot-label { flex:1; }
      .inv-slot-value { font-size:10.5px; opacity:0.85; }

      .crosshair {
        position:absolute; left:50%; top:50%; width:14px; height:14px; margin:-7px 0 0 -7px;
        border:2px solid rgba(242,234,217,0.7); border-radius:50%; pointer-events:none;
      }
      .crosshair-carry {
        position:absolute; left:50%; top:50%; width:18px; height:18px; margin:-9px 0 0 -9px;
        border:2px solid #ff9838; border-radius:50%; pointer-events:none;
        box-shadow:0 0 10px rgba(255,152,56,0.7);
      }
      .prompt {
        position:absolute; left:50%; top:56%; transform:translateX(-50%);
        background:rgba(6,12,7,0.76); border:1px solid rgba(226,152,74,0.5); color:#f2ead9;
        font-size:13px; padding:6px 14px; border-radius:999px; white-space:nowrap;
      }

      .messages {
        position:absolute; left:14px; bottom:94px; max-width:min(360px, 68vw);
        display:flex; flex-direction:column; gap:4px; pointer-events:none;
      }
      .msg-line {
        background:rgba(6,12,7,0.62); border-left:2px solid #e2984a;
        padding:4px 9px; border-radius:4px; font-size:12px; color:#e5ecdf; line-height:1.45;
      }

      .equip-bar {
        position:absolute; left:50%; bottom:12px; transform:translateX(-50%);
        display:flex; flex-direction:column; align-items:center; gap:6px; pointer-events:auto; max-width:92vw;
      }
      .charge-meter { width:160px; height:6px; background:rgba(0,0,0,0.55); border-radius:999px; overflow:hidden; border:1px solid rgba(255,140,60,0.6); }
      .charge-fill { height:100%; background:linear-gradient(90deg,#f59e0b,#ef4444); }
      .cold-meter { position:relative; width:170px; height:10px; border-radius:999px; background:linear-gradient(90deg,#ef4444,#38bdf8,#e0f2fe); border:1px solid rgba(255,255,255,0.45); }
      .cold-meter-marker { position:absolute; top:-2px; width:4px; height:14px; background:#fff; border-radius:2px; transform:translateX(-50%); }

      .verity-put-btn, .roast-all-btn {
        font-family:'Noto Sans TC',sans-serif; font-size:12px; padding:5px 12px; border-radius:999px; cursor:pointer;
        background:rgba(255,216,74,0.2); border:1px solid rgba(255,216,74,0.6); color:#fff5cc;
      }
      .roast-all-btn { background:rgba(230,110,40,0.28); border-color:rgba(255,150,70,0.7); }

      .equip-current {
        display:flex; align-items:center; flex-wrap:wrap; justify-content:center; gap:6px;
        background:rgba(6,12,7,0.72); border:1px solid rgba(226,152,74,0.35); border-radius:999px;
        padding:6px 14px; font-size:12.5px; color:#f2ead9; backdrop-filter: blur(4px);
      }
      .weapon-dmg { font-size:11px; color:#e2984a; font-weight:600; }
      .equip-sep { width:1px; height:13px; background:rgba(255,255,255,0.18); }
      .meat-chip {
        display:inline-flex; align-items:center; gap:4px; font-family:'Noto Sans TC',sans-serif; font-size:11.5px;
        padding:2px 8px; border-radius:999px; background:rgba(226,152,74,0.22); border:1px solid rgba(226,152,74,0.45);
        color:#f5e6c8; cursor:pointer;
      }
      .equip-list { display:flex; gap:5px; flex-wrap:wrap; justify-content:center; max-width:92vw; }
      .equip-chip {
        font-family:'Noto Sans TC',sans-serif; font-size:11px; padding:4px 9px; border-radius:999px;
        background:rgba(6,12,7,0.65); border:1px solid rgba(255,255,255,0.16); color:#b7c4ae; cursor:pointer;
      }
      .equip-chip.active { background:rgba(226,152,74,0.35); border-color:#e2984a; color:#fff; font-weight:600; }
      .equip-hotkey { opacity:0.65; margin-right:4px; font-size:10px; }

      .touch-look-layer { position:absolute; inset:0; pointer-events:auto; z-index:2; touch-action:none; }
      .joystick-pad {
        position:absolute; left:22px; bottom:24px; width:112px; height:112px; border-radius:50%;
        background:rgba(255,255,255,0.08); border:2px solid rgba(255,255,255,0.24);
        pointer-events:auto; z-index:11; touch-action:none;
      }
      .joystick-knob {
        position:absolute; left:50%; top:50%; width:44px; height:44px; border-radius:50%;
        transform:translate(-50%,-50%); background:rgba(226,152,74,0.72); border:2px solid #f2ead9;
      }
      .touch-buttons {
        position:absolute; right:16px; bottom:20px; display:flex; flex-direction:column; gap:8px;
        pointer-events:auto; z-index:11;
      }
      .touch-btn-row { display:flex; gap:8px; justify-content:flex-end; }
      .touch-btn {
        font-family:'Noto Sans TC',sans-serif; font-size:12px; font-weight:600; color:#f2ead9;
        width:60px; height:48px; border-radius:14px; border:1px solid rgba(255,255,255,0.28);
        background:rgba(20,30,22,0.55); touch-action:none; backdrop-filter: blur(3px);
      }
      .touch-btn-interact { background: rgba(95,180,120,0.45); }
      .touch-btn-attack { background: rgba(201,121,58,0.6); }
      .touch-btn-switch { background: rgba(127,163,201,0.38); }
      .touch-btn-view { background: rgba(167,127,201,0.38); }
      .touch-btn-jump { background: rgba(127,201,167,0.38); }
      .touch-btn-crouch { background: rgba(201,180,127,0.38); }
      .touch-btn-crouch.active { background: rgba(201,180,127,0.68); }
      .touch-btn:active { background: rgba(226,152,74,0.65); transform: scale(0.95); }

      .lock-overlay { position:absolute; inset:0; background:rgba(4,8,5,0.55); display:flex; align-items:center; justify-content:center; pointer-events:auto; z-index:20; touch-action:none; }

      .shop-overlay { position:absolute; inset:0; background:rgba(4,8,5,0.55); display:flex; align-items:center; justify-content:center; pointer-events:auto; z-index:22; }
      .shop-panel { width:268px; max-width:90vw; max-height:82vh; overflow-y:auto; background:rgba(10,16,10,0.94); border:1px solid rgba(226,152,74,0.42); border-radius:12px; padding:14px 16px; display:flex; flex-direction:column; gap:8px; }
      .ai-settings-panel { width:328px; }
      .shop-title { font-size:13px; color:#f2ead9; font-weight:600; margin-bottom:4px; display:flex; justify-content:space-between; align-items:center; gap:8px; }
      .shop-row { display:flex; align-items:center; justify-content:space-between; gap:8px; }
      .shop-row-name { font-size:12.5px; color:#cdd8c6; }
      .shop-buy-btn { font-family:'Noto Sans TC',sans-serif; font-size:12px; padding:5px 12px; border-radius:999px; background:rgba(226,152,74,0.3); border:1px solid rgba(226,152,74,0.6); color:#f2ead9; cursor:pointer; white-space:nowrap; }
      .shop-buy-btn:active { background:rgba(226,152,74,0.55); }
      .shop-buy-btn:disabled { opacity:0.35; cursor:not-allowed; }
      .shop-close-btn { margin-top:6px; font-family:'Noto Sans TC',sans-serif; font-size:12px; padding:7px 14px; border-radius:999px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.15); color:#b7c4ae; cursor:pointer; }
      .shop-row-desc { color:#8fa087; font-size:10.5px; }
      .ai-mode-list { display:flex; flex-direction:column; gap:7px; margin:2px 0; }
      .ai-mode-btn {
        font-family:'Noto Sans TC',sans-serif; text-align:left; padding:9px 11px; border-radius:10px;
        background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.16); color:#f2ead9;
        cursor:pointer; display:flex; flex-direction:column; gap:3px; transition:all 0.15s ease;
      }
      .ai-mode-btn.gemini {
        background:linear-gradient(135deg, rgba(59,130,246,0.2), rgba(168,85,247,0.16));
        border-color:rgba(95,216,255,0.48);
      }
      .ai-mode-btn.active {
        border-color:#5fd8ff; box-shadow:0 0 0 1px rgba(95,216,255,0.45), 0 0 14px rgba(95,216,255,0.22);
      }
      .ai-mode-btn:hover { background:rgba(255,255,255,0.1); }
      .ai-mode-btn.gemini:hover { background:linear-gradient(135deg, rgba(59,130,246,0.3), rgba(168,85,247,0.24)); }
      .ai-mode-title { font-size:13px; font-weight:700; display:flex; align-items:center; justify-content:space-between; gap:6px; color:#f4f7ff; }
      .ai-mode-sub { font-size:10.5px; color:#b6c8dc; line-height:1.35; }
      .ai-mode-badge { font-size:10px; padding:1px 7px; border-radius:999px; background:rgba(74,222,128,0.24); border:1px solid rgba(74,222,128,0.6); color:#bef8cf; font-weight:600; white-space:nowrap; }
      .ai-status-note { font-size:10.5px; color:#9eb3a0; line-height:1.4; padding:2px 2px 0; }
      .ai-advanced-toggle {
        font-family:'Noto Sans TC',sans-serif; font-size:11px; color:#9bc5e8; background:none; border:none;
        padding:4px 0; cursor:pointer; text-align:left; text-decoration:underline; align-self:flex-start;
      }
      .ai-field { display:flex; flex-direction:column; gap:4px; font-size:11.5px; color:#cdd8c6; }
      .ai-input {
        font-family:'Noto Sans TC',sans-serif; font-size:13px; padding:7px 9px; border-radius:8px;
        background:rgba(255,255,255,0.07); border:1px solid rgba(255,255,255,0.18); color:#f2ead9; outline:none;
      }
      .ai-input option { background:#0e1710; color:#f2ead9; }
      .ai-actions { display:flex; gap:8px; justify-content:flex-end; margin-top:4px; }

      .placing-banner {
        position:absolute; top:56px; left:50%; transform:translateX(-50%);
        background:rgba(74,222,128,0.18); border:1px solid rgba(74,222,128,0.55); color:#eafff0;
        font-size:12px; padding:7px 16px; border-radius:999px; z-index:12; white-space:nowrap;
      }
      .lock-box { text-align:center; padding: 0 20px; }
      .lock-title { font-size:16px; font-weight:600; color:#f2ead9; margin-bottom:6px; }
      .name-input {
        display:block; margin:0 auto 10px; width:70%; max-width:220px; text-align:center;
        font-family:'Noto Sans TC',sans-serif; font-size:16px; padding:8px 10px; border-radius:8px;
        background:rgba(255,255,255,0.08); border:1px solid rgba(226,152,74,0.5); color:#f2ead9; outline:none;
        touch-action:auto;
      }
      .start-btn {
        display:block; margin:0 auto 12px; font-family:'Noto Sans TC',sans-serif; font-weight:600;
        font-size:15px; padding:9px 26px; border-radius:999px; color:#0d1410; cursor:pointer;
        background:linear-gradient(180deg,#f2c98a,#e2984a); border:none; touch-action:auto;
      }
      .lock-sub { font-size:12px; color:#a8b8a0; }

      .aim-reticle {
        position:absolute; width:34px; height:34px; margin-left:-17px; margin-top:-17px;
        border:2px solid rgba(95,216,255,0.85); border-radius:50%; z-index:13; pointer-events:auto;
        display:flex; align-items:center; justify-content:center; color:#5fd8ff; font-size:16px;
        background:rgba(95,216,255,0.12); touch-action:none; cursor:grab; user-select:none;
      }
      .chat-toggle {
        position:absolute; right:12px; top:180px; z-index:14; pointer-events:auto;
        width:42px; height:42px; border-radius:50%; font-size:17px; cursor:pointer;
        background:rgba(6,12,7,0.65); border:1px solid rgba(226,152,74,0.45); color:#f2ead9;
      }
      .chat-panel {
        position:absolute; right:60px; top:120px; width:292px; max-width:78vw; height:310px;
        background:rgba(8,12,10,0.94); border:1px solid rgba(226,152,74,0.42); border-radius:12px;
        display:flex; flex-direction:column; z-index:18; pointer-events:auto; overflow:hidden;
      }
      .chat-title {
        font-size:12px; color:#f2ead9; font-weight:600; padding:8px 10px;
        border-bottom:1px solid rgba(255,255,255,0.08); display:flex; justify-content:space-between; align-items:center; gap:6px; white-space:nowrap;
      }
      .chat-ai-btn {
        font-family:'Noto Sans TC',sans-serif; font-size:10px; padding:3px 8px; border-radius:999px;
        background:rgba(95,216,255,0.16); border:1px solid rgba(95,216,255,0.45); color:#cdeeff; cursor:pointer; white-space:nowrap;
      }
      .chat-ai-btn.active {
        background:linear-gradient(135deg, rgba(59,130,246,0.42), rgba(168,85,247,0.35));
        border-color:#7be3ff; color:#ffffff; box-shadow:0 0 8px rgba(95,216,255,0.35);
      }
      .chat-gear-btn {
        background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.18); color:#d8e2d0;
        font-size:11px; border-radius:999px; padding:2px 6px; cursor:pointer; line-height:1.2;
      }
      .chat-close { background:none; border:none; color:#8b9884; font-size:13px; padding:2px 5px; cursor:pointer; }
      .chat-log { flex:1; overflow-y:auto; padding:8px 10px; display:flex; flex-direction:column; gap:6px; }
      .chat-line { font-size:11.5px; color:#cdd8c6; line-height:1.5; }
      .chat-line.me { color:#e2984a; }
      .chat-sender { font-weight:600; color:#8fae76; }
      .chat-line.me .chat-sender { color:#e2984a; }
      .verity-toggle {
        margin: 0 8px 6px; font-family:'Noto Sans TC',sans-serif; font-size:11px; padding:5px 8px;
        border-radius:8px; border:1px solid rgba(255,216,74,0.35); background:rgba(255,216,74,0.1); color:#f5e6c8; cursor:pointer;
      }
      .verity-toggle.on { background:rgba(255,216,74,0.28); border-color:#ffd84a; color:#fff; font-weight:600; }
      .chat-input-row { display:flex; gap:6px; padding:8px; border-top:1px solid rgba(255,255,255,0.08); }
      .chat-input {
        flex:1; font-family:'Noto Sans TC',sans-serif; font-size:14px; padding:7px 9px; border-radius:8px;
        background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.15); color:#f2ead9; outline:none;
      }
      .chat-send {
        font-family:'Noto Sans TC',sans-serif; font-size:12px; padding:7px 12px; border-radius:8px;
        background:rgba(226,152,74,0.3); border:1px solid rgba(226,152,74,0.6); color:#f2ead9; cursor:pointer;
      }
    `}</style>
  );
}
