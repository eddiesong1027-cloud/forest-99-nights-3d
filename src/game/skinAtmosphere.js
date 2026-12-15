import * as THREE from "three";

export function createAtmosphere(scene, skins) {
  const skyGeo = new THREE.SphereGeometry(150, 20, 14);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skins.tex.skyGradient,
    color: 0x8fae86,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
    depthTest: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.renderOrder = -1000;
  scene.add(skyDome);

  // Crisp starry canopy (visible in Lobby & Night)
  const starsGroup = new THREE.Group();
  const starGeo = new THREE.OctahedronGeometry(0.45, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xeef6ff, fog: false, depthWrite: false });
  const starSeeds = [];
  for (let i = 0; i < 44; i++) {
    const theta = (i * 2.399963) % (Math.PI * 2);
    const elev = 0.2 + ((i * 0.6180339) % 0.72);
    const r = 130;
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.set(
      Math.cos(theta) * Math.cos(elev) * r,
      Math.sin(elev) * r,
      Math.sin(theta) * Math.cos(elev) * r
    );
    const sc = 0.65 + ((i * 7) % 10) * 0.08;
    star.scale.setScalar(sc);
    starSeeds.push({ mesh: star, base: sc, phase: i * 0.7 });
    starsGroup.add(star);
  }
  starsGroup.renderOrder = -990;
  scene.add(starsGroup);

  // Stylized low-poly fluffy clouds
  const cloudsGroup = new THREE.Group();
  const puffGeo = new THREE.DodecahedronGeometry(1, 0);
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xf4f7f2,
    transparent: true,
    opacity: 0.86,
    fog: false,
    depthWrite: false,
  });
  const clouds = [];
  for (let i = 0; i < 10; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 2);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      const sx = 2.6 + (p === 1 ? 1.4 : 0);
      const sy = 1.25 + (p === 1 ? 0.55 : 0);
      const sz = 2.1 + (p % 2) * 0.4;
      m.scale.set(sx, sy, sz);
      m.position.set((p - (puffs - 1) * 0.5) * 2.3, p === 1 ? 0.45 : 0, (p % 2 === 0 ? 0.35 : -0.35));
      m.renderOrder = -500;
      cg.add(m);
    }
    const ang = (i / 10) * Math.PI * 2 + 0.3;
    const dist = 36 + (i % 3) * 24;
    const cloud = {
      group: cg,
      ox: Math.cos(ang) * dist,
      oy: 28 + (i % 4) * 3.8,
      oz: Math.sin(ang) * dist,
      speed: 0.7 + (i % 3) * 0.35,
    };
    cg.position.set(cloud.ox, cloud.oy, cloud.oz);
    cloudsGroup.add(cg);
    clouds.push(cloud);
  }
  scene.add(cloudsGroup);

  // Radiant Sun & Cratered Moon orbs (follow player horizon)
  const sunGroup = new THREE.Group();
  const sunOrb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(3.6, 1),
    new THREE.MeshBasicMaterial({ color: 0xffe488, fog: false, depthWrite: false })
  );
  sunOrb.renderOrder = -910;
  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd268, transparent: true, opacity: 0.25, fog: false, depthWrite: false })
  );
  sunHalo.renderOrder = -900;
  sunGroup.add(sunOrb, sunHalo);
  scene.add(sunGroup);

  const moonGroup = new THREE.Group();
  const moonOrb = new THREE.Mesh(
    new THREE.SphereGeometry(2.9, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xeaf2ff, fog: false, depthWrite: false })
  );
  moonOrb.renderOrder = -910;
  const moonHalo = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x9ac8ff, transparent: true, opacity: 0.2, fog: false, depthWrite: false })
  );
  moonHalo.renderOrder = -900;
  moonGroup.add(moonOrb, moonHalo);
  scene.add(moonGroup);

  let elapsed = 0;

  function update(rigPos, dt, state) {
    elapsed += dt;
    skyDome.position.set(rigPos.x, rigPos.y, rigPos.z);
    starsGroup.position.set(rigPos.x, rigPos.y, rigPos.z);
    cloudsGroup.position.set(rigPos.x, 0, rigPos.z);

    let skyHex = 0x7ea6c8;
    let cloudHex = 0xf5f8f5;
    let cloudOp = 0.85;
    let showStars = false;
    let showSun = true;
    let showMoon = false;

    if (state.inLobby) {
      skyHex = 0x263f66;
      cloudHex = 0x728ab4;
      cloudOp = 0.62;
      showStars = true;
      showSun = false;
      showMoon = true;
    } else if (state.inCave) {
      skyHex = 0x121218;
      cloudOp = 0;
      showStars = false;
      showSun = false;
      showMoon = false;
    } else if (state.inHell) {
      skyHex = 0x781410;
      cloudHex = 0x521210;
      cloudOp = 0.55;
      showStars = false;
      showSun = false;
      showMoon = false;
    } else if (state.bloodMoon && state.phase === "night") {
      skyHex = 0x4a0b12;
      cloudHex = 0x4e141a;
      cloudOp = 0.6;
      showStars = true;
      showSun = false;
      showMoon = true;
    } else if (state.phase === "night") {
      skyHex = 0x0b172a;
      cloudHex = 0x253852;
      cloudOp = 0.52;
      showStars = true;
      showSun = false;
      showMoon = true;
    } else if (state.biome === "mystic") {
      skyHex = 0x2e5872;
      cloudHex = 0xa8e8ff;
      cloudOp = 0.78;
      showStars = true;
      showSun = true;
      showMoon = true;
    }

    skyMat.color.lerp(new THREE.Color(skyHex), Math.min(1, dt * 1.8));
    cloudMat.color.lerp(new THREE.Color(cloudHex), Math.min(1, dt * 1.8));
    cloudMat.opacity = cloudOp;
    cloudsGroup.visible = cloudOp > 0.05;

    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.ox += c.speed * dt;
      if (c.ox > 90) c.ox = -90;
      c.group.position.set(c.ox, c.oy + Math.sin(elapsed * 0.4 + i) * 0.4, c.oz);
    }

    starsGroup.visible = showStars;
    if (showStars) {
      for (let i = 0; i < starSeeds.length; i++) {
        const s = starSeeds[i];
        s.mesh.scale.setScalar(s.base * (0.75 + 0.35 * Math.sin(elapsed * 2.2 + s.phase)));
      }
    }

    sunGroup.visible = showSun;
    if (showSun) {
      sunGroup.position.set(rigPos.x + 48, 52, rigPos.z - 54);
    }
    moonGroup.visible = showMoon;
    if (showMoon) {
      moonGroup.position.set(rigPos.x + 26, 46, rigPos.z - 52);
      moonOrb.material.color.setHex(state.bloodMoon && state.phase === "night" ? 0xff4c4c : 0xeaf2ff);
    }
  }

  return { update };
}
