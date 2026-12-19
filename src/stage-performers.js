import * as THREE from 'three';

function createKickDrumTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  // Deep obsidian matte drumhead skin with soft vignette
  const bg = g.createRadialGradient(128, 128, 12, 128, 128, 128);
  bg.addColorStop(0, '#232838');
  bg.addColorStop(0.75, '#131620');
  bg.addColorStop(1, '#090b10');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 256);
  // Brushed outer hoop ring
  g.strokeStyle = '#60687d';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(128, 128, 120, 0, Math.PI * 2);
  g.stroke();
  // Subtle inner gold pinstripe ring
  g.strokeStyle = 'rgba(244, 189, 125, 0.55)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(128, 128, 96, 0, Math.PI * 2);
  g.stroke();
  // Offset mic port hole
  g.fillStyle = '#050609';
  g.beginPath();
  g.arc(174, 166, 20, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#4e5568';
  g.lineWidth = 2.5;
  g.stroke();
  // Tasteful minimalist crest
  g.fillStyle = 'rgba(235, 226, 206, 0.72)';
  g.font = '800 30px "Barlow Condensed", Impact, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('TCS', 128, 108);
  g.font = '700 11px "DM Sans", sans-serif';
  g.fillStyle = 'rgba(244, 189, 125, 0.65)';
  g.fillText('LIVE', 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStagePerformers(stage, glowMap) {
  const group = new THREE.Group();
  stage.add(group);

  // 1. Wide dark stage apron / catwalk
  const catwalk = new THREE.Mesh(
    new THREE.BoxGeometry(18.0, 0.28, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 0.90 })
  );
  catwalk.position.set(0, 1.56, -11.1);
  group.add(catwalk);

  // Glowing CDJ decks & mixer LEDs on top of DJ booth (y=2.76, z=-14.6)
  const deckMat = new THREE.MeshBasicMaterial({ color: 0x80c4ff });
  const jogMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const cx of [-1.4, -0.5, 0.5, 1.4]) {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.10, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x151822, roughness: 0.5, metalness: 0.6 })
    );
    body.position.set(cx, 2.79, -14.55);
    const jog = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.145, 20), jogMat);
    jog.rotation.x = -Math.PI / 2;
    jog.position.set(cx, 2.845, -14.48);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.11), deckMat);
    screen.rotation.x = -Math.PI / 2;
    screen.position.set(cx, 2.845, -14.74);
    group.add(body, jog, screen);
  }

  // 3. Live Drummer on stage-right riser with textured dark kick drum & full kit
  const riser = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.55, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x141721, roughness: 0.88 })
  );
  riser.position.set(6.4, 1.69, -13.9);
  group.add(riser);

  const shellMat = new THREE.MeshStandardMaterial({ color: 0x131620, roughness: 0.55, metalness: 0.35 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x4b5266, roughness: 0.38, metalness: 0.78 });
  const drumMetal = new THREE.MeshStandardMaterial({ color: 0xcab683, metalness: 0.82, roughness: 0.28 });
  const kickTex = createKickDrumTexture();
  const kickHeadMat = new THREE.MeshStandardMaterial({ map: kickTex, roughness: 0.82, metalness: 0.1 });

  const kick = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.54, 24), shellMat);
  kick.rotation.x = Math.PI / 2;
  kick.position.set(6.4, 2.38, -13.55);
  const kickRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 8, 28), rimMat);
  kickRim.position.set(6.4, 2.38, -13.28);
  const kickHead = new THREE.Mesh(new THREE.CircleGeometry(0.405, 24), kickHeadMat);
  kickHead.position.set(6.4, 2.38, -13.275);
  const snare = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 16), shellMat);
  snare.position.set(5.98, 2.66, -13.98);
  const rackTom = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 16), shellMat);
  rackTom.rotation.x = 0.25;
  rackTom.position.set(6.32, 2.86, -13.68);
  const floorTom = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 16), shellMat);
  floorTom.position.set(6.88, 2.48, -13.92);
  group.add(kick, kickRim, kickHead, snare, rackTom, floorTom);

  const cymbals = [];
  for (const [cx, cy, cz, r] of [[5.62, 3.06, -13.7, 0.31], [7.18, 3.12, -13.75, 0.34], [6.4, 3.04, -13.85, 0.28], [5.52, 2.82, -14.08, 0.21]]) {
    const cym = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.014, 18), drumMetal);
    cym.position.set(cx, cy, cz);
    cym.rotation.x = 0.14;
    cymbals.push(cym);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, cy - 1.96, 6), rimMat);
    stand.position.set(cx, 1.96 + (cy - 1.96) * 0.5, cz);
    group.add(cym, stand);
  }

  // 4. Outer truss neon LED bars & stage lip bar
  const neonTubeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const side of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.09), neonTubeMat);
      bar.position.set(side * (26.2 + row * 0.25), 4.6 + row * 2.2, -17.6);
      bar.rotation.z = side * -0.18;
      group.add(bar);
    }
  }
  const apronNeon = new THREE.Mesh(new THREE.BoxGeometry(38, 0.09, 0.12), neonTubeMat);
  apronNeon.position.set(0, 1.46, -8.62);
  group.add(apronNeon);

  // 5. Sleek Black Hanging Disco Ball (centered cleanly between top crown chevron and lyric marquee)
  const discoRig = new THREE.Group();
  discoRig.position.set(0, 18.08, -13.2);
  stage.add(discoRig);

  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 5.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x0b0d14, roughness: 0.7, metalness: 0.5 })
  );
  cable.position.y = 3.3;
  discoRig.add(cable);

  const ballMount = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.14, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 0.4, metalness: 0.8 })
  );
  ballMount.position.y = 0.78;
  discoRig.add(ballMount);

  const discoBallMat = new THREE.MeshStandardMaterial({
    color: 0x0f121b,
    metalness: 0.94,
    roughness: 0.14,
    flatShading: true,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });
  const discoBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.76, 2), discoBallMat);
  discoRig.add(discoBall);

  // Mirror facet sparkle points on the black disco ball (visible only when Lights is ON)
  const facetCount = 120;
  const facetPos = new Float32Array(facetCount * 3);
  const facetCol = new Float32Array(facetCount * 3);
  const facetPhase = new Float32Array(facetCount);
  const discoPalette = [
    [1.0, 0.86, 0.52], // gold
    [0.58, 0.85, 1.0], // cyan
    [1.0, 0.54, 0.80], // rose
    [1.0, 1.0, 1.0],   // silver white
  ];
  for (let i = 0; i < facetCount; i++) {
    const phi = Math.acos(1 - 2 * (i + 0.5) / facetCount);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const r = 0.785;
    facetPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    facetPos[i * 3 + 1] = Math.cos(phi) * r;
    facetPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    facetPhase[i] = i * 1.37;
    const c = discoPalette[i % discoPalette.length];
    facetCol[i * 3] = c[0];
    facetCol[i * 3 + 1] = c[1];
    facetCol[i * 3 + 2] = c[2];
  }
  const facetGeo = new THREE.BufferGeometry();
  facetGeo.setAttribute('position', new THREE.BufferAttribute(facetPos, 3));
  facetGeo.setAttribute('color', new THREE.BufferAttribute(facetCol, 3));
  const facetMat = new THREE.PointsMaterial({
    size: 0.34,
    map: glowMap,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const discoFacets = new THREE.Points(facetGeo, facetMat);
  discoFacets.visible = false;
  discoBall.add(discoFacets);

  // Soft outer halo behind the black disco ball
  const discoHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowMap,
      color: 0xffdfad,
      opacity: 0,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  discoHalo.scale.setScalar(5.8);
  discoHalo.visible = false;
  discoRig.add(discoHalo);

  // Radiant narrow disco rays fanning down/out from the black ball when Lights is ON
  const rayGroup = new THREE.Group();
  rayGroup.visible = false;
  const rayGeo = new THREE.ConeGeometry(0.95, 32, 10, 1, true);
  rayGeo.translate(0, -16, 0);
  const rays = [];
  for (let i = 0; i < 10; i++) {
    const col = new THREE.Color(...discoPalette[i % discoPalette.length]);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(rayGeo, mat);
    const angle = (i / 10) * Math.PI * 2;
    cone.rotation.z = Math.sin(angle) * 0.92;
    cone.rotation.x = Math.cos(angle) * 0.52 - 0.18;
    rayGroup.add(cone);
    rays.push({ cone, mat, baseCol: col, phase: i * 0.9 });
  }
  discoRig.add(rayGroup);

  // Swirling tiny disco-ball reflection dots across the arena floor (active only when Lights is ON)
  const glintCount = 96;
  const glintPos = new Float32Array(glintCount * 3);
  const glintCol = new Float32Array(glintCount * 3);
  const glintSeed = new Float32Array(glintCount * 2);
  for (let i = 0; i < glintCount; i++) {
    const ang = (i / glintCount) * Math.PI * 2 + (i % 5) * 0.3;
    const rad = 2.4 + ((i * 7) % 17);
    glintSeed[i * 2] = ang;
    glintSeed[i * 2 + 1] = rad;
    glintPos[i * 3] = Math.cos(ang) * rad;
    glintPos[i * 3 + 1] = 0.06;
    glintPos[i * 3 + 2] = Math.sin(ang) * rad * 0.72 + 2.0;
    const c = discoPalette[i % discoPalette.length];
    glintCol[i * 3] = c[0];
    glintCol[i * 3 + 1] = c[1];
    glintCol[i * 3 + 2] = c[2];
  }
  const glintGeo = new THREE.BufferGeometry();
  glintGeo.setAttribute('position', new THREE.BufferAttribute(glintPos, 3));
  glintGeo.setAttribute('color', new THREE.BufferAttribute(glintCol, 3));
  const glintMat = new THREE.PointsMaterial({
    size: 0.42,
    map: glowMap,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const floorGlints = new THREE.Points(glintGeo, glintMat);
  floorGlints.frustumCulled = false;
  floorGlints.visible = false;
  // Add to stage (which sits at world origin)
  stage.add(floorGlints);

  // 6. Sleek Black Circular Strobe / Blinder Pods on side truss towers
  const strobeBulbs = [];
  const strobeHalos = [];
  for (const sx of [-16.6, 16.6]) {
    const pod = new THREE.Group();
    pod.position.set(sx, 17.6, -18.3);
    pod.rotation.y = sx < 0 ? 0.24 : -0.24;
    const backing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.55, 0.24, 24),
      new THREE.MeshStandardMaterial({ color: 0x0b0e15, roughness: 0.65, metalness: 0.5 })
    );
    backing.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.06, 8, 28), rimMat);
    rim.position.z = 0.12;
    pod.add(backing, rim);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const bMat = new THREE.MeshBasicMaterial({ color: 0x1b1f2c });
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), bMat);
      bulb.position.set(Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0.14);
      pod.add(bulb);
      strobeBulbs.push({ mat: bMat, idx: i });
    }
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowMap,
        color: 0xffdfad,
        opacity: 0,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.z = 0.22;
    halo.scale.setScalar(6.5);
    pod.add(halo);
    strobeHalos.push(halo);
    group.add(pod);
  }

  // Stage-edge warm blinders into the crowd haze
  const blinderHalos = [];
  for (const bx of [-14, -7, 7, 14]) {
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowMap,
        color: 0xffe2b3,
        opacity: 0.16,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(bx, 1.68, -8.5);
    halo.scale.set(4.5, 3.2, 1);
    blinderHalos.push(halo);
    group.add(halo);
  }

  const white = new THREE.Color(0xffffff);
  const darkBulb = new THREE.Color(0x1b1f2c);
  const warmBulb = new THREE.Color(0xffe6ba);
  const tmpColor = new THREE.Color();
  let discoBlend = 0;

  function update(t, rhythm, playing, lightColor, energy, flash = 0, discoOn = false) {
    const pulse = playing ? Math.exp(-5.8 * rhythm.phase) : 0.12;

    // Smooth fade for disco ball & strobe rig
    const target = discoOn ? 1 : 0;
    discoBlend += (target - discoBlend) * 0.12;

    cymbals.forEach((cym, i) => {
      cym.rotation.z = playing ? Math.sin(t * 10 + i) * 0.035 * pulse : 0;
    });

    // Neon LED tubes & DJ decks
    neonTubeMat.color.copy(lightColor).lerp(white, 0.42 + pulse * 0.35 + discoBlend * 0.2);
    deckMat.color.copy(lightColor).lerp(white, 0.28);
    jogMat.color.copy(lightColor).lerp(white, 0.60);

    // Black disco ball rotation & sparkling activation
    discoBall.rotation.y = t * (discoOn ? 0.58 : 0.08);
    const activeDisco = discoBlend > 0.02;
    discoFacets.visible = activeDisco;
    discoHalo.visible = activeDisco;
    rayGroup.visible = activeDisco;
    floorGlints.visible = activeDisco;

    if (activeDisco) {
      discoBallMat.emissive.copy(lightColor);
      discoBallMat.emissiveIntensity = 0.28 * discoBlend + pulse * 0.18 * discoBlend;
      facetMat.opacity = discoBlend * (0.72 + pulse * 0.28);
      for (let i = 0; i < facetCount; i++) {
        const tw = 0.45 + 0.55 * Math.sin(t * 6.5 + facetPhase[i]);
        const c = discoPalette[i % discoPalette.length];
        facetCol[i * 3] = c[0] * tw;
        facetCol[i * 3 + 1] = c[1] * tw;
        facetCol[i * 3 + 2] = c[2] * tw;
      }
      facetGeo.attributes.color.needsUpdate = true;

      discoHalo.material.opacity = discoBlend * (0.34 + pulse * 0.26);
      discoHalo.material.color.copy(lightColor).lerp(white, 0.48);
      discoHalo.scale.setScalar(5.2 + discoBlend * 2.4 + pulse * 1.4);

      rayGroup.rotation.y = t * 0.42;
      for (const r of rays) {
        r.mat.opacity = discoBlend * (0.09 + 0.08 * Math.sin(t * 3.0 + r.phase) + pulse * 0.09);
      }

      glintMat.opacity = discoBlend * (0.72 + pulse * 0.25);
      for (let i = 0; i < glintCount; i++) {
        const ang = glintSeed[i * 2] + t * 0.24 * (i % 2 === 0 ? 1 : -0.75);
        const rad = glintSeed[i * 2 + 1];
        glintPos[i * 3] = Math.cos(ang) * rad;
        glintPos[i * 3 + 2] = Math.sin(ang) * rad * 0.72 + 2.0;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 4.5 + i * 1.7));
        const c = discoPalette[i % discoPalette.length];
        glintCol[i * 3] = c[0] * tw;
        glintCol[i * 3 + 1] = c[1] * tw;
        glintCol[i * 3 + 2] = c[2] * tw;
      }
      glintGeo.attributes.position.needsUpdate = true;
      glintGeo.attributes.color.needsUpdate = true;
    } else {
      discoBallMat.emissiveIntensity = 0;
    }

    // Chase the pods across the truss with a continuous light level.
    for (const bulb of strobeBulbs) {
      if (activeDisco) {
        const chase = .57 + .43 * Math.cos(t * 2.6 - bulb.idx * .65);
        const bright = Math.min(1, discoBlend * (.66 + pulse * .18) * chase + flash * .25);
        tmpColor.copy(warmBulb).lerp(white, pulse * 0.55);
        bulb.mat.color.copy(darkBulb).lerp(tmpColor, bright);
      } else {
        // Subtle dim resting glow on peak beat, mostly sleek black off
        const idle = Math.min(0.18, flash * 0.16);
        bulb.mat.color.copy(darkBulb).lerp(warmBulb, idle);
      }
    }
    for (const h of strobeHalos) {
      h.material.opacity = activeDisco ? discoBlend * (.28 + pulse * .20) : 0;
      h.scale.setScalar(6.2 + discoBlend * 3.8 + pulse * 3.2);
    }
    for (const b of blinderHalos) {
      b.material.opacity = 0.12 + pulse * 0.22 + flash * 0.22 + discoBlend * 0.24;
    }
  }

  return { update, group };
}
