const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Logical canvas dimensions (16:9)
const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const GROUND_Y = 420;
const GRAVITY = 1400;

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

// Input state
const keys = {
  left: false,
  right: false,
  brake: false,
  jump: false
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.brake = true;
  if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
    keys.jump = true;
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.brake = false;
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
  accel: 900,
  brakeDecel: 1400,
  friction: 550,
  jumpForce: -540,
  grounded: true,
  facing: 1,
  wheelAngle: 0
};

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
const scene = {
  time: 0,
  clouds: [
    { x: 120, y: 85, scale: 1.0, speed: 12 },
    { x: 460, y: 60, scale: 0.75, speed: 8 },
    { x: 780, y: 105, scale: 1.15, speed: 15 }
  ]
};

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

  updateBuggy(dt);
}

/**
 * Update buggy movement, physics, and collision boundaries.
 * @param {number} dt - Delta time in seconds.
 */
function updateBuggy(dt) {
  let steerDir = 0;
  if (keys.left) steerDir -= 1;
  if (keys.right) steerDir += 1;

  if (keys.brake) {
    // Active braking toward a stop
    if (buggy.vx > 0) {
      buggy.vx = Math.max(0, buggy.vx - buggy.brakeDecel * dt);
    } else if (buggy.vx < 0) {
      buggy.vx = Math.min(0, buggy.vx + buggy.brakeDecel * dt);
    }
  } else if (steerDir !== 0) {
    buggy.facing = steerDir;
    // Apply stronger deceleration when reversing direction, otherwise accelerate
    const reversing = (steerDir > 0 && buggy.vx < 0) || (steerDir < 0 && buggy.vx > 0);
    const rate = reversing ? buggy.brakeDecel : buggy.accel;
    buggy.vx += steerDir * rate * dt;
    buggy.vx = Math.max(-buggy.maxSpeed, Math.min(buggy.maxSpeed, buggy.vx));
  } else {
    // Natural rolling friction when coasting
    if (buggy.vx > 0) {
      buggy.vx = Math.max(0, buggy.vx - buggy.friction * dt);
    } else if (buggy.vx < 0) {
      buggy.vx = Math.min(0, buggy.vx + buggy.friction * dt);
    }
  }

  buggy.x += buggy.vx * dt;

  // Horizontal canvas boundary collision
  if (buggy.x < 0) {
    buggy.x = 0;
    buggy.vx = 0;
  } else if (buggy.x + buggy.width > GAME_WIDTH) {
    buggy.x = GAME_WIDTH - buggy.width;
    buggy.vx = 0;
  }

  // Jump when grounded
  if (keys.jump && buggy.grounded) {
    buggy.vy = buggy.jumpForce;
    buggy.grounded = false;
  }

  // Vertical gravity & ground collision
  buggy.vy += GRAVITY * dt;
  buggy.y += buggy.vy * dt;

  const groundTop = GROUND_Y - buggy.height;
  if (buggy.y >= groundTop) {
    buggy.y = groundTop;
    buggy.vy = 0;
    buggy.grounded = true;
  }

  // Rotate wheels based on horizontal motion
  buggy.wheelAngle += (buggy.vx * dt) / 14;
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
 * Render foreground desert ground and props.
 */
function drawGround() {
  const groundGradient = ctx.createLinearGradient(0, GROUND_Y, 0, GAME_HEIGHT);
  groundGradient.addColorStop(0, '#e6a868');
  groundGradient.addColorStop(1, '#c97b42');

  ctx.fillStyle = groundGradient;
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, GAME_HEIGHT - GROUND_Y);

  // Subtle horizon line
  ctx.fillStyle = '#b96e39';
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, 3);

  // Desert props
  drawCactus(150, GROUND_Y + 8, 1.0);
  drawCactus(815, GROUND_Y + 12, 0.85);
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
  const { x, y, width, height, wheelAngle, facing } = buggy;
  const bounce = buggy.grounded && Math.abs(buggy.vx) > 5 ? Math.sin(scene.time * 24) * 1.5 : 0;

  ctx.save();
  ctx.translate(x + width / 2, y + bounce);
  ctx.scale(facing, 1);
  ctx.translate(-width / 2, 0);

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
 * Render the entire frame.
 */
function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawSkyAndSun();
  drawClouds();
  drawDunes();
  drawGround();
  drawBuggy();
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
