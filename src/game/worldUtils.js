import * as THREE from "three";
import { CLEARING_BIOME_R } from "./constants.js";

export const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v));
export const rand = (a, b) => a + Math.random() * (b - a);
export const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

// 五個生物群系（北=寒冷、東=火山、南=沙漠、西南=神秘水晶林、西=邪教）
export function biomeOf(x, z) {
  const r = Math.hypot(x, z);
  if (r < CLEARING_BIOME_R) return "clearing";
  const ang = (Math.atan2(x, -z) * 180) / Math.PI; // 0=北, 90=東, ±180=南, -90=西
  if (ang > -45 && ang <= 45) return "cold";
  if (ang > 45 && ang <= 135) return "volcanic";
  if (ang > -110 && ang <= -45) return "cult";
  if (ang > -155 && ang <= -110) return "mystic";
  return "desert";
}

export function detectTouch() {
  if (typeof window === "undefined") return false;
  return "ontouchstart" in window || navigator.maxTouchPoints > 0;
}

/**
 * Safely disposes mesh geometries, materials, and non-shared textures
 * while skipping pooled assets tagged with userData.shared === true.
 */
export function disposeMesh(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    if (o.geometry && !o.geometry.userData?.shared) {
      o.geometry.dispose();
    }
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (!m || m.userData?.shared) return;
        if (m.map && !m.map.userData?.shared) m.map.dispose();
        m.dispose();
      });
    }
  });
}

export function markShared(resource) {
  if (!resource) return resource;
  resource.userData = { ...(resource.userData || {}), shared: true };
  return resource;
}

/**
 * Shared geometry/material pool for high-count world props (trees, rocks, tufts, tracers).
 * Reduces GPU buffer duplication and startup lag significantly.
 */
export function createSharedAssets(skins) {
  const t = skins ? skins.tex : null;
  const geo = {
    treeTrunk: markShared(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 7)),
    treeCones: [
      markShared(new THREE.ConeGeometry(1.35, 1.65, 8)),
      markShared(new THREE.ConeGeometry(1.02, 1.6, 8)),
      markShared(new THREE.ConeGeometry(0.68, 1.55, 8)),
    ],
    rockIco: markShared(new THREE.IcosahedronGeometry(0.55, 0)),
    emberSphere: markShared(new THREE.SphereGeometry(0.08, 6, 6)),
    deadTrunk: markShared(new THREE.CylinderGeometry(0.12, 0.2, 2.4, 6)),
    deadBranch: markShared(new THREE.CylinderGeometry(0.04, 0.06, 0.85, 5)),
    crystalShard: markShared(new THREE.OctahedronGeometry(0.42, 0)),
    mushroomCap: markShared(new THREE.ConeGeometry(0.36, 0.3, 8)),
    mushroomStem: markShared(new THREE.CylinderGeometry(0.08, 0.12, 0.4, 6)),
    grassBlade: markShared(new THREE.ConeGeometry(0.065, 0.38, 4)),
    tracerUnit: markShared(new THREE.CylinderGeometry(0.035, 0.035, 1, 5)),
    shadowDisc: skins ? skins.shadowGeo : markShared(new THREE.PlaneGeometry(1, 1)),
  };

  const mat = {
    trunkWood: markShared(new THREE.MeshLambertMaterial({ color: t ? 0xffffff : 0x4a3524, map: t ? t.barkWood : null })),
    trunkFrost: markShared(new THREE.MeshLambertMaterial({ color: t ? 0xffffff : 0x5a6b6e, map: t ? t.barkFrost : null })),
    trunkMystic: markShared(new THREE.MeshLambertMaterial({ color: t ? 0xffffff : 0x2c2448, map: t ? t.barkMystic : null })),
    leaves: [
      markShared(new THREE.MeshLambertMaterial({ color: t ? 0xd8f0d0 : 0x2f4a2a, map: t ? t.foliagePine : null })),
      markShared(new THREE.MeshLambertMaterial({ color: t ? 0xffffff : 0x3a5c33, map: t ? t.foliagePine : null })),
      markShared(new THREE.MeshLambertMaterial({ color: t ? 0xbcd8b4 : 0x27401f, map: t ? t.foliagePine : null })),
    ],
    leafFrost: markShared(new THREE.MeshLambertMaterial({ color: t ? 0xffffff : 0xd8e6e6, map: t ? t.foliageFrost : null })),
    leafMystic: [
      markShared(new THREE.MeshLambertMaterial({ color: t ? 0xaaf8f4 : 0x3ad8c8, map: t ? t.foliageMystic : null })),
      markShared(new THREE.MeshLambertMaterial({ color: t ? 0xcab8ff : 0x7b5ef0, map: t ? t.foliageMystic : null })),
    ],
    iceRock: markShared(
      new THREE.MeshStandardMaterial({
        color: t ? 0xffffff : 0xe8f2f4,
        map: t ? t.iceCrystal : null,
        roughness: 0.25,
        metalness: 0.15,
      })
    ),
    volcanicRock: markShared(
      new THREE.MeshLambertMaterial({ color: t ? 0xffffff : 0x2a1a16, map: t ? t.obsidianLava : null })
    ),
    ember: markShared(new THREE.MeshBasicMaterial({ color: 0xff6a2e })),
    deadWood: markShared(new THREE.MeshLambertMaterial({ color: 0x3c3246, map: t ? t.barkWood : null })),
    brokenWall: markShared(
      new THREE.MeshLambertMaterial({ color: t ? 0xe8d4a4 : 0xcdb37a, map: t ? t.stoneBrick : null })
    ),
    crystalGlow: markShared(new THREE.MeshBasicMaterial({ color: 0x6ff5ff })),
    crystalViolet: markShared(new THREE.MeshBasicMaterial({ color: 0xb67bff })),
    mushroomStem: markShared(new THREE.MeshLambertMaterial({ color: 0xd8eef5 })),
    grassTuft: markShared(new THREE.MeshLambertMaterial({ color: t ? 0xd2f0c4 : 0x3e6b35, map: t ? t.foliagePine : null })),
    shadow: skins
      ? skins.shadowMat
      : markShared(new THREE.MeshBasicMaterial({ color: 0x05080a, transparent: true, opacity: 0.35, depthWrite: false })),
  };

  function disposeAll() {
    Object.values(geo).forEach((g) => {
      if (Array.isArray(g)) g.forEach((x) => x.dispose());
      else g.dispose();
    });
    Object.values(mat).forEach((m) => {
      if (Array.isArray(m)) m.forEach((x) => x.dispose());
      else m.dispose();
    });
  }

  return { geo, mat, disposeAll };
}

export function createNameSprite(text, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const accent = color || "#ffffff";
  ctx.font = "bold 32px system-ui, -apple-system, 'PingFang TC', 'Microsoft JhengHei', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(8,14,12,0.72)";
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(10, 10, 236, 44, 14);
  else ctx.rect(10, 10, 236, 44);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(0,0,0,0.65)";
  ctx.fillText(text, 129, 34);
  ctx.fillStyle = accent;
  ctx.fillText(text, 128, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.15, 0.29, 1);
  sprite.renderOrder = 999;
  return sprite;
}
