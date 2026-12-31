const SAVE_KEY = "honey_game_save_v1";

const HIVE = { x: 695, y: 210 };
const FLOWER = { x: 145, y: 285 };

const honeyEl = document.getElementById("honey");
const popEl = document.getElementById("pop");
const flowerEl = document.getElementById("flowerImg");
const sparkEl = document.getElementById("spark");
const beeEl = document.getElementById("beeWrap");
const pollenEl = document.getElementById("pollen");
const hiveEl = document.getElementById("hiveWrap");
const barBoxEl = document.getElementById("barBox");
const barFillEl = document.getElementById("barFill");

const lvlLabelEl = document.getElementById("lvlLabel");
const buyPollenBtn = document.getElementById("buyPollen");
const buySpeedBtn = document.getElementById("buySpeed");
const pollenCostEl = document.getElementById("pollenCost");
const speedCostEl = document.getElementById("speedCost");
const pauseBtn = document.getElementById("pauseBtn");
const wipeBtn = document.getElementById("wipeBtn");

const confirmBoxEl = document.getElementById("confirmBox");
const confirmYesBtn = document.getElementById("confirmYes");
const confirmNoBtn = document.getElementById("confirmNo");

let state = {
    honey: 0,
    pollenLv: 1,
    gatherLv: 1
};

let running = true;
let phase = "toFlower";
let t = 0;
let lastTime = 0;

function pollenCost() {
    return Math.round(10 * Math.pow(1.6, state.pollenLv - 1));
}

function speedCost() {
    return Math.round(15 * Math.pow(1.65, state.gatherLv - 1));
}

function saveGame() {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (_) {}
}

function loadGame() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (typeof data.honey === "number") state.honey = Math.max(0, Math.floor(data.honey));
        if (typeof data.pollenLv === "number") state.pollenLv = Math.max(1, Math.floor(data.pollenLv));
        if (typeof data.gatherLv === "number") state.gatherLv = Math.max(1, Math.floor(data.gatherLv));
    } catch (_) {}
}

function refreshUI() {
    honeyEl.textContent = state.honey;

    const totalLv = state.pollenLv + state.gatherLv - 1;
    lvlLabelEl.textContent = `Lv. ${totalLv}`;

    const pCost = pollenCost();
    const sCost = speedCost();
    pollenCostEl.textContent = pCost;
    speedCostEl.textContent = sCost;

    buyPollenBtn.disabled = state.honey < pCost;
    buySpeedBtn.disabled = state.honey < sCost;

    const scale = Math.min(1.35, 1 + (state.pollenLv - 1) * 0.05);
    const bright = Math.min(1.35, 1 + (state.gatherLv - 1) * 0.06);
    flowerEl.style.transform = `scale(${scale})`;
    flowerEl.style.filter = `brightness(${bright})`;
}

function showPop(amount) {
    popEl.textContent = `+${amount}`;
    popEl.classList.remove("on");
    void popEl.offsetWidth;
    popEl.classList.add("on");
}

function placeBee(x, y, faceRight, now) {
    const bob = Math.sin(now * 0.012) * 5;
    beeEl.style.left = `${x}px`;
    beeEl.style.top = `${y + bob}px`;
    beeEl.style.transform = `scaleX(${faceRight ? -1 : 1})`;
}

function step(now) {
    if (!lastTime) lastTime = now;
    const dt = now - lastTime;
    lastTime = now;

    if(running) {
        const gatherFactor = Math.pow(0.85, state.gatherLv - 1);
        let duration = 2200;

        if (phase === "gather") duration = 700 * gatherFactor;
        if (phase === "toHive") duration = 2100 * gatherFactor;
        if (phase === "makeHoney") duration = 2100;

        t += dt / duration;

        if (phase === "toFlower") {
            const p = Math.min(t, 1);
            const x = HIVE.x + (FLOWER.x - HIVE.x) * p;
            const y = HIVE.y + (FLOWER.y - HIVE.y) * p - Math.sin(p * Math.PI) * 35;
            beeEl.style.opacity = "1";
            placeBee(x, y, false, now);

            if (t >= 1) {
                phase = "gather";
                t = 0;
                sparkEl.classList.add("on");
            }
        } else if (phase === "gather") {
            placeBee(FLOWER.x, FLOWER.y, false, now);
            if (t >= 1) {
                phase = "toHive";
                t = 0;
                sparkEl.classList.remove("on");
                pollenEl.classList.add("on");
            }
        } else if (phase === "toHive") {
            const p = Math.min(t, 1);
            const x = FLOWER.x + (HIVE.x - FLOWER.x) * p;
            const y = FLOWER.y + (HIVE.y - FLOWER.y) * p - Math.sin(p * Math.PI) * 40;
            placeBee(x, y, true, now);

            if (t >=1) {
                phase = "makeHoney";
                t = 0;
                beeEl.style.opacity = "0";
                pollenEl.classList.remove("on");
                barBoxEl.classList.add("on");
                barFillEl.style.width = "0%";
            }
        } else if (phase === "makeHoney") {
            const p = Math.min(t, 1);
            barFillEl.style.width = `${p * 100}%`;

            if (t >= 1) {
                const gain = state.pollenLv;
                state.honey += gain;
                showPop(gain);
                saveGame();
                refreshUI();

                barBoxEl.classList.remove("on");
                barFillEl.style.width = "0%";
                phase = "toFlower";
                t = 0;
                beeEl.style.opacity = "1";
            }
        }
    }

    requestAnimationFrame(step);
}

buyPollenBtn.addEventListener("click", () => {
    const cost = pollenCost();
    if (state.honey < cost) return;
    state.honey -= cost;
    state.pollenLv += 1;
    saveGame();
    refreshUI();
});

buySpeedBtn.addEventListener("click", () => {
    const cost = speedCost();
    if (state.honey < cost) return;
    state.honey -= cost;
    state.gatherLv += 1;
    saveGame();
    refreshUI();
});

function togglePause() {
    running = !running;
    pauseBtn.textContent = running ? "Pause" : "Resume";
}

pauseBtn.addEventListener("click", togglePause);
hiveEl.addEventListener("click", togglePause);

wipeBtn.addEventListener("click", () => {
    confirmBoxEl.classList.add("on");
});

confirmNoBtn.addEventListener("click", () => {
    confirmBoxEl.classList.remove("on");
});

confirmYesBtn.addEventListener("click", () => {
    state = { honey: 0, pollenLv: 1, gatherLv:1 };
    saveGame();
    refreshUI();
    confirmBoxEl.classList.remove("on");
});

loadGame();
refreshUI();
requestAnimationFrame(step);