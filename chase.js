const WIDTH = 860;
const HEIGHT = 480;
const STEP = 1 / 120;
const DASH_TIME = 0.155;
const DASH_COOLDOWN = 0.9;
const ATTACK_TIME = 0.25;
const ATTACK_COOLDOWN = 0.34;
const ATTACK_REACH = 81.25;
const ATTACK_SPREAD = 1.14;
const COMBO_WINDOW = 3.5;
const DEFEAT_REFUND = 0.35;
const PLAYER_SLOW = 0.6;
const PARRY_REACH = 53;
const CHAIN_COOLDOWN = 4.5;
const CHAIN_RANGE = 270;
const SHOCK_COOLDOWN = 6.5;
const SHOCK_RADIUS = 135;
const SHIELD_RECOVERY = 6.2;
const SIGIL_INTERVAL = 3.8;
const SIGIL_RADIUS = 56;
const SUMMON_INTERVAL = 4.8;
const SHADE_CAPACITY = 10;
const SHADE_BATCH_SIZE = 3;
const HITSTOP = 0.07;
const VICTORY_TIME = 1.1;
const TELEGRAPH_TIME = 0.38;
const TAU = Math.PI * 2;

const FLOOR = { left: 76, top: 124, right: 784, bottom: 423 };
const PILLARS = [
  { x: 240, y: 224, r: 24 }, { x: 620, y: 224, r: 24 },
  { x: 240, y: 354, r: 24 }, { x: 620, y: 354, r: 24 },
];

const CASES = {
  dingling: {
    id: 'dingling', title: '定陵殿内擒凶', time: 65,
    seal: ['元凶落网', '夺回苍璧玉圭！'],
    crowdLabel: '暗卫',
    enemies: [
      { type: 'lu', x: 455, y: 161 },
      { type: 'sentinel', x: 174, y: 178 }, { type: 'sentinel', x: 330, y: 271 },
      { type: 'sentinel', x: 702, y: 270 }, { type: 'sentinel', x: 540, y: 350 },
    ],
    waves: [
      { delay: 6.5, entry: 'north', types: ['sentinel', 'sentinel', 'marksman'], title: '内廷暗卫增援杀到' },
      { delay: 14.0, entry: 'left', types: ['sentinel', 'sentinel', 'raider'], title: '西廊伏兵包抄殿门' },
    ],
  },
  yongling: {
    id: 'yongling', title: '永陵失银案', time: 75,
    seal: ['双贼落网', '追回永陵失银！'],
    crowdLabel: '伏兵',
    enemies: [{ type: 'archivist', x: 447, y: 162 }, { type: 'escort', x: 557, y: 295 }],
    waves: [
      { delay: 0.72, entry: 'left', types: ['raider', 'marksman', 'raider'], title: '左翼伏兵杀入' },
      { delay: 4.5, entry: 'right', types: ['marksman', 'raider', 'raider'], title: '右翼伏兵杀入' },
      { delay: 10.5, entry: 'north', types: ['raider', 'marksman', 'raider', 'marksman'], title: '东厂精锐番子合围' },
    ],
  },
  xuande: {
    id: 'xuande', title: '宣德金印案', time: 80,
    seal: ['影阵告破', '夺回宣德金印！'],
    crowdLabel: '教众影傀',
    enemies: [
      { type: 'priest', x: 430, y: 158 },
      { type: 'shade', x: 305, y: 263 }, { type: 'shade', x: 554, y: 278 },
      { type: 'acolyte', x: 329, y: 380 }, { type: 'acolyte', x: 538, y: 375 },
      { type: 'shade', x: 165, y: 321 }, { type: 'acolyte', x: 695, y: 320 },
    ],
    waves: [
      { delay: 8.0, entry: 'left', types: ['acolyte', 'shade', 'acolyte'], title: '白莲左护法教众涌入' },
      { delay: 15.5, entry: 'right', types: ['shade', 'acolyte', 'shade'], title: '白莲右护法教众涌入' },
    ],
  },
};

const ENEMY_TYPES = {
  lu: { label: '陆承恩', hp: 7, robe: 'boss', projectile: 'smoke', interval: 1.9, first: 0.95, speed: 132, sprint: 170 },
  archivist: { label: '魏忠良', name: '东厂叛档头', hp: 8, robe: 'archivist', projectile: 'smoke', interval: 2.4, first: 1.1, speed: 155, sprint: 184 },
  escort: { label: '赵铁衣', name: '锦衣叛逃番子', hp: 5, robe: 'escort', projectile: 'dart', interval: 2.1, first: 0.72, speed: 150, standOff: 49 },
  priest: { label: '玄冥道人', hp: 9, robe: 'priest', ward: true, speed: 126, sprint: 152 },
  sentinel: { label: '暗卫', hp: 2, robe: 'sentinel', minion: true, melee: true, speed: 146, standOff: 23 },
  raider: { label: '伏兵', hp: 2, robe: 'escort', minion: true, melee: true, speed: 174, standOff: 25 },
  marksman: { label: '伏兵', hp: 1, robe: 'escort', minion: true, projectile: 'singleDart', interval: 2.45, first: 0.9, speed: 156, standOff: 91 },
  shade: { label: '影傀', hp: 1, robe: 'shade', minion: true, spirit: true, projectile: 'talisman', interval: 2.5, first: 1.4, speed: 118, standOff: 78 },
  acolyte: { label: '教众', hp: 2, robe: 'acolyte', minion: true, spirit: true, melee: true, speed: 152, standOff: 24 },
};

const PROJECTILES = {
  smoke: { speed: 257, cue: '烟雾减速', spread: [0] },
  dart: { speed: 319, cue: '飞镖绊身', spread: [-0.24, 0, 0.24] },
  singleDart: { speed: 305, cue: '飞镖绊身', spread: [0] },
  talisman: { speed: 172, cue: '青符缠身', spread: [0] },
};

const KEY_DIRECTIONS = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const KEY_CODES = {
  w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', j: 'KeyJ', q: 'KeyQ', e: 'KeyE',
  ' ': 'Space', Shift: 'ShiftLeft', Esc: 'Escape',
};
const DASH_KEYS = new Set(['Space', 'ShiftLeft', 'ShiftRight']);
const SKILL_KEYS = new Set(['KeyJ', 'KeyQ', 'KeyE']);

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const random = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};

function segmentDistance(x, y, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const square = dx * dx + dy * dy;
  const t = square ? clamp(((x - start.x) * dx + (y - start.y) * dy) / square, 0, 1) : 0;
  return Math.hypot(x - start.x - dx * t, y - start.y - dy * t);
}

function openSegment(start, end, padding = 0) {
  return PILLARS.every((p) => segmentDistance(p.x, p.y, start, end) >= p.r + padding);
}

function legalPosition(x, y, r) {
  return x >= FLOOR.left + r && x <= FLOOR.right - r &&
    y >= FLOOR.top + r && y <= FLOOR.bottom - r &&
    PILLARS.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r);
}

function canMove(actor, x, y, neighbors) {
  if (!legalPosition(x, y, actor.r)) return false;
  if (!neighbors) return true;
  return neighbors.every((other) => {
    if (other === actor || !other.hp) return true;
    const clearance = actor.r + other.r;
    const next = Math.hypot(other.x - x, other.y - y);
    return next >= clearance - 1e-7 || next >= distance(actor, other) + 1e-7;
  });
}

function moveActor(actor, dx, dy, neighbors) {
  const moved = { x: 0, y: 0 };
  if (canMove(actor, actor.x + dx, actor.y, neighbors)) {
    actor.x += dx;
    moved.x = dx;
  }
  if (canMove(actor, actor.x, actor.y + dy, neighbors)) {
    actor.y += dy;
    moved.y = dy;
  }
  actor.step += Math.hypot(moved.x, moved.y) * 0.12;
  return moved;
}

// Waypoints sit outside the column bases and are connected only along full-body sight lines.
const WAYPOINTS = [150, 282, 404].flatMap((y) =>
  [112, 225, 330, 430, 530, 635, 748].map((x) => ({ x, y })),
);
const ENTRANCES = {
  north: [
    { x: 401, y: 145 }, { x: 459, y: 145 }, { x: 430, y: 172 },
    { x: 357, y: 145 }, { x: 503, y: 145 }, { x: 379, y: 185 }, { x: 482, y: 185 },
  ],
  left: [179, 278, 390, 140, 228, 330, 348].map((y) => ({ x: 108, y }))
    .concat([152, 240, 305, 377].map((y) => ({ x: 146, y }))),
  right: [185, 282, 388, 142, 228, 334, 410].map((y) => ({ x: 752, y }))
    .concat([152, 240, 305, 377].map((y) => ({ x: 714, y }))),
};
const ROUTES = WAYPOINTS.map((from, i) => WAYPOINTS.flatMap((to, j) =>
  i !== j && openSegment(from, to, 23) ? [{ j, length: distance(from, to) }] : [],
));

function routesFrom(actor) {
  const reached = new Set();
  const costs = WAYPOINTS.map((point) => openSegment(actor, point, actor.r + 3) ? distance(actor, point) : Infinity);
  const first = WAYPOINTS.map((_, index) => index);
  if (costs.every((cost) => cost === Infinity)) {
    WAYPOINTS.forEach((point, index) => {
      if (openSegment(actor, point, actor.r)) costs[index] = distance(actor, point);
    });
  }
  for (let i = 0; i < WAYPOINTS.length; i++) {
    let index = -1;
    for (let j = 0; j < costs.length; j++) {
      if (!reached.has(j) && costs[j] < (index < 0 ? Infinity : costs[index])) index = j;
    }
    if (index < 0) break;
    reached.add(index);
    for (const edge of ROUTES[index]) {
      const cost = costs[index] + edge.length;
      if (cost < costs[edge.j]) {
        costs[edge.j] = cost;
        first[edge.j] = first[index];
      }
    }
  }
  return { reached, costs, first };
}

function escapeWaypoint(enemy, player) {
  const { reached, costs, first } = routesFrom(enemy);
  const playerDistance = distance(enemy, player);
  let bestScore = -Infinity;
  let next = null;
  for (const index of reached) {
    if (costs[index] < 68) continue;
    const goal = WAYPOINTS[index];
    const leg = WAYPOINTS[first[index]];
    const heading = Math.cos(angleTo(enemy, leg) - enemy.facing);
    const approachesPlayer = distance(leg, player) < playerDistance - 20;
    const score = Math.min(distance(goal, player), 300) - costs[index] * 0.32 + heading * 21 -
      (approachesPlayer ? 48 : 0);
    if (score > bestScore) {
      next = leg;
      bestScore = score;
    }
  }
  return next;
}

function pursuitWaypoint(enemy, player) {
  if (openSegment(enemy, player, enemy.r)) return player;
  const { reached, costs, first } = routesFrom(enemy);
  let bestCost = Infinity;
  let next = null;
  for (const index of reached) {
    const goal = WAYPOINTS[index];
    if (costs[index] < 10) continue;
    const leg = WAYPOINTS[first[index]];
    const cost = costs[index] + distance(goal, player) + (openSegment(goal, player, enemy.r) ? 0 : 160);
    if (distance(enemy, leg) >= 7 && cost < bestCost) {
      next = leg;
      bestCost = cost;
    }
  }
  return next;
}

function spawnEnemy(spawn, index) {
  const config = ENEMY_TYPES[spawn.type];
  return {
    ...spawn, index, config, r: config.minion ? 12 : 14,
    hp: config.hp, facing: Math.PI / 2, step: 0, fall: 0,
    target: null, replan: 0, throwIn: (config.first ?? Infinity) + (config.minion ? (index % 3) * 0.22 : 0),
    aim: Math.PI / 2, meleeWait: 0.45, meleeWind: 0, stunned: 0, hurt: 0, kx: 0, ky: 0,
    shield: config.ward === true, shieldIn: 0,
  };
}

function createRound(scenario) {
  return {
    scenario, mode: 'playing', time: scenario.time, clock: 0, victory: 0, hitstop: 0, shake: 0,
    player: {
      x: 430, y: 391, r: 13, vx: 0, vy: 0, facing: -Math.PI / 2, step: 0,
      dash: 0, dashCooldown: 0, dashAngle: 0, dashSamples: 0, slow: 0, hitGrace: 0,
      attackCooldown: 0, chainCooldown: 0, shockCooldown: 0,
    },
    enemies: scenario.enemies.map(spawnEnemy),
    waves: scenario.waves?.map((wave) => ({ ...wave })) ?? [],
    combo: { count: 0, left: 0 }, nextEnemyIndex: scenario.enemies.length, minionsLost: 0,
    sigilIn: SIGIL_INTERVAL, summonIn: SUMMON_INTERVAL,
    attack: null, chain: null, wave: null,
    projectiles: [], sigils: [], smoke: [], sparks: [], trails: [], cue: null, rng: random(1401),
  };
}

function moveVector(keys) {
  const x = Number(keys.has('KeyD') || keys.has('ArrowRight')) -
    Number(keys.has('KeyA') || keys.has('ArrowLeft'));
  const y = Number(keys.has('KeyS') || keys.has('ArrowDown')) -
    Number(keys.has('KeyW') || keys.has('ArrowUp'));
  const size = Math.hypot(x, y) || 1;
  return { x: x / size, y: y / size };
}

function burst(state, x, y, count, color) {
  for (let i = 0; i < count; i++) {
    const a = state.rng() * TAU;
    const speed = 48 + state.rng() * 144;
    const life = 0.23 + state.rng() * 0.25;
    state.sparks.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life, max: life,
      size: 1 + state.rng() * 2.7, color: i % 3 ? color : '#d55640',
    });
  }
  if (state.sparks.length > 250) state.sparks.splice(0, state.sparks.length - 250);
}

function cue(state, actor, title, life = 0.7) {
  state.cue = { x: actor.x, y: actor.y, title, life };
}

function cloud(state, source, hazard = false) {
  state.smoke.push({
    x: source.x, y: source.y, life: 0.78, phase: state.rng() * TAU, hazard, touched: false,
  });
}

function updateEffects(state, dt) {
  state.shake = Math.max(0, state.shake - dt * 17);
  if (state.cue) state.cue.life -= dt;
  for (const enemy of state.enemies) {
    if (!enemy.hp && enemy.config.minion) enemy.fall -= dt;
  }
  state.enemies = state.enemies.filter((enemy) => enemy.hp || !enemy.config.minion || enemy.fall > 0);
  for (const spark of state.sparks) {
    spark.life -= dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= Math.exp(-5 * dt);
    spark.vy *= Math.exp(-5 * dt);
  }
  for (const smoke of state.smoke) smoke.life -= dt;
  for (const trail of state.trails) trail.life -= dt;
  state.sparks = state.sparks.filter((spark) => spark.life > 0);
  state.smoke = state.smoke.filter((smoke) => smoke.life > 0);
  state.trails = state.trails.filter((trail) => trail.life > 0);
  if (state.chain?.fade > 0 && (state.chain.fade -= dt) <= 0) state.chain = null;
  if (state.wave && (state.wave.age += dt) >= 0.46) state.wave = null;
}

function updatePlayer(state, input, dt, play) {
  const p = state.player;
  const move = moveVector(input.keys);
  const walking = move.x || move.y;
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.chainCooldown = Math.max(0, p.chainCooldown - dt);
  p.shockCooldown = Math.max(0, p.shockCooldown - dt);
  p.slow = Math.max(0, p.slow - dt);
  p.hitGrace = Math.max(0, p.hitGrace - dt);

  if (walking && p.dash <= 0) p.facing = Math.atan2(move.y, move.x);
  if (input.dash > 0 && p.dashCooldown <= 0) {
    p.dash = DASH_TIME;
    p.dashCooldown = DASH_COOLDOWN;
    p.dashAngle = p.facing;
    p.dashSamples = 0;
    play('playClick');
    input.dash = 0;
  }
  const nearestEnemyAngle = () => {
    let best = null;
    let bestDist = Infinity;
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) continue;
      const d = distance(p, enemy);
      if (d < bestDist) {
        bestDist = d;
        best = enemy;
      }
    }
    return best ? angleTo(p, best) : null;
  };
  if (input.attack && p.attackCooldown <= 0) {
    const autoAngle = nearestEnemyAngle();
    const angle = autoAngle !== null ? autoAngle : (input.attack.aim ? angleTo(p, input.attack.aim) : p.facing);
    state.attack = { angle, age: 0, targets: new Set(), connected: false, parried: false };
    p.attackCooldown = ATTACK_COOLDOWN;
    p.facing = angle;
    play('playClick');
    input.attack = null;
  }
  if (input.lock && p.chainCooldown <= 0) {
    const autoAngle = nearestEnemyAngle();
    const angle = autoAngle !== null ? autoAngle : (input.lock.aim && distance(p, input.lock.aim) > 1 ? angleTo(p, input.lock.aim) : p.facing);
    state.chain = { x: p.x, y: p.y, origin: { x: p.x, y: p.y }, angle, traveled: 0, fade: 0, target: null };
    p.chainCooldown = CHAIN_COOLDOWN;
    p.facing = angle;
    play('playClick');
    input.lock = null;
  }
  if (input.shock > 0 && p.shockCooldown <= 0) {
    castShock(state, play);
    input.shock = 0;
  }

  if (p.dash > 0) {
    const sampleTime = p.dashSamples * 0.041;
    if (p.dashSamples < 3 && DASH_TIME - p.dash >= sampleTime - 0.0001) {
      state.trails.push({ x: p.x, y: p.y, facing: p.dashAngle, step: p.step, life: 0.21 });
      p.dashSamples++;
    }
    const speed = 523;
    moveActor(p, Math.cos(p.dashAngle) * speed * dt, Math.sin(p.dashAngle) * speed * dt);
    p.dash = Math.max(0, p.dash - dt);
    p.vx = Math.cos(p.dashAngle) * 128;
    p.vy = Math.sin(p.dashAngle) * 128;
  } else {
    const speed = p.slow > 0 ? 92 : 205;
    const mix = 1 - Math.exp(-(walking ? 17 : 22) * dt);
    p.vx += (move.x * speed - p.vx) * mix;
    p.vy += (move.y * speed - p.vy) * mix;
    const moved = moveActor(p, p.vx * dt, p.vy * dt);
    if (!moved.x) p.vx = 0;
    if (!moved.y) p.vy = 0;
  }
  advanceAttack(state, dt);
}

function advanceAttack(state, dt) {
  if (state.attack && (state.attack.age += dt) > ATTACK_TIME) state.attack = null;
}

function applyStun(enemy, duration, angle, force) {
  enemy.stunned = Math.max(enemy.stunned, duration);
  enemy.kx = Math.cos(angle) * force;
  enemy.ky = Math.sin(angle) * force;
  enemy.throwIn = Math.max(enemy.throwIn, TELEGRAPH_TIME + 0.1);
  enemy.target = null;
  enemy.meleeWind = 0;
}

function updateStun(enemy, dt, neighbors) {
  enemy.hurt = Math.max(0, enemy.hurt - dt);
  enemy.stunned = Math.max(0, enemy.stunned - dt);
  if (enemy.stunned <= 0) return false;
  moveActor(enemy, enemy.kx * dt, enemy.ky * dt, enemy.hp ? neighbors : null);
  enemy.kx *= Math.exp(-11 * dt);
  enemy.ky *= Math.exp(-11 * dt);
  return true;
}

function updateMelee(state, enemy, dt, play) {
  const player = state.player;
  const reach = 37;
  if (enemy.meleeWind > 0) {
    enemy.meleeWind -= dt;
    if (enemy.meleeWind <= 0) {
      enemy.meleeWait = 1.25;
      if (distance(enemy, player) <= reach && openSegment(enemy, player)) {
        hinderPlayer(state, '近身受阻', play);
      }
    }
    return true;
  }
  enemy.meleeWait = Math.max(0, enemy.meleeWait - dt);
  if (enemy.meleeWait || distance(enemy, player) > reach || !openSegment(enemy, player)) return false;
  enemy.meleeWind = 0.27;
  enemy.aim = enemy.facing = angleTo(enemy, player);
  return true;
}

function updateEnemy(state, enemy, dt, play) {
  const p = state.player;
  const kind = enemy.config;
  if (kind.ward && !enemy.shield && (enemy.shieldIn -= dt) <= 0) {
    enemy.shield = true;
    cue(state, enemy, '金盾重聚');
  }
  if (updateStun(enemy, dt, state.enemies)) return;
  if (kind.melee && updateMelee(state, enemy, dt, play)) return;

  if (kind.projectile) {
    enemy.throwIn -= dt;
    if (enemy.throwIn <= TELEGRAPH_TIME) {
      if (enemy.throwIn > 0.16) enemy.aim = enemy.facing = angleTo(enemy, p);
      if (enemy.throwIn <= 0) {
        for (const spread of PROJECTILES[kind.projectile].spread) {
          const angle = enemy.aim + spread;
          state.projectiles.push({
            x: enemy.x + Math.cos(angle) * 15, y: enemy.y + Math.sin(angle) * 15,
            angle, kind: kind.projectile, source: enemy, returned: false, life: 3,
          });
        }
        enemy.throwIn = kind.interval;
      }
      return;
    }
  }

  const playerDistance = distance(enemy, p);
  if (kind.standOff && playerDistance <= kind.standOff && openSegment(enemy, p, enemy.r)) {
    enemy.facing = angleTo(enemy, p);
    return;
  }
  enemy.replan -= dt;
  if (!enemy.target || enemy.replan <= 0 || distance(enemy, enemy.target) < 9) {
    enemy.target = kind.standOff ? pursuitWaypoint(enemy, p) : escapeWaypoint(enemy, p);
    enemy.replan = 0.26;
  }
  if (!enemy.target) return;
  const speed = kind.sprint && playerDistance < 135 ? kind.sprint : kind.speed;
  const heading = angleTo(enemy, enemy.target);
  enemy.facing = heading;
  const step = speed * dt;
  const moved = moveActor(enemy, Math.cos(heading) * step, Math.sin(heading) * step, state.enemies);
  if (Math.hypot(moved.x, moved.y) > step * 0.24) return;

  // Try a short sidestep when another body occupies the route, then keep pursuing the waypoint.
  const side = enemy.index % 2 ? 1 : -1;
  for (const turn of [side, -side]) {
    const angle = heading + turn * 1.28;
    const x = Math.cos(angle) * step * 0.74;
    const y = Math.sin(angle) * step * 0.74;
    if (!canMove(enemy, enemy.x + x, enemy.y + y, state.enemies)) continue;
    enemy.facing = angle;
    moveActor(enemy, x, y, state.enemies);
    return;
  }
}

function separateEnemies(enemies, dt) {
  for (let i = 0; i < enemies.length; i++) {
    const a = enemies[i];
    if (!a.hp) continue;
    for (let j = i + 1; j < enemies.length; j++) {
      const b = enemies[j];
      if (!b.hp) continue;
      const gap = distance(a, b);
      const overlap = a.r + b.r + 5 - gap;
      if (overlap <= 0) continue;
      const angle = gap > 0.01 ? angleTo(a, b) : 0;
      const correction = Math.min(overlap / 2, 104 * dt);
      const x = Math.cos(angle) * correction;
      const y = Math.sin(angle) * correction;
      moveActor(a, -x, -y, enemies);
      moveActor(b, x, y, enemies);
    }
  }
}

function inAttackArc(player, attack, target, reach, spread) {
  return distance(player, target) <= reach &&
    Math.abs(wrapAngle(angleTo(player, target) - attack.angle)) <= spread &&
    openSegment(player, target);
}

function registerCombo(state) {
  state.combo.count++;
  state.combo.left = COMBO_WINDOW;
}

function defeatMinion(state, enemy, rewarded = true) {
  enemy.hp = 0;
  enemy.fall = enemy.config.spirit ? 0 : 0.46;
  enemy.meleeWind = 0;
  if (enemy.config.spirit) cloud(state, enemy);
  burst(state, enemy.x, enemy.y - 9, 14, enemy.config.spirit ? '#90ccc0' : '#efbf85');
  if (!rewarded) return;
  state.minionsLost++;
  const player = state.player;
  player.dashCooldown *= 1 - DEFEAT_REFUND;
  player.chainCooldown *= 1 - DEFEAT_REFUND;
  player.shockCooldown *= 1 - DEFEAT_REFUND;
}

function countMinions(state) {
  return state.enemies.filter((enemy) => enemy.hp && enemy.config.minion).length;
}

function spawnReinforcements(state, wave) {
  const open = (point) => legalPosition(point.x, point.y, 12) && distance(state.player, point) >= 48 &&
    state.enemies.every((enemy) => !enemy.hp || distance(enemy, point) >= 34);
  let arrival = null;
  let spawned = 0;
  for (const type of wave.types) {
    const point = ENTRANCES[wave.entry].find(open);
    if (!point) break;
    const enemy = spawnEnemy({ ...point, type }, state.nextEnemyIndex++);
    spawned++;
    state.enemies.push(enemy);
    if (enemy.config.spirit) cloud(state, enemy);
    burst(state, point.x, point.y, 8, enemy.config.spirit ? '#9ac5b0' : '#e5aa75');
    arrival ??= point;
  }
  if (arrival) cue(state, arrival, wave.title);
  wave.types = wave.types.slice(spawned);
  return wave.types.length === 0;
}

function updateReinforcements(state, dt) {
  // An occupied entrance defers the remaining reinforcements to the same side.
  for (const wave of state.waves) {
    wave.delay -= dt;
    if (wave.delay <= 0 && spawnReinforcements(state, wave)) wave.done = true;
  }
  state.waves = state.waves.filter((wave) => !wave.done);
}

function checkVictory(state) {
  // The first two pursuits finish once the tagged leaders and their reinforcements are secured.
  if (state.enemies.some((enemy) => enemy.hp && !enemy.config.minion)) return;
  if (state.scenario.id === 'xuande') {
    for (const enemy of state.enemies) {
      if (enemy.hp && enemy.config.minion) defeatMinion(state, enemy, false);
    }
  } else if (countMinions(state) || state.waves.length) return;
  state.mode = 'victory';
  state.projectiles.length = 0;
  state.sigils.length = 0;
  state.victory = 0;
}

function applyStrike(state, enemy) {
  state.attack.targets.add(enemy);
  state.attack.connected = true;
  if (enemy.shield) {
    cue(state, enemy, '护盾格挡！用 Q 飞锁或 E 震荡破盾', 1.55);
    burst(state, enemy.x, enemy.y - 16, 12, '#ffe1a0');
    return false;
  }
  registerCombo(state);
  const aim = angleTo(state.player, enemy);
  if (enemy.config.minion) {
    defeatMinion(state, enemy);
  } else {
    enemy.hp--;
    enemy.hurt = 0.43;
    applyStun(enemy, 0.24, aim, 262);
    if (enemy.type === 'lu' && enemy.hp) {
      state.waves.push({ delay: 0.31, entry: 'north', types: ['sentinel', 'sentinel'], title: '殿门暗卫增援' });
    }
    cue(state, enemy, enemy.hp ? '擒拿命中' : '擒获' + enemy.config.label);
  }
  burst(state, enemy.x, enemy.y - 10, enemy.config.minion ? 10 : 19, '#f1be73');
  return true;
}

function strikeArc(state, play) {
  const attack = state.attack;
  if (!attack || attack.age < 0.033 || attack.age > 0.175) return;
  let hits = 0;
  let blocked = false;
  for (const enemy of state.enemies) {
    if (!enemy.hp || attack.targets.has(enemy) || (!enemy.shield && enemy.hurt > 0.03)) continue;
    if (!inAttackArc(state.player, attack, enemy, ATTACK_REACH + enemy.r, ATTACK_SPREAD)) continue;
    if (applyStrike(state, enemy)) hits++;
    else blocked = true;
  }
  if (!hits) {
    if (blocked) play('playShaken');
    return;
  }
  checkVictory(state);
  const final = state.mode === 'victory';
  state.hitstop = HITSTOP;
  state.shake = final ? 4.7 : Math.min(4.6, 3.2 + hits * 0.37);
  play('playGavel', final);
}

function applySkillStun(state, enemy, duration, direction, force) {
  if (enemy.shield) {
    enemy.shield = false;
    enemy.shieldIn = SHIELD_RECOVERY;
    duration = 2.2;
    cue(state, enemy, '金盾已破', 1.05);
    burst(state, enemy.x, enemy.y - 13, 24, '#ffe4a4');
  }
  if (enemy.type === 'priest') state.sigilIn = Math.max(state.sigilIn, 0.6);
  applyStun(enemy, duration, direction, force);
}

function updateChain(state, dt, play) {
  const chain = state.chain;
  if (!chain || chain.fade) return;
  const length = Math.min(915 * dt, CHAIN_RANGE - chain.traveled);
  const target = {
    x: chain.x + Math.cos(chain.angle) * length,
    y: chain.y + Math.sin(chain.angle) * length,
  };
  if (!legalPosition(target.x, target.y, 3) || !openSegment(chain, target, 3)) {
    chain.fade = 0.22;
    burst(state, chain.x, chain.y - 7, 8, '#d2a06d');
    return;
  }
  Object.assign(chain, target);
  chain.traveled += length;
  const enemy = state.enemies
    .filter((candidate) => candidate.hp && distance(chain, candidate) <= candidate.r + 5 && openSegment(chain, candidate))
    .sort((a, b) => distance(chain, a) - distance(chain, b))[0];
  if (enemy) {
    const shielded = enemy.shield;
    chain.target = enemy;
    chain.fade = 0.42;
    const pull = clamp((distance(enemy, state.player) - 27) * 12, 0, 535);
    applySkillStun(state, enemy, 1.8, angleTo(enemy, state.player), pull);
    registerCombo(state);
    if (!shielded) cue(state, enemy, '飞锁定身');
    burst(state, enemy.x, enemy.y - 11, 12, '#e9c38b');
    play('playDiscover');
  } else if (chain.traveled >= CHAIN_RANGE) {
    chain.fade = 0.22;
  }
}

function castShock(state, play) {
  const p = state.player;
  p.shockCooldown = SHOCK_COOLDOWN;
  state.wave = { x: p.x, y: p.y, age: 0 };
  state.shake = Math.max(state.shake, 3.2);
  cue(state, p, '绣春震荡');
  function inWave(entity) {
    return distance(p, entity) <= SHOCK_RADIUS;
  }
  state.projectiles = state.projectiles.filter((shot) => {
    if (shot.returned || !inWave(shot)) return true;
    burst(state, shot.x, shot.y, 6, '#eab98c');
    return false;
  });
  state.sigils = state.sigils.filter((sigil) => {
    if (!inWave(sigil)) return true;
    burst(state, sigil.x, sigil.y, 12, '#eab98c');
    return false;
  });
  state.smoke = state.smoke.filter((patch) => !patch.hazard || !inWave(patch));
  for (const enemy of state.enemies) {
    if (!enemy.hp || !inWave(enemy)) continue;
    registerCombo(state);
    if (enemy.config.minion) defeatMinion(state, enemy);
    else {
      applySkillStun(state, enemy, 0.42, distance(p, enemy) < 0.01 ? p.facing : angleTo(p, enemy), 378);
      burst(state, enemy.x, enemy.y - 12, 14, '#f6bf85');
    }
  }
  checkVictory(state);
  play('playGavel', state.mode === 'victory');
}

function hinderPlayer(state, title, play) {
  const player = state.player;
  if (player.dash > 0 || player.hitGrace > 0) return;
  player.slow = PLAYER_SLOW;
  player.hitGrace = 0.73;
  state.shake = Math.max(state.shake, 3.05);
  cue(state, player, title);
  play('playShaken');
}

function updateProjectiles(state, dt, play) {
  const p = state.player;
  const attack = state.attack;
  const parry = attack && attack.age <= 0.155;
  for (const shot of state.projectiles) {
    shot.life -= dt;
    const target = shot.source;
    if (shot.returned) {
      if (!target.hp) {
        shot.life = 0;
        continue;
      }
      shot.angle += clamp(wrapAngle(angleTo(shot, target) - shot.angle), -14 * dt, 14 * dt);
    }
    const speed = shot.returned ? 418 : PROJECTILES[shot.kind].speed;
    shot.x += Math.cos(shot.angle) * speed * dt;
    shot.y += Math.sin(shot.angle) * speed * dt;

    if (shot.returned) {
      if (distance(shot, target) > target.r + 9) continue;
      shot.life = 0;
      target.hurt = Math.max(target.hurt, 0.19);
      applyStun(target, 1.3, shot.angle, 145);
      registerCombo(state);
      target.throwIn = target.config.interval;
      state.shake = 2.8;
      cue(state, target, target.config.label + '失衡');
      burst(state, target.x, target.y - 11, 17, '#f6ce86');
      play('playDiscover');
      continue;
    }

    if (parry && inAttackArc(p, attack, shot, PARRY_REACH, 1.13)) {
      shot.returned = true;
      shot.life = 2.1;
      shot.angle = angleTo(shot, target);
      if (!attack.parried) {
        state.shake = 2.1;
        cue(state, p, '格挡弹反');
        play('playDiscover');
      }
      attack.parried = true;
      burst(state, shot.x, shot.y, 12, '#ffe1a0');
      continue;
    }

    const hitsPlayer = p.dash <= 0 && distance(shot, p) <= p.r + 8;
    if (hitsPlayer || !legalPosition(shot.x, shot.y, 3)) {
      shot.life = 0;
      if (shot.kind === 'smoke') {
        cloud(state, shot, true);
        state.smoke.at(-1).touched = hitsPlayer;
      }
      burst(state, shot.x, shot.y, 7, shot.kind === 'talisman' ? '#8bc3b7' : '#cd6c53');
      if (hitsPlayer) hinderPlayer(state, PROJECTILES[shot.kind].cue, play);
    }
  }
  state.projectiles = state.projectiles.filter((shot) => shot.life > 0);
  if (p.dash > 0) return;
  for (const patch of state.smoke) {
    if (patch.hazard && !patch.touched && distance(patch, p) <= 29) {
      patch.touched = true;
      hinderPlayer(state, PROJECTILES.smoke.cue, play);
    }
  }
}

function updateFormation(state, dt, play) {
  const [leader] = state.enemies;
  const player = state.player;
  state.sigilIn -= dt;
  state.summonIn -= dt;
  if (leader.stunned <= 0) {
    if (state.sigilIn <= 0) {
      state.sigilIn = SIGIL_INTERVAL;
      state.sigils.push({ x: player.x, y: player.y, warning: 1, flash: 0.38 });
    }
    if (state.summonIn <= 0) {
      state.summonIn = SUMMON_INTERVAL;
      const ready = Math.min(SHADE_BATCH_SIZE, SHADE_CAPACITY - countMinions(state));
      if (ready > 0 && state.minionsLost && !state.waves.length) {
        state.waves.push({
          delay: 0, entry: 'north', types: ['shade', 'acolyte', 'shade'].slice(0, ready), title: '影阵补员',
        });
        state.minionsLost = 0;
      }
    }
  }

  for (const sigil of state.sigils) {
    if (sigil.warning > 0 && (sigil.warning -= dt) <= 0) {
      const hits = player.dash <= 0 && distance(sigil, player) <= SIGIL_RADIUS;
      if (hits) hinderPlayer(state, '符阵缚足', play);
      burst(state, sigil.x, sigil.y, 18, '#eaa675');
    }
    if (sigil.warning <= 0) sigil.flash -= dt;
  }
  state.sigils = state.sigils.filter((sigil) => sigil.flash > 0);
}

function updateRound(state, input, dt, play) {
  state.clock += dt;
  if (state.combo.left > 0 && (state.combo.left -= dt) <= 0) {
    state.combo.count = 0;
    state.combo.left = 0;
  }
  if (state.mode === 'victory') {
    state.victory += dt;
  } else {
    state.time -= dt;
    if (state.time < 1e-6) {
      state.time = 0;
      state.mode = 'timeout';
      return;
    }
  }
  if (state.hitstop > 0) {
    const frozen = Math.min(dt, state.hitstop);
    state.hitstop -= frozen;
    dt -= frozen;
    if (!dt) return;
  }
  updateEffects(state, dt);
  if (state.mode === 'victory') {
    for (const enemy of state.enemies) {
      if (!enemy.config.minion) updateStun(enemy, dt);
    }
    advanceAttack(state, dt);
    return;
  }

  updatePlayer(state, input, dt, play);
  if (state.mode !== 'playing') return;
  input.dash = Math.max(0, input.dash - dt);
  input.shock = Math.max(0, input.shock - dt);
  if (input.attack && (input.attack.ttl -= dt) <= 0) input.attack = null;
  if (input.lock && (input.lock.ttl -= dt) <= 0) input.lock = null;
  updateChain(state, dt, play);
  for (const enemy of state.enemies) {
    if (enemy.hp) updateEnemy(state, enemy, dt, play);
    else if (!enemy.config.minion) updateStun(enemy, dt);
  }
  separateEnemies(state.enemies, dt);
  if (state.scenario.id === 'xuande') updateFormation(state, dt, play);
  updateReinforcements(state, dt);
  updateProjectiles(state, dt, play);
  strikeArc(state, play);
}

const SERIF = 'KaiTi, STKaiti, "Songti SC", SimSun, serif';
const SANS = '"Microsoft YaHei", "PingFang SC", sans-serif';

function box(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function oval(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

function stroke(ctx, points, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function shape(ctx, points, fill, outline) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function type(ctx, text, x, y, color, font, align = 'center') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function ramp(ctx, x1, y1, x2, y2, stops) {
  const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
}

function pool(ctx, x, y, rx, ry, stops) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  oval(ctx, 0, 0, 1, 1, gradient);
  ctx.restore();
}

function paintFloor(ctx) {
  const rng = random(72831);
  const woods = ['#43292e', '#38262e', '#492d32', '#3d262b', '#473134', '#452a31'];
  box(ctx, 0, 0, WIDTH, HEIGHT, '#291c24');
  box(ctx, 46, 112, 768, 325, '#3d2930');

  ctx.save();
  ctx.beginPath();
  ctx.rect(46, 112, 768, 325);
  ctx.clip();
  for (let row = 0; row < 14; row++) {
    const y = 111 + row * 25;
    for (let x = 46 - row % 3 * 55; x < 814;) {
      const width = 128 + Math.floor(rng() * 108);
      box(ctx, x, y, width - 1, 24, woods[Math.floor(rng() * woods.length)]);
      stroke(ctx, [[x, y + 0.5], [x + width, y + 0.5]], '#201620');
      stroke(ctx, [[x, y + 1.5], [x + width, y + 1.5]], '#ffbc7a1e');
      for (let i = 0; i < 13; i++) {
        const sx = x + 3 + rng() * 16;
        const sy = y + 3 + rng() * 19;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(sx + width * 0.2, sy - 3 * rng(), x + width * 0.64, sy + 4 * rng(), x + width - 5, sy - rng() * 2);
        ctx.strokeStyle = i % 3 ? '#160c1837' : '#ffd08d22';
        ctx.lineWidth = 0.45 + rng() * 0.45;
        ctx.stroke();
      }
      if (rng() > 0.36) {
        const kx = x + 31 + rng() * (width - 64);
        const ky = y + 7 + rng() * 10;
        oval(ctx, kx, ky, 9, 1.4, '#291b2277');
        oval(ctx, kx + 1, ky + 1, 15, 2.8, '#d689641b');
        oval(ctx, kx, ky, 3, 1.1, '#1c121e99');
      }
      x += width;
    }
  }

  box(ctx, 46, 112, 768, 325, ramp(ctx, 0, 112, 0, 437, [
    [0, '#160f1d99'], [0.19, '#25192912'], [0.58, '#170e2615'], [1, '#150d1e8c'],
  ]));
  shape(ctx, [[377, 113], [483, 113], [548, 260], [312, 260]],
    ramp(ctx, 0, 113, 0, 260, [[0, '#acbed534'], [1, '#7e809c00']]));
  pool(ctx, 430, 119, 160, 132, [[0, '#9ab1d231'], [0.54, '#8c9bb418'], [1, '#8c9bb400']]);
  for (const x of [127, 733]) {
    for (const y of [197, 347]) {
      pool(ctx, x, y, 128, 94, [[0, '#ffc1734c'], [0.28, '#e8a05236'], [0.64, '#b778491c'], [1, '#aa724900']]);
      pool(ctx, x, y, 57, 37, [[0, '#ffd4981b'], [1, '#ffd49800']]);
    }
  }

  ctx.lineWidth = 1;
  ctx.strokeStyle = '#ae794c65';
  ctx.strokeRect(75.5, 123.5, 709, 300);
  ctx.strokeStyle = '#d6ac6a2c';
  ctx.strokeRect(80.5, 128.5, 699, 290);
  for (const x of [82, 778]) {
    const dir = x === 82 ? 1 : -1;
    for (const y of [133, 414]) {
      const v = y < 200 ? 1 : -1;
      stroke(ctx, [[x, y + 23 * v], [x, y], [x + 27 * dir, y], [x + 27 * dir, y + 8 * v],
        [x + 10 * dir, y + 8 * v], [x + 10 * dir, y + 17 * v], [x + 20 * dir, y + 17 * v]], '#d4a06276');
    }
  }
  for (const p of PILLARS) {
    pool(ctx, p.x + 9, p.y + 3, 53, 25, [[0, '#1a121bb5'], [0.56, '#1e131e82'], [1, '#1b142100']]);
    ctx.strokeStyle = '#d59d6951';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 26, 13, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  for (const [x, width] of [[27, 46], [787, 46]]) {
    box(ctx, x, 63, width, 374, ramp(ctx, x, 0, x + width, 0,
      [[0, '#221723'], [0.49, '#3e2730'], [0.91, '#352129'], [1, '#251923']]));
    box(ctx, x + 4, 63, 1, 372, '#b37d4d4b');
    box(ctx, x + width - 6, 63, 2, 372, '#130e19');
  }
}

function paintGate(ctx) {
  box(ctx, 73, 61, 714, 58, ramp(ctx, 0, 61, 0, 119,
    [[0, '#39242d'], [0.78, '#2e2027'], [1, '#231821']]));
  for (const x of [90, 160, 230, 300, 490, 560, 630, 700]) {
    ctx.strokeStyle = '#92604265';
    ctx.strokeRect(x + 0.5, 75.5, 60, 27);
    ctx.strokeStyle = '#b88a561f';
    ctx.strokeRect(x + 4.5, 79.5, 52, 19);
    stroke(ctx, [[x + 13, 96], [x + 21, 89], [x + 30, 96], [x + 39, 89], [x + 47, 96]], '#93674455');
  }
  box(ctx, 73, 114, 714, 4, '#7d5145');
  box(ctx, 73, 117, 714, 2, '#a16e4f75');

  shape(ctx, [[345, 69], [515, 69], [538, 119], [322, 119]], '#291f28', '#ab774b');
  box(ctx, 356, 76, 148, 45, ramp(ctx, 0, 78, 0, 121, [[0, '#303242'], [0.6, '#43506a'], [1, '#64798a']]));
  shape(ctx, [[356, 116], [374, 103], [394, 108], [415, 98], [452, 113], [478, 100], [504, 111], [504, 122], [356, 122]],
    '#303447');
  oval(ctx, 455, 99, 7.5, 7.5, '#c9d1c5');
  for (const x of [345, 503]) {
    box(ctx, x, 72, 12, 50, ramp(ctx, x, 0, x + 12, 0, [[0, '#51272d'], [0.4, '#925044'], [1, '#4b2930']]));
    box(ctx, x + 2, 75, 1, 44, '#c19158');
    box(ctx, x - 2, 116, 16, 4, '#ae7b4a');
  }
  shape(ctx, [[334, 68], [526, 68], [518, 73], [342, 73]], '#834b38', '#c29359');
  box(ctx, 392, 68, 76, 21, '#25191f');
  ctx.strokeStyle = '#b98b51';
  ctx.strokeRect(392.5, 68.5, 75, 20);
  type(ctx, '观 星 台', 430, 79, '#ebc98a', 'bold 12px ' + SERIF);
  shape(ctx, [[350, 121], [510, 121], [523, 128], [337, 128]], '#747078', '#a99a81');
  stroke(ctx, [[341, 131], [519, 131]], '#c2b39946');
}

function paintLantern(ctx, x, y) {
  pool(ctx, x, y + 1, 30, 33, [[0, '#ffba6577'], [1, '#ffba6500']]);
  stroke(ctx, [[x, y - 24], [x, y - 8]], '#9d6947', 1.4);
  oval(ctx, x, y, 9, 11, ramp(ctx, x - 9, y, x + 9, y, [[0, '#ba593a'], [0.53, '#fbc276'], [1, '#a24533']]));
  for (const dx of [-5, 5]) {
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.quadraticCurveTo(x + dx * 1.9, y, x, y + 10);
    ctx.strokeStyle = '#8c4037a6';
    ctx.stroke();
  }
  box(ctx, x - 5, y - 11, 10, 2, '#d8a05d');
  box(ctx, x - 5, y + 8, 10, 2, '#d8a05d');
  stroke(ctx, [[x, y + 10], [x, y + 16]], '#e28752', 1.2);
  shape(ctx, [[x - 1, y + 14], [x + 1, y + 14], [x + 2, y + 19], [x - 2, y + 19]], '#b84d3e');
}

function createBackdrop(doc) {
  const canvas = doc.createElement('canvas');
  canvas.width = WIDTH * 2;
  canvas.height = HEIGHT * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  paintFloor(ctx);
  paintGate(ctx);
  for (const x of [60, 800]) {
    paintLantern(ctx, x, 183);
    paintLantern(ctx, x, 333);
  }
  const dust = random(82);
  for (let i = 0; i < 1150; i++) {
    box(ctx, 75 + dust() * 710, 132 + dust() * 290, 1 + dust() * 1.3, 0.6, i % 3 ? '#edbc8a11' : '#190f1a32');
  }
  return canvas;
}

function paintPillar(ctx, p) {
  const { x, y } = p;
  oval(ctx, x, y + 3, 23, 10, '#271c25');
  oval(ctx, x, y, 22, 8, '#7d6158');
  oval(ctx, x, y - 2, 19, 6, '#b48d65');
  const lacquer = ramp(ctx, x - 15, 0, x + 15, 0, [
    [0, '#542531'], [0.24, '#9f4941'], [0.4, '#bd6551'], [0.72, '#8c3838'], [1, '#4e252e'],
  ]);
  box(ctx, x - 15, y - 66, 30, 61, lacquer);
  oval(ctx, x, y - 6, 15, 5, lacquer);
  oval(ctx, x, y - 66, 15, 5, '#ba6a51');
  for (const dx of [-9, -6, 7, 11]) {
    stroke(ctx, [[x + dx, y - 59], [x + dx, y - 14]], dx < 0 ? '#efad763f' : '#44212c68');
  }
  for (const offset of [-63, -52, -12, -7]) {
    box(ctx, x - 16, y + offset, 32, 2, ramp(ctx, x - 16, 0, x + 16, 0,
      [[0, '#77503a'], [0.34, '#ecbc76'], [1, '#86603d']]));
  }
  for (const offset of [-43, -30]) {
    shape(ctx, [[x, y + offset - 5], [x + 4, y + offset], [x, y + offset + 5], [x - 4, y + offset]],
      '#672d35', '#d7a261');
  }
  ctx.strokeStyle = '#c19154';
  ctx.beginPath();
  ctx.ellipse(x, y - 67, 14, 4, 0, 0, TAU);
  ctx.stroke();
}

const ROBES = {
  guard: { shade: '#682330', light: '#cb5848', edge: '#f2ac64', collar: '#f4c27a', belt: '#342230', hat: '#29222a' },
  boss: { shade: '#263f46', light: '#5a8384', edge: '#9ab2a0', collar: '#d8d9b9', belt: '#33323b', hat: '#28252e' },
  archivist: { shade: '#3c2c4b', light: '#835d86', edge: '#bc9fbe', collar: '#e3c8ac', belt: '#342733', hat: '#27212c' },
  escort: { shade: '#251e27', light: '#67353e', edge: '#cb7466', collar: '#cb9d86', belt: '#26202a', hat: '#262028' },
  priest: { shade: '#51413a', light: '#b99a6a', edge: '#edcb8c', collar: '#f4dbb0', belt: '#62454a', hat: '#553d3e' },
  sentinel: { shade: '#382735', light: '#795166', edge: '#c49394', collar: '#e0b59b', belt: '#34243a', hat: '#292431' },
  acolyte: { shade: '#203935', light: '#597951', edge: '#b0be91', collar: '#c9cf9a', belt: '#273c34', hat: '#2c4944' },
  shade: { shade: '#193d41', light: '#517d70', edge: '#9cc4a3', collar: '#b9dab5', belt: '#274448', hat: '#2a4750' },
  ghost: { shade: '#936440', light: '#f4ce88', edge: '#ffe4ab', collar: '#ffe9bd', belt: '#b57c4a', hat: '#a57952' },
};

function paintActor(ctx, actor, kind, clock) {
  const { x, y, facing, step } = actor;
  const colors = ROBES[kind];
  const stride = Math.sin(step) * 2.8;
  const side = Math.cos(facing);
  const up = Math.sin(facing) < -0.35;
  ctx.save();
  ctx.translate(x, y);
  if (kind !== 'ghost') {
    oval(ctx, 0, 1, 19, 7, '#1b131db5');
    if (kind === 'guard') {
      ctx.beginPath();
      ctx.ellipse(0, 1, 18, 8, 0, 0, TAU);
      ctx.strokeStyle = '#eac17d9e';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.rotate(side * 0.12);
  oval(ctx, -6, -1 + stride, 4.1, 6, '#241c27');
  oval(ctx, 6, -1 - stride, 4.1, 6, '#281f2a');
  const fabric = ramp(ctx, -15, -25, 16, -4, [[0, colors.shade], [0.48, colors.light], [1, colors.shade]]);
  shape(ctx, [[-6, -37], [-14, -33], [-19, -19], [-12, -16], [-14, -6], [-4, -3], [5, -6],
    [15, -4], [12, -17], [18, -19], [14, -33], [6, -37]], fabric, colors.edge);
  stroke(ctx, [[-13, -29], [-15, -21], [-12, -17]], colors.edge);
  stroke(ctx, [[13, -29], [15, -21], [12, -17]], colors.edge);
  shape(ctx, [[-8, -34], [0, -28], [7, -34], [6, -30], [-2, -24], [-5, -27]], colors.collar);
  if (kind === 'guard' || kind === 'ghost') {
    shape(ctx, [[-10, -16], [-5, -13], [1, -18], [7, -17], [11, -12], [4, -13], [-1, -10],
      [-7, -11]], '#e8b267', '#f7c781');
    stroke(ctx, [[-6, -12], [-10, -9], [-9, -6]], colors.edge);
  } else {
    shape(ctx, [[-6, -18], [6, -18], [6, -9], [-6, -9]], '#b7ab7c', '#e0bf7c');
    stroke(ctx, [[-4, -11], [0, -15], [4, -11]], '#476368', 1.2);
  }
  shape(ctx, [[-11, -22], [10, -22], [11, -19], [-11, -19]], colors.belt);
  box(ctx, -2, -22, 4, 3, colors.collar);
  oval(ctx, side * 2, -37, 7.5, 9, up ? '#49303a' : '#d6a47b');
  if (!up) oval(ctx, side * 3, -36, 5.3, 3.7, '#e9b98e');
  const official = kind === 'boss' || kind === 'archivist';
  oval(ctx, side * 2, -43, official ? 12 : 10.5, 5.1, colors.hat);
  if (official) {
    stroke(ctx, [[-22, -41], [-15, -45], [-6, -44]], '#37333c', 2.7);
    stroke(ctx, [[6, -44], [15, -45], [22, -41]], '#37333c', 2.7);
  } else if (kind === 'priest' || kind === 'shade' || kind === 'acolyte') {
    shape(ctx, [[-11, -41], [-9, -49], [0, -54], [9, -49], [11, -41]], colors.hat, colors.edge);
    stroke(ctx, [[-7, -45], [0, -49], [7, -45]], colors.collar, 1.3);
  } else {
    shape(ctx, [[-9, -42], [-7, -51], [5, -52], [10, -43]], colors.hat, colors.edge);
    stroke(ctx, [[-1, -51], [3, -55], [7, -57]], '#bd5344', 1.7);
  }
  if (actor.hurt > 0.09 && Math.sin(actor.hurt * 39) > 0) oval(ctx, 0, -24, 15, 23, '#ffba7558');
  if (actor.stunned > 0.3) {
    for (let i = 0; i < 3; i++) {
      const angle = clock * 4 + i * TAU / 3;
      const sx = Math.cos(angle) * 15;
      const sy = -52 + Math.sin(angle) * 5;
      shape(ctx, [[sx, sy - 3], [sx + 2, sy], [sx, sy + 3], [sx - 2, sy]], '#f3cb82');
    }
  }
  ctx.restore();
}

function segments(ctx, x, y, width, height, hp, maxHp, lit) {
  const gap = width > 70 ? 5 : 3;
  const size = (width - gap * (maxHp - 1)) / maxHp;
  for (let i = 0; i < maxHp; i++) {
    const left = x + (size + gap) * i;
    const outline = i < hp ? '#e6af73' : '#78564c';
    shape(ctx, [[left + 2, y], [left + size, y], [left + size - 2, y + height], [left, y + height]],
      i < hp ? lit : '#35242d', outline);
  }
}

function paintTelegraph(ctx, enemy) {
  if (enemy.meleeWind > 0) {
    const progress = 1 - enemy.meleeWind / 0.27;
    ctx.save();
    ctx.translate(enemy.x, enemy.y - 4);
    ctx.rotate(enemy.aim);
    ctx.globalAlpha = 0.42 + progress * 0.55;
    ctx.beginPath();
    ctx.arc(0, 0, 34, -0.52, 0.52);
    ctx.strokeStyle = '#ff9a75';
    ctx.lineWidth = 2;
    ctx.stroke();
    stroke(ctx, [[28, -5], [36, 0], [28, 5]], '#f6bf92');
    ctx.restore();
    return;
  }
  if (enemy.throwIn > TELEGRAPH_TIME || enemy.stunned > 0) return;
  const { x, y, aim } = enemy;
  const progress = 1 - enemy.throwIn / TELEGRAPH_TIME;
  const fan = PROJECTILES[enemy.config.projectile].spread;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.54 + progress * 0.46;
  for (const spread of fan) {
    ctx.save();
    ctx.rotate(aim + spread);
    shape(ctx, [[12, -4], [79, -7], [91, 0], [79, 7], [12, 4]],
      ramp(ctx, 12, 0, 91, 0, [[0, '#d95a411e'], [1, '#ee735d85']]));
    ctx.setLineDash([5, 5]);
    stroke(ctx, [[15, 0], [84, 0]], '#ffae8a', 1.4);
    ctx.setLineDash([]);
    stroke(ctx, [[77, -7], [89, 0], [77, 7]], '#ffc19b', 1.7);
    ctx.restore();
  }
  ctx.restore();
}

function paintSmoke(ctx, cloud) {
  const progress = 1 - cloud.life / 0.78;
  const size = 11 + progress * 29;
  ctx.save();
  ctx.globalAlpha = Math.pow(1 - progress, 1.4);
  const hue = cloud.hazard
    ? [[0, '#aa635a86'], [0.6, '#8a56726e'], [1, '#68415c00']]
    : [[0, '#81ac9a7a'], [0.6, '#527c797a'], [1, '#38565900']];
  pool(ctx, cloud.x, cloud.y, size * 1.25, size * 0.86, hue);
  for (let i = 0; i < 4; i++) {
    const angle = cloud.phase + i * TAU / 4;
    const tint = cloud.hazard ? (i % 2 ? '#a5626963' : '#b56f6668') : '#83b19d63';
    oval(ctx, cloud.x + Math.cos(angle) * size * 0.52, cloud.y + Math.sin(angle) * size * 0.37,
      size * 0.47, size * 0.3, tint);
  }
  ctx.restore();
}

function paintProjectile(ctx, shot) {
  ctx.save();
  ctx.translate(shot.x, shot.y - (shot.returned ? 15 : 4));
  ctx.rotate(shot.angle);
  const bright = shot.returned ? '#ffde93' : shot.kind === 'talisman' ? '#a0d7c2' : '#ff8c73';
  const trail = ramp(ctx, -42, 0, 4, 0,
    [[0, '#ec534400'], [0.56, shot.returned ? '#ddac565e' : '#d3504e8d'], [1, bright]]);
  shape(ctx, [[-43, 0], [-10, -5], [5, -5], [9, 0], [5, 5], [-10, 5]], trail);
  if (shot.kind === 'dart' || shot.kind === 'singleDart') {
    shape(ctx, [[10, 0], [3, 2], [2, 7], [-2, 3], [-8, 0], [-2, -3], [2, -7], [3, -2]],
      '#697176', bright);
    stroke(ctx, [[-4, 0], [7, 0]], '#ffe0bb', 1.2);
  } else if (shot.kind === 'talisman') {
    shape(ctx, [[-7, -4], [7, -5], [9, 4], [-8, 5]], '#719b88', bright);
    stroke(ctx, [[-3, -2], [4, -2], [4, 1], [-2, 1], [2, 3]], '#e9d5a0');
  } else {
    oval(ctx, 0, 0, 6.5, 5.2, shot.returned ? '#935d3b' : '#783444');
    stroke(ctx, [[-3.5, -4.6], [-3.5, 4.9], [2.4, 4.7], [2.4, -4.4]], bright);
    oval(ctx, 5, -1, 2.4, 2.4, '#fff1c2');
  }
  ctx.restore();
}

function paintShield(ctx, enemy, clock) {
  const { x, y } = enemy;
  pool(ctx, x, y - 16, 38, 33, [[0, '#efc57528'], [0.74, '#cfad6244'], [1, '#e6bd6900']]);
  ctx.beginPath();
  ctx.ellipse(x, y - 11, 27, 22, 0, 0, TAU);
  ctx.strokeStyle = '#f1cb828c';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const angle = clock * 1.3 + i * TAU / 4;
    const sx = x + Math.cos(angle) * 27;
    const sy = y - 11 + Math.sin(angle) * 22;
    shape(ctx, [[sx, sy - 4], [sx + 2.5, sy], [sx, sy + 4], [sx - 2.5, sy]], '#f4d192');
  }
}

function paintSigil(ctx, sigil) {
  const charging = sigil.warning > 0;
  const radius = SIGIL_RADIUS;
  ctx.save();
  ctx.translate(sigil.x, sigil.y);
  ctx.globalAlpha = charging ? 0.74 + (1 - sigil.warning) * 0.24 : sigil.flash / 0.38;
  const haze = ctx.createRadialGradient(0, 0, 3, 0, 0, radius);
  haze.addColorStop(0, charging ? '#aa493934' : '#fcc879ad');
  haze.addColorStop(0.76, '#a73b4665');
  haze.addColorStop(1, '#e26a595c');
  oval(ctx, 0, 0, radius, radius, haze);
  ctx.strokeStyle = '#ed846a';
  ctx.lineWidth = charging ? 1 : 4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.stroke();
  if (charging) {
    ctx.strokeStyle = '#ffb67e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 9 + (radius - 9) * sigil.warning, 0, TAU);
    ctx.stroke();
  }
  shape(ctx, [[0, -25], [25, 0], [0, 25], [-25, 0]], '#9f40453b', '#db7d64c7');
  for (let i = 0; i < 4; i++) {
    ctx.rotate(TAU / 4);
    stroke(ctx, [[-8, -31], [8, -31], [8, -37], [4, -37], [4, -39]], '#f8aa7dcc', 1.2);
  }
  type(ctx, '缚', 0, 1, '#ffb28b', 'bold 24px ' + SERIF);
  ctx.restore();
}

function paintChain(ctx, player, chain) {
  const end = chain.target || chain;
  const from = openSegment(player, end, 1) ? player : chain.origin;
  const span = distance(from, end);
  if (span < 2) return;
  const angle = angleTo(from, end);
  ctx.save();
  ctx.translate(from.x, from.y - 9);
  ctx.rotate(angle);
  ctx.globalAlpha = chain.fade > 0 ? Math.min(1, chain.fade * 5.7) : 1;
  stroke(ctx, [[0, 0], [span, 0]], '#32292f', 4.1);
  stroke(ctx, [[0, 0], [span, 0]], '#dda96995', 1);
  for (let along = 5; along < span - 4; along += 7) {
    ctx.beginPath();
    ctx.ellipse(along, 0, 4, along % 2 ? 2.2 : 1.15, -0.25, 0, TAU);
    ctx.lineWidth = 1.35;
    ctx.strokeStyle = '#d5b288';
    ctx.stroke();
  }
  shape(ctx, [[span + 7, 0], [span + 1, -5], [span - 5, -5], [span, -2],
    [span + 2, 0], [span, 2], [span - 5, 5], [span + 1, 5]], '#a37b55', '#f4ce8a');
  ctx.restore();
}

function paintWave(ctx, wave) {
  const progress = wave.age / 0.46;
  const radius = Math.max(3, SHOCK_RADIUS * (1 - Math.pow(1 - progress, 2.4)));
  ctx.save();
  ctx.translate(wave.x, wave.y);
  ctx.globalAlpha = Math.pow(1 - progress, 0.9);
  pool(ctx, 0, 0, radius, radius, [[0, '#b64b3600'], [0.57, '#bd604000'], [0.93, '#ed8c5c54'], [1, '#ffda9a00']]);
  for (const [spread, lift, color, width] of [[1, 2, '#b2473aab', 6], [1, -2, '#fbd28b', 1.8], [0.86, 1, '#e68557b5', 1.4]]) {
    ctx.beginPath();
    ctx.ellipse(0, lift, radius * spread, radius * spread * 0.94, 0, 0, TAU);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.restore();
}

function paintFallen(ctx, enemy) {
  const { x, y } = enemy;
  const robe = ROBES[enemy.config.robe];
  oval(ctx, x, y + 1, 18, 6, '#1b131db5');
  shape(ctx, [[x - 14, y], [x - 10, y - 9], [x + 1, y - 13], [x + 11, y - 9], [x + 14, y]],
    robe.shade, robe.edge);
  oval(ctx, x + 3, y - 11, 8, 3.5, robe.hat);
}

function paintAttack(ctx, p, attack) {
  const progress = clamp(attack.age / ATTACK_TIME, 0, 1);
  const fade = Math.pow(1 - progress, 0.76);
  const radius = attack.connected ? ATTACK_REACH + 3 : 36 + Math.min(1, progress * 3.2) * 48;
  const from = attack.angle - 1.36 + progress * 0.96;
  const to = attack.angle + 0.52 + progress * 0.71;
  ctx.save();
  ctx.translate(p.x, p.y - 5);
  ctx.globalAlpha = fade;
  const gradient = ctx.createRadialGradient(0, 0, radius * 0.63, 0, 0, radius);
  gradient.addColorStop(0, '#bb403100');
  gradient.addColorStop(0.64, '#dc6248a6');
  gradient.addColorStop(1, '#ffdb92');
  ctx.beginPath();
  ctx.arc(0, 0, radius, from, to);
  ctx.arc(0, 0, radius * 0.64, to - 0.13, from + 0.3, true);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, radius, from + 0.4, to);
  ctx.strokeStyle = '#fff0bf';
  ctx.lineWidth = attack.connected ? 2.8 : 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.89, from + 0.22, to - 0.15);
  ctx.strokeStyle = '#f4b97fba';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function keycap(ctx, label, x, center, width) {
  box(ctx, x, center - 10, width, 20, '#513732');
  ctx.strokeStyle = '#b68b5a';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, center - 9.5, width - 1, 19);
  type(ctx, label, x + width / 2, center, '#f3d8a1', '600 12px ' + SANS);
}

function paintHud(ctx, state) {
  const [leader, escort] = state.enemies;
  const p = state.player;
  const brass = '#e1b677';
  const pale = '#f6dfb4';
  const header = ramp(ctx, 0, 0, 0, 64, [[0, '#3f262e'], [0.63, '#31232d'], [1, '#291d27']]);
  box(ctx, 0, 0, WIDTH, 64, header);
  box(ctx, 12, 8, 836, 1, '#b482544c');
  box(ctx, 0, 62, WIDTH, 1, '#d4a4699c');
  box(ctx, 0, 63, WIDTH, 2, '#221720');
  shape(ctx, [[23, 23], [44, 22], [46, 43], [23, 45]], '#a7473a', '#d98b61');
  type(ctx, '令', 34, 34, '#f5d2a6', 'bold 17px ' + SERIF);
  type(ctx, state.scenario.title, 56, 26, pale, 'bold 22px ' + SERIF, 'left');
  const count = countMinions(state);
  const crowd = state.scenario.crowdLabel + ' ' + count + ' 人' + (!count && state.waves.length ? ' · 将至' : '');
  type(ctx, crowd, 57, 46, count ? brass : '#bc9a77', '12px ' + SANS, 'left');
  const stamina = ramp(ctx, 0, 36, 0, 46, [[0, '#df805c'], [0.48, '#ac5042'], [1, '#834039']]);
  const headerHealth = (enemy, label, x, w) => {
    type(ctx, label + '  ' + enemy.hp + '/' + enemy.config.hp, x, 23, pale, '600 15px ' + SANS);
    segments(ctx, x - w / 2, 36, w, 10, enemy.hp, enemy.config.hp, stamina);
  };
  if (state.scenario.id === 'dingling') {
    headerHealth(leader, '真凶 · 陆承恩  体力', 430, 184);
  } else if (state.scenario.id === 'yongling') {
    headerHealth(leader, '主犯 · ' + leader.config.name, 351, 128);
    headerHealth(escort, '护卫 · ' + escort.config.name, 534, 99);
  } else {
    headerHealth(leader, '白莲妖道', 362, 132);
    type(ctx, leader.shield ? '◇ 护体金盾' : '◇ 金盾已破', 525, 34,
      leader.shield ? '#efc980' : '#c98d6f', '600 14px ' + SANS);
  }

  const time = String(Math.ceil(state.time)).padStart(2, '0');
  type(ctx, time, 698, 33, state.time <= 10 ? '#ff9d80' : pale, '600 27px "Georgia", serif');
  type(ctx, '秒', 719, 36, brass, '13px ' + SANS, 'left');
  type(ctx, '连斩 ' + state.combo.count + '×', 763, 34, state.combo.count ? '#ffd399' : '#bc9a77', '11px ' + SANS);
  stroke(ctx, [[664, 20], [664, 46]], '#b2835661');

  box(ctx, 0, 438, WIDTH, 42, ramp(ctx, 0, 438, 0, 480, [[0, '#36242c'], [1, '#281d27']]));
  box(ctx, 0, 438, WIDTH, 1, '#c7955f9e');
  keycap(ctx, 'WASD', 24, 458, 47);
  type(ctx, '移动', 79, 458, pale, '13px ' + SANS, 'left');
  const skills = [
    ['SPACE / SHIFT', '冲刺闪避', 128, 86, 144, p.dashCooldown, DASH_COOLDOWN],
    ['左键 / J', '擒拿与弹反', 293, 62, 147, p.attackCooldown, ATTACK_COOLDOWN],
    ['Q', '锦衣飞锁', 480, 24, 143, p.chainCooldown, CHAIN_COOLDOWN],
    ['E', '绣春震荡', 659, 24, 168, p.shockCooldown, SHOCK_COOLDOWN],
  ];
  skills.forEach(([key, label, x, cap, width, cooldown, limit], index) => {
    keycap(ctx, key, x, 457, cap);
    type(ctx, label, x + cap + 8, 457, pale, '13px ' + SANS, 'left');
    box(ctx, x, 471, width, 2, '#825e4866');
    box(ctx, x, 471, width * clamp(1 - cooldown / limit, 0, 1), 2, brass);
    if (index >= 2 && cooldown > 0.04) {
      type(ctx, cooldown.toFixed(1) + 's', x + width - 2, 457, brass, '11px ' + SANS, 'right');
    }
  });
  for (const x of [116, 278, 462, 640]) {
    shape(ctx, [[x, 453], [x + 3, 458], [x, 463], [x - 3, 458]], '#ae814f85');
  }
}

function paintCombo(ctx, combo, reducedMotion) {
  if (!combo.count) return;
  const title = (combo.count >= 8 ? '势如破竹 ' : '连斩 ') + combo.count + '×！';
  const age = COMBO_WINDOW - combo.left;
  const scale = reducedMotion ? 1 : 1 + 0.15 * Math.max(0, 1 - age * 5);
  ctx.save();
  ctx.translate(824, 98);
  ctx.scale(scale, scale);
  ctx.font = 'bold 27px ' + SERIF;
  const width = Math.max(122, ctx.measureText(title).width + 26);
  ctx.globalAlpha = clamp(combo.left * 3.6, 0, 1);
  shape(ctx, [[-width + 6, -18], [0, -18], [0, 18], [-width, 18]],
    ramp(ctx, -width, 0, 0, 0, [[0, '#5b283400'], [0.29, '#763036dc'], [1, '#9b433bea']]));
  stroke(ctx, [[-width + 13, -17], [-1, -17], [-1, 17]], '#dca76fb4');
  type(ctx, title, -11, 0, '#ffe0a0', 'bold 27px ' + SERIF, 'right');
  box(ctx, -width + 13, 17, (width - 15) * combo.left / COMBO_WINDOW, 2, '#efbd7b');
  ctx.restore();
}

function paintVictory(ctx, state, stamp, reducedMotion) {
  const elapsed = state.victory;
  const scale = reducedMotion ? 1 : 1 + 0.32 * Math.exp(-elapsed * 12) * Math.cos(elapsed * 25);
  box(ctx, 0, 64, WIDTH, 374, '#2115218c');
  ctx.save();
  ctx.translate(430, 247);
  ctx.scale(scale, scale);
  if (!reducedMotion) ctx.rotate(-0.049);
  ctx.globalAlpha = clamp(0.25 + elapsed * 12, 0, 1);
  ctx.drawImage(stamp, -173, -73, 346, 146);
  ctx.restore();
}

function createStamp(doc, [title, prize]) {
  const canvas = doc.createElement('canvas');
  canvas.width = 692;
  canvas.height = 292;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  const rng = random(18889);
  box(ctx, 4, 5, 338, 136, '#853730');
  box(ctx, 9, 10, 328, 125, ramp(ctx, 9, 0, 337, 120,
    [[0, '#bd5946'], [0.48, '#a64638'], [1, '#863730']]));
  ctx.strokeStyle = '#f1c88f';
  ctx.lineWidth = 3;
  ctx.strokeRect(13.5, 14.5, 319, 116);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(19.5, 20.5, 307, 104);
  type(ctx, title, 173, 61, '#fbe2b3', 'bold 48px ' + SERIF);
  stroke(ctx, [[109, 92], [237, 92]], '#e5aa76bf');
  type(ctx, prize, 173, 109, '#f3d19a', 'bold 21px ' + SERIF);
  for (let i = 0; i < 760; i++) {
    const x = 6 + rng() * 334;
    const y = 7 + rng() * 133;
    box(ctx, x, y, 0.6 + rng() * 2.5, 0.45 + rng() * 0.8, i % 3 ? '#5a292650' : '#ffcc9636');
  }
  return canvas;
}

function createPillarSprite(doc) {
  const canvas = doc.createElement('canvas');
  canvas.width = 100;
  canvas.height = 178;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  paintPillar(ctx, { x: 25, y: 74 });
  return canvas;
}

function paintFrame(ctx, canvas, backdrop, pillarSprite, stamp, state, reducedMotion) {
  ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  ctx.drawImage(backdrop, 0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 64, WIDTH, 374);
  ctx.clip();
  if (!reducedMotion && state.shake > 0) {
    ctx.translate(Math.cos(state.clock * 89) * state.shake, Math.sin(state.clock * 68) * state.shake * 0.57);
    ctx.drawImage(backdrop, 0, 0, WIDTH, HEIGHT);
  }

  const p = state.player;
  for (const smoke of state.smoke) paintSmoke(ctx, smoke);
  for (const sigil of state.sigils) paintSigil(ctx, sigil);
  for (const enemy of state.enemies) {
    if (enemy.hp) paintTelegraph(ctx, enemy);
  }
  if (p.slow > 0) {
    pool(ctx, p.x, p.y, 26, 15, [[0, '#cf61493b'], [0.7, '#c957494c'], [1, '#c9574900']]);
  }
  for (const trail of state.trails) {
    ctx.globalAlpha = trail.life / 0.21 * 0.51;
    paintActor(ctx, trail, 'ghost', state.clock);
  }
  ctx.globalAlpha = 1;

  const stack = [
    ...PILLARS.map(({ x, y }) => ({
      y, paint: () => ctx.drawImage(pillarSprite, x - 25, y - 74, 50, 89),
    })),
    { y: p.y, paint: () => paintActor(ctx, p, 'guard', state.clock) },
    ...state.enemies.filter((enemy) => enemy.hp || !enemy.config.spirit).map((enemy) => ({
      y: enemy.y,
      paint: () => {
        if (!enemy.hp) {
          if (enemy.config.minion) ctx.globalAlpha = clamp(enemy.fall * 3, 0, 1);
          paintFallen(ctx, enemy);
          ctx.globalAlpha = 1;
          return;
        }
        if (enemy.shield) paintShield(ctx, enemy, state.clock);
        if (enemy.config.spirit) ctx.globalAlpha = enemy.type === 'shade' ? 0.68 : 0.87;
        paintActor(ctx, enemy, enemy.config.robe, state.clock);
        ctx.globalAlpha = 1;
      },
    })),
  ];
  stack.sort((a, b) => a.y - b.y);
  for (const item of stack) item.paint();

  for (const shot of state.projectiles) paintProjectile(ctx, shot);
  if (state.chain) paintChain(ctx, p, state.chain);
  if (state.wave) paintWave(ctx, state.wave);
  if (state.attack) paintAttack(ctx, p, state.attack);
  for (const enemy of state.enemies) {
    if (!enemy.hp) continue;
    const w = enemy.config.minion ? 15 : 38;
    segments(ctx, enemy.x - w / 2, enemy.y - 61, w, 4, enemy.hp, enemy.config.hp, '#dc825f');
  }
  for (const spark of state.sparks) {
    ctx.globalAlpha = spark.life / spark.max;
    shape(ctx, [[spark.x, spark.y - spark.size], [spark.x + spark.size, spark.y],
      [spark.x, spark.y + spark.size], [spark.x - spark.size, spark.y]], spark.color);
  }
  ctx.globalAlpha = 1;
  if (state.cue?.life > 0) {
    const { title, life } = state.cue;
    ctx.globalAlpha = Math.min(1, life * 4);
    ctx.font = 'bold 12px ' + SANS;
    const width = Math.max(88, ctx.measureText(title).width + 20);
    const x = clamp(state.cue.x, 73 + width / 2, 787 - width / 2);
    const y = Math.max(81, state.cue.y - 77 - Math.max(0, 0.7 - life) * 11);
    box(ctx, x - width / 2, y - 9, width, 18, '#321e2bee');
    type(ctx, title, x, y, '#ffdd9e', 'bold 12px ' + SANS);
  }
  ctx.restore();

  paintHud(ctx, state);
  if (state.mode === 'victory') paintVictory(ctx, state, stamp, reducedMotion);
  if (state.mode !== 'timeout') paintCombo(ctx, state.combo, reducedMotion);
}

function makeButton(doc, label, primary = false) {
  const node = doc.createElement('button');
  node.type = 'button';
  node.textContent = label;
  Object.assign(node.style, {
    color: '#f8dcb1', background: primary ? '#9a4337' : '#362631',
    border: '1px solid #bc8f60', borderRadius: '3px', padding: '0.45em 0.75em',
    fontFamily: SANS, fontSize: 'clamp(11px, 1.7cqw, 15px)', cursor: 'pointer',
  });
  return node;
}

function makeInterface(doc, scenario) {
  const root = doc.createElement('div');
  Object.assign(root.style, { width: '100%', maxWidth: '1120px', position: 'relative', margin: '0 auto', containerType: 'inline-size' });

  const canvas = doc.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', scenario.title +
    '。方向键或 WASD 移动，空格或 Shift 闪避，J 或左键擒拿与弹反，Q 飞锁，E 震荡。');
  Object.assign(canvas.style, { display: 'block', width: '100%', height: 'auto', aspectRatio: '860 / 480' });
  root.append(canvas);

  const skip = makeButton(doc, '跳过');
  skip.setAttribute('aria-label', '跳过追捕');
  Object.assign(skip.style, { position: 'absolute', top: '3.7%', right: '2.45%', fontSize: 'clamp(9px, 1.48cqw, 14px)', padding: '0.33em 0.59em' });
  root.append(skip);

  const overlay = doc.createElement('div');
  overlay.setAttribute('role', 'group');
  overlay.setAttribute('aria-label', '追捕超时');
  Object.assign(overlay.style, { display: 'none', position: 'absolute', inset: '13% 0 8.75%', placeItems: 'center', background: '#231923a8' });
  const panel = doc.createElement('div');
  Object.assign(panel.style, {
    padding: 'clamp(12px, 3cqw, 26px) clamp(22px, 5.3cqw, 46px)',
    background: 'linear-gradient(140deg, #523536, #342331)',
    border: '1px solid #b9855e', boxShadow: 'inset 0 0 0 4px #2a1d27, 0 12px 35px #1d141e99',
    textAlign: 'center', color: '#f5d9a5',
  });
  const title = doc.createElement('div');
  title.textContent = '险些走脱';
  Object.assign(title.style, { fontFamily: SERIF, fontSize: 'clamp(20px, 4.2cqw, 36px)', fontWeight: 'bold', marginBottom: '0.5em' });
  const retry = makeButton(doc, '再擒一次', true);
  const skipTimeout = makeButton(doc, '跳过追捕');
  skipTimeout.style.marginLeft = '0.6em';
  panel.append(title, retry, skipTimeout);
  overlay.append(panel);
  root.append(overlay);

  const status = doc.createElement('span');
  status.setAttribute('role', 'status');
  Object.assign(status.style, {
    position: 'absolute', inset: '0 auto auto 0', width: '1px', height: '1px',
    overflow: 'hidden', clipPath: 'inset(50%)',
  });
  root.append(status);
  return { root, canvas, skip, overlay, retry, skipTimeout, status };
}

/**
 * 在指定容器内启动一宗明代擒凶案。
 * @param {HTMLElement} container
 * @param {object} [options]
 * @param {'dingling' | 'yongling' | 'xuande'} [options.caseId='dingling']
 * @param {(info?: {caseId: string}) => void} [options.onWin]
 * @param {() => void} [options.onSkip]
 * @param {object} [options.sound]
 * @returns {{destroy: () => void}}
 */
export function startChaseMinigame(container, options = {}) {
  const doc = container.ownerDocument;
  const view = doc.defaultView;
  const scenario = Object.hasOwn(CASES, options.caseId) ? CASES[options.caseId] : CASES.dingling;
  const ui = makeInterface(doc, scenario);
  const ctx = ui.canvas.getContext('2d');
  const backdrop = createBackdrop(doc);
  const pillarSprite = createPillarSprite(doc);
  const stamp = createStamp(doc, scenario.seal);
  const reducedMotion = view.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const events = new view.AbortController();
  const previousFocus = doc.activeElement;
  const listen = { signal: events.signal };
  const capture = { ...listen, capture: true };
  const input = { keys: new Set(), dash: 0, attack: null, lock: null, shock: 0, cursor: null };
  let state = createRound(scenario);
  let dead = false;
  let finished = false;
  let frame = null;
  let lastFrame = null;
  let accumulator = 0;
  const healthKey = () => state.enemies.filter((enemy) => !enemy.config.minion).map((enemy) => enemy.hp).join(',') + '/' + countMinions(state);
  let announcedHp = healthKey();

  function play(method, ...args) {
    options.sound?.[method]?.(...args);
  }

  function draw() {
    paintFrame(ctx, ui.canvas, backdrop, pillarSprite, stamp, state, reducedMotion);
  }

  function resize() {
    const bounds = ui.canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const dpr = Math.min(view.devicePixelRatio || 1, 2);
    const width = Math.round(bounds.width * dpr);
    const height = Math.round(bounds.height * dpr);
    if (ui.canvas.width !== width || ui.canvas.height !== height) {
      ui.canvas.width = width;
      ui.canvas.height = height;
    }
    draw();
  }

  function clearInput() {
    input.keys.clear();
    input.dash = 0;
    input.attack = null;
    input.lock = null;
    input.shock = 0;
    input.cursor = null;
  }

  function stopFrame() {
    if (frame !== null) view.cancelAnimationFrame(frame);
    frame = null;
    lastFrame = null;
    accumulator = 0;
  }

  const observer = new view.ResizeObserver(resize);

  function finish(callback) {
    if (dead || finished) return;
    finished = true;
    stopFrame();
    clearInput();
    events.abort();
    observer.disconnect();
    callback?.();
  }

  function tick(now) {
    frame = null;
    if (dead || finished) return;
    if (lastFrame !== null) accumulator += Math.min((now - lastFrame) / 1000, 0.12);
    lastFrame = now;

    while (accumulator + 1e-9 >= STEP) {
      updateRound(state, input, STEP, play);
      accumulator -= STEP;
      if (state.mode === 'timeout' || state.victory >= VICTORY_TIME - 1e-6) break;
    }

    const health = healthKey();
    if (health !== announcedHp) {
      announcedHp = health;
      ui.status.textContent = state.mode === 'victory'
        ? scenario.seal.join('，')
        : [...state.enemies.filter((enemy) => !enemy.config.minion)
          .map((enemy) => enemy.config.label + '体力' + enemy.hp + '格'),
          scenario.crowdLabel + '剩余' + countMinions(state) + '人'].join('，');
    }
    if (dead || finished) return;
    draw();

    if (state.mode === 'timeout') {
      stopFrame();
      clearInput();
      ui.skip.style.display = 'none';
      ui.overlay.style.display = 'grid';
      ui.retry.focus({ preventScroll: true });
      return;
    }
    if (state.mode === 'victory') {
      ui.skip.style.display = 'none';
      if (state.victory >= VICTORY_TIME - 1e-6) {
        finish(() => options.onWin?.({ caseId: scenario.id }));
        return;
      }
    }
    frame = view.requestAnimationFrame(tick);
  }

  function retryRound() {
    if (state.mode !== 'timeout' || finished || dead) return;
    state = createRound(scenario);
    announcedHp = healthKey();
    ui.overlay.style.display = 'none';
    ui.skip.style.display = '';
    ui.status.textContent = '追捕重新开始，限时 ' + scenario.time + ' 秒。';
    play('playClick');
    draw();
    ui.canvas.focus({ preventScroll: true });
    frame = view.requestAnimationFrame(tick);
  }

  function skipRound() {
    if (state.mode === 'victory' || finished || dead) return;
    play('playClick');
    finish(options.onSkip);
  }

  function keydown(event) {
    if (!ui.root.contains(doc.activeElement) || event.altKey || event.ctrlKey || event.metaKey) return;
    const code = event.code || KEY_CODES[event.key] || KEY_CODES[event.key?.toLowerCase()] || event.key;
    if (code === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      skipRound();
      return;
    }
    if (state.mode !== 'playing' || doc.activeElement !== ui.canvas) return;
    if (!KEY_DIRECTIONS[code] && !SKILL_KEYS.has(code) && !DASH_KEYS.has(code)) return;
    event.preventDefault();
    event.stopPropagation();
    if (KEY_DIRECTIONS[code]) input.keys.add(code);
    if (event.repeat) return;
    if (DASH_KEYS.has(code)) input.dash = 0.13;
    if (code === 'KeyJ') input.attack = { aim: null, ttl: 0.13 };
    if (code === 'KeyQ') input.lock = { aim: input.cursor, ttl: 0.13 };
    if (code === 'KeyE') input.shock = 0.13;
  }

  function keyup(event) {
    const code = event.code || KEY_CODES[event.key] || KEY_CODES[event.key?.toLowerCase()] || event.key;
    if (input.keys.delete(code) && doc.activeElement === ui.canvas) event.preventDefault();
  }

  function canvasPoint(event) {
    const rect = ui.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return { x: (event.clientX - rect.left) * WIDTH / rect.width, y: (event.clientY - rect.top) * HEIGHT / rect.height };
  }

  function pointerAttack(event) {
    if (event.button !== 0 || state.mode !== 'playing') return;
    const aim = canvasPoint(event);
    if (!aim) return;
    event.preventDefault();
    ui.canvas.focus({ preventScroll: true });
    input.cursor = aim;
    input.attack = { aim, ttl: 0.13 };
  }

  function destroy() {
    if (dead) return;
    dead = true;
    stopFrame();
    clearInput();
    events.abort();
    observer.disconnect();
    const restoreFocus = ui.root.contains(doc.activeElement) && previousFocus?.isConnected;
    ui.root.remove();
    if (restoreFocus) previousFocus.focus({ preventScroll: true });
  }

  container.replaceChildren(ui.root);
  view.addEventListener('keydown', keydown, capture);
  view.addEventListener('keyup', keyup, capture);
  view.addEventListener('blur', clearInput, listen);
  doc.addEventListener('visibilitychange', () => {
    clearInput();
    lastFrame = null;
    accumulator = 0;
  }, listen);
  ui.canvas.addEventListener('blur', clearInput, listen);
  ui.canvas.addEventListener('pointerdown', pointerAttack, listen);
  ui.canvas.addEventListener('pointermove', (event) => { input.cursor = canvasPoint(event); }, listen);
  ui.canvas.addEventListener('pointerleave', () => { input.cursor = null; }, listen);
  ui.retry.addEventListener('click', retryRound, listen);
  ui.skip.addEventListener('click', skipRound, listen);
  ui.skipTimeout.addEventListener('click', skipRound, listen);
  observer.observe(ui.canvas);
  resize();
  ui.canvas.focus({ preventScroll: true });
  frame = view.requestAnimationFrame(tick);
  return { destroy };
}
