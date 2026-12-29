const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Logical canvas dimensions (16:9)
const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const GROUND_Y = 420;
const TRACK_LEFT = 16;
const TRACK_RIGHT = GAME_WIDTH - 16;
const GRAVITY = 1400;

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

// Input state
const keys = {
  left: false,
  right: false,
  brake: false,
  jump: false,
  boost: false
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.brake = true;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
    keys.boost = true;
  }
  if (e.code === 'Enter' && scene.completed) {
    scene.level = scene.level === 1 ? 2 : 1;
    resetRace();
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (gameState === 'PLAYING') gameState = 'PAUSED';
    else if (gameState === 'PAUSED') gameState = 'PLAYING';
  }
  if (e.code === 'KeyU' && (gameState === 'MENU' || gameState === 'WIN')) {
    gameState = 'UPGRADES';
    return;
  }
  if (e.code === 'Escape' && gameState === 'UPGRADES') {
    gameState = 'MENU';
    return;
  }
  if (gameState === 'UPGRADES') {
    if (e.code === 'Digit1') buyUpgrade('engine');
    if (e.code === 'Digit2') buyUpgrade('tires');
    if (e.code === 'Digit3') buyUpgrade('suspension');
    if (e.code === 'Digit4') buyUpgrade('durability');
    if (e.code === 'KeyM') gameState = 'MENU';
    return;
  }
  if (e.code === 'KeyM' && (gameState === 'PAUSED' || gameState === 'WIN' || gameState === 'LOSE')) {
    gameState = 'MENU';
  }
  if (e.code === 'Digit1') {
    scene.level = 1;
    resetRace();
    gameState = 'PLAYING';
  }
  if (e.code === 'Digit2') {
    scene.level = 2;
    resetRace();
    gameState = 'PLAYING';
  }
  if (e.code === 'Enter') {
    if (gameState === 'MENU') {
      resetRace();
      gameState = 'PLAYING';
    } else if (gameState === 'WIN') {
      scene.level = scene.level === 1 ? 2 : 1;
      resetRace();
      gameState = 'PLAYING';
    }
  }
  if (e.code === 'KeyR' && gameState !== 'MENU') {
    resetRace();
    gameState = 'PLAYING';
  }
    buggy.angle = getTerrainSlope(buggy.x + buggy.width / 2);
    buggy.vx = 0;
    buggy.vy = 0;
    buggy.recovering = 0;
    if (buggy.health <= 0) {
      buggy.health = buggy.maxHealth;
  buggy.fuel = buggy.maxFuel;
      scene.stabilityStreak = 0;
    }
  }
  if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
    keys.jump = true;
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.brake = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
    keys.boost = false;
  }
  if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
    keys.jump = false;
  }
});

// Player-controlled desert buggy
const buggy = {
  width: 84,
  height: 44,
  x: 140,
  y: GROUND_Y - 44,
  vx: 0,
  vy: 0,
  maxSpeed: 380,
  boostMaxSpeed: 520,
  accel: 860,
  boostAccel: 1300,
  brakeDecel: 1450,
  sandFriction: 520,
  airDrag: 90,
  airControl: 0.35,
  slopeGravity: 420,
  turnSensitivity: 1.35,
  jumpForce: -540,
  grounded: true,
  facing: 1,
  angle: 0,
  wheelAngle: 0,
  hitTimer: 0,
  health: 100,
  maxHealth: 100,
  fuel: 100,
  maxFuel: 100,
  recovering: 0
};

/**
 * Compute the desert track surface Y coordinate at a given X.
 * @param {number} x
 * @returns {number}
 */
function getTerrainY(x) {
  const levelScale = scene.level === 2 ? 1.25 : 1.0;
  const difficulty = (0.75 + (x / GAME_WIDTH) * 0.65) * levelScale;
  const dune1 = Math.sin(x * 0.0085) * 24 * difficulty;
  const dune2 = Math.sin(x * 0.022 + 1.2) * 11 * difficulty;
  return GROUND_Y - 12 + dune1 + dune2;
}

/**
 * Compute the terrain slope angle (radians) at a given X.
 * @param {number} x
 * @returns {number}
 */
function getTerrainSlope(x) {
  const dx = 2;
  const dy = getTerrainY(x + dx) - getTerrainY(x - dx);
  return Math.atan2(dy, dx * 2);
}

/**
 * Returns the buggy's axis-aligned collision bounding box.
 */
function getBuggyBounds() {
  return {
    x: buggy.x,
    y: buggy.y,
    width: buggy.width,
    height: buggy.height
  };
}

// Simple scene state for the game loop
// Guided Level 1: Desert Driving Tutorial
const tutorial = {
  step: 0,
  completed: false,
  newBestTime: false,
  newBestScore: false,
  targetMet: false,
  bannerTimer: 0,
  steps: [
    '1/5 Acceleration: Hold D or Right Arrow to accelerate.',
    '2/5 Steering: Press A or Left Arrow to steer back.',
    '3/5 Braking: Hold S or Down Arrow to brake smoothly.',
    '4/5 Dune Navigation: Press Space to jump over a dune.',
    '5/5 Stable Line: Drive on the green STABLE sand to build a streak.'
  ]
};

function updateTutorial(dt) {
  if (tutorial.completed) {
    if (tutorial.bannerTimer > 0) {
      tutorial.bannerTimer = Math.max(0, tutorial.bannerTimer - dt);
    }
    return;
  }

  if (tutorial.step === 0 && buggy.vx > 150) {
    tutorial.step = 1;
  } else if (tutorial.step === 1 && keys.left && buggy.vx < -40) {
    tutorial.step = 2;
  } else if (tutorial.step === 2 && keys.brake && Math.abs(buggy.vx) > 20) {
    tutorial.step = 3;
  } else if (tutorial.step === 3 && !buggy.grounded) {
    tutorial.step = 4;
  } else if (tutorial.step === 4 && scene.stabilityStreak >= 1.5) {
    tutorial.completed = true;
    tutorial.bannerTimer = 3.5;
    scene.score += 100;
  }
}

function drawTutorial() {
  if (tutorial.completed && tutorial.bannerTimer <= 0) return;

  ctx.save();
  ctx.fillStyle = 'rgba(30, 20, 12, 0.72)';
  ctx.beginPath();
  ctx.roundRect(GAME_WIDTH / 2 - 220, 16, 440, 42, 8);
  ctx.fill();

  ctx.fillStyle = tutorial.completed ? '#7ae582' : '#ffd166';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const text = tutorial.completed
    ? 'Tutorial Complete! (+100 pts) Race through the checkpoints!'
    : tutorial.steps[tutorial.step];
  ctx.fillText(text, GAME_WIDTH / 2, 42);
  ctx.restore();
}

// Unified game state: 'MENU' | 'PLAYING' | 'PAUSED' | 'WIN' | 'LOSE'
// Unified game state: 'MENU' | 'PLAYING' | 'PAUSED' | 'WIN' | 'LOSE' | 'UPGRADES'
let gameState = 'MENU';

// Per-level Time Trial records & target times
const records = {
  1: { bestTime: Infinity, bestScore: 0, targetTime: 18.0 },
  2: { bestTime: Infinity, bestScore: 0, targetTime: 24.0 }
};

// Persistent race credits & buggy upgrades (0..3)
const upgrades = {
  credits: 0,
  engine: 0,
  tires: 0,
  suspension: 0,
  durability: 0
};

function getUpgradeCost(level) {
  return 50 * (level + 1);
}

function buyUpgrade(key) {
  const lvl = upgrades[key];
  if (lvl >= 3) return;
  const cost = getUpgradeCost(lvl);
  if (upgrades.credits >= cost) {
    upgrades.credits -= cost;
    upgrades[key] += 1;
    applyUpgrades();
  }
}

function applyUpgrades() {
  buggy.maxSpeed = 380 * (1 + upgrades.engine * 0.12);
  buggy.boostMaxSpeed = 520 * (1 + upgrades.engine * 0.12);
  buggy.accel = 860 * (1 + upgrades.engine * 0.12);
  buggy.jumpForce = -540 * (1 + upgrades.suspension * 0.08);
  buggy.maxHealth = 100 + upgrades.durability * 20;
  buggy.health = buggy.maxHealth;
}

const scene = {
  time: 0,
  elapsedTime: 0,
  distance: 0,
  score: 0,
  stabilityStreak: 0,
  level: 1,
  lap: 1,
  checkpointsReached: 0,
  collisions: 0,
  stableTime: 0,
  totalDriveTime: 0,
  completed: false,
  newBestTime: false,
  newBestScore: false,
  targetMet: false,
  clouds: [
    { x: 120, y: 85, scale: 1.0, speed: 12 },
    { x: 460, y: 60, scale: 0.75, speed: 8 },
    { x: 780, y: 105, scale: 1.15, speed: 15 }
  ]
};

// Unstable loose-sand zones across the dunes
const UNSTABLE_ZONES = [
  { start: 260, end: 390 },
  { start: 590, end: 720 }
];

const UNSTABLE_ZONES_L2 = [
  { start: 240, end: 420 },
  { start: 540, end: 740 }
];

// Race checkpoints along the desert track
const CHECKPOINTS = [
  { x: 320, label: 'CP 1', reached: false },
  { x: 640, label: 'CP 2', reached: false },
  { x: 900, label: 'FINISH', reached: false }
];

// Level 2 environmental switches
const SWITCHES = [
  { x: 220, label: 'FIRM SAND', effect: 'stabilize', active: false },
  { x: 530, label: 'CLEAR ROCK', effect: 'clearRock', active: false }
];

// Collidable dune obstacles and environmental objects
const OBSTACLES = [
  { type: 'cactus', x: 150, width: 28, height: 56 },
  { type: 'rock', x: 455, width: 38, height: 24 },
  { type: 'rock', x: 755, width: 34, height: 22 },
  { type: 'cactus', x: 835, width: 26, height: 50 }
];

const OBSTACLES_L2 = [
  { type: 'cactus', x: 150, width: 28, height: 56 },
  { type: 'rock', x: 350, width: 36, height: 24 },
  { type: 'rock', x: 470, width: 40, height: 26 },
  { type: 'rock', x: 755, width: 36, height: 24 },
  { type: 'cactus', x: 835, width: 26, height: 50 }
];

function getActiveObstacles() {
  return scene.level === 2 ? OBSTACLES_L2 : OBSTACLES;
}

// Level 2 moving hazards (rolling tumbleweeds)
const MOVING_HAZARDS = [
  { x: 300, minX: 200, maxX: 430, speed: 75, dir: 1, radius: 14 },
  { x: 660, minX: 540, maxX: 780, speed: 95, dir: -1, radius: 15 }
];

function updateMovingHazards(dt) {
  if (scene.level !== 2 || scene.completed) return;
  for (const h of MOVING_HAZARDS) {
    h.x += h.speed * h.dir * dt;
    if (h.x >= h.maxX) {
      h.x = h.maxX;
      h.dir = -1;
    } else if (h.x <= h.minX) {
      h.x = h.minX;
      h.dir = 1;
    }
  }
}

function drawMovingHazards() {
  if (scene.level !== 2) return;
  for (const h of MOVING_HAZARDS) {
    const y = getTerrainY(h.x) - h.radius;
    ctx.save();
    ctx.translate(h.x, y);
    ctx.rotate(scene.time * 4 * h.dir);
    ctx.strokeStyle = '#6f4e37';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
    ctx.moveTo(-h.radius, 0);
    ctx.lineTo(h.radius, 0);
    ctx.moveTo(0, -h.radius);
    ctx.lineTo(0, h.radius);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Axis-aligned bounding box overlap check.
 */
function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Check if a given X position is on an unstable loose-sand patch.
 * @param {number} x
 * @returns {boolean}
 */
function isUnstableZone(x) {
  if (scene.level === 2) {
    const shift = Math.sin(scene.time * 0.6) * 28;
    if (SWITCHES[0].active && x >= 240 + shift && x <= 420 + shift) {
      return false;
    }
    return UNSTABLE_ZONES_L2.some((z) => x >= z.start + shift && x <= z.end + shift);
  }
  return UNSTABLE_ZONES.some((z) => x >= z.start && x <= z.end);
}

/**
 * Evaluate terrain condition and traction/speed modifiers at X.
 * @param {number} x
 */
function getTerrainCondition(x) {
  const slope = Math.abs(getTerrainSlope(x));
  if (isUnstableZone(x)) {
    return {
      label: 'LOOSE',
      color: '#ff6b4a',
      traction: 0.58,
      speedMult: 0.72,
      accelMult: 0.65,
      frictionMult: 1.85
    };
  }
  if (slope > 0.22) {
    return {
      label: 'STEEP',
      color: '#ffd166',
      traction: 0.72,
      speedMult: 0.84,
      accelMult: 0.75,
      frictionMult: 1.35
    };
  }
  return {
    label: 'STABLE',
    color: '#7ae582',
    traction: 1.0,
    speedMult: 1.0,
    accelMult: 1.0,
    frictionMult: 1.0
  };
}

let lastTimestamp = 0;

/**
 * Update game state.
 * @param {number} dt - Delta time in seconds.
 */
function update(dt) {
  scene.time += dt;

  for (const cloud of scene.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x - 100 > GAME_WIDTH) {
      cloud.x = -120;
    }
  }

  if (gameState !== 'PLAYING') return;

  if (buggy.health > 0 && !scene.completed) {
    scene.elapsedTime += dt;
  }

  updateBuggy(dt);
  updateMovingHazards(dt);
  updateTutorial(dt);

  if (buggy.health <= 0 || (scene.level === 2 && buggy.fuel <= 0 && Math.abs(buggy.vx) < 8)) {
    gameState = 'LOSE';
  }
}

/**
 * Update buggy movement, physics, and collision boundaries.
 * @param {number} dt - Delta time in seconds.
 */
function updateBuggy(dt) {
  let steerDir = 0;
  if (keys.left) steerDir -= 1;
  if (keys.right) steerDir += 1;

  const centerX = buggy.x + buggy.width / 2;
  const terrain = buggy.grounded
    ? getTerrainCondition(centerX)
    : { label: 'AIRBORNE', color: '#8ecae6', traction: 1.0, speedMult: 1.0, accelMult: 1.0, frictionMult: 1.0 };

  const hasFuel = scene.level < 2 || buggy.fuel > 0;
  const canBoost = keys.boost && hasFuel;
  const activeMaxSpeed = (canBoost ? buggy.boostMaxSpeed : buggy.maxSpeed) * terrain.speedMult;
  const baseAccel = (canBoost ? buggy.boostAccel : buggy.accel) * terrain.accelMult;
  const recoveryFactor = buggy.recovering > 0 ? 0.35 : 1;
  const tireBonus = buggy.grounded ? Math.min(1, terrain.traction + upgrades.tires * 0.1) : buggy.airControl;
  const controlFactor = tireBonus * recoveryFactor;

  if (keys.brake && buggy.grounded) {
    // Active braking toward a stop
    if (buggy.vx > 0) {
      buggy.vx = Math.max(0, buggy.vx - buggy.brakeDecel * dt);
    } else if (buggy.vx < 0) {
      buggy.vx = Math.min(0, buggy.vx + buggy.brakeDecel * dt);
    }
  } else if (steerDir !== 0 && hasFuel) {
    if (scene.level === 2) {
      const burnRate = canBoost ? 18 : 8;
      const terrainBurn = terrain.label === 'LOOSE' ? 1.5 : 1.0;
      buggy.fuel = Math.max(0, buggy.fuel - burnRate * terrainBurn * dt);
    }
    buggy.facing = steerDir;
    const reversing = (steerDir > 0 && buggy.vx < 0) || (steerDir < 0 && buggy.vx > 0);
    const rate = reversing
      ? buggy.brakeDecel * buggy.turnSensitivity
      : baseAccel * controlFactor;
    buggy.vx += steerDir * rate * dt;
    buggy.vx = Math.max(-activeMaxSpeed, Math.min(activeMaxSpeed, buggy.vx));
  } else {
    // Sand friction on ground (heavier in unstable loose sand), lighter drag in air
    const drag = buggy.grounded
      ? buggy.sandFriction * terrain.frictionMult
      : buggy.airDrag;
    if (buggy.vx > 0) {
      buggy.vx = Math.max(0, buggy.vx - drag * dt);
    } else if (buggy.vx < 0) {
      buggy.vx = Math.min(0, buggy.vx + drag * dt);
    }
  }

  // Slope momentum: downhill accelerates, uphill resists
  if (buggy.grounded) {
    const slope = getTerrainSlope(buggy.x + buggy.width / 2);
    buggy.vx += Math.sin(slope) * buggy.slopeGravity * dt;
  }

  buggy.x += buggy.vx * dt;
  scene.distance += Math.abs(buggy.vx) * dt * 0.1;

  // Horizontal track boundary collision with bounce & streak penalty
  if (buggy.x < TRACK_LEFT) {
    buggy.x = TRACK_LEFT;
    if (Math.abs(buggy.vx) > 40) {
      buggy.vx = Math.abs(buggy.vx) * 0.35;
      scene.stabilityStreak = 0;
    } else {
      buggy.vx = 0;
    }
  } else if (buggy.x + buggy.width > TRACK_RIGHT) {
    buggy.x = TRACK_RIGHT - buggy.width;
    if (Math.abs(buggy.vx) > 40) {
      buggy.vx = -Math.abs(buggy.vx) * 0.35;
      scene.stabilityStreak = 0;
    } else {
      buggy.vx = 0;
    }
  }

  if (buggy.hitTimer > 0) {
    buggy.hitTimer = Math.max(0, buggy.hitTimer - dt);
  }
  if (buggy.recovering > 0) {
    buggy.recovering = Math.max(0, buggy.recovering - dt);
  }

  // Pause driving when wrecked or level completed
  if (buggy.health <= 0 || scene.completed) {
    buggy.vx *= 0.9;
    return;
  }

  // Auto-launch off elevated dune crests at high speed
  const prevGrounded = buggy.grounded;
  const prevSlope = getTerrainSlope(centerX);
  if (buggy.grounded && Math.abs(buggy.vx) > 220 && prevSlope < -0.18 && buggy.vx > 0) {
    buggy.vy = -Math.min(340, Math.abs(buggy.vx) * 0.65);
    buggy.grounded = false;
  } else if (buggy.grounded && Math.abs(buggy.vx) > 220 && prevSlope > 0.18 && buggy.vx < 0) {
    buggy.vy = -Math.min(340, Math.abs(buggy.vx) * 0.65);
    buggy.grounded = false;
  }

  // Jump when grounded
  if (keys.jump && buggy.grounded) {
    buggy.vy = buggy.jumpForce;
    buggy.grounded = false;
  }

  // Vertical gravity & terrain slope collision
  buggy.vy += GRAVITY * dt;
  buggy.y += buggy.vy * dt;

  const groundTop = getTerrainY(centerX) - buggy.height;
  if (buggy.y >= groundTop) {
    buggy.y = groundTop;
    const impactSpeed = buggy.vy;
    buggy.vy = 0;
    buggy.grounded = true;
    const slope = getTerrainSlope(centerX);

    // Landing detection & landing stability calculation
    if (!prevGrounded && impactSpeed > 120) {
      const angleDiff = Math.abs(buggy.angle - slope);
      if (angleDiff < 0.28 + upgrades.suspension * 0.06) {
        buggy.vx *= 1.08;
        scene.score += 20;
      } else {
        buggy.vx *= 0.65;
        scene.stabilityStreak = 0;
      }
    }
    buggy.angle = slope;
  } else {
    buggy.grounded = false;
    // Airborne pitch control
    if (keys.left) buggy.angle -= 1.6 * dt;
    if (keys.right) buggy.angle += 1.6 * dt;
    buggy.angle = Math.max(-0.6, Math.min(0.6, buggy.angle));
  }

  // Passive recovery when driving smoothly on stable sand
  if (buggy.grounded && terrain.label === 'STABLE' && buggy.hitTimer <= 0 && buggy.recovering <= 0 && buggy.health < buggy.maxHealth) {
    buggy.health = Math.min(buggy.maxHealth, buggy.health + 4 * dt);
  }

  // Reward maintaining control on stable driving lines
  if (buggy.grounded && Math.abs(buggy.vx) > 60) {
    scene.totalDriveTime += dt;
    if (terrain.label !== 'LOOSE') {
      scene.stableTime += dt;
      scene.stabilityStreak += dt;
      const multiplier = 1 + Math.min(3, Math.floor(scene.stabilityStreak / 2));
      scene.score += 15 * multiplier * dt;
    } else {
      scene.stabilityStreak = 0;
    }
  }

  // Rotate wheels based on horizontal motion
  buggy.wheelAngle += (buggy.vx * dt) / 14;

  // Check Level 2 environmental switches
  if (scene.level === 2) {
    for (const sw of SWITCHES) {
      if (!sw.active && Math.abs(centerX - sw.x) < 24) {
        sw.active = true;
        scene.score += 30;
      }
    }
  }

  // Check checkpoint progression
  for (const cp of CHECKPOINTS) {
    if (!cp.reached && Math.abs(centerX - cp.x) < 26) {
      cp.reached = true;
      scene.checkpointsReached += 1;
      const controlBonus = scene.stabilityStreak > 1.0 && buggy.recovering <= 0 ? 50 : 0;
      scene.score += 50 + controlBonus;
      if (scene.checkpointsReached >= CHECKPOINTS.length) {
        scene.completed = true;
        gameState = 'WIN';
        const rec = records[scene.level];
        if (scene.elapsedTime <= rec.targetTime) {
          scene.targetMet = true;
          scene.score += 120;
        }
        if (scene.elapsedTime < rec.bestTime) {
          rec.bestTime = scene.elapsedTime;
          scene.newBestTime = true;
          scene.score += 75;
        }
        if (scene.score > rec.bestScore) {
          rec.bestScore = Math.floor(scene.score);
          scene.newBestScore = true;
        }
        upgrades.credits += Math.floor(scene.score / 2);
        if (scene.collisions === 0) {
          scene.score += 150;
        }
      }
      break;
    }
  }

  // Check collisions with Level 2 moving hazards
  if (scene.level === 2 && buggy.hitTimer <= 0) {
    const buggyBox = getBuggyBounds();
    for (const h of MOVING_HAZARDS) {
      const hy = getTerrainY(h.x) - h.radius * 2;
      const hBox = { x: h.x - h.radius, y: hy, width: h.radius * 2, height: h.radius * 2 };
      if (rectsOverlap(buggyBox, hBox)) {
        buggy.vx = -buggy.vx * 0.5;
        buggy.vy = -150;
        buggy.grounded = false;
        buggy.hitTimer = 0.65;
        buggy.recovering = 0.3;
        buggy.health = Math.max(0, buggy.health - 15);
        scene.collisions += 1;
        scene.stabilityStreak = 0;
        scene.score = Math.max(0, scene.score - 15);
        break;
      }
    }
  }

  // Check collisions with dune obstacles & environmental objects
  if (buggy.hitTimer <= 0) {
    const buggyBox = getBuggyBounds();
    for (const obs of getActiveObstacles()) {
      if (scene.level === 2 && SWITCHES[1].active && obs.x === 755) {
        continue;
      }
      const groundY = getTerrainY(obs.x);
      const obsBox = {
        x: obs.x - obs.width / 2,
        y: groundY - obs.height,
        width: obs.width,
        height: obs.height
      };
      if (rectsOverlap(buggyBox, obsBox)) {
        buggy.vx = -buggy.vx * 0.45;
        buggy.vy = -180;
        buggy.grounded = false;
        buggy.hitTimer = 0.75;
        scene.stabilityStreak = 0;
        scene.score = Math.max(0, scene.score - 25);
        buggy.health = Math.max(0, buggy.health - Math.max(6, 20 - upgrades.durability * 3));
        scene.collisions += 1;
        buggy.recovering = 0.4;
        break;
      }
    }
  }
}

/**
 * Render the desert sky gradient and sun.
 */
function drawSkyAndSun() {
  const skyGradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  skyGradient.addColorStop(0, '#4a90b8');
  skyGradient.addColorStop(0.55, '#f2b880');
  skyGradient.addColorStop(1, '#f7d694');

  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, GAME_WIDTH, GROUND_Y);

  // Sun with subtle pulsing glow
  const sunX = 760;
  const sunY = 125;
  const pulse = Math.sin(scene.time * 2) * 3;

  const glow = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 85 + pulse);
  glow.addColorStop(0, 'rgba(255, 243, 176, 0.95)');
  glow.addColorStop(0.5, 'rgba(255, 210, 117, 0.35)');
  glow.addColorStop(1, 'rgba(255, 210, 117, 0)');

  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 85 + pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Render drifting desert clouds.
 */
function drawClouds() {
  ctx.fillStyle = 'rgba(255, 248, 231, 0.72)';
  for (const cloud of scene.clouds) {
    const { x, y, scale } = cloud;
    ctx.beginPath();
    ctx.arc(x, y, 22 * scale, 0, Math.PI * 2);
    ctx.arc(x + 24 * scale, y - 8 * scale, 26 * scale, 0, Math.PI * 2);
    ctx.arc(x + 52 * scale, y, 20 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Render layered distant sand dunes.
 */
function drawDunes() {
  // Far dune layer
  ctx.fillStyle = '#e09f67';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(180, 320, 380, 375);
  ctx.quadraticCurveTo(580, 425, 780, 340);
  ctx.quadraticCurveTo(880, 310, GAME_WIDTH, 355);
  ctx.lineTo(GAME_WIDTH, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Midground dune layer
  ctx.fillStyle = '#d48c54';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(140, 375, 310, 395);
  ctx.quadraticCurveTo(500, 415, 680, 370);
  ctx.quadraticCurveTo(830, 345, GAME_WIDTH, 390);
  ctx.lineTo(GAME_WIDTH, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

/**
 * Render a stylized saguaro cactus.
 */
function drawCactus(x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#3a6b4c';
  // Main trunk
  ctx.beginPath();
  ctx.roundRect(-8, -70, 16, 70, 8);
  ctx.fill();

  // Left arm
  ctx.beginPath();
  ctx.roundRect(-24, -50, 16, 10, 5);
  ctx.roundRect(-24, -64, 10, 22, 5);
  ctx.fill();

  // Right arm
  ctx.beginPath();
  ctx.roundRect(8, -42, 16, 10, 5);
  ctx.roundRect(14, -58, 10, 24, 5);
  ctx.fill();

  ctx.restore();
}

/**
 * Render a track boundary marker post at the given X.
 */
function drawBoundaryPost(x) {
  const y = getTerrainY(x);
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(x - 3, y - 46, 6, 46);

  // Red-and-white racing boundary flag
  ctx.fillStyle = '#d64527';
  ctx.fillRect(x + 3, y - 46, 14, 10);
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(x + 3, y - 36, 14, 8);
}

/**
 * Render foreground desert racing track, slopes, and boundaries.
 */
function drawGround() {
  // Base sand fill following the terrain profile
  const groundGradient = ctx.createLinearGradient(0, GROUND_Y - 40, 0, GAME_HEIGHT);
  groundGradient.addColorStop(0, '#e6a868');
  groundGradient.addColorStop(1, '#c97b42');

  ctx.fillStyle = groundGradient;
  ctx.beginPath();
  ctx.moveTo(0, GAME_HEIGHT);
  for (let x = 0; x <= GAME_WIDTH; x += 8) {
    ctx.lineTo(x, getTerrainY(x));
  }
  ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Packed sand racing surface strip (stable vs unstable segments)
  ctx.lineWidth = 6;
  for (let x = 0; x < GAME_WIDTH; x += 8) {
    const xNext = Math.min(GAME_WIDTH, x + 8);
    ctx.strokeStyle = isUnstableZone(x + 4) ? '#d95d39' : '#3a6b4c';
    ctx.beginPath();
    ctx.moveTo(x, getTerrainY(x));
    ctx.lineTo(xNext, getTerrainY(xNext));
    ctx.stroke();
  }

/**
 * Render a stylized desert rock obstacle.
 */
function drawRock(x, y, width, height) {
  ctx.save();
  ctx.fillStyle = '#7f5539';
  ctx.beginPath();
  ctx.moveTo(x - width / 2, y);
  ctx.lineTo(x - width * 0.35, y - height * 0.85);
  ctx.lineTo(x + width * 0.1, y - height);
  ctx.lineTo(x + width * 0.45, y - height * 0.6);
  ctx.lineTo(x + width / 2, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Render collidable dune obstacles and track boundary posts.
 */
function drawCheckpoints() {
  for (const cp of CHECKPOINTS) {
    const y = getTerrainY(cp.x);
    ctx.save();
    ctx.fillStyle = '#3b2c1a';
    ctx.fillRect(cp.x - 2, y - 58, 4, 58);

    ctx.fillStyle = cp.reached ? '#7ae582' : '#ffd166';
    ctx.beginPath();
    ctx.moveTo(cp.x + 2, y - 58);
    ctx.lineTo(cp.x + 24, y - 48);
    ctx.lineTo(cp.x + 2, y - 38);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText(cp.label, cp.x - 12, y - 64);
    ctx.restore();
  }
}

function drawSwitches() {
  if (scene.level !== 2) return;
  for (const sw of SWITCHES) {
    const y = getTerrainY(sw.x);
    ctx.save();
    ctx.fillStyle = sw.active ? '#7ae582' : '#ff6b4a';
    ctx.beginPath();
    ctx.roundRect(sw.x - 14, y - 8, 28, 8, 4);
    ctx.fill();

    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sw.active ? `${sw.label} ON` : sw.label, sw.x, y - 14);
    ctx.restore();
  }
}

function drawObstacles() {
  for (const obs of getActiveObstacles()) {
    if (scene.level === 2 && SWITCHES[1].active && obs.x === 755) {
      continue;
    }
    const y = getTerrainY(obs.x) + 4;
    if (obs.type === 'cactus') {
      drawCactus(obs.x, y, obs.height / 64);
    } else if (obs.type === 'rock') {
      drawRock(obs.x, y, obs.width, obs.height);
    }
  }
  drawBoundaryPost(TRACK_LEFT);
  drawBoundaryPost(TRACK_RIGHT);
}

/**
 * Render a single knobby desert buggy wheel.
 */
function drawWheel(cx, cy, radius, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Tire
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Rim
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
  ctx.fill();

  // Spokes
  ctx.strokeStyle = '#3b2c1a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * radius * 0.5, Math.sin(a) * radius * 0.5);
    ctx.lineTo(-Math.cos(a) * radius * 0.5, -Math.sin(a) * radius * 0.5);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Render the player-controlled desert buggy.
 */
function drawBuggy() {
  const { x, y, width, height, wheelAngle, facing, angle, hitTimer } = buggy;
  if (hitTimer > 0 && Math.floor(hitTimer * 16) % 2 === 0) {
    return;
  }
  const bounce = buggy.grounded && Math.abs(buggy.vx) > 5 ? Math.sin(scene.time * 24) * 1.5 : 0;

  ctx.save();
  ctx.translate(x + width / 2, y + height / 2 + bounce);
  ctx.rotate(angle);
  ctx.scale(facing, 1);
  ctx.translate(-width / 2, -height / 2);

  // Main chassis body
  ctx.fillStyle = '#d64527';
  ctx.beginPath();
  ctx.roundRect(4, 14, width - 8, 18, 6);
  ctx.fill();

  // Roll cage
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(16, 15);
  ctx.lineTo(28, 2);
  ctx.lineTo(54, 2);
  ctx.lineTo(66, 15);
  ctx.stroke();

  // Windshield
  ctx.fillStyle = '#8ecae6';
  ctx.beginPath();
  ctx.moveTo(52, 4);
  ctx.lineTo(64, 14);
  ctx.lineTo(52, 14);
  ctx.closePath();
  ctx.fill();

  // Headlight
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(width - 6, 20, 4, 0, Math.PI * 2);
  ctx.fill();

  // Wheels
  const wheelRadius = 13;
  drawWheel(18, height - wheelRadius, wheelRadius, wheelAngle);
  drawWheel(width - 18, height - wheelRadius, wheelRadius, wheelAngle);

  ctx.restore();
}

/**
 * Render a minimal HUD for speed and controls.
 */
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

function resetRace() {
  buggy.x = 140;
  buggy.y = getTerrainY(140) - buggy.height;
  buggy.vx = 0;
  buggy.vy = 0;
  buggy.angle = 0;
  buggy.health = buggy.maxHealth;
  buggy.fuel = buggy.maxFuel;
  buggy.hitTimer = 0;
  buggy.recovering = 0;
  scene.elapsedTime = 0;
  scene.distance = 0;
  scene.score = 0;
  scene.stabilityStreak = 0;
  scene.collisions = 0;
  scene.stableTime = 0;
  scene.totalDriveTime = 0;
  scene.checkpointsReached = 0;
  scene.completed = false;
  scene.newBestTime = false;
  scene.newBestScore = false;
  scene.targetMet = false;
  CHECKPOINTS.forEach((c) => { c.reached = false; });
  SWITCHES.forEach((s) => { s.active = false; });
}

function drawMenuScreen() {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 8, 0.8)';
  ctx.beginPath();
  ctx.roundRect(GAME_WIDTH / 2 - 220, 130, 440, 250, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('DESERT BUGGY RACER', GAME_WIDTH / 2, 180);

  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('Press 1: Level 1 (Driving Tutorial)', GAME_WIDTH / 2, 230);
  ctx.fillText('Press 2: Level 2 (Advanced Dunes)', GAME_WIDTH / 2, 262);

  ctx.fillStyle = '#7ae582';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`Press Enter to Start Level ${scene.level}  |  U: Garage (${upgrades.credits} cr)`, GAME_WIDTH / 2, 312);

  ctx.fillStyle = '#f2b880';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Controls: A/D Steer | S Brake | Space Jump | Shift Boost | P Pause', GAME_WIDTH / 2, 352);
  ctx.restore();
}

function drawPauseScreen() {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 8, 0.78)';
  ctx.beginPath();
  ctx.roundRect(GAME_WIDTH / 2 - 170, 175, 340, 165, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('PAUSED', GAME_WIDTH / 2, 220);

  ctx.fillStyle = '#fff8e7';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('P / Esc: Resume', GAME_WIDTH / 2, 258);
  ctx.fillText('R: Restart Level', GAME_WIDTH / 2, 286);
  ctx.fillText('M: Main Menu', GAME_WIDTH / 2, 314);
  ctx.restore();
}

function drawLoseScreen() {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 8, 0.84)';
  ctx.beginPath();
  ctx.roundRect(GAME_WIDTH / 2 - 190, 165, 380, 185, 12);
  ctx.fill();
  ctx.strokeStyle = '#ff4d4d';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff4d4d';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(buggy.health <= 0 ? 'BUGGY WRECKED!' : 'OUT OF FUEL!', GAME_WIDTH / 2, 212);

  ctx.fillStyle = '#fff8e7';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Score: ${Math.floor(scene.score)}   Distance: ${Math.floor(scene.distance)} m`, GAME_WIDTH / 2, 252);
  ctx.fillStyle = '#ffd166';
  ctx.fillText('Press R to Restart  |  Press M for Main Menu', GAME_WIDTH / 2, 302);
  ctx.restore();
}

function drawUpgradesScreen() {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 8, 0.86)';
  ctx.beginPath();
  ctx.roundRect(GAME_WIDTH / 2 - 230, 115, 460, 290, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`BUGGY GARAGE  (${upgrades.credits} Credits)`, GAME_WIDTH / 2, 158);

  const items = [
    { key: 'engine', num: 1, label: 'Engine Power (+Speed/Accel)' },
    { key: 'tires', num: 2, label: 'Tyre Grip (+Dune Traction)' },
    { key: 'suspension', num: 3, label: 'Suspension (+Jump/Landing)' },
    { key: 'durability', num: 4, label: 'Durability (+HP/Armor)' }
  ];

  ctx.font = 'bold 15px system-ui, sans-serif';
  items.forEach((item, idx) => {
    const lvl = upgrades[item.key];
    const costText = lvl >= 3 ? 'MAX' : `${getUpgradeCost(lvl)} cr`;
    ctx.fillStyle = lvl >= 3 ? '#7ae582' : '#fff8e7';
    ctx.fillText(`[${item.num}] ${item.label}  Lv ${lvl}/3  (${costText})`, GAME_WIDTH / 2, 205 + idx * 36);
  });

  ctx.fillStyle = '#f2b880';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Press 1-4 to Upgrade  |  Press M or Esc for Menu', GAME_WIDTH / 2, 375);
  ctx.restore();
}

function drawCompletionScreen() {
  const accuracy = scene.totalDriveTime > 0
    ? Math.round((scene.stableTime / scene.totalDriveTime) * 100)
    : 100;

  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 8, 0.82)';
  ctx.beginPath();
  ctx.roundRect(GAME_WIDTH / 2 - 210, 140, 420, 230, 12);
  ctx.fill();

  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#7ae582';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('LEVEL COMPLETE!', GAME_WIDTH / 2, 185);

  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`Completion Time: ${formatTime(scene.elapsedTime)}`, GAME_WIDTH / 2, 225);
  ctx.fillText(`Driving Accuracy: ${accuracy}%`, GAME_WIDTH / 2, 253);
  ctx.fillText(`Collisions: ${scene.collisions}`, GAME_WIDTH / 2, 281);

  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 18px system-ui, sans-serif';
  const badges = [];
  if (scene.targetMet) badges.push('TARGET TIME!');
  if (scene.newBestTime) badges.push('NEW BEST TIME!');
  if (scene.newBestScore) badges.push('HIGH SCORE!');
  const badgeStr = badges.length > 0 ? `  [${badges.join(' ')}]` : '';
  ctx.fillText(`Final Score: ${Math.floor(scene.score)}${badgeStr}`, GAME_WIDTH / 2, 315);

  ctx.fillStyle = '#f2b880';
  ctx.font = '13px system-ui, sans-serif';
  const nextPrompt = scene.level === 1 ? 'Press Enter for Level 2 (or R to Replay)' : 'Press Enter or R to Play Again';
  ctx.fillText(nextPrompt, GAME_WIDTH / 2, 348);
  ctx.restore();
}

function drawHUD() {
  const speedKmh = Math.round(Math.abs(buggy.vx) * 0.25);
  const centerX = buggy.x + buggy.width / 2;
  const terrain = buggy.grounded
    ? getTerrainCondition(centerX)
    : { label: 'AIRBORNE', color: '#8ecae6', traction: 1.0 };
  const tractionPct = Math.round(terrain.traction * 100);
  const hp = Math.round(buggy.health);
  const hpRatio = buggy.health / buggy.maxHealth;
  const dmgStatus = hp <= 0 ? 'WRECKED' : hp <= 30 ? 'CRITICAL' : hp <= 70 ? 'DAMAGED' : 'OK';
  const hpColor = hpRatio > 0.5 ? '#7ae582' : hpRatio > 0.25 ? '#ffd166' : '#ff4d4d';

  ctx.save();
  // Left HUD: Speed, Terrain, Score, Damage Status
  ctx.fillStyle = 'rgba(30, 20, 12, 0.65)';
  ctx.beginPath();
  ctx.roundRect(16, 16, 330, scene.level === 2 ? 118 : 102, 8);
  ctx.fill();

  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`Speed: ${speedKmh} km/h${keys.boost ? '  [BOOST]' : ''}`, 28, 38);

  ctx.fillStyle = terrain.color;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`Terrain: ${terrain.label} (${tractionPct}%)   Score: ${Math.floor(scene.score)}`, 28, 58);

  ctx.fillStyle = hpColor;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`Damage: ${dmgStatus} (${hp}%)`, 28, 76);

  // Health bar
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(28, 84, 240, 8);
  ctx.fillStyle = hpColor;
  ctx.fillRect(28, 84, 240 * hpRatio, 8);

  ctx.fillStyle = '#f2b880';
  ctx.font = '11px system-ui, sans-serif';
  if (scene.level === 2) {
    const fuelRatio = buggy.fuel / buggy.maxFuel;
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`Fuel: ${Math.ceil(buggy.fuel)}%`, 28, 108);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(105, 99, 163, 8);
    ctx.fillStyle = fuelRatio > 0.25 ? '#ffd166' : '#ff4d4d';
    ctx.fillRect(105, 99, 163 * fuelRatio, 8);
  }
  ctx.fillStyle = '#f2b880';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('A/D: Steer  S: Brake  Space: Jump  Shift: Boost  R: Recover', 28, scene.level === 2 ? 124 : 108);

  // Right HUD: Elapsed Time & Distance Travelled
  ctx.fillStyle = 'rgba(30, 20, 12, 0.65)';
  ctx.beginPath();
  ctx.roundRect(GAME_WIDTH - 216, 16, 200, 98, 8);
  ctx.fill();

  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`Time: ${formatTime(scene.elapsedTime)}`, GAME_WIDTH - 202, 38);
  ctx.fillText(`Distance: ${Math.floor(scene.distance)} m`, GAME_WIDTH - 202, 58);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`Lvl ${scene.level}  CP: ${scene.checkpointsReached}/${CHECKPOINTS.length}`, GAME_WIDTH - 202, 78);
  const rec = records[scene.level];
  const bestStr = rec.bestTime === Infinity ? '--' : formatTime(rec.bestTime);
  ctx.fillStyle = '#8ecae6';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`Best: ${bestStr} (Goal ${rec.targetTime}s)`, GAME_WIDTH - 202, 98);

  if (buggy.health <= 0) {
    ctx.fillStyle = '#ff4d4d';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('BUGGY WRECKED - Press R to Recover', GAME_WIDTH / 2 - 175, 130);
  } else if (scene.level === 2 && buggy.fuel <= 0) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('OUT OF FUEL - Coast or Press R to Refuel', GAME_WIDTH / 2 - 185, 130);
  }
  ctx.restore();
}

/**
 * Render the entire frame.
 */
function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawSkyAndSun();
  drawClouds();
  drawDunes();
  drawGround();
  drawSwitches();
  drawCheckpoints();
  drawObstacles();
  drawMovingHazards();
  drawBuggy();
  if (gameState === 'PLAYING' || gameState === 'PAUSED') {
    drawHUD();
    drawTutorial();
  }
  if (gameState === 'MENU') drawMenuScreen();
  else if (gameState === 'PAUSED') drawPauseScreen();
  else if (gameState === 'WIN') drawCompletionScreen();
  else if (gameState === 'LOSE') drawLoseScreen();
  else if (gameState === 'UPGRADES') drawUpgradesScreen();
}

/**
 * Main game loop driven by requestAnimationFrame.
 * @param {number} timestamp
 */
function gameLoop(timestamp) {
  if (!lastTimestamp) {
    lastTimestamp = timestamp;
  }

  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
  lastTimestamp = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
