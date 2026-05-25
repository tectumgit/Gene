// Snatris - Snake + Tetris Hybrid

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const gameOverScreen = document.getElementById('game-over');
const restartBtn = document.getElementById('restart-btn');

// Game Constants
const COLS = 10;
const ROWS = 20;
let BLOCK_SIZE = 30; // Will be calculated based on screen size

// Colors
const COLOR_BG = '#1e1e1e';
const COLOR_GRID = '#2a2a2a';
const COLOR_SNAKE_HEAD = '#00ffcc';
const COLOR_SNAKE_BODY = '#00cca3';
const COLOR_FOOD = '#ff3366';
const COLOR_BLOCK = '#787878'; // Frozen blocks

// Game State
let grid = []; // 2D array for tetris-like frozen blocks
let snake = []; // Array of {x, y} coordinates
let dx = 0;
let dy = 1; // Start moving down
let food = null;
let score = 0;
let gameLoopInterval = null;
let isGameOver = false;
let moveInterval = 150; // Milliseconds between moves
let lastMoveTime = 0;

function init() {
    // Setup Canvas size based on window
    const container = document.getElementById('game-container');
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    // Calculate block size to fit 10x20 grid
    const maxBlockWidth = Math.floor(containerWidth / COLS);
    const maxBlockHeight = Math.floor(containerHeight / ROWS);
    BLOCK_SIZE = Math.min(maxBlockWidth, maxBlockHeight);

    canvas.width = COLS * BLOCK_SIZE;
    canvas.height = ROWS * BLOCK_SIZE;

    // Reset game variables
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));

    // Start snake in top middle
    snake = [
        { x: Math.floor(COLS / 2), y: 2 },
        { x: Math.floor(COLS / 2), y: 1 },
        { x: Math.floor(COLS / 2), y: 0 }
    ];
    dx = 0;
    dy = 1;
    score = 0;
    isGameOver = false;
    updateScore();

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
    while (!validSpot) {
        newFoodX = Math.floor(Math.random() * COLS);
        newFoodY = Math.floor(Math.random() * ROWS);

        // Check if spot is free
        if (grid[newFoodY][newFoodX] === 0 && !snake.some(segment => segment.x === newFoodX && segment.y === newFoodY)) {
            validSpot = true;
        }
    }
    food = { x: newFoodX, y: newFoodY };
}

function checkCollision(head) {
    // Wall collision
    if (head.x < 0 || head.x >= COLS || head.y >= ROWS) {
        return true;
    }

    // Snake self collision (ignoring the very tail as it will move)
    for (let i = 0; i < snake.length - 1; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }

    // Frozen block collision
    if (head.y >= 0 && grid[head.y][head.x] !== 0) {
        return true;
    }

    return false;
}

function freezeSnake() {
    for (let segment of snake) {
        if (segment.y >= 0 && segment.y < ROWS) {
            grid[segment.y][segment.x] = 1; // 1 represents a frozen block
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
            // Remove line
            grid.splice(r, 1);
            // Add new empty line at top
            grid.unshift(Array(COLS).fill(0));
            linesCleared++;
            r++; // Check the new row that fell into this position
        }
    }

    if (linesCleared > 0) {
        score += linesCleared * 100;
        updateScore();
        // Speed up slightly
        moveInterval = Math.max(50, moveInterval - 2);
    }
}

function checkGameOver() {
    // If any block in the top row is filled, or snake starts inside a block
    for (let c = 0; c < COLS; c++) {
        if (grid[0][c] !== 0) return true;
    }
    return false;
}

function spawnNewSnake() {
    snake = [
        { x: Math.floor(COLS / 2), y: 2 },
        { x: Math.floor(COLS / 2), y: 1 },
        { x: Math.floor(COLS / 2), y: 0 }
    ];
    dx = 0;
    dy = 1;

    // If spawning inside block, game over immediately
    if (checkCollision(snake[0])) {
        gameOver();
    }
}

function updateScore() {
    scoreElement.textContent = score;
}

function gameOver() {
    isGameOver = true;
    gameOverScreen.classList.remove('hidden');
}

function update() {
    if (isGameOver) return;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Prevent moving backwards (e.g., if going left, can't immediately go right)
    // Wait, the input handler should handle that, but let's be safe

    if (checkCollision(head)) {
        freezeSnake();
        checkLines();
        if (checkGameOver()) {
            gameOver();
        } else {
            spawnNewSnake();
        }
        return;
    }

    snake.unshift(head);

    // Check food
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        updateScore();
        spawnFood();
    } else {
        snake.pop(); // Remove tail if not eating
    }
}

function draw() {
    // Clear canvas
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
    // Prevent 180-degree turns
    if (dx === -newDx && dy === -newDy && snake.length > 1) return;
    dx = newDx;
    dy = newDy;
}

document.addEventListener('keydown', (e) => {
    if (isGameOver) return;
    switch(e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            handleDirection(0, -1);
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            handleDirection(0, 1);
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
        if (Math.abs(deltaX) > 30) { // Threshold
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
            } else {
                handleDirection(0, -1); // Up
            }
        }
    }
}, false);

restartBtn.addEventListener('click', init);

// Start game
window.addEventListener('resize', () => {
    // Could re-calculate block size on resize, but simple init is fine for now
    if(!isGameOver) init();
});
init();
