import * as THREE from "three";
import { rand } from "./worldUtils.js";

/**
 * 3D mesh builders for v98/v99 content:
 * - Mystic Grove props & Crystal Altar
 * - Frost Titan Boss
 * - Weapons: Frost Staff, Thunder Axe, Vampire Scythe
 * - Armors: Crystal Crown, Frost Plate
 * - Structures: Healing Totem, Fire Beacon
 */

export function createMysticTree(shared, skins) {
  const g = new THREE.Group();
  if (shared?.geo?.shadowDisc && shared?.mat?.shadow) {
    const sh = new THREE.Mesh(shared.geo.shadowDisc, shared.mat.shadow);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    sh.scale.setScalar(2.8);
    g.add(sh);
  }
  const trunk = new THREE.Mesh(shared.geo.treeTrunk, shared.mat.trunkMystic);
  trunk.position.y = 1.1;
  g.add(trunk);
  const leafMat = shared.mat.leafMystic[Math.floor(Math.random() * shared.mat.leafMystic.length)];
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(shared.geo.treeCones[i], leafMat);
    cone.position.y = 2.1 + i * 1.15;
    g.add(cone);
  }
  const crystal = new THREE.Mesh(shared.geo.crystalShard, shared.mat.crystalGlow);
  crystal.scale.setScalar(0.55);
  crystal.position.y = 5.4;
  g.add(crystal);
  const s = rand(0.85, 1.3);
  g.scale.set(s, s, s);
  g.rotation.y = rand(0, Math.PI * 2);
  return g;
}

export function createGlowMushroom(shared) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const sub = new THREE.Group();
    const stem = new THREE.Mesh(shared.geo.mushroomStem, shared.mat.mushroomStem);
    stem.position.y = 0.2;
    sub.add(stem);
    const cap = new THREE.Mesh(
      shared.geo.mushroomCap,
      i % 2 === 0 ? shared.mat.crystalGlow : shared.mat.crystalViolet
    );
    cap.position.y = 0.44;
    sub.add(cap);
    const spot = new THREE.Mesh(
      shared.geo.emberSphere,
      i % 2 === 0 ? shared.mat.crystalViolet : shared.mat.crystalGlow
    );
    spot.scale.setScalar(0.65);
    spot.position.set(0.14, 0.45, 0.14);
    sub.add(spot);
    const sc = rand(0.7, 1.35);
    sub.scale.setScalar(sc);
    sub.position.set(rand(-0.5, 0.5), 0, rand(-0.5, 0.5));
    g.add(sub);
  }
  return g;
}

export function createMysticAltarMesh(skins) {
  const g = new THREE.Group();
  const t = skins ? skins.tex : null;
  const stoneMat = new THREE.MeshLambertMaterial({ color: t ? 0x9b90c8 : 0x3b3556, map: t ? t.stoneBrick : null });
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 3.05, 0.38, 10), stoneMat);
  base1.position.y = 0.19;
  g.add(base1);
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.15, 0.36, 10), stoneMat);
  base2.position.y = 0.54;
  g.add(base2);

  if (t?.magicRuneRing) {
    const runeDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 5.8),
      new THREE.MeshBasicMaterial({ map: t.magicRuneRing, color: 0x72f8ff, transparent: true, opacity: 0.78, depthWrite: false })
    );
    runeDisc.rotation.x = -Math.PI / 2;
    runeDisc.position.y = 0.05;
    g.add(runeDisc);
  }

  // 中央懸浮水晶
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.76, 0),
    new THREE.MeshBasicMaterial({ color: 0x78f8ff })
  );
  core.position.y = 2.05;
  core.name = "mysticCore";
  g.add(core);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.065, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xb67bff })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.05;
  ring.name = "mysticRing";
  g.add(ring);

  // 四根符文水晶柱
  const pillarMat = new THREE.MeshLambertMaterial({ color: t ? 0x8e84bc : 0x4b4270, map: t ? t.stoneBrick : null });
  const tipMat = new THREE.MeshBasicMaterial({ color: 0x6ff5ff });
  const trimMat = new THREE.MeshBasicMaterial({ color: 0xc088ff });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(a) * 2.1;
    const pz = Math.sin(a) * 2.1;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.95, 7), pillarMat);
    pillar.position.set(px, 0.98, pz);
    g.add(pillar);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 7), trimMat);
    band.position.set(px, 1.65, pz);
    g.add(band);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), tipMat);
    tip.position.set(px, 2.15, pz);
    g.add(tip);
  }

  const light = new THREE.PointLight(0x6ff5ff, 1.8, 18, 2);
  light.position.set(0, 2.5, 0);
  g.add(light);
  return g;
}

export function createFrostTitanMesh(skins) {
  const g = new THREE.Group();
  const t = skins ? skins.tex : null;
  if (skins) {
    const sh = new THREE.Mesh(skins.shadowGeo, skins.shadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    sh.scale.setScalar(3.2);
    g.add(sh);
  }
  const iceMat = new THREE.MeshStandardMaterial({
    color: t ? 0xdff6ff : 0x8ce2ff,
    map: t ? t.iceCrystal : null,
    roughness: 0.22,
    metalness: 0.2,
  });
  const darkIceMat = new THREE.MeshStandardMaterial({
    color: t ? 0x72b6de : 0x3b78a8,
    map: t ? t.metalFrost : null,
    roughness: 0.35,
    metalness: 0.35,
  });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xdaf8ff });

  // 雙腿與戰靴
  [-0.55, 0.55].forEach((sx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), darkIceMat);
    leg.position.set(sx, 0.75, 0);
    g.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.36, 0.7), iceMat);
    boot.position.set(sx, 0.18, 0.06);
    g.add(boot);
  });

  // 巨大胸膛與符文核心
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.9, 1.15), iceMat);
  torso.position.y = 2.35;
  g.add(torso);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.28, 1.22), darkIceMat);
  belt.position.y = 1.56;
  g.add(belt);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), coreMat);
  core.position.set(0, 2.4, 0.62);
  g.add(core);

  // 冰晶雙肩與護臂
  [-1.28, 1.28].forEach((sx) => {
    const shoulder = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.1, 6), iceMat);
    shoulder.position.set(sx, 3.3, 0);
    shoulder.rotation.z = sx > 0 ? -0.35 : 0.35;
    g.add(shoulder);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.65, 0.52), darkIceMat);
    arm.position.set(sx * 1.05, 2.25, 0.15);
    g.add(arm);
    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 0.6), iceMat);
    gauntlet.position.set(sx * 1.05, 1.55, 0.18);
    g.add(gauntlet);
  });

  // 頭與冰冠
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.9), iceMat);
  head.position.y = 3.75;
  g.add(head);
  [-0.22, 0.22].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.08), coreMat);
    eye.position.set(ex, 3.82, 0.45);
    g.add(eye);
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const crownSpike = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.62, 4), coreMat);
    crownSpike.position.set(Math.cos(a) * 0.36, 4.44, Math.sin(a) * 0.36);
    g.add(crownSpike);
  }

  // 環繞冰環
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.085, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0x7ae8ff })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 2.6;
  halo.name = "frostHalo";
  g.add(halo);

  return g;
}

export function createV98WeaponMesh(type, skins) {
  const t = skins ? skins.tex : null;
  if (type === "froststaff") {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.044, 1.45, 8),
      new THREE.MeshStandardMaterial({ color: 0x5aa8dc, map: t ? t.metalFrost : null, roughness: 0.3, metalness: 0.4 })
    );
    shaft.position.y = 0.72;
    g.add(shaft);
    const guard = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.22, 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: t ? t.iceCrystal : null, roughness: 0.25 })
    );
    guard.position.y = 1.34;
    guard.rotation.x = Math.PI;
    g.add(guard);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: 0x7ae8ff })
    );
    gem.position.y = 1.56;
    g.add(gem);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.026, 6, 14),
      new THREE.MeshBasicMaterial({ color: 0xd8f8ff })
    );
    ring.position.y = 1.56;
    g.add(ring);
    return g;
  }
  if (type === "thunderaxe") {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.046, 1.35, 8),
      new THREE.MeshLambertMaterial({ color: 0x6e4a2c, map: t ? t.barkWood : null })
    );
    handle.position.y = 0.68;
    g.add(handle);
    const pommel = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xffe45e, map: t ? t.metalGold : null, metalness: 0.7, roughness: 0.25 })
    );
    pommel.position.y = 0.02;
    g.add(pommel);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xa8c2dc, map: t ? t.metalSteel : null, metalness: 0.65, roughness: 0.25 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.09), headMat);
    blade.position.set(0, 1.22, 0);
    g.add(blade);
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffe45e });
    [-0.33, 0.33].forEach((ex) => {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.42, 0.11), edgeMat);
      edge.position.set(ex, 1.22, 0);
      g.add(edge);
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), edgeMat);
    core.position.set(0, 1.22, 0.07);
    g.add(core);
    return g;
  }
  if (type === "vampirescythe") {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.04, 1.55, 7),
      new THREE.MeshStandardMaterial({ color: 0x5c3648, map: t ? t.metalObsidian : null, roughness: 0.35, metalness: 0.45 })
    );
    shaft.position.y = 0.78;
    g.add(shaft);
    const collar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      new THREE.MeshBasicMaterial({ color: 0xff3050 })
    );
    collar.position.y = 1.48;
    g.add(collar);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xd02042, map: t ? t.metalSteel : null, metalness: 0.55, roughness: 0.25 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.15, 0.05), bladeMat);
    b1.position.set(0.3, 1.48, 0);
    b1.rotation.z = -0.18;
    g.add(b1);
    const b2 = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.44, 5), new THREE.MeshBasicMaterial({ color: 0xff4060 }));
    b2.position.set(0.64, 1.32, 0);
    b2.rotation.z = -2.35;
    g.add(b2);
    return g;
  }
  return null;
}

export function createV98ArmorMesh(type, skins) {
  const t = skins ? skins.tex : null;
  if (type === "crystalcrown") {
    const g = new THREE.Group();
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.048, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0x92f0ff, map: t ? t.metalFrost : null, metalness: 0.5, roughness: 0.25 })
    );
    band.rotation.x = Math.PI / 2;
    g.add(band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x8cf6ff : 0xc08cff })
      );
      spike.position.set(Math.cos(a) * 0.25, 0.13, Math.sin(a) * 0.25);
      g.add(spike);
    }
    return g;
  }
  if (type === "frostarmor") {
    const g = new THREE.Group();
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.68, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x88dcff, map: t ? t.metalFrost : null, metalness: 0.45, roughness: 0.28 })
    );
    g.add(plate);
    [-0.34, 0.34].forEach((sx) => {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 5), new THREE.MeshBasicMaterial({ color: 0xc2f6ff }));
      sp.position.set(sx, 0.36, 0);
      sp.rotation.z = sx > 0 ? -0.45 : 0.45;
      g.add(sp);
    });
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: 0xd8f8ff })
    );
    core.position.set(0, 0.05, 0.21);
    g.add(core);
    return g;
  }
  return null;
}

export function createTotemMesh(skins) {
  const g = new THREE.Group();
  const t = skins ? skins.tex : null;
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.48, 0.3, 7),
    new THREE.MeshLambertMaterial({ color: 0x8fa896, map: t ? t.stoneBrick : null })
  );
  base.position.y = 0.15;
  g.add(base);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.22, 1.5, 7),
    new THREE.MeshLambertMaterial({ color: 0x5c9674, map: t ? t.barkWood : null })
  );
  pole.position.y = 0.95;
  g.add(pole);
  const cross = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.14, 0.14),
    new THREE.MeshLambertMaterial({ color: 0x76b88e, map: t ? t.woodPlank : null })
  );
  cross.position.y = 1.48;
  g.add(cross);
  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.3, 0),
    new THREE.MeshBasicMaterial({ color: 0x4ade80 })
  );
  orb.position.y = 1.98;
  orb.name = "totemOrb";
  g.add(orb);
  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 20),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.48 })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.06;
  g.add(aura);
  return g;
}

export function createBeaconMesh(skins) {
  const g = new THREE.Group();
  const t = skins ? skins.tex : null;
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.36, 0.84),
    new THREE.MeshLambertMaterial({ color: 0x908070, map: t ? t.stoneBrick : null })
  );
  base.position.y = 0.18;
  g.add(base);
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.21, 2.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x786858, map: t ? t.metalSteel : null, metalness: 0.4, roughness: 0.4 })
  );
  pillar.position.y = 1.3;
  g.add(pillar);
  const cage = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.04, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2b85a, map: t ? t.metalGold : null, metalness: 0.6, roughness: 0.25 })
  );
  cage.rotation.x = Math.PI / 2;
  cage.position.y = 2.65;
  g.add(cage);
  const lantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.35, 0),
    new THREE.MeshBasicMaterial({ color: 0xffc857 })
  );
  lantern.position.y = 2.65;
  lantern.name = "beaconCore";
  g.add(lantern);
  const light = new THREE.PointLight(0xffb84d, 1.5, 16, 2);
  light.position.set(0, 2.7, 0);
  g.add(light);
  return g;
}
