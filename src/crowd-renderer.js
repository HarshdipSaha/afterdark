import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const modelCount = 24;
const fps = 14;
const motions = ['Idle', 'Dance (groove)', 'Dance (party bounce)', 'Clap', 'Cheer', 'Wave', 'Walk'];
const styles = [1, 2, 1, 3, 5];
const accents = { wave: 5, clap: 3, jump: 4, bounce: 2, groove: 1 };
const wardrobe = [0x9b4a43, 0xc0a778, 0x657fa7, 0x6a8466, 0xc1bbc0, 0x74597d, 0x8c7363, 0x557879,
  0x8f7787, 0x6b666d, 0xa78944, 0x3f556a, 0x736865, 0x776b8c, 0x9b6e59];
let modelsPromise;

function bakePoses(gltf, skinnedMeshes) {
  const mesh = skinnedMeshes[0];
  const skeleton = mesh.skeleton;
  const bones = skeleton.bones.length;
  const width = bones * 4;
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const clips = motions.map(name => THREE.AnimationClip.findByName(gltf.animations, name));
  if (clips.some(clip => !clip)) throw new Error('Crowd character is missing motion clips.');

  let rows = 0;
  const ranges = clips.map(clip => {
    const count = Math.max(3, Math.ceil(clip.duration * fps));
    const range = { from: rows, count, duration: clip.duration };
    rows += count;
    return range;
  });
  const data = new Float32Array(width * rows * 4);
  const vertex = new THREE.Vector3();
  const instance = new THREE.Matrix4();
  const bone = new THREE.Matrix4();
  const footVertices = [];
  for (const part of skinnedMeshes) {
    const positions = part.geometry.attributes.position;
    for (let i = 0; i < positions.count; i += 2) {
      if (positions.getY(i) < .095) footVertices.push([part, i]);
    }
  }

  for (const [clipIndex, clip] of clips.entries()) {
    const { from, count } = ranges[clipIndex];
    const action = mixer.clipAction(clip).reset();
    action.setLoop(THREE.LoopRepeat, Infinity).play();
    for (let frame = 0; frame < count; frame++) {
      mixer.setTime(frame * clip.duration / count);
      gltf.scene.updateMatrixWorld(true);
      skeleton.update();
      let floor = Infinity;
      for (const [part, index] of footVertices) {
        vertex.fromBufferAttribute(part.geometry.attributes.position, index);
        part.applyBoneTransform(index, vertex);
        floor = Math.min(floor, vertex.y);
      }
      const offset = Number.isFinite(floor) ? THREE.MathUtils.clamp(floor, -.26, .25) : 0;
      for (let index = 0; index < bones; index++) {
        bone.fromArray(skeleton.boneMatrices, index * 16);
        instance.copy(mesh.bindMatrixInverse).multiply(bone).multiply(mesh.bindMatrix);
        instance.elements[13] -= offset;
        data.set(instance.elements, ((from + frame) * bones + index) * 16);
      }
    }
    action.stop();
  }
  mixer.uncacheRoot(gltf.scene);
  const texture = new THREE.DataTexture(data, width, rows, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  return { texture, ranges };
}

export function prepareCrowdModels() {
  modelsPromise ??= (async () => {
    const loader = new GLTFLoader();
    const pending = Array.from({ length: modelCount }, async (_, index) => {
      const id = String(index + 1).padStart(2, '0');
      const gltf = await loader.loadAsync(`${import.meta.env.BASE_URL}people/${id}.glb`);
      const meshes = [];
      gltf.scene.traverse(object => { if (object.isSkinnedMesh) meshes.push(object); });
      if (!meshes.length) throw new Error(`Crowd character ${id} has no skeleton.`);
      const height = new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3()).y;
      return { meshes, stature: THREE.MathUtils.clamp(height, 1.50, 1.96) / height, ...bakePoses(gltf, meshes) };
    });
    const models = (await Promise.allSettled(pending)).flatMap((entry, index) => {
      if (entry.status === 'fulfilled') return [entry.value];
      console.warn(`Crowd character ${index + 1} did not load.`, entry.reason);
      return [];
    });
    if (!models.length) throw new Error('The crowd models could not be loaded.');
    return models;
  })().catch(error => { modelsPromise = null; throw error; });
  return modelsPromise;
}

function skinMaterial(source, texture) {
  const material = source.clone();
  material.side = THREE.DoubleSide;
  material.roughness = .95;
  material.alphaTest = .33;
  material.alphaToCoverage = true;
  material.metalness = 0;
  material.onBeforeCompile = shader => {
    shader.uniforms.poseTexture = { value: texture };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `
      #include <common>
      uniform sampler2D poseTexture;
      attribute vec4 crowdFramesA;
      attribute vec4 crowdFramesB;
      attribute vec4 skinIndex;
      attribute vec4 skinWeight;
      attribute float crowdFabric;
      attribute vec3 crowdOutfit;
      varying float vCrowdFabric;
      varying vec3 vCrowdOutfit;
      mat4 frameBone(int joint, int row) {
        int x = joint * 4;
        return mat4(texelFetch(poseTexture, ivec2(x, row), 0), texelFetch(poseTexture, ivec2(x+1, row), 0),
          texelFetch(poseTexture, ivec2(x+2, row), 0), texelFetch(poseTexture, ivec2(x+3, row), 0));
      }
      mat4 interpolateBone(int joint, vec4 frames) {
        mat4 a = frameBone(joint, int(frames.x));
        mat4 b = frameBone(joint, int(frames.y));
        return a + (b - a) * frames.z;
      }
      mat4 posedBone(int joint) {
        mat4 a = interpolateBone(joint, crowdFramesA);
        if (crowdFramesB.w < .001) return a;
        mat4 b = interpolateBone(joint, crowdFramesB);
        return a + (b - a) * crowdFramesB.w;
      }
    `);
    shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      mat4 crowdSkin = skinWeight.x * posedBone(int(skinIndex.x));
      if (skinWeight.y > .0005) crowdSkin += skinWeight.y * posedBone(int(skinIndex.y));
      if (skinWeight.z > .0005) crowdSkin += skinWeight.z * posedBone(int(skinIndex.z));
      if (skinWeight.w > .0005) crowdSkin += skinWeight.w * posedBone(int(skinIndex.w));
      objectNormal = mat3(crowdSkin) * objectNormal;
    `);
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed = (crowdSkin * vec4(transformed, 1.)).xyz;
      vCrowdFabric = crowdFabric;
      vCrowdOutfit = crowdOutfit;
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      varying float vCrowdFabric;
      varying vec3 vCrowdOutfit;
    `).replace('#include <color_fragment>', `
      #include <color_fragment>
      if (vCrowdFabric > .5) {
        vec3 luminance = vec3(.2126, .7152, .0722);
        float value = dot(diffuseColor.rgb, luminance);
        vec3 dye = vCrowdOutfit / max(.11, dot(vCrowdOutfit, luminance));
        diffuseColor.rgb = mix(diffuseColor.rgb, value * dye, vCrowdFabric > 1.5 ? .34 : .62);
      }
    `);
  };
  material.customProgramCacheKey = () => 'afterdark-crowd-skin';
  return material;
}

function setFrames(attribute, i, range, phase, blend = 0) {
  const frame = (phase - Math.floor(phase)) * range.count;
  const current = Math.floor(frame);
  attribute.setXYZW(i, range.from + current, range.from + (current + 1) % range.count, frame - current, blend);
}

export function mountCrowdMeshes(scene, models, people, shadowMap) {
  const transform = new THREE.Object3D();
  const shade = new THREE.Color();
  const frustum = new THREE.Frustum();
  const pv = new THREE.Matrix4();
  const sphere = new THREE.Sphere(new THREE.Vector3(), 1.25);
  const shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    color: 0x020208, map: shadowMap, transparent: true, opacity: .66, depthWrite: false,
  }), people.length);
  shadows.frustumCulled = false;
  shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(shadows);

  const groups = models.map((model, index) => {
    const members = people.filter(person => person.model === index);
    const framesA = new THREE.InstancedBufferAttribute(new Float32Array(members.length * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const framesB = new THREE.InstancedBufferAttribute(new Float32Array(members.length * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const outfit = new THREE.InstancedBufferAttribute(new Float32Array(members.length * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const parts = model.meshes.map(mesh => {
      const geometry = mesh.geometry.clone();
      geometry.setAttribute('crowdFramesA', framesA);
      geometry.setAttribute('crowdFramesB', framesB);
      geometry.setAttribute('crowdOutfit', outfit);
      geometry.setAttribute('crowdFabric', geometry.getAttribute('_wardrobe') ?? new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count), 1));
      const instances = new THREE.InstancedMesh(geometry, skinMaterial(mesh.material, model.texture), members.length);
      instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      instances.frustumCulled = false;
      instances.count = 0;
      instances.setColorAt(0, shade.setScalar(1));
      instances.instanceColor.setUsage(THREE.DynamicDrawUsage);
      scene.add(instances);
      return instances;
    });
    return { members, parts, framesA, framesB, outfit, ranges: model.ranges, stature: model.stature };
  });

  return (camera, time, rhythm, motion, cheer) => {
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv);
    const accent = accents[rhythm.move] ?? 4;
    let visibleShadows = 0;
    for (const { members, parts, framesA, framesB, outfit, ranges, stature } of groups) {
      let count = 0;
      for (const person of members) {
        sphere.center.set(person.x, .88, person.z);
        if (!frustum.intersectsSphere(sphere)) continue;
        const personalClock = time * (.93 + person.offset * .28) + person.offset * 11;
        const mood = Math.floor(personalClock / (11 + person.offset * 12));
        const speed = Math.hypot(person.vx, person.vz);
        const style = styles[(person.style + mood % 3) % styles.length];
        const gait = speed > .46 ? 6 : rhythm.energy > .30 ? style : 0;
        const move = cheer > .16 && person.energy > .69 ? 4 : accent;
        const mix = motion ? (rhythm.cue ? rhythm.cueAmount : cheer > .16 && person.energy > .69 ? cheer * .74 : 0) : 0;
        const solo = motion ? personalClock / ranges[gait].duration * (.65 + rhythm.energy * .67) : person.offset;
        const shared = rhythm.beats / (move === 5 ? 4 : 2);
        setFrames(framesA, count, ranges[gait], solo);
        setFrames(framesB, count, ranges[move], shared, mix);
        transform.position.set(person.x, person.bounce, person.z);
        transform.rotation.set(0, person.turn, 0);
        transform.scale.set(person.size * person.width, person.size * stature, person.size);
        transform.updateMatrix();
        shade.setHex(wardrobe[Math.floor(person.offset * wardrobe.length)]);
        outfit.setXYZ(count, shade.r, shade.g, shade.b);
        shade.setScalar(person.shade);
        for (const part of parts) {
          part.setMatrixAt(count, transform.matrix);
          part.setColorAt(count, shade);
        }
        count++;
        transform.position.set(person.x, .012, person.z);
        transform.rotation.set(-Math.PI / 2, 0, 0);
        transform.scale.set(.85 * person.width, .84, 1);
        transform.updateMatrix();
        shadows.setMatrixAt(visibleShadows++, transform.matrix);
      }
      for (const part of parts) {
        part.count = count;
        part.instanceMatrix.needsUpdate = true;
        part.instanceColor.needsUpdate = true;
      }
      framesA.needsUpdate = framesB.needsUpdate = outfit.needsUpdate = true;
    }
    shadows.count = visibleShadows;
    shadows.instanceMatrix.needsUpdate = true;
  };
}
