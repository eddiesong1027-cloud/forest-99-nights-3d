import * as THREE from "three";

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const n = typeof hex === "number" ? hex : parseInt(String(hex).replace("#", ""), 16) || 0xffffff;
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbStr({ r, g, b }, mul = 1, a = 1) {
  const cr = Math.max(0, Math.min(255, Math.round(r * mul)));
  const cg = Math.max(0, Math.min(255, Math.round(g * mul)));
  const cb = Math.max(0, Math.min(255, Math.round(b * mul)));
  return a < 1 ? `rgba(${cr},${cg},${cb},${a})` : `rgb(${cr},${cg},${cb})`;
}

function tagShared(res) {
  if (!res) return res;
  res.userData = { ...(res.userData || {}), shared: true };
  return res;
}

export function createSkinTextures() {
  const allTextures = [];
  const outfitCache = new Map();
  const faceCache = new Map();

  function makeTex(size, drawFn, { repeat = true, anisotropy = 2 } = {}) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    drawFn(ctx, size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.anisotropy = anisotropy;
    t.needsUpdate = true;
    tagShared(t);
    allTextures.push(t);
    return t;
  }

  function paintGrass(ctx, s, baseHex, lightHex, darkHex, seed, flowers) {
    const rng = mulberry32(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 24; i++) {
      const x = rng() * s;
      const y = rng() * s;
      const r = 10 + rng() * 18;
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, rng() > 0.45 ? lightHex : darkHex);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.32;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 65; i++) {
      const x = rng() * s;
      const y = rng() * s;
      const h = 5 + rng() * 8;
      const tilt = (rng() - 0.5) * 4;
      ctx.strokeStyle = rng() > 0.4 ? lightHex : darkHex;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + tilt * 0.5, y - h * 0.5, x + tilt, y - h);
      ctx.stroke();
    }
    if (flowers) {
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < flowers.count; i++) {
        const x = 6 + rng() * (s - 12);
        const y = 6 + rng() * (s - 12);
        ctx.fillStyle = flowers.palette[Math.floor(rng() * flowers.palette.length)];
        ctx.beginPath();
        ctx.arc(x, y, 1.5 + rng() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  const tex = {};

  /* -------- Biome & Zone Terrain Tiles -------- */
  tex.grassTile = makeTex(128, (ctx, s) => {
    paintGrass(ctx, s, "#3d5e31", "#527c3f", "#2b4421", 101, { count: 7, palette: ["#e8e090", "#d4ec9a"] });
  });

  tex.lobbyTile = makeTex(128, (ctx, s) => {
    paintGrass(ctx, s, "#3f6938", "#598c4a", "#2b4a26", 102, { count: 14, palette: ["#ffe680", "#8cf0ff", "#f8c8dc"] });
    const rng = mulberry32(202);
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = "#8aa278";
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.ellipse(rng() * s, rng() * s, 6 + rng() * 6, 4 + rng() * 4, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });

  tex.snowTile = makeTex(128, (ctx, s) => {
    const rng = mulberry32(103);
    ctx.fillStyle = "#e3eef4";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 16; i++) {
      const x = rng() * s;
      const y = rng() * s;
      const g = ctx.createRadialGradient(x, y, 2, x, y, 20 + rng() * 16);
      g.addColorStop(0, rng() > 0.5 ? "rgba(182,212,228,0.48)" : "rgba(255,255,255,0.65)");
      g.addColorStop(1, "rgba(227,238,244,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 24; i++) {
      ctx.fillRect(rng() * s, rng() * s, 2, 2);
    }
  });

  tex.volcanicTile = makeTex(128, (ctx, s) => {
    const rng = mulberry32(104);
    ctx.fillStyle = "#2b1915";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(58,34,28,0.6)" : "rgba(24,12,10,0.6)";
      ctx.beginPath();
      ctx.ellipse(rng() * s, rng() * s, 8 + rng() * 14, 6 + rng() * 10, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#ff6a28";
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 6; i++) {
      let x = rng() * s;
      let y = rng() * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (rng() - 0.5) * 28;
        y += (rng() - 0.5) * 28;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });

  tex.desertTile = makeTex(128, (ctx, s) => {
    const rng = mulberry32(105);
    ctx.fillStyle = "#cfb478";
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 14) {
      const grad = ctx.createLinearGradient(0, y, 0, y + 14);
      grad.addColorStop(0, "rgba(235,210,152,0.4)");
      grad.addColorStop(0.5, "rgba(182,148,90,0.28)");
      grad.addColorStop(1, "rgba(235,210,152,0.1)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, s, 14);
    }
    ctx.fillStyle = "rgba(255,244,210,0.45)";
    for (let i = 0; i < 36; i++) ctx.fillRect(rng() * s, rng() * s, 2, 1.5);
  });

  tex.cultTile = makeTex(128, (ctx, s) => {
    paintGrass(ctx, s, "#262030", "#3b2f4d", "#181320", 106, { count: 8, palette: ["#9a6aff", "#6b3fa8"] });
  });

  tex.mysticTile = makeTex(128, (ctx, s) => {
    paintGrass(ctx, s, "#1e3a4c", "#2d5c70", "#132735", 107, { count: 16, palette: ["#70f8ff", "#c084fc", "#a8f8ff"] });
  });

  tex.arenaTile = makeTex(128, (ctx, s) => {
    const rng = mulberry32(108);
    ctx.fillStyle = "#c9b382";
    ctx.fillRect(0, 0, s, s);
    const step = 32;
    for (let row = 0; row < 4; row++) {
      const off = (row % 2) * (step / 2);
      for (let col = -1; col < 5; col++) {
        const x = col * step + off;
        const y = row * step;
        ctx.fillStyle = rng() > 0.5 ? "rgba(238,220,176,0.28)" : "rgba(155,132,88,0.25)";
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        ctx.strokeStyle = "rgba(92,74,46,0.45)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
      }
    }
  });

  tex.hellTile = makeTex(128, (ctx, s) => {
    const rng = mulberry32(109);
    ctx.fillStyle = "#5c1414";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = rng() > 0.4 ? "rgba(140,28,22,0.55)" : "rgba(38,8,8,0.55)";
      ctx.beginPath();
      ctx.arc(rng() * s, rng() * s, 8 + rng() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#ff842a";
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.72;
    for (let i = 0; i < 7; i++) {
      let x = rng() * s;
      let y = rng() * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        x += (rng() - 0.5) * 32;
        y += (rng() - 0.5) * 32;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });

  tex.caveTile = makeTex(128, (ctx, s) => {
    const rng = mulberry32(110);
    ctx.fillStyle = "#2b2c36";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(68,72,88,0.45)" : "rgba(22,22,28,0.55)";
      ctx.beginPath();
      ctx.ellipse(rng() * s, rng() * s, 6 + rng() * 12, 5 + rng() * 9, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(110,210,255,0.45)";
    for (let i = 0; i < 12; i++) ctx.fillRect(rng() * s, rng() * s, 2.5, 2.5);
  });

  /* -------- Bark, Foliage & Prop Skins -------- */
  function drawBark(ctx, s, base, light, groove, seed, glowStripe = null) {
    const rng = mulberry32(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    for (let x = 4; x < s; x += 8) {
      ctx.fillStyle = rng() > 0.45 ? groove : light;
      ctx.globalAlpha = 0.42;
      ctx.fillRect(x + (rng() - 0.5) * 3, 0, 2 + rng() * 3, s);
    }
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 18; i++) {
      const bx = rng() * s;
      const by = rng() * s;
      ctx.strokeStyle = glowStripe && i % 4 === 0 ? glowStripe : groove;
      ctx.lineWidth = glowStripe && i % 4 === 0 ? 2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + (rng() - 0.5) * 6, by + 16, bx, by + 32);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  tex.barkWood = makeTex(128, (c, s) => drawBark(c, s, "#5a3d27", "#745238", "#352214", 301));
  tex.barkFrost = makeTex(128, (c, s) => drawBark(c, s, "#697b82", "#b8dce8", "#3c4b52", 302));
  tex.barkMystic = makeTex(128, (c, s) => drawBark(c, s, "#2f274d", "#4b3e78", "#1a142d", 303, "#6ff5ff"));

  function drawFoliage(ctx, s, base, hi, lo, seed, sparkle = null) {
    const rng = mulberry32(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) {
      const x = rng() * s;
      const y = rng() * s;
      ctx.fillStyle = rng() > 0.48 ? hi : lo;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(x, y, 5 + rng() * 8, 3 + rng() * 5, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    if (sparkle) {
      ctx.fillStyle = sparkle;
      ctx.globalAlpha = 0.78;
      for (let i = 0; i < 18; i++) ctx.fillRect(rng() * s, rng() * s, 2.5, 2.5);
    }
    ctx.globalAlpha = 1;
  }

  tex.foliagePine = makeTex(128, (c, s) => drawFoliage(c, s, "#32572b", "#497d3e", "#1e3819", 311));
  tex.foliageFrost = makeTex(128, (c, s) => drawFoliage(c, s, "#c8e0e4", "#f4fcff", "#88b0ba", 312, "#ffffff"));
  tex.foliageMystic = makeTex(128, (c, s) => drawFoliage(c, s, "#2c9ea6", "#76f8ff", "#4c389a", 313, "#e4b8ff"));

  tex.woodPlank = makeTex(128, (ctx, s) => {
    const rng = mulberry32(321);
    ctx.fillStyle = "#7b5334";
    ctx.fillRect(0, 0, s, s);
    const h = 32;
    for (let row = 0; row < 4; row++) {
      const y = row * h;
      ctx.fillStyle = row % 2 === 0 ? "rgba(255,220,175,0.08)" : "rgba(35,18,8,0.12)";
      ctx.fillRect(0, y, s, h);
      ctx.fillStyle = "#3a2210";
      ctx.fillRect(0, y + h - 2, s, 2);
      ctx.fillStyle = "rgba(235,190,140,0.22)";
      ctx.fillRect(0, y, s, 2);
      ctx.strokeStyle = "rgba(55,30,12,0.38)";
      ctx.lineWidth = 1.2;
      for (let g = 0; g < 3; g++) {
        const gy = y + 6 + g * 8;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.quadraticCurveTo(s * 0.5, gy + (rng() - 0.5) * 8, s, gy);
        ctx.stroke();
      }
      ctx.fillStyle = "#2a2d34";
      ctx.beginPath();
      ctx.arc(8, y + h / 2, 2, 0, Math.PI * 2);
      ctx.arc(s - 8, y + h / 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  function drawShingles(ctx, s, base, hi, lo, seed) {
    const rng = mulberry32(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    const rw = 32;
    const rh = 24;
    for (let row = 0; row < Math.ceil(s / rh); row++) {
      const off = (row % 2) * (rw / 2);
      for (let col = -1; col < Math.ceil(s / rw) + 1; col++) {
        const x = col * rw + off;
        const y = row * rh;
        ctx.fillStyle = rng() > 0.5 ? hi : lo;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x + 2, y + 2, rw - 4, rh - 5);
        ctx.globalAlpha = 0.7;
        ctx.strokeStyle = "rgba(15,15,20,0.55)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, rw - 2, rh - 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  tex.roofShingle = makeTex(128, (c, s) => drawShingles(c, s, "#6a3b26", "#8c5234", "#482414", 331));
  tex.roofSlate = makeTex(128, (c, s) => drawShingles(c, s, "#345b88", "#5084ba", "#223b5c", 332));

  tex.stoneBrick = makeTex(128, (ctx, s) => {
    const rng = mulberry32(341);
    ctx.fillStyle = "#6c7078";
    ctx.fillRect(0, 0, s, s);
    const rw = 32;
    const rh = 24;
    for (let row = 0; row < 6; row++) {
      const off = (row % 2) * 16;
      for (let col = -1; col < 5; col++) {
        const x = col * rw + off;
        const y = row * rh;
        ctx.fillStyle = rng() > 0.48 ? "#7d828c" : "#5d616a";
        ctx.fillRect(x + 2, y + 2, rw - 4, rh - 4);
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fillRect(x + 2, y + 2, rw - 4, 2);
        ctx.fillStyle = "rgba(20,22,28,0.45)";
        ctx.fillRect(x, y + rh - 2, rw, 2);
        ctx.fillRect(x + rw - 2, y, 2, rh);
      }
    }
  });

  tex.iceCrystal = makeTex(128, (ctx, s) => {
    const rng = mulberry32(351);
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, "#d8f6ff");
    grad.addColorStop(0.5, "#92d8f0");
    grad.addColorStop(1, "#c4f0ff");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const x1 = rng() * s;
      const y1 = rng() * s;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + (rng() - 0.5) * 60, y1 + (rng() - 0.5) * 60);
      ctx.stroke();
    }
  });

  tex.obsidianLava = makeTex(128, (ctx, s) => {
    const rng = mulberry32(352);
    ctx.fillStyle = "#1d1418";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#ff6820";
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      let x = rng() * s;
      let y = rng() * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        x += (rng() - 0.5) * 34;
        y += (rng() - 0.5) * 34;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });

  function drawMetal(ctx, s, c1, c2, c3, rivetColor) {
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, c1);
    grad.addColorStop(0.45, c2);
    grad.addColorStop(0.55, c3);
    grad.addColorStop(1, c1);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, s - 8, s - 8);
    ctx.strokeStyle = "rgba(0,0,0,0.32)";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, s - 4, s - 4);
    ctx.fillStyle = rivetColor;
    [10, s - 10].forEach((x) => {
      [10, s - 10].forEach((y) => {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }

  tex.metalSteel = makeTex(128, (c, s) => drawMetal(c, s, "#8b949e", "#c8d0d8", "#6f7782", "#3a4048"));
  tex.metalGold = makeTex(128, (c, s) => drawMetal(c, s, "#c8962a", "#ffe270", "#9c6d14", "#6e4b0a"));
  tex.metalObsidian = makeTex(128, (c, s) => drawMetal(c, s, "#262030", "#4f4268", "#16121d", "#9a70ff"));
  tex.metalFrost = makeTex(128, (c, s) => drawMetal(c, s, "#4b9ec8", "#b2f2ff", "#2e6d94", "#dffaff"));

  function drawFur(ctx, s, base, hi, lo, seed, spots = null) {
    const rng = mulberry32(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = rng() > 0.45 ? hi : lo;
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.ellipse(rng() * s, rng() * s, 5 + rng() * 7, 3 + rng() * 4, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (spots) {
      ctx.fillStyle = spots;
      ctx.globalAlpha = 0.75;
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.arc(rng() * s, rng() * s, 3 + rng() * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  tex.furWool = makeTex(128, (c, s) => drawFur(c, s, "#ebe6da", "#ffffff", "#d2cab8", 361));
  tex.furWolf = makeTex(128, (c, s) => drawFur(c, s, "#2f3138", "#484c56", "#1d1e24", 362));
  tex.furBear = makeTex(128, (c, s) => drawFur(c, s, "#e6eff2", "#ffffff", "#bfd6de", 363));
  tex.furMammoth = makeTex(128, (c, s) => drawFur(c, s, "#6b4f34", "#8a6745", "#4c3621", 364));
  tex.furDeer = makeTex(128, (c, s) => drawFur(c, s, "#9c744c", "#b88e60", "#7c5836", 365, "#efe2c8"));

  tex.clothRobe = makeTex(128, (ctx, s) => {
    ctx.fillStyle = "#221826";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 2;
    for (let i = 0; i < s; i += 10) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, s);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(180,50,60,0.55)";
    ctx.fillRect(0, s - 14, s, 8);
  });

  tex.boneTex = makeTex(128, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, "#ede5d2");
    grad.addColorStop(0.5, "#dcd2bc");
    grad.addColorStop(1, "#ede5d2");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(120,105,82,0.28)";
    ctx.lineWidth = 1.5;
    for (let y = 16; y < s; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y + 6);
      ctx.stroke();
    }
  });

  tex.zombieSkin = makeTex(128, (ctx, s) => {
    drawFur(ctx, s, "#5a7c4b", "#72995f", "#3e5834", 371);
    ctx.strokeStyle = "#352824";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 36);
    ctx.lineTo(84, 52);
    ctx.stroke();
  });

  tex.waterRipple = makeTex(128, (ctx, s) => {
    ctx.fillStyle = "#3478ac";
    ctx.fillRect(0, 0, s, s);
    const rng = mulberry32(381);
    ctx.strokeStyle = "rgba(190,238,255,0.45)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(rng() * s, rng() * s, 10 + rng() * 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  /* -------- FX, Decals & Sky -------- */
  tex.contactShadow = makeTex(
    128,
    (ctx, s) => {
      const half = s / 2;
      const g = ctx.createRadialGradient(half, half, 4, half, half, half - 2);
      g.addColorStop(0, "rgba(4,8,10,0.52)");
      g.addColorStop(0.55, "rgba(4,8,10,0.28)");
      g.addColorStop(1, "rgba(4,8,10,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    },
    { repeat: false }
  );

  tex.magicRuneRing = makeTex(
    256,
    (ctx, s) => {
      const half = s / 2;
      const g = ctx.createRadialGradient(half, half, 12, half, half, half - 4);
      g.addColorStop(0, "rgba(255,255,255,0.45)");
      g.addColorStop(0.75, "rgba(255,255,255,0.18)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);

      ctx.strokeStyle = "rgba(255,255,255,0.92)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(half, half, half - 18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(half, half, half - 36, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        for (let i = 0; i <= 4; i++) {
          const a = (i / 4) * Math.PI * 2 + (k * Math.PI) / 4;
          const x = half + Math.cos(a) * (half - 38);
          const y = half + Math.sin(a) * (half - 38);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.fillStyle = "rgba(255,255,255,0.95)";
        ctx.beginPath();
        ctx.arc(half + Math.cos(a) * (half - 27), half + Math.sin(a) * (half - 27), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeat: false }
  );

  tex.portalSwirl = makeTex(
    256,
    (ctx, s) => {
      const half = s / 2;
      const g = ctx.createRadialGradient(half, half, 4, half, half, half - 6);
      g.addColorStop(0, "rgba(255,255,255,0.95)");
      g.addColorStop(0.55, "rgba(255,255,255,0.68)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(half, half, half - 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 5;
      for (let arm = 0; arm < 3; arm++) {
        const baseA = (arm / 3) * Math.PI * 2;
        ctx.beginPath();
        for (let t = 0; t <= 24; t++) {
          const frac = t / 24;
          const r = 8 + frac * (half - 22);
          const a = baseA + frac * Math.PI * 2.2;
          const x = half + Math.cos(a) * r;
          const y = half + Math.sin(a) * r;
          if (t === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    },
    { repeat: false }
  );

  tex.skyGradient = makeTex(
    128,
    (ctx, s) => {
      const g = ctx.createLinearGradient(0, 0, 0, s);
      g.addColorStop(0, "#4e5c78");
      g.addColorStop(0.36, "#96adc8");
      g.addColorStop(0.55, "#ffffff");
      g.addColorStop(0.75, "#c2ccd8");
      g.addColorStop(1, "#5c6878");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    },
    { repeat: false }
  );

  tex.stainedGlass = makeTex(
    128,
    (ctx, s) => {
      const half = s / 2;
      ctx.fillStyle = "#181a24";
      ctx.beginPath();
      ctx.arc(half, half, half - 2, 0, Math.PI * 2);
      ctx.fill();
      const palette = ["#ff5c7a", "#5ec2ff", "#ffd85e", "#7af0a8", "#b97aff", "#ff9b4a"];
      for (let i = 0; i < 6; i++) {
        const a1 = (i / 6) * Math.PI * 2;
        const a2 = ((i + 1) / 6) * Math.PI * 2;
        ctx.fillStyle = palette[i];
        ctx.beginPath();
        ctx.moveTo(half, half);
        ctx.arc(half, half, half - 8, a1 + 0.05, a2 - 0.05);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#ffe89a";
      ctx.beginPath();
      ctx.arc(half, half, 14, 0, Math.PI * 2);
      ctx.fill();
    },
    { repeat: false }
  );

  /* -------- Procedural Companion & Player Skins -------- */
  function getOutfitTexture(hexColor, isAI = false) {
    const key = `${hexColor}_${isAI ? 1 : 0}`;
    if (outfitCache.has(key)) return outfitCache.get(key);
    const rgb = hexToRgb(hexColor);
    const t = makeTex(
      128,
      (ctx, s) => {
        const g = ctx.createLinearGradient(0, 0, 0, s);
        g.addColorStop(0, rgbStr(rgb, 1.08));
        g.addColorStop(0.7, rgbStr(rgb, 0.92));
        g.addColorStop(1, rgbStr(rgb, 0.72));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);

        // Collar V & inner shirt
        ctx.fillStyle = isAI ? "#121a28" : "#efe6d4";
        ctx.beginPath();
        ctx.moveTo(42, 0);
        ctx.lineTo(86, 0);
        ctx.lineTo(64, 30);
        ctx.closePath();
        ctx.fill();

        // Shoulder straps & pocket detail
        ctx.fillStyle = isAI ? "rgba(110,245,255,0.45)" : "rgba(52,34,20,0.45)";
        ctx.fillRect(10, 0, 14, s - 28);
        ctx.fillRect(s - 24, 0, 14, s - 28);

        if (isAI) {
          ctx.strokeStyle = "#8cf6ff";
          ctx.lineWidth = 2.5;
          ctx.strokeRect(18, 22, s - 36, s - 56);
          ctx.fillStyle = "#8cf6ff";
          ctx.beginPath();
          ctx.arc(64, 54, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(64, 54, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = rgbStr(rgb, 0.72);
          ctx.fillRect(28, 42, 24, 24);
          ctx.strokeStyle = "rgba(255,245,220,0.35)";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(28, 42, 24, 24);
          // Gold emblem button
          ctx.fillStyle = "#f2c864";
          ctx.beginPath();
          ctx.arc(84, 52, 6, 0, Math.PI * 2);
          ctx.fill();
        }

        // Belt & buckle
        ctx.fillStyle = isAI ? "#1b2434" : "#3b2414";
        ctx.fillRect(0, s - 28, s, 14);
        ctx.fillStyle = isAI ? "#7ae8ff" : "#e8be52";
        ctx.fillRect(52, s - 30, 24, 18);
        ctx.fillStyle = isAI ? "#0d1624" : "#3b2414";
        ctx.fillRect(58, s - 25, 12, 8);
      },
      { repeat: false }
    );
    outfitCache.set(key, t);
    return t;
  }

  function getFaceTexture({ isAI = false, isPlayer = false, accentHex = 0x6ff5ff, styleIdx = 0 } = {}) {
    const key = `${isPlayer ? "p" : isAI ? "ai" : "h"}_${accentHex}_${styleIdx}`;
    if (faceCache.has(key)) return faceCache.get(key);
    const accRgb = hexToRgb(accentHex);

    const t = makeTex(
      128,
      (ctx, s) => {
        if (isPlayer) {
          ctx.fillStyle = "#191c26";
          ctx.fillRect(0, 0, s, s);
          ctx.fillStyle = "#0e1018";
          ctx.fillRect(10, 22, s - 20, s - 36);
          // Gold ranger visor trim
          ctx.strokeStyle = "#e8a84e";
          ctx.lineWidth = 4;
          ctx.strokeRect(10, 22, s - 20, s - 36);
          // Glowing stylized eyes
          [40, 88].forEach((ex) => {
            ctx.fillStyle = "#ffe58f";
            ctx.beginPath();
            ctx.ellipse(ex, 56, 11, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(ex - 3, 52, 3.5, 0, Math.PI * 2);
            ctx.fill();
          });
          // Mask scarf fold
          ctx.fillStyle = "#2b2f3f";
          ctx.fillRect(12, 78, s - 24, 34);
          return;
        }

        if (isAI) {
          ctx.fillStyle = "#161b28";
          ctx.fillRect(0, 0, s, s);
          // Glass visor
          const vg = ctx.createLinearGradient(0, 20, 0, 102);
          vg.addColorStop(0, "#1d273c");
          vg.addColorStop(1, "#0b101b");
          ctx.fillStyle = vg;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(12, 22, s - 24, 78, 18);
          else ctx.rect(12, 22, s - 24, 78);
          ctx.fill();
          ctx.strokeStyle = rgbStr(accRgb, 1.15);
          ctx.lineWidth = 3.5;
          ctx.stroke();

          // Glowing LED anime eyes
          [42, 86].forEach((ex) => {
            ctx.fillStyle = rgbStr(accRgb, 1.2);
            ctx.beginPath();
            ctx.ellipse(ex, 58, 10, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(ex - 3, 52, 4, 0, Math.PI * 2);
            ctx.fill();
          });
          // Tech smile bar
          ctx.strokeStyle = rgbStr(accRgb, 1.1);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(64, 72, 14, 0.2 * Math.PI, 0.8 * Math.PI);
          ctx.stroke();
          return;
        }

        // Stylized friendly human adventurer face
        const skinPalette = [
          ["#f8d8be", "#e8bfa0"],
          ["#f2c8a2", "#dcae84"],
          ["#fae0cc", "#ebcab0"],
          ["#d8a47b", "#bd865c"],
        ];
        const [skinTop, skinBot] = skinPalette[styleIdx % skinPalette.length];
        const sg = ctx.createLinearGradient(0, 0, 0, s);
        sg.addColorStop(0, skinTop);
        sg.addColorStop(1, skinBot);
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, s, s);

        // Soft cheek blush
        ctx.fillStyle = "rgba(242,118,118,0.34)";
        ctx.beginPath();
        ctx.ellipse(26, 76, 11, 7, 0, 0, Math.PI * 2);
        ctx.ellipse(102, 76, 11, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Expressive eyes with iris + specular catchlights
        const eyeColors = ["#2c4a70", "#4f3624", "#2f6b4f", "#5e3c78"];
        const iris = eyeColors[styleIdx % eyeColors.length];
        [40, 88].forEach((ex) => {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.ellipse(ex, 58, 12, 15, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = iris;
          ctx.beginPath();
          ctx.ellipse(ex, 59, 8.5, 11.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#16161c";
          ctx.beginPath();
          ctx.ellipse(ex, 60, 4.8, 6.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(ex - 3.5, 53, 3.4, 0, Math.PI * 2);
          ctx.arc(ex + 3, 64, 1.8, 0, Math.PI * 2);
          ctx.fill();
        });

        // Eyebrows
        ctx.strokeStyle = "#3a2414";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(28, 37);
        ctx.quadraticCurveTo(40, 32, 51, 37);
        ctx.moveTo(77, 37);
        ctx.quadraticCurveTo(88, 32, 100, 37);
        ctx.stroke();

        // Warm smile
        ctx.strokeStyle = "#7a3b34";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(64, 80, 15, 0.18 * Math.PI, 0.82 * Math.PI);
        ctx.stroke();
      },
      { repeat: false }
    );
    faceCache.set(key, t);
    return t;
  }

  const shadowGeo = tagShared(new THREE.PlaneGeometry(1, 1));
  const shadowMat = tagShared(
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    })
  );

  function disposeAll() {
    for (let i = 0; i < allTextures.length; i++) {
      allTextures[i].dispose();
    }
    allTextures.length = 0;
    outfitCache.clear();
    faceCache.clear();
    shadowGeo.dispose();
    shadowMat.dispose();
  }

  return {
    tex,
    shadowGeo,
    shadowMat,
    getOutfitTexture,
    getFaceTexture,
    disposeAll,
  };
}
