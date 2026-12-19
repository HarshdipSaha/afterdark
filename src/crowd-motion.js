const step = 1 / 60;
const cellSize = 1.25;
const angle = Math.PI * 2;
const numberedLooks = new Set([3, 11, 17]);

export function createCrowdMotion(random, modelCount, compact) {
  const people = [];
  const grid = new Map();
  const used = new Uint16Array(modelCount);
  const spacing = compact ? 1.74 : 1.41;
  let accumulator = 0;
  let time = 0;

  for (let row = 0; row * spacing < 42; row++) {
    for (let col = 0; col * spacing < 42; col++) {
      const x = col * spacing - 20.2 + (row % 2) * spacing / 2 + (random() - .5) * .72;
      const z = row * spacing - 4.35 + (random() - .5) * .89;
      if (Math.abs(x) < (z < 20 ? 1.02 : 1.44) || Math.abs(x) > 21 || z > 31 && Math.abs(x) < 4.2) continue;
      if (Math.abs(Math.abs(x) - 9) < .64 && z < 23 || Math.abs(z - 18.4) < .66 && Math.abs(x) > 2.8) continue;
      if (random() < .11 + (z > 24 ? .17 : 0)) continue;
      let model = Math.floor(random() * modelCount);
      const nearby = people.filter(person => Math.abs(x - person.x) < 4.9 && Math.abs(z - person.z) < 4.5);
      for (let retry = 0; retry < modelCount; retry++) {
        const numbered = modelCount === 24 && numberedLooks.has(model);
        if ((!numbered || used[model] < (compact ? 3 : 5)) && !nearby.some(person => person.model === model)) break;
        model = (model + 1) % modelCount;
      }
      used[model]++;
      const style = Math.floor(random() * 5);
      const orientation = Math.atan2(-x * .46, -16 - z) + (random() - .5) * (z > 25 ? 2.5 : .69);
      people.push({ x, z, homeX: x, homeZ: z, vx: 0, vz: 0, turn: orientation, orientation, model, style,
        size: .91 + random() * .17, width: .9 + random() * .19, offset: random(), phase: random() * angle,
        shade: .67 + random() * .32, radius: .24 + random() * .045, mass: .73 + random() * .62,
        energy: .38 + random() * .6, partner: random() > .87, bounce: 0, bounceSpeed: 0 });
    }
  }

  function key(col, row) { return col + row * 256; }

  function index() {
    grid.clear();
    for (const person of people) {
      person.col = Math.floor(person.x / cellSize);
      person.row = Math.floor(person.z / cellSize);
      const id = key(person.col, person.row);
      if (!grid.has(id)) grid.set(id, []);
      grid.get(id).push(person);
    }
  }

  function separate(a, b) {
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    const overlap = a.radius + b.radius;
    const squared = dx * dx + dz * dz;
    if (squared >= overlap * overlap || squared < .00001) return;
    const distance = Math.sqrt(squared);
    const nx = dx / distance;
    const nz = dz / distance;
    const correction = (overlap - distance) * .72;
    const aShare = (b.mass || 100) / (a.mass + (b.mass || 100));
    a.x += nx * correction * aShare;
    a.z += nz * correction * aShare;
    const closing = (a.vx - (b.vx ?? 0)) * nx + (a.vz - (b.vz ?? 0)) * nz;
    if (closing < 0) {
      a.vx -= closing * nx * aShare;
      a.vz -= closing * nz * aShare;
    }
    if (!b.mass) return;
    b.x -= nx * correction * (1 - aShare);
    b.z -= nz * correction * (1 - aShare);
    if (closing < 0) {
      b.vx += closing * nx * (1 - aShare);
      b.vz += closing * nz * (1 - aShare);
    }
  }

  function simulate(player, rhythm, motion) {
    time += step;
    const playerCollider = { x: player.x, z: player.z, radius: .24 };
    for (const person of people) {
      const beat = time * (1.4 + person.offset * .9) + person.phase;
      const danceTravel = motion ? .17 * person.energy : 0;
      const targetX = person.homeX + Math.sin(beat * .83) * danceTravel;
      const targetZ = person.homeZ + Math.cos(beat * .63) * danceTravel * .63;
      person.vx += ((targetX - person.x) * 11 - person.vx * 5.8) * step;
      person.vz += ((targetZ - person.z) * 11 - person.vz * 5.8) * step;
      person.x += person.vx * step;
      person.z += person.vz * step;
      const glance = person.partner ? Math.sin(time * .48 + person.phase) * .64 : Math.sin(beat * .57) * .19;
      person.turn += ((person.orientation + glance) - person.turn) * .09;
      if (rhythm.jump && motion && person.bounce <= .001 && person.bounceSpeed === 0) person.bounceSpeed = 1.75 + .21 * person.energy;
      if (person.bounce > 0 || person.bounceSpeed > 0) {
        person.bounce = Math.max(0, person.bounce + person.bounceSpeed * step);
        person.bounceSpeed = person.bounce > 0 ? person.bounceSpeed - 9.81 * step : 0;
      }
    }
    index();
    for (const a of people) {
      for (let row = a.row; row <= a.row + 1; row++) {
        for (let col = a.col - (row === a.row ? 0 : 1); col <= a.col + 1; col++) {
          let visited = col !== a.col || row !== a.row;
          for (const b of grid.get(key(col, row)) ?? []) {
            if (visited) separate(a, b);
            else if (a === b) visited = true;
          }
        }
      }
      if (Math.abs(a.x - player.x) < .75 && Math.abs(a.z - player.z) < .75) separate(a, playerCollider);
    }
  }

  index();
  return {
    people,
    update(dt, player, rhythm, motion) {
      accumulator = Math.min(.075, accumulator + dt);
      while (accumulator >= step) {
        simulate(player, rhythm, motion);
        accumulator -= step;
      }
    },
    canWalk(x, z) {
      const cx = Math.floor(x / cellSize);
      const cz = Math.floor(z / cellSize);
      for (let row = cz - 1; row <= cz + 1; row++) {
        for (let col = cx - 1; col <= cx + 1; col++) {
          const cell = grid.get(key(col, row));
          if (cell?.some(person => (x - person.x) ** 2 + (z - person.z) ** 2 < (person.radius + .17) ** 2)) return false;
        }
      }
      return true;
    },
  };
}
