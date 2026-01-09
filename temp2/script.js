const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- 0. 防变速核心变量 (新增) ---
let lastTime = 0;
const FPS_LIMIT = 60; // 强制锁定 60 帧
const FRAME_INTERVAL = 1000 / FPS_LIMIT; // 每一帧的时间间隔 (约 16.6ms)

// --- 物理参数 ---
const GRAVITY = 0.4;
const FRICTION = 0.85;
const AIR_RESISTANCE = 0.98;
const JUMP_STRENGTH = 10;
const ACCELERATION = 0.5;
const MAX_SPEED = 5;
const MAX_FALL_SPEED = 10;

// --- 输入监听 ---
const keys = { right: false, left: false, up: false };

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
        // 水平移动
        if (keys.right) this.vx += ACCELERATION;
        else if (keys.left) this.vx -= ACCELERATION;
        else this.vx *= this.isGrounded ? FRICTION : AIR_RESISTANCE;

        if (this.vx > MAX_SPEED) this.vx = MAX_SPEED;
        if (this.vx < -MAX_SPEED) this.vx = -MAX_SPEED;
        if (Math.abs(this.vx) < 0.1) this.vx = 0;

        // 跳跃
        if (keys.up) {
            if (this.isGrounded && !this.jumpLocked) {
                this.vy = -JUMP_STRENGTH;
                this.isGrounded = false;
                this.jumpLocked = true;
            }
        } else {
            this.jumpLocked = false;
        }

        // 物理
        this.vy += GRAVITY;
        if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;

        this.x += this.vx;
        this.y += this.vy;

        // 边界
        if (this.x < 0) { this.x = 0;
            this.vx = 0; }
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

function checkCollision() {
    player.isGrounded = false;
    platforms.forEach(platform => {
        if (
            player.x < platform.x + platform.width &&
            player.x + player.width > platform.x &&
            player.y < platform.y + platform.height &&
            player.y + player.height > platform.y
        ) {
            if (player.vy > 0 && player.y + player.height - player.vy <= platform.y + player.vy) {
                player.vy = 0;
                player.y = platform.y - player.height;
                player.isGrounded = true;
            }
        }
    });
}

// --- 核心修改：防变速游戏循环 ---
// timestamp 是浏览器自动传给 requestAnimationFrame 的当前时间
function animate(timestamp) {
    // 1. 再次请求下一帧 (保持循环)
    requestAnimationFrame(animate);

    // 2. 如果没有时间戳（第一次运行），直接赋值并跳过
    if (!lastTime) {
        lastTime = timestamp;
        return;
    }

    // 3. 计算距离上一帧过去了多久
    const elapsed = timestamp - lastTime;

    // 4. 【核心锁帧逻辑】
    // 如果过去的时间还不到 16.6ms (说明插件在疯狂加速)，就直接忽略，不更新画面！
    if (elapsed < FRAME_INTERVAL) {
        return;
    }

    // 5. 只有时间到了才更新游戏
    // 修正 lastTime，减去多余的时间差，保证平滑
    lastTime = timestamp - (elapsed % FRAME_INTERVAL);

    // --- 原有游戏逻辑 ---
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    player.update();
    checkCollision();

    let targetScroll = player.x - 300;
    if (player.x > 300) scrollOffset = targetScroll;
    if (scrollOffset < 0) scrollOffset = 0;

    platforms.forEach(p => p.draw());
    player.draw();
}

// 启动循环 (注意这里改用了 requestAnimationFrame 启动)
requestAnimationFrame(animate);