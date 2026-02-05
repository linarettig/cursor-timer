const TOTAL_SECONDS = 25 * 60;

const timeEl = document.getElementById("time");
const ringEl = document.getElementById("ring");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");

let remainingSeconds = TOTAL_SECONDS;
let running = false;
let endTimeMs = null;
let tickId = null;
let completed = false;

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function formatTime(seconds) {
  const s = clamp(Math.floor(seconds), 0, 24 * 60 * 60);
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function setProgressFromRemaining() {
  const elapsed = TOTAL_SECONDS - remainingSeconds;
  const progress = clamp(elapsed / TOTAL_SECONDS, 0, 1);
  ringEl.style.setProperty("--progress", String(progress));
}

function playAlarm() {
  // Audio is allowed after a user gesture (e.g. clicking Start).
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;

  const ctx = new Ctx();
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.connect(ctx.destination);

  const now = ctx.currentTime;
  const beep = (t, freq) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + 0.12);
  };

  // Three short beeps
  beep(now + 0.00, 880);
  beep(now + 0.18, 880);
  beep(now + 0.36, 880);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.22, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

  // Clean up
  setTimeout(() => ctx.close().catch(() => {}), 900);
}

function render() {
  timeEl.textContent = formatTime(remainingSeconds);
  setProgressFromRemaining();

  timeEl.classList.toggle("done", completed);

  if (completed) {
    document.title = "Done — Pomodoro";
  } else if (running) {
    document.title = `${formatTime(remainingSeconds)} — Pomodoro`;
  } else {
    document.title = "Pomodoro Timer";
  }
}

function stopTicking() {
  if (tickId !== null) {
    clearInterval(tickId);
    tickId = null;
  }
  running = false;
  endTimeMs = null;
}
  if (tickId !== null) {
    clearInterval(tickId);
    tickId = null;
  }
  running = false;
  endTimeMs = null;


function updateButtons() {
  if (completed) {
    startBtn.textContent = "Start";
    startBtn.disabled = true;
    return;
  }

  startBtn.disabled = false;
  startBtn.textContent = running ? "Pause" : remainingSeconds === TOTAL_SECONDS ? "Start" : "Resume";
}

function computeRemainingFromEndTime() {
  if (!endTimeMs) return;
  const msLeft = endTimeMs - Date.now();
  remainingSeconds = clamp(Math.ceil(msLeft / 1000), 0, TOTAL_SECONDS);
}

function tick() {
  computeRemainingFromEndTime();

  if (remainingSeconds <= 0) {
    if (!completed) playAlarm();
    remainingSeconds = 0;
    completed = true;
    stopTicking();
  }

  render();
  updateButtons();
}

function startOrPause() {
  if (completed) return;

  if (!running) {
    // (Re)start
    running = true;
    endTimeMs = Date.now() + remainingSeconds * 1000;
    tick(); // immediate paint
    tickId = setInterval(tick, 250); // smoother + less drift
  } else {
    // Pause
    tick();
    stopTicking();
    render();
  }

  updateButtons();
}

function reset() {
  stopTicking();
  remainingSeconds = TOTAL_SECONDS;
  completed = false;
  render();
  updateButtons();
}

startBtn.addEventListener("click", startOrPause);
resetBtn.addEventListener("click", reset);

// Initial paint
render();
updateButtons();
