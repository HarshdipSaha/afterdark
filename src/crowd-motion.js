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
      const orientation = Math.atan2(-x * .46, -16 - z) + (random() - .5) * (z > 25 ? 2.4 : .66);
      people.push({
        x, z, homeX: x, homeZ: z, vx: 0, vz: 0, turn: orientation, orientation, model, style,
        size: .91 + random() * .17, width: .9 + random() * .19, offset: random(), phase: random() * angle,
        shade: .67 + random() * .32, radius: .24 + random() * .045, mass: .73 + random() * .62,
        energy: .35 + random() * .52, partner: random() > .87,
        coupleId: -1, coupleSide: 0, couplePhase: 0,
        bounce: 0, bounceSpeed: 0,
      });
    }
  }

  // Pair ~10 tasteful couples in the visible foreground & mid-crowd standing cleanly side-by-side
  const coupleSpots = [
    [-2.5, 8.2], [2.5, 8.0], [-4.0, 5.0], [3.9, 5.3],
    [-2.1, 2.2], [2.2, 2.0], [-5.6, 7.2], [5.4, 7.0],
    [-6.6, 3.0], [6.4, 3.2], [-3.2, -1.6], [3.1, -1.8],
  ];
  const coupleLimit = compact ? 7 : coupleSpots.length;
  for (let c = 0; c < coupleLimit; c++) {
    const [cx, cz] = coupleSpots[c];
    // Find nearest unpaired person to anchor the couple naturally
    let best = null;
    let bestDist = Infinity;
    for (const p of people) {
      if (p.coupleId >= 0) continue;
      const d = Math.hypot(p.x - cx, p.z - cz);
      if (d < bestDist && d < 2.2) { bestDist = d; best = p; }
    }
    if (!best) continue;
    const baseAngle = Math.atan2(-cx * .46, -16 - cz);
    const sharedPhase = random() * angle;
    const gap = 0.24; // ~0.48m shoulder-to-shoulder side-by-side embrace (zero torso clipping)
    const rightX = Math.cos(baseAngle);
    const rightZ = -Math.sin(baseAngle);

    // Gently clear nearby unpaired strangers directly behind/on top of the couple slot
    for (let i = people.length - 1; i >= 0; i--) {
      const other = people[i];
      if (other === best || other.coupleId >= 0) continue;
      if (Math.hypot(other.x - cx, other.z - cz) < 0.78) people.splice(i, 1);
    }

    best.homeX = cx - rightX * gap;
    best.homeZ = cz - rightZ * gap;
    best.x = best.homeX;
    best.z = best.homeZ;
    best.orientation = baseAngle + 0.26;
    best.turn = best.orientation;
    best.coupleId = c;
    best.coupleSide = -1;
    best.couplePhase = sharedPhase;
    best.partner = true;
    best.energy = 0.40;

    let partnerModel = (best.model + 5 + Math.floor(random() * 11)) % modelCount;
    if (partnerModel === best.model) partnerModel = (best.model + 1) % modelCount;
    const px = cx + rightX * gap;
    const pz = cz + rightZ * gap;
    people.push({
      x: px, z: pz, homeX: px, homeZ: pz, vx: 0, vz: 0,
      turn: baseAngle - 0.26, orientation: baseAngle - 0.26,
      model: partnerModel, style: 0,
      size: Math.max(.88, best.size - 0.04 - random() * 0.04),
      width: .90 + random() * .14,
      offset: best.offset,
      phase: sharedPhase,
      shade: .68 + random() * .30,
      radius: .23,
      mass: .85,
      energy: 0.40,
      partner: true,
      coupleId: c,
      coupleSide: 1,
      couplePhase: sharedPhase,
      bounce: 0,
      bounceSpeed: 0,
    });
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
    // Allow couple partners to stand close (~0.36m) in a cozy embrace instead of pushing apart
    const sameCouple = a.coupleId >= 0 && a.coupleId === b.coupleId;
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    const overlap = sameCouple ? 0.36 : a.radius + b.radius;
    const squared = dx * dx + dz * dz;
    if (squared >= overlap * overlap || squared < .00001) return;
    const distance = Math.sqrt(squared);
    const nx = dx / distance;
    const nz = dz / distance;
    const correction = (overlap - distance) * (sameCouple ? .35 : .72);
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
    const playerCollider = { x: player.x, z: player.z, radius: .24, coupleId: -2 };
    for (const person of people) {
      if (person.coupleId >= 0) {
        // Gentle synchronized couple sway (romantic figure-8 hug)
        const swayBeat = time * 0.92 + person.couplePhase;
        const amp = motion ? 0.085 : 0;
        const targetX = person.homeX + Math.sin(swayBeat) * amp;
        const targetZ = person.homeZ + Math.sin(swayBeat * 0.5) * amp * 0.45;
        person.vx += ((targetX - person.x) * 8 - person.vx * 5.2) * step;
        person.vz += ((targetZ - person.z) * 8 - person.vz * 5.2) * step;
        person.x += person.vx * step;
        person.z += person.vz * step;
        const glance = Math.sin(time * 0.42 + person.couplePhase) * 0.16 * -person.coupleSide;
        person.turn += ((person.orientation + glance) - person.turn) * .06;
        // Couples don't frantically jump — keep the embrace graceful
        if (person.bounce > 0 || person.bounceSpeed > 0) {
          person.bounce = Math.max(0, person.bounce + person.bounceSpeed * step);
          person.bounceSpeed = person.bounce > 0 ? person.bounceSpeed - 9.81 * step : 0;
        }
        continue;
      }
      // Natural relaxed crowd sway matching v1-saved feel
      const beat = time * (0.95 + person.offset * .55) + person.phase;
      const danceTravel = motion ? .14 * person.energy : 0;
      const targetX = person.homeX + Math.sin(beat * .78) * danceTravel;
      const targetZ = person.homeZ + Math.cos(beat * .58) * danceTravel * .58;
      person.vx += ((targetX - person.x) * 9 - person.vx * 5.8) * step;
      person.vz += ((targetZ - person.z) * 9 - person.vz * 5.8) * step;
      person.x += person.vx * step;
      person.z += person.vz * step;
      const glance = person.partner ? Math.sin(time * .42 + person.phase) * .52 : Math.sin(beat * .48) * .17;
      person.turn += ((person.orientation + glance) - person.turn) * .08;
      if (rhythm.jump && motion && person.bounce <= .001 && person.bounceSpeed === 0 && person.energy > .52) {
        person.bounceSpeed = 1.45 + .22 * person.energy;
      }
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
