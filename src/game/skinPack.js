import * as THREE from "three";
import { rand } from "./worldUtils.js";
import { createV98WeaponMesh, createV98ArmorMesh } from "./v98Meshes.js";

const AI_COMPANION_KEYS = new Set(["gemini", "claude", "grok", "siri", "chatgpt", "kimi"]);

const HAIR_PALETTE = [
  0x3b2618,
  0xd89b44,
  0x241f28,
  0x8c3a28,
  0x4f6478,
  0xc85e7c,
  0x6b4b32,
];

export function createSkinBuilders(skins, shared) {
  const t = skins.tex;

  function addContactShadow(parent, radius = 0.7, y = 0.025) {
    const sh = new THREE.Mesh(shared.geo.shadowDisc, shared.mat.shadow);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = y;
    sh.scale.setScalar(radius * 2);
    parent.add(sh);
    return sh;
  }

  /* ---------------- 玩家角色（高質感暗影遊俠造型） ---------------- */
  function createPlayerCharMesh() {
    const g = new THREE.Group();
    const tunicMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: skins.getOutfitTexture(0x283242, false),
      roughness: 0.7,
      metalness: 0.12,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x3b2a1e,
      map: t.clothRobe,
      roughness: 0.75,
      metalness: 0.1,
    });
    const bootMat = new THREE.MeshStandardMaterial({
      color: 0x262832,
      map: t.metalObsidian,
      roughness: 0.45,
      metalness: 0.4,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf0c254,
      map: t.metalGold,
      roughness: 0.3,
      metalness: 0.75,
    });
    const hoodMat = new THREE.MeshLambertMaterial({ color: 0x1e222e, map: t.clothRobe });

    const legPivots = [];
    [-0.14, 0.14].forEach((x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, -0.85, 0);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.52, 0.19), leatherMat);
      leg.position.set(0, -0.26, 0);
      pivot.add(leg);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.25, 0.23), bootMat);
      boot.position.set(0, -0.63, -0.02);
      pivot.add(boot);
      g.add(pivot);
      legPivots.push(pivot);
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.8, 0.3), tunicMat);
    torso.position.set(0, -0.45, 0);
    g.add(torso);

    // Ranger scarf + backpack
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.34), goldMat);
    scarf.position.set(0, -0.08, 0);
    g.add(scarf);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.16), leatherMat);
    pack.position.set(0, -0.42, 0.22);
    g.add(pack);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.38, 8), goldMat);
    roll.rotation.z = Math.PI / 2;
    roll.position.set(0, -0.16, 0.22);
    g.add(roll);

    const armPivots = [];
    [-0.31, 0.31].forEach((x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, -0.295, 0);
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.2), goldMat);
      pauldron.position.set(0, -0.02, 0);
      pivot.add(pauldron);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.16), tunicMat);
      arm.position.set(0, -0.22, 0);
      pivot.add(arm);
      const glove = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.17), bootMat);
      glove.position.set(0, -0.48, 0);
      pivot.add(glove);
      g.add(pivot);
      armPivots.push(pivot);
    });

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.37, 0.37), hoodMat);
    head.position.set(0, 0.13, 0);
    g.add(head);
    const hoodCrest = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 4), hoodMat);
    hoodCrest.rotation.y = Math.PI / 4;
    hoodCrest.position.set(0, 0.38, 0.04);
    g.add(hoodCrest);

    const facePlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.34),
      new THREE.MeshBasicMaterial({ map: skins.getFaceTexture({ isPlayer: true }) })
    );
    facePlate.position.set(0, 0.13, -0.19);
    facePlate.rotation.y = Math.PI;
    g.add(facePlate);

    g.userData.walkParts = {
      legL: legPivots[0],
      legR: legPivots[1],
      armL: armPivots[0],
      armR: armPivots[1],
    };

    const headSlot = new THREE.Group();
    headSlot.position.set(0, 0.13, 0);
    g.add(headSlot);
    const chestSlot = new THREE.Group();
    chestSlot.position.set(0, -0.45, 0);
    g.add(chestSlot);
    const cloakSlot = new THREE.Group();
    cloakSlot.position.set(0, -0.4, 0.16);
    g.add(cloakSlot);
    const legsSlot = new THREE.Group();
    legsSlot.position.set(0, -0.95, 0);
    g.add(legsSlot);
    const handsSlot = new THREE.Group();
    handsSlot.position.set(0.3, -0.85, -0.06);
    g.add(handsSlot);
    const weaponSlot = new THREE.Group();
    weaponSlot.position.set(0.3, -0.78, -0.1);
    weaponSlot.rotation.set(0.1, -1.0, 0.5);
    g.add(weaponSlot);
    g.userData.slots = { headSlot, chestSlot, cloakSlot, legsSlot, handsSlot, weaponSlot };

    return g;
  }

  /* ---------------- 冒險同伴（完整角色皮膚＋表情臉譜＋髮型/AI裝甲） ---------------- */
  function createCompanionMesh(companionMeta, idx = 0) {
    const meta =
      typeof companionMeta === "number"
        ? { key: `c${idx}`, name: "", color: companionMeta }
        : companionMeta || { key: `c${idx}`, name: "", color: 0x3a6ea8 };
    const color = meta.color || 0x3a6ea8;
    const isAI = AI_COMPANION_KEYS.has(String(meta.key || "").toLowerCase());

    const g = new THREE.Group();
    addContactShadow(g, 0.62, 0.025);

    const outfitMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: skins.getOutfitTexture(color, isAI),
      roughness: isAI ? 0.32 : 0.68,
      metalness: isAI ? 0.42 : 0.08,
    });
    const pantsMat = new THREE.MeshLambertMaterial({
      color: isAI ? 0x1e283b : 0x333c4a,
      map: t.clothRobe,
    });
    const bootMat = new THREE.MeshStandardMaterial({
      color: isAI ? 0x455878 : 0x4a3222,
      map: isAI ? t.metalSteel : t.woodPlank,
      roughness: 0.45,
      metalness: isAI ? 0.5 : 0.1,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color,
      map: isAI ? t.metalFrost : t.clothRobe,
      roughness: isAI ? 0.3 : 0.65,
      metalness: isAI ? 0.4 : 0.1,
    });

    // Legs & Boots
    [-0.14, 0.14].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.18), pantsMat);
      leg.position.set(x, 0.49, 0);
      g.add(leg);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.22), bootMat);
      boot.position.set(x, 0.12, 0.02);
      g.add(boot);
    });

    // Textured tunic torso + collar + backpack
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 0.29), outfitMat);
    torso.position.set(0, 1.14, 0);
    g.add(torso);
    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.08, 0.31),
      isAI ? new THREE.MeshBasicMaterial({ color }) : accentMat
    );
    collar.position.set(0, 1.54, 0);
    g.add(collar);

    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.14), bootMat);
    pack.position.set(0, 1.15, -0.2);
    g.add(pack);
    if (isAI) {
      const coreNode = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.08, 0),
        new THREE.MeshBasicMaterial({ color })
      );
      coreNode.position.set(0, 1.18, -0.29);
      g.add(coreNode);
    }

    // Sleeves + Pauldrons + Hands
    const handMat = new THREE.MeshLambertMaterial({
      color: isAI ? 0x202a3d : 0xf4cfb0,
    });
    [-0.31, 0.31].forEach((x) => {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.2), accentMat);
      pauldron.position.set(x, 1.44, 0);
      g.add(pauldron);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.4, 0.16), outfitMat);
      sleeve.position.set(x, 1.18, 0);
      g.add(sleeve);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.15), handMat);
      hand.position.set(x, 0.91, 0);
      g.add(hand);
    });

    // Head + Crisp Face Texture Plate
    const headBaseMat = new THREE.MeshLambertMaterial({
      color: isAI ? 0x1a2233 : 0xf2c8a2,
    });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), headBaseMat);
    head.position.set(0, 1.74, 0);
    g.add(head);

    const faceTex = skins.getFaceTexture({ isAI, accentHex: color, styleIdx: idx });
    const facePlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.35, 0.35),
      new THREE.MeshBasicMaterial({ map: faceTex })
    );
    facePlate.position.set(0, 1.74, 0.194);
    g.add(facePlate);

    // Hair / Hat / AI Cyber Halo per companion
    if (isAI) {
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.1, 0.41), accentMat);
      shell.position.set(0, 1.94, 0);
      g.add(shell);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.025, 6, 14),
        new THREE.MeshBasicMaterial({ color })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 2.08, 0);
      g.add(halo);
      [-0.21, 0.21].forEach((ex) => {
        const earPod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8),
          new THREE.MeshBasicMaterial({ color })
        );
        earPod.rotation.z = Math.PI / 2;
        earPod.position.set(ex, 1.74, 0);
        g.add(earPod);
      });
    } else {
      const hairColor = HAIR_PALETTE[idx % HAIR_PALETTE.length];
      const hairMat = new THREE.MeshLambertMaterial({ color: hairColor });
      const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.12, 0.42), hairMat);
      hairTop.position.set(0, 1.94, -0.01);
      g.add(hairTop);
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.1), hairMat);
      hairBack.position.set(0, 1.74, -0.18);
      g.add(hairBack);

      const style = idx % 4;
      if (style === 0) {
        // Explorer cap + brim
        const brim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.16), accentMat);
        brim.position.set(0, 1.9, 0.23);
        g.add(brim);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.42), accentMat);
        cap.position.set(0, 1.97, 0);
        g.add(cap);
      } else if (style === 1) {
        // Twin hair buns / ears
        [-0.2, 0.2].forEach((bx) => {
          const bun = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), hairMat);
          bun.position.set(bx, 1.95, -0.06);
          g.add(bun);
        });
      } else if (style === 2) {
        // Woodland feather hat
        const hat = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.28, 6), accentMat);
        hat.position.set(0, 2.08, 0);
        g.add(hat);
      } else {
        // Spiky hero hair tuft
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 5), hairMat);
        tuft.position.set(0, 2.04, 0.08);
        tuft.rotation.x = 0.35;
        g.add(tuft);
      }
    }

    return g;
  }

  /* ---------------- Verity 笑臉球高質感皮膚 ---------------- */
  function makeVerityFaceTex(monster) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const g = c.getContext("2d");
    const bg = g.createLinearGradient(0, 0, 0, 256);
    if (!monster) {
      bg.addColorStop(0, "#fff078");
      bg.addColorStop(0.55, "#ffe038");
      bg.addColorStop(1, "#e5b618");
    } else {
      bg.addColorStop(0, "#e89e20");
      bg.addColorStop(0.6, "#b86810");
      bg.addColorStop(1, "#6b2208");
    }
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);

    // Subtle sheen dots
    g.fillStyle = monster ? "rgba(255,70,40,0.22)" : "rgba(255,255,255,0.28)";
    g.beginPath();
    g.ellipse(128, 52, 60, 24, 0, 0, Math.PI * 2);
    g.fill();

    g.save();
    const k = 1.15;
    g.translate(128 - 64 * k, 128 - 64 * k);
    g.scale(k, k);
    if (!monster) {
      // Rosy cheeks
      g.fillStyle = "rgba(255,115,105,0.42)";
      g.beginPath();
      g.ellipse(22, 68, 11, 7, 0, 0, Math.PI * 2);
      g.ellipse(106, 68, 11, 7, 0, 0, Math.PI * 2);
      g.fill();

      // Glossy eyes with bright catchlights
      [40, 88].forEach((ex) => {
        g.fillStyle = "#18181f";
        g.beginPath();
        g.ellipse(ex, 48, 11, 17, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#ffffff";
        g.beginPath();
        g.arc(ex - 4, 41, 4.2, 0, Math.PI * 2);
        g.arc(ex + 3, 55, 2, 0, Math.PI * 2);
        g.fill();
      });

      g.lineWidth = 8;
      g.strokeStyle = "#18181f";
      g.lineCap = "round";
      g.beginPath();
      g.arc(64, 62, 36, 0.16 * Math.PI, 0.84 * Math.PI);
      g.stroke();
    } else {
      g.fillStyle = "#120000";
      g.beginPath();
      g.ellipse(40, 48, 14, 22, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(88, 48, 14, 22, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ff2a2a";
      g.fillRect(36, 44, 8, 8);
      g.fillRect(84, 44, 8, 8);
      g.fillStyle = "#120000";
      g.beginPath();
      g.moveTo(14, 82);
      g.lineTo(114, 82);
      g.lineTo(100, 118);
      g.lineTo(28, 118);
      g.closePath();
      g.fill();
      g.fillStyle = "#ffffff";
      for (let i = 0; i < 7; i++) {
        const x = 20 + i * 13;
        g.beginPath();
        g.moveTo(x, 82);
        g.lineTo(x + 8, 82);
        g.lineTo(x + 4, 99);
        g.closePath();
        g.fill();
      }
      for (let i = 0; i < 6; i++) {
        const x = 31 + i * 12;
        g.beginPath();
        g.moveTo(x, 118);
        g.lineTo(x + 8, 118);
        g.lineTo(x + 4, 104);
        g.closePath();
        g.fill();
      }
    }
    g.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function createVerityMesh(monster) {
    const g = new THREE.Group();
    addContactShadow(g, monster ? 0.95 : 0.6, 0.025);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 28, 20),
      new THREE.MeshStandardMaterial({
        map: makeVerityFaceTex(monster),
        roughness: 0.35,
        metalness: 0.08,
        emissive: monster ? 0x2a1400 : 0x3a2e00,
      })
    );
    ball.position.y = 0.55;
    g.add(ball);
    if (!monster) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.032, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0xfff07a })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 1.18;
      g.add(halo);
    } else {
      const spikeMat = new THREE.MeshStandardMaterial({
        color: 0x4a2008,
        map: t.obsidianLava,
        roughness: 0.45,
      });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.38, 5), spikeMat);
        sp.position.set(Math.cos(a) * 0.48, 0.72, Math.sin(a) * 0.48);
        sp.rotation.z = -Math.cos(a) * 0.9;
        sp.rotation.x = Math.sin(a) * 0.9;
        g.add(sp);
      }
      g.scale.setScalar(1.7);
    }
    return g;
  }

  /* ---------------- 冒險大廳與地標場景 ---------------- */
  function createTree(frost) {
    const g = new THREE.Group();
    addContactShadow(g, 1.35, 0.025);
    const trunk = new THREE.Mesh(shared.geo.treeTrunk, frost ? shared.mat.trunkFrost : shared.mat.trunkWood);
    trunk.position.y = 1.1;
    g.add(trunk);
    const leafMat = frost
      ? shared.mat.leafFrost
      : shared.mat.leaves[Math.floor(Math.random() * shared.mat.leaves.length)];
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(shared.geo.treeCones[i], leafMat);
      cone.position.y = 2.1 + i * 1.15;
      g.add(cone);
    }
    const s = rand(0.82, 1.32);
    g.scale.set(s, s, s);
    g.rotation.y = rand(0, Math.PI * 2);
    return g;
  }

  function createIceRock() {
    const g = new THREE.Group();
    addContactShadow(g, 0.95, 0.025);
    for (let i = 0; i < 3; i++) {
      const rock = new THREE.Mesh(shared.geo.rockIco, shared.mat.iceRock);
      rock.scale.setScalar(rand(0.55, 1.25));
      rock.position.set(rand(-0.4, 0.4), rand(0.2, 0.6), rand(-0.4, 0.4));
      rock.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
      g.add(rock);
    }
    return g;
  }

  function createVolcanicRock() {
    const g = new THREE.Group();
    addContactShadow(g, 1.0, 0.025);
    for (let i = 0; i < 3; i++) {
      const rock = new THREE.Mesh(shared.geo.rockIco, shared.mat.volcanicRock);
      rock.scale.setScalar(rand(0.65, 1.4));
      rock.position.set(rand(-0.4, 0.4), rand(0.25, 0.7), rand(-0.4, 0.4));
      rock.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
      g.add(rock);
    }
    if (Math.random() < 0.5) {
      const ember = new THREE.Mesh(shared.geo.emberSphere, shared.mat.ember);
      ember.position.set(0, 0.75, 0);
      g.add(ember);
    }
    return g;
  }

  function createDeadTree() {
    const g = new THREE.Group();
    addContactShadow(g, 0.9, 0.025);
    const trunk = new THREE.Mesh(shared.geo.deadTrunk, shared.mat.deadWood);
    trunk.position.y = 1.2;
    g.add(trunk);
    for (let i = 0; i < 3; i++) {
      const branch = new THREE.Mesh(shared.geo.deadBranch, shared.mat.deadWood);
      branch.scale.y = rand(0.7, 1.3);
      branch.position.set(rand(-0.3, 0.3), rand(1.6, 2.3), rand(-0.3, 0.3));
      branch.rotation.z = rand(-1, 1);
      g.add(branch);
    }
    const s = rand(0.8, 1.2);
    g.scale.set(s, s, s);
    return g;
  }

  function createBrokenWall() {
    const g = new THREE.Group();
    const h1 = rand(0.85, 1.65);
    const main = new THREE.Mesh(new THREE.BoxGeometry(rand(2.0, 3.4), h1, 0.42), shared.mat.brokenWall);
    main.position.y = h1 / 2;
    main.rotation.y = rand(-0.2, 0.2);
    g.add(main);
    const h2 = rand(0.45, 0.85);
    const chunk = new THREE.Mesh(new THREE.BoxGeometry(rand(0.55, 1.05), h2, 0.42), shared.mat.brokenWall);
    chunk.position.set(rand(1, 2), h2 / 2, rand(-0.5, 0.5));
    chunk.rotation.y = rand(-0.5, 0.5);
    g.add(chunk);
    return g;
  }

  function createLobbyBlockMesh() {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.12, 2.35),
      new THREE.MeshLambertMaterial({ color: 0x7c8ea0, map: t.stoneBrick })
    );
    plinth.position.y = 0.06;
    g.add(plinth);
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.04, 2.05),
      new THREE.MeshBasicMaterial({ color: 0x6fd8ff })
    );
    trim.position.y = 0.13;
    g.add(trim);
    const runeDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 2.15),
      new THREE.MeshBasicMaterial({
        map: t.magicRuneRing,
        color: 0x9ef4ff,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    runeDisc.rotation.x = -Math.PI / 2;
    runeDisc.position.y = 0.16;
    g.add(runeDisc);

    // Corner crystal bollards
    const postMat = new THREE.MeshStandardMaterial({ color: 0x455a74, map: t.metalSteel, metalness: 0.4, roughness: 0.4 });
    const crystalMat = new THREE.MeshBasicMaterial({ color: 0x8ef8ff });
    [
      [-1.02, -1.02],
      [1.02, -1.02],
      [-1.02, 1.02],
      [1.02, 1.02],
    ].forEach(([cx, cz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.36, 6), postMat);
      p.position.set(cx, 0.24, cz);
      g.add(p);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), crystalMat);
      gem.position.set(cx, 0.48, cz);
      g.add(gem);
    });

    const light = new THREE.PointLight(0x6fd8ff, 0.85, 7, 2);
    light.position.y = 0.7;
    g.add(light);
    return g;
  }

  function createPvpPadMesh() {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.12, 2.35),
      new THREE.MeshLambertMaterial({ color: 0x705056, map: t.stoneBrick })
    );
    plinth.position.y = 0.06;
    g.add(plinth);
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.04, 2.0),
      new THREE.MeshBasicMaterial({ color: 0xff4242 })
    );
    glow.position.y = 0.13;
    g.add(glow);
    const runeDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      new THREE.MeshBasicMaterial({
        map: t.magicRuneRing,
        color: 0xff8a7a,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    runeDisc.rotation.x = -Math.PI / 2;
    runeDisc.position.y = 0.16;
    g.add(runeDisc);
    const bollardMat = new THREE.MeshLambertMaterial({ color: 0x452224, map: t.obsidianLava });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff6a3a });
    [
      [-1.02, -1.02],
      [1.02, -1.02],
      [-1.02, 1.02],
      [1.02, 1.02],
    ].forEach(([cx, cz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 6), bollardMat);
      p.position.set(cx, 0.25, cz);
      g.add(p);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), flameMat);
      gem.position.set(cx, 0.54, cz);
      g.add(gem);
    });
    const light = new THREE.PointLight(0xff4040, 0.9, 7, 2);
    light.position.y = 0.7;
    g.add(light);
    return g;
  }

  function createCareerShopMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 1.9, 0.025);
    const stoneBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 1.85, 0.14, 8),
      new THREE.MeshLambertMaterial({ color: 0x8a8f98, map: t.stoneBrick })
    );
    stoneBase.position.y = 0.07;
    g.add(stoneBase);

    const woodMat = new THREE.MeshLambertMaterial({ color: 0xb88c62, map: t.woodPlank });
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.15, 1.25, 4),
      new THREE.MeshLambertMaterial({ color: 0xc2704a, map: t.roofShingle })
    );
    roof.position.y = 2.7;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);

    // Four corner posts
    [
      [-1.05, -1.05],
      [1.05, -1.05],
      [-1.05, 1.05],
      [1.05, 1.05],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.2, 6), woodMat);
      post.position.set(px, 1.15, pz);
      g.add(post);
    });

    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.9, 0.65), woodMat);
    counter.position.set(0, 0.5, 0.42);
    g.add(counter);

    const coinMat = new THREE.MeshBasicMaterial({ color: 0x6fb8ff });
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 14), coinMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.set(0, 1.08, 0.45);
    g.add(coin);

    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd278 })
    );
    lantern.position.set(0, 2.02, 0.75);
    g.add(lantern);
    return g;
  }

  function createFencePost() {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: 0xa07852, map: t.barkWood });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.08, 7), woodMat);
    post.position.y = 0.54;
    g.add(post);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.14, 6),
      new THREE.MeshLambertMaterial({ color: 0x7c5838, map: t.woodPlank })
    );
    cap.position.y = 1.14;
    g.add(cap);
    return g;
  }

  function createGrassTuft() {
    const g = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(shared.geo.grassBlade, shared.mat.grassTuft);
      blade.scale.y = rand(1.0, 1.75);
      blade.position.set(rand(-0.12, 0.12), 0.2, rand(-0.12, 0.12));
      blade.rotation.z = rand(-0.3, 0.3);
      g.add(blade);
    }
    return g;
  }

  function decorateLobby(scene, lobbyPos) {
    // Stone plaza ring + courtyard stone medallion
    const plazaRing = new THREE.Mesh(
      new THREE.RingGeometry(4.8, 15.6, 32),
      new THREE.MeshLambertMaterial({ color: 0x8a928a, map: t.stoneBrick, transparent: true, opacity: 0.42 })
    );
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.set(lobbyPos.x, 0.018, lobbyPos.z);
    scene.add(plazaRing);

    const centerSeal = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.6),
      new THREE.MeshBasicMaterial({
        map: t.magicRuneRing,
        color: 0x9fd8ff,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      })
    );
    centerSeal.rotation.x = -Math.PI / 2;
    centerSeal.position.set(lobbyPos.x, 0.024, lobbyPos.z);
    scene.add(centerSeal);

    // Scenic timber-and-stone archway behind the 3 forest teleport pads
    const arch = new THREE.Group();
    const pillarMat = new THREE.MeshLambertMaterial({ color: 0x8e96a2, map: t.stoneBrick });
    const beamMat = new THREE.MeshLambertMaterial({ color: 0xb08256, map: t.woodPlank });
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x9c5a3c, map: t.roofShingle });
    [-4.2, 4.2].forEach((ax) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.9), pillarMat);
      base.position.set(ax, 0.3, 0);
      arch.add(base);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.2, 8), beamMat);
      col.position.set(ax, 2.0, 0);
      arch.add(col);
      const lamp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 0),
        new THREE.MeshBasicMaterial({ color: 0xffd478 })
      );
      lamp.position.set(ax, 3.85, 0);
      arch.add(lamp);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.36, 0.5), beamMat);
    lintel.position.set(0, 3.55, 0);
    arch.add(lintel);
    const archRoof = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.42, 0.9), roofMat);
    archRoof.position.set(0, 3.92, 0);
    arch.add(archRoof);
    arch.position.set(lobbyPos.x, 0, lobbyPos.z - 9.2);
    scene.add(arch);

    // Warm lantern posts around Lobby perimeter
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffda78 });
    const postMat = new THREE.MeshLambertMaterial({ color: 0x8a6442, map: t.barkWood });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const lx = lobbyPos.x + Math.cos(a) * 15.5;
      const lz = lobbyPos.z + Math.sin(a) * 15.5;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), postMat);
      pole.position.set(lx, 1.1, lz);
      scene.add(pole);
      const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), lanternMat);
      bulb.position.set(lx, 2.3, lz);
      scene.add(bulb);
    }

    // Lush twilight pine perimeter outside fence
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rand(-0.08, 0.08);
      const r = rand(18.0, 23.0);
      const tree = createTree(false);
      tree.position.set(lobbyPos.x + Math.cos(a) * r, 0, lobbyPos.z + Math.sin(a) * r);
      scene.add(tree);
    }
  }

  function createHutMesh() {
    const g = new THREE.Group();
    const foundation = new THREE.Mesh(
      new THREE.BoxGeometry(4.3, 0.35, 4.3),
      new THREE.MeshLambertMaterial({ color: 0x8a909a, map: t.stoneBrick })
    );
    foundation.position.y = 0.175;
    g.add(foundation);

    const wallMat = new THREE.MeshLambertMaterial({ color: 0xb28258, map: t.woodPlank });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 4), wallMat);
    walls.position.y = 1.25;
    g.add(walls);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 1.6, 0.08),
      new THREE.MeshLambertMaterial({ color: 0x5c3c22, map: t.woodPlank })
    );
    door.position.set(0, 0.9, 2.04);
    g.add(door);

    [-1.3, 1.3].forEach((x) => {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.62, 0.05),
        new THREE.MeshLambertMaterial({ color: 0x422a18 })
      );
      frame.position.set(x, 1.4, 2.02);
      g.add(frame);
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.48, 0.07),
        new THREE.MeshBasicMaterial({ color: 0xffd98a })
      );
      win.position.set(x, 1.4, 2.04);
      g.add(win);
    });

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.45, 1.8, 4),
      new THREE.MeshLambertMaterial({ color: 0xa85e3c, map: t.roofShingle })
    );
    roof.position.y = 3.2;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);

    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 1.4, 0.55),
      new THREE.MeshLambertMaterial({ color: 0x7e848e, map: t.stoneBrick })
    );
    chimney.position.set(-1.1, 3.3, -0.8);
    g.add(chimney);

    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd27a })
    );
    lantern.position.set(0.65, 1.65, 2.15);
    g.add(lantern);
    return g;
  }

  function createMerchantMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.65, 0.025);
    const robeMat = new THREE.MeshLambertMaterial({ color: 0xa67c52, map: t.clothRobe });
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.32, 8), robeMat);
    robe.position.y = 0.66;
    g.add(robe);
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.3, 0.3),
      new THREE.MeshLambertMaterial({ color: 0xe6bf94 })
    );
    head.position.y = 1.44;
    g.add(head);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.28),
      new THREE.MeshBasicMaterial({ map: skins.getFaceTexture({ styleIdx: 1 }) })
    );
    face.position.set(0, 1.44, 0.155);
    g.add(face);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.28, 7), robeMat);
    hat.position.y = 1.68;
    g.add(hat);
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.035, 1.24, 6),
      new THREE.MeshLambertMaterial({ color: 0x6e4a2c, map: t.barkWood })
    );
    stick.position.set(0.44, 0.62, 0);
    g.add(stick);
    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe084 })
    );
    lantern.position.set(0.44, 1.24, 0);
    g.add(lantern);
    return g;
  }

  function createWorkbenchMesh() {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: 0xb68458, map: t.woodPlank });
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.94), woodMat);
    top.position.y = 0.8;
    g.add(top);
    [
      [-0.62, -0.36],
      [0.62, -0.36],
      [-0.62, 0.36],
      [0.62, 0.36],
    ].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), woodMat);
      leg.position.set(x, 0.4, z);
      g.add(leg);
    });
    const toolMat = new THREE.MeshStandardMaterial({ color: 0xb2bcc6, map: t.metalSteel, metalness: 0.65, roughness: 0.28 });
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), toolMat);
    anvil.position.set(0.36, 0.95, 0.08);
    g.add(anvil);
    const hammerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), woodMat);
    hammerHandle.rotation.z = Math.PI / 4;
    hammerHandle.position.set(-0.24, 0.99, 0);
    g.add(hammerHandle);
    const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.11), toolMat);
    hammerHead.position.set(-0.05, 1.12, 0);
    g.add(hammerHead);
    return g;
  }

  function createChurchMesh() {
    const g = new THREE.Group();
    const blueMat = new THREE.MeshLambertMaterial({ color: 0x6298d4, map: t.roofSlate });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x454a54, map: t.stoneBrick });
    const wallMat = new THREE.MeshLambertMaterial({ color: 0xeaf0f4, map: t.stoneBrick });

    const walls = new THREE.Mesh(new THREE.BoxGeometry(5, 3.3, 6), wallMat);
    walls.position.y = 1.65;
    g.add(walls);

    [
      [-2.45, -2.95],
      [2.45, -2.95],
      [-2.45, 2.95],
      [2.45, 2.95],
    ].forEach(([x, z]) => {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.0, 0.54), darkMat);
      lower.position.set(x, 1.0, z);
      g.add(lower);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.65, 0.54), blueMat);
      upper.position.set(x, 2.82, z);
      g.add(upper);
    });

    // Rose stained-glass window on front face
    const roseWindow = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 16),
      new THREE.MeshBasicMaterial({ map: t.stainedGlass, side: THREE.DoubleSide })
    );
    roseWindow.position.set(0, 2.35, 3.04);
    g.add(roseWindow);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.25, 1.9, 4), blueMat);
    roof.position.y = 4.2;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);

    const spire = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe478 })
    );
    spire.position.y = 5.35;
    g.add(spire);

    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 0.05, 4.5),
      new THREE.MeshLambertMaterial({ color: 0xc83a4c, map: t.clothRobe })
    );
    carpet.position.set(0, 0.06, 0);
    g.add(carpet);

    return g;
  }

  function createEnchantTableMesh() {
    const g = new THREE.Group();
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x525666, map: t.stoneBrick });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.52, 1.26), stoneMat);
    base.position.y = 0.26;
    g.add(base);
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, 0.1, 1.32),
      new THREE.MeshLambertMaterial({ color: 0x8244b8, map: t.clothRobe })
    );
    cloth.position.y = 0.52;
    g.add(cloth);
    const bookMat = new THREE.MeshLambertMaterial({ color: 0x9b4de0, map: t.clothRobe });
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.32), bookMat);
    book.rotation.x = -0.3;
    g.add(book);
    const pageMat = new THREE.MeshBasicMaterial({ color: 0xf4e8c8 });
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.26), pageMat);
    pages.rotation.x = -0.3;
    g.add(pages);
    const glow = new THREE.PointLight(0x9b4de0, 1.7, 9, 2);
    glow.position.set(0, 0.9, 0);
    g.add(glow);
    g.userData.book = book;
    g.userData.pages = pages;
    g.userData.glow = glow;
    return g;
  }

  function createPortalMesh(color) {
    const g = new THREE.Group();
    const frameMat = new THREE.MeshLambertMaterial({ color: 0x423846, map: t.obsidianLava });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.2, 8, 18), frameMat);
    g.add(ring);
    const runeMat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), runeMat);
      rune.position.set(Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0.16);
      g.add(rune);
    }
    const discMat = new THREE.MeshBasicMaterial({
      color,
      map: t.portalSwirl,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.16, 20), discMat);
    g.add(disc);
    const glow = new THREE.PointLight(color, 1.7, 11, 2);
    g.add(glow);
    g.userData.disc = disc;
    g.position.y = 1.4;
    return g;
  }

  function createHellCastleMesh() {
    const g = new THREE.Group();
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x523434, map: t.obsidianLava });
    const keep = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 7), stoneMat);
    keep.position.y = 2.5;
    g.add(keep);
    const gate = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 3.0, 0.4),
      new THREE.MeshBasicMaterial({ color: 0xff5a1e })
    );
    gate.position.set(0, 1.5, 3.55);
    g.add(gate);
    [
      [-3.6, -3.6],
      [3.6, -3.6],
      [-3.6, 3.6],
      [3.6, 3.6],
    ].forEach(([x, z]) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.15, 6.6, 8), stoneMat);
      tower.position.set(x, 3.3, z);
      g.add(tower);
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(1.25, 1.5, 8),
        new THREE.MeshBasicMaterial({ color: 0xff5a1e })
      );
      cap.position.set(x, 7.3, z);
      g.add(cap);
    });
    return g;
  }

  function createCaveEntranceMesh() {
    const g = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7c7872, map: t.stoneBrick, roughness: 0.9, metalness: 0.05 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(1, 1.8), 0), rockMat);
      rock.position.set(Math.cos(a) * 2.6, rand(0.6, 1.4), Math.sin(a) * 2.6);
      g.add(rock);
    }
    const hole = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 16),
      new THREE.MeshBasicMaterial({ color: 0x050508 })
    );
    hole.position.set(0, 1.1, -1.4);
    g.add(hole);
    return g;
  }

  function createChestMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.72, 0.025);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb68252, map: t.woodPlank, roughness: 0.65, metalness: 0.05 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xf2c854, map: t.metalGold, roughness: 0.28, metalness: 0.72 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.5, 0.56), woodMat);
    base.position.y = 0.28;
    g.add(base);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.22, 0.62), woodMat);
    lid.position.y = 0.62;
    g.add(lid);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.09, 0.6), metalMat);
    band.position.y = 0.5;
    g.add(band);
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.08), metalMat);
    lock.position.set(0, 0.42, 0.32);
    g.add(lock);
    return g;
  }

  function createColosseumMesh() {
    const g = new THREE.Group();
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0xe6d4a8, map: t.stoneBrick });
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.6, 3.2, 20, 1, true), stoneMat);
    wall.position.y = 1.6;
    g.add(wall);
    const rimMat = new THREE.MeshLambertMaterial({ color: 0xcab082, map: t.stoneBrick });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(9, 0.34, 6, 20), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 3.2;
    g.add(rim);
    return g;
  }

  /* ---------------- 資源、木桶與掉落食物 ---------------- */
  function createBucketMesh() {
    const g = new THREE.Group();
    const bucketMat = new THREE.MeshStandardMaterial({ color: 0xb08456, map: t.woodPlank, roughness: 0.65 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.36, 10), bucketMat);
    body.position.y = 0.2;
    g.add(body);
    const hoop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.226, 0.22, 0.06, 10),
      new THREE.MeshStandardMaterial({ color: 0x9aa2aa, map: t.metalSteel, metalness: 0.6, roughness: 0.3 })
    );
    hoop.position.y = 0.31;
    g.add(hoop);
    const waterDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.19, 10),
      new THREE.MeshBasicMaterial({ color: 0x4ca8ea })
    );
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.position.y = 0.37;
    g.add(waterDisc);
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.022, 5, 10, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x6c727a, map: t.metalSteel, metalness: 0.6 })
    );
    handle.position.y = 0.4;
    handle.rotation.z = Math.PI;
    g.add(handle);
    return g;
  }

  function createWoodMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.68, 0.02);
    const mat = new THREE.MeshLambertMaterial({ color: 0xb6865a, map: t.barkWood });
    const capMat = new THREE.MeshLambertMaterial({ color: 0xdcb488, map: t.woodPlank });
    for (let i = 0; i < 3; i++) {
      const sub = new THREE.Group();
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.9, 7), mat);
      log.rotation.z = Math.PI / 2;
      sub.add(log);
      [-0.45, 0.45].forEach((cx) => {
        const cap = new THREE.Mesh(new THREE.CircleGeometry(0.09, 7), capMat);
        cap.rotation.y = cx > 0 ? Math.PI / 2 : -Math.PI / 2;
        cap.position.x = cx;
        sub.add(cap);
      });
      sub.rotation.y = rand(-0.4, 0.4);
      sub.position.set(rand(-0.14, 0.14), 0.1 + i * 0.06, rand(-0.14, 0.14));
      g.add(sub);
    }
    return g;
  }

  function createFoodMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.65, 0.02);
    const bush = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.46, 0),
      new THREE.MeshLambertMaterial({ color: 0xa4d894, map: t.foliagePine })
    );
    bush.position.y = 0.4;
    g.add(bush);
    const berryMat = new THREE.MeshBasicMaterial({ color: 0xe64545 });
    for (let i = 0; i < 6; i++) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), berryMat);
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const rr = rand(0.32, 0.44);
      berry.position.set(Math.cos(a) * rr, 0.4 + rand(-0.14, 0.22), Math.sin(a) * rr);
      g.add(berry);
    }
    return g;
  }

  function createStoneMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.62, 0.02);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xb2b8c2,
      map: t.stoneBrick,
      roughness: 0.78,
      metalness: 0.12,
    });
    const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.39, 0), rockMat);
    main.position.y = 0.3;
    g.add(main);
    for (let i = 0; i < 2; i++) {
      const small = new THREE.Mesh(new THREE.DodecahedronGeometry(0.21, 0), rockMat);
      const a = rand(0, Math.PI * 2);
      small.position.set(Math.cos(a) * 0.32, 0.16, Math.sin(a) * 0.32);
      small.rotation.set(rand(0, Math.PI), rand(0, Math.PI), 0);
      g.add(small);
    }
    return g;
  }

  function createGemMesh() {
    const g = new THREE.Group();
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: 0xff3b58 })
    );
    g.add(gem);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.02, 5, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd27a })
    );
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
    return g;
  }

  function createMeatMesh() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 6),
      new THREE.MeshLambertMaterial({ color: 0xd45b4a })
    );
    body.scale.set(1, 0.68, 0.8);
    g.add(body);
    const fat = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 6, 6),
      new THREE.MeshLambertMaterial({ color: 0xf4c4b6 })
    );
    fat.position.set(0.08, 0.08, 0.05);
    fat.scale.set(1, 0.6, 0.6);
    g.add(fat);
    const bone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.34, 6),
      new THREE.MeshLambertMaterial({ color: 0xf4ecd8, map: t.boneTex })
    );
    bone.rotation.z = Math.PI / 2;
    bone.position.x = -0.24;
    g.add(bone);
    return g;
  }

  function createRoastedMeatMesh() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x9b542e, roughness: 0.55, metalness: 0.08 })
    );
    body.scale.set(1, 0.68, 0.8);
    g.add(body);
    const charMat = new THREE.MeshBasicMaterial({ color: 0x2a160e });
    for (let i = 0; i < 4; i++) {
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.02), charMat);
      mark.position.set(rand(-0.1, 0.1), 0.05, 0.16);
      mark.rotation.z = rand(-0.3, 0.3);
      g.add(mark);
    }
    const bone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.34, 6),
      new THREE.MeshLambertMaterial({ color: 0xf4ecd8, map: t.boneTex })
    );
    bone.rotation.z = Math.PI / 2;
    bone.position.x = -0.24;
    g.add(bone);
    return g;
  }

  function createRibMesh() {
    const g = new THREE.Group();
    const meatMat = new THREE.MeshStandardMaterial({ color: 0xb85240, roughness: 0.55, metalness: 0.05 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.28, 0.17), meatMat);
    g.add(slab);
    const boneMat = new THREE.MeshLambertMaterial({ color: 0xf4ecd8, map: t.boneTex });
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.48, 6), boneMat);
      rib.rotation.z = Math.PI / 2;
      rib.position.set(0, 0.17 - i * 0.1, 0.095);
      g.add(rib);
    }
    return g;
  }

  /* ---------------- 生物與敵對怪物皮膚 ---------------- */
  function createSheepMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.58, 0.02);
    const woolMat = new THREE.MeshLambertMaterial({ color: 0xf8f6f0, map: t.furWool });
    const legMat = new THREE.MeshLambertMaterial({ color: 0x3b3838 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.45, 0.72), woolMat);
    body.position.set(0, 0.5, 0);
    g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), legMat);
    head.position.set(0, 0.56, 0.46);
    g.add(head);
    [-0.16, 0.16].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.08), legMat);
      ear.position.set(ex, 0.62, 0.42);
      g.add(ear);
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-0.07, 0.07].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), eyeMat);
      eye.position.set(ex, 0.59, 0.61);
      g.add(eye);
    });
    [
      [-0.18, 0.44],
      [0.18, 0.44],
      [-0.18, -0.26],
      [0.18, -0.26],
    ].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.1), legMat);
      leg.position.set(x, 0.16, z);
      g.add(leg);
    });
    return g;
  }

  function createPigMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.55, 0.02);
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xf2b0b6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.38, 0.68), skinMat);
    body.position.set(0, 0.42, 0);
    g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.24), skinMat);
    head.position.set(0, 0.45, 0.42);
    g.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.08), new THREE.MeshLambertMaterial({ color: 0xd8838e }));
    snout.position.set(0, 0.41, 0.56);
    g.add(snout);
    [-0.14, 0.14].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.06), skinMat);
      ear.position.set(ex, 0.62, 0.4);
      g.add(ear);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), new THREE.MeshBasicMaterial({ color: 0x1a1a1a }));
      eye.position.set(ex * 0.55, 0.5, 0.55);
      g.add(eye);
    });
    [
      [-0.16, 0.36],
      [0.16, 0.36],
      [-0.16, -0.22],
      [0.16, -0.22],
    ].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), skinMat);
      leg.position.set(x, 0.12, z);
      g.add(leg);
    });
    return g;
  }

  function createWolfMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.78, 0.025);
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x626874, map: t.furWolf });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.52, 1.28), bodyMat);
    body.position.y = 0.5;
    g.add(body);
    const ruff = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.56, 0.38), new THREE.MeshLambertMaterial({ color: 0x454a54, map: t.furWolf }));
    ruff.position.set(0, 0.54, 0.48);
    g.add(ruff);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.44), bodyMat);
    head.position.set(0, 0.7, 0.78);
    g.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.24), bodyMat);
    snout.position.set(0, 0.62, 1.05);
    g.add(snout);
    const hornMat = new THREE.MeshLambertMaterial({ color: 0x2a2c34 });
    [-0.13, 0.13].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 4), hornMat);
      ear.position.set(x, 0.99, 0.7);
      ear.rotation.z = x < 0 ? 0.22 : -0.22;
      g.add(ear);
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
    [-0.12, 0.12].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 3), eyeMat);
      eye.rotation.x = -Math.PI / 2;
      eye.rotation.z = Math.PI;
      eye.position.set(x, 0.74, 1.01);
      g.add(eye);
    });
    [
      [-0.22, 0.42],
      [0.22, 0.42],
      [-0.22, -0.42],
      [0.22, -0.42],
    ].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.14), bodyMat);
      leg.position.set(x, 0.24, z);
      g.add(leg);
    });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.54), bodyMat);
    tail.position.set(0, 0.56, -0.82);
    tail.rotation.x = Math.PI / 2.6;
    g.add(tail);
    return g;
  }

  function createDeerMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.62, 0.025);
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0xd4a472, map: t.furDeer });
    const legMat = new THREE.MeshLambertMaterial({ color: 0x8e6840, map: t.barkWood });
    [-0.14, 0.14].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.18), legMat);
      leg.position.set(x, 0.35, 0);
      g.add(leg);
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.32), bodyMat);
    body.position.set(0, 0.98, 0);
    g.add(body);
    [-0.29, 0.29].forEach((x) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.14), bodyMat);
      arm.position.set(x, 0.92, 0.02);
      arm.rotation.x = 0.12;
      g.add(arm);
    });
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), bodyMat);
    neck.position.set(0, 1.36, 0.02);
    g.add(neck);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.32), bodyMat);
    head.position.set(0, 1.62, 0.08);
    g.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.16), bodyMat);
    snout.position.set(0, 1.56, 0.28);
    g.add(snout);
    [-0.08, 0.08].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), new THREE.MeshBasicMaterial({ color: 0x1a1a1a }));
      eye.position.set(ex, 1.66, 0.25);
      g.add(eye);
    });
    const antlerMat = new THREE.MeshLambertMaterial({ color: 0x6b4c32, map: t.barkWood });
    [-0.1, 0.1].forEach((x) => {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.32, 5), antlerMat);
      stem.position.set(x, 1.9, 0.02);
      stem.rotation.z = x < 0 ? 0.3 : -0.3;
      g.add(stem);
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.18, 4), antlerMat);
      branch.position.set(x * 1.7, 2.04, -0.02);
      branch.rotation.z = x < 0 ? 1.1 : -1.1;
      g.add(branch);
    });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.1), new THREE.MeshLambertMaterial({ color: 0xf2e8d4 }));
    tail.position.set(0, 0.98, -0.19);
    g.add(tail);
    return g;
  }

  function createCultistMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.62, 0.025);
    const robeMat = new THREE.MeshLambertMaterial({ color: 0x5c4266, map: t.clothRobe });
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.32, 7), robeMat);
    robe.position.y = 0.66;
    g.add(robe);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), robeMat);
    head.position.y = 1.44;
    g.add(head);
    const hoodPeak = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 5), robeMat);
    hoodPeak.position.y = 1.68;
    g.add(hoodPeak);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
    [-0.07, 0.07].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
      eye.position.set(x, 1.44, 0.16);
      g.add(eye);
    });
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.72, 6),
      new THREE.MeshLambertMaterial({ color: 0x6e4a2e, map: t.barkWood })
    );
    handle.position.set(0.38, 0.95, 0.1);
    handle.rotation.z = 0.5;
    g.add(handle);
    const axeHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xb2bac4, map: t.metalSteel, metalness: 0.65, roughness: 0.25 })
    );
    axeHead.position.set(0.58, 1.18, 0.1);
    axeHead.rotation.z = 0.5;
    g.add(axeHead);
    return g;
  }

  function createAlphaMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.9, 0.025);
    const furMat = new THREE.MeshLambertMaterial({ color: 0x6a6c7a, map: t.furWolf });
    [-0.19, 0.19].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.0, 0.26), furMat);
      leg.position.set(x, 0.5, 0);
      g.add(leg);
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.08, 0.42), furMat);
    torso.position.set(0, 1.32, 0);
    g.add(torso);
    [-0.46, 0.46].forEach((x) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 0.22), furMat);
      arm.position.set(x, 1.2, 0.05);
      arm.rotation.z = x < 0 ? 0.18 : -0.18;
      g.add(arm);
      const clawMat = new THREE.MeshBasicMaterial({ color: 0xf4ecd8 });
      for (let i = -1; i <= 1; i++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 4), clawMat);
        claw.position.set(x + i * 0.06, 0.78, 0.16);
        claw.rotation.x = Math.PI / 2.3;
        g.add(claw);
      }
    });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.48), furMat);
    head.position.set(0, 1.98, 0.06);
    g.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.28), furMat);
    snout.position.set(0, 1.9, 0.32);
    g.add(snout);
    [-0.13, 0.13].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 4), furMat);
      ear.position.set(x, 2.25, 0);
      g.add(ear);
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffb828 });
    [-0.1, 0.1].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.075, 3), eyeMat);
      eye.rotation.x = -Math.PI / 2;
      eye.rotation.z = Math.PI;
      eye.position.set(x, 2.02, 0.31);
      g.add(eye);
    });
    return g;
  }

  function createCultKingMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.95, 0.025);
    const robeMat = new THREE.MeshLambertMaterial({ color: 0x8a1c28, map: t.clothRobe });
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.95, 8), robeMat);
    robe.position.y = 0.98;
    g.add(robe);
    const mantle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.56, 0.42, 8),
      new THREE.MeshStandardMaterial({ color: 0xf0c250, map: t.metalGold, metalness: 0.65, roughness: 0.3 })
    );
    mantle.position.y = 1.65;
    g.add(mantle);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), robeMat);
    head.position.y = 2.08;
    g.add(head);
    const crownMat = new THREE.MeshBasicMaterial({ color: 0xff2838 });
    for (let i = 0; i < 6; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.3, 4), crownMat);
      const a = (i / 6) * Math.PI * 2;
      spike.position.set(Math.cos(a) * 0.17, 2.38, Math.sin(a) * 0.17);
      g.add(spike);
    }
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
    [-0.1, 0.1].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), eyeMat);
      eye.position.set(x, 2.08, 0.22);
      g.add(eye);
    });
    const staffMat = new THREE.MeshLambertMaterial({ color: 0x3b2a34, map: t.metalObsidian });
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.15, 6), staffMat);
    staff.position.set(0.58, 1.3, 0.1);
    g.add(staff);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: 0xff2828 })
    );
    orb.position.set(0.58, 2.42, 0.1);
    g.add(orb);
    return g;
  }

  function createPolarBearMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 1.05, 0.025);
    const furMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: t.furBear });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 1.62), furMat);
    body.position.y = 0.7;
    g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.45, 0.52), furMat);
    head.position.set(0, 0.86, 0.96);
    g.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.26), furMat);
    snout.position.set(0, 0.76, 1.24);
    g.add(snout);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.04), new THREE.MeshBasicMaterial({ color: 0x1a1a1a }));
    nose.position.set(0, 0.78, 1.37);
    g.add(nose);
    [-0.12, 0.12].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0x181818 }));
      eye.position.set(x, 0.92, 1.23);
      g.add(eye);
    });
    [-0.16, 0.16].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), furMat);
      ear.position.set(x, 1.09, 0.85);
      g.add(ear);
    });
    [
      [-0.32, 0.55],
      [0.32, 0.55],
      [-0.32, -0.55],
      [0.32, -0.55],
    ].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.26), furMat);
      leg.position.set(x, 0.32, z);
      g.add(leg);
    });
    return g;
  }

  function createLavaDemonMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.85, 0.025);
    const rockMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: t.obsidianLava });
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff6a1e });
    [-0.19, 0.19].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 0.26), rockMat);
      leg.position.set(x, 0.48, 0);
      g.add(leg);
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.0, 0.42), rockMat);
    torso.position.set(0, 1.26, 0);
    g.add(torso);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), lavaMat);
    core.position.set(0, 1.28, 0.22);
    g.add(core);
    [-0.42, 0.42].forEach((x) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.76, 0.22), rockMat);
      arm.position.set(x, 1.18, 0.05);
      arm.rotation.z = x < 0 ? 0.15 : -0.15;
      g.add(arm);
    });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.38, 0.42), rockMat);
    head.position.set(0, 1.92, 0.05);
    g.add(head);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd23a });
    [-0.1, 0.1].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.02), eyeMat);
      eye.position.set(x, 1.94, 0.27);
      g.add(eye);
    });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.44, 6), lavaMat);
    flame.position.set(0, 2.3, 0);
    g.add(flame);
    return g;
  }

  function createSkeletonMesh(withBow) {
    const g = new THREE.Group();
    addContactShadow(g, 0.58, 0.025);
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, map: t.boneTex, roughness: 0.65, metalness: 0.05 });
    [-0.14, 0.14].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.85, 6), boneMat);
      leg.position.set(x, 0.42, 0);
      g.add(leg);
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.22), boneMat);
    torso.position.y = 1.12;
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), boneMat);
    head.position.y = 1.55;
    g.add(head);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2a2a2a });
    [-0.07, 0.07].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
      eye.position.set(x, 1.56, 0.165);
      g.add(eye);
    });
    [-0.28, 0.28].forEach((x) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 6), boneMat);
      arm.position.set(x, 1.05, 0);
      arm.rotation.z = x < 0 ? 0.3 : -0.3;
      g.add(arm);
    });
    if (withBow) {
      const bowMat = new THREE.MeshStandardMaterial({ color: 0x8a603b, map: t.barkWood, roughness: 0.6, metalness: 0.1 });
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.028, 6, 12, Math.PI * 1.4), bowMat);
      bow.position.set(0.36, 1.05, 0.12);
      bow.rotation.y = Math.PI / 2;
      g.add(bow);
    } else {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6),
        new THREE.MeshStandardMaterial({ color: 0x5c3e26, map: t.barkWood, roughness: 0.7 })
      );
      handle.position.set(0.4, 1.05, 0.1);
      handle.rotation.z = 0.5;
      g.add(handle);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 0.52, 0.035),
        new THREE.MeshStandardMaterial({ color: 0xd0d6de, map: t.metalSteel, roughness: 0.25, metalness: 0.8 })
      );
      blade.position.set(0.58, 1.3, 0.1);
      blade.rotation.z = 0.5;
      g.add(blade);
    }
    return g;
  }

  function createZombieMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.6, 0.025);
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: t.zombieSkin, roughness: 0.85, metalness: 0 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0x5a7088, map: t.clothRobe, roughness: 0.85, metalness: 0 });
    [-0.15, 0.15].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.24), clothMat);
      leg.position.set(x, 0.42, 0);
      g.add(leg);
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.3), clothMat);
    torso.position.y = 1.15;
    g.add(torso);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), skinMat);
    head.position.y = 1.62;
    g.add(head);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd8ea38 });
    [-0.08, 0.08].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), eyeMat);
      eye.position.set(x, 1.63, 0.17);
      g.add(eye);
    });
    [-0.32, 0.32].forEach((x) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.18), skinMat);
      arm.position.set(x, 1.15, 0.24);
      arm.rotation.x = -0.9;
      g.add(arm);
    });
    return g;
  }

  function createMammothMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 2.2, 0.03);
    const furMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: t.furMammoth });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.65, 3.25), furMat);
    body.position.y = 1.5;
    g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.24, 1.24), furMat);
    head.position.set(0, 1.9, 1.9);
    g.add(head);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.35, 7), furMat);
    trunk.position.set(0, 1.28, 2.68);
    trunk.rotation.x = 0.25;
    g.add(trunk);
    const tuskMat = new THREE.MeshLambertMaterial({ color: 0xf4ecd8, map: t.boneTex });
    [-0.36, 0.36].forEach((x) => {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.96, 6), tuskMat);
      tusk.position.set(x, 1.4, 2.52);
      tusk.rotation.x = Math.PI / 2.2;
      g.add(tusk);
    });
    [
      [-0.8, 1.1],
      [0.8, 1.1],
      [-0.8, -1.1],
      [0.8, -1.1],
    ].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 1.6, 7), furMat);
      leg.position.set(x, 0.8, z);
      g.add(leg);
    });
    return g;
  }

  /* ---------------- 藍圖防禦與鍋釜 ---------------- */
  function createWallMesh() {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0xb8865a, map: t.woodPlank });
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 0.22), mat);
    plank.position.y = 0.75;
    g.add(plank);
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x9aa2aa, map: t.metalSteel, metalness: 0.55, roughness: 0.35 });
    const beam1 = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.14, 0.26), beamMat);
    beam1.position.set(0, 0.3, 0);
    g.add(beam1);
    const beam2 = beam1.clone();
    beam2.position.y = 1.2;
    g.add(beam2);
    for (let sx = -0.9; sx <= 0.91; sx += 0.45) {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 5), mat);
      tip.position.set(sx, 1.64, 0);
      g.add(tip);
    }
    return g;
  }

  function createSpikeMesh() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.1, 1.12),
      new THREE.MeshLambertMaterial({ color: 0x8a603a, map: t.woodPlank })
    );
    base.position.y = 0.05;
    g.add(base);
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0xc8d0da, map: t.metalSteel, metalness: 0.7, roughness: 0.25 });
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.52, 5), spikeMat);
      spike.position.set(rand(-0.38, 0.38), 0.29, rand(-0.38, 0.38));
      g.add(spike);
    }
    return g;
  }

  function createTowerMesh() {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: 0xb08256, map: t.woodPlank });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.4, 7), woodMat);
    post.position.y = 1.2;
    g.add(post);
    const platform = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.95), woodMat);
    platform.position.y = 2.35;
    g.add(platform);
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xb8c2cc, map: t.metalSteel, metalness: 0.7, roughness: 0.25 });
    const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.74, 6), bowMat);
    bow.rotation.z = Math.PI / 2;
    bow.position.y = 2.58;
    g.add(bow);
    return g;
  }

  function createCauldronMesh() {
    const g = new THREE.Group();
    addContactShadow(g, 0.78, 0.02);
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x5c6472, map: t.metalObsidian, metalness: 0.6, roughness: 0.35 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.4, 6), ironMat);
      leg.position.set(Math.cos(a) * 0.35, 0.2, Math.sin(a) * 0.35);
      leg.rotation.z = Math.cos(a) * 0.3;
      leg.rotation.x = Math.sin(a) * -0.3;
      g.add(leg);
    }
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 8), ironMat);
    pot.scale.set(1, 0.75, 1);
    pot.position.y = 0.62;
    g.add(pot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 6, 14), ironMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.92;
    g.add(rim);
    const liquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.43, 0.43, 0.06, 12),
      new THREE.MeshBasicMaterial({ color: 0x5aa8ff, map: t.waterRipple, transparent: true, opacity: 0.9 })
    );
    liquid.name = "liquid";
    liquid.position.y = 0.8;
    liquid.visible = false;
    g.add(liquid);
    return g;
  }

  /* ---------------- 武器與裝甲全套高質感皮膚 ---------------- */
  function createWeaponMesh(type) {
    const v98 = createV98WeaponMesh(type, skins);
    if (v98) return v98;
    const g = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xa67449, map: t.barkWood, roughness: 0.65, metalness: 0.05 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xc2ccd8, map: t.metalSteel, roughness: 0.26, metalness: 0.75 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4ca48, map: t.metalGold, roughness: 0.26, metalness: 0.82 });
    const diaMat = new THREE.MeshStandardMaterial({ color: 0x9cf4fa, map: t.iceCrystal, roughness: 0.14, metalness: 0.35 });

    if (type === "fists") {
      const fist = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.16, 1),
        new THREE.MeshStandardMaterial({ color: 0xe6b484, roughness: 0.55, metalness: 0.05 })
      );
      g.add(fist);
    } else if (type === "woodpickaxe" || type === "stonepickaxe") {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.86, 7), woodMat);
      handle.rotation.z = Math.PI / 2.4;
      g.add(handle);
      const headMat =
        type === "stonepickaxe"
          ? new THREE.MeshStandardMaterial({ color: 0xa6aeb8, map: t.stoneBrick, roughness: 0.75, metalness: 0.15 })
          : woodMat;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.1), headMat);
      head.position.set(0.42, 0.35, 0);
      head.rotation.z = Math.PI / 2.4;
      g.add(head);
    } else if (type === "meat") {
      const held = createMeatMesh();
      held.scale.setScalar(1.3);
      g.add(held);
    } else if (type === "roastedmeat") {
      const held = createRoastedMeatMesh();
      held.scale.setScalar(1.3);
      g.add(held);
    } else if (type === "ribs") {
      const held = createRibMesh();
      held.scale.setScalar(1.3);
      g.add(held);
    } else if (type === "shield") {
      const face = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.08, 10),
        new THREE.MeshStandardMaterial({ color: 0xb0844e, map: t.woodPlank, roughness: 0.45, metalness: 0.25 })
      );
      face.rotation.z = Math.PI / 2;
      g.add(face);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 12), steelMat);
      rim.rotation.y = Math.PI / 2;
      g.add(rim);
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 8), goldMat);
      boss.rotation.z = Math.PI / 2;
      boss.position.x = 0.05;
      g.add(boss);
    } else if (type === "stick") {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.3, 8), woodMat);
      shaft.rotation.z = Math.PI / 3.2;
      g.add(shaft);
    } else if (type === "spear") {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.7, 8), woodMat);
      shaft.rotation.z = Math.PI / 3.2;
      g.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.36, 6), steelMat);
      tip.position.set(0.75, 0.55, 0);
      tip.rotation.z = Math.PI / 3.2;
      g.add(tip);
    } else if (type === "torch") {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.1, 8), woodMat);
      g.add(shaft);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.1, 8), steelMat);
      cup.position.y = 0.55;
      g.add(cup);
      const flameTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 7), new THREE.MeshBasicMaterial({ color: 0xffb15c }));
      flameTip.position.y = 0.78;
      g.add(flameTip);
    } else if (type === "diamondsword") {
      const hilt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.32, 8),
        new THREE.MeshStandardMaterial({ color: 0x3b4252, map: t.metalObsidian, roughness: 0.4, metalness: 0.45 })
      );
      hilt.rotation.z = Math.PI / 3.2;
      g.add(hilt);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.065, 0.09), steelMat);
      guard.position.set(0.16, 0.09, 0);
      guard.rotation.z = Math.PI / 3.2;
      g.add(guard);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.055), diaMat);
      blade.position.set(0.76, 0.41, 0);
      blade.rotation.z = Math.PI / 3.2;
      g.add(blade);
    } else if (type === "goldsword") {
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.32, 8), woodMat);
      hilt.rotation.z = Math.PI / 3.2;
      g.add(hilt);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.065, 0.09), goldMat);
      guard.position.set(0.16, 0.09, 0);
      guard.rotation.z = Math.PI / 3.2;
      g.add(guard);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.055), goldMat);
      blade.position.set(0.76, 0.41, 0);
      blade.rotation.z = Math.PI / 3.2;
      g.add(blade);
    } else if (type === "energygun") {
      const gunMat = new THREE.MeshStandardMaterial({ color: 0x455066, map: t.metalObsidian, roughness: 0.28, metalness: 0.78 });
      const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.72, 8), gunMat);
      frame.rotation.z = Math.PI / 2;
      frame.position.set(0.1, 0.4, 0);
      g.add(frame);
      const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.16, 14), steelMat);
      muzzle.rotation.z = Math.PI / 2;
      muzzle.position.set(0.52, 0.4, 0);
      g.add(muzzle);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 14), new THREE.MeshBasicMaterial({ color: 0xff5a3c }));
      core.rotation.z = Math.PI / 2;
      core.position.set(0.58, 0.4, 0);
      g.add(core);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.34, 0.16), gunMat);
      grip.position.set(-0.24, 0.18, 0);
      grip.rotation.z = -0.25;
      g.add(grip);
      const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.24), gunMat);
      backPlate.position.set(-0.26, 0.44, 0);
      g.add(backPlate);
    } else if (type === "goodaxe") {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), woodMat);
      handle.rotation.z = Math.PI / 3.2;
      g.add(handle);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.065), steelMat);
      head.position.set(0.62, 0.68, 0);
      head.rotation.z = Math.PI / 3.2;
      g.add(head);
      const edge = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.13, 3), new THREE.MeshStandardMaterial({ color: 0xeff5fa, roughness: 0.2, metalness: 0.85 }));
      edge.position.set(0.78, 0.78, 0);
      edge.rotation.z = Math.PI / 3.2 - Math.PI / 2;
      g.add(edge);
    } else if (type === "heavymace") {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.02, 8), woodMat);
      handle.rotation.z = Math.PI / 3.2;
      g.add(handle);
      const headMat = new THREE.MeshStandardMaterial({ color: 0x8a929e, map: t.metalSteel, roughness: 0.25, metalness: 0.85 });
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.44, 10), headMat);
      head.position.set(0.7, 0.8, 0);
      head.rotation.z = Math.PI / 3.2 + Math.PI / 2;
      g.add(head);
      [-0.17, 0.17].forEach((o) => {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.055, 10), goldMat);
        band.position.set(0.7 + Math.cos(Math.PI / 3.2) * o * -1, 0.8 + Math.sin(Math.PI / 3.2) * o * -1, 0);
        band.rotation.z = Math.PI / 3.2 + Math.PI / 2;
        g.add(band);
      });
    } else if (type === "mace") {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.86, 8), woodMat);
      handle.rotation.z = Math.PI / 3.2;
      g.add(handle);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), steelMat);
      head.position.set(0.62, 0.68, 0);
      g.add(head);
      for (let i = 0; i < 6; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 4), steelMat);
        const a = (i / 6) * Math.PI * 2;
        spike.position.set(0.62 + Math.cos(a) * 0.16, 0.68 + Math.sin(a) * 0.16, 0);
        spike.rotation.z = a - Math.PI / 2;
        g.add(spike);
      }
    } else if (type === "poisonspear") {
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.055, 1.7, 8),
        new THREE.MeshStandardMaterial({ color: 0x4c683a, map: t.barkWood, roughness: 0.5 })
      );
      shaft.rotation.z = Math.PI / 3.2;
      g.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.36, 6), new THREE.MeshBasicMaterial({ color: 0x6de85a }));
      tip.position.set(0.75, 0.55, 0);
      tip.rotation.z = Math.PI / 3.2;
      g.add(tip);
      const drip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), new THREE.MeshBasicMaterial({ color: 0x6de85a }));
      drip.position.set(0.6, 0.44, 0);
      g.add(drip);
    } else if (type === "infernospear") {
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.055, 1.8, 8),
        new THREE.MeshStandardMaterial({ color: 0x4e1a12, map: t.obsidianLava, roughness: 0.45, emissive: 0x300500 })
      );
      shaft.rotation.z = Math.PI / 3.2;
      g.add(shaft);
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.56, 6), new THREE.MeshBasicMaterial({ color: 0xff4a12 }));
      blade.position.set(0.8, 0.62, 0);
      blade.rotation.z = Math.PI / 3.2;
      g.add(blade);
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.4, 6), new THREE.MeshBasicMaterial({ color: 0xffd25a }));
      core.position.set(0.8, 0.62, 0.001);
      core.rotation.z = Math.PI / 3.2;
      g.add(core);
      [-1, 1].forEach((side) => {
        const barb = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 5), new THREE.MeshBasicMaterial({ color: 0xff7a1a }));
        barb.position.set(0.62, 0.46, side * 0.1);
        barb.rotation.z = Math.PI / 3.2;
        barb.rotation.x = side * 0.7;
        g.add(barb);
      });
      for (let i = 0; i < 4; i++) {
        const ember = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff9a2a }));
        ember.position.set(0.45 + i * 0.12, 0.34 + i * 0.1 + rand(-0.03, 0.03), rand(-0.07, 0.07));
        g.add(ember);
      }
    } else if (type === "soup") {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.11, 0.13, 10), new THREE.MeshStandardMaterial({ color: 0xf0e8d4, roughness: 0.45 }));
      g.add(bowl);
      const soupTop = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 10), new THREE.MeshStandardMaterial({ color: 0xe6943e, roughness: 0.4 }));
      soupTop.position.y = 0.07;
      g.add(soupTop);
    } else if (type === "fishingrod") {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.6, 8), woodMat);
      rod.rotation.z = Math.PI / 2.6;
      g.add(rod);
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8), goldMat);
      reel.rotation.x = Math.PI / 2;
      reel.position.set(-0.22, -0.05, 0.05);
      g.add(reel);
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 4), new THREE.MeshBasicMaterial({ color: 0xe8f0ff }));
      line.position.set(0.68, -0.35, 0);
      g.add(line);
    }
    g.position.y = 1;
    return g;
  }

  function createArmorMesh(type) {
    const v98 = createV98ArmorMesh(type, skins);
    if (v98) return v98;
    const g = new THREE.Group();
    const diamondMat = new THREE.MeshStandardMaterial({ color: 0x9cf4fa, map: t.metalFrost, roughness: 0.14, metalness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4cc44, map: t.metalGold, roughness: 0.26, metalness: 0.8 });

    if (type === "diamondchest") {
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.56, 0.25), diamondMat);
      g.add(chest);
      [-0.33, 0.33].forEach((x) => {
        const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.18, 0.22), diamondMat);
        shoulder.position.set(x, 0.27, 0);
        g.add(shoulder);
      });
    } else if (type === "diamondhelmet") {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.2, 8), diamondMat);
      g.add(band);
      const peak = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.32, 5), diamondMat);
      peak.position.y = 0.24;
      g.add(peak);
      const guard = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.22, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x62ccd6, map: t.metalSteel, roughness: 0.4, metalness: 0.4 })
      );
      guard.position.set(0, -0.1, 0.23);
      g.add(guard);
    } else if (type === "diamondlegs") {
      [-0.12, 0.12].forEach((x) => {
        const greave = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.5, 0.19), diamondMat);
        greave.position.set(x, 0, 0);
        g.add(greave);
      });
    } else if (type === "furcloak") {
      const cloakMat = new THREE.MeshStandardMaterial({ color: 0x967048, map: t.furMammoth, roughness: 0.85, metalness: 0 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.56, 0.18), cloakMat);
      g.add(body);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.15, 0.22), new THREE.MeshStandardMaterial({ color: 0xf4eee0, map: t.furBear, roughness: 0.9 }));
      collar.position.set(0, 0.32, 0);
      g.add(collar);
    } else if (type === "polarhat") {
      const furMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: t.furBear, roughness: 0.9, metalness: 0 });
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.33, 0.37), furMat);
      g.add(dome);
      [-0.14, 0.14].forEach((x) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), furMat);
        ear.position.set(x, 0.2, 0);
        g.add(ear);
      });
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.14), furMat);
      snout.position.set(0, -0.06, 0.22);
      g.add(snout);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.03), new THREE.MeshBasicMaterial({ color: 0x2a2a2a }));
      nose.position.set(0, -0.06, 0.3);
      g.add(nose);
    } else if (type === "polargloves") {
      const furMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: t.furBear, roughness: 0.9, metalness: 0 });
      [-0.15, 0.15].forEach((x) => {
        const paw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.2), furMat);
        paw.position.set(x, 0, 0);
        g.add(paw);
      });
    } else if (type === "thornchest") {
      const chestMat = new THREE.MeshStandardMaterial({ color: 0x526a3c, map: t.foliagePine, roughness: 0.5, metalness: 0.3 });
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.24), chestMat);
      g.add(chest);
      const thornMat = new THREE.MeshStandardMaterial({ color: 0x26381c, roughness: 0.45, metalness: 0.35 });
      for (let i = 0; i < 8; i++) {
        const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.13, 4), thornMat);
        thorn.position.set(rand(-0.22, 0.22), rand(-0.22, 0.22), 0.13);
        thorn.rotation.x = Math.PI / 2 + rand(-0.3, 0.3);
        g.add(thorn);
      }
    } else if (type === "hellhelmet") {
      const hellMat = new THREE.MeshStandardMaterial({ color: 0x461c1c, map: t.obsidianLava, roughness: 0.4, metalness: 0.4 });
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.31, 0.35), hellMat);
      g.add(dome);
      const hornMat = new THREE.MeshBasicMaterial({ color: 0xff5a2e });
      [-0.14, 0.14].forEach((x) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 5), hornMat);
        horn.position.set(x, 0.24, 0);
        horn.rotation.z = x < 0 ? 0.3 : -0.3;
        g.add(horn);
      });
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.06), hornMat);
      visor.position.set(0, -0.02, 0.19);
      g.add(visor);
    } else if (type === "advthornchest") {
      const chestMat = new THREE.MeshStandardMaterial({ color: 0xaa2828, map: t.obsidianLava, roughness: 0.42, metalness: 0.4 });
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.57, 0.26), chestMat);
      g.add(chest);
      const thornMat = new THREE.MeshStandardMaterial({ color: 0x481010, roughness: 0.45, metalness: 0.35 });
      for (let i = 0; i < 12; i++) {
        const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 4), thornMat);
        thorn.position.set(rand(-0.24, 0.24), rand(-0.24, 0.24), 0.14);
        thorn.rotation.x = Math.PI / 2 + rand(-0.3, 0.3);
        g.add(thorn);
      }
    } else if (type === "infernohelmet") {
      const hellMat = new THREE.MeshStandardMaterial({ color: 0x868c96, map: t.metalSteel, roughness: 0.35, metalness: 0.55 });
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.31, 0.35), hellMat);
      g.add(dome);
      const hornMat = new THREE.MeshStandardMaterial({ color: 0x484d54, map: t.metalObsidian, roughness: 0.4, metalness: 0.45 });
      [-0.14, 0.14].forEach((x) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 5), hornMat);
        horn.position.set(x, 0.24, 0);
        horn.rotation.z = x < 0 ? 0.3 : -0.3;
        g.add(horn);
      });
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xff5a2e }));
      visor.position.set(0, -0.02, 0.19);
      g.add(visor);
    } else if (type === "poisonthorn") {
      const chestMat = new THREE.MeshStandardMaterial({ color: 0x3b723b, map: t.foliagePine, roughness: 0.45, metalness: 0.3 });
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.24), chestMat);
      g.add(chest);
      const thornMat = new THREE.MeshBasicMaterial({ color: 0x6de85a });
      for (let i = 0; i < 8; i++) {
        const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.13, 4), thornMat);
        thorn.position.set(rand(-0.22, 0.22), rand(-0.22, 0.22), 0.13);
        thorn.rotation.x = Math.PI / 2 + rand(-0.3, 0.3);
        g.add(thorn);
      }
    } else if (type === "goldchest") {
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.56, 0.25), goldMat);
      g.add(chest);
      [-0.33, 0.33].forEach((x) => {
        const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.18, 0.22), goldMat);
        shoulder.position.set(x, 0.27, 0);
        g.add(shoulder);
      });
    } else if (type === "goldhelmet") {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.2, 8), goldMat);
      g.add(band);
      const peak = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.32, 5), goldMat);
      peak.position.y = 0.24;
      g.add(peak);
    } else if (type === "goldlegs") {
      [-0.12, 0.12].forEach((x) => {
        const greave = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.5, 0.19), goldMat);
        greave.position.set(x, 0, 0);
        g.add(greave);
      });
    }
    g.position.y = 1;
    return g;
  }

  function createCampfireExtras() {
    const ring = new THREE.Group();
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x868a94, map: t.stoneBrick });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat);
      st.scale.set(1.15, 0.72, 1.0);
      st.position.set(Math.cos(a) * 0.92, 0.12, Math.sin(a) * 0.92);
      st.rotation.y = a;
      ring.add(st);
    }
    return ring;
  }

  return {
    createPlayerCharMesh,
    createCompanionMesh,
    createVerityMesh,
    decorateLobby,
    createTree,
    createIceRock,
    createVolcanicRock,
    createDeadTree,
    createBrokenWall,
    createLobbyBlockMesh,
    createPvpPadMesh,
    createCareerShopMesh,
    createHutMesh,
    createMerchantMesh,
    createWorkbenchMesh,
    createGrassTuft,
    createFencePost,
    createChurchMesh,
    createEnchantTableMesh,
    createPortalMesh,
    createHellCastleMesh,
    createCaveEntranceMesh,
    createChestMesh,
    createColosseumMesh,
    createBucketMesh,
    createWoodMesh,
    createFoodMesh,
    createStoneMesh,
    createGemMesh,
    createMeatMesh,
    createRoastedMeatMesh,
    createRibMesh,
    createSheepMesh,
    createPigMesh,
    createWolfMesh,
    createDeerMesh,
    createCultistMesh,
    createAlphaMesh,
    createCultKingMesh,
    createPolarBearMesh,
    createLavaDemonMesh,
    createSkeletonMesh,
    createZombieMesh,
    createMammothMesh,
    createWallMesh,
    createSpikeMesh,
    createTowerMesh,
    createCauldronMesh,
    createWeaponMesh,
    createArmorMesh,
    createCampfireExtras,
  };
}
