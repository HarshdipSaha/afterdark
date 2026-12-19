import * as THREE from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
import { createCrowdMotion } from './crowd-motion.js';
import { mountCrowdMeshes, prepareCrowdModels } from './crowd-renderer.js';

const defaultTint = 0x486cff;
const screenWidth = 27.2;
const screenHeight = screenWidth * 9 / 16;
const asset = name => `${import.meta.env.BASE_URL}${name}`;
export { prepareCrowdModels };

export async function mountArena(container, screenElement, getShow, setCrowdPosition) {
  const models = await prepareCrowdModels();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, compact ? 1.15 : 1.5));
  renderer.setClearColor(0x03050d, 0);
  const projection = new CSS3DRenderer();
  projection.domElement.className = 'projection';
  container.append(projection.domElement, renderer.domElement);
  const scene = new THREE.Scene();
  const projectedScene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x10152c, .013);
  const camera = new THREE.PerspectiveCamera(62, 1, .1, 145);
  const stage = new THREE.Group();
  scene.add(stage);
  const ambient = new THREE.HemisphereLight(0xbec9ee, 0x735347, 1.17);
  const wash = new THREE.PointLight(0x486cff, 760, 75, 2);
  wash.position.set(0, 9, -6);
  const rim = new THREE.DirectionalLight(0x536489, 1.25);
  rim.position.set(-10, 16, -9);
  const fieldFill = new THREE.DirectionalLight(0xb9afe2, .62);
  fieldFill.position.set(9, 11, 20);
  scene.add(ambient, wash, rim, fieldFill);
  const black = new THREE.MeshStandardMaterial({ color: 0x141721, roughness: .84 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x42475b, roughness: .6, metalness: .62 });
  const speaker = new THREE.MeshStandardMaterial({ color: 0x090b12, roughness: .95 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xa3b8ff });
  const edgeLight = new THREE.MeshBasicMaterial({ color: 0x71bad4 });
  const accentLight = new THREE.MeshBasicMaterial({ color: 0xd697fe });
  const led = new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(defaultTint) }, clock: { value: 0 }, energy: { value: .5 } },
    vertexShader: `varying vec2 screenUv; void main(){screenUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 tint; uniform float clock; uniform float energy; varying vec2 screenUv;
      void main(){vec2 p=screenUv-.5; p.x*=2.; float d=length(p*vec2(.7,1.));
      float streak=sin(23.*d-1.65*clock+4.*p.x+1.1*sin(p.y*12.));
      float lines=pow(max(0.,streak),4.); float arc=pow(max(0.,cos(17.*p.x-10.*p.y+clock)),9.);
      float grid=.82+.18*sin(screenUv.y*790.); float glow=.11+(.56*lines+.39*arc+.34*max(0.,1.-d))*energy;
      gl_FragColor=vec4((tint*glow + vec3(.24,.32,.5)*pow(max(0.,streak),20.)*energy)*grid,1.);}`,
  });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const portraitLayers = [];
  function box(parent, mat, x, y, z, sx, sy, sz) {
    const mesh = new THREE.Mesh(unitBox, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    parent.add(mesh);
    return mesh;
  }
  function span(parent, material, from, to, width, depth = width) {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const middle = start.clone().lerp(end, .5);
    const piece = box(parent, material, ...middle.toArray(), width, start.distanceTo(end), depth);
    piece.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, end.sub(start).normalize());
  }
  function screen(x, y, z, w, h, angle = 0, portrait = '') {
    const frame = new THREE.Group();
    frame.position.set(x, y, z);
    frame.rotation.y = angle;
    stage.add(frame);
    box(frame, black, 0, 0, 0, w + .23, h + .23, .35);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), led);
    mesh.position.z = .19;
    frame.add(mesh);
    if (portrait) {
      const texture = new THREE.TextureLoader().load(portrait);
      texture.colorSpace = THREE.SRGBColorSpace;
      const photo = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ map: texture, color: 0xb2b8d3, transparent: true, depthWrite: false }));
      photo.position.z = .195;
      frame.add(photo);
      portraitLayers.push(photo);
    }
  }

  let seed = 824613;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const groundCanvas = document.createElement('canvas');
  groundCanvas.width = groundCanvas.height = 256;
  const groundPattern = groundCanvas.getContext('2d');
  groundPattern.fillStyle = '#20212b';
  groundPattern.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) {
    groundPattern.fillStyle = random() < .5 ? '#ffffff13' : '#00000031';
    groundPattern.fillRect(random() * 256, random() * 256, 1 + random() * 4, 1 + random() * 3);
  }
  const groundMap = new THREE.CanvasTexture(groundCanvas);
  groundMap.wrapS = groundMap.wrapT = THREE.RepeatWrapping;
  groundMap.repeat.set(25, 25);
  groundMap.colorSpace = THREE.SRGBColorSpace;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(145, 145), new THREE.MeshStandardMaterial({ map: groundMap, roughness: .93 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  box(stage, black, 0, .72, -17.7, 65, 1.4, 18);
  box(stage, metal, 0, 1.42, -8.67, 65, .13, .17);
  box(stage, black, 0, 21.2, -21, 58, .85, 11);
  const screenPosition = new THREE.Vector3(0, 11.25, -20.8);
  box(stage, black, 0, 11.25, -21.12, screenWidth + .64, screenHeight + .64, .47);
  const projectedScreen = new CSS3DObject(screenElement);
  projectedScreen.position.copy(screenPosition);
  projectedScreen.scale.setScalar(screenWidth / 960);
  projectedScene.add(projectedScreen);
  const screenMask = new THREE.ShaderMaterial({
    vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    blending: THREE.NoBlending,
  });
  const centerScreen = new THREE.Mesh(new THREE.PlaneGeometry(screenWidth, screenHeight), screenMask);
  centerScreen.position.copy(screenPosition);
  centerScreen.renderOrder = 10;
  scene.add(centerScreen);
  screen(-20.15, 9.6, -18.9, 8.5, 12.4, .28, asset('drew.webp'));
  screen(20.15, 9.6, -18.9, 8.5, 12.4, -.28, asset('alex.webp'));
  box(stage, black, 0, 1.97, -14.6, 9, 1.55, 2.4);
  screen(0, 2.08, -13.36, 8.65, 1.12);
  screen(0, 20, -21, 26.9, 1.05);
  for (const side of [-1, 1]) {
    const x = value => side * value;
    const crown = [[x(32), 3.2, -18.2], [x(32), 15.8, -18.4], [x(24), 23.1, -20.1], [x(11.6), 23.1, -20.1], [0, 25.3, -21.1]];
    for (let i = 1; i < crown.length; i++) {
      const start = crown[i - 1];
      const end = crown[i];
      span(stage, black, start, end, 1.15, 1.75);
      span(stage, edgeLight, start.map((n, axis) => axis === 2 ? n + .91 : n), end.map((n, axis) => axis === 2 ? n + .91 : n), .18, .19);
      span(stage, accentLight, start.map((n, axis) => axis === 1 ? n + .79 : n), end.map((n, axis) => axis === 1 ? n + .79 : n), .12);
    }
    for (let i = 0; i < 3; i++) {
      const px = 26.55 + i * 1.64;
      screen(x(px), 7.9 + i * .93, -17.8 - i * .35, 1.05, 11.1 + i * 1.6, -side * .20);
    }
    for (let i = 0; i < 7; i++) {
      const px = 5.6 + i * 3.76;
      box(stage, edgeLight, x(px), 1.44, -8.56, 2.55, .11, .14);
      box(stage, accentLight, x(px), 2.82, -16.3, 2.64, .125, .16);
    }
    span(stage, metal, [x(13.9), 19.3, -20.95], [x(23.9), 21.5, -20.95], .25);
  }

  function rail(x, y, z, length, vertical) {
    const truss = new THREE.Group();
    truss.position.set(x, y, z);
    if (vertical) truss.rotation.z = Math.PI / 2;
    stage.add(truss);
    for (const offset of [-.32, .32]) {
      box(truss, metal, 0, offset, 0, length, .065, .07);
      box(truss, metal, 0, offset, -.5, length, .065, .07);
    }
    for (let n = 0; n < length - .4; n += .68) {
      const brace = box(truss, metal, n - length / 2 + .37, 0, 0, .87, .055, .055);
      brace.rotation.z = (Math.round(n / .68) % 2 ? 1 : -1) * .78;
    }
  }
  rail(0, 21.7, -20.6, 56, false);
  for (const side of [-1, 1]) {
    rail(side * 25.5, 10.4, -18.5, 20.8, true);
    rail(side * 14.85, 10.4, -20.7, 20.8, true);
    for (let i = 0; i < 11; i++) {
      const stack = box(stage, speaker, side * 25.3, 18.08 - i * .83, -17.3 + i * .032, 1.75, .78, 1.27);
      stack.rotation.x = i * .032;
      box(stage, black, side * 25.3, 18.08 - i * .83, -16.65 + i * .032, 1.57, .58, .045);
    }
    for (let i = 0; i < 5; i++) box(stage, speaker, side * (13.4 + i * .83), 1.46, -10.55, .78, .69, .85);
  }
  for (let i = 0; i < 25; i++) {
    const x = i * 2.26 - 27.12;
    box(stage, black, x, 21.13, -20.5, .52, .54, .55);
    box(stage, lamp, x, 21.02, -20.20, .37, .25, .07);
    box(stage, lamp, x, 1.5, -8.57, .49, .11, .15);
  }
  const beamGeometry = new THREE.ConeGeometry(1, 1, 22, 1, true);
  beamGeometry.translate(0, -.5, 0);
  const beams = [];
  const down = new THREE.Vector3(0, -1, 0);
  const beamDirection = new THREE.Vector3();
  for (let i = 0; i < (compact ? 19 : 27); i++) {
    const floorLight = i >= 13;
    const tower = i >= 21;
    const x = tower ? (i < 24 ? -1 : 1) * 22.4 : floorLight ? (i - 16.5) * 6.6 : (i - 6) * 4.47;
    const beamMaterial = new THREE.ShaderMaterial({
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { tint: { value: new THREE.Color(defaultTint) }, power: { value: .12 } },
      vertexShader: `varying vec2 vUv;varying vec3 surfaceNormal;varying vec3 eye;
        void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;surfaceNormal=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform vec3 tint;uniform float power;varying vec2 vUv;varying vec3 surfaceNormal;varying vec3 eye;
        void main(){float soft=pow(abs(dot(normalize(surfaceNormal),normalize(eye))),.7);float f=pow(vUv.y,1.3)*soft;gl_FragColor=vec4(tint,power*f);}`,
    });
    const beam = new THREE.Mesh(beamGeometry, beamMaterial);
    beam.position.set(x, tower ? 11.65 : floorLight ? 1.8 : 21.0, tower ? (i % 3) * 9 + 3 : floorLight ? -9.35 : -20.1);
    beam.scale.set(floorLight ? 3.1 : 2.15, floorLight ? 55 : 49, floorLight ? 3.1 : 2.15);
    beams.push({ beam, x, floorLight, tower });
    scene.add(beam);
  }

  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = lightCanvas.height = 96;
  const lightContext = lightCanvas.getContext('2d');
  const gradient = lightContext.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(.055, '#ffffffdc');
  gradient.addColorStop(.19, '#ffffff53');
  gradient.addColorStop(1, '#ffffff00');
  lightContext.fillStyle = gradient;
  lightContext.fillRect(0, 0, 96, 96);
  const glowMap = new THREE.CanvasTexture(lightCanvas);
  const glowMaterial = new THREE.SpriteMaterial({ map: glowMap, color: 0x6879ff, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending });
  beams.forEach(({ beam, floorLight }) => {
    const glow = new THREE.Sprite(glowMaterial);
    glow.position.copy(beam.position);
    glow.position.z += .12;
    glow.scale.setScalar(floorLight ? 3.4 : 3.1);
    scene.add(glow);
  });
  const haze = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: 0x334cc4, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending }));
  haze.position.set(0, 15, -23);
  haze.scale.set(102, 49, 1);
  scene.add(haze);

  const stars = new Float32Array(1500);
  for (let i = 0; i < stars.length; i += 3) {
    stars[i] = (random() - .5) * 150;
    stars[i + 1] = 10 + random() * 48;
    stars[i + 2] = (random() - .5) * 143;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(stars, 3));
  scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0x6471a5, size: .095, transparent: true, opacity: .5 })));

  const crowd = createCrowdMotion(random, models.length, compact);
  const renderCrowd = mountCrowdMeshes(scene, models, crowd.people, glowMap);

  const warmBulb = new THREE.MeshBasicMaterial({ color: 0xf9bc76 });
  const warmGlow = glowMaterial.clone();
  warmGlow.color.set(0xffbb75);
  warmGlow.opacity = .58;
  for (const x of [-22.4, 22.4]) {
    const inward = -Math.sign(x);
    for (const z of [3, 12, 21, 30]) {
      box(scene, black, x, .18, z, 2.5, .36, 2.5);
      for (const side of [-1, 1]) {
        box(scene, metal, x + inward * side * .63, 5.7, z - .65, .105, 11.4, .12);
        box(scene, metal, x + inward * side * .63, 5.7, z + .65, .105, 11.4, .12);
      }
      for (let level = 0; level < 6; level++) {
        const y = .45 + level * 1.8;
        const offset = (level % 2 ? 1 : -1) * .63;
        span(scene, metal, [x - .63, y, z + offset], [x + .63, y + 1.79, z + offset], .086);
        span(scene, metal, [x + inward * .64, y, z - offset], [x + inward * .64, y + 1.79, z + offset], .084);
        if (level < 5) box(scene, accentLight, x + inward * .68, y + .77, z, .095, 1.35, .15);
      }
      box(scene, black, x + inward * .10, 11.48, z, 1.6, .49, 2.25);
      for (const offset of [-.8, 0, .8]) {
        box(scene, edgeLight, x + inward * .94, 11.5, z + offset, .12, .28, .38);
        const glow = new THREE.Sprite(glowMaterial);
        glow.position.set(x + inward * 1.02, 11.52, z + offset);
        glow.scale.setScalar(2.45);
        scene.add(glow);
      }
    }
    box(scene, black, x, 10.43, 16.5, .7, .46, 29);
    box(scene, edgeLight, x + inward * .4, 10.36, 16.5, .12, .12, 29);
    box(scene, black, x, .46, 11.25, .26, .92, 50);
  }
  box(scene, metal, 0, 1.05, -6.3, 38, .08, .11);
  box(scene, metal, 0, .18, -6.3, 38, .08, .11);
  for (let x = -19; x <= 19; x += 1.35) box(scene, metal, x, .57, -6.3, .07, 1.08, .12);

  const canvasSign = document.createElement('canvas');
  canvasSign.width = 512;
  canvasSign.height = 96;
  const signInk = canvasSign.getContext('2d');
  signInk.fillStyle = '#18231a';
  signInk.fillRect(0, 0, 512, 96);
  signInk.font = 'bold 39px Arial';
  signInk.textAlign = 'center';
  signInk.textBaseline = 'middle';
  signInk.fillStyle = '#c4ebb6';
  signInk.fillText('VENUE EXIT', 256, 48);
  const exitMap = new THREE.CanvasTexture(canvasSign);
  exitMap.colorSpace = THREE.SRGBColorSpace;
  const exitSign = new THREE.MeshBasicMaterial({ map: exitMap });
  const canvasCloth = new THREE.MeshStandardMaterial({ color: 0x272e3f, roughness: .95 });
  const tentRoof = new THREE.ConeGeometry(4.65, 2.05, 4);
  const barrierMesh = new THREE.MeshStandardMaterial({ color: 0x272733, roughness: .89 });
  box(scene, black, 0, 10.43, 34.8, 44.8, .46, .73);
  box(scene, edgeLight, 0, 10.22, 34.4, 44.8, .10, .12);
  for (const x of [-13.5, -4.5, 4.5, 13.5]) {
    span(scene, black, [x - 2.7, 10.5, 34.8], [x, 12.7, 36.3], .42);
    span(scene, black, [x, 12.7, 36.3], [x + 2.7, 10.5, 34.8], .42);
    box(scene, accentLight, x, 9.95, 34.35, 5.4, .12, .13);
  }
  for (const x of [-17.4, -9.2, 9.2, 17.4]) {
    const tent = new THREE.Mesh(tentRoof, canvasCloth);
    tent.position.set(x, 4.05, 35.7);
    tent.rotation.y = Math.PI / 4;
    scene.add(tent);
    for (const side of [-1, 1]) box(scene, metal, x + side * 3.18, 1.55, 32.55, .12, 3.1, .12);
    box(scene, barrierMesh, x, 1.55, 38.5, 6.35, 3.1, .14);
    box(scene, warmBulb, x, 2.97, 33, 1.9, .055, .10);
    const glow = new THREE.Sprite(warmGlow);
    glow.position.set(x, 2.98, 32.96);
    glow.scale.set(3.1, 1.4, 1);
    scene.add(glow);
  }
  box(scene, barrierMesh, 0, 1.65, 36.9, 7.3, 3.3, .13);
  box(scene, metal, 0, 4.2, 36.8, 5.45, .19, .28);
  const gateSign = new THREE.Mesh(new THREE.PlaneGeometry(4.7, .88), exitSign);
  gateSign.position.set(0, 4.36, 36.62);
  gateSign.rotation.y = Math.PI;
  scene.add(gateSign);
  for (const x of [-19.4, -15.4, -11.4, -7.4, 7.4, 11.4, 15.4, 19.4]) {
    box(scene, barrierMesh, x, .85, 33.4, 3.88, 1.7, .16);
    box(scene, metal, x, 1.71, 33.4, 3.98, .08, .20);
  }

  const keyMap = new Map([
    ['ArrowUp', 'ArrowUp'], ['w', 'ArrowUp'], ['ArrowDown', 'ArrowDown'], ['s', 'ArrowDown'],
    ['ArrowLeft', 'ArrowLeft'], ['a', 'ArrowLeft'], ['ArrowRight', 'ArrowRight'], ['d', 'ArrowRight'],
    ['q', 'TurnLeft'], ['e', 'TurnRight'],
  ]);
  const keys = new Set();
  const playerPosition = new THREE.Vector3(0, 1.73, 15.4);
  const velocity = new THREE.Vector2();
  let yaw = 0;
  let pitch = .21;
  let drag;
  let active = false;
  let frame = 0;
  let poseTime = -1;
  let lastTime = 0;
  let audioTime = 0;
  let steps = 0;
  let reaction = -10;
  let videoMaterial;

  function setKey(key, held) {
    if (held) keys.add(key);
    else keys.delete(key);
  }
  function viewportKey(event, held) {
    const key = keyMap.get(event.key) || keyMap.get(event.key.toLowerCase());
    if (!active || !key) return;
    if (held && !container.parentElement.contains(document.activeElement)) return;
    event.preventDefault();
    setKey(key, held);
  }
  window.addEventListener('keydown', event => viewportKey(event, true));
  window.addEventListener('keyup', event => viewportKey(event, false));
  window.addEventListener('blur', () => keys.clear());
  container.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag || event.target.closest('.screen-frame')) return;
    container.focus({ preventScroll: true });
    container.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  container.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    yaw -= (event.clientX - drag.x) * .0048;
    pitch = THREE.MathUtils.clamp(pitch + (event.clientY - drag.y) * .0042, -1.22, 1.22);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  container.addEventListener('lostpointercapture', () => { drag = null; });

  function canWalk(x, z) {
    if (Math.abs(x) > 20.2 || z < -5.7 || z > 32.8) return false;
    return crowd.canWalk(x, z);
  }
  const desired = new THREE.Vector2();
  function walk(dt) {
    yaw += (Number(keys.has('TurnLeft')) - Number(keys.has('TurnRight'))) * dt * 2.02;
    yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    const side = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
    const ahead = Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown'));
    const dx = Math.cos(yaw) * side - Math.sin(yaw) * ahead;
    const dz = -Math.sin(yaw) * side - Math.cos(yaw) * ahead;
    desired.set(dx, dz);
    if (desired.lengthSq() > 0) desired.normalize().multiplyScalar(4.35);
    velocity.lerp(desired, 1 - Math.exp(-18 * dt));
    const x = playerPosition.x + velocity.x * dt;
    const z = playerPosition.z + velocity.y * dt;
    if (canWalk(x, playerPosition.z)) playerPosition.x = x;
    if (canWalk(playerPosition.x, z)) playerPosition.z = z;
    steps += dt * velocity.length() * 2.35;
  }
  function resize() {
    if (!container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.fov = camera.aspect < 1 ? 78 : 55;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    projection.setSize(container.clientWidth, container.clientHeight);
  }
  new ResizeObserver(resize).observe(container);
  const worldLight = new THREE.Color(defaultTint);
  const white = new THREE.Color(0xffffff);
  const lightPlan = [0x526dff, 0x5786ff, 0x975aff, 0xd1557c, 0xff993f, 0x3dbbff, 0x59d1cd];
  const lightFrom = new THREE.Color();
  const lightTo = new THREE.Color();
  const look = new THREE.Vector3();
  function draw(timestamp) {
    frame = 0;
    if (!active || document.hidden) return;
    const t = timestamp * .001;
    const dt = Math.max(0, Math.min(.05, t - lastTime));
    lastTime = t;
    const motion = !reduced.matches;
    const show = getShow(t);
    walk(dt);
    crowd.update(dt, playerPosition, show.rhythm, motion);
    camera.position.copy(playerPosition);
    if (motion) camera.position.y += Math.sin(steps) * .026 * Math.min(1, velocity.length());
    look.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(look.add(camera.position));
    camera.updateMatrixWorld();

    const showTime = show.playing ? show.time : t * .38;
    for (const photo of portraitLayers) {
      photo.material.opacity = 1 - THREE.MathUtils.smoothstep(show.time, 54, 72);
      photo.visible = photo.material.opacity > 0;
    }
    const colorPhase = showTime / 16;
    const colorIndex = Math.floor(colorPhase);
    worldLight.copy(lightFrom.set(lightPlan[colorIndex % lightPlan.length])).lerp(lightTo.set(lightPlan[(colorIndex + 1) % lightPlan.length]), (colorPhase % 1) ** 2);
    const response = Math.max(0, 1 - (t - reaction) * .28);
    const pulse = show.playing ? Math.exp(-6.3 * show.rhythm.phase) : .20;
    const energy = motion ? .48 + show.rhythm.energy * .19 + pulse * .19 + response * .25 : .67;
    led.uniforms.tint.value.copy(worldLight);
    led.uniforms.clock.value = motion ? t : .5;
    led.uniforms.energy.value = energy;
    lamp.color.copy(worldLight).lerp(white, .5);
    edgeLight.color.copy(worldLight).lerp(white, .34 + pulse * .18);
    accentLight.color.set(lightPlan[(colorIndex + 3) % lightPlan.length]).lerp(white, .12 + energy * .22);
    wash.color.copy(worldLight);
    wash.intensity = 650 + energy * 350;
    glowMaterial.color.copy(worldLight).lerp(white, .31);
    glowMaterial.opacity = .56 + energy * .35;
    haze.material.color.copy(worldLight);
    for (const [i, { beam, x, floorLight, tower }] of beams.entries()) {
      const sweep = motion ? Math.sin(t * (.32 + i % 3 * .076) + i * .79) : .1;
      if (tower) beamDirection.set(-x * .92, 9 + sweep * 5, -6 + sweep * 13);
      else beamDirection.set(x * (floorLight ? .68 : -.76) + sweep * 15, floorLight ? 19 + sweep * 8 : -1 + Math.cos(i * .8) * 11, floorLight ? 30 : 34);
      beamDirection.normalize();
      beam.quaternion.setFromUnitVectors(down, beamDirection);
      beam.material.uniforms.tint.value.copy(i % 3 === 1 ? accentLight.color : worldLight).lerp(white, i % 4 === 0 ? .71 : .14);
      beam.material.uniforms.power.value = (tower ? .075 : floorLight ? .115 : .097) * (.65 + energy * .59);
    }
    if (t - poseTime > (compact ? .040 : .027)) {
      renderCrowd(camera, show.playing ? show.time : t, show.rhythm, motion, response);
      poseTime = t;
    }
    if (t - audioTime > .2) {
      setCrowdPosition(playerPosition.x, playerPosition.z, yaw);
      audioTime = t;
    }
    projection.render(projectedScene, camera);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }
  function startFrame() {
    if (!frame && active && !document.hidden) frame = requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange', () => { keys.clear(); startFrame(); });
  return {
    setKey,
    react() { reaction = performance.now() * .001; },
    showStageLights() { centerScreen.material = led; },
    setVideo(video) {
      videoMaterial?.map.dispose();
      videoMaterial?.dispose();
      videoMaterial = null;
      screenElement.classList.toggle('uses-texture', !!video);
      if (video) {
        const texture = new THREE.VideoTexture(video);
        texture.colorSpace = THREE.SRGBColorSpace;
        videoMaterial = new THREE.MeshBasicMaterial({ map: texture });
      }
      centerScreen.material = videoMaterial || screenMask;
    },
    setActive(visible) {
      active = visible;
      keys.clear();
      velocity.set(0, 0);
      if (!visible) return;
      resize();
      playerPosition.set(0, 1.73, camera.aspect < 1 ? 19.6 : 15.4);
      yaw = 0;
      pitch = .21;
      camera.position.copy(playerPosition);
      camera.lookAt(0, camera.position.y + Math.tan(pitch) * 30, camera.position.z - 30);
      projection.render(projectedScene, camera);
      startFrame();
    },
  };
}

