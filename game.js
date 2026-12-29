const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Logical canvas dimensions (16:9)
const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const GROUND_Y = 420;

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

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
 * Render the entire frame.
 */
function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawSkyAndSun();
  drawClouds();
  drawDunes();
  drawGround();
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
