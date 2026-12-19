import * as THREE from 'three';

function createSoftParticleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.22, 'rgba(255,244,210,0.85)');
  rad.addColorStop(0.55, 'rgba(255,180,90,0.22)');
  rad.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPyroSystem(scene, glowMap, onSound) {
  const sparkTex = createSoftParticleTexture();
  const pendingTimers = new Set();

  // 1. Additive sparks (cold sparkular fountains + aerial cracker embers + launch trails)
  const MAX_SPARKS = 900;
  const sparkPos = new Float32Array(MAX_SPARKS * 3);
  const sparkVel = new Float32Array(MAX_SPARKS * 3);
  const sparkCol = new Float32Array(MAX_SPARKS * 3);
  const sparkBaseCol = new Float32Array(MAX_SPARKS * 3);
  const sparkLife = new Float32Array(MAX_SPARKS);
  const sparkMaxLife = new Float32Array(MAX_SPARKS);
  const sparkDrag = new Float32Array(MAX_SPARKS);
  const sparkGrav = new Float32Array(MAX_SPARKS);
  // Park inactive sparks far below the stage so nothing can ever glint at world origin (0,0,0)
  for (let i = 0; i < MAX_SPARKS; i++) sparkPos[i * 3 + 1] = -999;
  let sparkCursor = 0;

  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = new THREE.PointsMaterial({
    size: 0.62,
    map: sparkTex,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  sparkPoints.frustumCulled = false;
  sparkPoints.visible = false;
  sparkPoints.renderOrder = 12;
  scene.add(sparkPoints);

  let sparkActive = false;
  function spawnSpark(x, y, z, vx, vy, vz, r, g, b, life, drag = 0.985, grav = 9.8) {
    sparkActive = true;
    sparkPoints.visible = true;
    const i = sparkCursor;
    sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
    const i3 = i * 3;
    sparkPos[i3] = x;
    sparkPos[i3 + 1] = y;
    sparkPos[i3 + 2] = z;
    sparkVel[i3] = vx;
    sparkVel[i3 + 1] = vy;
    sparkVel[i3 + 2] = vz;
    sparkBaseCol[i3] = r;
    sparkBaseCol[i3 + 1] = g;
    sparkBaseCol[i3 + 2] = b;
    sparkCol[i3] = r;
    sparkCol[i3 + 1] = g;
    sparkCol[i3 + 2] = b;
    sparkLife[i] = life;
    sparkMaxLife[i] = life;
    sparkDrag[i] = drag;
    sparkGrav[i] = grav;
  }

  // 2. Aerial shells that climb and burst into realistic festival crackers
  const shells = [];
  const palette = [
    [1.0, 0.78, 0.34], // gold chrysanthemum
    [0.48, 0.78, 1.0], // electric blue
    [1.0, 0.42, 0.68], // magenta rose
    [0.95, 0.95, 1.0], // silver strobe
    [0.46, 1.0, 0.78], // emerald cyan
  ];
  const skyFlash = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowMap,
      color: 0xffcf88,
      opacity: 0,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  skyFlash.position.set(0, 22, -26);
  skyFlash.scale.set(42, 28, 1);
  scene.add(skyFlash);
  let flashPower = 0;

  function launchShell(x = (Math.random() - 0.5) * 32, targetY = 19.8 + Math.random() * 6.5, z = -24 - Math.random() * 8) {
    const color = palette[Math.floor(Math.random() * palette.length)];
    shells.push({
      x,
      y: 2.2,
      z,
      vx: (Math.random() - 0.5) * 2.0,
      vy: 24 + Math.random() * 6,
      targetY,
      color,
      age: 0,
    });
  }

  function burstShell(shell) {
    const [cr, cg, cb] = shell.color;
    const count = 110;
    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2 * Math.PI;
      const phi = Math.acos(2 * v - 1);
      const speed = 6.5 + Math.random() * 11;
      const vx = Math.sin(phi) * Math.cos(theta) * speed;
      const vy = Math.cos(phi) * speed * 0.9 + 1.5;
      const vz = Math.sin(phi) * Math.sin(theta) * speed;
      const bright = 0.85 + Math.random() * 0.4;
      spawnSpark(
        shell.x,
        shell.y,
        shell.z,
        vx,
        vy,
        vz,
        Math.min(1, cr * bright + 0.18),
        Math.min(1, cg * bright + 0.14),
        Math.min(1, cb * bright + 0.12),
        1.25 + Math.random() * 1.25,
        0.962,
        6.2
      );
    }
    for (let i = 0; i < 45; i++) {
      const a = Math.random() * Math.PI * 2;
      const p = (Math.random() - 0.5) * Math.PI;
      const s = 2.5 + Math.random() * 5.0;
      spawnSpark(
        shell.x,
        shell.y,
        shell.z,
        Math.cos(a) * Math.cos(p) * s,
        Math.sin(p) * s,
        Math.sin(a) * Math.cos(p) * s,
        1.0,
        0.92,
        0.65,
        0.6 + Math.random() * 0.55,
        0.95,
        4.5
      );
    }
    skyFlash.material.color.setRGB(cr, cg, cb);
    skyFlash.position.set(shell.x, shell.y, shell.z);
    flashPower = 0.55;
    onSound?.('burst', shell.x / 24, 1);
  }

  // 3. Cold sparkular fountains along stage lip
  const fountainPositions = [-16.5, -12, -7.5, -3.2, 3.2, 7.5, 12, 16.5];
  let fountainTimer = 0;

  // 4. CO2 Cryo jets (parked offstage when inactive; skip GPU buffer uploads while idle)
  const MAX_CRYO = 90;
  const cryoPos = new Float32Array(MAX_CRYO * 3);
  const cryoVel = new Float32Array(MAX_CRYO * 3);
  const cryoCol = new Float32Array(MAX_CRYO * 3);
  const cryoLife = new Float32Array(MAX_CRYO);
  const cryoMaxLife = new Float32Array(MAX_CRYO);
  for (let i = 0; i < MAX_CRYO; i++) cryoPos[i * 3 + 1] = -999;
  let cryoCursor = 0;
  let cryoActive = false;
  const cryoGeo = new THREE.BufferGeometry();
  cryoGeo.setAttribute('position', new THREE.BufferAttribute(cryoPos, 3));
  cryoGeo.setAttribute('color', new THREE.BufferAttribute(cryoCol, 3));
  const cryoPoints = new THREE.Points(
    cryoGeo,
    new THREE.PointsMaterial({
      size: 1.35,
      map: glowMap,
      vertexColors: true,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  cryoPoints.frustumCulled = false;
  cryoPoints.visible = false;
  cryoPoints.renderOrder = 11;
  scene.add(cryoPoints);

  let cryoTimer = 0;
  const cryoNozzles = [-13.5, -8.5, -3.8, 3.8, 8.5, 13.5];

  function triggerCryo(duration = 0.85) {
    if (cryoTimer <= 0.1) onSound?.('cryo', 0, 1);
    cryoTimer = Math.max(cryoTimer, duration);
    cryoActive = true;
    cryoPoints.visible = true;
  }

  // 5. Confetti cannons (skip GPU uploads while idle)
  const MAX_CONFETTI = 180;
  const confettiGeo = new THREE.PlaneGeometry(0.14, 0.22);
  const confettiMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });
  const confettiMesh = new THREE.InstancedMesh(confettiGeo, confettiMat, MAX_CONFETTI);
  confettiMesh.frustumCulled = false;
  confettiMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();
  const cShade = new THREE.Color();
  const confettiPalette = [0xffcf70, 0x6ec3ff, 0xff75b5, 0xffffff, 0x9b87ff];
  const confettiState = Array.from({ length: MAX_CONFETTI }, (_, idx) => {
    confettiMesh.setColorAt(idx, cShade.setHex(confettiPalette[idx % confettiPalette.length]));
    return { x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, life: 0 };
  });
  confettiMesh.instanceColor.needsUpdate = true;
  confettiMesh.count = 0;
  let confettiActive = false;
  scene.add(confettiMesh);

  function triggerConfetti(count = 260) {
    let spawned = 0;
    for (let i = 0; i < MAX_CONFETTI && spawned < count; i++) {
      const c = confettiState[i];
      if (c.life <= 0) {
        const side = i % 2 === 0 ? -1 : 1;
        c.x = side * (4 + Math.random() * 10);
        c.y = 2.0 + Math.random() * 2.5;
        c.z = -7.2 + Math.random() * 1.5;
        c.vx = (Math.random() - 0.5) * 9 - side * 2.2;
        c.vy = 10 + Math.random() * 9;
        c.vz = 7 + Math.random() * 14;
        c.rx = Math.random() * 6;
        c.ry = Math.random() * 6;
        c.rz = Math.random() * 6;
        c.life = 5.0 + Math.random() * 3.5;
        spawned++;
        confettiActive = true;
      }
    }
  }

  function triggerPyro({ shellsCount = 3, fountains = 2.6, cryo = 0.85, confetti = false } = {}) {
    fountainTimer = Math.max(fountainTimer, fountains);
    if (cryo > 0) triggerCryo(cryo);
    for (let s = 0; s < shellsCount; s++) {
      const id = setTimeout(() => {
        pendingTimers.delete(id);
        launchShell();
      }, s * 170);
      pendingTimers.add(id);
    }
    if (confetti) triggerConfetti(240);
  }

  function reset() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers.clear();
    shells.length = 0;
    fountainTimer = cryoTimer = flashPower = 0;
    skyFlash.material.opacity = 0;
    for (let i = 0; i < MAX_SPARKS; i++) {
      sparkLife[i] = 0;
      sparkPos[i * 3 + 1] = -999;
      sparkCol[i * 3] = sparkCol[i * 3 + 1] = sparkCol[i * 3 + 2] = 0;
    }
    sparkActive = false;
    sparkPoints.visible = false;
    for (let i = 0; i < MAX_CRYO; i++) {
      cryoLife[i] = 0;
      cryoPos[i * 3 + 1] = -999;
      cryoCol[i * 3] = cryoCol[i * 3 + 1] = cryoCol[i * 3 + 2] = 0;
    }
    cryoActive = false;
    cryoPoints.visible = false;
    for (const c of confettiState) c.life = 0;
    confettiMesh.count = 0;
    confettiActive = false;
  }

  function update(dt) {
    if (fountainTimer > 0) {
      fountainTimer = Math.max(0, fountainTimer - dt);
      const rate = Math.ceil(dt * 180);
      for (let n = 0; n < rate; n++) {
        const fx = fountainPositions[n % fountainPositions.length];
        spawnSpark(
          fx + (Math.random() - 0.5) * 0.25,
          1.46,
          -8.65 + (Math.random() - 0.5) * 0.2,
          (Math.random() - 0.5) * 1.5,
          8.5 + Math.random() * 5.8,
          (Math.random() - 0.5) * 1.4,
          1.0,
          0.74 + Math.random() * 0.22,
          0.32 + Math.random() * 0.25,
          0.65 + Math.random() * 0.55,
          0.988,
          11.5
        );
      }
    }

    for (let i = shells.length - 1; i >= 0; i--) {
      const sh = shells[i];
      sh.age += dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.z += (Math.random() - 0.5) * 0.3 * dt;
      sh.vy -= 4.2 * dt;
      spawnSpark(sh.x, sh.y, sh.z, (Math.random() - 0.5) * 0.8, -2.5, (Math.random() - 0.5) * 0.8, 1.0, 0.82, 0.45, 0.26, 0.96, 2.0);
      if (sh.y >= sh.targetY || sh.vy <= 2.5) {
        burstShell(sh);
        shells.splice(i, 1);
      }
    }

    if (flashPower > 0.01) {
      flashPower *= Math.exp(-6.5 * dt);
      skyFlash.material.opacity = flashPower;
    } else if (skyFlash.material.opacity !== 0) {
      skyFlash.material.opacity = 0;
    }

    if (sparkActive) {
      let anySpark = false;
      for (let i = 0; i < MAX_SPARKS; i++) {
        const life = sparkLife[i];
        if (life <= 0) {
          sparkCol[i * 3] = sparkCol[i * 3 + 1] = sparkCol[i * 3 + 2] = 0;
          sparkPos[i * 3 + 1] = -999;
          continue;
        }
        anySpark = true;
        sparkLife[i] = life - dt;
        const i3 = i * 3;
        const drag = Math.pow(sparkDrag[i], dt * 60);
        sparkVel[i3] *= drag;
        sparkVel[i3 + 1] = sparkVel[i3 + 1] * drag - sparkGrav[i] * dt;
        sparkVel[i3 + 2] *= drag;
        sparkPos[i3] += sparkVel[i3] * dt;
        sparkPos[i3 + 1] += sparkVel[i3 + 1] * dt;
        sparkPos[i3 + 2] += sparkVel[i3 + 2] * dt;
        if (sparkPos[i3 + 1] < 0.05) {
          sparkPos[i3 + 1] = 0.05;
          sparkVel[i3 + 1] *= -0.35;
          sparkVel[i3] *= 0.6;
          sparkVel[i3 + 2] *= 0.6;
        }
        const fade = Math.max(0, sparkLife[i] / sparkMaxLife[i]);
        const flicker = 0.72 + Math.random() * 0.28;
        sparkCol[i3] = sparkBaseCol[i3] * fade * flicker;
        sparkCol[i3 + 1] = sparkBaseCol[i3 + 1] * fade * flicker;
        sparkCol[i3 + 2] = sparkBaseCol[i3 + 2] * fade * flicker;
      }
      sparkActive = anySpark;
      sparkPoints.visible = anySpark;
      sparkGeo.attributes.position.needsUpdate = true;
      sparkGeo.attributes.color.needsUpdate = true;
    }

    if (cryoActive || cryoTimer > 0) {
      if (cryoTimer > 0) {
        cryoTimer = Math.max(0, cryoTimer - dt);
        const puffs = Math.ceil(dt * 120);
        for (let p = 0; p < puffs; p++) {
          const idx = cryoCursor;
          cryoCursor = (cryoCursor + 1) % MAX_CRYO;
          const i3 = idx * 3;
          cryoPos[i3] = cryoNozzles[p % cryoNozzles.length] + (Math.random() - 0.5) * 0.25;
          cryoPos[i3 + 1] = 1.48;
          cryoPos[i3 + 2] = -8.8;
          cryoVel[i3] = (Math.random() - 0.5) * 1.8;
          cryoVel[i3 + 1] = 12 + Math.random() * 6;
          cryoVel[i3 + 2] = 3.2 + Math.random() * 2.5;
          cryoLife[idx] = 0.55 + Math.random() * 0.35;
          cryoMaxLife[idx] = cryoLife[idx];
        }
      }
      let anyCryo = cryoTimer > 0;
      for (let i = 0; i < MAX_CRYO; i++) {
        const i3 = i * 3;
        if (cryoLife[i] <= 0) {
          cryoCol[i3] = cryoCol[i3 + 1] = cryoCol[i3 + 2] = 0;
          cryoPos[i3 + 1] = -999;
          continue;
        }
        anyCryo = true;
        cryoLife[i] -= dt;
        cryoPos[i3] += cryoVel[i3] * dt;
        cryoPos[i3 + 1] += cryoVel[i3 + 1] * dt;
        cryoPos[i3 + 2] += cryoVel[i3 + 2] * dt;
        cryoVel[i3 + 1] *= Math.pow(0.94, dt * 60);
        const f = Math.max(0, cryoLife[i] / cryoMaxLife[i]);
        cryoCol[i3] = 0.78 * f;
        cryoCol[i3 + 1] = 0.88 * f;
        cryoCol[i3 + 2] = 1.0 * f;
      }
      cryoActive = anyCryo;
      cryoPoints.visible = anyCryo;
      cryoGeo.attributes.position.needsUpdate = true;
      cryoGeo.attributes.color.needsUpdate = true;
    }

    if (confettiActive) {
      let activeConfetti = 0;
      for (let i = 0; i < MAX_CONFETTI; i++) {
        const c = confettiState[i];
        if (c.life <= 0) continue;
        c.life -= dt;
        c.vx *= Math.pow(0.95, dt * 60);
        c.vz *= Math.pow(0.95, dt * 60);
        c.vy = Math.max(-2.1, c.vy - 4.4 * dt);
        c.x += (c.vx + Math.sin(c.life * 4 + i) * 0.65) * dt;
        c.y += c.vy * dt;
        c.z += c.vz * dt;
        c.rx += dt * 4.5;
        c.ry += dt * 6.2;
        if (c.y <= 0.03) {
          c.life = 0;
          continue;
        }
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(c.rx, c.ry, c.rz);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        confettiMesh.setMatrixAt(activeConfetti++, dummy.matrix);
      }
      confettiMesh.count = activeConfetti;
      confettiMesh.instanceMatrix.needsUpdate = true;
      if (activeConfetti === 0) confettiActive = false;
    }
  }

  return { update, triggerPyro, triggerCryo, triggerConfetti, reset };
}
