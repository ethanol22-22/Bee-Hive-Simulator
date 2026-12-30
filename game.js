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