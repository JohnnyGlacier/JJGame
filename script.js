const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');
const startButton = document.getElementById('startButton');
const restartButton = document.getElementById('restartButton');
const levelLabel = document.getElementById('levelLabel');

const groundY = canvas.height - 70;
const gravity = 1100;
const jumpForce = 590;
const moveSpeed = 240;
const jumpCooldown = 0.07;
const worldWidth = 1100;

const levels = [
  {
    name: 'Level 1',
    goalX: 900,
    obstacles: [
      { x: 280, y: groundY - 85, w: 70, h: 85 },
      { x: 500, y: groundY - 130, w: 70, h: 130 },
      { x: 760, y: groundY - 96, w: 70, h: 96 }
    ]
  },
  {
    name: 'Level 2',
    goalX: 900,
    obstacles: [
      { x: 220, y: groundY - 75, w: 60, h: 75 },
      { x: 430, y: groundY - 150, w: 80, h: 150 },
      { x: 660, y: groundY - 92, w: 60, h: 92 },
      { x: 830, y: groundY - 115, w: 68, h: 115 }
    ]
  },
  {
    name: 'Level 3',
    goalX: 900,
    obstacles: [
      { x: 180, y: groundY - 70, w: 55, h: 70 },
      { x: 360, y: groundY - 165, w: 60, h: 165 },
      { x: 580, y: groundY - 95, w: 60, h: 95 },
      { x: 750, y: groundY - 140, w: 70, h: 140 },
      { x: 920, y: groundY - 80, w: 55, h: 80 }
    ]
  }
];

let levelIndex = 0;
let player = {
  x: 40,
  y: groundY - 28,
  r: 20,
  vx: moveSpeed,
  vy: 0,
  grounded: true
};
let obstacles = [];
let goal = { x: 900, y: groundY - 110, w: 34, h: 110 };
let gameState = 'ready';
let lastTime = 0;
let keys = { jump: false };
let cameraX = 0;
let jumpTimer = 0;

function resetLevel() {
  const level = levels[levelIndex];
  player = {
    x: 40,
    y: groundY - 28,
    r: 20,
    vx: moveSpeed,
    vy: 0,
    grounded: true
  };
  obstacles = level.obstacles.map((block) => ({ ...block }));
  goal = { x: level.goalX, y: groundY - 110, w: 34, h: 110 };
  gameState = 'playing';
  cameraX = 0;
  jumpTimer = 0;
  overlay.classList.remove('visible');
  levelLabel.textContent = level.name;
}

function startGame() {
  levelIndex = 0;
  resetLevel();
}

function showOverlay(title, text, buttonLabel) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  startButton.textContent = buttonLabel;
  overlay.classList.add('visible');
}

function nextLevel() {
  if (levelIndex < levels.length - 1) {
    levelIndex += 1;
    resetLevel();
    showOverlay('Nice jump!', `You cleared ${levels[levelIndex - 1].name}. Prepare for the next challenge.`, 'Continue');
  } else {
    gameState = 'won';
    showOverlay('You win!', 'You made it to the end of every level. Press restart to play again.', 'Play Again');
  }
}

function loseGame() {
  gameState = 'lost';
  showOverlay('Try again!', 'The ball hit an obstacle. Press restart or start again to try the level.', 'Try Again');
}

function jump() {
  if (gameState === 'playing' && player.grounded && jumpTimer <= 0) {
    player.grounded = false;
    player.vy = -jumpForce;
    jumpTimer = jumpCooldown;
  }
}

function update(delta) {
  if (gameState !== 'playing') {
    return;
  }

  if (jumpTimer > 0) {
    jumpTimer -= delta;
  }

  if (keys.jump) {
    jump();
    keys.jump = false;
  }

  player.vy += gravity * delta;
  player.y += player.vy * delta;
  player.x += player.vx * delta;

  if (player.y + player.r >= groundY) {
    player.y = groundY - player.r;
    player.vy = 0;
    player.grounded = true;
  }

  for (const block of obstacles) {
    const prevBottom = player.y + player.r;
    const obstacleTop = block.y;
    const isLandingOnTop = player.vy >= 0 && prevBottom <= obstacleTop + 12 && player.y + player.r - player.vy * delta >= obstacleTop;

    if (circleRectCollision(player, block)) {
      if (isLandingOnTop) {
        player.y = obstacleTop - player.r;
        player.vy = 0;
        player.grounded = true;
      } else if (player.x + player.r > block.x && player.x - player.r < block.x + block.w) {
        player.y = obstacleTop - player.r;
        player.vy = 0;
        player.grounded = true;
      } else {
        loseGame();
        return;
      }
    }
  }

  if (player.x + player.r > goal.x) {
    nextLevel();
  }

  cameraX = Math.min(Math.max(player.x - canvas.width * 0.33, 0), Math.max(0, worldWidth - canvas.width));
}

function circleRectCollision(player, rect) {
  const closestX = Math.max(rect.x, Math.min(player.x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(player.y, rect.y + rect.h));
  const dx = player.x - closestX;
  const dy = player.y - closestY;
  return dx * dx + dy * dy <= player.r * player.r;
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#7dd3fc');
  gradient.addColorStop(0.45, '#38bdf8');
  gradient.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, worldWidth, canvas.height);

  ctx.fillStyle = '#fef3c7';
  for (let i = 0; i < 9; i += 1) {
    const x = 80 + i * 140;
    const y = 120 + ((i % 3) * 35);
    ctx.beginPath();
    ctx.arc(x, y, 20 + (i % 2) * 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround() {
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, groundY, worldWidth, canvas.height - groundY);
  ctx.fillStyle = '#166534';
  ctx.fillRect(0, groundY, worldWidth, 18);
}

function drawObstacles() {
  ctx.fillStyle = '#ef4444';
  for (const block of obstacles) {
    ctx.fillRect(block.x, block.y, block.w, block.h);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(block.x + 8, block.y + 8, block.w - 16, 8);
    ctx.fillStyle = '#ef4444';
  }
}

function drawGoal() {
  ctx.fillStyle = '#facc15';
  ctx.fillRect(goal.x, goal.y, goal.w, goal.h);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(goal.x + 8, goal.y + 8, goal.w - 16, goal.h - 16);
}

function drawPlayer() {
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(player.x - 6, player.y - 6, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
}

function draw() {
  ctx.save();
  ctx.translate(-cameraX, 0);
  drawBackground();
  drawGround();
  drawObstacles();
  drawGoal();
  drawPlayer();
  ctx.restore();
}

function loop(timestamp) {
  if (!lastTime) {
    lastTime = timestamp;
  }
  const delta = Math.min((timestamp - lastTime) / 1000, 0.035);
  lastTime = timestamp;

  update(delta);
  draw();
  requestAnimationFrame(loop);
}

function handleKeyDown(event) {
  if (event.code === 'Space' || event.code === 'ArrowUp') {
    event.preventDefault();
    keys.jump = true;
  }

  if (event.code === 'Enter' && gameState !== 'playing') {
    startGame();
  }
}

startButton.addEventListener('click', startGame);
restartButton.addEventListener('click', startGame);
window.addEventListener('keydown', handleKeyDown);
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space' || event.code === 'ArrowUp') {
    keys.jump = false;
  }
});

requestAnimationFrame(loop);
