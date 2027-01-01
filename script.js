const powerBtn = document.getElementById('powerBtn');
const powerText = document.getElementById('powerText');
const powerIcon = document.getElementById('powerIcon');
const powerRing = document.getElementById('powerRing');
const lightStatus = document.getElementById('lightStatus');
const lightSub = document.getElementById('lightSub');
const statusMode = document.getElementById('statusMode');
const modeBtns = document.querySelectorAll('.mode-btn[data-mode]');
const clapToggle = document.getElementById('clapToggle');
const soundToggle = document.getElementById('soundToggle');
const colorPickerBtn = document.getElementById('colorPickerBtn');
const screenStrobeBtn = document.getElementById('screenStrobeBtn');
const colorPickerScreen = document.getElementById('colorPickerScreen');
const closeColor = document.getElementById('closeColor');
const colorGrid = document.getElementById('colorGrid');
const whiteLightBtn = document.getElementById('whiteLightBtn');

let isOn = false;
let currentMode = null;
let interval = null;
let screenStrobeInterval = null;
let screenStrobeActive = false;
window._blinkState = false;

// ===== Sound Engine =====
let audioCtx = null;
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playClickSound() {
  if (!soundToggle.checked) return;
  try {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = 1000;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.05);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.05);
  } catch (e) {}
}

function playTorchOnSound() {
  if (!soundToggle.checked) return;
  try {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1400, audioCtx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.12);
  } catch (e) {}
}

function playTorchOffSound() {
  if (!soundToggle.checked) return;
  try {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.12);
  } catch (e) {}
}

function setTorch(on, brightness = 1) {
  if (window.AndroidBridge && window.AndroidBridge.setTorch) {
    window.AndroidBridge.setTorch(on, brightness);
  } else {
    console.log('Torch:', on, brightness);
  }
}

const ON_ICON = `
  <svg viewBox="0 0 120 60" width="65" height="38">
    <path d="M10 18 h45 c5 0 10 -3 14 -8 v40 c-4 -5 -9 -8 -14 -8 H10 a6 6 0 0 1 -6 -6 V24 a6 6 0 0 1 6 -6 z" fill="#000"/>
    <rect x="40" y="25" width="16" height="8" rx="4" fill="#FFD700"/>
    <circle cx="44" cy="29" r="2.5" fill="#000"/>
    <rect x="70" y="10" width="6" height="38" rx="2" fill="#000"/>
    <line x1="82" y1="16" x2="96" y2="12" stroke="#000" stroke-width="4" stroke-linecap="round"/>
    <line x1="83" y1="24" x2="99" y2="23" stroke="#000" stroke-width="4" stroke-linecap="round"/>
    <line x1="83" y1="34" x2="99" y2="36" stroke="#000" stroke-width="4" stroke-linecap="round"/>
    <line x1="82" y1="42" x2="96" y2="48" stroke="#000" stroke-width="4" stroke-linecap="round"/>
  </svg>`;

const OFF_ICON = `
  <svg viewBox="0 0 120 60" width="65" height="38">
    <path d="M10 18 h45 c5 0 10 -3 14 -8 v40 c-4 -5 -9 -8 -14 -8 H10 a6 6 0 0 1 -6 -6 V24 a6 6 0 0 1 6 -6 z" fill="#000"/>
    <rect x="40" y="25" width="16" height="8" rx="4" fill="#FFD700"/>
    <circle cx="44" cy="29" r="2.5" fill="#000"/>
    <rect x="70" y="10" width="6" height="38" rx="2" fill="#000"/>
  </svg>`;

function updatePowerUI() {
  powerText.textContent = isOn ? 'ON' : 'OFF';
  powerRing.classList.toggle('active', isOn);
  powerBtn.classList.toggle('active', isOn);
  powerIcon.innerHTML = isOn ? ON_ICON : OFF_ICON;
  lightStatus.textContent = isOn ? 'LIGHT IS ON' : 'LIGHT IS OFF';
  lightSub.textContent = isOn ? 'Tap to Turn Off' : 'Tap to Turn On';
  statusMode.textContent = isOn ? (currentMode ? currentMode.toUpperCase() : 'STEADY') : 'OFF';
}

powerBtn.addEventListener('click', () => {
  if (isOn) {
    isOn = false;
    stopAllModes();
    setTorch(false);
    playTorchOffSound();
  } else {
    isOn = true;
    currentMode = 'steady';
    applyMode();
    playTorchOnSound();
  }
  updatePowerUI();
});

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode;
    if (isOn && currentMode === mode) {
      isOn = false;
      currentMode = null;
      stopAllModes();
      setTorch(false);
      playTorchOffSound();
      modeBtns.forEach(b => b.classList.remove('active'));
    } else {
      stopAllModes();
      currentMode = mode;
      isOn = true;
      modeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      applyMode();
      playTorchOnSound();
    }
    updatePowerUI();
  });
});

function stopAllModes() {
  if (interval) { clearInterval(interval); interval = null; }
  setTorch(false);
}

function applyMode() {
  stopAllModes();
  if (!isOn) return;
  if (currentMode === 'steady') setTorch(true);
  else if (currentMode === 'blink') {
    interval = setInterval(() => { window._blinkState = !window._blinkState; setTorch(window._blinkState); }, 500);
  } else if (currentMode === 'strobe') {
    interval = setInterval(() => { window._blinkState = !window._blinkState; setTorch(window._blinkState); }, 80);
  } else if (currentMode === 'sos') {
    const pattern = "...---...";
    let i = 0;
    interval = setInterval(() => {
      const char = pattern[i % pattern.length];
      const dur = char === '.' ? 150 : 450;
      setTorch(true); setTimeout(() => setTorch(false), dur); i++;
    }, 700);
  }
}

const fullscreenColor = document.createElement('div');
fullscreenColor.className = 'fullscreen-color';
const fullscreenClose = document.createElement('button');
fullscreenClose.className = 'fullscreen-close';
fullscreenClose.textContent = '✕';
fullscreenColor.appendChild(fullscreenClose);
document.body.appendChild(fullscreenColor);

function showFullscreenColor(color) {
  fullscreenColor.style.background = color;
  fullscreenColor.classList.add('show');
}

function hideFullscreenColor() {
  fullscreenColor.classList.remove('show');
  if (screenStrobeActive) {
    clearInterval(screenStrobeInterval);
    screenStrobeActive = false;
    screenStrobeBtn.classList.remove('active');
  }
}

fullscreenClose.addEventListener('click', () => {
  playClickSound();
  hideFullscreenColor();
});

const colors = [
  '#FF0000','#FF4500','#FFA500','#FFD700',
  '#FFFF00','#ADFF2F','#00FF00','#00FA9A',
  '#00FFFF','#1E90FF','#0000FF','#8A2BE2',
  '#FF00FF','#FF1493','#FFFFFF','#000000'
];

const discoColors = ['#FF0000','#00FF00','#0000FF','#FFD700','#00FFFF','#FF00FF'];

colors.forEach(color => {
  const div = document.createElement('div');
  div.className = 'color-box';
  div.style.background = color;
  div.addEventListener('click', () => {
    playClickSound();
    colorPickerScreen.classList.remove('show');
    if (screenStrobeActive) {
      clearInterval(screenStrobeInterval);
      screenStrobeActive = false;
      screenStrobeBtn.classList.remove('active');
    }
    showFullscreenColor(color);
  });
  colorGrid.appendChild(div);
});

colorPickerBtn.addEventListener('click', () => {
  if (screenStrobeActive) {
    clearInterval(screenStrobeInterval);
    screenStrobeActive = false;
    screenStrobeBtn.classList.remove('active');
    hideFullscreenColor();
  }
  colorPickerScreen.classList.add('show');
});

closeColor.addEventListener('click', () => {
  colorPickerScreen.classList.remove('show');
});

whiteLightBtn.addEventListener('click', () => {
  colorPickerScreen.classList.remove('show');
  if (screenStrobeActive) {
    clearInterval(screenStrobeInterval);
    screenStrobeActive = false;
    screenStrobeBtn.classList.remove('active');
  }
  showFullscreenColor('#FFFFFF');
});

screenStrobeBtn.addEventListener('click', () => {
  if (screenStrobeActive) {
    clearInterval(screenStrobeInterval);
    screenStrobeActive = false;
    screenStrobeBtn.classList.remove('active');
    hideFullscreenColor();
  } else {
    screenStrobeActive = true;
    screenStrobeBtn.classList.add('active');
    fullscreenColor.classList.add('show');
    let i = 0;
    screenStrobeInterval = setInterval(() => {
      fullscreenColor.style.background = discoColors[i % discoColors.length];
      i++;
    }, 120);
  }
});

function startNativeClap() {
  if (window.AndroidBridge && window.AndroidBridge.startClapDetection) {
    window.AndroidBridge.startClapDetection();
  }
}
clapToggle.addEventListener('change', () => {
  if (clapToggle.checked) startNativeClap();
  else if (window.AndroidBridge && window.AndroidBridge.stopClapDetection) window.AndroidBridge.stopClapDetection();
});

// ==== YEH NAYA FUNCTION CLAP SE UI SYNC KAREGA ====
window.onClapStateChanged = function(state) {
  isOn = state;
  if (isOn) {
    currentMode = 'steady';
    applyMode();
    playTorchOnSound();
  } else {
    stopAllModes();
    playTorchOffSound();
  }
  updatePowerUI();
};

window.onClapDetected = function() {
  // fallback for older builds
  isOn = !isOn;
  if (isOn) applyMode();
  else stopAllModes();
  updatePowerUI();
};

isOn = false;
currentMode = null;
updatePowerUI();
startNativeClap();
