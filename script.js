// Snatris - Falling Snake Tetris Hybrid

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const gameOverScreen = document.getElementById('game-over');
const restartBtn = document.getElementById('restart-btn');

// Game Constants
const COLS = 10;
const ROWS = 20;
let BLOCK_SIZE = 30;

// Colors
const COLOR_BG = '#1e1e1e';
const COLOR_GRID = '#2a2a2a';
const COLOR_SNAKE_HEAD = '#00ffcc';
const COLOR_SNAKE_BODY = '#00cca3';
const COLOR_FOOD = '#ff3366';
const COLOR_BLOCK = '#787878';

// Game State
let grid = [];
let snake = [];
let dx = 0;
let dy = 1;
let food = null;
let score = 0;
let gameLoopInterval = null;
let isGameOver = false;
let moveInterval = 150;
let lastMoveTime = 0;

function init() {
    const container = document.getElementById('game-container');
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    const maxBlockWidth = Math.floor(containerWidth / COLS);
    const maxBlockHeight = Math.floor(containerHeight / ROWS);
    BLOCK_SIZE = Math.min(maxBlockWidth, maxBlockHeight);

    canvas.width = COLS * BLOCK_SIZE;
    canvas.height = ROWS * BLOCK_SIZE;

    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    score = 0;
    isGameOver = false;
    updateScore();

    spawnNewSnake();
    spawnFood();

    gameOverScreen.classList.add('hidden');

    if (gameLoopInterval) cancelAnimationFrame(gameLoopInterval);
    lastMoveTime = performance.now();
    gameLoopInterval = requestAnimationFrame(gameLoop);
}

function drawGrid() {
    ctx.strokeStyle = COLOR_GRID;
    ctx.lineWidth = 1;
    for (let i = 0; i <= COLS; i++) {
        ctx.beginPath();
        ctx.moveTo(i * BLOCK_SIZE, 0);
        ctx.lineTo(i * BLOCK_SIZE, canvas.height);
        ctx.stroke();
    }
    for (let i = 0; i <= ROWS; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * BLOCK_SIZE);
        ctx.lineTo(canvas.width, i * BLOCK_SIZE);
        ctx.stroke();
    }
}

function drawRect(x, y, color, isRounded = false) {
    ctx.fillStyle = color;
    if (isRounded) {
        const radius = BLOCK_SIZE * 0.2;
        ctx.beginPath();
        ctx.roundRect(x * BLOCK_SIZE + 1, y * BLOCK_SIZE + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2, radius);
        ctx.fill();
    } else {
        ctx.fillRect(x * BLOCK_SIZE + 1, y * BLOCK_SIZE + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
    }
}

function spawnFood() {
    let validSpot = false;
    let newFoodX, newFoodY;
    let attempts = 0;

    while (!validSpot && attempts < 100) {
        newFoodX = Math.floor(Math.random() * COLS);
        newFoodY = Math.floor(Math.random() * ROWS);

        if (grid[newFoodY][newFoodX] === 0 && !snake.some(segment => segment.x === newFoodX && segment.y === newFoodY)) {
            validSpot = true;
        }
        attempts++;
    }

    if (validSpot) {
        food = { x: newFoodX, y: newFoodY };
    } else {
        food = null; // No place for food
    }
}

function spawnNewSnake() {
    // Start snake at top center, going down
    snake = [
        { x: Math.floor(COLS / 2), y: 0 } // Just a head initially or small snake
    ];
    dx = 0;
    dy = 1; // Always falling down

    // Check if spawn location is blocked
    if (grid[snake[0].y][snake[0].x] !== 0) {
        gameOver();
    }
}

function freezeSnake() {
    for (let segment of snake) {
        if (segment.y >= 0 && segment.y < ROWS) {
            grid[segment.y][segment.x] = 1;
        }
    }
}

function checkLines() {
    let linesCleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
        let isLineFull = true;
        for (let c = 0; c < COLS; c++) {
            if (grid[r][c] === 0) {
                isLineFull = false;
                break;
            }
        }

        if (isLineFull) {
            grid.splice(r, 1);
            grid.unshift(Array(COLS).fill(0));
            linesCleared++;
            r++;
        }
    }

    if (linesCleared > 0) {
        score += linesCleared * 100;
        updateScore();
        moveInterval = Math.max(50, moveInterval - 2);
    }
}

function updateScore() {
    scoreElement.textContent = score;
}

function gameOver() {
    isGameOver = true;
    gameOverScreen.classList.remove('hidden');
}

function isCollision(x, y) {
    // Wall collision (left, right, bottom)
    if (x < 0 || x >= COLS || y >= ROWS) {
        return true;
    }

    // Frozen block collision
    if (y >= 0 && grid[y][x] !== 0) {
        return true;
    }

    // Snake self collision (ignoring tail tip as it moves, unless growing, but we simplify here)
    for (let i = 0; i < snake.length - 1; i++) {
        if (x === snake[i].x && y === snake[i].y) {
            return true;
        }
    }

    return false;
}

function update() {
    if (isGameOver) return;

    let nextX = snake[0].x + dx;
    let nextY = snake[0].y + dy;

    // If moving horizontally and hit a wall/block, we don't freeze, we just stop horizontal movement and force downward movement.
    // Like in Tetris, you hit a wall, you just stop sliding.
    if (dx !== 0 && isCollision(nextX, nextY)) {
        // Can't move horizontally, force gravity (down)
        dx = 0;
        dy = 1;
        nextX = snake[0].x + dx;
        nextY = snake[0].y + dy;
    }

    // If still collision moving down (or horizontal hit self/bottom), we freeze
    if (isCollision(nextX, nextY)) {
        freezeSnake();
        checkLines();
        spawnNewSnake();
        return;
    }

    const head = { x: nextX, y: nextY };
    snake.unshift(head);

    // Check food
    if (food && head.x === food.x && head.y === food.y) {
        score += 10;
        updateScore();
        spawnFood();
        // Snake grows, so we don't pop the tail
    } else {
        snake.pop(); // Remove tail
    }

    // Reset to gravity (down) after horizontal move
    if (dx !== 0) {
        dx = 0;
        dy = 1;
    }
}

function draw() {
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawGrid();

    // Draw Frozen Blocks
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (grid[r][c] !== 0) {
                drawRect(c, r, COLOR_BLOCK);
            }
        }
    }

    // Draw Food
    if (food) {
        drawRect(food.x, food.y, COLOR_FOOD, true);
    }

    // Draw Snake
    for (let i = 0; i < snake.length; i++) {
        let segment = snake[i];
        let color = i === 0 ? COLOR_SNAKE_HEAD : COLOR_SNAKE_BODY;
        drawRect(segment.x, segment.y, color, true);
    }
}

function gameLoop(timestamp) {
    if (isGameOver) return;

    const deltaTime = timestamp - lastMoveTime;

    if (deltaTime > moveInterval) {
        update();
        lastMoveTime = timestamp;
    }

    draw();
    gameLoopInterval = requestAnimationFrame(gameLoop);
}

// Input Handling
let touchStartX = 0;
let touchStartY = 0;

function handleDirection(newDx, newDy) {
    // Only allow Left, Right, Down (speed up fall). No Up.
    // Also, don't allow reversing if snake is length > 1
    if (newDy === -1) return; // Disallow Up entirely

    // If moving left/right, and snake is long, ensure we don't turn into our neck
    if (snake.length > 1) {
        let neck = snake[1];
        let head = snake[0];
        if (head.x + newDx === neck.x && head.y + newDy === neck.y) {
            return;
        }
    }

    dx = newDx;
    dy = newDy;
}

document.addEventListener('keydown', (e) => {
    if (isGameOver) return;
    switch(e.key) {
        case 'ArrowDown':
        case 's':
        case 'S':
            handleDirection(0, 1); // Speed up fall
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            handleDirection(-1, 0);
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            handleDirection(1, 0);
            break;
    }
});

// Touch controls for mobile
document.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
}, false);

document.addEventListener('touchend', (e) => {
    if (isGameOver) return;
    let touchEndX = e.changedTouches[0].screenX;
    let touchEndY = e.changedTouches[0].screenY;

    let deltaX = touchEndX - touchStartX;
    let deltaY = touchEndY - touchStartY;

    if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // Horizontal swipe
        if (Math.abs(deltaX) > 30) {
            if (deltaX > 0) {
                handleDirection(1, 0); // Right
            } else {
                handleDirection(-1, 0); // Left
            }
        }
    } else {
        // Vertical swipe
        if (Math.abs(deltaY) > 30) {
            if (deltaY > 0) {
                handleDirection(0, 1); // Down
            }
        }
    }
}, false);

restartBtn.addEventListener('click', init);

window.addEventListener('resize', () => {
    if(!isGameOver) init();
});
init();
