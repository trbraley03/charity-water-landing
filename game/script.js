// Water Drop — simple DOM game (no canvas)
// Goal: fill the well progress bar to 100% (WIN)
// Good drops: +10 score, +quality small boost
// Bad drops: -5 score, quality big penalty
// Missed good drop (hits bottom): quality penalty
// Game ends when time = 0 OR quality = 0 OR progress hits 100%

const startScreen = document.getElementById("startScreen");
const gameScreen = document.getElementById("gameScreen");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const playAgainBtn = document.getElementById("playAgainBtn");

const gameArea = document.getElementById("gameArea");

const scoreEl = document.getElementById("score");
const qualityEl = document.getElementById("quality"); // MUST exist in HTML
const timeEl = document.getElementById("time");

const gameOver = document.getElementById("gameOver");
const gameOverTitle = document.getElementById("gameOverTitle");
const finalScoreEl = document.getElementById("finalScore");
const factText = document.getElementById("factText");

const toast = document.getElementById("toast");
const progressFill = document.getElementById("progressFill");

// ✅ quick sanity check so it doesn't silently break
if (!qualityEl) {
  console.error('Missing #quality in HTML. Change Lives to: <span id="quality">100</span>');
}

let score = 0;
let quality = 100;
let timeLeft = 30;

let tickIntervalId = null;
let timerIntervalId = null;
let spawnTimeoutId = null;

let drops = []; // { el, y, speed, type, clicked }
let isGameRunning = false;

let difficulty = 0;

const PROGRESS_POINTS_TO_FILL = 200;

const QUALITY_START = 100;
const QUALITY_HIT_BAD = 18;
const QUALITY_MISS_GOOD = 12;
const QUALITY_HIT_GOOD_GAIN = 3;

const facts = [
  "Millions of people still lack access to clean and safe drinking water.",
  "Clean water helps kids stay healthy and stay in school.",
  "Access to safe water can improve health, time, and opportunity for communities.",
  "Small actions can create big awareness — every drop counts."
];

function showToast(text) {
  toast.textContent = text;
  toast.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.add("hidden"), 650);
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function setHud() {
  scoreEl.textContent = score;

  // ✅ don't crash if HTML is wrong
  if (qualityEl) qualityEl.textContent = quality;

  timeEl.textContent = timeLeft;
}

function getProgressPct() {
  return clamp(Math.floor((score / PROGRESS_POINTS_TO_FILL) * 100), 0, 100);
}

function setProgress() {
  const pct = getProgressPct();
  progressFill.style.width = `${pct}%`;

  if (pct >= 100 && isGameRunning) {
    endGame("win");
  }
}

function clearDrops() {
  drops.forEach(d => d.el.remove());
  drops = [];
}

function resetState() {
  clearDrops();

  score = 0;
  quality = QUALITY_START;
  timeLeft = 30;
  difficulty = 0;

  setHud();
  setProgress();

  gameOver.classList.add("hidden");
}

function startGame() {
  startScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");

  resetState();
  stopLoops();
  runLoops();
}

function endGame(reason) {
  stopLoops();
  isGameRunning = false;

  if (reason === "win") {
    gameOverTitle.textContent = "Well filled! 🎉";
    factText.textContent = "You filled the well — clean water wins.";
  } else if (reason === "quality") {
    gameOverTitle.textContent = "Water got too polluted!";
    factText.textContent = "Avoid pollutants and don’t miss clean drops — quality matters.";
  } else {
    gameOverTitle.textContent = "Time’s up!";
    factText.textContent = facts[Math.floor(Math.random() * facts.length)];
  }

  finalScoreEl.textContent = score;
  gameOver.classList.remove("hidden");
}

function stopLoops() {
  clearInterval(tickIntervalId);
  clearInterval(timerIntervalId);
  clearTimeout(spawnTimeoutId);

  tickIntervalId = null;
  timerIntervalId = null;
  spawnTimeoutId = null;
}

function runLoops() {
  isGameRunning = true;
  difficulty = 0;

  tickIntervalId = setInterval(tick, 16);

  const spawnLoop = () => {
    if (!isGameRunning) return;

    spawnDrop();

    const delay = Math.max(220, 520 - difficulty * 18);
    spawnTimeoutId = setTimeout(spawnLoop, delay);
  };
  spawnLoop();

  timerIntervalId = setInterval(() => {
    timeLeft -= 1;
    difficulty += 1;

    if (timeLeft <= 0) {
      timeLeft = 0;
      setHud();
      endGame("time");
      return;
    }

    setHud();
  }, 1000);
}

function randomX() {
  const areaWidth = gameArea.clientWidth;
  const padding = 16;
  const dropWidth = 34;

  return Math.floor(Math.random() * (areaWidth - padding * 2 - dropWidth)) + padding;
}

function spawnDrop() {
  if (!isGameRunning) return;

  const badChance = Math.min(0.40, 0.20 + difficulty * 0.004);
  const isBad = Math.random() < badChance;
  const type = isBad ? "bad" : "good";

  const el = document.createElement("div");
  el.className = `drop ${type}`;
  el.style.left = `${randomX()}px`;
  el.style.touchAction = "none";

  const inner = document.createElement("span");
  inner.textContent = type === "good" ? "💧" : "🛢️";
  el.appendChild(inner);

  gameArea.appendChild(el);

  const speedBoost = 1 + difficulty * 0.03;
  const baseSpeed =
    type === "good"
      ? 2.2 + Math.random() * 1.4
      : 2.8 + Math.random() * 1.6;

  const dropObj = { el, y: -50, speed: baseSpeed * speedBoost, type, clicked: false };
  drops.push(dropObj);

  const handleHit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onDropClick(dropObj);
  };

  el.addEventListener("pointerdown", handleHit);
  el.addEventListener("click", handleHit);
}

function applyQualityChange(delta, toastMsg) {
  quality = clamp(quality + delta, 0, QUALITY_START);
  if (toastMsg) showToast(toastMsg);
  setHud();

  if (quality <= 0) {
    quality = 0;
    setHud();
    endGame("quality");
  }
}

function onDropClick(dropObj) {
  if (!isGameRunning) return;
  if (!dropObj || !dropObj.el || !dropObj.el.isConnected) return;

  if (dropObj.clicked) return;
  dropObj.clicked = true;

  if (dropObj.type === "good") {
    score += 10;
    applyQualityChange(+QUALITY_HIT_GOOD_GAIN, "+10 Clean water!");
  } else {
    score -= 5;
    applyQualityChange(-QUALITY_HIT_BAD, "-5 Polluted!");
  }

  removeDrop(dropObj);
  setProgress();
}

function removeDrop(dropObj) {
  if (!dropObj || !dropObj.el) return;
  dropObj.el.remove();
  drops = drops.filter(d => d !== dropObj);
}

function tick() {
  if (!isGameRunning) return;

  const bottomLimit = gameArea.clientHeight + 20;

  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.y += d.speed;
    d.el.style.transform = `translateY(${d.y}px)`;

    if (d.y > bottomLimit) {
      if (d.type === "good") {
        applyQualityChange(-QUALITY_MISS_GOOD, "Missed clean water!");
        if (!isGameRunning) return;
      }
      removeDrop(d);
    }
  }
}

// Buttons
startBtn.addEventListener("click", startGame);

restartBtn.addEventListener("click", () => {
  resetState();
  stopLoops();
  runLoops();
});

playAgainBtn.addEventListener("click", () => {
  resetState();
  stopLoops();
  runLoops();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !startScreen.classList.contains("hidden")) {
    startGame();
  }
});