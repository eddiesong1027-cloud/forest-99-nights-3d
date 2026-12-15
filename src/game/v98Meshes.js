import * as THREE from "three";
import { rand } from "./worldUtils.js";

/**
 * 3D mesh builders for v98 content:
 * - Mystic Grove props & Crystal Altar
 * - Frost Titan Boss
 * - New Weapons: Frost Staff, Thunder Axe, Vampire Scythe
 * - New Armors: Crystal Crown, Frost Plate
 * - New Structures: Healing Totem, Fire Beacon
 */

export function createMysticTree(shared) {
  const g = new THREE.Group();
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
    const sc = rand(0.7, 1.35);
    sub.scale.setScalar(sc);
    sub.position.set(rand(-0.5, 0.5), 0, rand(-0.5, 0.5));
    g.add(sub);
  }
  return g;
}

export function createMysticAltarMesh() {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x3b3556 });
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.35, 8), stoneMat);
  base1.position.y = 0.175;
  g.add(base1);
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 0.35, 8), stoneMat);
  base2.position.y = 0.52;
  g.add(base2);

  // 中央懸浮水晶
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    new THREE.MeshBasicMaterial({ color: 0x6ff5ff })
  );
  core.position.y = 2.05;
  core.name = "mysticCore";
  g.add(core);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.06, 6, 18),
    new THREE.MeshBasicMaterial({ color: 0xb67bff })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.05;
  ring.name = "mysticRing";
  g.add(ring);

  // 四根水晶柱
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0x4b4270 });
  const tipMat = new THREE.MeshBasicMaterial({ color: 0x6ff5ff });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(a) * 2.1;
    const pz = Math.sin(a) * 2.1;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.9, 6), pillarMat);
    pillar.position.set(px, 0.95, pz);
    g.add(pillar);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), tipMat);
    tip.position.set(px, 2.1, pz);
    g.add(tip);
  }

  const light = new THREE.PointLight(0x6ff5ff, 1.8, 18, 2);
  light.position.set(0, 2.5, 0);
  g.add(light);
  return g;
}

export function createFrostTitanMesh() {
  const g = new THREE.Group();
  const iceMat = new THREE.MeshLambertMaterial({ color: 0x8ce2ff });
  const darkIceMat = new THREE.MeshLambertMaterial({ color: 0x3b78a8 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xdaf8ff });

  // 雙腿
  [-0.55, 0.55].forEach((sx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), darkIceMat);
    leg.position.set(sx, 0.75, 0);
    g.add(leg);
  });

  // 巨大胸膛與發光核心
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 1.1), iceMat);
  torso.position.y = 2.35;
  g.add(torso);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreMat);
  core.position.set(0, 2.4, 0.58);
  g.add(core);

  // 冰晶雙肩
  [-1.25, 1.25].forEach((sx) => {
    const shoulder = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.0, 5), iceMat);
    shoulder.position.set(sx, 3.25, 0);
    shoulder.rotation.z = sx > 0 ? -0.35 : 0.35;
    g.add(shoulder);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.65, 0.5), darkIceMat);
    arm.position.set(sx * 1.05, 2.25, 0.15);
    g.add(arm);
  });

  // 頭與冰冠
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.9), iceMat);
  head.position.y = 3.75;
  g.add(head);
  [-0.22, 0.22].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), coreMat);
    eye.position.set(ex, 3.82, 0.45);
    g.add(eye);
  });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const crownSpike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 4), coreMat);
    crownSpike.position.set(Math.cos(a) * 0.35, 4.4, Math.sin(a) * 0.35);
    g.add(crownSpike);
  }

  // 環繞冰環
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.08, 6, 16),
    new THREE.MeshBasicMaterial({ color: 0x7ae8ff })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 2.6;
  halo.name = "frostHalo";
  g.add(halo);

  return g;
}

export function createV98WeaponMesh(type) {
  if (type === "froststaff") {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.042, 1.45, 7),
      new THREE.MeshLambertMaterial({ color: 0x3b6e9c })
    );
    shaft.position.y = 0.72;
    g.add(shaft);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.17, 0),
      new THREE.MeshBasicMaterial({ color: 0x7ae8ff })
    );
    gem.position.y = 1.54;
    g.add(gem);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.025, 6, 12),
      new THREE.MeshBasicMaterial({ color: 0xd8f8ff })
    );
    ring.position.y = 1.54;
    g.add(ring);
    return g;
  }
  if (type === "thunderaxe") {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.045, 1.35, 7),
      new THREE.MeshLambertMaterial({ color: 0x332b24 })
    );
    handle.position.y = 0.68;
    g.add(handle);
    const headMat = new THREE.MeshLambertMaterial({ color: 0x4b6382 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.36, 0.09), headMat);
    blade.position.set(0, 1.22, 0);
    g.add(blade);
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffe45e });
    [-0.31, 0.31].forEach((ex) => {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.11), edgeMat);
      edge.position.set(ex, 1.22, 0);
      g.add(edge);
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), edgeMat);
    core.position.set(0, 1.22, 0.07);
    g.add(core);
    return g;
  }
  if (type === "vampirescythe") {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.038, 1.55, 6),
      new THREE.MeshLambertMaterial({ color: 0x26151c })
    );
    shaft.position.y = 0.78;
    g.add(shaft);
    const bladeMat = new THREE.MeshLambertMaterial({ color: 0xb81d38 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.05), bladeMat);
    b1.position.set(0.28, 1.48, 0);
    b1.rotation.z = -0.18;
    g.add(b1);
    const b2 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 4), new THREE.MeshBasicMaterial({ color: 0xff4060 }));
    b2.position.set(0.62, 1.32, 0);
    b2.rotation.z = -2.35;
    g.add(b2);
    return g;
  }
  return null;
}

export function createV98ArmorMesh(type) {
  if (type === "crystalcrown") {
    const g = new THREE.Group();
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.045, 6, 12),
      new THREE.MeshLambertMaterial({ color: 0x60d8f5 })
    );
    band.rotation.x = Math.PI / 2;
    g.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.08, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x8cf6ff : 0xc08cff })
      );
      spike.position.set(Math.cos(a) * 0.25, 0.12, Math.sin(a) * 0.25);
      g.add(spike);
    }
    return g;
  }
  if (type === "frostarmor") {
    const g = new THREE.Group();
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.68, 0.36),
      new THREE.MeshLambertMaterial({ color: 0x62b8e8 })
    );
    g.add(plate);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      new THREE.MeshBasicMaterial({ color: 0xd8f8ff })
    );
    core.position.set(0, 0.05, 0.2);
    g.add(core);
    return g;
  }
  return null;
}

export function createTotemMesh() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.45, 0.28, 6),
    new THREE.MeshLambertMaterial({ color: 0x4b5c52 })
  );
  base.position.y = 0.14;
  g.add(base);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.2, 1.5, 6),
    new THREE.MeshLambertMaterial({ color: 0x3b6e52 })
  );
  pole.position.y = 0.95;
  g.add(pole);
  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({ color: 0x4ade80 })
  );
  orb.position.y = 1.95;
  orb.name = "totemOrb";
  g.add(orb);
  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.7, 18),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.06;
  g.add(aura);
  return g;
}

export function createBeaconMesh() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.35, 0.8),
    new THREE.MeshLambertMaterial({ color: 0x52483e })
  );
  base.position.y = 0.175;
  g.add(base);
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 2.2, 6),
    new THREE.MeshLambertMaterial({ color: 0x3d332a })
  );
  pillar.position.y = 1.3;
  g.add(pillar);
  const lantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.34, 0),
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
