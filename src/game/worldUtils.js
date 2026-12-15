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
export function createSharedAssets() {
  const geo = {
    treeTrunk: markShared(new THREE.CylinderGeometry(0.18, 0.26, 2.2, 6)),
    treeCones: [
      markShared(new THREE.ConeGeometry(1.3, 1.6, 7)),
      markShared(new THREE.ConeGeometry(0.98, 1.6, 7)),
      markShared(new THREE.ConeGeometry(0.66, 1.6, 7)),
    ],
    rockIco: markShared(new THREE.IcosahedronGeometry(0.55, 0)),
    emberSphere: markShared(new THREE.SphereGeometry(0.08, 6, 6)),
    deadTrunk: markShared(new THREE.CylinderGeometry(0.12, 0.18, 2.4, 5)),
    deadBranch: markShared(new THREE.CylinderGeometry(0.04, 0.06, 0.85, 4)),
    crystalShard: markShared(new THREE.OctahedronGeometry(0.42, 0)),
    mushroomCap: markShared(new THREE.ConeGeometry(0.35, 0.28, 7)),
    mushroomStem: markShared(new THREE.CylinderGeometry(0.08, 0.11, 0.4, 6)),
    grassBlade: markShared(new THREE.ConeGeometry(0.06, 0.34, 4)),
    tracerUnit: markShared(new THREE.CylinderGeometry(0.035, 0.035, 1, 5)),
  };

  const mat = {
    trunkWood: markShared(new THREE.MeshLambertMaterial({ color: 0x4a3524 })),
    trunkFrost: markShared(new THREE.MeshLambertMaterial({ color: 0x5a6b6e })),
    trunkMystic: markShared(new THREE.MeshLambertMaterial({ color: 0x2c2448 })),
    leaves: [
      markShared(new THREE.MeshLambertMaterial({ color: 0x2f4a2a })),
      markShared(new THREE.MeshLambertMaterial({ color: 0x3a5c33 })),
      markShared(new THREE.MeshLambertMaterial({ color: 0x27401f })),
    ],
    leafFrost: markShared(new THREE.MeshLambertMaterial({ color: 0xd8e6e6 })),
    leafMystic: [
      markShared(new THREE.MeshLambertMaterial({ color: 0x3ad8c8 })),
      markShared(new THREE.MeshLambertMaterial({ color: 0x7b5ef0 })),
    ],
    iceRock: markShared(new THREE.MeshLambertMaterial({ color: 0xe8f2f4 })),
    volcanicRock: markShared(new THREE.MeshLambertMaterial({ color: 0x2a1a16 })),
    ember: markShared(new THREE.MeshBasicMaterial({ color: 0xff6a2e })),
    deadWood: markShared(new THREE.MeshLambertMaterial({ color: 0x1c1620 })),
    brokenWall: markShared(new THREE.MeshLambertMaterial({ color: 0xcdb37a })),
    crystalGlow: markShared(new THREE.MeshBasicMaterial({ color: 0x6ff5ff })),
    crystalViolet: markShared(new THREE.MeshBasicMaterial({ color: 0xb67bff })),
    mushroomStem: markShared(new THREE.MeshLambertMaterial({ color: 0xd8eef5 })),
    grassTuft: markShared(new THREE.MeshLambertMaterial({ color: 0x3e6b35 })),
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
  ctx.font = "bold 34px 'Noto Sans TC', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(6,10,8,0.55)";
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(8, 12, 240, 40, 12);
  else ctx.rect(8, 12, 240, 40);
  ctx.fill();
  ctx.fillStyle = color || "#ffffff";
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.1, 0.28, 1);
  sprite.renderOrder = 999;
  return sprite;
}
