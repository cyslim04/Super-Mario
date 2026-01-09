const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- 1. 物理参数深度调优 (解决跳跃过快问题) ---
const GRAVITY = 0.4; // 原来是 0.6 -> 调小重力，让下落更像飘落
const FRICTION = 0.85; // 地面摩擦力
const AIR_RESISTANCE = 0.98; // 原来是 0.95 -> 空中阻力减小，让空中左右移动更顺滑
const JUMP_STRENGTH = 10; // 原来是 13 -> 配合低重力，力度也要减小
const ACCELERATION = 0.5; // 原来是 0.8 -> 起步稍微柔和一点
const MAX_SPEED = 3; // 最大水平速度
const MAX_FALL_SPEED = 2; // 【新增】最大下落速度：防止掉落太快导致画面不连贯

// --- 输入监听 ---
const keys = {
    right: false,
    left: false,
    up: false
};

document.addEventListener('keydown', (e) => {
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = true;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = true;
    if (e.code === 'Space' || e.code === 'ArrowUp') keys.up = true;
});

document.addEventListener('keyup', (e) => {
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = false;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = false;
    if (e.code === 'Space' || e.code === 'ArrowUp') keys.up = false;
});

let scrollOffset = 0;

// --- 平台类 ---
class Platform {
    constructor(x, y, width, height, color = '#654321') {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - scrollOffset, this.y, this.width, this.height);
    }
}

// --- 玩家类 ---
class Player {
    constructor() {
        this.x = 100;
        this.y = 100;
        this.width = 30;
        this.height = 30;
        this.color = '#ff0000';
        this.vx = 0;
        this.vy = 0;
        this.isGrounded = false;
        this.jumpLocked = false;
    }

    update() {
        // --- 水平移动 ---
        if (keys.right) {
            this.vx += ACCELERATION;
        } else if (keys.left) {
            this.vx -= ACCELERATION;
        } else {
            this.vx *= this.isGrounded ? FRICTION : AIR_RESISTANCE;
        }

        // 限制水平速度
        if (this.vx > MAX_SPEED) this.vx = MAX_SPEED;
        if (this.vx < -MAX_SPEED) this.vx = -MAX_SPEED;
        if (Math.abs(this.vx) < 0.1) this.vx = 0;

        // --- 跳跃逻辑 ---
        if (keys.up) {
            if (this.isGrounded && !this.jumpLocked) {
                this.vy = -JUMP_STRENGTH;
                this.isGrounded = false;
                this.jumpLocked = true;
            }
        } else {
            this.jumpLocked = false;
        }

        // --- 应用重力 ---
        this.vy += GRAVITY;

        // 【新增】限制最大下落速度 (Terminal Velocity)
        // 这是解决“不连贯”的关键，防止掉落速度过快导致穿模或瞬移
        if (this.vy > MAX_FALL_SPEED) {
            this.vy = MAX_FALL_SPEED;
        }

        // --- 更新位置 ---
        this.x += this.vx;
        this.y += this.vy;

        // --- 边界处理 ---
        if (this.x < 0) {
            this.x = 0;
            this.vx = 0;
        }

        if (this.y > canvas.height) {
            this.x = 100;
            this.y = 100;
            this.vx = 0;
            this.vy = 0;
            scrollOffset = 0;
        }
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - scrollOffset, this.y, this.width, this.height);
    }
}

// --- 关卡生成 ---
const player = new Player();
let platforms = [];

function initLevel() {
    platforms = [
        new Platform(0, 450, 600, 50, '#2E8B57'),
        new Platform(300, 320, 100, 20),
        new Platform(500, 220, 100, 20),
        new Platform(700, 350, 150, 20),
        new Platform(900, 450, 500, 50, '#2E8B57'),
        new Platform(1200, 300, 80, 20),
        new Platform(1400, 200, 80, 20),
        new Platform(1600, 450, 1000, 50, '#2E8B57'),
        new Platform(2400, 350, 50, 100, 'gold')
    ];
}

initLevel();

// --- 碰撞检测 ---
function checkCollision() {
    player.isGrounded = false;

    platforms.forEach(platform => {
        if (
            player.x < platform.x + platform.width &&
            player.x + player.width > platform.x &&
            player.y < platform.y + platform.height &&
            player.y + player.height > platform.y
        ) {
            // 落地检测优化：加上一点容错范围
            if (player.vy > 0 && player.y + player.height - player.vy <= platform.y + player.vy) {
                player.vy = 0;
                player.y = platform.y - player.height;
                player.isGrounded = true;
            }
        }
    });
}

// --- 游戏循环 ---
function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    player.update();
    checkCollision();

    let targetScroll = player.x - 300;
    if (player.x > 300) {
        scrollOffset = targetScroll;
    }
    if (scrollOffset < 0) scrollOffset = 0;

    platforms.forEach(p => p.draw());
    player.draw();

    requestAnimationFrame(animate);
}

animate();