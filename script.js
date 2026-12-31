
const {
    Engine,
    Render,
    Runner,
    Bodies,
    Composite,
    Events
} = Matter;


// ==============================
// サウンド設定
// ==============================

// BGM
const bgm = new Audio("sounds/bgm.mp3");
bgm.loop = true;
bgm.volume = 0.25;

// 合体SE
const mergeSE = new Audio("sounds/merge.mp3");
mergeSE.volume = 0.5;

const bigMergeSE = new Audio("sounds/merge_big.mp3");
bigMergeSE.volume = 0.6;

const watermelonSE = new Audio("sounds/merge_watermelon.mp3");
watermelonSE.volume = 0.7;


// ==============================
// SE再生関数
// ==============================

function playSE(audio) {
    const sound = audio.cloneNode();
    sound.volume = audio.volume;

    sound.play().catch(error => {
        console.log("SEの再生に失敗しました:", error);
    });
}


// ==============================
// BGM再生
// ==============================

let bgmStarted = false;

function startBGM() {
    if (bgmStarted) return;

    bgm.play().then(() => {
        bgmStarted = true;
    }).catch(error => {
        console.log("BGMの再生に失敗しました:", error);
    });
}

document.addEventListener("pointerdown", startBGM, { once: true });

// ========================================
// ゲーム設定
// ========================================

const WIDTH = 420;
const HEIGHT = 640;

const DROP_Y = 85;
const GAME_OVER_LINE = 145;

// ========================================
// 果物データ
// ========================================

const fruits = [
    { name: "すい", emoji: "🍒", image: "cherry.png", radius: 15, color: "#e53935", score: 1 },
    { name: "りしゅんか", emoji: "🍓", image: "strawberry.png", radius: 21, color: "#ef5350", score: 3 },
    { name: "こう", emoji: "🍇", image: "grape.png", radius: 27, color: "#8e44ad", score: 6 },
    { name: "たくみ", emoji: "🍊", image: "dekopon.png", radius: 34, color: "#ff9800", score: 10 },
    { name: "たいら", emoji: "🍊", image: "persimmon.png", radius: 40, color: "#f57c00", score: 15 },
    { name: "だいち", emoji: "🍎", image: "apple.png", radius: 47, color: "#e53935", score: 21 },
    { name: "まー", emoji: "🍐", image: "pear.png", radius: 54, color: "#a5b832", score: 28 },
    { name: "りかちゃん", emoji: "🍑", image: "peach.png", radius: 62, color: "#ff9eaa", score: 36 },
    { name: "らら", emoji: "🍍", image: "pineapple.png", radius: 70, color: "#fbc02d", score: 45 },
    { name: "ぺこ", emoji: "🍈", image: "melon.png", radius: 79, color: "#66bb6a", score: 55 },
    { name: "にゃー", emoji: "🍉", image: "watermelon.png", radius: 90, color: "#2e9d50", score: 70 }
];

// ========================================
// HTML要素
// ========================================

const scoreElement = document.getElementById("score");
const bestScoreElement = document.getElementById("best-score");
const nextFruitDisplay = document.getElementById("next-fruit-display");

const gameOverScreen = document.getElementById("game-over-screen");
const finalScoreElement = document.getElementById("final-score");

const hintButton = document.getElementById("hint-button");
const fruitGuide = document.getElementById("fruit-guide");

const loadingScreen = document.getElementById("loading-screen");
const loadingProgress = document.getElementById("loading-progress");
const loadingPercent = document.getElementById("loading-percent");

// ========================================
// PNG画像の読み込み
// ========================================

const fruitImages = fruits.map((fruit) => {
    const image = new Image();
    image.src = `images/${fruit.image}`;
    return image;
});

let loadedImageCount = 0;

function updateLoadingProgress() {
    loadedImageCount++;

    const percent = Math.round(
        (loadedImageCount / fruitImages.length) * 100
    );

    if (loadingProgress) {
        loadingProgress.style.width = `${percent}%`;
    }

    if (loadingPercent) {
        loadingPercent.textContent = `${percent}%`;
    }
}

// すべての画像の読み込み完了を待つ
function loadAllImages() {
    const promises = fruitImages.map((image) => {
        return new Promise((resolve) => {

            if (image.complete) {
                updateLoadingProgress();
                resolve();
                return;
            }

            image.onload = () => {
                updateLoadingProgress();
                resolve();
            };

            image.onerror = () => {
                console.warn("画像を読み込めませんでした:", image.src);
                updateLoadingProgress();
                resolve();
            };
        });
    });

    return Promise.all(promises);
}

// ========================================
// 画像・絵文字の描画
// ========================================

function drawFruit(context, level, x, y, radius, alpha = 1) {
    const fruit = fruits[level];
    const image = fruitImages[level];

    context.save();
    context.globalAlpha = alpha;

    if (image && image.complete && image.naturalWidth > 0) {
        const size = radius * 2;
        const ratio = image.naturalWidth / image.naturalHeight;

        let width = size;
        let height = size;

        if (ratio > 1) {
            height = size / ratio;
        } else {
            width = size * ratio;
        }

        context.drawImage(
            image,
            x - width / 2,
            y - height / 2,
            width,
            height
        );
    } else {
        context.font = `${radius * 1.3}px Arial`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(fruit.emoji, x, y);
    }

    context.restore();
}

function createFruitImageElement(level, className = "") {
    const fruit = fruits[level];
    const image = fruitImages[level];

    if (image && image.complete && image.naturalWidth > 0) {
        const element = document.createElement("img");

        element.src = image.src;
        element.alt = fruit.name;
        element.className = className;
        element.draggable = false;
        element.style.objectFit = "contain";

        return element;
    }

    const fallback = document.createElement("span");

    fallback.textContent = fruit.emoji;
    fallback.className = className;
    fallback.setAttribute("aria-label", fruit.name);

    return fallback;
}

// ========================================
// 物理エンジン
// ========================================

const engine = Engine.create();

engine.gravity.y = 1;

const render = Render.create({
    element: document.getElementById("game-canvas-container"),
    engine: engine,
    options: {
        width: WIDTH,
        height: HEIGHT,
        wireframes: false,
        background: "#fff0dc",
        pixelRatio: window.devicePixelRatio || 1
    }
});

const runner = Runner.create();

// ========================================
// canvas表示幅の調整
// ========================================

const canvas = render.canvas;

canvas.style.width = "100%";
canvas.style.maxWidth = "100%";
canvas.style.height = "auto";
canvas.style.display = "block";

// 縦方向のページスクロールを許可
canvas.style.touchAction = "pan-y";

// ========================================
// ゲーム変数
// ========================================

let score = 0;

let bestScore =
    Number(localStorage.getItem("suikaBestScore")) || 0;

let currentFruitLevel = 0;
let nextFruitLevel = 0;

let fruitX = WIDTH / 2;
let lastDropTime = 0;

let gameOver = false;
let gameReady = false;

// タッチ操作
let isTouchDragging = false;
let activeTouchPointerId = null;

let touchStartX = 0;
let touchStartY = 0;

let touchGesture = "none";

// 果物の合体管理
const merging = new Set();
const dangerTimers = new Map();

// ========================================
// スコア
// ========================================

function updateScore() {
    scoreElement.textContent = score;

    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem("suikaBestScore", bestScore);
    }

    bestScoreElement.textContent = bestScore;
}

// ========================================
// 果物の抽選
// ========================================

let previousFruitLevel = -1;
let sameFruitCount = 0;

function randomFruitLevel() {
    let newLevel;

    do {
        const random = Math.random();

        if (random < 0.35) {
            newLevel = 0;
        } else if (random < 0.65) {
            newLevel = 1;
        } else if (random < 0.85) {
            newLevel = 2;
        } else {
            newLevel = 3;
        }

    } while (
        newLevel === previousFruitLevel &&
        sameFruitCount >= 3
    );

    if (newLevel === previousFruitLevel) {
        sameFruitCount++;
    } else {
        previousFruitLevel = newLevel;
        sameFruitCount = 1;
    }

    return newLevel;
}

// ========================================
// NEXT表示
// ========================================

function updateNextDisplay() {
    nextFruitDisplay.innerHTML = "";

    const image = createFruitImageElement(
        nextFruitLevel,
        "next-fruit-image"
    );

    const displaySizes = [35, 45, 55, 65];
    const displaySize = displaySizes[nextFruitLevel];

    image.style.width = `${displaySize}px`;
    image.style.height = `${displaySize}px`;

    nextFruitDisplay.appendChild(image);
}

function initializeFruits() {
    currentFruitLevel = randomFruitLevel();
    nextFruitLevel = randomFruitLevel();

    updateNextDisplay();
}

// ========================================
// 果物生成
// ========================================

function createFruit(x, y, level, isStatic = false) {
    const data = fruits[level];

    const fruit = Bodies.circle(x, y, data.radius, {
        isStatic: isStatic,
        restitution: 0.15,
        friction: 0.08,
        frictionStatic: 0.5,
        density: 0.0015,
        slop: 0.03,
        render: {
            fillStyle: data.color,
            strokeStyle: "#ffffff",
            lineWidth: 2
        }
    });

    fruit.label = "fruit";

    fruit.plugin = {
        level: level,
        spawnTime: Date.now()
    };

    return fruit;
}

// ========================================
// 容器生成
// ========================================

function createContainer() {
    const wallOptions = {
        isStatic: true,
        render: {
            fillStyle: "#a66b3f"
        }
    };

    const ground = Bodies.rectangle(
        WIDTH / 2,
        HEIGHT - 5,
        WIDTH,
        20,
        wallOptions
    );

    const leftWall = Bodies.rectangle(
        5,
        HEIGHT / 2,
        10,
        HEIGHT,
        wallOptions
    );

    const rightWall = Bodies.rectangle(
        WIDTH - 5,
        HEIGHT / 2,
        10,
        HEIGHT,
        wallOptions
    );

    Composite.add(engine.world, [
        ground,
        leftWall,
        rightWall
    ]);
}

// ========================================
// 果物を落とす
// ========================================

function dropFruit() {
    if (!gameReady || gameOver) return;

    const now = Date.now();

    if (now - lastDropTime < 450) return;

    lastDropTime = now;

    const fruit = createFruit(
        fruitX,
        DROP_Y,
        currentFruitLevel
    );

    Composite.add(engine.world, fruit);

    currentFruitLevel = nextFruitLevel;
    nextFruitLevel = randomFruitLevel();

    updateNextDisplay();
}

// ========================================
// 果物の合体
// ========================================

function mergeFruits(fruitA, fruitB) {
    if (!gameReady || gameOver) return;

    if (!fruitA.plugin || !fruitB.plugin) return;

    const levelA = fruitA.plugin.level;
    const levelB = fruitB.plugin.level;

    if (levelA !== levelB) return;
    if (levelA >= fruits.length - 1) return;

    if (
        merging.has(fruitA.id) ||
        merging.has(fruitB.id)
    ) {
        return;
    }

    merging.add(fruitA.id);
    merging.add(fruitB.id);

    const newX =
        (fruitA.position.x + fruitB.position.x) / 2;

    const newY =
        (fruitA.position.y + fruitB.position.y) / 2;

    const newLevel = levelA + 1;

    Composite.remove(engine.world, fruitA);
    Composite.remove(engine.world, fruitB);

    dangerTimers.delete(fruitA.id);
    dangerTimers.delete(fruitB.id);

    score += fruits[newLevel].score;
    updateScore();

    setTimeout(() => {
        if (!gameOver) {
            const newFruit = createFruit(
                newX,
                newY,
                newLevel
            );

            Composite.add(engine.world, newFruit);
        }

        merging.delete(fruitA.id);
        merging.delete(fruitB.id);

    }, 50);

    // 合体後の果物のレベルに応じてSEを変更

    if (newLevel === 10) {
        // スイカ完成
        playSE(watermelonSE);

    } else if (newLevel >= 8) {
        // パイナップル・メロン完成
        playSE(bigMergeSE);

    } else {
        // 通常の合体
        playSE(mergeSE);
    }
}

// ========================================
// 衝突判定
// ========================================

Events.on(engine, "collisionStart", function(event) {
    for (const pair of event.pairs) {
        const bodyA = pair.bodyA;
        const bodyB = pair.bodyB;

        if (
            bodyA.label === "fruit" &&
            bodyB.label === "fruit"
        ) {
            mergeFruits(bodyA, bodyB);
        }
    }
});

// ========================================
// ゲームオーバー判定
// ========================================

Events.on(engine, "afterUpdate", function() {
    if (!gameReady || gameOver) return;

    const allBodies = Composite.allBodies(engine.world);
    const now = Date.now();

    for (const body of allBodies) {
        if (body.label !== "fruit") continue;

        if (now - body.plugin.spawnTime < 2000) continue;

        if (
            body.position.y < GAME_OVER_LINE &&
            body.speed < 1.5
        ) {
            if (!dangerTimers.has(body.id)) {
                dangerTimers.set(body.id, now);
            }

            if (now - dangerTimers.get(body.id) > 1200) {
                endGame();
                return;
            }

        } else {
            dangerTimers.delete(body.id);
        }
    }
});

function endGame() {
    gameOver = true;

    isTouchDragging = false;
    activeTouchPointerId = null;
    touchGesture = "none";

    finalScoreElement.textContent = score;
    gameOverScreen.classList.remove("hidden");
}

// ========================================
// 座標変換・果物移動
// ========================================

function moveFruit(event) {
    if (!gameReady || gameOver) return;

    const rect = canvas.getBoundingClientRect();

    if (rect.width <= 0) return;

    const mouseX =
        (event.clientX - rect.left) * (WIDTH / rect.width);

    const radius = fruits[currentFruitLevel].radius;

    fruitX = Math.max(
        radius + 10,
        Math.min(WIDTH - radius - 10, mouseX)
    );
}

// ========================================
// マウス・タッチ操作
// ========================================

// PC：マウス移動
// スマホ：横方向のドラッグだけ果物を移動

canvas.addEventListener("pointermove", function(event) {
    if (!gameReady || gameOver) return;

    if (event.pointerType === "touch") {

        if (
            !isTouchDragging ||
            event.pointerId !== activeTouchPointerId
        ) {
            return;
        }

        const dx = event.clientX - touchStartX;
        const dy = event.clientY - touchStartY;

        // まだ移動方向が決まっていない場合
        if (touchGesture === "pending") {

            // 少しの移動は無視
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
                return;
            }

            // 縦方向の移動ならスクロール
            if (Math.abs(dy) > Math.abs(dx)) {
                touchGesture = "vertical";
                isTouchDragging = false;
                return;
            }

            // 横方向の移動なら果物を操作
            touchGesture = "horizontal";
        }

        if (touchGesture === "horizontal") {
            moveFruit(event);
        }

        return;
    }

    // PCのマウス操作
    moveFruit(event);
});

// ========================================
// タッチ開始・PCクリック
// ========================================

canvas.addEventListener("pointerdown", function(event) {
    if (!gameReady || gameOver) return;

    if (event.pointerType === "touch") {

        isTouchDragging = true;
        activeTouchPointerId = event.pointerId;

        touchStartX = event.clientX;
        touchStartY = event.clientY;

        touchGesture = "pending";

        moveFruit(event);

        // ブラウザの縦スクロールを妨げない
        return;
    }

    // PC：クリックした瞬間に落下
    event.preventDefault();

    moveFruit(event);
    dropFruit();
});

// ========================================
// タッチ終了
// ========================================

canvas.addEventListener("pointerup", function(event) {
    if (event.pointerType !== "touch") return;

    if (
        !isTouchDragging ||
        event.pointerId !== activeTouchPointerId
    ) {
        return;
    }

    const wasTap = touchGesture === "pending";
    const wasHorizontal = touchGesture === "horizontal";

    // 縦スクロールなら落とさない
    if (wasTap || wasHorizontal) {
        moveFruit(event);
        dropFruit();
    }

    isTouchDragging = false;
    activeTouchPointerId = null;
    touchGesture = "none";
});

// ========================================
// タッチ操作のキャンセル
// ========================================

canvas.addEventListener("pointercancel", function(event) {
    if (event.pointerType !== "touch") return;

    if (event.pointerId !== activeTouchPointerId) return;

    isTouchDragging = false;
    activeTouchPointerId = null;
    touchGesture = "none";
});

// ========================================
// 描画処理
// ========================================

Events.on(render, "afterRender", function() {
    const context = render.context;

    context.save();

    context.setLineDash([7, 5]);
    context.strokeStyle = "#e57373";
    context.lineWidth = 2;

    context.beginPath();
    context.moveTo(10, GAME_OVER_LINE);
    context.lineTo(WIDTH - 10, GAME_OVER_LINE);
    context.stroke();

    context.restore();

    if (!gameReady || gameOver) return;

    const data = fruits[currentFruitLevel];

    // 落下前の果物
    context.save();

    context.globalAlpha = 0.65;

    context.beginPath();
    context.arc(
        fruitX,
        DROP_Y,
        data.radius,
        0,
        Math.PI * 2
    );

    context.fillStyle = data.color;
    context.fill();

    context.restore();

    drawFruit(
        context,
        currentFruitLevel,
        fruitX,
        DROP_Y,
        data.radius,
        0.9
    );

    // 落下済みの果物
    const allBodies = Composite.allBodies(engine.world);

    for (const body of allBodies) {
        if (body.label !== "fruit") continue;

        const fruitData = fruits[body.plugin.level];

        drawFruit(
            context,
            body.plugin.level,
            body.position.x,
            body.position.y,
            fruitData.radius
        );
    }
});

// ========================================
// 果物一覧・家系図
// ========================================

function createFruitGuide() {
    const fruitList = document.getElementById("fruit-list");

    fruitList.innerHTML = "";

    fruits.forEach((fruit, level) => {
        const item = document.createElement("div");
        item.className = "fruit-item";

        const fruitImage = createFruitImageElement(
            level,
            "fruit-guide-image"
        );

        const name = document.createElement("span");
        name.textContent = fruit.name;

        item.appendChild(fruitImage);
        item.appendChild(name);

        fruitList.appendChild(item);
    });
}

// ========================================
// 家系図の開閉
// ========================================

hintButton.addEventListener("click", function() {
    fruitGuide.classList.toggle("open");

    if (fruitGuide.classList.contains("open")) {
        hintButton.textContent = "家系図を閉じる −";
    } else {
        hintButton.textContent = "家系図を見る ＋";
    }
});

// ========================================
// リスタート
// ========================================

function restartGame() {
    if (!gameReady) return;

    gameOver = false;
    score = 0;

    fruitX = WIDTH / 2;
    lastDropTime = 0;

    isTouchDragging = false;
    activeTouchPointerId = null;
    touchGesture = "none";

    merging.clear();
    dangerTimers.clear();

    Composite.clear(engine.world, false);

    gameOverScreen.classList.add("hidden");

    createContainer();
    initializeFruits();
    updateScore();

    finalScoreElement.textContent = "0";
}

document.getElementById("restart-button")
    .addEventListener("click", restartGame);

// ========================================
// ゲーム起動
// ========================================

async function startGame() {

    // 画像の読み込みが完了するまで待つ
    await loadAllImages();

    // 家系図を作成
    createFruitGuide();

    // ゲームの初期設定
    createContainer();
    initializeFruits();
    updateScore();

    // ゲーム開始
    gameReady = true;

    Render.run(render);
    Runner.run(runner, engine);

    // ローディング画面を非表示
    if (loadingScreen) {
        loadingScreen.style.display = "none";
    }
}

// ゲーム開始
startGame();


