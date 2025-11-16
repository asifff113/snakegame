const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const comboElement = document.getElementById('combo');
const comboMeter = document.getElementById('combo-meter');
const speedReadout = document.getElementById('speed-readout');
const nextFruitElement = document.getElementById('next-fruit');
const statusElement = document.getElementById('status');
const boardContainer = document.getElementById('board-container');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');

let highScore = Number(localStorage.getItem('snakeHighScore') || 0);
highScoreElement.textContent = highScore.toLocaleString();

const gridSize = 20;
const tileCount = canvas.width / gridSize;
const COMBO_WINDOW = 4500;
const HYPER_DURATION = 6000;
const BASE_SPEED = 150;
const MIN_SPEED = 55;
const SPECIAL_FRUIT_CHANCE = 0.22;
const ECHO_ORB_INTERVAL = 9500;
const ECHO_ORB_LIFESPAN = 7500;
const ECHO_ORB_VALUE = 18;

let snake = [{ x: 10, y: 10 }];
let food = {};
let dx = 0;
let dy = 0;
let score = 0;
let gameSpeed = BASE_SPEED;
let gameRunning = false;
let gamePaused = false;
let comboMultiplier = 1;
let comboTimer = 0;
let hyperDriftActive = false;
let hyperTimer = 0;
let lastLoopTimestamp = performance.now();
let nextFruitVariant = null;
let slowFieldTimer = 0;
let slowFieldModifier = 0;
let echoOrbs = [];
let echoOrbTimer = 0;

function drawApple(ctx, x, y, size) {
    ctx.save();
    const radius = size * 0.42;
    const appleGradient = ctx.createRadialGradient(
        x - radius * 0.3,
        y - radius * 0.4,
        radius * 0.2,
        x,
        y,
        radius
    );
    appleGradient.addColorStop(0, '#fb7185');
    appleGradient.addColorStop(0.6, '#ef4444');
    appleGradient.addColorStop(1, '#991b1b');
    ctx.fillStyle = appleGradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = size * 0.05;
    ctx.beginPath();
    ctx.moveTo(x, y - radius * 0.95);
    ctx.lineTo(x + size * 0.05, y - radius * 1.35);
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(
        x + radius * 0.45,
        y - radius * 0.95,
        radius * 0.35,
        radius * 0.16,
        Math.PI / 7,
        0,
        Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
}

function drawBanana(ctx, x, y, size) {
    ctx.save();
    const radius = size * 0.55;
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 10);
    const bananaGradient = ctx.createLinearGradient(-radius, 0, radius, 0);
    bananaGradient.addColorStop(0, '#facc15');
    bananaGradient.addColorStop(0.5, '#fbbf24');
    bananaGradient.addColorStop(1, '#f59e0b');
    ctx.fillStyle = bananaGradient;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.9, radius * 0.2);
    ctx.quadraticCurveTo(0, radius * 1.1, radius * 0.9, -radius * 0.05);
    ctx.quadraticCurveTo(radius * 0.6, -radius * 0.6, -radius * 0.4, -radius * 0.65);
    ctx.quadraticCurveTo(-radius, -radius * 0.15, -radius * 0.9, radius * 0.2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(146, 64, 14, 0.6)';
    ctx.lineWidth = size * 0.06;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-radius * 0.8, radius * 0.05);
    ctx.quadraticCurveTo(-radius * 0.2, radius * 0.55, radius * 0.6, -radius * 0.15);
    ctx.stroke();
    ctx.restore();
}

function drawBerry(ctx, x, y, size) {
    ctx.save();
    const berryRadius = size * 0.16;
    const clusterOffsets = [
        { x: 0, y: 0 },
        { x: -berryRadius, y: berryRadius * 0.6 },
        { x: berryRadius, y: berryRadius * 0.6 },
        { x: -berryRadius * 0.8, y: -berryRadius * 0.6 },
        { x: berryRadius * 0.8, y: -berryRadius * 0.6 },
        { x: 0, y: -berryRadius * 1.2 },
    ];
    clusterOffsets.forEach(offset => {
        const gradient = ctx.createRadialGradient(
            x + offset.x - berryRadius * 0.3,
            y + offset.y - berryRadius * 0.3,
            berryRadius * 0.2,
            x + offset.x,
            y + offset.y,
            berryRadius
        );
        gradient.addColorStop(0, '#f9a8d4');
        gradient.addColorStop(1, '#db2777');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x + offset.x, y + offset.y, berryRadius, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.moveTo(x - size * 0.08, y - size * 0.48);
    ctx.quadraticCurveTo(x, y - size * 0.7, x + size * 0.08, y - size * 0.48);
    ctx.quadraticCurveTo(x + size * 0.26, y - size * 0.4, x, y - size * 0.32);
    ctx.quadraticCurveTo(x - size * 0.26, y - size * 0.4, x - size * 0.08, y - size * 0.48);
    ctx.fill();
    ctx.restore();
}

function drawStarfruit(ctx, x, y, size) {
    ctx.save();
    const radius = size * 0.38;
    const spikes = 5;
    const innerRadius = radius * 0.45;
    const gradient = ctx.createRadialGradient(x, y, innerRadius * 0.2, x, y, radius);
    gradient.addColorStop(0, '#fde047');
    gradient.addColorStop(1, '#f97316');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
        const angle = (Math.PI * i) / spikes;
        const r = i % 2 === 0 ? radius : innerRadius;
        ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawLotus(ctx, x, y, size) {
    ctx.save();
    const petals = 6;
    for (let i = 0; i < petals; i++) {
        const angle = (Math.PI * 2 * i) / petals;
        ctx.fillStyle = `rgba(236, 72, 153, ${0.35 + (i / petals) * 0.4})`;
        ctx.beginPath();
        ctx.ellipse(
            x + Math.cos(angle) * size * 0.05,
            y + Math.sin(angle) * size * 0.05,
            size * 0.5,
            size * 0.18,
            angle,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(x, y, size * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawLychee(ctx, x, y, size) {
    ctx.save();
    const gradient = ctx.createRadialGradient(x - size * 0.15, y - size * 0.15, size * 0.1, x, y, size * 0.55);
    gradient.addColorStop(0, '#e0f2fe');
    gradient.addColorStop(0.5, '#bae6fd');
    gradient.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, size * 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(191, 219, 254, 0.9)';
    ctx.lineWidth = size * 0.08;
    for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(x, y, size * (0.3 + i * 0.05), 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
}

function drawComet(ctx, x, y, size) {
    ctx.save();
    const tailLength = size * 1.2;
    const gradient = ctx.createLinearGradient(x - tailLength, y, x + size * 0.2, y);
    gradient.addColorStop(0, 'rgba(248, 250, 252, 0)');
    gradient.addColorStop(0.5, 'rgba(250, 204, 21, 0.5)');
    gradient.addColorStop(1, '#f97316');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(x - tailLength, y - size * 0.25);
    ctx.quadraticCurveTo(x - size * 0.2, y - size * 0.4, x + size * 0.15, y);
    ctx.quadraticCurveTo(x - size * 0.2, y + size * 0.4, x - tailLength, y + size * 0.25);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(x, y, size * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

const fruitVariants = [
    { name: 'Crimson Apple', points: 12, draw: drawApple },
    { name: 'Solar Banana', points: 16, draw: drawBanana },
    { name: 'Berry Burst', points: 20, draw: drawBerry },
    { name: 'Luminous Starfruit', points: 24, draw: drawStarfruit },
];

const specialFruitVariants = [
    {
        name: 'Aurora Lotus',
        points: 32,
        draw: drawLotus,
        special: true,
        effect: () => {
            comboMultiplier = Math.min(comboMultiplier + 2, 12);
            comboTimer = COMBO_WINDOW;
            activateHyperDrift();
            updateComboUI();
            updateStatus('Aurora Lotus surged your neural coils!');
        },
    },
    {
        name: 'Glacier Lychee',
        points: 18,
        draw: drawLychee,
        special: true,
        effect: () => {
            applySlowField(5500);
            updateStatus('Glacier Lychee chilled the arena.');
        },
    },
    {
        name: 'Solar Comet',
        points: 40,
        draw: drawComet,
        special: true,
        effect: () => {
            score += 30;
            updateScoreboard();
            adjustSpeed();
            updateStatus('Solar Comet ignited a score burst!');
        },
    },
];

function getRandomFruitVariant() {
    const pool = Math.random() < SPECIAL_FRUIT_CHANCE ? specialFruitVariants : fruitVariants;
    return pool[Math.floor(Math.random() * pool.length)];
}

function prepareNextFruit() {
    nextFruitVariant = getRandomFruitVariant();
    updateNextFruitHint();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBoardBackground();
    drawEchoOrbs();
    drawFood();
    drawSnake();
}

function moveSnake() {
    if (gamePaused) return;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    if (hyperDriftActive) {
        head.x = (head.x + tileCount) % tileCount;
        head.y = (head.y + tileCount) % tileCount;
    }
    snake.unshift(head);

    // Check if food eaten
    if (head.x === food.x && head.y === food.y) {
        applyComboGain();
        score += food.points * comboMultiplier;
        scoreElement.textContent = score;
        updateScoreboard();
        food.effect?.();
        generateFood();
        adjustSpeed();
    } else {
        snake.pop();
    }

    for (let i = echoOrbs.length - 1; i >= 0; i--) {
        const orb = echoOrbs[i];
        if (head.x === orb.x && head.y === orb.y) {
            handleEchoOrbPickup();
            echoOrbs.splice(i, 1);
        }
    }
}

function checkCollision() {
    const head = snake[0];

    // Wall collision
    if (!hyperDriftActive && (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount)) {
        endGame();
    }

    // Self collision
    for (let i = 1; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            endGame();
        }
    }
}

function generateFood() {
    const variant = nextFruitVariant || getRandomFruitVariant();
    let valid = false;

    while (!valid) {
        const x = Math.floor(Math.random() * tileCount);
        const y = Math.floor(Math.random() * tileCount);
        const overlaps = snake.some(segment => segment.x === x && segment.y === y);
        if (!overlaps) {
            food = {
                x,
                y,
                points: variant.points,
                draw: variant.draw,
                name: variant.name,
                special: variant.special,
                effect: variant.effect,
            };
            valid = true;
        }
    }

    const prefix = variant.special ? '✶' : '';
    updateStatus(`${prefix ? `${prefix} ` : ''}${variant.name} materialized • +${variant.points} pts`);
    prepareNextFruit();
}

function drawBoardBackground() {
    ctx.save();
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#0f172a');
    gradient.addColorStop(0.5, '#151d33');
    gradient.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 1; i < tileCount; i++) {
        ctx.beginPath();
        ctx.moveTo(i * gridSize, 0);
        ctx.lineTo(i * gridSize, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * gridSize);
        ctx.lineTo(canvas.width, i * gridSize);
        ctx.stroke();
    }
    ctx.restore();
}

function drawSnake() {
    if (!snake.length) return;

    const headToTail = snake.map(segment => ({
        x: (segment.x + 0.5) * gridSize,
        y: (segment.y + 0.5) * gridSize,
    }));

    const tailToHead = headToTail.slice().reverse();

    if (tailToHead.length === 1) {
        drawSnakeHead(headToTail[0], headToTail[0]);
        return;
    }

    const renderPoints = smoothPath(tailToHead, 3);
    const bodyPath = createSnakeBodyPath(renderPoints);
    const tail = renderPoints[0];
    const head = renderPoints[renderPoints.length - 1];

    ctx.save();
    const bodyGradient = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
    bodyGradient.addColorStop(0, '#431212');
    bodyGradient.addColorStop(0.25, '#7f1d1d');
    bodyGradient.addColorStop(0.65, '#f87171');
    bodyGradient.addColorStop(1, '#fee2e2');
    ctx.fillStyle = bodyGradient;
    ctx.shadowColor = 'rgba(248, 113, 113, 0.35)';
    ctx.shadowBlur = 26;
    ctx.fill(bodyPath);

    const rimGradient = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
    rimGradient.addColorStop(0, 'rgba(248, 113, 113, 0.6)');
    rimGradient.addColorStop(1, 'rgba(254, 242, 242, 0.8)');
    ctx.strokeStyle = rimGradient;
    ctx.lineWidth = gridSize * 0.18;
    ctx.lineJoin = 'round';
    ctx.stroke(bodyPath);
    ctx.restore();

    drawDorsalStripe(renderPoints);
    drawBellyHighlight(renderPoints);
    drawScaleSheen(renderPoints);
    drawContourBands(renderPoints);

    const neck = headToTail[1] || headToTail[0];
    drawSnakeHead(headToTail[0], neck);
    drawSnakeTail(tail);
}

function drawSnakeHead(headPosition, neckPosition) {
    ctx.save();
    const direction = {
        x: headPosition.x - neckPosition.x,
        y: headPosition.y - neckPosition.y,
    };
    const length = Math.hypot(direction.x, direction.y) || 1;
    direction.x /= length;
    direction.y /= length;
    const rotation = Math.atan2(direction.y, direction.x);

    ctx.translate(headPosition.x, headPosition.y);
    ctx.rotate(rotation);

    const headRadius = gridSize * 0.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, headRadius, gridSize * 0.48, 0, 0, Math.PI * 2);
    const headGradient = ctx.createLinearGradient(-headRadius, 0, headRadius, 0);
    headGradient.addColorStop(0, '#450a0a');
    headGradient.addColorStop(0.55, '#dc2626');
    headGradient.addColorStop(1, '#fee2e2');
    ctx.fillStyle = headGradient;
    ctx.shadowColor = 'rgba(248, 113, 113, 0.6)';
    ctx.shadowBlur = 28;
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(-gridSize * 0.14, -gridSize * 0.18, gridSize * 0.07, gridSize * 0.18, 0, 0, Math.PI * 2);
    ctx.ellipse(-gridSize * 0.14, gridSize * 0.18, gridSize * 0.07, gridSize * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fee2e2';
    ctx.beginPath();
    ctx.arc(-gridSize * 0.11, -gridSize * 0.15, gridSize * 0.04, 0, Math.PI * 2);
    ctx.arc(-gridSize * 0.11, gridSize * 0.15, gridSize * 0.04, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = gridSize * 0.06;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headRadius * 0.9, 0);
    ctx.lineTo(headRadius * 1.32, 0);
    ctx.moveTo(headRadius * 1.32, 0);
    ctx.lineTo(headRadius * 1.52, gridSize * 0.12);
    ctx.moveTo(headRadius * 1.32, 0);
    ctx.lineTo(headRadius * 1.52, -gridSize * 0.12);
    ctx.stroke();

    ctx.restore();
}

function drawSnakeTail(tailPosition) {
    ctx.save();
    const radius = gridSize * 0.32;
    const tailGradient = ctx.createRadialGradient(
        tailPosition.x,
        tailPosition.y,
        radius * 0.2,
        tailPosition.x,
        tailPosition.y,
        radius
    );
    tailGradient.addColorStop(0, '#450a0a');
    tailGradient.addColorStop(1, '#991b1b');
    ctx.fillStyle = tailGradient;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(tailPosition.x, tailPosition.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawFood() {
    if (!food.draw) return;
    const centerX = food.x * gridSize + gridSize / 2;
    const centerY = food.y * gridSize + gridSize / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(248, 250, 252, 0.45)';
    ctx.shadowBlur = 22;
    food.draw(ctx, centerX, centerY, gridSize);
    ctx.restore();
}

function gameLoop() {
    if (!gameRunning) return;

    const now = performance.now();
    const delta = now - lastLoopTimestamp;
    lastLoopTimestamp = now;

    moveSnake();
    checkCollision();
    draw();
    handleTimers(delta);

    setTimeout(gameLoop, gameSpeed);
}

function startGame() {
    if (gameRunning) return;

    // Reset game state
    snake = [{ x: 10, y: 10 }];
    dx = 1;
    dy = 0;
    score = 0;
    gameSpeed = BASE_SPEED;
    gameRunning = true;
    gamePaused = false;
    comboMultiplier = 1;
    comboTimer = 0;
    hyperDriftActive = false;
    hyperTimer = 0;
    slowFieldTimer = 0;
    slowFieldModifier = 0;
    echoOrbs = [];
    echoOrbTimer = 0;
    boardContainer?.classList.remove('hyper-active');
    pauseBtn.textContent = 'Pause';

    updateStatus('Neural link established. Glide true.');
    scoreElement.textContent = score;
    updateScoreboard();
    updateComboUI();
    prepareNextFruit();
    generateFood();
    lastLoopTimestamp = performance.now();
    gameLoop();
}

function pauseGame() {
    if (!gameRunning) return;
    gamePaused = !gamePaused;
    pauseBtn.textContent = gamePaused ? 'Resume' : 'Pause';
    updateStatus(gamePaused ? 'Systems on standby.' : 'Trajectory resumed.');
}

function endGame() {
    gameRunning = false;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        highScoreElement.textContent = highScore.toLocaleString();
    }
    updateStatus('Mission failed. Recalibrate and try again.');
    alert(`Game Over! Your score: ${score}`);
}

function applyComboGain() {
    comboTimer = COMBO_WINDOW;
    comboMultiplier = Math.min(comboMultiplier + 1, 12);
    updateComboUI();
    if (comboMultiplier >= 4 && !hyperDriftActive) {
        activateHyperDrift();
    }
}

function adjustSpeed() {
    const progress = Math.min(1, score / 400);
    const comboBoost = Math.min(30, (comboMultiplier - 1) * 1.6);
    let calculated = BASE_SPEED - progress * 70 - comboBoost;
    calculated = Math.max(MIN_SPEED, calculated);
    calculated += slowFieldModifier;
    gameSpeed = Math.min(calculated, 240);
    updateSpeedReadout();
}

function handleTimers(delta) {
    if (comboTimer > 0) {
        comboTimer = Math.max(0, comboTimer - delta);
        if (comboTimer === 0 && comboMultiplier > 1) {
            comboMultiplier = 1;
            updateStatus('Combo chain lost. Keep the flow.');
            updateComboUI();
        } else {
            updateComboUI();
        }
    }

    if (hyperDriftActive) {
        hyperTimer -= delta;
        if (hyperTimer <= 0) {
            deactivateHyperDrift();
        }
    }

    if (slowFieldTimer > 0) {
        slowFieldTimer = Math.max(0, slowFieldTimer - delta);
        if (slowFieldTimer === 0 && slowFieldModifier > 0) {
            slowFieldModifier = 0;
            adjustSpeed();
            updateStatus('Temperature normalized. Flow steady.');
        }
    }

    echoOrbTimer += delta;
    if (echoOrbTimer >= ECHO_ORB_INTERVAL) {
        echoOrbTimer = 0;
        spawnEchoOrb();
    }

    for (let i = echoOrbs.length - 1; i >= 0; i--) {
        echoOrbs[i].lifespan -= delta;
        if (echoOrbs[i].lifespan <= 0) {
            echoOrbs.splice(i, 1);
        }
    }
}

function activateHyperDrift() {
    hyperDriftActive = true;
    hyperTimer = HYPER_DURATION;
    boardContainer?.classList.add('hyper-active');
    updateStatus('Hyper Drift online – walls bend to you.');
}

function deactivateHyperDrift() {
    hyperDriftActive = false;
    boardContainer?.classList.remove('hyper-active');
    updateStatus('Stabilizing trajectory...');
}

function updateComboUI() {
    if (!comboElement || !comboMeter) return;
    comboElement.textContent = `${comboMultiplier}x`;
    const width = comboMultiplier > 1 ? (comboTimer / COMBO_WINDOW) * 100 : 0;
    comboMeter.style.width = `${Math.min(100, width)}%`;
    comboMeter.style.opacity = comboMultiplier > 1 ? '1' : '0.35';
}

function updateSpeedReadout() {
    if (!speedReadout) return;
    const fps = Math.round(1000 / gameSpeed);
    speedReadout.textContent = `${getVelocityTier(fps)} • ${fps} fps`;
}

function getVelocityTier(fps) {
    if (fps < 8) return 'Idle';
    if (fps < 12) return 'Cruise';
    if (fps < 16) return 'Flux';
    if (fps < 22) return 'Pulse';
    return 'Hyper';
}

function updateNextFruitHint() {
    if (!nextFruitElement) return;
    if (!nextFruitVariant) {
        nextFruitElement.textContent = 'Calibrating...';
        return;
    }
    const indicator = nextFruitVariant.special ? '✶ ' : '';
    nextFruitElement.textContent = `${indicator}${nextFruitVariant.name} • +${nextFruitVariant.points}`;
}

function updateStatus(message) {
    if (!statusElement) return;
    statusElement.textContent = message;
}

function updateScoreboard() {
    scoreElement.textContent = score.toLocaleString();
}

// Event listeners
startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', pauseGame);

document.addEventListener('keydown', e => {
    if (e.code === 'Space') {
        e.preventDefault();
        if (!gameRunning) {
            startGame();
        } else {
            pauseGame();
        }
        return;
    }

    if (!gameRunning || gamePaused) return;

    switch (e.key) {
        case 'ArrowUp':
            if (dy === 0) {
                dx = 0;
                dy = -1;
            }
            break;
        case 'ArrowDown':
            if (dy === 0) {
                dx = 0;
                dy = 1;
            }
            break;
        case 'ArrowLeft':
            if (dx === 0) {
                dx = -1;
                dy = 0;
            }
            break;
        case 'ArrowRight':
            if (dx === 0) {
                dx = 1;
                dy = 0;
            }
            break;
    }
});

prepareNextFruit();
generateFood();
updateComboUI();
updateSpeedReadout();
draw();

function smoothPath(points, subdivisions = 3) {
    if (points.length < 3) {
        return points.slice();
    }

    const smoothed = [];
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[Math.max(0, i - 1)];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[Math.min(points.length - 1, i + 2)];
        for (let j = 0; j < subdivisions; j++) {
            const t = j / subdivisions;
            smoothed.push(catmullRom(p0, p1, p2, p3, t));
        }
    }
    smoothed.push(points[points.length - 1]);
    return smoothed;
}

function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return {
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
    };
}

function createSnakeBodyPath(points) {
    const leftSide = [];
    const rightSide = [];

    for (let i = 0; i < points.length; i++) {
        const prev = points[i - 1] || points[i];
        const next = points[i + 1] || points[i];
        let dirX = next.x - prev.x;
        let dirY = next.y - prev.y;
        const len = Math.hypot(dirX, dirY) || 1;
        dirX /= len;
        dirY /= len;
        const normal = { x: -dirY, y: dirX };
        const t = i / Math.max(1, points.length - 1);
        const width = getBodyWidth(t);
        const half = width / 2;
        leftSide.push({
            x: points[i].x + normal.x * half,
            y: points[i].y + normal.y * half,
        });
        rightSide.push({
            x: points[i].x - normal.x * half,
            y: points[i].y - normal.y * half,
        });
    }

    const path = new Path2D();
    if (!leftSide.length) {
        return path;
    }

    path.moveTo(leftSide[0].x, leftSide[0].y);
    for (let i = 1; i < leftSide.length; i++) {
        path.lineTo(leftSide[i].x, leftSide[i].y);
    }
    for (let i = rightSide.length - 1; i >= 0; i--) {
        path.lineTo(rightSide[i].x, rightSide[i].y);
    }
    path.closePath();
    return path;
}

function getBodyWidth(t) {
    const minWidth = gridSize * 0.28;
    const maxWidth = gridSize * 1.05;
    const curve = Math.sin(Math.PI * Math.max(0, Math.min(1, t))) ** 0.85;
    return minWidth + (maxWidth - minWidth) * curve;
}

function drawContourBands(points) {
    if (points.length < 3) return;
    ctx.save();
    const offsets = [-gridSize * 0.32, gridSize * 0.32];
    const colors = ['rgba(255, 255, 255, 0.08)', 'rgba(248, 113, 113, 0.35)'];
    offsets.forEach((offset, index) => {
        const offsetPoints = getOffsetPath(points, offset);
        if (!offsetPoints.length) return;
        ctx.strokeStyle = colors[index];
        ctx.lineWidth = gridSize * 0.14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(offsetPoints[0].x, offsetPoints[0].y);
        for (let i = 1; i < offsetPoints.length; i++) {
            ctx.lineTo(offsetPoints[i].x, offsetPoints[i].y);
        }
        ctx.stroke();
    });
    ctx.restore();
}

function drawDorsalStripe(points) {
    if (points.length < 2) return;
    ctx.save();
    const gradient = ctx.createLinearGradient(points[0].x, points[0].y, points[points.length - 1].x, points[points.length - 1].y);
    gradient.addColorStop(0, 'rgba(248, 113, 113, 0.4)');
    gradient.addColorStop(1, 'rgba(255, 241, 242, 0.35)');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = gridSize * 0.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
    ctx.restore();
}

function drawBellyHighlight(points) {
    if (points.length < 2) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 226, 226, 0.45)';
    ctx.lineWidth = gridSize * 0.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
    ctx.restore();
}

function drawScaleSheen(points) {
    if (points.length < 3) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = gridSize * 0.12;
    ctx.lineCap = 'round';
    ctx.setLineDash([gridSize * 0.4, gridSize * 0.45]);
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);
}

function applySlowField(duration) {
    slowFieldTimer = duration;
    slowFieldModifier = 35;
    adjustSpeed();
}

function getOffsetPath(points, distance) {
    const offsetPoints = [];
    for (let i = 0; i < points.length; i++) {
        const prev = points[i - 1] || points[i];
        const next = points[i + 1] || points[i];
        let dirX = next.x - prev.x;
        let dirY = next.y - prev.y;
        const len = Math.hypot(dirX, dirY) || 1;
        dirX /= len;
        dirY /= len;
        const normal = { x: -dirY, y: dirX };
        offsetPoints.push({
            x: points[i].x + normal.x * distance,
            y: points[i].y + normal.y * distance,
        });
    }
    return offsetPoints;
}

function drawEchoOrbs() {
    if (!echoOrbs.length) return;
    echoOrbs.forEach(orb => {
        const centerX = (orb.x + 0.5) * gridSize;
        const centerY = (orb.y + 0.5) * gridSize;
        const radius = gridSize * 0.35;
        const gradient = ctx.createRadialGradient(centerX, centerY, radius * 0.2, centerX, centerY, radius);
        gradient.addColorStop(0, 'rgba(248, 113, 113, 0.85)');
        gradient.addColorStop(1, 'rgba(190, 24, 93, 0.15)');
        ctx.save();
        ctx.globalAlpha = Math.max(0.4, orb.lifespan / ECHO_ORB_LIFESPAN);
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = gridSize * 0.08;
        ctx.stroke();
        ctx.restore();
    });
}

function spawnEchoOrb() {
    let attempts = 0;
    while (attempts < 80) {
        const x = Math.floor(Math.random() * tileCount);
        const y = Math.floor(Math.random() * tileCount);
        const overlapsSnake = snake.some(segment => segment.x === x && segment.y === y);
        const overlapsFood = food.x === x && food.y === y;
        const overlapsOrb = echoOrbs.some(orb => orb.x === x && orb.y === y);
        if (!overlapsSnake && !overlapsFood && !overlapsOrb) {
            echoOrbs.push({ x, y, lifespan: ECHO_ORB_LIFESPAN });
            updateStatus('Echo Orb materialized. Trace it for resonance.');
            return;
        }
        attempts++;
    }
}

function handleEchoOrbPickup() {
    comboMultiplier = Math.min(12, comboMultiplier + 1);
    comboTimer = COMBO_WINDOW;
    score += ECHO_ORB_VALUE * comboMultiplier;
    updateComboUI();
    updateScoreboard();
    adjustSpeed();
    updateStatus('Echo Orb amplified your curvature.');
}
