let gameStarted = false;

// ================= CANVAS =================
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();


// ================= IMAGES =================
const shipImage = new Image();
shipImage.src = "image/ship.png";

const enemyImage = new Image();
enemyImage.src = "image/enemy.png";

const bossImage = new Image();
bossImage.src = "image/boss.png";

// ================= PLAYER =================
const player = {
    x: canvas.width / 2 - 50,
    y: canvas.height - 120,
    width: 100,
    height: 100,
    speed: 6
};

// ================= PLAYER BULLETS =================
let bullets = [];
let bulletSpeed = 9;
let bulletWidth = 8;
let laserDamage = 2;
let multiLaser = false;

// ================= ENEMIES =================
let enemies = [];
const enemyWidth = 60;
const enemyHeight = 60;
let enemySpeed = 1.2;

// ================= BOSS SCALING =================
let boss = null;
let bossBullets = [];
let bossLevel = 1;
let bossBaseHealth = 50;
let bossLaserDamage = 1;
let nextBossScore = 200;
let bossMissiles = [];


const bossWidth = 180;
const bossHeight = 180;

// ================= POWER-UPS =================
let powerUps = [];
const powerUpSize = 36;

// ================= GAME STATE =================
let score = 0;
let gameOver = false;
let playerLives = 3;
let shieldActive = false;

// ================= CONTROLS =================
let keys = {};
let shootCooldown = 0;

document.addEventListener("keydown", e => {
    keys[e.code] = true;
    if (e.code === "Enter" && gameOver) restartGame();
});
document.addEventListener("keyup", e => keys[e.code] = false);

// ================= SHOOT =================
function shootBullet() {
    const centerX = player.x + player.width / 2 - bulletWidth / 2;

    if (multiLaser) {
        bullets.push(
            { x: centerX - 18, y: player.y, width: bulletWidth, height: 16 },
            { x: centerX, y: player.y, width: bulletWidth, height: 16 },
            { x: centerX + 18, y: player.y, width: bulletWidth, height: 16 }
        );
    } else {
        bullets.push({
            x: centerX,
            y: player.y,
            width: bulletWidth,
            height: 16
        });
    }
}

// ================= SPAWN ENEMY =================
function spawnEnemy() {
    if (gameOver || boss || !gameStarted) return;

    enemies.push({
        x: Math.random() * (canvas.width - enemyWidth),
        y: -enemyHeight,
        width: enemyWidth,
        height: enemyHeight,
        health: 1
    });
}

// ================= SPAWN POWER-UP =================
function spawnPowerUp(x, y) {
    const types = ["blueLaser", "multiLaser", "shield"];
    powerUps.push({
        x,
        y,
        size: powerUpSize,
        type: types[Math.floor(Math.random() * types.length)]
    });
}

// ================= SPAWN BOSS =================
function spawnBoss() {
    boss = {
        x: canvas.width / 2 - bossWidth / 2,
        y: 40,
        width: bossWidth,
        height: bossHeight,
        health: bossBaseHealth + (bossLevel - 1) * 25,
        speed: 2.5 + bossLevel * 0.3,
        direction: 1,
        cooldown: 0,
        cooldownTime: Math.max(60, 130 - bossLevel * 10)
    };
    enemies = [];
}

function spawnBossMissile() {
    if (!boss) return;

    bossMissiles.push({
        x: boss.x + boss.width / 2 - 10,
        y: boss.y + boss.height,
        width: 20,
        height: 30,
        speed: 2 + bossLevel * 0.4
    });
}

// ================= COLLISION =================
function isColliding(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

// ================= UPDATE =================
function updatePlayer() {
    if (keys["ArrowLeft"] && player.x > 0) player.x -= player.speed;
    if (keys["ArrowRight"] && player.x < canvas.width - player.width)
        player.x += player.speed;

    if (keys["Space"] && shootCooldown <= 0 && !gameOver) {
        shootBullet();
        shootCooldown = 12;
    }
    if (shootCooldown > 0) shootCooldown--;
}

function updateBullets() {
    bullets.forEach((b, i) => {
        b.y -= bulletSpeed;
        if (b.y < 0) bullets.splice(i, 1);
    });
}

function updateEnemies() {
    enemies.forEach((e, i) => {
        e.y += enemySpeed;

        if (isColliding(e, player) && !shieldActive) {
            enemies.splice(i, 1);
            playerLives--;
            if (playerLives <= 0) gameOver = true;
        }

        if (e.y > canvas.height) enemies.splice(i, 1);
    });
}

// ================= BOSS LOGIC =================
function updateBoss() {
    if (!boss) return;

    boss.x += boss.speed * boss.direction;
    if (boss.x <= 0 || boss.x + boss.width >= canvas.width) {
        boss.direction *= -1;
    }

   if (boss.cooldown > 0) {
    boss.cooldown--;
} else {

    // Normal boss laser
    bossBullets.push({
        x: boss.x + boss.width / 2 - 6,
        y: boss.y + boss.height,
        width: 12,
        height: 22,
        speed: 3 + bossLevel * 0.5
    });

    // 🚀 Missile attack (boss ability)
    if (bossLevel >= 2 && Math.random() < 0.35) {
        spawnBossMissile();
    }

    boss.cooldown = boss.cooldownTime;
}

}

function updateBossBullets() {
    bossBullets.forEach((b, i) => {
        b.y += b.speed;

        if (isColliding(b, player) && !shieldActive) {
            bossBullets.splice(i, 1);
            playerLives -= bossLaserDamage;
            if (playerLives <= 0) gameOver = true;
        }

        if (b.y > canvas.height) bossBullets.splice(i, 1);
    });
}

function updateBossMissiles() {
    bossMissiles.forEach((m, i) => {
        m.y += m.speed;

        // Missile hits player
        if (isColliding(m, player) && !shieldActive) {
            bossMissiles.splice(i, 1);
            playerLives -= (bossLaserDamage + 1);
            if (playerLives <= 0) gameOver = true;
        }

        // Remove off screen
        if (m.y > canvas.height) {
            bossMissiles.splice(i, 1);
        }
    });
}

function updatePowerUps() {
    powerUps.forEach((p, i) => {
        p.y += 2;

        if (isColliding(
            { x: p.x, y: p.y, width: p.size, height: p.size },
            player
        )) {
            activatePowerUp(p.type);
            powerUps.splice(i, 1);
        }

        if (p.y > canvas.height) powerUps.splice(i, 1);
    });
}

// ================= POWER-UP EFFECTS =================
function activatePowerUp(type) {
    if (type === "blueLaser") {
        bulletSpeed = 14;
        bulletWidth = 10;
        laserDamage = 4;

        setTimeout(() => {
            bulletSpeed = 9;
            bulletWidth = 8;
            laserDamage = 2;
        }, 5000);
    }

    if (type === "multiLaser") {
        multiLaser = true;
        setTimeout(() => multiLaser = false, 5000);
    }

    if (type === "shield") {
        shieldActive = true;
        setTimeout(() => shieldActive = false, 5000);
    }
}

// ================= COLLISIONS =================
function handleCollisions() {
    bullets.forEach((b, bi) => {
        enemies.forEach((e, ei) => {
            if (isColliding(b, e)) {
                bullets.splice(bi, 1);
                enemies.splice(ei, 1);
                score += 10;

                if (Math.random() < 0.25) {
                    spawnPowerUp(e.x, e.y);
                }
            }
        });

        if (boss && isColliding(b, boss)) {
            bullets.splice(bi, 1);
            boss.health -= laserDamage;

            if (boss.health <= 0) {
                boss = null;
                bossBullets = [];
                bossLevel++;            // 🔥 SCALE UP
                bossLaserDamage++;
                nextBossScore += 200;
                score += 100;
            }
        }
    });

    if (score >= nextBossScore && !boss) spawnBoss();
   bullets.forEach((b, bi) => {
    bossMissiles.forEach((m, mi) => {
        if (isColliding(b, m)) {
            bullets.splice(bi, 1);
            bossMissiles.splice(mi, 1);
        }
    });
});

}

// ================= DRAW =================
function drawPlayer() {
    if (shieldActive) {
        ctx.strokeStyle = "cyan";
        ctx.lineWidth = 4;
        ctx.strokeRect(player.x - 6, player.y - 6, player.width + 12, player.height + 12);
    }
    ctx.drawImage(shipImage, player.x, player.y, player.width, player.height);
}

function drawEnemies() {
    enemies.forEach(e => ctx.drawImage(enemyImage, e.x, e.y, e.width, e.height));
}

function drawBoss() {
    if (!boss) return;

    ctx.drawImage(bossImage, boss.x, boss.y, boss.width, boss.height);

    ctx.fillStyle = "red";
    ctx.fillRect(boss.x, boss.y - 12, boss.width, 8);
    ctx.fillStyle = "lime";
    ctx.fillRect(
        boss.x,
        boss.y - 12,
        boss.width * (boss.health / (bossBaseHealth + (bossLevel - 1) * 25)),
        8
    );
}

function drawBullets() {
    ctx.fillStyle = "cyan";
    bullets.forEach(b => ctx.fillRect(b.x, b.y, b.width, b.height));
}

function drawBossBullets() {
    ctx.fillStyle = "red";
    bossBullets.forEach(b => ctx.fillRect(b.x, b.y, b.width, b.height));
}

function drawBossMissiles() {
    ctx.fillStyle = "orange";
    bossMissiles.forEach(m => {
        ctx.fillRect(m.x, m.y, m.width, m.height);
    });
}

function drawPowerUps() {
    powerUps.forEach(p => {
        if (p.type === "blueLaser") ctx.fillStyle = "#00f7ff";
        if (p.type === "multiLaser") ctx.fillStyle = "#ff00ff";
        if (p.type === "shield") ctx.fillStyle = "#00ff88";

        ctx.beginPath();
        ctx.arc(p.x + p.size / 2, p.y + p.size / 2, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawUI() {
    ctx.fillStyle = "white";
    ctx.font = "16px Arial";
    ctx.fillText("Score: " + score, 10, 20);
    ctx.fillText("Lives: " + playerLives, 10, 40);
    ctx.fillText("Boss Lv: " + bossLevel, canvas.width - 100, 20);
}

// ================= LOOP =================
function gameLoop() {

    if (!gameStarted) {
        requestAnimationFrame(gameLoop);
        return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!gameOver) {

        updatePlayer();
        updateBullets();
        updateEnemies();
        updateBoss();
        updateBossBullets();
        updatePowerUps();
        handleCollisions();
        updateBossMissiles();

        // ✅ CHECK GAME OVER
        if (playerLives <= 0) {
            gameOver = true;

            document
                .getElementById("gameOverScreen")
                .classList.remove("hidden");
        }
    }

    drawPlayer();
    drawEnemies();
    drawBoss();
    drawBullets();
    drawBossBullets();
    drawPowerUps();
    drawUI();
    drawBossMissiles();

    requestAnimationFrame(gameLoop);
}

// ================= START =================
setInterval(spawnEnemy, 900);
gameLoop();

// ================= RESTART =================
function restartGame() {

    bullets = [];
    enemies = [];
    bossBullets = [];
    powerUps = [];
    bossMissiles = [];
    boss = null;

    score = 0;
    bossLevel = 1;
    nextBossScore = 200;

    playerLives = 3;
    shieldActive = false;
    multiLaser = false;

    gameOver = false;

    // Reset player position
    player.x = canvas.width / 2 - 50;
    player.y = canvas.height - 120;

    // Hide game over screen
    document.getElementById("gameOverScreen").classList.add("hidden");

    // Make sure canvas is visible
    document.getElementById("gameContainer").classList.remove("hidden");

    gameStarted = true;
}

function startGame() {

    const startScreen = document.getElementById("startScreen");
    const gameContainer = document.getElementById("gameContainer");

    startScreen.classList.add("hidden");
    gameContainer.classList.remove("hidden");

    restartGame();

    gameStarted = true;
}


// MOBILE CONTROLS

const leftBtn = document.getElementById("leftBtn");
const rightBtn = document.getElementById("rightBtn");
const shootBtn = document.getElementById("shootBtn");

if(leftBtn){
leftBtn.addEventListener("touchstart", ()=> keys["ArrowLeft"] = true);
leftBtn.addEventListener("touchend", ()=> keys["ArrowLeft"] = false);
}

if(rightBtn){
rightBtn.addEventListener("touchstart", ()=> keys["ArrowRight"] = true);
rightBtn.addEventListener("touchend", ()=> keys["ArrowRight"] = false);
}

if(shootBtn){
shootBtn.addEventListener("touchstart", ()=> keys["Space"] = true);
shootBtn.addEventListener("touchend", ()=> keys["Space"] = false);
}
