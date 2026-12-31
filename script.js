const powerBtn = document.getElementById('powerBtn');
const powerText = document.getElementById('powerText');
const powerIcon = document.getElementById('powerIcon');
const powerRing = document.getElementById('powerRing');
const lightStatus = document.getElementById('lightStatus');
const lightSub = document.getElementById('lightSub');
const statusMode = document.getElementById('statusMode');
const statusBright = document.getElementById('statusBright');
const brightSlider = document.getElementById('brightSlider');
const brightValue = document.getElementById('brightValue');
const modeBtns = document.querySelectorAll('.mode-btn');
const clapToggle = document.getElementById('clapToggle');

let isOn = true;
let currentMode = 'steady';
let interval = null;
window._blinkState = false;

function setTorch(on, brightness = 1) {
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Flashlight) {
    window.Capacitor.Plugins.Flashlight.set({ enabled: on }).catch(err => console.log('Torch error:', err));
  } else if (window.AndroidBridge && window.AndroidBridge.setTorch) {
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
}

powerBtn.addEventListener('click', () => {
  isOn = !isOn;
  updatePowerUI();
  if (!isOn) stopPattern();
  else applyMode();
});

brightSlider.addEventListener('input', () => {
  const val = brightSlider.value;
  brightValue.textContent = val + '%';
  statusBright.textContent = val + '%';
  if (isOn) setTorch(true, val / 100);
});

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    modeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentMode = btn.dataset.mode;
    statusMode.textContent = currentMode.toUpperCase();
    if (isOn) applyMode();
  });
});

function stopPattern() {
  if (interval) { clearInterval(interval); interval = null; }
  setTorch(false);
}

function applyMode() {
  stopPattern();
  const bright = brightSlider.value / 100;
  if (!isOn) return;
  if (currentMode === 'steady') {
    setTorch(true, bright);
  } else if (currentMode === 'blink') {
    interval = setInterval(() => {
      window._blinkState = !window._blinkState;
      setTorch(window._blinkState, bright);
    }, 500);
  } else if (currentMode === 'strobe') {
    interval = setInterval(() => {
      window._blinkState = !window._blinkState;
      setTorch(window._blinkState, bright);
    }, 80);
  } else if (currentMode === 'sos') {
    const pattern = "...---...";
    let i = 0;
    interval = setInterval(() => {
      const char = pattern[i % pattern.length];
      const dur = char === '.' ? 150 : 450;
      setTorch(true, bright);
      setTimeout(() => setTorch(false), dur);
      i++;
    }, 700);
  }
}

let audioCtx, analyser, dataArray, micStream;
clapToggle.addEventListener('change', async () => {
  if (clapToggle.checked) {
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(micStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      detectClap();
    } catch (e) {
      alert('Microphone permission needed for Clap feature');
      clapToggle.checked = false;
    }
  } else {
    if (micStream) micStream.getTracks().forEach(t => t.stop());
    if (audioCtx) audioCtx.close();
  }
});

function detectClap() {
  if (!clapToggle.checked) return;
  analyser.getByteFrequencyData(dataArray);
  let sum = 0;
  for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
  const avg = sum / dataArray.length;
  if (avg > 120) {
    powerBtn.click();
    setTimeout(() => {}, 300);
  }
  requestAnimationFrame(detectClap);
}

updatePowerUI();
applyMode();
