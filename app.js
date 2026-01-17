const textInput = document.getElementById("textInput");
const rsvp = document.getElementById("rsvp");
const helperText = document.getElementById("helperText");
const playPauseButton = document.getElementById("playPause");
const restartButton = document.getElementById("restart");
const wpmRange = document.getElementById("wpmRange");
const wpmNumber = document.getElementById("wpmNumber");
const pauseRange = document.getElementById("pauseRange");
const pauseNumber = document.getElementById("pauseNumber");

const STORAGE_TEXT = "rsvp-text";
const STORAGE_WPM = "rsvp-wpm";
const STORAGE_PAUSE = "rsvp-pause";
const SHORT_PAUSE = 1.2;
const DEFAULT_LONG_PAUSE = 1.5;

let words = [];
let currentIndex = 0;
let isPlaying = false;
let timerId = null;
let wpm = 320;
let longPauseMultiplier = DEFAULT_LONG_PAUSE;

const shortPauseRegex = /[,;:]$/;
const longPauseRegex = /[.!?]$/;

const savedText = localStorage.getItem(STORAGE_TEXT);
const savedWpm = localStorage.getItem(STORAGE_WPM);
const savedPause = localStorage.getItem(STORAGE_PAUSE);

if (savedText) {
  textInput.value = savedText;
}

if (savedWpm) {
  wpm = Number(savedWpm);
}

if (savedPause) {
  longPauseMultiplier = Number(savedPause);
}

wpmRange.value = wpm;
wpmNumber.value = wpm;
pauseRange.value = longPauseMultiplier;
pauseNumber.value = longPauseMultiplier;

function sanitizeText(value) {
  return value.replace(/\s+/g, " ").trim();
}

function splitWords(text) {
  if (!text) return [];
  return text.split(" ");
}

function updateHelper(message) {
  helperText.textContent = message;
}

function updateDisplay(word) {
  rsvp.innerHTML = word ? highlightWord(word) : "";
}

function highlightWord(word) {
  if (!word) return "";
  const letters = word.split("");
  const index = getFocalIndex(letters.length);
  const before = letters.slice(0, index).join("");
  const focal = letters[index] || "";
  const after = letters.slice(index + 1).join("");
  return `
    <span class="rsvp-word">
      <span class="before">${before}</span>
      <span class="focal">${focal}</span>
      <span class="after">${after}</span>
    </span>
  `;
}

function getFocalIndex(length) {
  if (length <= 1) return 0;
  return Math.floor((length - 1) / 2);
}

function getIntervalForWord(word) {
  const baseInterval = 60000 / wpm;
  if (longPauseRegex.test(word)) return baseInterval * longPauseMultiplier;
  if (shortPauseRegex.test(word)) return baseInterval * SHORT_PAUSE;
  return baseInterval;
}

function showCurrentWord() {
  if (!words.length) {
    updateHelper("Paste or type text to start.");
    updateDisplay("");
    return;
  }

  const currentWord = words[currentIndex] || "";
  updateHelper(`Word ${currentIndex + 1} of ${words.length}`);
  updateDisplay(currentWord);
}

function scheduleNextWord() {
  if (!isPlaying) return;
  if (!words.length) {
    pause();
    updateHelper("Add some text to begin.");
    return;
  }

  if (currentIndex >= words.length) {
    pause();
    updateHelper("End of text. Restart to read again.");
    return;
  }

  showCurrentWord();
  const delay = getIntervalForWord(words[currentIndex]);
  currentIndex += 1;
  timerId = window.setTimeout(scheduleNextWord, delay);
}

function play() {
  const text = sanitizeText(textInput.value);
  if (!text) {
    words = [];
    currentIndex = 0;
    updateDisplay("");
    updateHelper("Please enter text before playing.");
    return;
  }

  words = splitWords(text);
  localStorage.setItem(STORAGE_TEXT, textInput.value);
  isPlaying = true;
  playPauseButton.textContent = "Pause";
  playPauseButton.classList.add("active");
  scheduleNextWord();
}

function pause() {
  isPlaying = false;
  playPauseButton.textContent = "Play";
  playPauseButton.classList.remove("active");
  if (timerId) {
    window.clearTimeout(timerId);
    timerId = null;
  }
}

function togglePlayPause() {
  if (isPlaying) {
    pause();
    return;
  }
  play();
}

function restart() {
  currentIndex = 0;
  if (isPlaying) {
    if (timerId) window.clearTimeout(timerId);
    scheduleNextWord();
  } else {
    showCurrentWord();
  }
}

function setWpm(value) {
  const nextWpm = Number(value);
  if (Number.isNaN(nextWpm)) return;
  wpm = Math.min(900, Math.max(100, nextWpm));
  wpmRange.value = wpm;
  wpmNumber.value = wpm;
  localStorage.setItem(STORAGE_WPM, String(wpm));

  if (isPlaying) {
    if (timerId) window.clearTimeout(timerId);
    scheduleNextWord();
  }
}

function setLongPause(value) {
  const nextPause = Number(value);
  if (Number.isNaN(nextPause)) return;
  longPauseMultiplier = Math.min(2.5, Math.max(1, nextPause));
  const rounded = Math.round(longPauseMultiplier * 10) / 10;
  pauseRange.value = rounded;
  pauseNumber.value = rounded;
  longPauseMultiplier = rounded;
  localStorage.setItem(STORAGE_PAUSE, String(longPauseMultiplier));
}

textInput.addEventListener("input", (event) => {
  const value = event.target.value;
  localStorage.setItem(STORAGE_TEXT, value);
  if (!value.trim()) {
    updateHelper("Paste or type text to start.");
    updateDisplay("");
  }
});

playPauseButton.addEventListener("click", togglePlayPause);
restartButton.addEventListener("click", restart);

wpmRange.addEventListener("input", (event) => setWpm(event.target.value));
wpmNumber.addEventListener("input", (event) => setWpm(event.target.value));
pauseRange.addEventListener("input", (event) => setLongPause(event.target.value));
pauseNumber.addEventListener("input", (event) => setLongPause(event.target.value));

window.addEventListener("keydown", (event) => {
  if (event.target === textInput) return;
  if (event.code === "Space") {
    event.preventDefault();
    togglePlayPause();
  }
  if (event.key.toLowerCase() === "r") {
    restart();
  }
});

showCurrentWord();
