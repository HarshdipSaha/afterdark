import * as THREE from 'three';

export function openingHands(time, playing) {
  if (!playing) return 0;
  return THREE.MathUtils.smoothstep(time, 108, 108.8) * (1 - THREE.MathUtils.smoothstep(time, 115.8, 117.2));
}

export function mountRaisedHands(camera) {
  const hands = new THREE.Group();
  hands.visible = false;
  camera.add(hands);
  const skin = new THREE.MeshStandardMaterial({ color: 0xae7558, roughness: .83, depthTest: false, depthWrite: false });
  const fabric = new THREE.MeshStandardMaterial({ color: 0x252b3a, roughness: .92, depthTest: false, depthWrite: false });
  const wristband = new THREE.MeshBasicMaterial({ color: 0xb6d3fc, depthTest: false, depthWrite: false });
  const arms = [-1, 1].map(side => {
    const arm = new THREE.Group();
    hands.add(arm);
    function shape(geometry, material, x, y, z, scale = [1, 1, 1]) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.scale.fromArray(scale);
      mesh.renderOrder = 50;
      arm.add(mesh);
      return mesh;
    }
    shape(new THREE.CylinderGeometry(.050, .072, .32, 12), fabric, 0, -.31, 0);
    shape(new THREE.CylinderGeometry(.032, .052, .24, 12), skin, 0, -.078, 0);
    shape(new THREE.CylinderGeometry(.037, .04, .033, 12), wristband, 0, .034, 0);
    shape(new THREE.SphereGeometry(1, 14, 10), skin, 0, .113, 0, [.052, .09, .020]);
    for (let i = 0; i < 4; i++) {
      const length = [.050, .075, .065, .042][i];
      const finger = shape(new THREE.CapsuleGeometry(.0105, length, 4, 9), skin,
        side * (i - 1.5) * .025, .172 + length * .42, .007);
      finger.rotation.z = side * (1.5 - i) * .082;
    }
    const thumb = shape(new THREE.CapsuleGeometry(.014, .050, 4, 9), skin, -side * .052, .115, .014);
    thumb.rotation.z = side * .57;
    return { arm, side };
  });
  return (amount, time, motion) => {
    hands.visible = amount > .015;
    if (!hands.visible) return;
    const spread = THREE.MathUtils.clamp(.61 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect, .17, .44);
    for (const { arm, side } of arms) {
      const sway = motion ? Math.sin(time * 2.1 + side * .5) * .026 : 0;
      arm.position.set(side * (spread + sway), -.65 + amount * .46, -.86);
      arm.rotation.set(-.28, -side * .17, -side * (.17 + sway));
    }
  };
}
