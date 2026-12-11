import * as THREE from 'three';
import UNITS from './data/units.json';
import ENEMIES_DATA from './data/enemies.json';
import LEVELS from './data/levels.json';
import BUILDINGS from './data/buildings.json';
import I18N from './data/i18n.json';
import { loadMeta, saveMeta } from './meta.js';

const ROWS = 5;
const COLS = 9;
const TILE_SIZE = 1.0;
const GAP = 0.06;
const SAVE_KEY = 'luy_tre_lang_save_v2';

const meta = loadMeta();
const saveData = meta;
const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
const terrainGrid = Array.from({ length: ROWS }, (_, r) =>
  Array.from({ length: COLS }, (__, c) => ((r === 2 && c >= 3 && c <= 5) ? 'mud' : (r === 0 || r === 4) && c <= 2 ? 'highland' : 'grass'))
);
let selectedUnit = 'rice_bush';
let currentLevelIdx = 0;
let heroCooldown = 0;
let dayTime = 0;
const unitCooldowns = { rice_bush: 0, archer: 0, bamboo: 0, spike: 0, fire: 0, drum: 0 };

let rice = 100;
let riceTimer = 0;
let waveIndex = 0;
let waveSpawned = 0;
let totalSpawned = 0;
let enemyTimer = 0;
let gameState = 'menu';
let timeScale = 1;
let isMuted = false;
let reduceMotion = false;
let morale = 0;
let moraleBuffTimer = 0;
let comboCount = 0;
let comboTimer = 0;
let shakeTime = 0;
let shakeIntensity = 0.16;
let hitstopTime = 0;
let tutorialStep = 0;

const enemies = [];
const defenders = [];
const bullets = [];
const FIRE_INTERVAL = 1.4;
const BULLET_SPEED = 4.5;

const riceHud = document.getElementById('rice-hud');
const waveLabel = document.getElementById('wave-label');
const waveProgressFill = document.getElementById('wave-progress-fill');
const waveBanner = document.getElementById('wave-banner');
const tutorialHud = document.getElementById('tutorial-hud');
const debugHud = document.getElementById('debug-hud');
const statusOverlay = document.getElementById('status-overlay');
const statusText = document.getElementById('status-text');
const startOverlay = document.getElementById('start-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const progressText = document.getElementById('progress-text');
const levelSelectEl = document.getElementById('level-select');
const muteBtn = document.getElementById('mute-btn');
const speedBtn = document.getElementById('speed-btn');
const motionBtn = document.getElementById('motion-btn');
const moraleBtn = document.getElementById('morale-btn');
const wavePreviewEl = document.getElementById('wave-preview');
const unitButtons = Array.from(document.querySelectorAll('.unit-btn'));

progressText.textContent = `Chiến thắng: ${saveData.wins}`;
LEVELS.forEach((lvl, idx) => {
  const btn = document.createElement('button');
  btn.className = 'ctrl-btn';
  const stars = saveData.stars[lvl.id] || 0;
  btn.textContent = `${lvl.name} (${'★'.repeat(stars)}${'☆'.repeat(3 - stars)})`;
  btn.style.borderColor = idx === 0 ? '#f1c40f' : '#4a5568';
  btn.addEventListener('click', () => {
    currentLevelIdx = idx;
    Array.from(levelSelectEl.children).forEach((c, i) => {
      c.style.borderColor = i === idx ? '#f1c40f' : '#4a5568';
    });
  });
  levelSelectEl.appendChild(btn);
});

// --- Web Audio API ---
let audioCtx = null;
function ensureAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
function playTone(type, f1, f2, dur, vol) {
  if (!audioCtx || isMuted) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f1, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(f2, audioCtx.currentTime + dur);
  gain.gain.setValueAtTime(vol, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + dur + 0.02);
}
const playDrum = () => playTone('sine', 140, 42, 0.25, 0.35);
const playArrow = () => playTone('triangle', 700, 260, 0.1, 0.12);
const playHit = () => playTone('square', 180, 60, 0.08, 0.15);

// --- Textures ---
function createArtTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#2b1b12';

  if (kind === 'field_bg') {
    ctx.fillStyle = '#4a7c38';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#365e28';
    for (let y = 16; y < 128; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
  } else if (kind === 'rice_bush') {
    ctx.fillStyle = '#f1c40f';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(64 + i * 14, 70, 12, 36, i * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'archer') {
    ctx.fillStyle = '#2980b9';
    ctx.beginPath();
    ctx.arc(64, 38, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(46, 56, 36, 50);
    ctx.strokeRect(46, 56, 36, 50);
  } else if (kind === 'bamboo') {
    ctx.fillStyle = '#1e8449';
    for (let x = 28; x <= 84; x += 28) {
      ctx.fillRect(x, 20, 18, 92);
      ctx.strokeRect(x, 20, 18, 92);
    }
  } else if (kind === 'spike') {
    ctx.fillStyle = '#95a5a6';
    for (let x = 26; x <= 90; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 100);
      ctx.lineTo(x + 12, 36);
      ctx.lineTo(x + 24, 100);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'fire') {
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.arc(64, 68, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'drum') {
    ctx.fillStyle = '#d4ac0d';
    ctx.beginPath();
    ctx.ellipse(64, 64, 38, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const colors = { bandit: '#c0392b', runner: '#e67e22', shield: '#7f8c8d', ranged: '#9b59b6', siege: '#8e44ad' };
    ctx.fillStyle = colors[kind] || '#c0392b';
    ctx.beginPath();
    ctx.arc(64, 36, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(42, 54, 44, 56);
    ctx.strokeRect(42, 54, 44, 56);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const textureLoader = new THREE.TextureLoader();
function loadArtTexture(kind, url) {
  const fallback = createArtTexture(kind);
  if (!url) return fallback;
  const tex = textureLoader.load(url, (l) => { l.colorSpace = THREE.SRGBColorSpace; }, undefined, () => {});
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const textures = {
  field_bg: loadArtTexture('field_bg', null),
  rice_bush: loadArtTexture('rice_bush', '/assets/rice_bush.jpg'),
  archer: loadArtTexture('archer', null),
  bamboo: loadArtTexture('bamboo', '/assets/bamboo.jpg'),
  spike: loadArtTexture('spike', null),
  fire: loadArtTexture('fire', null),
  drum: loadArtTexture('drum', null),
  bandit: loadArtTexture('bandit', '/assets/enemy.jpg'),
  runner: loadArtTexture('runner', null),
  shield: loadArtTexture('shield', null),
  ranged: loadArtTexture('ranged', null),
  siege: loadArtTexture('siege', null),
};

// --- Scene & Responsive Camera (Slice 2.10) ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1d24);
const BASE_CAM_POS = new THREE.Vector3(0, 8.5, 6.5);
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
function updateCameraAspect() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.fov = aspect < 1.2 ? 58 : 45;
  camera.updateProjectionMatrix();
}
updateCameraAspect();
camera.position.copy(BASE_CAM_POS);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
renderer.setSize(window.innerWidth, window.innerHeight);
let qualityLevel = 'medium';
const QUALITY_PR = { low: 0.75, medium: 1.0, high: Math.min(window.devicePixelRatio, 1.5) };
renderer.setPixelRatio(QUALITY_PR[qualityLevel]);
document.body.appendChild(renderer.domElement);
const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
scene.add(ambientLight);

// --- Slice 2.8: Living Background (wind sway shader + drifting clouds) ---
const fieldMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uMap: { value: textures.field_bg } },
  vertexShader: `
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 p = position;
      p.z += sin(p.x * 1.5 + uTime * 2.0) * 0.03;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D uMap;
    varying vec2 vUv;
    void main() {
      gl_FragColor = texture2D(uMap, vUv);
    }
  `,
});
const fieldPlane = new THREE.Mesh(new THREE.PlaneGeometry(COLS * TILE_SIZE + 2, ROWS * TILE_SIZE + 1.5, 12, 6), fieldMat);
fieldPlane.rotation.x = -Math.PI / 2;
fieldPlane.position.y = -0.1;
scene.add(fieldPlane);

// --- Tiles InstancedMesh ---
const offsetX = ((COLS - 1) * TILE_SIZE) / 2;
const offsetZ = ((ROWS - 1) * TILE_SIZE) / 2;
const tileGeo = new THREE.BoxGeometry(TILE_SIZE - GAP, 0.12, TILE_SIZE - GAP);
const tileMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
const tileInstanced = new THREE.InstancedMesh(tileGeo, tileMat, ROWS * COLS);
const COLOR_EMPTY = new THREE.Color(0x588c44);
const COLOR_MUD = new THREE.Color(0x6e5a3a);
const COLOR_HIGHLAND = new THREE.Color(0x7fb069);
const COLOR_OCCUPIED = new THREE.Color(0x3498db);
const COLOR_HOVER = new THREE.Color(0x9be564);
const dummy = new THREE.Object3D();

function baseTileColor(r, c) {
  if (grid[r][c]) return COLOR_OCCUPIED;
  if (terrainGrid[r][c] === 'mud') return COLOR_MUD;
  if (terrainGrid[r][c] === 'highland') return COLOR_HIGHLAND;
  return COLOR_EMPTY;
}

for (let row = 0; row < ROWS; row++) {
  for (let col = 0; col < COLS; col++) {
    const idx = row * COLS + col;
    dummy.position.set(col * TILE_SIZE - offsetX, 0, row * TILE_SIZE - offsetZ);
    dummy.updateMatrix();
    tileInstanced.setMatrixAt(idx, dummy.matrix);
    tileInstanced.setColorAt(idx, baseTileColor(row, col));
  }
}
tileInstanced.instanceMatrix.needsUpdate = true;
if (tileInstanced.instanceColor) tileInstanced.instanceColor.needsUpdate = true;
scene.add(tileInstanced);

// Preview Sprite
const previewMat = new THREE.SpriteMaterial({ map: textures.rice_bush, transparent: true, opacity: 0.5 });
const previewSprite = new THREE.Sprite(previewMat);
previewSprite.scale.set(0.85, 0.85, 1);
previewSprite.visible = false;
scene.add(previewSprite);

// --- Slice 2.5: InstancedMesh Bullets (pool 64 = 1 draw call) ---
const BULLET_POOL = 64;
// --- A1: Active Rice Bundles (InstancedMesh pool 32 = 1 draw call) ---
const RICE_POOL = 32;
const riceGeo = new THREE.SphereGeometry(0.18, 8, 8);
const riceMat = new THREE.MeshBasicMaterial({ color: 0xf1c40f });
const riceInstanced = new THREE.InstancedMesh(riceGeo, riceMat, RICE_POOL);
riceInstanced.frustumCulled = false;
const riceBundles = Array.from({ length: RICE_POOL }, () => ({ active: false, x: 0, z: 0, life: 0 }));
for (let i = 0; i < RICE_POOL; i++) {
  dummy.scale.set(0, 0, 0);
  dummy.updateMatrix();
  riceInstanced.setMatrixAt(i, dummy.matrix);
}
scene.add(riceInstanced);

function spawnRiceBundle(x, z) {
  const slot = riceBundles.find((b) => !b.active);
  if (!slot) return;
  slot.active = true;
  slot.x = x;
  slot.z = z;
  slot.life = 6.0;
}

function addMorale(amount) {
  morale = Math.min(100, morale + amount);
  moraleBtn.textContent = `[E] Trống Đồng (${Math.floor(morale)}%)`;
  moraleBtn.disabled = morale < 100;
}

function triggerMoraleDrum() {
  if (gameState !== 'playing' || morale < 100) return;
  morale = 0;
  moraleBuffTimer = 6.0;
  moraleBtn.textContent = '[E] Trống Đồng (0%)';
  moraleBtn.disabled = true;
  playDrum();
  defenders.forEach((d) => {
    if (d.type === 'bamboo') {
      d.hp = d.maxHp;
      d.hpFill.scale.x = 1;
    }
  });
  showBanner('Trống Đồng Khí Thế!');
}
moraleBtn.addEventListener('click', triggerMoraleDrum);
motionBtn.addEventListener('click', () => {
  reduceMotion = !reduceMotion;
  motionBtn.textContent = reduceMotion ? 'Chuyển động: Giảm' : 'Chuyển động: Đủ';
});

const bulletGeo = new THREE.SphereGeometry(0.12, 8, 8);
const bulletMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const bulletInstanced = new THREE.InstancedMesh(bulletGeo, bulletMat, BULLET_POOL);
bulletInstanced.frustumCulled = false;
for (let i = 0; i < BULLET_POOL; i++) {
  dummy.scale.set(0, 0, 0);
  dummy.updateMatrix();
  bulletInstanced.setMatrixAt(i, dummy.matrix);
}
scene.add(bulletInstanced);

// --- Particles (Points + ShaderMaterial, pool 500 = 1 draw call) ---
const PARTICLE_POOL = 500;
const pPositions = new Float32Array(PARTICLE_POOL * 3);
const pVelocities = new Float32Array(PARTICLE_POOL * 3);
const pStartTimes = new Float32Array(PARTICLE_POOL).fill(-10);
const pColors = new Float32Array(PARTICLE_POOL * 3);
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
pGeo.setAttribute('aVel', new THREE.BufferAttribute(pVelocities, 3));
pGeo.setAttribute('aStart', new THREE.BufferAttribute(pStartTimes, 1));
pGeo.setAttribute('aColor', new THREE.BufferAttribute(pColors, 3));
const pMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    attribute vec3 aVel; attribute float aStart; attribute vec3 aColor;
    uniform float uTime; varying float vAlpha; varying vec3 vColor;
    void main() {
      float age = uTime - aStart;
      vAlpha = (age >= 0.0 && age < 0.6) ? (1.0 - age / 0.6) : 0.0;
      vColor = aColor;
      vec3 pos = position + aVel * max(age, 0.0);
      pos.y -= 1.5 * age * age;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = vAlpha > 0.0 ? 8.0 : 0.0;
    }
  `,
  fragmentShader: `varying float vAlpha; varying vec3 vColor; void main() { if (vAlpha <= 0.01) discard; gl_FragColor = vec4(vColor, vAlpha); }`,
  transparent: true,
  depthWrite: false,
});
const particleSystem = new THREE.Points(pGeo, pMat);
particleSystem.frustumCulled = false;
scene.add(particleSystem);

let pCursor = 0;
function emitParticles(x, y, z, colorHex, count = 10) {
  const c = new THREE.Color(colorHex);
  const now = pMat.uniforms.uTime.value;
  for (let i = 0; i < count; i++) {
    const idx = pCursor % PARTICLE_POOL;
    pCursor++;
    pPositions[idx * 3] = x; pPositions[idx * 3 + 1] = y; pPositions[idx * 3 + 2] = z;
    pVelocities[idx * 3] = (Math.random() - 0.5) * 1.8;
    pVelocities[idx * 3 + 1] = Math.random() * 1.8 + 0.5;
    pVelocities[idx * 3 + 2] = (Math.random() - 0.5) * 1.8;
    pStartTimes[idx] = now;
    pColors[idx * 3] = c.r; pColors[idx * 3 + 1] = c.g; pColors[idx * 3 + 2] = c.b;
  }
  pGeo.attributes.position.needsUpdate = true;
  pGeo.attributes.aVel.needsUpdate = true;
  pGeo.attributes.aStart.needsUpdate = true;
  pGeo.attributes.aColor.needsUpdate = true;
}

function createHpBar(parent, yOffset = 0.55) {
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.1), new THREE.MeshBasicMaterial({ color: 0x222222 }));
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.07), new THREE.MeshBasicMaterial({ color: 0x2ecc71 }));
  fill.position.z = 0.01;
  bg.add(fill);
  bg.position.set(0, yOffset, 0);
  parent.add(bg);
  return fill;
}

// --- Input & UI ---
function selectUnit(unit) {
  selectedUnit = unit;
  unitButtons.forEach((b) => b.classList.toggle('selected', b.dataset.unit === unit));
}
unitButtons.forEach((btn) => btn.addEventListener('click', () => { ensureAudio(); selectUnit(btn.dataset.unit); }));

const villageOverlay = document.getElementById('village-overlay');
const villageRes = document.getElementById('village-res');
const villageBuildings = document.getElementById('village-buildings');
const villageUpgrades = document.getElementById('village-upgrades');
const villageHeroes = document.getElementById('village-heroes');
const analyticsOptIn = document.getElementById('analytics-optin');
const heroSkillBtn = document.getElementById('hero-skill-btn');

function applyLang() {
  const t = I18N[meta.lang] || I18N.vi;
  document.getElementById('menu-title').textContent = t.title;
  document.getElementById('start-btn').textContent = t.start;
  document.getElementById('village-btn').textContent = t.village;
  document.getElementById('lang-btn').textContent = t.lang;
  document.getElementById('village-back-btn').textContent = t.back;
  document.getElementById('resume-btn').textContent = t.resume;
  heroSkillBtn.textContent = t.skill;
}
applyLang();

function renderVillage() {
  villageRes.textContent = `Lúa: ${meta.resources.rice} | Tre: ${meta.resources.bamboo} | Gỗ: ${meta.resources.wood}`;
  villageBuildings.innerHTML = '';
  for (const [k, b] of Object.entries(BUILDINGS)) {
    const btn = document.createElement('button');
    btn.className = 'ctrl-btn';
    btn.textContent = `${meta.lang === 'en' ? b.name_en : b.name_vi} Lv.${meta.buildings[k]} (+${b.ratePerHour}/h)`;
    btn.onclick = () => {
      const [resKey, cost] = Object.entries(b.cost)[0];
      if (meta.resources[resKey] >= cost) {
        meta.resources[resKey] -= cost;
        meta.buildings[k] += 1;
        saveMeta(meta);
        renderVillage();
      }
    };
    villageBuildings.appendChild(btn);
  }
  villageUpgrades.innerHTML = '';
  for (const uKey of ['hp', 'dmg', 'cooldown']) {
    const btn = document.createElement('button');
    btn.className = 'ctrl-btn';
    btn.textContent = `Nâng ${uKey.toUpperCase()} Lv.${meta.upgrades[uKey]} (20 Tre)`;
    btn.onclick = () => {
      if (meta.resources.bamboo >= 20) {
        meta.resources.bamboo -= 20;
        meta.upgrades[uKey] += 1;
        saveMeta(meta);
        renderVillage();
      }
    };
    villageUpgrades.appendChild(btn);
  }
  villageHeroes.innerHTML = '';
  for (const [hKey, hName] of [['tran_hung_dao', 'Trần Hưng Đạo'], ['le_loi', 'Lê Lợi'], ['hai_ba_trung', 'Hai Bà Trưng']]) {
    const btn = document.createElement('button');
    btn.className = 'ctrl-btn';
    btn.textContent = hName;
    btn.style.borderColor = meta.hero === hKey ? '#f1c40f' : '#4a5568';
    btn.onclick = () => { meta.hero = hKey; saveMeta(meta); renderVillage(); };
    villageHeroes.appendChild(btn);
  }
  analyticsOptIn.checked = meta.analyticsOptIn;
}

document.getElementById('village-btn').addEventListener('click', () => {
  startOverlay.style.display = 'none';
  renderVillage();
  villageOverlay.style.display = 'flex';
});
document.getElementById('village-back-btn').addEventListener('click', () => {
  villageOverlay.style.display = 'none';
  startOverlay.style.display = 'flex';
});
document.getElementById('lang-btn').addEventListener('click', () => {
  meta.lang = meta.lang === 'vi' ? 'en' : 'vi';
  saveMeta(meta);
  applyLang();
});
analyticsOptIn.addEventListener('change', () => {
  meta.analyticsOptIn = analyticsOptIn.checked;
  saveMeta(meta);
});

function triggerHeroSkill() {
  if (gameState !== 'playing' || heroCooldown > 0) return;
  heroCooldown = 15.0;
  playDrum();
  shakeTime = 0.25;
  shakeIntensity = 0.25;
  enemies.forEach((e) => {
    if (meta.hero === 'le_loi') e.hp -= 3;
    else if (meta.hero === 'hai_ba_trung') e.slowTimer = 5.0;
    else e.hp -= 1.5;
    e.hpFill.scale.x = Math.max(0, e.hp / e.maxHp);
  });
}
heroSkillBtn.addEventListener('click', triggerHeroSkill);

document.getElementById('start-btn').addEventListener('click', () => {
  ensureAudio();
  startOverlay.style.display = 'none';
  gameState = 'playing';
  playDrum();
  showBanner(LEVELS[currentLevelIdx].waves[0].label);
});
document.getElementById('resume-btn').addEventListener('click', () => {
  if (gameState === 'paused') { pauseOverlay.style.display = 'none'; gameState = 'playing'; }
});
muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? 'Âm thanh: Tắt' : 'Âm thanh: Bật';
});
speedBtn.addEventListener('click', () => {
  timeScale = timeScale === 1 ? 2 : 1;
  speedBtn.textContent = `x${timeScale}`;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && gameState === 'playing') { gameState = 'paused'; pauseOverlay.style.display = 'flex'; }
});

let showDebug = false;
window.addEventListener('keydown', (e) => {
  const keyMap = { '1': 'rice_bush', '2': 'archer', '3': 'bamboo', '4': 'spike', '5': 'fire', '6': 'drum', '7': 'shovel' };
  if (keyMap[e.key]) selectUnit(keyMap[e.key]);
  else if (e.key === 'e' || e.key === 'E') triggerMoraleDrum();
  else if (e.key === 'q' || e.key === 'Q') triggerHeroSkill();
  else if (e.key === 'F3') { e.preventDefault(); showDebug = !showDebug; debugHud.style.display = showDebug ? 'block' : 'none'; }
  else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
    if (gameState === 'playing') { gameState = 'paused'; pauseOverlay.style.display = 'flex'; }
    else if (gameState === 'paused') { gameState = 'playing'; pauseOverlay.style.display = 'none'; }
  }
});
window.addEventListener('contextmenu', (e) => { e.preventDefault(); selectUnit(null); });

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();
let hoveredCell = null;

function getGridCellFromPointer(clientX, clientY) {
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  if (!raycaster.ray.intersectPlane(groundPlane, hitPoint)) return null;
  const col = Math.round((hitPoint.x + offsetX) / TILE_SIZE);
  const row = Math.round((hitPoint.z + offsetZ) / TILE_SIZE);
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null;
  return { row, col };
}

window.addEventListener('pointermove', (e) => {
  if (hoveredCell) {
    tileInstanced.setColorAt(hoveredCell.row * COLS + hoveredCell.col, grid[hoveredCell.row][hoveredCell.col] ? COLOR_OCCUPIED : COLOR_EMPTY);
  }
  hoveredCell = getGridCellFromPointer(e.clientX, e.clientY);
  if (hoveredCell && selectedUnit && selectedUnit !== 'shovel' && gameState === 'playing') {
    tileInstanced.setColorAt(hoveredCell.row * COLS + hoveredCell.col, COLOR_HOVER);
    const spec = UNITS[selectedUnit];
    const canPlace = !grid[hoveredCell.row][hoveredCell.col] && rice >= spec.cost && unitCooldowns[selectedUnit] <= 0;
    previewMat.map = textures[selectedUnit];
    previewMat.color.setHex(canPlace ? 0xffffff : 0xff4444);
    previewSprite.position.set(hoveredCell.col * TILE_SIZE - offsetX, 0.45, hoveredCell.row * TILE_SIZE - offsetZ);
    previewSprite.visible = true;
  } else {
    previewSprite.visible = false;
  }
  if (tileInstanced.instanceColor) tileInstanced.instanceColor.needsUpdate = true;
});

window.addEventListener('pointerdown', (event) => {
  ensureAudio();
  if (event.button !== 0 || gameState !== 'playing' || !selectedUnit) return;
  const cell = getGridCellFromPointer(event.clientX, event.clientY);
  if (!cell) return;
  const { row, col } = cell;
  const idx = row * COLS + col;

  // A1: Click to collect rice bundle on this cell
  const bx = col * TILE_SIZE - offsetX;
  const bz = row * TILE_SIZE - offsetZ;
  const bundle = riceBundles.find((b) => b.active && Math.abs(b.x - bx) < 0.45 && Math.abs(b.z - bz) < 0.45);
  if (bundle) {
    bundle.active = false;
    rice += 35;
    addMorale(10);
    emitParticles(bx, 0.3, bz, 0xf1c40f, 8);
    return;
  }

  if (selectedUnit === 'shovel') {
    const target = grid[row][col];
    if (target) {
      rice += Math.floor(UNITS[target.type].cost * 0.5);
      emitParticles(target.mesh.position.x, 0.3, target.mesh.position.z, 0x95a5a6, 12);
      scene.remove(target.mesh);
      grid[row][col] = null;
      const dIdx = defenders.indexOf(target);
      if (dIdx !== -1) defenders.splice(dIdx, 1);
      tileInstanced.setColorAt(idx, COLOR_EMPTY);
      if (tileInstanced.instanceColor) tileInstanced.instanceColor.needsUpdate = true;
    }
    return;
  }

  const spec = UNITS[selectedUnit];
  if (!grid[row][col] && rice >= spec.cost && unitCooldowns[selectedUnit] <= 0) {
    rice -= spec.cost;
    unitCooldowns[selectedUnit] = spec.cooldown;
    tileInstanced.setColorAt(idx, COLOR_OCCUPIED);
    if (tileInstanced.instanceColor) tileInstanced.instanceColor.needsUpdate = true;
    playDrum();

    const x = col * TILE_SIZE - offsetX;
    const z = row * TILE_SIZE - offsetZ;
    emitParticles(x, 0.2, z, 0xd4ac0d, 10);

    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures[selectedUnit] }));
    sprite.scale.set(0.85, 0.85, 1);
    sprite.position.set(x, 0.45, z);
    scene.add(sprite);

    const hpFill = createHpBar(sprite, 0.55);
    const defender = { type: selectedUnit, mesh: sprite, hpFill, maxHp: spec.hp, hp: spec.hp, row, col, timer: FIRE_INTERVAL };
    grid[row][col] = defender;
    defenders.push(defender);

    if (tutorialStep === 0 && selectedUnit === 'rice_bush') {
      tutorialStep = 1;
      tutorialHud.textContent = 'Hướng dẫn 2/4: Chọn [2] Cung Thủ để bắn địch ➔';
    } else if (tutorialStep === 1 && selectedUnit === 'archer') {
      tutorialStep = 2;
      tutorialHud.textContent = 'Hướng dẫn 3/4: Chờ Khóm Lúa sinh thêm Lúa...';
    } else if (tutorialStep === 3 && selectedUnit === 'bamboo') {
      tutorialStep = 4;
      tutorialHud.style.display = 'none';
    }
  }
});

window.addEventListener('resize', () => {
  updateCameraAspect();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function showBanner(text) {
  waveBanner.textContent = text;
  waveBanner.style.display = 'block';
  setTimeout(() => { waveBanner.style.display = 'none'; }, 2200);
}

function endGame(state, message) {
  gameState = state;
  if (meta.analyticsOptIn) {
    meta.stats.played += 1;
    if (state === 'victory') meta.stats.wins += 1;
    else meta.stats.losses += 1;
  }
  if (state === 'victory') {
    meta.wins += 1;
    const lvlId = LEVELS[currentLevelIdx].id;
    meta.stars[lvlId] = Math.max(meta.stars[lvlId] || 0, 3);
  }
  saveMeta(meta);
  statusText.textContent = message;
  statusOverlay.style.display = 'flex';
}

function spawnEnemy(type) {
  const spec = ENEMIES_DATA[type] || ENEMIES_DATA.bandit;
  const row = Math.floor(Math.random() * ROWS);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures[type] || textures.bandit }));
  const scale = type === 'siege' ? 1.15 : 0.85;
  sprite.scale.set(scale, scale, 1);
  sprite.position.set(offsetX + TILE_SIZE, type === 'siege' ? 0.58 : 0.45, row * TILE_SIZE - offsetZ);
  scene.add(sprite);

  const hpFill = createHpBar(sprite, 0.55);
  enemies.push({
    type,
    mesh: sprite,
    hpFill,
    maxHp: spec.hp,
    hp: spec.hp,
    speed: spec.speed,
    dmg: spec.dmg,
    shield: spec.shield || 0,
    row,
    attackTimer: 0,
    slowTimer: 0,
    burnTimer: 0,
    flashTimer: 0,
  });
}

// --- Game Loop ---
let lastTime = performance.now();
let fpsFrames = 0;
let fpsAccum = 0;
let currentFps = 60;
let lowFpsSeconds = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const rawDelta = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  fpsFrames++;
  fpsAccum += rawDelta;
  if (fpsAccum >= 1.0) {
    currentFps = Math.round(fpsFrames / fpsAccum);
    fpsFrames = 0;
    fpsAccum = 0;
    if (currentFps < 50 && ++lowFpsSeconds >= 3 && qualityLevel !== 'low') {
      qualityLevel = 'low';
      renderer.setPixelRatio(QUALITY_PR.low);
    } else if (currentFps >= 50) {
      lowFpsSeconds = 0;
    }
  }

  if (showDebug) {
    debugHud.textContent =
      `FPS: ${currentFps} (${qualityLevel})\n` +
      `Draw calls: ${renderer.info.render.calls}\n` +
      `Geometries: ${renderer.info.memory.geometries}\n` +
      `Defenders: ${defenders.length} | Enemies: ${enemies.length}`;
  }

  if (gameState !== 'playing') {
    renderer.render(scene, camera);
    return;
  }

  if (hitstopTime > 0) {
    hitstopTime -= rawDelta;
    renderer.render(scene, camera);
    return;
  }

  const delta = rawDelta * timeScale;
  pMat.uniforms.uTime.value += delta;
  fieldMat.uniforms.uTime.value += delta;
  dayTime += delta * 0.05;
  const dayBright = 0.72 + Math.sin(dayTime) * 0.22;
  ambientLight.color.setRGB(dayBright, dayBright * 0.96, dayBright * 0.9);
  if (heroCooldown > 0) heroCooldown = Math.max(0, heroCooldown - delta);
  heroSkillBtn.style.opacity = heroCooldown > 0 ? '0.5' : '1';

  for (const key of Object.keys(unitCooldowns)) {
    if (unitCooldowns[key] > 0) unitCooldowns[key] = Math.max(0, unitCooldowns[key] - delta);
  }
  unitButtons.forEach((btn) => {
    const u = btn.dataset.unit;
    if (u === 'shovel') return;
    const spec = UNITS[u];
    const cd = unitCooldowns[u];
    btn.classList.toggle('disabled', rice < spec.cost || cd > 0);
    const cdEl = btn.querySelector('.unit-cd');
    if (cdEl) cdEl.style.background = cd > 0 ? `conic-gradient(rgba(0,0,0,0.7) ${((cd / spec.cooldown) * 360)}deg, transparent 0deg)` : 'none';
  });

  if (shakeTime > 0 && !reduceMotion) {
    shakeTime -= rawDelta;
    camera.position.set(BASE_CAM_POS.x + (Math.random() - 0.5) * shakeIntensity, BASE_CAM_POS.y + (Math.random() - 0.5) * shakeIntensity, BASE_CAM_POS.z);
  } else {
    camera.position.copy(BASE_CAM_POS);
  }

  if (moraleBuffTimer > 0) moraleBuffTimer = Math.max(0, moraleBuffTimer - delta);
  if (comboTimer > 0) {
    comboTimer -= delta;
    if (comboTimer <= 0) comboCount = 0;
  }

  // A1: Update rice bundles
  let riceDirty = false;
  for (let i = 0; i < RICE_POOL; i++) {
    const b = riceBundles[i];
    if (b.active) {
      b.life -= delta;
      if (b.life <= 0) {
        b.active = false;
        rice += 15;
        dummy.scale.set(0, 0, 0);
      } else {
        dummy.position.set(b.x, 0.32 + Math.sin(b.life * 5) * 0.06, b.z);
        dummy.scale.set(1, 1, 1);
      }
      dummy.updateMatrix();
      riceInstanced.setMatrixAt(i, dummy.matrix);
      riceDirty = true;
    }
  }
  if (riceDirty) riceInstanced.instanceMatrix.needsUpdate = true;

  riceTimer += delta;
  if (riceTimer >= 5.0) {
    riceTimer -= 5.0;
    rice += 25;
    if (tutorialStep === 2) {
      tutorialStep = 3;
      tutorialHud.textContent = 'Hướng dẫn 4/4: Đặt [3] Lũy Tre để chặn giặc!';
    }
  }

  // Wave spawning from levels.json
  const level = LEVELS[currentLevelIdx];
  const totalLevelEnemies = level.waves.reduce((s, w) => s + w.spawns.length, 0);
  if (waveIndex < level.waves.length) {
    const wave = level.waves[waveIndex];
    waveLabel.textContent = `${level.name} - ${wave.label}`;
    const nextWave = level.waves[waveIndex + 1];
    wavePreviewEl.textContent = nextWave ? `Sắp tới: ${[...new Set(nextWave.spawns)].join(', ')}` : 'Đợt cuối!';
    enemyTimer += delta;
    if (enemyTimer >= wave.interval && waveSpawned < wave.spawns.length) {
      if (waveSpawned === 0) { playDrum(); showBanner(wave.label); }
      enemyTimer = 0;
      spawnEnemy(wave.spawns[waveSpawned]);
      waveSpawned += 1;
      totalSpawned += 1;
      waveProgressFill.style.width = `${(totalSpawned / totalLevelEnemies) * 100}%`;
      if (waveSpawned >= wave.spawns.length) { waveIndex += 1; waveSpawned = 0; }
    }
  } else if (enemies.length === 0) {
    endGame('victory', 'Victory!');
  }

  // Enemies: status effects, movement, melee
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (enemy.slowTimer > 0) enemy.slowTimer -= delta;
    if (enemy.burnTimer > 0) {
      enemy.burnTimer -= delta;
      enemy.hp -= delta * 0.8;
      enemy.hpFill.scale.x = Math.max(0, enemy.hp / enemy.maxHp);
      if (enemy.hp <= 0) {
        emitParticles(enemy.mesh.position.x, 0.45, enemy.mesh.position.z, 0x7f8c8d, 14);
        scene.remove(enemy.mesh);
        enemies.splice(i, 1);
        continue;
      }
    }
    if (enemy.flashTimer > 0) {
      enemy.flashTimer -= delta;
      enemy.mesh.material.color.setHex(0xffffff);
    } else if (enemy.burnTimer > 0) {
      enemy.mesh.material.color.setHex(0xff7744);
    } else if (enemy.slowTimer > 0) {
      enemy.mesh.material.color.setHex(0x66ccff);
    } else {
      enemy.mesh.material.color.setHex(0xffffff);
    }

    const blocker = defenders.find((d) => d.type !== 'spike' && d.row === enemy.row && Math.abs(enemy.mesh.position.x - d.mesh.position.x) < 0.45);
    if (blocker) {
      enemy.attackTimer += delta;
      if (enemy.attackTimer >= 1.0) {
        enemy.attackTimer = 0;
        blocker.hp -= enemy.dmg;
        blocker.hpFill.scale.x = Math.max(0, blocker.hp / blocker.maxHp);
        playHit();
        if (blocker.hp <= 0) {
          scene.remove(blocker.mesh);
          grid[blocker.row][blocker.col] = null;
          tileInstanced.setColorAt(blocker.row * COLS + blocker.col, COLOR_EMPTY);
          if (tileInstanced.instanceColor) tileInstanced.instanceColor.needsUpdate = true;
          defenders.splice(defenders.indexOf(blocker), 1);
        }
      }
    } else {
      const spd = enemy.speed * (enemy.slowTimer > 0 ? 0.5 : 1.0);
      enemy.mesh.position.x -= spd * delta;
      if (enemy.mesh.position.x < -offsetX - TILE_SIZE * 0.5) {
        endGame('gameover', 'Game Over');
        break;
      }
    }
  }

  // Defenders
  for (let i = defenders.length - 1; i >= 0; i--) {
    const d = defenders[i];
    d.timer += delta;
    if (d.type === 'rice_bush' && d.timer >= 6.0) {
      d.timer = 0;
      spawnRiceBundle(d.mesh.position.x, d.mesh.position.z);
    } else if (d.type === 'drum' && d.timer >= 3.0) {
      d.timer = 0;
      playDrum();
      enemies.filter((e) => e.row === d.row).forEach((e) => { e.slowTimer = 3.0; });
    } else if (d.type === 'spike') {
      const victim = enemies.find((e) => e.row === d.row && Math.abs(e.mesh.position.x - d.mesh.position.x) < 0.4);
      if (victim) {
        victim.hp -= UNITS.spike.dmg;
        victim.hpFill.scale.x = Math.max(0, victim.hp / victim.maxHp);
        emitParticles(d.mesh.position.x, 0.3, d.mesh.position.z, 0xbdc3c7, 12);
        scene.remove(d.mesh);
        grid[d.row][d.col] = null;
        tileInstanced.setColorAt(d.row * COLS + d.col, COLOR_EMPTY);
        if (tileInstanced.instanceColor) tileInstanced.instanceColor.needsUpdate = true;
        defenders.splice(i, 1);
      }
    } else if ((d.type === 'archer' || d.type === 'fire') && d.timer >= (moraleBuffTimer > 0 ? FIRE_INTERVAL * 0.5 : FIRE_INTERVAL)) {
      const hasTarget = enemies.some((e) => e.row === d.row && e.mesh.position.x > d.mesh.position.x);
      if (hasTarget && bullets.length < BULLET_POOL) {
        d.timer = 0;
        playArrow();
        bullets.push({
          x: d.mesh.position.x + 0.3,
          y: 0.45,
          z: d.mesh.position.z,
          row: d.row,
          kind: d.type === 'fire' ? 'aoe' : 'arrow',
          dmg: UNITS[d.type].dmg,
        });
      }
    }
  }

  // Instanced Bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += BULLET_SPEED * delta;
    if (b.kind === 'aoe') b.y = 0.45 + Math.sin((b.x + offsetX) * 0.6) * 0.35;

    let hit = false;
    for (let j = enemies.length - 1; j >= 0; j--) {
      const enemy = enemies[j];
      if (enemy.row === b.row && Math.abs(b.x - enemy.mesh.position.x) < 0.35) {
        hit = true;
        const dmg = Math.max(0.5, b.dmg * (1 - enemy.shield));
        enemy.hp -= dmg;
        enemy.flashTimer = 0.08;
        if (b.kind === 'aoe') {
          enemy.burnTimer = 3.0;
          hitstopTime = 0.05;
          shakeIntensity = 0.25;
        } else {
          shakeIntensity = 0.12;
        }
        enemy.hpFill.scale.x = Math.max(0, enemy.hp / enemy.maxHp);
        shakeTime = 0.12;
        playHit();
        emitParticles(enemy.mesh.position.x, 0.45, enemy.mesh.position.z, b.kind === 'aoe' ? 0xe67e22 : 0xf1c40f, 8);
        if (enemy.hp <= 0) {
          emitParticles(enemy.mesh.position.x, 0.45, enemy.mesh.position.z, 0x7f8c8d, 16);
          scene.remove(enemy.mesh);
          enemies.splice(j, 1);
          addMorale(15);
          comboCount += 1;
          comboTimer = 3.0;
          if (comboCount === 3) showBanner('Tuyệt!');
          else if (comboCount >= 5) showBanner('Liên Hoàn!');
        }
        break;
      }
    }
    if (hit || b.x > offsetX + TILE_SIZE + 1) bullets.splice(i, 1);
  }

  for (let i = 0; i < BULLET_POOL; i++) {
    if (i < bullets.length) {
      dummy.position.set(bullets[i].x, bullets[i].y, bullets[i].z);
      dummy.scale.set(1, 1, 1);
    } else {
      dummy.scale.set(0, 0, 0);
    }
    dummy.updateMatrix();
    bulletInstanced.setMatrixAt(i, dummy.matrix);
  }
  bulletInstanced.instanceMatrix.needsUpdate = true;

  riceHud.textContent = `Lua: ${rice}`;
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
