const SAVE_KEY = "honey_game_save_v1";
const BASE_MAX_BEES = 4;

const HIVE = { x: 695, y: 210 };
const FLOWER = { x: 145, y: 285 };

const BEE_LANES = [
    { yOffset: 0, arc: 35, bobSpeed: 0.012 },
    { yOffset: -18, arc: 48, bobSpeed: 0.014 },
    { yOffset: 16, arc: 24, bobSpeed: 0.011 },
    { yOffset: -32, arc: 58, bobSpeed: 0.013 },
];

const sceneEl = document.getElementById("scene");
const honeyEl = document.getElementById("honey");
const popEl = document.getElementById("pop");
const rebirthInfoEl = document.getElementById("rebirthInfo");
const rateInfoEl = document.getElementById("rateInfo");
const eventInfoEl = document.getElementById("eventInfo");
const flowerEl = document.getElementById("flowerImg");
const sparkEl = document.getElementById("spark");
const beeEl = document.getElementById("beeWrap");
const pollenEl = document.getElementById("pollen");
const hiveEl = document.getElementById("hiveWrap");
const barBoxEl = document.getElementById("barBox");
const barFillEl = document.getElementById("barFill");
const beesLayerEl = document.getElementById("beesLayer");

const lvlLabelEl = document.getElementById("lvlLabel");
const buyPollenBtn = document.getElementById("buyPollen");
const buySpeedBtn = document.getElementById("buySpeed");
const pollenCostEl = document.getElementById("pollenCost");
const speedCostEl = document.getElementById("speedCost");

const beeCountLabelEl = document.getElementById("beeCountLabel");
const buyHoneySpeedBtn = document.getElementById("buyHoneySpeed");
const buyBeeBtn = document.getElementById("buyBee");
const honeySpeedCostEl = document.getElementById("honeySpeedCost");
const beeCostEl = document.getElementById("beeCost");

const pauseBtn = document.getElementById("pauseBtn");
const rebirthBtn = document.getElementById("rebirthBtn"); 
const statsBtn = document.getElementById("statsBtn");
const statsModalEl = document.getElementById("statsModal");
const statsBodyEl = document.getElementById("statsBody");
const saveboxEl = document.getElementById("savebox");
const exportBtn = document.getElementById("export");
const importBtn = document.getElementById("import");
const statsCloseBtn = document.getElementById("statsCloseBtn");
const saveStatusEl = document.getElementById("saveStatus");

const rebirthModalEl = document.getElementById("rebirthModal");
const perkHoneyBtn = document.getElementById("perkHoneyBtn");
const perkBeeBtn = document.getElementById("perkBeeBtn");
const rebirthCancelBtn = document.getElementById("rebirthCancelBtn");

const wipeBtn = document.getElementById("wipeBtn");
const confirmBoxEl = document.getElementById("confirmBox");
const confirmYesBtn = document.getElementById("confirmYes");
const confirmNoBtn = document.getElementById("confirmNo");

function defaultState() {
    return {
        honey: 0,
        pollenLv: 1,
        gatherLv: 1,
        honeyLv: 1,
        beeCount: 1,
        rebirths: 0,
        honeyPerks: 0,
        beePerks: 0,
        totalHoneyEarned: 0,
        totalRebirths: 0
    };
}

let state = defaultState();

let bees = [];
let running = true;
let lastTime = 0;

let activeEvent = null;
let eventRemainingSec = 0;
let nextEventInSec = 25;

function getMaxBees() {
    return BASE_MAX_BEES + state.beePerks;
}

function formatNum(n) {
    if (!Number.isFinite(n)) return "0";
    const abs = Math.abs(n);
    if (abs < 1000) return String(Math.floor(n));
    const units = [
        { v: 1e33, s: "Dc" },
        { v: 1e30, s: "No" },
        { v: 1e27, s: "Oc" },
        { v: 1e24, s: "Sp" },
        { v: 1e21, s: "Sx" },
        { v: 1e18, s: "Qi" },
        { v: 1e15, s: "Qa" },
        { v: 1e12, s: "T" },
        { v: 1e9, s: "B" },
        { v: 1e6, s: "M" },
        { v: 1e3, s: "K" }
    ];
    for (const u of units) {
        if (abs >= u.v) {
            const val = n / u.v;
            return `${val >= 100 ? val.toFixed(0) : val.toFixed(1)}${u.s}`;
        }
    }
    return String(Math.floor(n));
}  

function pollenCost() {
    return Math.round(10 * Math.pow(1.6, state.pollenLv - 1));
}

function speedCost() {
    return Math.round(15 * Math.pow(1.65, state.gatherLv - 1));
}

function honeySpeedCost() {
    return Math.round(20 * Math.pow(1.65, state.honeyLv - 1));
}

function beeCost() {
    return Math.round(35 * Math.pow(2.1, state.beeCount - 1));
}

function rebirthCost() {
    return Math.round(500 * Math.pow(3, state.rebirths));
}

function rebirthMultiplier() {
    return 1 + state.honeyPerks * 0.5;
}

function getCycleSeconds() {
    const gatherFactor = Math.pow(0.85, state.gatherLv - 1) * (activeEvent === "bloom" ? 0.65 : 1);
    const honeyFactor = Math.pow(0.85, state.honeyLv - 1) * (activeEvent === "rush" ? 0.6 : 1);
    return 2.2 + 0.7 * gatherFactor + 2.1 * gatherFactor + 2.1 * honeyFactor;
}

function getHoneyPerSec() {
    const payout = state.pollenLv * rebirthMultiplier();
    return (state.beeCount * payout) / getCycleSeconds();
}

function saveGame() {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (_) {}
}

function applyImportedData(data) {
    const base = defaultState();
    state = {
        honey: typeof data.honey === "number" ? Math.max(0, Math.floor(data.honey)) : base.honey,
        pollenLv: typeof data.pollenLv === "number" ? Math.max(1, Math.floor(data.pollenLv)) : base.pollenLv,
        gatherLv: typeof data.gatherLv === "number" ? Math.max(1, Math.floor(data.gatherLv)) : base.gatherLv,
        honeyLv: typeof data.honeyLv === "number" ? Math.max(1, Math.floor(data.honeyLv)) : base.honeyLv,
        honeyPerks: typeof data.honeyPerks === "number" ? Math.max(0, Math.floor(data.honeyPerks)) : base.honeyPerks,
        beePerks: typeof data.beePerks === "number" ? Math.max(0, Math.floor(data.beePerks)) : base.beePerks,
        rebirths: typeof data.rebirths === "number" ? Math.max(0, Math.floor(data.rebirths)) : base.rebirths,
        totalHoneyEarned: typeof data.totalHoneyEarned === "number" ? Math.max(0, Math.floor(data.totalHoneyEarned)) : base.totalHoneyEarned,
        totalRebirths: typeof data.totalRebirths === "number" ? Math.max(0, Math.floor(data.totalRebirths)) : base.totalRebirths,
        beeCount: 1
    };
    const maxBees = getMaxBees();
    const rawBees = typeof data.beeCount === "number" ? Math.floor(data.beeCount) : 1;
    state.beeCount = Math.min(maxBees, Math.max(1, rawBees));
    if (state.totalHoneyEarned < state.honey) state.totalHoneyEarned = state.honey;
    if (state.totalRebirths < state.rebirths) state.totalRebirths = state.rebirths;
}

function loadGame() {
    try {
       const raw = localStorage.getItem(SAVE_KEY);
       if (!raw) return;
       const data = JSON.parse(raw);
       applyImportedData(data);
    } catch (_) {}
}

function getBeeLane(index) {
    const base = BEE_LANES[index % BEE_LANES.length];
    const extraIndex = Math.floor(index / BEE_LANES.length);
    if (extraIndex === 0) {
        return { ...base };
    }

    const tier = Math.ceil(extraIndex / 2);
    const direction = extraIndex % 2 === 1 ? - 1 : 1;
    const ySpread = direction * tier * 11;
    const arcSpread = direction * tier * 7;

    return {
        yOffset: base.yOffset + ySpread,
        arc: Math.max(14, base.arc + arcSpread),
        bobSpeed: Math.max(0.006, base.bobSpeed + (extraIndex % 3 - 1) * 0.001)
    };
}

function createBee(index) {
    const lane = getBeeLane(index);

    const wrap = document.createElement("div");
    wrap.className = "bee";

    const img = document.createElement("img");
    img.src = "bee.png";
    img.alt = "bee";

    const pollen = document.createElement("div");
    pollen.className = "pollen";

    wrap.appendChild(img);
    wrap.appendChild(pollen);
    beesLayerEl.appendChild(wrap);

    return {
        el: wrap,
        pollenEl: pollen,
        lane: lane,
        phase: "toFlower",
        t: (index * 0.22) % 1
    };
}

function syncBees() {
    while (bees.length < state.beeCount) {
        bees.push(createBee(bees.length));
    }
    while (bees.length > state.beeCount) {
        const removed = bees.pop();
        removed.el.remove();
    }
}

function refreshUI() {
    const maxBees = getMaxBees();
    honeyEl.textContent = formatNum(state.honey);

    const totalLv = state.pollenLv + state.gatherLv - 1;
    lvlLabelEl.textContent = `Lv. ${totalLv}`;

    const pCost = pollenCost();
    const sCost = speedCost();
    const hCost = honeySpeedCost();
    const bCost = beeCost();
    const rCost = rebirthCost();
    const mult = rebirthMultiplier();

    pollenCostEl.textContent = formatNum(pCost);
    speedCostEl.textContent = formatNum(sCost);
    honeySpeedCostEl.textContent = formatNum(hCost);

    buyPollenBtn.disabled = state.honey < pCost;
    buySpeedBtn.disabled = state.honey < sCost;
    buyHoneySpeedBtn.disabled = state.honey < hCost;

    beeCountLabelEl.textContent = `${state.beeCount} / ${maxBees}`;
    if (state.beeCount >= maxBees) {
        beeCostEl.textContent = "MAX";
        buyBeeBtn.disabled = true;
    } else {
        beeCostEl.textContent = formatNum(bCost);
        buyBeeBtn.disabled = state.honey < bCost;
    }

    rebirthInfoEl.textContent = `Rebirth ${state.rebirths} (${mult}x)`;
    rebirthBtn.textContent = `Rebirth (${formatNum(rCost)})`;
    rebirthBtn.disabled = state.honey < rCost;

    if (rateInfoEl) rateInfoEl.textContent = `${formatNum(getHoneyPerSec())}/s`;
    if (eventInfoEl) {
        if (activeEvent === "bloom") {
            eventInfoEl.textContent = `Super Bloom (${Math.ceil(eventRemainingSec)}s)`;
        } else if (activeEvent === "rush") {
            eventInfoEl.textContent = `Hive Rush (${Math.ceil(eventRemainingSec)}s)`;
        } else {
            eventInfoEl.textContent = "";
    }
}
    const scale = Math.min(1.35, 1 + (state.pollenLv - 1) * 0.05);
    const bright = Math.min(1.35, 1 + (state.gatherLv - 1) * 0.06);
    flowerEl.style.transform = `scale(${scale})`;
    flowerEl.style.filter = `brightness(${bright})`;
}

function showPop(amount) {
    popEl.textContent = `+${formatNum(amount)}`;
    popEl.classList.remove("on");
    void popEl.offsetWidth;
    popEl.classList.add("on");
}

function getScaleX() {
    return sceneEl ? sceneEl.clientWidth / 900 : 1;
}

function placeBee(bee, x, y, faceRight, now) {
    const bob = Math.sin(now * bee.lane.bobSpeed) * 5;
    const scaleX = getScaleX();
    bee.el.style.left = `${x * scaleX}px`;
    bee.el.style.top = `${y + bee.lane.yOffset + bob}px`;
    bee.el.style.transform = `scaleX(${faceRight ? -1 : 1})`;
}

function updateEvents(dtSec) {
    if (activeEvent) {
        eventRemainingSec -= dtSec;
        if (eventRemainingSec <= 0) {
            activeEvent = null;
            eventRemainingSec = 0;
            nextEventInSec = 25 + Math.random() * 20;
        }
    } else {
        nextEventInSec -= dtSec;
        if (nextEventInSec <= 0) {
            activeEvent = Math.random() < 0.5 ? "bloom" : "rush";
            eventRemainingSec = 15;
        }
    }
}

function step(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(100, now - lastTime);
    lastTime = now;

    if(running) {
        const dtSec = dt / 1000;
        updateEvents(dtSec);

        const gatherFactor = Math.pow(0.85, state.gatherLv - 1) * (activeEvent === "bloom" ? 0.65 : 1);
        const honeyFactor = Math.pow(0.85, state.honeyLv - 1) * (activeEvent === "rush" ? 0.6 : 1);

        let anyGathering = false;
        let maxHoneyProgress = -1;

        for (const bee of bees) {
            let duration = 2200;
            if (bee.phase === "gather") duration = 700 * gatherFactor;
            if (bee.phase === "toHive") duration = 2100 * gatherFactor;
            if (bee.phase === "makeHoney") duration = 2100 * honeyFactor;

            bee.t += dt / duration;

            if (bee.phase === "toFlower") {
                const p = Math.min(bee.t, 1);
                const x = HIVE.x + (FLOWER.x - HIVE.x) * p;
                const y = HIVE.y + (FLOWER.y - HIVE.y) * p - Math.sin(p * Math.PI) * bee.lane.arc;
                bee.el.style.opacity = "1";
                placeBee(bee, x, y, false, now);

                if (bee.t >= 1) {
                    bee.phase = "gather";
                    bee.t = 0;
                }
            } else if (bee.phase === "gather") {
                anyGathering = true;
                placeBee(bee, FLOWER.x, FLOWER.y, false, now);
            
                if (bee.t >= 1) {
                    bee.phase = "toHive";
                    bee.t = 0;
                    bee.pollenEl.classList.add("on");
                }
            } else if (bee.phase === "toHive") {
                const p = Math.min(bee.t, 1);
                const x = FLOWER.x + (HIVE.x - FLOWER.x) * p;
                const y = FLOWER.y + (HIVE.y - FLOWER.y) * p - Math.sin(p * Math.PI) * (bee.lane.arc + 5);
                placeBee(bee, x, y, true, now);

                if (bee.t >=1) {
                    bee.phase = "makeHoney";
                    bee.t = 0;
                    bee.el.style.opacity = "0";
                    bee.pollenEl.classList.remove("on");
                }
            } else if (bee.phase === "makeHoney") {
                const p = Math.min(bee.t, 1);
                if (p > maxHoneyProgress) maxHoneyProgress = p;

                if (bee.t >= 1) {
                    const gain = Math.round(state.pollenLv * rebirthMultiplier());
                    state.honey += gain;
                    state.totalHoneyEarned += gain;
                    showPop(gain);
                    saveGame();
                    refreshUI();

                    bee.phase = "toFlower";
                    bee.t = 0;
                    bee.el.style.opacity = "1";
                }
            }
        }

        sparkEl.classList.toggle("on", anyGathering);

        if (maxHoneyProgress >= 0) {
            barBoxEl.classList.add("on");
            barFillEl.style.width = `${maxHoneyProgress * 100}%`;
        } else {
            barBoxEl.classList.remove("on");
            barFillEl.style.width = "0%";
        }

        refreshUI();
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

buyHoneySpeedBtn.addEventListener("click", () => {
    const cost = honeySpeedCost();
    if (state.honey < cost) return;
    state.honey -= cost;
    state.honeyLv += 1;
    saveGame();
    refreshUI();
});

buyBeeBtn.addEventListener("click", () => {
    if (state.beeCount >= getMaxBees()) return;
    const cost = beeCost();
    if (state.honey < cost) return;
    state.honey -= cost;
    state.beeCount += 1;
    syncBees();
    saveGame();
    refreshUI();
});

rebirthBtn.addEventListener("click", () => {
    if (state.honey < rebirthCost()) return;
    if (rebirthModalEl) rebirthModalEl.classList.add("on");
});

if (rebirthCancelBtn && rebirthModalEl) {
    rebirthCancelBtn.addEventListener("click", () => {
        rebirthModalEl.classList.remove("on");
    });
}

function completeRebirth(perk) {
    const cost = rebirthCost();
    if (state.honey < cost) return;

    state.rebirths += 1;
    state.totalRebirths += 1;
    if (perk === "honey") state.honeyPerks += 1;
    if (perk === "bee") state.beePerks += 1;

    state.honey = 0;
    state.pollenLv = 1;
    state.gatherLv = 1;
    state.honeyLv = 1;
    state.beeCount = 1;

    syncBees();
    bees[0].phase = "toFlower";
    bees[0].t = 0;
    bees[0].el.style.opacity = "1";
    bees[0].pollenEl.classList.remove("on");
    barBoxEl.classList.remove("on");
    barFillEl.style.width = "0%";

    if (rebirthModalEl) rebirthModalEl.classList.remove("on");
    saveGame();
    refreshUI();
}

if (perkHoneyBtn) perkHoneyBtn.addEventListener("click", () => completeRebirth("honey"));
if (perkBeeBtn) perkBeeBtn.addEventListener("click", () => completeRebirth("bee"));

function renderStatsModal() {
    if (!statsBodyEl || !saveboxEl) return;
    statsBodyEl.innerHTML = [
        `Total Honey Earned: <b>${formatNum(state.totalHoneyEarned)}</b>`,
        `Total Rebirths: <b>${state.totalRebirths}</b>`,
        `Honey Perks (+0.5x each): <b>${state.honeyPerks}</b>`,
        `Bee Perks (+1 max each): <b>${state.beePerks}</b>`,
        `Current Rate: <b>${formatNum(getHoneyPerSec())}/s</b>`
    ].join("<br>");
    saveboxEl.value = JSON.stringify(state);
    if (saveStatusEl) saveStatusEl.textContent = "";
}

if (statsBtn && statsModalEl) {
    statsBtn.addEventListener("click", () => {
        renderStatsModal();
        statsModalEl.classList.add("on");
    });
}
if (statsCloseBtn && statsModalEl) {
    statsCloseBtn.addEventListener("click", () => statsModalEl.classList.remove("on"));
    }
if (exportBtn && saveboxEl) {
    exportBtn.addEventListener("click", () => {
        saveboxEl.value = JSON.stringify(state);
        saveboxEl.select();
        navigator.clipboard?.writeText(saveboxEl.value).catch(() => {});
        if (saveStatusEl) saveStatusEl.textContent = "Save JSON exported.";
    });
}
if (importBtn && saveboxEl) {
    importBtn.addEventListener("click", () => {
        try {
            const parsed = JSON.parse(saveboxEl.value.trim());
            applyImportedData(parsed);
            syncBees();
            saveGame();
            refreshUI();
            renderStatsModal();
            if (saveStatusEl) saveStatusEl.textContent = "Save imported.";
        } catch (_) {
            if (saveStatusEl) saveStatusEl.textContent = "Invalid JSON save.";
        }
    });
}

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
    state = defaultState();
    activeEvent = null;
    eventRemainingSec = 0;
    syncBees();
    bees[0].phase = "toFlower";
    bees[0].t = 0;
    bees[0].el.style.opacity = "1";
    bees[0].pollenEl.classList.remove("on");
    barBoxEl.classList.remove("on");
    barFillEl.style.width = "0%";
    saveGame();
    refreshUI();
    confirmBoxEl.classList.remove("on");
});

loadGame();
syncBees();
refreshUI();
requestAnimationFrame(step);