import { ROOM_THEMES } from '../config/assets';
import { LevelBlueprint } from '../levels/types';

export interface ResolvedAssetPayload {
  backgroundUri: string | null;
  characterUri: string | null;
  enemyUri: string | null;
  characterScale: number;
  backgroundDim: number;
}

export function buildGameHtml(
  initialLevel: LevelBlueprint,
  initialAssets: ResolvedAssetPayload,
  soundEnabled: boolean
): string {
  const payload = JSON.stringify({
    level: initialLevel,
    themes: ROOM_THEMES,
    assets: initialAssets,
    soundEnabled,
  }).replace(/<\/script/gi, '<\\/script');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <style>
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      overflow: hidden; background: #e8e2d6;
      display: flex; align-items: center; justify-content: center;
      touch-action: none;
    }
    canvas {
      display: block;
      width: 100%;
      height: 100%;
      touch-action: none;
    }
    .fx-layer {
      position: fixed;
      inset: 0;
      pointer-events: none;
    }
    #fx-sunbeam {
      background: linear-gradient(132deg, rgba(255, 251, 235, 0.08) 0%, rgba(255, 251, 235, 0.08) 38%, rgba(255, 251, 235, 0) 68%);
      display: none;
    }
    #fx-vignette {
      background: radial-gradient(circle at 50% 50%, rgba(30, 48, 62, 0) 56%, rgba(30, 48, 62, 0.08) 95%);
    }
    #fx-danger {
      background: radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0) 42%, rgba(239, 68, 68, 1) 86%);
      opacity: 0;
      will-change: opacity;
    }
  </style>
</head>
<body>
  <canvas id="game"></canvas>
  <div id="fx-sunbeam" class="fx-layer"></div>
  <div id="fx-vignette" class="fx-layer"></div>
  <div id="fx-danger" class="fx-layer"></div>
  <script>
    const BOOT = ${payload};
    const THEMES = BOOT.themes;
    let currentLevel = BOOT.level;
    let assetsCfg = BOOT.assets;
    let soundOn = !!BOOT.soundEnabled;
    const isMobile = !!window.ReactNativeWebView || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

    // Dynamic per-level simulation grid (90x144 standard house, or 114x172+ Grand Manor)
    const GW = currentLevel.gridW || 90;
    const GH = currentLevel.gridH || 144;
    const CELL = 4;
    const CW = GW * CELL;
    const CH = GH * CELL;

    const EMPTY = 0, WALL = 1, SAND = 2, GOLD = 3, WATER = 4, LAVA = 5, STONE = 6, WOOD = 7, FIRE = 8, PLANT = 9, SPIKES = 10, STEAM = 11, ACID = 12, OIL = 13, BOULDER = 14;
    const PIN_BASE = 20;

    const EL_MAP = {
      empty: EMPTY, wall: WALL, sand: SAND, gold: GOLD, water: WATER,
      lava: LAVA, stone: STONE, boulder: BOULDER, wood: WOOD, fire: FIRE, plant: PLANT, spikes: SPIKES,
      acid: ACID, oil: OIL,
    };

    const canvas = document.getElementById('game');
    const sunbeamEl = document.getElementById('fx-sunbeam');
    const dangerEl = document.getElementById('fx-danger');
    let lastDangerOp = 0;
    const mainCtx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
    let ctx = mainCtx;

    // Hybrid substance buffers: 1x fast path on mobile, 2x micro-textured on desktop
    const PX_SCALE = isMobile ? 1 : 2;
    const PW = GW * PX_SCALE, PH = GH * PX_SCALE;

    const solidCanvas = document.createElement('canvas');
    solidCanvas.width = PW;
    solidCanvas.height = PH;
    const solidCtx = solidCanvas.getContext('2d');
    const solidImg = solidCtx.createImageData(PW, PH);
    const solidData = solidImg.data;
    const solidClear32 = new Uint32Array(solidData.buffer);

    const liquidCanvas = document.createElement('canvas');
    liquidCanvas.width = PW;
    liquidCanvas.height = PH;
    const liquidCtx = liquidCanvas.getContext('2d');
    const liquidImg = liquidCtx.createImageData(PW, PH);
    const liquidData = liquidImg.data;
    const liquidClear32 = new Uint32Array(liquidData.buffer);

    const pxShadowCanvas = document.createElement('canvas');
    pxShadowCanvas.width = GW;
    pxShadowCanvas.height = GH;
    const pxShadowCtx = pxShadowCanvas.getContext('2d');
    const pxShadowImg = pxShadowCtx.createImageData(GW, GH);
    const shadowData = pxShadowImg.data;
    const shadowClear32 = new Uint32Array(shadowData.buffer);

    // Pre-rendered volumetric soft sprites (zero per-frame gradient or shadowBlur allocations)
    function makeRadialSprite(size, stops) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const r = size / 2;
      const grad = g.createRadialGradient(r, r, 0, r, r, r);
      for (const s of stops) grad.addColorStop(s[0], s[1]);
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    }

    const fireOuterSprite = makeRadialSprite(32, [
      [0, 'rgba(255, 195, 70, 0.95)'],
      [0.45, 'rgba(255, 92, 18, 0.65)'],
      [1, 'rgba(220, 38, 38, 0)'],
    ]);
    const fireCoreSprite = makeRadialSprite(24, [
      [0, 'rgba(255, 255, 235, 0.98)'],
      [0.45, 'rgba(253, 224, 71, 0.72)'],
      [1, 'rgba(251, 146, 60, 0)'],
    ]);
    const steamPuffSprite = makeRadialSprite(32, [
      [0, 'rgba(241, 248, 255, 0.78)'],
      [0.52, 'rgba(203, 222, 240, 0.32)'],
      [1, 'rgba(203, 222, 240, 0)'],
    ]);
    const lavaGlowSprite = makeRadialSprite(64, [
      [0, 'rgba(251, 146, 60, 0.36)'],
      [0.5, 'rgba(239, 68, 68, 0.15)'],
      [1, 'rgba(239, 68, 68, 0)'],
    ]);
    const acidGlowSprite = makeRadialSprite(64, [
      [0, 'rgba(74, 222, 128, 0.32)'],
      [0.5, 'rgba(34, 197, 94, 0.13)'],
      [1, 'rgba(34, 197, 94, 0)'],
    ]);
    const torchGlowSprite = makeRadialSprite(48, [
      [0, 'rgba(251, 146, 60, 0.28)'],
      [1, 'rgba(251, 146, 60, 0)'],
    ]);
    const lanternGlowSprite = makeRadialSprite(24, [
      [0, 'rgba(254, 240, 138, 0.85)'],
      [1, 'rgba(251, 191, 36, 0)'],
    ]);
    const pinDragGlowSprite = makeRadialSprite(56, [
      [0.14, 'rgba(56, 189, 248, 0.45)'],
      [1, 'rgba(56, 189, 248, 0)'],
    ]);

    function makeExitGlowSprite(innerCol, outerCol) {
      const c = document.createElement('canvas');
      c.width = 76;
      c.height = 24;
      const g = c.getContext('2d');
      g.save();
      g.translate(38, 12);
      g.scale(1, 11 / 38);
      const grad = g.createRadialGradient(0, 0, 4, 0, 0, 38);
      grad.addColorStop(0, innerCol);
      grad.addColorStop(1, outerCol);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(0, 0, 38, 0, Math.PI * 2);
      g.fill();
      g.restore();
      return c;
    }
    const exitGlowClosedSprite = makeExitGlowSprite('rgba(52, 211, 153, 0.34)', 'rgba(52, 211, 153, 0)');
    const exitGlowOpenSprite = makeExitGlowSprite('rgba(253, 224, 71, 0.7)', 'rgba(52, 211, 153, 0)');

    const closedDoorLeafSprite = (function () {
      const dw = 30, dh = 48;
      const c = document.createElement('canvas');
      c.width = 34;
      c.height = 52;
      const g = c.getContext('2d');
      g.translate(2, 2);
      const dg = g.createLinearGradient(0, 0, dw, dh);
      dg.addColorStop(0, '#86efac');
      dg.addColorStop(0.45, '#34d399');
      dg.addColorStop(1, '#10b981');
      g.fillStyle = dg;
      g.strokeStyle = '#2a5248';
      g.lineWidth = 1.9;
      g.beginPath();
      g.roundRect(0, 0, dw, dh, [10, 10, 0, 0]);
      g.fill();
      g.stroke();

      g.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      g.lineWidth = 1.4;
      g.strokeRect(4, 8, dw - 8, dh * 0.34);
      g.strokeRect(4, dh * 0.52, dw - 8, dh * 0.36);

      g.fillStyle = '#fbbf24';
      g.fillRect(0, 11, 8, 3);
      g.fillRect(0, dh - 13, 8, 3);

      const kx = dw - 6.5, ky = dh * 0.54;
      const kg = g.createRadialGradient(kx - 1, ky - 1, 0.5, kx, ky, 4);
      kg.addColorStop(0, '#fef9c3'); kg.addColorStop(0.6, '#facc15'); kg.addColorStop(1, '#b45309');
      g.fillStyle = kg;
      g.beginPath(); g.arc(kx, ky, 3.6, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#2a5248'; g.lineWidth = 1.2; g.stroke();
      return c;
    })();

    function makePinRingSprite(isBrass) {
      const c = document.createElement('canvas');
      c.width = 44;
      c.height = 44;
      const g = c.getContext('2d');
      g.translate(22, 22);
      g.lineCap = 'round';
      const ringG = g.createLinearGradient(-14, -14, 14, 14);
      if (isBrass) {
        ringG.addColorStop(0, '#fffef0');
        ringG.addColorStop(0.45, '#fde047');
        ringG.addColorStop(1, '#f59e0b');
      } else {
        ringG.addColorStop(0, '#ffffff');
        ringG.addColorStop(0.5, '#e0eef9');
        ringG.addColorStop(1, '#9ec4e4');
      }
      g.strokeStyle = isBrass ? '#854d0e' : '#3b5973';
      g.lineWidth = 10.5;
      g.beginPath(); g.arc(0, 0, 13.5, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = ringG;
      g.lineWidth = 7;
      g.beginPath(); g.arc(0, 0, 13.5, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = isBrass ? 'rgba(133, 77, 14, 0.25)' : 'rgba(59, 89, 115, 0.28)';
      g.lineWidth = 1.3;
      g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(255, 255, 255, 0.96)';
      g.lineWidth = 2.4;
      g.beginPath(); g.arc(0, 0, 13.5, -Math.PI * 0.85, -Math.PI * 0.25); g.stroke();
      g.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      g.lineWidth = 1.6;
      g.beginPath(); g.arc(0, 0, 13.5, Math.PI * 0.15, Math.PI * 0.42); g.stroke();
      return c;
    }
    const brassRingSprite = makePinRingSprite(true);
    const silverRingSprite = makePinRingSprite(false);

    const openGemSprite = (function () {
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      const g = c.getContext('2d');
      g.translate(8, 8);
      const dotG = g.createRadialGradient(-1.2, -1.2, 0.5, 0, 0, 5.5);
      dotG.addColorStop(0, '#e0f2fe');
      dotG.addColorStop(0.55, '#38bdf8');
      dotG.addColorStop(1, '#0369a1');
      g.fillStyle = dotG;
      g.beginPath(); g.arc(0, 0, 5.2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#0f172a'; g.lineWidth = 1.2; g.stroke();
      return c;
    })();

    // Pre-created character local-space gradients (reused across all frames)
    const heroLegG = mainCtx.createLinearGradient(-8, 0, 8, 0);
    heroLegG.addColorStop(0, '#60a5fa'); heroLegG.addColorStop(1, '#2563eb');
    const burglarLegG = mainCtx.createLinearGradient(-8, 0, 8, 0);
    burglarLegG.addColorStop(0, '#64748b'); burglarLegG.addColorStop(1, '#334155');
    const heroBodyG = mainCtx.createLinearGradient(-11, -35, 11, -14);
    heroBodyG.addColorStop(0, '#4ade80'); heroBodyG.addColorStop(0.5, '#22c55e'); heroBodyG.addColorStop(1, '#16a34a');
    const burglarBodyG = mainCtx.createLinearGradient(-11, -35, 11, -14);
    burglarBodyG.addColorStop(0, '#ffffff'); burglarBodyG.addColorStop(1, '#cbd5e1');
    const charHeadG = mainCtx.createRadialGradient(-4, -49, 2, 0, -44, 14);
    charHeadG.addColorStop(0, '#fff7ed'); charHeadG.addColorStop(0.6, '#fdba74'); charHeadG.addColorStop(1, '#ea9252');
    const burglarBeanieG = mainCtx.createRadialGradient(-4, -54, 1, 0, -49, 13);
    burglarBeanieG.addColorStop(0, '#475569'); burglarBeanieG.addColorStop(1, '#020617');
    const heroHairG = mainCtx.createRadialGradient(-4, -55, 1, 0, -50, 14);
    heroHairG.addColorStop(0, '#d97706'); heroHairG.addColorStop(0.6, '#92400e'); heroHairG.addColorStop(1, '#451a03');

    const cloudSprite = (function () {
      const c = document.createElement('canvas');
      c.width = 112;
      c.height = 78;
      const g = c.getContext('2d');
      g.save();
      g.translate(36, 40);
      g.shadowColor = 'rgba(15, 45, 90, 0.12)';
      g.shadowBlur = 14;
      g.shadowOffsetY = 6;
      const cg = g.createLinearGradient(0, -26, 0, 18);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.65, '#f0f7ff');
      cg.addColorStop(1, '#c8d9ee');
      g.fillStyle = cg;
      g.beginPath();
      g.arc(-16, 2, 14, 0, Math.PI * 2);
      g.arc(0, -4, 20, 0, Math.PI * 2);
      g.arc(22, -9, 23, 0, Math.PI * 2);
      g.arc(44, -1, 17, 0, Math.PI * 2);
      g.arc(18, 8, 16, 0, Math.PI * 2);
      g.fill();
      g.restore();
      return c;
    })();

    // Offscreen static layer caches (backdrop, house back/interiors, walls/spikes)
    const CACHE_PAD = 48;
    const staticBgCanvas = document.createElement('canvas');
    const staticBgCtx = staticBgCanvas.getContext('2d');
    const staticStageBackCanvas = document.createElement('canvas');
    const staticStageBackCtx = staticStageBackCanvas.getContext('2d');
    const staticWallsCanvas = document.createElement('canvas');
    const staticWallsCtx = staticWallsCanvas.getContext('2d');

    let staticBgDirty = true;
    let staticStageDirty = true;
    let gridDirty = true;
    let lastPixelBufTick = -10;
    let prevDynMinY = 0;
    let prevDynMaxY = GH - 1;

    // Pre-allocated flat typed feature buffers for zero-GC vector overlay passes
    const MAX_CELLS = GW * GH;
    const fireX = new Int16Array(MAX_CELLS);
    const fireY = new Int16Array(MAX_CELLS);
    const fireLife = new Uint8Array(MAX_CELLS);
    const steamX = new Int16Array(MAX_CELLS);
    const steamY = new Int16Array(MAX_CELLS);
    const steamLife = new Uint8Array(MAX_CELLS);

    const MAX_WATER_DROPS = 120;
    const waterDropsX = new Int16Array(MAX_WATER_DROPS);
    const waterDropsY = new Int16Array(MAX_WATER_DROPS);

    const MAX_WATER_SURF = 220;
    const waterSurfX = new Int16Array(MAX_WATER_SURF);
    const waterSurfY = new Int16Array(MAX_WATER_SURF);

    const MAX_LAVA_SURF = 140;
    const lavaSurfX = new Int16Array(MAX_LAVA_SURF);
    const lavaSurfY = new Int16Array(MAX_LAVA_SURF);

    const MAX_ACID_SURF = 140;
    const acidSurfX = new Int16Array(MAX_ACID_SURF);
    const acidSurfY = new Int16Array(MAX_ACID_SURF);

    const MAX_OIL_SURF = 120;
    const oilSurfX = new Int16Array(MAX_OIL_SURF);
    const oilSurfY = new Int16Array(MAX_OIL_SURF);

    let viewW = 360, viewH = 576, stageScale = 1, stageOffX = 0, stageOffY = 0, currentDpr = 1;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      currentDpr = dpr;
      viewW = window.innerWidth || 360;
      viewH = window.innerHeight || 576;
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Leave clean breathing room top & bottom so handles/roof never clip
      const padX = 12, padY = 16;
      stageScale = Math.min((viewW - padX * 2) / CW, (viewH - padY * 2) / CH);
      stageOffX = (viewW - CW * stageScale) / 2;
      stageOffY = (viewH - CH * stageScale) / 2;
      staticBgDirty = true;
      staticStageDirty = true;
    }
    window.addEventListener('resize', resize);
    resize();

    function emit(msg) {
      const str = JSON.stringify(msg);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(str);
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(str, '*');
      }
    }

    // Minimal procedural Web Audio SFX
    let audioCtx = null;
    function ensureAudio() {
      if (!soundOn) return null;
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }
    function playSfx(kind) {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain); gain.connect(ac.destination);

      if (kind === 'pin_open') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.09);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now); osc.stop(now + 0.12);
      } else if (kind === 'pin_close') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(540, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now); osc.stop(now + 0.12);
      } else if (kind === 'sizzle') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140 + Math.random() * 140, now);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now); osc.stop(now + 0.08);
      } else if (kind === 'reward') {
        // Rising pentatonic dopamine chime scaled by active combo!
        const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
        const freq = notes[Math.min(notes.length - 1, Math.max(0, combo - 1))];
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.12);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now); osc.stop(now + 0.24);
      } else if (kind === 'ko') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.1);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now); osc.stop(now + 0.22);
      } else if (kind === 'win') {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, k) => {
          const o = ac.createOscillator();
          const g = ac.createGain();
          o.type = 'sine'; o.connect(g); g.connect(ac.destination);
          o.frequency.setValueAtTime(freq, now + k * 0.075);
          g.gain.setValueAtTime(0.13, now + k * 0.075);
          g.gain.exponentialRampToValueAtTime(0.001, now + k * 0.075 + 0.32);
          o.start(now + k * 0.075); o.stop(now + k * 0.075 + 0.34);
        });
      } else if (kind === 'lose') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.28);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.start(now); osc.stop(now + 0.34);
      }
    }

    // Configurable PNG Image Loader (Background, Hero, Enemy)
    const loadedImgs = { bg: null, hero: null, enemy: null };
    function loadImageSlot(slot, uri) {
      if (!uri) {
        loadedImgs[slot] = null;
        if (slot === 'bg') staticBgDirty = true;
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        loadedImgs[slot] = img;
        if (slot === 'bg') staticBgDirty = true;
      };
      img.onerror = () => {
        loadedImgs[slot] = null;
        if (slot === 'bg') staticBgDirty = true;
      };
      img.src = uri;
    }
    function applyAssets(cfg) {
      assetsCfg = Object.assign({
        backgroundUri: null, characterUri: null, enemyUri: null,
        characterScale: 1, backgroundDim: 0.14,
      }, cfg || {});
      staticBgDirty = true;
      loadImageSlot('bg', assetsCfg.backgroundUri);
      loadImageSlot('hero', assetsCfg.characterUri);
      loadImageSlot('enemy', assetsCfg.enemyUri);
    }
    applyAssets(assetsCfg);

    // Simulation arrays
    const grid = new Uint8Array(GW * GH);
    const tone = new Uint8Array(GW * GH);
    const life = new Uint8Array(GW * GH);
    const coolWave = new Uint8Array(GW * GH); // thermal quenching wave for Water -> Lava -> Stone!
    const updated = new Uint8Array(GW * GH);
    const sparkles = [];
    const confetti = [];
    const popups = [];
    const shockwaves = [];

    // Dopamine juice state & ambient atmosphere
    let shakeMag = 0;
    let hitStopFrames = 0;
    let flashAlpha = 0;
    let combo = 0;
    let comboTimer = 0;
    let bonusCoins = 0;
    let heroBubble = null; // { text, life, age }
    let dangerLevel = 0; // 0..1 tension proximity pulse
    let doorOpenAnim = 0; // 0..1 smooth exit door swing
    let milestoneFlags = { quenched: false, woodCleared: false, stoneDissolved: false, oilIgnited: false, initWood: 0, initStone: 0, initLava: 0 };

    // Fixed pool of 22 lightweight ambient motes (fireflies at night, dust motes by day)
    const ambientMotes = Array.from({ length: 22 }, (_, i) => ({
      x: ((i * 97 + 23) % 100) / 100,
      y: ((i * 53 + 17) % 100) / 100,
      vx: ((i % 2 === 0 ? 1 : -1) * (0.12 + (i % 5) * 0.04)),
      vy: -(0.08 + (i % 4) * 0.05),
      size: 1.4 + (i % 3) * 0.9,
      phase: i * 0.7,
    }));

    function triggerShake(amount) {
      shakeMag = Math.max(shakeMag, amount);
    }

    function addBurst(x, y, count, colors, speed = 4, shape = 'star') {
      for (let k = 0; k < count; k++) {
        const ang = (Math.PI * 2 * k) / count + Math.random() * 0.5;
        const spd = (0.4 + Math.random() * 0.8) * speed;
        sparkles.push({
          x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.2,
          life: 24 + Math.random() * 20, maxLife: 44, size: 2.8 + Math.random() * 2.6,
          col: colors[k % colors.length],
          shape,
        });
      }
    }

    function addReward(label, pts, color, sx, sy, shake = 4) {
      combo = comboTimer > 0 ? combo + 1 : 1;
      comboTimer = 220;
      const mult = Math.min(4, combo);
      const earned = pts * mult;
      bonusCoins += earned;
      const clampedX = Math.max(46, Math.min(CW - 46, sx));
      const clampedY = Math.max(40, Math.min(CH - 40, sy));
      popups.push({
        text: label,
        sub: mult > 1 ? '+' + earned + ' • x' + mult + ' COMBO!' : '+' + earned,
        x: clampedX, y: clampedY, vy: -1.1, life: 72, maxLife: 72, color, scale: 0.4,
      });
      shockwaves.push({ x: clampedX, y: clampedY, r: 6, maxR: 46, alpha: 0.9, color });
      addBurst(clampedX, clampedY, 12, [color, '#fef08a', '#ffffff'], 3.8, 'star');
      if (shake > 0) triggerShake(shake);
      playSfx('reward');
      emit({ type: 'haptic', style: mult >= 2 ? 'heavy' : 'light' });
      emit({ type: 'combo', combo: mult, label, bonusCoins });
    }

    function launchConfetti() {
      const cols = ['#fde047', '#34d399', '#38bdf8', '#fb7185', '#c084fc', '#fb923c'];
      for (let k = 0; k < 64; k++) {
        const fromLeft = (k & 1) === 0;
        confetti.push({
          x: fromLeft ? 10 : CW - 10,
          y: CH - 24,
          vx: (fromLeft ? 1 : -1) * (2.2 + Math.random() * 5.2),
          vy: -(6.5 + Math.random() * 7.5),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.3,
          w: 5 + Math.random() * 4,
          h: 3 + Math.random() * 3,
          col: cols[k % cols.length],
          life: 110 + Math.random() * 50,
        });
      }
    }

    let pins = [];
    let enemies = [];
    let hero = { x: 26, y: 116, baseY: 116, mood: 'worried', facing: 1, wpIdx: 0, dropTargetY: null };
    let tick = 0;
    let moves = 0;
    let status = 'playing'; // 'playing' | 'escaping' | 'falling' | 'won' | 'lost'
    let failReason = '';
    let safeFrames = 0;
    let hintPulseFrames = 0;
    let sizzleCooldown = 0;
    let dragState = null;

    const FIXED_DT = 1000 / 60;
    let lastTs = 0;
    let accum = FIXED_DT;

    const rowDynamicCount = new Int16Array(GH);
    let fireSteamCount = 0;
    const isDynamicEl = (el) => el >= SAND && el !== SPIKES && el < PIN_BASE;
    const isFireSteam = (el) => el === FIRE || el === STEAM;

    function recountDynamicRows() {
      rowDynamicCount.fill(0);
      fireSteamCount = 0;
      for (let y = 0; y < GH; y++) {
        let cnt = 0;
        const base = y * GW;
        for (let x = 0; x < GW; x++) {
          const el = grid[base + x];
          if (el >= SAND && el !== SPIKES && el < PIN_BASE) {
            cnt++;
            if (el === FIRE || el === STEAM) fireSteamCount++;
          }
        }
        rowDynamicCount[y] = cnt;
      }
    }

    const idx = (x, y) => y * GW + x;
    const inB = (x, y) => x >= 0 && x < GW && y >= 0 && y < GH;

    function setCell(x, y, el, cool = 0) {
      if (!inB(x, y)) return;
      const i = idx(x, y);
      const prev = grid[i];
      if (prev !== el) {
        const wasDyn = isDynamicEl(prev);
        const nowDyn = isDynamicEl(el);
        if (wasDyn !== nowDyn) rowDynamicCount[y] += nowDyn ? 1 : -1;
        const wasFS = isFireSteam(prev);
        const nowFS = isFireSteam(el);
        if (wasFS !== nowFS) fireSteamCount += nowFS ? 1 : -1;
      }
      grid[i] = el;
      tone[i] = (Math.random() * 100) | 0;
      coolWave[i] = cool;
      if (el === FIRE) life[i] = 24 + ((Math.random() * 28) | 0);
      else if (el === STEAM) life[i] = 28 + ((Math.random() * 34) | 0);
      else life[i] = 0;
      gridDirty = true;
    }

    function swap(i, j) {
      const elI = grid[i], elJ = grid[j];
      if (elI !== elJ) {
        const y1 = (i / GW) | 0;
        const y2 = (j / GW) | 0;
        if (y1 !== y2) {
          const dI = isDynamicEl(elI) ? 1 : 0;
          const dJ = isDynamicEl(elJ) ? 1 : 0;
          if (dI !== dJ) {
            rowDynamicCount[y1] += dJ - dI;
            rowDynamicCount[y2] += dI - dJ;
          }
        }
      }
      let t = grid[i]; grid[i] = grid[j]; grid[j] = t;
      t = tone[i]; tone[i] = tone[j]; tone[j] = t;
      t = life[i]; life[i] = life[j]; life[j] = t;
      t = coolWave[i]; coolWave[i] = coolWave[j]; coolWave[j] = t;
      updated[i] = 1; updated[j] = 1;
      gridDirty = true;
    }

    function applyPinToGrid(pin, index) {
      const code = PIN_BASE + index;
      for (let i = 0; i < GW * GH; i++) if (grid[i] === code) grid[i] = EMPTY;
      gridDirty = true;
      if (pin.open) {
        recountDynamicRows();
        return;
      }

      const steps = Math.ceil(Math.hypot(pin.x2 - pin.x1, pin.y2 - pin.y1) * 2);
      for (let s = 0; s <= steps; s++) {
        const t = steps ? s / steps : 0;
        const gx = Math.round(pin.x1 + (pin.x2 - pin.x1) * t);
        const gy = Math.round(pin.y1 + (pin.y2 - pin.y1) * t);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = gx + dx, ny = gy + dy;
            if (!inB(nx, ny)) continue;
            const cur = grid[idx(nx, ny)];
            if (cur === WALL || cur === SPIKES || cur === BOULDER) continue;
            if (cur >= SAND && cur <= OIL && inB(nx, ny - 2) && grid[idx(nx, ny - 2)] === EMPTY) {
              grid[idx(nx, ny - 2)] = cur;
              tone[idx(nx, ny - 2)] = tone[idx(nx, ny)];
            }
            grid[idx(nx, ny)] = code;
          }
        }
      }
      recountDynamicRows();
    }

    function loadLevel(level) {
      currentLevel = level;
      grid.fill(EMPTY);
      rowDynamicCount.fill(0);
      fireSteamCount = 0;
      life.fill(0);
      coolWave.fill(0);
      sparkles.length = 0;
      confetti.length = 0;
      popups.length = 0;
      shockwaves.length = 0;
      shakeMag = 0;
      hitStopFrames = 0;
      flashAlpha = 0;
      combo = 0;
      comboTimer = 0;
      bonusCoins = 0;
      heroBubble = null;
      dangerLevel = 0;
      lastDangerOp = 0;
      if (dangerEl) dangerEl.style.opacity = '0';
      doorOpenAnim = 0;
      moves = 0;
      status = 'playing';
      failReason = '';
      safeFrames = 0;
      hintPulseFrames = 0;
      dragState = null;
      staticBgDirty = true;
      staticStageDirty = true;
      gridDirty = true;
      lastPixelBufTick = -10;
      prevDynMinY = 0;
      prevDynMaxY = GH - 1;
      hadSolid = true;
      hadLiquid = true;
      hadShadow = true;
      lastTs = 0;
      accum = FIXED_DT;

      let initWood = 0, initStone = 0, initLava = 0;
      for (const r of level.rects) {
        const el = EL_MAP[r.element] ?? EMPTY;
        const d = r.density ?? 1;
        for (let y = r.y; y < r.y + r.h; y++) {
          for (let x = r.x; x < r.x + r.w; x++) {
            if (d >= 1 || Math.random() < d) {
              setCell(x, y, el);
              if (el === WOOD) initWood++;
              else if (el === STONE || el === BOULDER) initStone++;
              else if (el === LAVA) initLava++;
            }
          }
        }
      }
      milestoneFlags = { quenched: false, woodCleared: false, stoneDissolved: false, oilIgnited: false, initWood, initStone, initLava };

      pins = level.pins.map((p, i) => ({
        ...p,
        index: i,
        open: false,
        anim: 0,
        vel: 0,
      }));
      pins.forEach((p, i) => applyPinToGrid(p, i));

      hero = {
        x: level.hero.x,
        y: level.hero.y,
        baseY: level.hero.y,
        mood: 'worried',
        facing: (level.waypoints && level.waypoints.length ? level.waypoints[0].x : level.exit.x) >= level.hero.x ? 1 : -1,
        wpIdx: 0,
        dropTargetY: null,
      };

      enemies = (level.enemies || []).map((e) => ({
        ...e,
        curX: e.x,
        curY: e.y,
        vy: 0,
        fallen: false,
        defeated: false,
      }));
    }

    function togglePin(pin, forceOpen) {
      if (status === 'won' || status === 'lost') return;
      const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !pin.open;
      if (nextOpen === pin.open) return;
      pin.open = nextOpen;
      pin.vel = nextOpen ? 0.18 : -0.18;
      applyPinToGrid(pin, pin.index);
      moves++;
      const { hx, hy } = getPinCoords(pin);
      addBurst(hx, hy, 8, pin.style === 'brass' ? ['#fef08a', '#f59e0b', '#ffffff'] : ['#f1f5f9', '#38bdf8', '#94a3b8'], 2.8);
      triggerShake(1.8);
      playSfx(pin.open ? 'pin_open' : 'pin_close');
      emit({ type: 'haptic', style: pin.open ? 'medium' : 'light' });
      emit({ type: 'pin_toggle', pinId: pin.id, open: pin.open, moves });
    }

    function computeStars() {
      if (moves <= currentLevel.parMoves) return 3;
      if (moves <= currentLevel.parMoves + 2) return 2;
      return 1;
    }

    function triggerFail(reason) {
      if (status === 'won' || status === 'lost') return;
      status = 'lost';
      failReason = reason;
      hero.mood = 'shocked';
      heroBubble = { text: 'YIKES!', life: 90 };
      triggerShake(9);
      flashAlpha = 0.25;
      addBurst(hero.x * CELL, (hero.y - 8) * CELL, 16, ['#ef4444', '#fb923c', '#fde047'], 4.5);
      playSfx('lose');
      emit({ type: 'haptic', style: 'error' });
      emit({ type: 'status', status: 'lost', reason, moves, stars: 0, earnedCoins: 0 });
    }

    function triggerWin() {
      if (status === 'won' || status === 'lost') return;
      status = 'won';
      hero.mood = 'happy';
      heroBubble = { text: 'ESCAPED!', life: 120 };
      const stars = computeStars();
      const totalEarned = stars * 50 + bonusCoins;
      flashAlpha = 0.3;
      triggerShake(5);
      shockwaves.push({ x: hero.x * CELL, y: (hero.y - 8) * CELL, r: 8, maxR: 78, alpha: 1, color: '#fde047' });
      addBurst(hero.x * CELL, (hero.y - 8) * CELL, 24, ['#fde047', '#34d399', '#38bdf8', '#fb7185'], 5.2);
      launchConfetti();
      playSfx('win');
      emit({ type: 'haptic', style: 'success' });
      emit({ type: 'status', status: 'won', reason: 'Escaped!', moves, stars, earnedCoins: totalEarned });
    }

    // Find floor surface Y at column gx near baseY
    function findSurfaceY(gx, baseY) {
      for (let gy = baseY - 4; gy <= baseY + 8; gy++) {
        if (!inB(gx, gy)) continue;
        const c = grid[idx(gx, gy)];
        if (c === WALL || c === SAND || c === GOLD || c === STONE || c === BOULDER) return gy;
      }
      return baseY;
    }

    function getCurrentTarget() {
      const wps = currentLevel.waypoints;
      if (wps && hero.wpIdx < wps.length) return wps[hero.wpIdx];
      return currentLevel.exit;
    }

    // Check if the path from hero.x to target.x is clear, supported, and hazard-free
    function evaluatePath() {
      const target = getCurrentTarget();
      const dir = target.x >= hero.x ? 1 : -1;
      const xStart = Math.round(hero.x);
      const xEnd = Math.round(target.x);
      const baseY = Math.round(hero.baseY);

      for (let gx = xStart; dir > 0 ? gx <= xEnd : gx >= xEnd; gx += dir) {
        // 1. Check head/torso corridor for walls, wood, tall stone boulders, closed pins, lava, fire, or acid
        for (let gy = baseY - 12; gy <= baseY - 2; gy++) {
          if (!inB(gx, gy)) continue;
          const c = grid[idx(gx, gy)];
          if (c === WALL || c === WOOD || c >= PIN_BASE) return false;
          if ((c === STONE || c === BOULDER) && gy <= baseY - 6) return false; // tall boulder wall blocks hero!
          if (c === LAVA || c === FIRE || c === ACID) return false;
        }
        // 2. Check floor support & hazards in floor/pit band (skip solid floor check across the trapdoor opening!)
        const isDropTarget = target.dropToY != null && Math.abs(gx - xEnd) <= 6;
        let hasSolidFloor = isDropTarget;
        let hasCoveredSpike = false;
        for (let gy = baseY - 2; gy <= baseY + 9; gy++) {
          if (!inB(gx, gy)) continue;
          const c = grid[idx(gx, gy)];
          if (c === LAVA || c === FIRE || c === ACID) return false;
          if (c === WALL || c === SAND || c === GOLD || c === STONE || c === BOULDER || (isDropTarget && c >= PIN_BASE)) {
            hasSolidFloor = true;
            hasCoveredSpike = true;
          }
          if (c === SPIKES && !hasCoveredSpike) return false;
        }
        if (!hasSolidFloor) return false;
      }

      // If targeting a trapdoor waypoint, also verify the trapdoor pin itself is OPEN!
      if (target.dropToY != null) {
        for (let gy = baseY; gy <= baseY + 4; gy++) {
          if (inB(xEnd, gy) && grid[idx(xEnd, gy)] >= PIN_BASE) return false;
        }
      }
      return true;
    }

    const DIRS8_DX = new Int8Array([0, 0, 1, -1, 1, -1, 1, -1]);
    const DIRS8_DY = new Int8Array([1, -1, 0, 0, 1, 1, -1, -1]);
    const DIRS4_DX = new Int8Array([0, 1, -1, 0]);
    const DIRS4_DY = new Int8Array([1, 0, 0, -1]);

    function stepPhysics() {
      // Advance ambient motes at 60Hz locked rate
      const moteW = Math.max(320, viewW);
      const moteH = Math.max(480, viewH);
      for (let i = 0; i < ambientMotes.length; i++) {
        const m = ambientMotes[i];
        m.x = (m.x + m.vx / moteW + 1) % 1;
        m.y = (m.y + m.vy / moteH + 1) % 1;
      }

      // Micro hit-stop freeze for juicy KO / big reaction impact!
      if (hitStopFrames > 0) {
        hitStopFrames--;
        shakeMag *= 0.88;
        return;
      }
      updated.fill(0);
      if (hintPulseFrames > 0) hintPulseFrames--;
      if (sizzleCooldown > 0) sizzleCooldown--;
      if (comboTimer > 0) { comboTimer--; if (comboTimer === 0) combo = 0; }
      if (shakeMag > 0.1) shakeMag *= 0.84; else shakeMag = 0;
      if (flashAlpha > 0.01) flashAlpha *= 0.88; else flashAlpha = 0;
      if (heroBubble) { heroBubble.age = (heroBubble.age || 0) + 1; heroBubble.life--; if (heroBubble.life <= 0) heroBubble = null; }
      const doorTarget = (status === 'escaping' || status === 'won') ? 1 : 0;
      doorOpenAnim += (doorTarget - doorOpenAnim) * 0.14;

      for (const p of pins) {
        const target = p.open ? 1 : 0;
        if (!dragState || dragState.pinIndex !== p.index) {
          // Springy metallic pin overshoot physics!
          p.vel = (p.vel || 0) * 0.62 + (target - p.anim) * 0.28;
          p.anim += p.vel;
          if (Math.abs(target - p.anim) < 0.004 && Math.abs(p.vel) < 0.004) {
            p.anim = target; p.vel = 0;
          }
        }
      }

      // Enemy gravity & elimination by Lava / Fire!
      for (const en of enemies) {
        if (en.defeated) continue;
        const gx = Math.round(en.curX);
        const footY = Math.round(en.curY);
        let supported = false;
        for (let dx = -2; dx <= 2; dx++) {
          if (inB(gx + dx, footY + 1)) {
            const c = grid[idx(gx + dx, footY + 1)];
            if (c === WALL || c === SAND || c === STONE || c === BOULDER || c === GOLD || c >= PIN_BASE) {
              supported = true; break;
            }
          }
        }
        if (!supported && footY < GH - 4) {
          let inWater = 0;
          for (let dy = -6; dy <= 0; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              if (inB(gx + dx, footY + dy) && grid[idx(gx + dx, footY + dy)] === WATER) inWater++;
            }
          }
          const maxFall = inWater >= 4 ? 0.45 : 2.4;
          en.vy = Math.min(maxFall, en.vy + (inWater >= 4 ? 0.1 : 0.25));
          en.curY += en.vy;
          if (en.curY > en.y + 8) en.fallen = true;
        } else {
          en.vy = 0;
        }

        // Check if Lava, Fire, or Acid touches the enemy -> eliminated!
        let burned = false;
        for (let dy = -12; dy <= 1; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            if (!inB(gx + dx, footY + dy)) continue;
            const c = grid[idx(gx + dx, footY + dy)];
            if (c === LAVA || c === FIRE || c === ACID) { burned = true; break; }
          }
          if (burned) break;
        }
        if (burned) {
          en.defeated = true;
          hitStopFrames = 3; // crisp 3-frame impact freeze!
          playSfx('ko');
          heroBubble = { text: 'NICE!', life: 70 };
          addReward('KO!', 150, '#fb7185', en.curX * CELL, (en.curY - 8) * CELL, 8);
        }
      }

      // Bottom-up falling, liquid & thermal quenching pass (zero-allocation neighbor loops)
      let didSizzle = false;
      let quenchedCount = 0, quenchX = 0, quenchY = 0;
      let oilIgnitedNow = false, oilX = 0, oilY = 0;
      for (let y = GH - 2; y >= 1; y--) {
        if (rowDynamicCount[y] === 0) continue;
        const ltr = Math.random() < 0.5;
        for (let k = 1; k < GW - 1; k++) {
          const x = ltr ? k : GW - 1 - k;
          const i = idx(x, y);
          if (updated[i]) continue;
          const el = grid[i];
          if (el === EMPTY || el === WALL || el === WOOD || el === SPIKES || el === FIRE || el === STEAM || el === BOULDER || el >= PIN_BASE) continue;

          if (el === STONE && coolWave[i] > 0) {
            // Propagate cooling wave into adjacent connected lava cells so water quenches whole lava pools!
            let quenchedAny = false;
            for (let n = 0; n < 8; n++) {
              const nx = x + DIRS8_DX[n], ny = y + DIRS8_DY[n];
              if (!inB(nx, ny)) continue;
              const ni = idx(nx, ny);
              if (grid[ni] === LAVA) {
                setCell(nx, ny, STONE, Math.max(1, coolWave[i] - 1));
                updated[ni] = 1;
                quenchedAny = true;
                didSizzle = true;
                if (inB(nx, ny - 1) && grid[idx(nx, ny - 1)] === EMPTY && Math.random() < 0.28) {
                  setCell(nx, ny - 1, STEAM);
                }
              }
            }
            if (!quenchedAny && Math.random() < 0.2) {
              coolWave[i]--;
              gridDirty = true;
            }
          }

          if (el === SAND || el === GOLD || el === STONE) {
            const b = idx(x, y + 1);
            if (grid[b] === EMPTY || grid[b] === WATER || grid[b] === OIL || grid[b] === STEAM) {
              swap(i, b);
            } else {
              const d = Math.random() < 0.5 ? -1 : 1;
              if (inB(x + d, y + 1)) {
                const dg1 = idx(x + d, y + 1);
                if (grid[dg1] === EMPTY || grid[dg1] === WATER || grid[dg1] === OIL) {
                  swap(i, dg1);
                } else if (inB(x - d, y + 1)) {
                  const dg2 = idx(x - d, y + 1);
                  if (grid[dg2] === EMPTY || grid[dg2] === WATER || grid[dg2] === OIL) swap(i, dg2);
                }
              } else if (inB(x - d, y + 1)) {
                const dg2 = idx(x - d, y + 1);
                if (grid[dg2] === EMPTY || grid[dg2] === WATER || grid[dg2] === OIL) swap(i, dg2);
              }
            }
          } else if (el === WATER) {
            const b = idx(x, y + 1);
            if (grid[b] === EMPTY || grid[b] === STEAM || grid[b] === OIL) {
              swap(i, b); // Water sinks under Oil so Oil floats on top!
            } else {
              const d = Math.random() < 0.5 ? -1 : 1;
              if (inB(x + d, y + 1) && (grid[idx(x + d, y + 1)] === EMPTY || grid[idx(x + d, y + 1)] === OIL)) swap(i, idx(x + d, y + 1));
              else if (inB(x - d, y + 1) && (grid[idx(x - d, y + 1)] === EMPTY || grid[idx(x - d, y + 1)] === OIL)) swap(i, idx(x - d, y + 1));
              else {
                for (let s = 1; s <= 9; s++) {
                  if (!inB(x + d * s, y) || grid[idx(x + d * s, y)] !== EMPTY) break;
                  swap(i, idx(x + d * s, y)); break;
                }
              }
            }
          } else if (el === ACID) {
            // Toxic emerald acid: dissolves STONE, WOOD, SAND, GOLD, PLANT; neutralized by WATER!
            let reacted = false;
            for (let n = 0; n < 4; n++) {
              const nx = x + DIRS4_DX[n], ny = y + DIRS4_DY[n];
              if (!inB(nx, ny)) continue;
              const ni = idx(nx, ny);
              const nel = grid[ni];
              if (nel === WATER) {
                setCell(x, y, Math.random() < 0.5 ? STEAM : EMPTY);
                setCell(nx, ny, EMPTY);
                didSizzle = true;
                reacted = true; break;
              } else if (nel === BOULDER || ((nel === STONE || nel === WOOD || nel === SAND || nel === GOLD || nel === PLANT) && Math.random() < 0.34)) {
                setCell(nx, ny, Math.random() < 0.3 ? STEAM : EMPTY);
                if (Math.random() < 0.42) setCell(x, y, EMPTY);
                didSizzle = true; reacted = true; break;
              }
            }
            if (reacted) continue;
            const b = idx(x, y + 1);
            if (grid[b] === EMPTY || grid[b] === STEAM) swap(i, b);
            else {
              const d = Math.random() < 0.5 ? -1 : 1;
              if (inB(x + d, y + 1) && grid[idx(x + d, y + 1)] === EMPTY) swap(i, idx(x + d, y + 1));
              else if (inB(x - d, y + 1) && grid[idx(x - d, y + 1)] === EMPTY) swap(i, idx(x - d, y + 1));
              else {
                for (let s = 1; s <= 7; s++) {
                  if (!inB(x + d * s, y) || grid[idx(x + d * s, y)] !== EMPTY) break;
                  swap(i, idx(x + d * s, y)); break;
                }
              }
            }
          } else if (el === OIL) {
            // Crude Oil: floats on Water, ignites explosively on Fire/Lava into spreading Fire wave!
            let ignited = false;
            for (let n = 0; n < 8; n++) {
              const nx = x + DIRS8_DX[n], ny = y + DIRS8_DY[n];
              if (!inB(nx, ny)) continue;
              const nel = grid[idx(nx, ny)];
              if (nel === FIRE || nel === LAVA) { ignited = true; break; }
            }
            if (ignited) {
              setCell(x, y, FIRE);
              life[i] = 36 + ((Math.random() * 24) | 0);
              oilIgnitedNow = true; oilX = x * CELL; oilY = y * CELL;
              didSizzle = true;
              continue;
            }
            const b = idx(x, y + 1);
            if (grid[b] === EMPTY || grid[b] === STEAM) swap(i, b);
            else {
              const d = Math.random() < 0.5 ? -1 : 1;
              if (inB(x + d, y + 1) && grid[idx(x + d, y + 1)] === EMPTY) swap(i, idx(x + d, y + 1));
              else {
                for (let s = 1; s <= 9; s++) {
                  if (!inB(x + d * s, y) || grid[idx(x + d * s, y)] !== EMPTY) break;
                  swap(i, idx(x + d * s, y)); break;
                }
              }
            }
          } else if (el === LAVA) {
            let reacted = false;
            for (let n = 0; n < 4; n++) {
              const nx = x + DIRS4_DX[n], ny = y + DIRS4_DY[n];
              if (!inB(nx, ny)) continue;
              const ni = idx(nx, ny);
              const nel = grid[ni];
              if (nel === WATER) {
                setCell(x, y, STONE, 32); // launch thermal cooling cascade!
                setCell(nx, ny, Math.random() < 0.45 ? STEAM : EMPTY);
                quenchedCount++; quenchX = x * CELL; quenchY = y * CELL;
                didSizzle = true;
                reacted = true; break;
              } else if (nel === WOOD && Math.random() < 0.36) {
                setCell(nx, ny, FIRE);
              } else if (nel === PLANT && Math.random() < 0.35) {
                setCell(nx, ny, FIRE);
              }
            }
            if (reacted) continue;
            if (Math.random() < 0.55) {
              const b = idx(x, y + 1);
              if (grid[b] === EMPTY || grid[b] === STEAM || grid[b] === FIRE) swap(i, b);
              else {
                const d = Math.random() < 0.5 ? -1 : 1;
                if (inB(x + d, y + 1) && grid[idx(x + d, y + 1)] === EMPTY) swap(i, idx(x + d, y + 1));
                else if (inB(x + d, y) && grid[idx(x + d, y)] === EMPTY) swap(i, idx(x + d, y));
              }
            }
          } else if (el === PLANT) {
            if (Math.random() < 0.025) {
              for (let n = 0; n < 4; n++) {
                const nx = x + DIRS4_DX[n], ny = y + DIRS4_DY[n];
                if (inB(nx, ny) && grid[idx(nx, ny)] === WATER) {
                  const gx = x + ((Math.random() * 3) | 0) - 1;
                  const gy = y - (Math.random() < 0.7 ? 1 : 0);
                  if (inB(gx, gy) && grid[idx(gx, gy)] === EMPTY) {
                    setCell(gx, gy, PLANT);
                    if (Math.random() < 0.4) setCell(nx, ny, EMPTY);
                  }
                  break;
                }
              }
            }
          }
        }
      }

      // Top-down pass for rising Fire & Pixel Steam (skipped completely when 0 active)
      if (fireSteamCount > 0) {
        for (let y = 1; y < GH - 1; y++) {
          if (rowDynamicCount[y] === 0) continue;
          for (let x = 1; x < GW - 1; x++) {
            const i = idx(x, y);
            if (updated[i]) continue;
            const el = grid[i];
            if (el === FIRE) {
              if (life[i] <= 1) {
                setCell(x, y, Math.random() < 0.25 ? STEAM : EMPTY);
                continue;
              }
              life[i]--;
              for (let n = 0; n < 8; n++) {
                const nx = x + DIRS8_DX[n], ny = y + DIRS8_DY[n];
                if (!inB(nx, ny)) continue;
                const ni = idx(nx, ny);
                if (grid[ni] === WATER) {
                  setCell(x, y, STEAM);
                  didSizzle = true;
                  break;
                } else if (grid[ni] === OIL) {
                  setCell(nx, ny, FIRE);
                  life[ni] = 40 + ((Math.random() * 20) | 0);
                } else if (grid[ni] === WOOD && Math.random() < 0.34) {
                  setCell(nx, ny, FIRE);
                } else if (grid[ni] === PLANT && Math.random() < 0.35) {
                  setCell(nx, ny, FIRE);
                }
              }
              const dx = ((Math.random() * 3) | 0) - 1;
              if (inB(x + dx, y - 1) && grid[idx(x + dx, y - 1)] === EMPTY) swap(i, idx(x + dx, y - 1));
            } else if (el === STEAM) {
              if (life[i] <= 1) { setCell(x, y, EMPTY); continue; }
              life[i]--;
              const dx = ((Math.random() * 3) | 0) - 1;
              if (inB(x + dx, y - 1) && grid[idx(x + dx, y - 1)] === EMPTY && Math.random() < 0.7) {
                swap(i, idx(x + dx, y - 1));
              }
            }
          }
        }
      }

      if (didSizzle && sizzleCooldown === 0) {
        playSfx('sizzle');
        sizzleCooldown = 14;
      }

      // Check chemistry reaction milestones for instant dopamine popups!
      if (!milestoneFlags.quenched && quenchedCount >= 2) {
        milestoneFlags.quenched = true;
        addReward('QUENCHED!', 50, '#38bdf8', quenchX, quenchY - 12, 4);
      }
      if (!milestoneFlags.oilIgnited && oilIgnitedNow) {
        milestoneFlags.oilIgnited = true;
        addReward('IGNITED!', 75, '#fb923c', oilX, oilY - 12, 5.5);
      }
      if ((tick % 12 === 0) && (milestoneFlags.initWood > 0 || milestoneFlags.initStone > 0)) {
        let curWood = 0, curStone = 0;
        for (let k = 0; k < GW * GH; k++) {
          if (grid[k] === WOOD) curWood++;
          else if (grid[k] === STONE || grid[k] === BOULDER) curStone++;
        }
        if (milestoneFlags.initWood > 0 && !milestoneFlags.woodCleared && curWood <= Math.floor(milestoneFlags.initWood * 0.15)) {
          milestoneFlags.woodCleared = true;
          addReward('BREACHED!', 75, '#facc15', CW * 0.5, CH * 0.65, 4.5);
        }
        if (milestoneFlags.initStone > 0 && !milestoneFlags.stoneDissolved && curStone <= Math.floor(milestoneFlags.initStone * 0.25)) {
          milestoneFlags.stoneDissolved = true;
          addReward('DISSOLVED!', 100, '#4ade80', CW * 0.42, CH * 0.68, 5);
        }
      }

      for (let i = sparkles.length - 1; i >= 0; i--) {
        const sp = sparkles[i];
        sp.x += sp.vx; sp.y += sp.vy;
        if (sp.shape === 'ember' || sp.shape === 'bubble') {
          sp.vy -= 0.04;
          sp.vx += Math.sin(tick * 0.15 + i) * 0.04;
        } else {
          sp.vy += 0.12;
        }
        sp.life--;
        if (sp.life <= 0) sparkles.splice(i, 1);
      }
      for (let i = confetti.length - 1; i >= 0; i--) {
        const cf = confetti[i];
        cf.x += cf.vx; cf.y += cf.vy; cf.vy += 0.18; cf.vx *= 0.985; cf.rot += cf.vrot; cf.life--;
        if (cf.life <= 0) confetti.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        const pp = popups[i];
        pp.y += pp.vy; pp.vy *= 0.96; pp.scale += (1 - pp.scale) * 0.28; pp.life--;
        if (pp.life <= 0) popups.splice(i, 1);
      }
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += (sw.maxR - sw.r) * 0.18; sw.alpha *= 0.87;
        if (sw.alpha < 0.04) shockwaves.splice(i, 1);
      }

      // Hero hazard check, drowning, burglar contact, multi-floor drop, and escape walk
      if (status === 'playing' || status === 'escaping' || status === 'falling') {
        const hx = Math.round(hero.x);
        const hy = Math.round(hero.y);
        let lavaHit = false, acidHit = false, spikeHit = false, waterHeadCount = 0, goldCount = 0;

        // Tension check: detect nearby lava/acid/enemy for subtle sweat drops & danger heartbeat
        let nearThreat = false;
        if (status === 'playing' && tick % 8 === 0) {
          for (let dy = -18; dy <= 4 && !nearThreat; dy += 3) {
            for (let dx = -18; dx <= 18; dx += 3) {
              if (!inB(hx + dx, hy + dy)) continue;
              const c = grid[idx(hx + dx, hy + dy)];
              if (c === LAVA || c === ACID || c === FIRE) { nearThreat = true; break; }
            }
          }
          if (!nearThreat) {
            for (const en of enemies) {
              if (!en.defeated && Math.hypot(en.curX - hero.x, en.curY - hero.y) < 28) nearThreat = true;
            }
          }
          dangerLevel += ((nearThreat ? 1 : 0) - dangerLevel) * 0.25;
          if (nearThreat && Math.random() < 0.22) {
            sparkles.push({
              x: (hero.x + (Math.random() < 0.5 ? -3 : 3)) * CELL,
              y: (hero.y - 13) * CELL,
              vx: (Math.random() - 0.5) * 1.4, vy: -1.4,
              life: 18, maxLife: 18, size: 3.2, col: '#7dd3fc', shape: 'circle',
            });
          }
        } else if (status !== 'playing') {
          dangerLevel *= 0.85;
        }

        for (let dy = -13; dy <= 0; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            if (!inB(hx + dx, hy + dy)) continue;
            const c = grid[idx(hx + dx, hy + dy)];
            if (c === LAVA || c === FIRE) lavaHit = true;
            if (c === ACID) acidHit = true;
            if (c === SPIKES && dy >= -2) spikeHit = true;
            if (c === WATER && dy <= -9) waterHeadCount++;
            if (c === GOLD) goldCount++;
          }
        }
        if (currentLevel.winGoal === 'collect_gold') {
          for (let dy = -22; dy <= -1; dy++) {
            for (let dx = -10; dx <= 10; dx++) {
              if (inB(hx + dx, hy + dy) && grid[idx(hx + dx, hy + dy)] === GOLD) goldCount++;
            }
          }
        }
        if (lavaHit) {
          triggerFail('Burned by lava!');
          return;
        }
        if (acidHit && status !== 'playing') {
          triggerFail('Dissolved by toxic acid!');
          return;
        }
        if (spikeHit && status === 'falling') {
          triggerFail('Landed on spikes!');
          return;
        }
        if (currentLevel.canDrown && waterHeadCount >= 14) {
          let roomWater = 0;
          const yTop = Math.max(1, Math.round(hero.baseY) - 13);
          const yBot = Math.min(GH - 2, Math.round(hero.baseY) + 8);
          for (let gy = yTop; gy <= yBot; gy++) {
            for (let gx = 10; gx < GW - 10; gx++) {
              if (grid[idx(gx, gy)] === WATER) roomWater++;
            }
          }
          if (roomWater >= 380) {
            triggerFail('Flooded the room! Re-insert the valve sooner.');
            return;
          }
        }
        for (const en of enemies) {
          if (en.defeated) continue;
          if (Math.hypot(en.curX - hero.x, en.curY - hero.y) < 7) {
            triggerFail('Caught by the burglar!');
            return;
          }
        }

        if (currentLevel.winGoal === 'collect_gold') {
          if (goldCount >= 6) {
            triggerWin();
            return;
          }
        } else if (status === 'falling') {
          hero.y += 1.6;
          if (hero.y >= hero.dropTargetY) {
            hero.y = hero.dropTargetY;
            hero.baseY = hero.dropTargetY;
            hero.dropTargetY = null;
            hero.wpIdx++;
            status = 'playing';
            safeFrames = 0;
            hero.mood = 'worried';
            const nextTarget = getCurrentTarget();
            hero.facing = nextTarget.x >= hero.x ? 1 : -1;
          }
        } else if (status === 'playing') {
          if (evaluatePath()) {
            safeFrames++;
            if (safeFrames >= 16) {
              status = 'escaping';
              hero.mood = 'happy';
              heroBubble = { text: 'GO!', life: 55 };
            }
          } else {
            safeFrames = 0;
          }
        } else if (status === 'escaping') {
          const target = getCurrentTarget();
          const dir = target.x >= hero.x ? 1 : -1;
          hero.facing = dir;
          hero.x += dir * 0.65;
          const surfY = findSurfaceY(Math.round(hero.x), Math.round(hero.baseY));
          if (target.dropToY == null || Math.abs(hero.x - target.x) > 4) {
            hero.y += (surfY - hero.y) * 0.35;
          }
          if (Math.abs(hero.x - target.x) < 1.6) {
            hero.x = target.x;
            if (target.dropToY != null) {
              hero.dropTargetY = target.dropToY;
              status = 'falling';
              hero.mood = 'worried';
              heroBubble = { text: 'WHEE!', life: 45 };
              addReward('NEXT FLOOR!', 60, '#a78bfa', hero.x * CELL, hero.y * CELL, 3.5);
            } else {
              hero.y = currentLevel.exit.y;
              triggerWin();
            }
          }
        }
      }
    }

    // ============ STORYBOOK 3D DIORAMA SHELL + HIGH-CRAFT PIXEL-PHYSICS ============
    const EXTRUDE_X = 7;
    const EXTRUDE_Y = -6;

    function drawFourPointStar(cx, cy, outerR, innerR) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const r = (i & 1) === 0 ? outerR : innerR;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    function drawTreeSilhouette(tx, baseY, scale, kind) {
      ctx.save();
      ctx.translate(tx, baseY);
      ctx.scale(scale, scale);
      if (kind === 'pine') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.fillRect(-3, -18, 6, 18);
        for (let tier = 0; tier < 3; tier++) {
          const y0 = -16 - tier * 14;
          const w = 22 - tier * 4.5;
          ctx.beginPath();
          ctx.moveTo(0, y0 - 20);
          ctx.lineTo(w, y0);
          ctx.lineTo(-w, y0);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.fillRect(-3.5, -24, 7, 24);
        ctx.beginPath();
        ctx.arc(0, -34, 17, 0, Math.PI * 2);
        ctx.arc(-13, -27, 13, 0, Math.PI * 2);
        ctx.arc(13, -27, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function computeGroundY() {
      let maxBoxBot = GH - 18;
      if (currentLevel.interiors && currentLevel.interiors.length) {
        maxBoxBot = 0;
        for (const box of currentLevel.interiors) {
          maxBoxBot = Math.max(maxBoxBot, box.y + box.h + 4);
        }
      }
      return stageOffY + maxBoxBot * CELL * stageScale;
    }

    function rebuildStaticBg(T) {
      const pw = Math.max(1, Math.round(viewW * currentDpr));
      const ph = Math.max(1, Math.round(viewH * currentDpr));
      if (staticBgCanvas.width !== pw || staticBgCanvas.height !== ph) {
        staticBgCanvas.width = pw;
        staticBgCanvas.height = ph;
      }
      staticBgCtx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
      staticBgCtx.clearRect(0, 0, viewW, viewH);
      if (sunbeamEl) {
        sunbeamEl.style.display = (!T.isNight && !loadedImgs.bg) ? 'block' : 'none';
      }

      ctx = staticBgCtx;
      try {
        if (loadedImgs.bg) {
          const img = loadedImgs.bg;
          const scale = Math.max(viewW / img.width, viewH / img.height);
          const dw = img.width * scale, dh = img.height * scale;
          ctx.drawImage(img, (viewW - dw) / 2, (viewH - dh) / 2, dw, dh);
          if (assetsCfg.backgroundDim > 0) {
            ctx.fillStyle = 'rgba(10, 15, 28, ' + assetsCfg.backgroundDim + ')';
            ctx.fillRect(0, 0, viewW, viewH);
          }
          staticBgDirty = false;
          return;
        }

        const sky = ctx.createLinearGradient(0, 0, 0, viewH);
        sky.addColorStop(0, T.skyTop);
        sky.addColorStop(0.56, T.skyMid);
        sky.addColorStop(1, T.skyBot);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, viewW, viewH);

        const gy = computeGroundY();

        if (T.isNight) {
          // Crescent-shaded glowing moon with concentric halo
          const mx = viewW * 0.16, my = viewH * 0.11;
          const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 76);
          halo.addColorStop(0, 'rgba(254, 249, 195, 0.85)');
          halo.addColorStop(0.32, 'rgba(254, 240, 138, 0.28)');
          halo.addColorStop(0.7, 'rgba(196, 181, 253, 0.08)');
          halo.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath(); ctx.arc(mx, my, 76, 0, Math.PI * 2); ctx.fill();

          const moonG = ctx.createRadialGradient(mx - 6, my - 6, 2, mx, my, 20);
          moonG.addColorStop(0, '#ffffff');
          moonG.addColorStop(0.7, '#fef08a');
          moonG.addColorStop(1, '#f59e0b');
          ctx.fillStyle = moonG;
          ctx.beginPath(); ctx.arc(mx, my, 19, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(217, 119, 6, 0.16)';
          ctx.beginPath(); ctx.arc(mx + 5, my - 4, 4, 0, Math.PI * 2); ctx.arc(mx - 4, my + 7, 2.8, 0, Math.PI * 2); ctx.fill();
        } else {
          // Warm sun halo & horizon bloom
          const sunX = viewW * 0.82, sunY = viewH * 0.11;
          const sunHalo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 92);
          sunHalo.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
          sunHalo.addColorStop(0.28, 'rgba(254, 240, 138, 0.42)');
          sunHalo.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = sunHalo;
          ctx.beginPath(); ctx.arc(sunX, sunY, 92, 0, Math.PI * 2); ctx.fill();

          const sunDisc = ctx.createRadialGradient(sunX - 4, sunY - 4, 2, sunX, sunY, 18);
          sunDisc.addColorStop(0, '#ffffff');
          sunDisc.addColorStop(1, '#fde047');
          ctx.fillStyle = sunDisc;
          ctx.beginPath(); ctx.arc(sunX, sunY, 17, 0, Math.PI * 2); ctx.fill();
        }

        // 3-Layer Landscape: Far hazy ridge
        ctx.fillStyle = T.hillBack;
        ctx.globalAlpha = 0.52;
        ctx.beginPath();
        ctx.moveTo(0, gy - 44);
        ctx.quadraticCurveTo(viewW * 0.22, gy - 104, viewW * 0.48, gy - 46);
        ctx.quadraticCurveTo(viewW * 0.76, gy - 98, viewW, gy - 42);
        ctx.lineTo(viewW, gy + 10);
        ctx.lineTo(0, gy + 10);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;

        // Mid rolling hills
        const h1 = ctx.createLinearGradient(0, gy - 78, 0, gy + 20);
        h1.addColorStop(0, T.hillBack);
        h1.addColorStop(1, T.hillFront);
        ctx.fillStyle = h1;
        ctx.beginPath();
        ctx.moveTo(0, gy - 22);
        ctx.quadraticCurveTo(viewW * 0.28, gy - 74, viewW * 0.56, gy - 20);
        ctx.quadraticCurveTo(viewW * 0.84, gy - 68, viewW, gy - 16);
        ctx.lineTo(viewW, viewH);
        ctx.lineTo(0, viewH);
        ctx.closePath();
        ctx.fill();

        // Stylized flanking tree silhouettes
        drawTreeSilhouette(viewW * 0.07, gy - 10, 0.9, T.isNight ? 'pine' : 'oak');
        drawTreeSilhouette(viewW * 0.14, gy - 4, 0.65, 'pine');
        drawTreeSilhouette(viewW * 0.92, gy - 8, 0.95, T.isNight ? 'pine' : 'oak');
        drawTreeSilhouette(viewW * 0.86, gy - 3, 0.68, 'pine');

        // Beveled grass verge + stylized grass tufts + layered subsoil
        const gg = ctx.createLinearGradient(0, gy, 0, gy + 24);
        gg.addColorStop(0, T.hillBack);
        gg.addColorStop(0.42, T.ground);
        gg.addColorStop(1, T.dirt);
        ctx.fillStyle = gg;
        ctx.fillRect(0, gy, viewW, 24);
        ctx.fillStyle = T.dirt;
        ctx.fillRect(0, gy + 22, viewW, Math.max(0, viewH - gy));
        // Subtle subsoil pebbles
        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        for (let p = 0; p < 12; p++) {
          const px = ((p * 89 + 17) % 94 + 3) / 100 * viewW;
          const py = gy + 28 + ((p * 29) % Math.max(18, Math.round(viewH - gy - 32)));
          if (py < viewH - 4) {
            ctx.beginPath();
            ctx.ellipse(px, py, 6 + (p % 4) * 2, 3, 0.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Top grass highlight + tufts
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.fillRect(0, gy, viewW, 2.5);
        ctx.fillStyle = T.hillBack;
        for (let t = 0; t < 14; t++) {
          const tx = ((t * 71 + 11) % 96 + 2) / 100 * viewW;
          ctx.beginPath();
          ctx.moveTo(tx - 4, gy + 1);
          ctx.lineTo(tx - 1, gy - 6);
          ctx.lineTo(tx + 2, gy + 1);
          ctx.lineTo(tx + 5, gy - 4);
          ctx.lineTo(tx + 7, gy + 1);
          ctx.closePath();
          ctx.fill();
        }
        staticBgDirty = false;
      } finally {
        ctx = mainCtx;
      }
    }

    function drawDynamicBackdrop(T) {
      if (loadedImgs.bg) return;
      const gy = computeGroundY();

      if (T.isNight) {
        // Twinkling night stars + 4-point sparkle stars
        for (let k = 0; k < 24; k++) {
          const sx = ((k * 73 + 19) % 94 + 3) / 100 * viewW;
          const sy = ((k * 37 + 11) % 46 + 3) / 100 * viewH;
          const tw = 0.45 + 0.55 * Math.sin(tick * 0.04 + k * 1.3);
          ctx.fillStyle = 'rgba(255, 252, 225, ' + (tw * 0.85).toFixed(2) + ')';
          if (k % 5 === 0) {
            drawFourPointStar(sx, sy, 3.6 * (0.7 + tw * 0.4), 1.0);
          } else {
            ctx.beginPath();
            ctx.arc(sx, sy, (k % 3 === 0) ? 1.7 : 1.05, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        // Pre-rendered volumetric clouds (zero live shadowBlur)
        const c1x = viewW * 0.08 + Math.sin(tick * 0.004) * 12;
        const c1y = viewH * 0.11;
        ctx.drawImage(cloudSprite, c1x - 36 * 0.92, c1y - 40 * 0.92, 112 * 0.92, 78 * 0.92);
        const c2x = viewW * 0.62 + Math.cos(tick * 0.003) * 9;
        const c2y = viewH * 0.17;
        ctx.drawImage(cloudSprite, c2x - 36 * 0.78, c2y - 40 * 0.78, 112 * 0.78, 78 * 0.78);
      }

      // Drifting ambient motes (positions updated at 60Hz inside stepPhysics)
      const maxMoteY = Math.min(viewH, gy + 16);
      for (let i = 0; i < ambientMotes.length; i++) {
        const m = ambientMotes[i];
        const mx = m.x * viewW;
        const my = m.y * maxMoteY;
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tick * 0.06 + m.phase));
        if (T.isNight) {
          ctx.fillStyle = (i % 3 === 0 ? 'rgba(103, 232, 249, ' : 'rgba(253, 224, 71, ') + (pulse * 0.62).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(mx, my, m.size * 2.1, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (pulse * 0.9).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(mx, my, m.size * 0.7, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(255, 251, 235, ' + (pulse * 0.38).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(mx, my, m.size, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    function drawBackgroundLayer(T) {
      if (staticBgDirty) rebuildStaticBg(T);
      ctx.drawImage(staticBgCanvas, 0, 0, viewW, viewH);
      drawDynamicBackdrop(T);
    }

    function drawInteriorStoryDetails(x, y, w, h, T) {
      const style = T.interiorStyle || 'cozy';
      const ink = T.wallOutline || '#334e63';
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();

      if (style === 'dungeon' || style === 'alchemist' || style === 'citadel') {
        // Subtle calm ashlar tile lines on light pastel wall
        ctx.strokeStyle = T.brickLine || 'rgba(54, 77, 87, 0.08)';
        ctx.lineWidth = 1;
        const bh = 22, bw = 34;
        for (let ry = y + bh; ry < y + h; ry += bh) {
          ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x + w, ry); ctx.stroke();
          const off = (((ry - y) / bh) & 1) ? bw / 2 : 0;
          for (let rx = x + off; rx < x + w; rx += bw) {
            ctx.beginPath(); ctx.moveTo(rx, ry - bh); ctx.lineTo(rx, ry); ctx.stroke();
          }
        }
      } else if (style === 'kitchen') {
        // Calm subtle tile grid + warm wood shelf line
        ctx.strokeStyle = T.brickLine || 'rgba(107, 62, 40, 0.08)';
        ctx.lineWidth = 1;
        for (let gx = x + 24; gx < x + w; gx += 24) {
          ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
        }
        for (let gy = y + 24; gy < y + h; gy += 24) {
          ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
        }
        for (let k = 0; k < 2; k++) {
          const px = x + w * (0.28 + k * 0.44), py = y + 14;
          ctx.strokeStyle = 'rgba(180, 110, 60, 0.16)';
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 11); ctx.stroke();
          ctx.fillStyle = 'rgba(217, 119, 6, 0.12)';
          ctx.beginPath(); ctx.arc(px, py + 18, 7.5 - k * 1.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (style === 'industrial') {
        // Calm vertical panel seams & small pressure dial
        ctx.strokeStyle = 'rgba(66, 50, 50, 0.08)';
        ctx.lineWidth = 1;
        for (let ry = y + 22; ry < y + h; ry += 26) {
          ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x + w, ry); ctx.stroke();
        }
        const pipeXs = [x + w * 0.16, x + w * 0.84];
        for (const px of pipeXs) {
          ctx.fillStyle = 'rgba(100, 116, 139, 0.12)';
          ctx.fillRect(px - 3.5, y, 7, h);
        }
        const gx = x + w * 0.16, gy = y + h * 0.32;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.strokeStyle = 'rgba(66, 50, 50, 0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(gx, gy, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3.8, gy - 2.5); ctx.stroke();
      } else if (style === 'conservatory') {
        const winW = Math.min(46, w * 0.24), winH = Math.min(78, h * 0.27);
        for (const frac of [0.24, 0.76]) {
          const wx = x + w * frac - winW / 2, wy = y + h * 0.2;
          ctx.fillStyle = 'rgba(186, 230, 253, 0.36)';
          ctx.beginPath();
          ctx.roundRect(wx, wy, winW, winH, [winW / 2, winW / 2, 3, 3]);
          ctx.fill();
          ctx.strokeStyle = 'rgba(44, 87, 77, 0.2)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(wx + winW / 2, wy); ctx.lineTo(wx + winW / 2, wy + winH);
          ctx.moveTo(wx, wy + winH * 0.5); ctx.lineTo(wx + winW, wy + winH * 0.5);
          ctx.stroke();
        }
      } else {
        // 'cozy': whisper-light wallpaper bands & clean arched pastel window
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        for (let sx = x + 10; sx < x + w; sx += 24) {
          ctx.fillRect(sx, y, 8, h);
        }
        const wx = x + w * 0.22 - 15, wy = y + h * 0.2;
        ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
        ctx.beginPath(); ctx.roundRect(wx, wy, 30, 44, [15, 15, 2, 2]); ctx.fill();
        ctx.strokeStyle = 'rgba(46, 82, 94, 0.18)'; ctx.lineWidth = 1.4; ctx.stroke();
      }

      if (style === 'dungeon') {
        for (const frac of [0.22, 0.78]) {
          const tx = x + w * frac, ty = y + h * 0.36;
          ctx.fillStyle = 'rgba(146, 64, 14, 0.35)';
          ctx.fillRect(tx - 2, ty - 4, 4, 12);
        }
      } else if (style === 'alchemist') {
        const shelfX = x + w * 0.14, shelfY = y + h * 0.28;
        ctx.fillStyle = 'rgba(120, 80, 45, 0.25)';
        ctx.fillRect(shelfX, shelfY, 44, 3.5);
        const potionCols = ['rgba(52, 211, 153, 0.36)', 'rgba(251, 191, 36, 0.36)', 'rgba(167, 139, 250, 0.36)'];
        for (let k = 0; k < 3; k++) {
          ctx.fillStyle = potionCols[k];
          ctx.beginPath(); ctx.arc(shelfX + 9 + k * 13, shelfY - 4, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(shelfX + 7.5 + k * 13, shelfY - 9.5, 3, 4);
        }
      } else if (style === 'citadel') {
        const wx = x + w * 0.5, wy = y + h * 0.16;
        ctx.fillStyle = 'rgba(167, 139, 250, 0.18)';
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 20, wy + 18, wx + 18, wy + 52);
        ctx.lineTo(wx - 18, wy + 52);
        ctx.quadraticCurveTo(wx - 20, wy + 18, wx, wy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = ink; ctx.globalAlpha = 0.2; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    function drawVectorHouseInteriors(T) {
      const topBox = currentLevel.interiors[0];
      const ink = T.wallOutline || '#334e63';

      // 0. Clean Rounded Foundation Plinth beneath the castle
      if (topBox) {
        const fx = (topBox.x - 4) * CELL;
        const fw = (topBox.w + 8) * CELL;
        const fy = (topBox.y + topBox.h + 3) * CELL;
        const fg = ctx.createLinearGradient(fx, fy, fx, fy + 14);
        fg.addColorStop(0, T.wallTop);
        fg.addColorStop(0.5, T.wallMid);
        fg.addColorStop(1, T.wallBot);
        ctx.fillStyle = fg;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(fx - 4, fy, fw + 8, 12, [3, 3, 6, 6]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.fillRect(fx, fy + 1.5, fw, 2);
      }

      // 1. Soft Exterior Cast Shadow (no harsh black)
      for (const box of currentLevel.interiors) {
        const x = box.x * CELL, y = box.y * CELL, w = box.w * CELL, h = box.h * CELL;
        ctx.save();
        ctx.shadowColor = 'rgba(30, 48, 62, 0.16)';
        ctx.shadowBlur = 20;
        ctx.shadowOffsetX = 6;
        ctx.shadowOffsetY = 9;
        ctx.fillStyle = 'rgba(30, 48, 62, 0.12)';
        ctx.beginPath();
        ctx.roundRect(x - 6, y - 4, w + 12, h + 10, 8);
        ctx.fill();
        ctx.restore();
      }

      // 2. Clean Cel-Shaded Peaked Roof, Chimney & Dormer
      if (topBox) {
        const rx = (topBox.x - 4) * CELL;
        const rw = (topBox.w + 8) * CELL;
        const ry = (topBox.y - 2) * CELL;
        const apexX = rx + rw / 2;
        const apexY = Math.max(8, ry - 48);

        const chimX = rx + rw * 0.22;
        const chimBaseY = ry - (ry - apexY) * 0.44;
        const chimTopY = Math.max(10, chimBaseY - 24);
        const cg = ctx.createLinearGradient(chimX - 8, chimTopY, chimX + 8, chimBaseY);
        cg.addColorStop(0, T.wallTop);
        cg.addColorStop(1, T.wallBot);
        ctx.fillStyle = cg;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.roundRect(chimX - 8, chimTopY, 16, chimBaseY - chimTopY + 8, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = T.wallTop;
        ctx.beginPath();
        ctx.roundRect(chimX - 10, chimTopY - 3, 20, 5, 2);
        ctx.fill();
        ctx.stroke();

        // Main roof gable face with clean matte gradient
        const rg = ctx.createLinearGradient(rx, apexY, rx + rw, ry);
        rg.addColorStop(0, T.roofTop);
        rg.addColorStop(0.58, T.roofMid);
        rg.addColorStop(1, T.roofBot);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(rx - 10, ry);
        ctx.lineTo(apexX, apexY);
        ctx.lineTo(rx + rw + 10, ry);
        ctx.closePath();
        ctx.fill();

        // Whisper-light scalloped shingles + crisp left highlight
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(rx - 10, ry);
        ctx.lineTo(apexX, apexY);
        ctx.lineTo(rx + rw + 10, ry);
        ctx.closePath();
        ctx.clip();
        const rowH = 11;
        for (let rowY = apexY + 10; rowY < ry; rowY += rowH) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
          ctx.lineWidth = 1.2;
          const off = (((rowY - apexY) / rowH) & 1) ? 8 : 0;
          for (let sx = rx - 14 + off; sx < rx + rw + 18; sx += 16) {
            ctx.beginPath();
            ctx.arc(sx, rowY, 8, 0, Math.PI);
            ctx.stroke();
          }
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(rx - 8, ry - 1); ctx.lineTo(apexX, apexY + 2); ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rx - 10, ry);
        ctx.lineTo(apexX, apexY);
        ctx.lineTo(rx + rw + 10, ry);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = T.roofTrim;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.roundRect(rx - 12, ry - 2, rw + 24, 6, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = T.roofTrim;
        ctx.beginPath();
        ctx.arc(apexX, Math.max(5, apexY - 3), 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Clean circular dormer window
        const wx = apexX, wy = Math.max(25, ry - 19);
        const winR = currentLevel.isGrandManor ? 13.5 : 11.5;
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(wx, wy, winR + 2.2, 0, Math.PI * 2); ctx.fill();
        const wg = ctx.createRadialGradient(wx - 3, wy - 3, 1, wx, wy, winR);
        wg.addColorStop(0, '#ffffff');
        wg.addColorStop(0.75, '#bae6fd');
        wg.addColorStop(1, '#38bdf8');
        ctx.fillStyle = wg;
        ctx.beginPath(); ctx.arc(wx, wy, winR, 0, Math.PI * 2); ctx.fill();

        if (currentLevel.isGrandManor) {
          ctx.strokeStyle = ink; ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(wx, wy); ctx.lineTo(wx, wy - 7);
          ctx.moveTo(wx, wy); ctx.lineTo(wx + 5.5, wy + 2.5);
          ctx.stroke();
          ctx.fillStyle = ink;
          ctx.beginPath(); ctx.arc(wx, wy, 2, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.strokeStyle = ink; ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(wx - winR, wy); ctx.lineTo(wx + winR, wy);
          ctx.moveTo(wx, wy - winR); ctx.lineTo(wx, wy + winR);
          ctx.stroke();
        }
      }

      // 3. Calm Two-Tone Pastel Chamber Interiors (cream upper + pastel wainscot lower)
      for (const box of currentLevel.interiors) {
        const x = box.x * CELL, y = box.y * CELL, w = box.w * CELL, h = box.h * CELL;

        const bg = ctx.createLinearGradient(x, y, x, y + h);
        bg.addColorStop(0, T.cutawayTop);
        bg.addColorStop(1, T.cutawayBot);
        ctx.fillStyle = bg;
        ctx.fillRect(x, y, w, h);

        // Two-tone lower dado / cabinet band matching reference snapshot
        const wainH = Math.round(h * 0.34);
        const wainY = y + h - wainH;
        ctx.fillStyle = T.wainscotColor || T.interiorBot;
        ctx.fillRect(x, wainY, w, wainH);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(x, wainY, w, 2.2);
        ctx.fillStyle = 'rgba(30, 48, 62, 0.1)';
        ctx.fillRect(x, wainY + 2.2, w, 1.5);

        drawInteriorStoryDetails(x, y, w, h, T);

        // Subtle clean inner edge depth (no heavy black shadows)
        const topAO = ctx.createLinearGradient(x, y, x, y + 14);
        topAO.addColorStop(0, 'rgba(30, 48, 62, 0.1)');
        topAO.addColorStop(1, 'rgba(30, 48, 62, 0)');
        ctx.fillStyle = topAO; ctx.fillRect(x, y, w, 14);

        const leftAO = ctx.createLinearGradient(x, y, x + 12, y);
        leftAO.addColorStop(0, 'rgba(30, 48, 62, 0.06)');
        leftAO.addColorStop(1, 'rgba(30, 48, 62, 0)');
        ctx.fillStyle = leftAO; ctx.fillRect(x, y, 12, h);
      }

      // 4. Gameplay Visual Cues: Trapdoor brackets & Gold collection rug
      if (currentLevel.waypoints) {
        for (const wp of currentLevel.waypoints) {
          if (wp.dropToY != null) {
            const tx = wp.x * CELL, ty = wp.y * CELL;
            ctx.fillStyle = T.trimColor;
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.2;
            ctx.fillRect(tx - 24, ty - 2, 5, 6);
            ctx.fillRect(tx + 19, ty - 2, 5, 6);
          }
        }
      }
      if (currentLevel.winGoal === 'collect_gold') {
        const hx = currentLevel.hero.x * CELL, hy = currentLevel.hero.y * CELL;
        ctx.fillStyle = '#e11d48';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(hx - 24, hy - 5, 48, 6, 3);
        ctx.fill();
        ctx.stroke();
      }
    }

    function drawAnimatedHouseDetails(T) {
      const topBox = currentLevel.interiors[0];
      if (topBox) {
        const rx = (topBox.x - 4) * CELL;
        const rw = (topBox.w + 8) * CELL;
        const ry = (topBox.y - 2) * CELL;
        const apexY = Math.max(8, ry - 48);
        const chimX = rx + rw * 0.22;
        const chimBaseY = ry - (ry - apexY) * 0.44;
        const chimTopY = Math.max(10, chimBaseY - 24);
        for (let s = 0; s < 3; s++) {
          const prog = ((tick * 0.012 + s / 3) % 1);
          const sy = Math.max(4, chimTopY - 6 - prog * 20);
          const sx = chimX + Math.sin(tick * 0.04 + s * 2.1) * 4 + prog * 6;
          ctx.fillStyle = 'rgba(226, 232, 240, ' + ((1 - prog) * 0.38).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(sx, sy, 3.5 + prog * 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if ((T.interiorStyle || 'cozy') === 'dungeon') {
        for (const box of currentLevel.interiors) {
          const x = box.x * CELL, y = box.y * CELL, w = box.w * CELL, h = box.h * CELL;
          for (const frac of [0.22, 0.78]) {
            const tx = x + w * frac, ty = y + h * 0.36;
            const flick = 0.85 + 0.15 * Math.sin(tick * 0.22 + frac * 10);
            const r = 28 * flick;
            ctx.drawImage(torchGlowSprite, tx - r, ty - 6 - r, r * 2, r * 2);
            ctx.fillStyle = 'rgba(253, 224, 71, 0.6)';
            ctx.beginPath(); ctx.arc(tx, ty - 7, 3.2 * flick, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      if (currentLevel.waypoints) {
        for (const wp of currentLevel.waypoints) {
          if (wp.dropToY != null) {
            const tx = wp.x * CELL, ty = wp.y * CELL;
            const pulse = 0.25 + 0.25 * Math.sin(tick * 0.12);
            ctx.strokeStyle = 'rgba(253, 224, 71, ' + pulse.toFixed(2) + ')';
            ctx.lineWidth = 2.2;
            ctx.lineCap = 'round';
            for (let c = 0; c < 2; c++) {
              const cy = ty + 14 + c * 11 + (tick * 0.25) % 6;
              ctx.beginPath();
              ctx.moveTo(tx - 7, cy - 4);
              ctx.lineTo(tx, cy + 2);
              ctx.lineTo(tx + 7, cy - 4);
              ctx.stroke();
            }
          }
        }
      }
    }

    function rebuildStaticStage(T) {
      const cacheScale = Math.min(2, Math.max(1, stageScale * currentDpr));
      const logW = CW + CACHE_PAD * 2;
      const logH = CH + CACHE_PAD * 2;
      const pw = Math.max(1, Math.round(logW * cacheScale));
      const ph = Math.max(1, Math.round(logH * cacheScale));

      if (staticStageBackCanvas.width !== pw || staticStageBackCanvas.height !== ph) {
        staticStageBackCanvas.width = pw;
        staticStageBackCanvas.height = ph;
      }
      if (staticWallsCanvas.width !== pw || staticWallsCanvas.height !== ph) {
        staticWallsCanvas.width = pw;
        staticWallsCanvas.height = ph;
      }

      staticStageBackCtx.setTransform(1, 0, 0, 1, 0, 0);
      staticStageBackCtx.clearRect(0, 0, pw, ph);
      staticStageBackCtx.setTransform(cacheScale, 0, 0, cacheScale, CACHE_PAD * cacheScale, CACHE_PAD * cacheScale);

      staticWallsCtx.setTransform(1, 0, 0, 1, 0, 0);
      staticWallsCtx.clearRect(0, 0, pw, ph);
      staticWallsCtx.setTransform(cacheScale, 0, 0, cacheScale, CACHE_PAD * cacheScale, CACHE_PAD * cacheScale);

      try {
        ctx = staticStageBackCtx;
        drawVectorHouseInteriors(T);
        drawExitDoorStaticSurround();
        ctx = staticWallsCtx;
        drawVectorWallsAndSpikes(T);
        staticStageDirty = false;
      } finally {
        ctx = mainCtx;
      }
    }

    let pxLavaSumX = 0, pxLavaSumY = 0, pxLavaCount = 0;
    let pxAcidSumX = 0, pxAcidSumY = 0, pxAcidCount = 0;
    let pxFireCount = 0, pxSteamCount = 0;
    let pxWaterDropsCount = 0, pxWaterSurfCount = 0;
    let pxLavaSurfCount = 0, pxAcidSurfCount = 0, pxOilSurfCount = 0;
    let hadSolid = false, hadLiquid = false, hadShadow = false;

    function drawPixelPhysicsBuffer() {
      const activeInterval = isMobile ? 2 : 1;
      const idleInterval = isMobile ? 4 : 3;
      if ((gridDirty && (tick - lastPixelBufTick >= activeInterval)) || (tick - lastPixelBufTick >= idleInterval)) {
        if (prevDynMaxY >= prevDynMinY) {
          const clrMin = Math.max(0, prevDynMinY);
          const clrMax = Math.min(GH - 1, prevDynMaxY);
          const pxStart = clrMin * PW * PX_SCALE;
          const pxEnd = (clrMax + 1) * PW * PX_SCALE;
          solidClear32.fill(0, pxStart, pxEnd);
          liquidClear32.fill(0, pxStart, pxEnd);
          shadowClear32.fill(0, clrMin * GW, (clrMax + 1) * GW);
        }

        pxLavaSumX = 0; pxLavaSumY = 0; pxLavaCount = 0;
        pxAcidSumX = 0; pxAcidSumY = 0; pxAcidCount = 0;
        pxFireCount = 0; pxSteamCount = 0;
        pxWaterDropsCount = 0; pxWaterSurfCount = 0;
        pxLavaSurfCount = 0; pxAcidSurfCount = 0; pxOilSurfCount = 0;
        let hasSolid = false, hasLiquid = false, hasShadow = false;
        let curMinY = GH, curMaxY = -1;

        let goldSparkX = -1, goldSparkY = -1;
        let lavaEmberX = -1, lavaEmberY = -1;
        let acidBubX = -1, acidBubY = -1;

        const animShift = tick >> 2;
        const fastShift = tick >> 1;

        for (let y = 0; y < GH; y++) {
          if (rowDynamicCount[y] === 0) continue;
          if (y < curMinY) curMinY = y;
          if (y > curMaxY) curMaxY = y;

          const sy0 = y * PX_SCALE;
          const rowBase1x = y * PW;

          for (let x = 0; x < GW; x++) {
            const i = y * GW + x;
            const el = grid[i];
            if (el < SAND || el === SPIKES || el >= PIN_BASE) continue;

            if (el === FIRE) {
              pxLavaSumX += x; pxLavaSumY += y; pxLavaCount++;
              if (pxFireCount < MAX_CELLS) {
                fireX[pxFireCount] = x;
                fireY[pxFireCount] = y;
                fireLife[pxFireCount] = life[i];
                pxFireCount++;
              }
              continue;
            }
            if (el === STEAM) {
              if (pxSteamCount < MAX_CELLS) {
                steamX[pxSteamCount] = x;
                steamY[pxSteamCount] = y;
                steamLife[pxSteamCount] = life[i];
                pxSteamCount++;
              }
              continue;
            }

            const topEl = y > 0 ? grid[i - GW] : WALL;
            const botEl = y < GH - 1 ? grid[i + GW] : WALL;
            const leftEl = x > 0 ? grid[i - 1] : WALL;
            const rightEl = x < GW - 1 ? grid[i + 1] : WALL;

            const topOpen = topEl === EMPTY || topEl === FIRE || topEl === STEAM;
            const botOpen = botEl === EMPTY || botEl === FIRE || botEl === STEAM;
            const leftOpen = leftEl === EMPTY || leftEl === FIRE || leftEl === STEAM;
            const rightOpen = rightEl === EMPTY || rightEl === FIRE || rightEl === STEAM;

            const t = tone[i];
            const shade = (topOpen ? 24 : 0) + (leftOpen ? 10 : 0) - (botOpen ? 22 : 0) - (rightOpen ? 8 : 0);

            // Cast shadow onto pastel back wall (soft tinted slate)
            const sp = i << 2;
            shadowData[sp] = 30; shadowData[sp + 1] = 48; shadowData[sp + 2] = 62;
            shadowData[sp + 3] = el === WATER ? 28 : 46;
            hasShadow = true;

            if (PX_SCALE === 1) {
              const p = (rowBase1x + x) << 2;
              const edgeCham = (topEl !== el && topEl !== WALL && topEl < PIN_BASE) &&
                               ((leftEl !== el && leftEl !== WALL && leftEl < PIN_BASE) ||
                                (rightEl !== el && rightEl !== WALL && rightEl < PIN_BASE));
              if (el === SAND) {
                hasSolid = true;
                const deep = (y > 2 && grid[i - GW * 2] === SAND) ? -10 : 0;
                const grain = (((x * 73 + y * 139 + t * 17) & 15) - 8);
                let r = 246 + deep + (shade >> 1) + grain;
                let g = 200 + deep + (shade >> 1) + grain;
                let b = 108 + deep + (shade >> 2) + (grain >> 1);
                if (topOpen) { r += 8; g += 14; b += 18; }
                solidData[p] = r; solidData[p + 1] = g; solidData[p + 2] = b; solidData[p + 3] = edgeCham ? 218 : 255;
              } else if (el === GOLD) {
                hasSolid = true;
                const flash = ((i * 7 + animShift) & 15) === 0;
                if (topOpen && ((x + y + tick) & 31) === 0) { goldSparkX = x; goldSparkY = y; }
                solidData[p] = 255;
                solidData[p + 1] = flash ? 250 : (topOpen ? 240 : 222 + (t >> 4));
                solidData[p + 2] = flash ? 186 : (topOpen ? 124 : 68);
                solidData[p + 3] = edgeCham ? 222 : 255;
              } else if (el === STONE || el === BOULDER) {
                hasSolid = true;
                const cw = coolWave[i];
                const ember = cw > 0 ? Math.min(1, cw / 24) : 0;
                const crack = (((x * 13 + y * 29 + t) & 7) === 0) ? -10 : (((x + y) & 1) ? 4 : -3);
                let r = 142 + (t >> 4) + (shade >> 1) + crack;
                let g = 160 + (t >> 4) + (shade >> 1) + crack;
                let b = 178 + (t >> 4) + (shade >> 1) + crack;
                if (topOpen) { r += 14; g += 14; b += 16; }
                if (ember > 0 && (((x ^ y) + animShift) & 3) === 0) {
                  r = (r + (255 - r) * ember * 0.85) | 0;
                  g = (g + (162 - g) * ember * 0.65) | 0;
                  b = (b * (1 - ember * 0.72)) | 0;
                }
                solidData[p] = r; solidData[p + 1] = g; solidData[p + 2] = b; solidData[p + 3] = edgeCham ? 215 : 255;
              } else if (el === WOOD) {
                hasSolid = true;
                const hotTouch = (topEl === FIRE || topEl === LAVA || botEl === FIRE || botEl === LAVA ||
                                  leftEl === FIRE || leftEl === LAVA || rightEl === FIRE || rightEl === LAVA);
                if (hotTouch && ((x + y + animShift) & 1)) {
                  solidData[p] = 255; solidData[p + 1] = 142; solidData[p + 2] = 44;
                } else if (hotTouch) {
                  solidData[p] = 74; solidData[p + 1] = 42; solidData[p + 2] = 32;
                } else {
                  const seam = (y & 3) === 3;
                  const grain = (((x + (y & 1) * 3) & 3) === 0) ? 6 : -3;
                  solidData[p] = (seam ? 148 : 196) + (shade >> 1) + grain;
                  solidData[p + 1] = (seam ? 92 : 132) + (shade >> 1) + (grain >> 1);
                  solidData[p + 2] = (seam ? 48 : 72) + (shade >> 2);
                }
                solidData[p + 3] = 255;
              } else if (el === PLANT) {
                hasSolid = true;
                const hasBud = ((x * 13 + y * 7) & 31) === 0 && topOpen;
                if (hasBud) {
                  const budYellow = ((x + y) & 1) === 0;
                  solidData[p] = budYellow ? 253 : 251;
                  solidData[p + 1] = budYellow ? 224 : 113;
                  solidData[p + 2] = budYellow ? 71 : 133;
                } else if (botOpen) {
                  solidData[p] = 28; solidData[p + 1] = 124; solidData[p + 2] = 64;
                } else if (topOpen) {
                  solidData[p] = 96 + (t >> 4); solidData[p + 1] = 226 + (t >> 4); solidData[p + 2] = 118 + (t >> 4);
                } else {
                  solidData[p] = 46 + (t >> 4); solidData[p + 1] = 172 + (t >> 4); solidData[p + 2] = 86;
                }
                solidData[p + 3] = edgeCham ? 215 : 255;
              } else if (el === WATER) {
                hasLiquid = true;
                if (topOpen && botOpen) {
                  if (pxWaterDropsCount < MAX_WATER_DROPS) {
                    waterDropsX[pxWaterDropsCount] = x;
                    waterDropsY[pxWaterDropsCount] = y;
                    pxWaterDropsCount++;
                  }
                } else if (topOpen && pxWaterSurfCount < MAX_WATER_SURF) {
                  waterSurfX[pxWaterSurfCount] = x;
                  waterSurfY[pxWaterSurfCount] = y;
                  pxWaterSurfCount++;
                }
                const caustic = ((x * 2 + y + animShift) & 7) === 0 ? 22 : 0;
                if (topOpen) {
                  liquidData[p] = 206; liquidData[p + 1] = 248; liquidData[p + 2] = 255;
                } else if (y <= 1 || grid[i - GW * 2] !== WATER) {
                  liquidData[p] = 78 + caustic; liquidData[p + 1] = 212 + (t >> 5) + caustic; liquidData[p + 2] = 255;
                } else if (y <= 4 || grid[i - GW * 5] !== WATER) {
                  liquidData[p] = 48 + caustic; liquidData[p + 1] = 186 + (t >> 5) + caustic; liquidData[p + 2] = 252;
                } else {
                  liquidData[p] = 36 + caustic; liquidData[p + 1] = 166 + (t >> 5) + caustic; liquidData[p + 2] = 244;
                }
                liquidData[p + 3] = edgeCham ? 195 : 236;
              } else if (el === LAVA) {
                hasLiquid = true;
                pxLavaSumX += x; pxLavaSumY += y; pxLavaCount++;
                if (topOpen) {
                  if (pxLavaSurfCount < MAX_LAVA_SURF) {
                    lavaSurfX[pxLavaSurfCount] = x;
                    lavaSurfY[pxLavaSurfCount] = y;
                    pxLavaSurfCount++;
                  }
                  if (((x + tick) & 15) === 0) { lavaEmberX = x; lavaEmberY = y; }
                }
                const vein = ((x * 3 + y * 2 + animShift) & 7) === 0;
                if (topOpen) {
                  liquidData[p] = 255; liquidData[p + 1] = 234; liquidData[p + 2] = 96;
                } else if (vein) {
                  liquidData[p] = 255; liquidData[p + 1] = 198; liquidData[p + 2] = 68;
                } else {
                  liquidData[p] = 255; liquidData[p + 1] = 118 + (t >> 3); liquidData[p + 2] = 34;
                }
                liquidData[p + 3] = edgeCham ? 210 : 255;
              } else if (el === ACID) {
                hasLiquid = true;
                pxAcidSumX += x; pxAcidSumY += y; pxAcidCount++;
                if (topOpen) {
                  if (pxAcidSurfCount < MAX_ACID_SURF) {
                    acidSurfX[pxAcidSurfCount] = x;
                    acidSurfY[pxAcidSurfCount] = y;
                    pxAcidSurfCount++;
                  }
                  if (((x + tick) & 15) === 0) { acidBubX = x; acidBubY = y; }
                }
                const bub = ((x * 5 + y * 3 - fastShift) & 15) === 0;
                if (topOpen || bub) {
                  liquidData[p] = 214; liquidData[p + 1] = 255; liquidData[p + 2] = 128;
                } else if (y <= 1 || grid[i - GW * 2] !== ACID) {
                  liquidData[p] = 142; liquidData[p + 1] = 250; liquidData[p + 2] = 92;
                } else {
                  liquidData[p] = 112; liquidData[p + 1] = 238 + (t >> 5); liquidData[p + 2] = 88;
                }
                liquidData[p + 3] = edgeCham ? 200 : 240;
              } else if (el === OIL) {
                hasLiquid = true;
                if (topOpen && pxOilSurfCount < MAX_OIL_SURF) {
                  oilSurfX[pxOilSurfCount] = x;
                  oilSurfY[pxOilSurfCount] = y;
                  pxOilSurfCount++;
                }
                if (topOpen) {
                  liquidData[p] = 152; liquidData[p + 1] = 126; liquidData[p + 2] = 196;
                } else if (((x + y * 2 + animShift) & 7) === 0) {
                  liquidData[p] = 114; liquidData[p + 1] = 88; liquidData[p + 2] = 164;
                } else {
                  liquidData[p] = 88; liquidData[p + 1] = 64; liquidData[p + 2] = 134;
                }
                liquidData[p + 3] = edgeCham ? 200 : 244;
              }
              continue;
            }

            // Desktop 2x smooth cel-shaded path
            const sx0 = x << 1;
            const topChamfer = topEl !== el && topEl !== WALL && topEl < PIN_BASE;
            const botChamfer = botEl !== el && botEl !== WALL && botEl < PIN_BASE;
            const leftChamfer = leftEl !== el && leftEl !== WALL && leftEl < PIN_BASE;
            const rightChamfer = rightEl !== el && rightEl !== WALL && rightEl < PIN_BASE;

            const cTL = topChamfer && leftChamfer;
            const cTR = topChamfer && rightChamfer;
            const cBL = botChamfer && leftChamfer;
            const cBR = botChamfer && rightChamfer;

            if (el === SAND) {
              hasSolid = true;
              const deepSand = y > 2 && grid[i - GW * 2] === SAND;
              const depthR = deepSand ? -8 : 0;
              const depthG = deepSand ? -10 : 0;
              const depthB = deepSand ? -8 : 0;
              for (let dy = 0; dy < 2; dy++) {
                const sy = sy0 + dy;
                const rowOff = sy * PW;
                for (let dx = 0; dx < 2; dx++) {
                  const sx = sx0 + dx;
                  const grain = (((sx * 73 + sy * 139 + t * 17) & 15) - 8);
                  let r = 246 + depthR + (shade >> 1) + grain;
                  let g = 200 + depthG + (shade >> 1) + grain;
                  let b = 108 + depthB + (shade >> 2) + (grain >> 1);
                  if (topOpen && dy === 0) {
                    r += 10; g += 16; b += 22;
                  } else if ((botOpen && dy === 1) || (rightOpen && dx === 1)) {
                    r -= 16; g -= 16; b -= 12;
                  }
                  const cham = (dx === 0 && dy === 0 && cTL) || (dx === 1 && dy === 0 && cTR) ||
                               (dx === 0 && dy === 1 && cBL) || (dx === 1 && dy === 1 && cBR);
                  const p = (rowOff + sx) << 2;
                  solidData[p] = r; solidData[p + 1] = g; solidData[p + 2] = b; solidData[p + 3] = cham ? 160 : 255;
                }
              }
            } else if (el === GOLD) {
              hasSolid = true;
              const flash = ((i * 7 + animShift) % 19) === 0;
              if (topOpen && ((x + y + tick) % 37 === 0)) { goldSparkX = x; goldSparkY = y; }
              for (let dy = 0; dy < 2; dy++) {
                const sy = sy0 + dy;
                const rowOff = sy * PW;
                for (let dx = 0; dx < 2; dx++) {
                  const sx = sx0 + dx;
                  let r = 255, g = 222 + (t >> 4), b = 68;
                  if (flash || (dx === 0 && dy === 0)) {
                    r = 255; g = 250; b = 186;
                  } else if (dx === 1 && dy === 1) {
                    r = 224; g = 164; b = 28;
                  } else if (topOpen && dy === 0) {
                    g = 240; b = 124;
                  }
                  const cham = (dx === 0 && dy === 0 && cTL) || (dx === 1 && dy === 0 && cTR) ||
                               (dx === 0 && dy === 1 && cBL) || (dx === 1 && dy === 1 && cBR);
                  const p = (rowOff + sx) << 2;
                  solidData[p] = r; solidData[p + 1] = g; solidData[p + 2] = b; solidData[p + 3] = cham ? 168 : 255;
                }
              }
            } else if (el === STONE || el === BOULDER) {
              hasSolid = true;
              const cw = coolWave[i];
              const ember = cw > 0 ? Math.min(1, cw / 24) : 0;
              for (let dy = 0; dy < 2; dy++) {
                const sy = sy0 + dy;
                const rowOff = sy * PW;
                for (let dx = 0; dx < 2; dx++) {
                  const sx = sx0 + dx;
                  const crack = ((sx * 13 + sy * 29 + t) % 7 === 0) ? -10 : (((sx + sy) & 1) ? 4 : -3);
                  let r = 142 + (t >> 4) + (shade >> 1) + crack;
                  let g = 160 + (t >> 4) + (shade >> 1) + crack;
                  let b = 178 + (t >> 4) + (shade >> 1) + crack;
                  if (topOpen && dy === 0) { r += 16; g += 16; b += 18; }
                  if (ember > 0 && (((sx ^ sy) + animShift) % 3 === 0 || cw > 18)) {
                    r = Math.round(r + (255 - r) * ember * 0.85);
                    g = Math.round(g + (162 - g) * ember * 0.65);
                    b = Math.round(b * (1 - ember * 0.72));
                  }
                  const cham = (dx === 0 && dy === 0 && cTL) || (dx === 1 && dy === 0 && cTR) ||
                               (dx === 0 && dy === 1 && cBL) || (dx === 1 && dy === 1 && cBR);
                  const p = (rowOff + sx) << 2;
                  solidData[p] = r; solidData[p + 1] = g; solidData[p + 2] = b; solidData[p + 3] = cham ? 156 : 255;
                }
              }
            } else if (el === WOOD) {
              hasSolid = true;
              const hotTouch = (topEl === FIRE || topEl === LAVA || botEl === FIRE || botEl === LAVA ||
                                leftEl === FIRE || leftEl === LAVA || rightEl === FIRE || rightEl === LAVA);
              for (let dy = 0; dy < 2; dy++) {
                const sy = sy0 + dy;
                const rowOff = sy * PW;
                const seam = sy % 6 === 5;
                const lip = sy % 6 === 0;
                for (let dx = 0; dx < 2; dx++) {
                  const sx = sx0 + dx;
                  const grain = ((sx + ((sy >> 1) & 1) * 3) % 5 === 0) ? 6 : -3;
                  const nail = (sy % 6 === 2) && (sx % 12 === 1);
                  let r, g, b;
                  if (hotTouch) {
                    const emberEdge = (topEl === FIRE || topEl === LAVA) && dy === 0 ||
                                      (leftEl === FIRE || leftEl === LAVA) && dx === 0 ||
                                      (rightEl === FIRE || rightEl === LAVA) && dx === 1;
                    if (emberEdge && ((sx + sy + animShift) & 1)) {
                      r = 255; g = 142; b = 44;
                    } else {
                      r = 74; g = 42; b = 32;
                    }
                  } else if (nail) {
                    r = 86; g = 74; b = 68;
                  } else {
                    r = (seam ? 148 : (lip ? 214 : 196)) + (shade >> 1) + grain;
                    g = (seam ? 92 : (lip ? 150 : 132)) + (shade >> 1) + (grain >> 1);
                    b = (seam ? 48 : (lip ? 88 : 72)) + (shade >> 2);
                  }
                  const p = (rowOff + sx) << 2;
                  solidData[p] = r; solidData[p + 1] = g; solidData[p + 2] = b; solidData[p + 3] = 255;
                }
              }
            } else if (el === PLANT) {
              hasSolid = true;
              const hasBud = ((x * 13 + y * 7) % 29 === 0) && topOpen;
              const budYellow = ((x + y) & 1) === 0;
              for (let dy = 0; dy < 2; dy++) {
                const sy = sy0 + dy;
                const rowOff = sy * PW;
                for (let dx = 0; dx < 2; dx++) {
                  const sx = sx0 + dx;
                  let r, g, b;
                  if (hasBud && dx === 0 && dy === 0) {
                    r = budYellow ? 253 : 251;
                    g = budYellow ? 224 : 113;
                    b = budYellow ? 71 : 133;
                  } else if (botOpen && dy === 1) {
                    r = 28; g = 124; b = 64;
                  } else if ((dx === 0 && dy === 0) || topOpen) {
                    r = 96 + (t >> 4); g = 226 + (t >> 4); b = 118 + (t >> 4);
                  } else {
                    r = 46 + (t >> 4); g = 172 + (t >> 4); b = 86;
                  }
                  const cham = (dx === 0 && dy === 0 && cTL) || (dx === 1 && dy === 0 && cTR) ||
                               (dx === 0 && dy === 1 && cBL) || (dx === 1 && dy === 1 && cBR);
                  const p = (rowOff + sx) << 2;
                  solidData[p] = r; solidData[p + 1] = g; solidData[p + 2] = b; solidData[p + 3] = cham ? 154 : 255;
                }
              }
            } else if (el === WATER) {
              hasLiquid = true;
              const d2 = y > 1 && grid[i - GW * 2] === WATER;
              const d5 = y > 4 && grid[i - GW * 5] === WATER;
              if (topOpen && botOpen) {
                if (pxWaterDropsCount < MAX_WATER_DROPS) {
                  waterDropsX[pxWaterDropsCount] = x;
                  waterDropsY[pxWaterDropsCount] = y;
                  pxWaterDropsCount++;
                }
              } else if (topOpen && pxWaterSurfCount < MAX_WATER_SURF) {
                waterSurfX[pxWaterSurfCount] = x;
                waterSurfY[pxWaterSurfCount] = y;
                pxWaterSurfCount++;
              }
              for (let dy = 0; dy < 2; dy++) {
                const sy = sy0 + dy;
                const rowOff = sy * PW;
                for (let dx = 0; dx < 2; dx++) {
                  const sx = sx0 + dx;
                  const caustic = ((sx * 2 + sy + animShift) % 11) === 0;
                  let r, g, b;
                  if (topOpen && dy === 0) {
                    r = 206; g = 248; b = 255;
                  } else if (!d2) {
                    r = 78 + (caustic ? 26 : 0);
                    g = 212 + (t >> 5) + (caustic ? 24 : 0);
                    b = 255;
                  } else if (!d5) {
                    r = 48 + (caustic ? 22 : 0);
                    g = 186 + (t >> 5) + (caustic ? 22 : 0);
                    b = 252;
                  } else {
                    r = 36 + (caustic ? 18 : 0);
                    g = 166 + (t >> 5) + (caustic ? 18 : 0);
                    b = 244;
                  }
                  const cham = (dx === 0 && dy === 0 && cTL) || (dx === 1 && dy === 0 && cTR) ||
                               (dx === 0 && dy === 1 && cBL) || (dx === 1 && dy === 1 && cBR);
                  const p = (rowOff + sx) << 2;
                  liquidData[p] = r; liquidData[p + 1] = g; liquidData[p + 2] = b; liquidData[p + 3] = cham ? 136 : 236;
                }
              }
            } else if (el === LAVA) {
              hasLiquid = true;
              pxLavaSumX += x; pxLavaSumY += y; pxLavaCount++;
              if (topOpen) {
                if (pxLavaSurfCount < MAX_LAVA_SURF) {
                  lavaSurfX[pxLavaSurfCount] = x;
                  lavaSurfY[pxLavaSurfCount] = y;
                  pxLavaSurfCount++;
                }
                if ((x + tick) % 19 === 0) { lavaEmberX = x; lavaEmberY = y; }
              }
              for (let dy = 0; dy < 2; dy++) {
                const sy = sy0 + dy;
                const rowOff = sy * PW;
                for (let dx = 0; dx < 2; dx++) {
                  const sx = sx0 + dx;
                  const vein = ((sx * 3 + sy * 2 + animShift) % 9) === 0;
                  let r = 255, g = 118 + (t >> 3), b = 34;
                  if (topOpen && dy === 0) {
                    g = 234; b = 96;
                  } else if (vein) {
                    g = 198; b = 68;
                  } else if ((leftOpen && dx === 0) || (rightOpen && dx === 1) || (botOpen && dy === 1)) {
                    r = 238; g = 74; b = 26;
                  }
                  const cham = (dx === 0 && dy === 0 && cTL) || (dx === 1 && dy === 0 && cTR) ||
                               (dx === 0 && dy === 1 && cBL) || (dx === 1 && dy === 1 && cBR);
                  const p = (rowOff + sx) << 2;
                  liquidData[p] = r; liquidData[p + 1] = g; liquidData[p + 2] = b; liquidData[p + 3] = cham ? 148 : 255;
                }
              }
            } else if (el === ACID) {
              hasLiquid = true;
              pxAcidSumX += x; pxAcidSumY += y; pxAcidCount++;
              if (topOpen) {
                if (pxAcidSurfCount < MAX_ACID_SURF) {
                  acidSurfX[pxAcidSurfCount] = x;
                  acidSurfY[pxAcidSurfCount] = y;
                  pxAcidSurfCount++;
                }
                if ((x + tick) % 23 === 0) { acidBubX = x; acidBubY = y; }
              }
              const d2 = y > 1 && grid[i - GW * 2] === ACID;
              for (let dy = 0; dy < 2; dy++) {
                const sy = sy0 + dy;
                const rowOff = sy * PW;
                for (let dx = 0; dx < 2; dx++) {
                  const sx = sx0 + dx;
                  const bub = ((sx * 5 + sy * 3 - fastShift) & 15) === 0;
                  let r, g, b;
                  if ((topOpen && dy === 0) || bub) {
                    r = 214; g = 255; b = 128;
                  } else if (!d2) {
                    r = 142; g = 250; b = 92;
                  } else {
                    r = 112; g = 238 + (t >> 5); b = 88;
                  }
                  const cham = (dx === 0 && dy === 0 && cTL) || (dx === 1 && dy === 0 && cTR) ||
                               (dx === 0 && dy === 1 && cBL) || (dx === 1 && dy === 1 && cBR);
                  const p = (rowOff + sx) << 2;
                  liquidData[p] = r; liquidData[p + 1] = g; liquidData[p + 2] = b; liquidData[p + 3] = cham ? 136 : 240;
                }
              }
            } else if (el === OIL) {
              hasLiquid = true;
              if (topOpen && pxOilSurfCount < MAX_OIL_SURF) {
                oilSurfX[pxOilSurfCount] = x;
                oilSurfY[pxOilSurfCount] = y;
                pxOilSurfCount++;
              }
              for (let dy = 0; dy < 2; dy++) {
                const sy = sy0 + dy;
                const rowOff = sy * PW;
                for (let dx = 0; dx < 2; dx++) {
                  const sx = sx0 + dx;
                  const irid = ((sx + sy * 2 + animShift) % 9) === 0;
                  let r = 88, g = 64, b = 134;
                  if (topOpen && dy === 0) {
                    r = 152; g = 126; b = 196;
                  } else if (irid) {
                    r = 114; g = 88; b = 164;
                  }
                  const cham = (dx === 0 && dy === 0 && cTL) || (dx === 1 && dy === 0 && cTR) ||
                               (dx === 0 && dy === 1 && cBL) || (dx === 1 && dy === 1 && cBR);
                  const p = (rowOff + sx) << 2;
                  liquidData[p] = r; liquidData[p + 1] = g; liquidData[p + 2] = b; liquidData[p + 3] = cham ? 140 : 244;
                }
              }
            }
          }
        }

        const hasCur = curMaxY >= curMinY;
        const hasPrev = prevDynMaxY >= prevDynMinY;
        if (hasCur || hasPrev) {
          const upMinY = Math.max(0, hasCur && hasPrev ? Math.min(prevDynMinY, curMinY) : (hasCur ? curMinY : prevDynMinY));
          const upMaxY = Math.min(GH - 1, hasCur && hasPrev ? Math.max(prevDynMaxY, curMaxY) : (hasCur ? curMaxY : prevDynMaxY));
          const dirtyRows = upMaxY - upMinY + 1;
          if (dirtyRows > 0) {
            if (hasSolid || hadSolid) {
              solidCtx.putImageData(solidImg, 0, 0, 0, upMinY * PX_SCALE, PW, dirtyRows * PX_SCALE);
            }
            if (hasLiquid || hadLiquid) {
              liquidCtx.putImageData(liquidImg, 0, 0, 0, upMinY * PX_SCALE, PW, dirtyRows * PX_SCALE);
            }
            if (hasShadow || hadShadow) {
              pxShadowCtx.putImageData(pxShadowImg, 0, 0, 0, upMinY, GW, dirtyRows);
            }
          }
        }
        if (hasCur) {
          prevDynMinY = curMinY;
          prevDynMaxY = curMaxY;
        } else {
          prevDynMinY = 0;
          prevDynMaxY = -1;
        }
        hadSolid = hasSolid;
        hadLiquid = hasLiquid;
        hadShadow = hasShadow;
        gridDirty = false;
        lastPixelBufTick = tick;

        // Ambient physics micro-particles (capped cleanly)
        if (sparkles.length < 70) {
          if (lavaEmberX >= 0 && Math.random() < 0.25) {
            sparkles.push({
              x: lavaEmberX * CELL, y: lavaEmberY * CELL,
              vx: (Math.random() - 0.5) * 0.9, vy: -0.9 - Math.random() * 0.8,
              life: 24, maxLife: 24, size: 2.5, col: '#fde047', shape: 'ember',
            });
          }
          if (acidBubX >= 0 && Math.random() < 0.22) {
            sparkles.push({
              x: acidBubX * CELL, y: acidBubY * CELL,
              vx: (Math.random() - 0.5) * 0.5, vy: -0.7 - Math.random() * 0.5,
              life: 22, maxLife: 22, size: 2.8, col: '#86efac', shape: 'bubble',
            });
          }
          if (goldSparkX >= 0 && Math.random() < 0.18) {
            sparkles.push({
              x: goldSparkX * CELL, y: (goldSparkY - 1) * CELL,
              vx: 0, vy: -0.3,
              life: 20, maxLife: 20, size: 4, col: '#fef08a', shape: 'star',
            });
          }
        }
      }

      // Pass 1: Dynamic volumetric light bounce on back wall using pre-rendered sprites
      if (pxLavaCount > 4) {
        const lx = (pxLavaSumX / pxLavaCount) * CELL;
        const ly = (pxLavaSumY / pxLavaCount) * CELL;
        const pulse = 98 + Math.sin(tick * 0.18) * 11;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(lavaGlowSprite, lx - pulse, ly - pulse, pulse * 2, pulse * 2);
        ctx.restore();
      }
      if (pxAcidCount > 4) {
        const ax = (pxAcidSumX / pxAcidCount) * CELL;
        const ay = (pxAcidSumY / pxAcidCount) * CELL;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(acidGlowSprite, ax - 92, ay - 92, 184, 184);
        ctx.restore();
      }

      // Pass 2: Softly feathered drop shadow
      ctx.save();
      if (hadShadow) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(pxShadowCanvas, 5, 6, CW, CH);
      }

      // Pass 3: Crisp 2x micro-textured solid & granular materials
      if (hadSolid) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(solidCanvas, 0, 0, CW, CH);
      }

      // Pass 4: Silky smoothed liquids
      if (hadLiquid) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(liquidCanvas, 0, 0, CW, CH);
      }
      ctx.restore();

      // Pass 5: Batched high-res vector fluid surface accents
      if (pxWaterSurfCount > 0 || pxWaterDropsCount > 0) {
        if (pxWaterSurfCount > 0) {
          ctx.fillStyle = 'rgba(224, 249, 255, 0.85)';
          ctx.beginPath();
          for (let k = 0; k < pxWaterSurfCount; k++) {
            const wx = waterSurfX[k] * CELL + 2;
            const wy = waterSurfY[k] * CELL + 0.8 + Math.sin(tick * 0.16 + wx * 0.15) * 0.7;
            ctx.moveTo(wx + 3.2, wy);
            ctx.ellipse(wx, wy, 3.2, 1.15, 0, 0, Math.PI * 2);
          }
          ctx.fill();
        }
        if (pxWaterDropsCount > 0) {
          ctx.fillStyle = 'rgba(125, 211, 252, 0.88)';
          ctx.beginPath();
          for (let k = 0; k < pxWaterDropsCount; k++) {
            const wx = waterDropsX[k] * CELL + 2;
            const wy = waterDropsY[k] * CELL + 2;
            ctx.moveTo(wx + 1.6, wy);
            ctx.ellipse(wx, wy, 1.6, 2.5, 0, 0, Math.PI * 2);
          }
          ctx.fill();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.beginPath();
          for (let k = 0; k < pxWaterDropsCount; k++) {
            const wx = waterDropsX[k] * CELL + 1.5;
            const wy = waterDropsY[k] * CELL + 1.2;
            ctx.moveTo(wx + 0.65, wy);
            ctx.arc(wx, wy, 0.65, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      }

      if (pxLavaSurfCount > 0) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.86)';
        ctx.beginPath();
        for (let k = 0; k < pxLavaSurfCount; k++) {
          const lx = lavaSurfX[k] * CELL + 2;
          const ly = lavaSurfY[k] * CELL + 0.8;
          ctx.moveTo(lx + 3.0, ly);
          ctx.ellipse(lx, ly, 3.0, 1.1, 0, 0, Math.PI * 2);
        }
        ctx.fill();

        ctx.fillStyle = 'rgba(254, 249, 195, 0.9)';
        ctx.beginPath();
        let hasBubble = false;
        for (let k = 0; k < pxLavaSurfCount; k++) {
          if (((lavaSurfX[k] + tick) % 7) === 0) {
            const lx = lavaSurfX[k] * CELL + 2;
            const ly = lavaSurfY[k] * CELL + 0.3;
            const br = 2.0 + Math.sin(tick * 0.25 + k) * 0.9;
            ctx.moveTo(lx - br, ly);
            ctx.arc(lx, ly, br, Math.PI, 0);
            hasBubble = true;
          }
        }
        if (hasBubble) ctx.fill();
      }

      if (pxAcidSurfCount > 0) {
        ctx.fillStyle = 'rgba(217, 249, 157, 0.82)';
        ctx.beginPath();
        for (let k = 0; k < pxAcidSurfCount; k++) {
          const ax = acidSurfX[k] * CELL + 2;
          const ay = acidSurfY[k] * CELL + 0.8;
          ctx.moveTo(ax + 2.8, ay);
          ctx.ellipse(ax, ay, 2.8, 1.0, 0, 0, Math.PI * 2);
        }
        ctx.fill();

        ctx.fillStyle = 'rgba(163, 230, 53, 0.92)';
        ctx.beginPath();
        let hasAcidBub = false;
        for (let k = 0; k < pxAcidSurfCount; k++) {
          if (((acidSurfX[k] * 3 + tick) % 6) === 0) {
            const ax = acidSurfX[k] * CELL + 2;
            const ay = acidSurfY[k] * CELL + 0.2;
            const br = 1.9 + Math.sin(tick * 0.3 + k) * 0.8;
            ctx.moveTo(ax - br, ay);
            ctx.arc(ax, ay, br, Math.PI, 0);
            hasAcidBub = true;
          }
        }
        if (hasAcidBub) {
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          for (let k = 0; k < pxAcidSurfCount; k++) {
            if (((acidSurfX[k] * 3 + tick) % 6) === 0) {
              const ax = acidSurfX[k] * CELL + 1.4;
              const br = 1.9 + Math.sin(tick * 0.3 + k) * 0.8;
              const ay = acidSurfY[k] * CELL + 0.2 - br * 0.55;
              ctx.moveTo(ax + 0.6, ay);
              ctx.arc(ax, ay, 0.6, 0, Math.PI * 2);
            }
          }
          ctx.fill();
        }
      }

      if (pxOilSurfCount > 0) {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.56)';
        ctx.beginPath();
        for (let k = 0; k < pxOilSurfCount; k += 2) {
          const ox = oilSurfX[k] * CELL + 2;
          const oy = oilSurfY[k] * CELL + 0.8;
          ctx.moveTo(ox + 3.1, oy);
          ctx.ellipse(ox, oy, 3.1, 0.9, 0, 0, Math.PI * 2);
        }
        ctx.fill();

        if (pxOilSurfCount > 1) {
          ctx.fillStyle = 'rgba(192, 132, 252, 0.68)';
          ctx.beginPath();
          for (let k = 1; k < pxOilSurfCount; k += 2) {
            const ox = oilSurfX[k] * CELL + 2;
            const oy = oilSurfY[k] * CELL + 0.8;
            ctx.moveTo(ox + 3.1, oy);
            ctx.ellipse(ox, oy, 3.1, 0.9, 0, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      }

      // Pass 6: Billowing soft volumetric steam puffs (capped with stride)
      if (pxSteamCount > 0) {
        const sStep = pxSteamCount > 90 ? Math.ceil(pxSteamCount / 90) : 1;
        const sBoost = sStep > 1 ? 1.15 : 1;
        ctx.save();
        for (let k = 0; k < pxSteamCount; k += sStep) {
          const lf = steamLife[k];
          const alpha = Math.min(0.72, lf / 48);
          const sz = (11 + (62 - Math.min(62, lf)) * 0.16) * sBoost;
          const sx = steamX[k] * CELL + 2 + Math.sin(tick * 0.09 + k) * 1.5;
          const sy = steamY[k] * CELL + 2;
          ctx.globalAlpha = alpha;
          ctx.drawImage(steamPuffSprite, sx - sz / 2, sy - sz / 2, sz, sz);
        }
        ctx.restore();
      }

      // Pass 7: Luminous roaring fire (additive glow plumes + crisp golden flame tongues, capped with stride)
      if (pxFireCount > 0) {
        const fStep = pxFireCount > 100 ? Math.ceil(pxFireCount / 100) : 1;
        const fBoost = fStep > 1 ? 1.15 : 1;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < pxFireCount; k += fStep) {
          const lf = fireLife[k];
          const flick = 0.82 + 0.24 * Math.sin(tick * 0.35 + k * 1.7);
          const sway = Math.sin(tick * 0.24 + fireY[k] * 0.5 + k) * 1.8;
          const fx = fireX[k] * CELL + 2 + sway;
          const fy = fireY[k] * CELL + 2;
          const w = (10 + Math.min(6, lf * 0.14)) * flick * fBoost;
          const h = w * 1.45;
          ctx.globalAlpha = Math.min(0.95, 0.45 + lf * 0.02);
          ctx.drawImage(fireOuterSprite, fx - w / 2, fy - h * 0.65, w, h);
        }
        ctx.restore();

        ctx.save();
        for (let k = 0; k < pxFireCount; k += fStep) {
          const lf = fireLife[k];
          const sway = Math.sin(tick * 0.24 + fireY[k] * 0.5 + k) * 1.5;
          const fx = fireX[k] * CELL + 2 + sway;
          const fy = fireY[k] * CELL + 2;
          const cw = (6.5 + Math.min(3.5, lf * 0.09)) * fBoost;
          ctx.globalAlpha = Math.min(0.95, 0.5 + lf * 0.018);
          ctx.drawImage(fireCoreSprite, fx - cw / 2, fy - cw * 0.72, cw, cw * 1.25);

          if (lf > 16 && ((k + (tick >> 1)) % 3 === 0)) {
            ctx.fillStyle = lf > 28 ? 'rgba(255, 251, 210, 0.92)' : 'rgba(253, 224, 71, 0.82)';
            ctx.beginPath();
            ctx.moveTo(fx - 2.4, fy + 1.5);
            ctx.quadraticCurveTo(fx + sway * 0.5, fy - 7.5, fx + 0.4, fy - 9.5);
            ctx.quadraticCurveTo(fx + 2.6, fy - 4, fx + 2.4, fy + 1.5);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }

    function drawWallExtrusions(x, y, w, h, T) {
      ctx.save();
      ctx.fillStyle = 'rgba(30, 48, 62, 0.15)';
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 3.5, w, h, Math.min(5, w / 2, h / 2));
      ctx.fill();
      ctx.restore();
    }

    function drawWallFrontFace(x, y, w, h, T) {
      ctx.save();
      const rad = Math.min(5, w / 2, h / 2);
      const wg = ctx.createLinearGradient(x, y, x, y + h);
      wg.addColorStop(0, T.wallTop);
      wg.addColorStop(0.5, T.wallMid);
      wg.addColorStop(1, T.wallBot);
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, rad);
      ctx.fill();

      // Subtle clipped top-left sheen & bottom rim (clean matte cel-shaded finish)
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, rad);
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.fillRect(x, y, w, 2.5);
      ctx.fillRect(x, y, 2, h);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.11)';
      ctx.fillRect(x, y + h - 2.5, w, 2.5);
      ctx.restore();

      ctx.strokeStyle = T.wallOutline || '#334e63';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, rad);
      ctx.stroke();
      ctx.restore();
    }

    function drawVectorWallsAndSpikes(T) {
      // 2-Pass Walls: soft rounded shadows first, then cel-shaded rounded beams
      for (const r of currentLevel.rects) {
        if (r.element === 'wall') {
          drawWallExtrusions(r.x * CELL, r.y * CELL, r.w * CELL, r.h * CELL, T);
        }
      }
      for (const r of currentLevel.rects) {
        if (r.element === 'wall') {
          drawWallFrontFace(r.x * CELL, r.y * CELL, r.w * CELL, r.h * CELL, T);
        } else if (r.element === 'spikes') {
          const sx = r.x * CELL, sy = r.y * CELL, sw = r.w * CELL, sh = r.h * CELL;
          const bg = ctx.createLinearGradient(sx, sy + sh - 7, sx, sy + sh);
          bg.addColorStop(0, '#cbd5e1');
          bg.addColorStop(0.55, '#94a3b8');
          bg.addColorStop(1, '#64748b');
          ctx.fillStyle = bg;
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(sx, sy + sh - 7, sw, 7, 3);
          ctx.fill();
          ctx.stroke();

          const count = Math.max(3, Math.floor(sw / 10));
          const step = sw / count;
          for (let k = 0; k < count; k++) {
            const bx = sx + k * step;
            const mid = bx + step / 2;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.moveTo(bx + 1, sy + sh - 7); ctx.lineTo(mid, sy + 1); ctx.lineTo(mid, sy + sh - 7); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath(); ctx.moveTo(mid, sy + 1); ctx.lineTo(bx + step - 1, sy + sh - 7); ctx.lineTo(mid, sy + sh - 7); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#fb7185';
            ctx.beginPath();
            ctx.moveTo(mid, sy + 1);
            ctx.lineTo(mid - 2.3, sy + 5.8);
            ctx.lineTo(mid + 2.3, sy + 5.8);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.moveTo(bx + 1, sy + sh - 7); ctx.lineTo(mid, sy + 1); ctx.lineTo(bx + step - 1, sy + sh - 7); ctx.stroke();
          }
        }
      }
    }

    function drawExitDoorStaticSurround() {
      if (currentLevel.winGoal === 'collect_gold') return;
      const dx = currentLevel.exit.x * CELL;
      const dy = currentLevel.exit.y * CELL;
      const dw = 30, dh = 48;
      const x = dx - dw / 2, y = dy - dh;

      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#3b2416';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.roundRect(x - 6, y - 6, dw + 12, dh + 6, [17, 17, 0, 0]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.roundRect(dx - 5, y - 8, 10, 7, 2);
      ctx.fill();
      ctx.stroke();

      const portalG = ctx.createLinearGradient(x, y, x, y + dh);
      portalG.addColorStop(0, '#fef9c3');
      portalG.addColorStop(0.6, '#fde047');
      portalG.addColorStop(1, '#f59e0b');
      ctx.fillStyle = portalG;
      ctx.beginPath();
      ctx.roundRect(x, y, dw, dh, [12, 12, 0, 0]);
      ctx.fill();
    }

    function drawVectorExitDoor() {
      if (currentLevel.winGoal === 'collect_gold') return;
      const dx = currentLevel.exit.x * CELL;
      const dy = currentLevel.exit.y * CELL;
      const dw = 30, dh = 48;
      const x = dx - dw / 2, y = dy - dh;

      // Animated threshold glow (pre-rendered sprite)
      const pulse = 0.5 + 0.5 * Math.sin(tick * 0.08);
      if (doorOpenAnim > 0.1) {
        ctx.drawImage(exitGlowOpenSprite, dx - 38, dy - 12);
      } else {
        ctx.save();
        ctx.globalAlpha = 0.65 + pulse * 0.35;
        ctx.drawImage(exitGlowClosedSprite, dx - 38, dy - 12);
        ctx.restore();
      }

      // Flanking mini wall lanterns (pre-rendered sprite)
      for (const side of [-1, 1]) {
        const lx = dx + side * (dw / 2 + 8), ly = y + 14;
        ctx.drawImage(lanternGlowSprite, lx - 11, ly - 11, 22, 22);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(lx, ly, 2.2, 0, Math.PI * 2); ctx.fill();
      }

      if (doorOpenAnim < 0.005) {
        ctx.drawImage(closedDoorLeafSprite, x - 2, y - 2);
        return;
      }

      // Swinging carved emerald-wood door leaf (perspectively narrows as doorOpenAnim -> 1)
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, dw, dh, [12, 12, 0, 0]);
      ctx.clip();

      const leafW = Math.max(4, dw * (1 - doorOpenAnim * 0.82));
      const dg = ctx.createLinearGradient(x, y, x + leafW, y + dh);
      dg.addColorStop(0, '#86efac');
      dg.addColorStop(0.45, '#34d399');
      dg.addColorStop(1, '#10b981');
      ctx.fillStyle = dg;
      ctx.strokeStyle = '#2a5248';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.roundRect(x, y, leafW, dh, [10, 10, 0, 0]);
      ctx.fill();
      ctx.stroke();

      if (leafW > 12) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x + 4, y + 8, leafW - 8, dh * 0.34);
        ctx.strokeRect(x + 4, y + dh * 0.52, leafW - 8, dh * 0.36);

        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(x, y + 11, Math.min(8, leafW * 0.35), 3);
        ctx.fillRect(x, y + dh - 13, Math.min(8, leafW * 0.35), 3);

        const kx = x + leafW - 6.5, ky = y + dh * 0.54;
        const kg = ctx.createRadialGradient(kx - 1, ky - 1, 0.5, kx, ky, 4);
        kg.addColorStop(0, '#fef9c3'); kg.addColorStop(0.6, '#facc15'); kg.addColorStop(1, '#b45309');
        ctx.fillStyle = kg;
        ctx.beginPath(); ctx.arc(kx, ky, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2a5248'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      ctx.restore();
    }

    function getPinCoords(pin) {
      const shift = pin.anim * pin.pullDist;
      const sx1 = (pin.x1 + pin.dirX * shift) * CELL;
      const sy1 = (pin.y1 + pin.dirY * shift) * CELL;
      const sx2 = (pin.x2 + pin.dirX * shift) * CELL;
      const sy2 = (pin.y2 + pin.dirY * shift) * CELL;
      const hx = (pin.dirX > 0 ? sx2 + 16 : (pin.dirX < 0 ? sx1 - 16 : (sx1 + sx2) / 2));
      const hy = (pin.dirY > 0 ? sy2 + 16 : (pin.dirY < 0 ? sy1 - 16 : (sy1 + sy2) / 2));
      return { sx1, sy1, sx2, sy2, hx, hy };
    }

    function drawVectorPin(pin) {
      const { sx1, sy1, sx2, sy2, hx, hy } = getPinCoords(pin);
      const isBrass = pin.style === 'brass';
      const isDragging = dragState && dragState.pinIndex === pin.index;
      const isVert = pin.dirY !== 0;
      const pinOutline = isBrass ? '#854d0e' : '#3b5973';

      // Hint pulse + bouncing directional pull-arrow
      if (hintPulseFrames > 0 && pin.hintOrder === 1 && !pin.open) {
        const pr = 19 + Math.sin(tick * 0.25) * 5;
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(hx, hy, pr, 0, Math.PI * 2); ctx.stroke();

        const hop = Math.abs(Math.sin(tick * 0.2)) * 8;
        const ax = hx + pin.dirX * (22 + hop);
        const ay = hy + pin.dirY * (22 + hop);
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(Math.atan2(pin.dirY, pin.dirX));
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(8, 0); ctx.lineTo(-3, -6); ctx.lineTo(-3, -2.5);
        ctx.lineTo(-10, -2.5); ctx.lineTo(-10, 2.5); ctx.lineTo(-3, 2.5); ctx.lineTo(-3, 6);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.lineCap = 'round';

      if (isDragging) {
        ctx.drawImage(pinDragGlowSprite, hx - 28, hy - 28);
      }

      // 1. Soft offset cast shadow
      ctx.strokeStyle = 'rgba(30, 48, 62, 0.16)';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(sx1 + 2, sy1 + 4); ctx.lineTo(sx2 + 2, sy2 + 4); ctx.stroke();
      ctx.lineWidth = 8.5;
      ctx.beginPath(); ctx.arc(hx + 2, hy + 4, 13, 0, Math.PI * 2); ctx.stroke();

      // 2. Clean glossy cylindrical shaft
      let shaftG = pin._shaftG;
      if (!shaftG || pin._sx1 !== sx1 || pin._sy1 !== sy1) {
        shaftG = isVert
          ? ctx.createLinearGradient(sx1 - 5.5, sy1, sx1 + 5.5, sy1)
          : ctx.createLinearGradient(sx1, sy1 - 5.5, sx1, sy1 + 5.5);
        if (isBrass) {
          shaftG.addColorStop(0, '#fffef2');
          shaftG.addColorStop(0.32, '#fde047');
          shaftG.addColorStop(0.78, '#f59e0b');
          shaftG.addColorStop(1, '#d97706');
        } else {
          shaftG.addColorStop(0, '#ffffff');
          shaftG.addColorStop(0.38, '#e6f2fb');
          shaftG.addColorStop(0.82, '#a8c7e4');
          shaftG.addColorStop(1, '#7ea8cf');
        }
        pin._sx1 = sx1;
        pin._sy1 = sy1;
        pin._shaftG = shaftG;
      }

      const neckX = hx - pin.dirX * 11;
      const neckY = hy - pin.dirY * 11;
      const tipX = (pin.dirX > 0 || pin.dirY > 0) ? sx1 : sx2;
      const tipY = (pin.dirX > 0 || pin.dirY > 0) ? sy1 : sy2;

      ctx.strokeStyle = pinOutline;
      ctx.lineWidth = 12.5;
      ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(neckX, neckY); ctx.stroke();

      ctx.strokeStyle = shaftG;
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(neckX, neckY); ctx.stroke();

      // Crisp white top specular highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.lineWidth = 2.2;
      const ox = isVert ? -2.2 : 0;
      const oy = isVert ? 0 : -2.2;
      ctx.beginPath(); ctx.moveTo(tipX + ox, tipY + oy); ctx.lineTo(neckX + ox, neckY + oy); ctx.stroke();

      // Smooth rounded cap at far tip
      ctx.fillStyle = isBrass ? '#fde047' : '#e6f2fb';
      ctx.strokeStyle = pinOutline;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(tipX, tipY, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // 3. Glossy Pull-Ring Handle
      ctx.drawImage(isBrass ? brassRingSprite : silverRingSprite, hx - 22, hy - 22);

      // Re-insertable glowing sky gem when open
      if (pin.open) {
        ctx.drawImage(openGemSprite, hx - 8, hy - 8);
      }
      ctx.restore();
    }

    function drawVectorCharacter(cx, feetY, kind, mood, facing) {
      const isHero = kind === 'hero';
      const customImg = isHero ? loadedImgs.hero : loadedImgs.enemy;
      const isWalking = isHero && status === 'escaping';
      const stride = isWalking ? Math.sin(tick * 0.38) : 0;
      const walkBob = isWalking ? Math.abs(stride) * -5.5 : 0;
      const happyHop = (mood === 'happy' && status === 'won') ? Math.abs(Math.sin(tick * 0.24)) * -10 : 0;
      const worryTremble = (isHero && dangerLevel > 0.35 && status === 'playing') ? Math.sin(tick * 0.9) * 1.1 : 0;
      const breathe = 1 + Math.sin(tick * 0.11) * 0.02;
      const ink = '#2b3a4a';

      // Soft ground contact shadow
      ctx.fillStyle = 'rgba(30, 48, 62, 0.22)';
      ctx.beginPath(); ctx.ellipse(cx + 1.5, feetY - 1, 14, 4, 0, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(cx + worryTremble, feetY + walkBob + happyHop);
      ctx.scale((facing || 1) / breathe, breathe);

      if (customImg) {
        const targetH = 54 * (assetsCfg.characterScale || 1);
        const ratio = customImg.width / (customImg.height || 1);
        const targetW = targetH * ratio;
        ctx.drawImage(customImg, -targetW / 2, -targetH, targetW, targetH);
        ctx.restore();
        return;
      }

      const isBurglar = !isHero;
      const legOffsetL = isWalking ? stride * 4.5 : 0;
      const legOffsetR = isWalking ? -stride * 4.5 : 0;
      const blinking = (tick % 160) > 154 && mood !== 'shocked';

      ctx.save();

      // 1. Legs + boots
      ctx.fillStyle = isBurglar ? burglarLegG : heroLegG;
      ctx.strokeStyle = ink; ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.roundRect(-7.5 + legOffsetL, -16, 6.2, 12.5, 2.5);
      ctx.roundRect(1.5 + legOffsetR, -16, 6.2, 12.5, 2.5);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = isBurglar ? '#334155' : '#854d0e';
      ctx.beginPath();
      ctx.roundRect(-9.5 + legOffsetL, -6, 9, 6, 2.6);
      ctx.roundRect(1 + legOffsetR, -6, 9, 6, 2.6);
      ctx.fill(); ctx.stroke();

      // 2. Back arm
      const up = mood === 'happy' || mood === 'shocked' || (isBurglar && status !== 'won' && mood === 'shocked');
      const armSwing = isWalking ? stride * 7 : 0;
      const drawArm = (ax, ay, bx, by, sleeveCol, handCol) => {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = ink; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        ctx.strokeStyle = sleeveCol; ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        ctx.fillStyle = handCol; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      };

      const handCol = '#fdba74';
      const sleeveCol = isBurglar ? '#475569' : '#22c55e';
      drawArm(-9, -30, -16, up ? -42 : (-19 - armSwing), sleeveCol, handCol);

      // 3. Torso (Warrior tunic + silver shoulder pauldrons + belt for Hero; striped sweater + loot sack for Burglar)
      ctx.fillStyle = isBurglar ? burglarBodyG : heroBodyG;
      ctx.strokeStyle = ink; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.roundRect(-11, -35.5, 22, 21.5, 7.5); ctx.fill(); ctx.stroke();

      if (isBurglar) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(-10, -30.5, 20, 3.4);
        ctx.fillRect(-10, -23.5, 20, 3.4);
        ctx.fillStyle = '#b45309'; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(-12, -20, 5.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d97706';
        ctx.beginPath(); ctx.moveTo(-14, -24); ctx.lineTo(-10, -24); ctx.lineTo(-12, -28); ctx.closePath(); ctx.fill();
      } else {
        // Warrior belt + gold buckle
        ctx.fillStyle = '#854d0e';
        ctx.fillRect(-10.2, -20.5, 20.4, 3.8);
        ctx.fillStyle = '#fde047'; ctx.strokeStyle = ink; ctx.lineWidth = 1.1;
        ctx.fillRect(-3, -21, 6, 4.8);
        ctx.strokeRect(-3, -21, 6, 4.8);
        // Silver warrior shoulder pauldrons
        ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = ink; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(-10, -32, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(10, -32, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Flowing warm-gold scarf around collar
        ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = ink; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(-9, -36, 18, 5, 2.5); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-6, -32);
        ctx.quadraticCurveTo(-13, -26, -11 + Math.sin(tick * 0.14) * 2, -20);
        ctx.lineTo(-6 + Math.sin(tick * 0.14) * 2, -21);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }

      drawArm(9, -30, 16, up ? -42 : (-19 + armSwing), sleeveCol, handCol);

      // 4. Spherical Head + Ear + Rosy Cheeks
      ctx.fillStyle = '#fdba74'; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(-11.5, -43.5, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = charHeadG; ctx.strokeStyle = ink; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.arc(0, -44, 12.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (!isBurglar) {
        ctx.fillStyle = 'rgba(251, 113, 133, 0.36)';
        ctx.beginPath(); ctx.ellipse(-6.5, -40.5, 2.6, 1.6, 0, 0, Math.PI * 2); ctx.ellipse(6.5, -40.5, 2.6, 1.6, 0, 0, Math.PI * 2); ctx.fill();
      }

      if (isBurglar) {
        ctx.fillStyle = burglarBeanieG; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, -47, 12.5, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.beginPath(); ctx.roundRect(-12.5, -49, 25, 4.5, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.roundRect(-10.5, -47.2, 21, 6, 3); ctx.fill();
      } else {
        ctx.fillStyle = heroHairG; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -48, 12.4, Math.PI * 1.04, -0.04);
        ctx.quadraticCurveTo(6, -50, 2, -55);
        ctx.quadraticCurveTo(-4, -51, -12, -48);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
        ctx.beginPath(); ctx.ellipse(-4, -54, 4.5, 1.8, -0.2, 0, Math.PI * 2); ctx.fill();
      }

      // 5. Expressive Eyes
      const ly = mood === 'worried' ? -1.2 : 0;
      if (isHero && status === 'lost') {
        ctx.strokeStyle = ink; ctx.lineWidth = 2;
        for (const ex of [-4.2, 4.2]) {
          ctx.beginPath();
          ctx.moveTo(ex - 2.3, -46.5); ctx.lineTo(ex + 2.3, -42.5);
          ctx.moveTo(ex + 2.3, -46.5); ctx.lineTo(ex - 2.3, -42.5);
          ctx.stroke();
        }
      } else if (blinking) {
        ctx.strokeStyle = ink; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-6.8, -44.5); ctx.lineTo(-1.6, -44.5);
        ctx.moveTo(1.6, -44.5); ctx.lineTo(6.8, -44.5);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = ink; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(-4.2, -44.5, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(4.2, -44.5, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isBurglar ? '#991b1b' : '#2563eb';
        ctx.beginPath(); ctx.arc(-3.6, -44.5 + ly, 2.0, 0, Math.PI * 2); ctx.arc(4.8, -44.5 + ly, 2.0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(-3.5, -44.5 + ly, 1.15, 0, Math.PI * 2); ctx.arc(4.9, -44.5 + ly, 1.15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-4.3, -45.4 + ly, 0.75, 0, Math.PI * 2); ctx.arc(4.1, -45.4 + ly, 0.75, 0, Math.PI * 2); ctx.fill();
      }

      // Expressive eyebrows
      ctx.strokeStyle = ink; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
      ctx.beginPath();
      if (isBurglar && mood !== 'shocked') {
        ctx.moveTo(-7, -49.5); ctx.lineTo(-1.8, -47.5);
        ctx.moveTo(7, -49.5); ctx.lineTo(1.8, -47.5);
      } else if (mood === 'worried' || mood === 'shocked') {
        ctx.moveTo(-7, -48); ctx.lineTo(-2, -50);
        ctx.moveTo(7, -48); ctx.lineTo(2, -50);
      } else {
        ctx.moveTo(-7, -49); ctx.lineTo(-2, -49.5);
        ctx.moveTo(7, -49); ctx.lineTo(2, -49.5);
      }
      ctx.stroke();

      // Mouth
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 1.7;
      ctx.beginPath();
      if (mood === 'shocked') {
        ctx.fillStyle = '#b91c1c';
        ctx.arc(0, -38.5, 3.3, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      } else if (mood === 'happy' || isBurglar) {
        ctx.arc(0, -39.5, 3.9, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
      } else {
        ctx.moveTo(-3, -39); ctx.quadraticCurveTo(0, -41.2, 3, -39);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    function draw() {
      const T = THEMES[currentLevel.theme] || THEMES.backyard;
      drawBackgroundLayer(T);

      if (staticStageDirty) rebuildStaticStage(T);

      ctx.save();
      const sx = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
      const sy = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
      ctx.translate(stageOffX + sx, stageOffY + sy);
      ctx.scale(stageScale, stageScale);

      ctx.drawImage(staticStageBackCanvas, -CACHE_PAD, -CACHE_PAD, CW + CACHE_PAD * 2, CH + CACHE_PAD * 2);
      drawAnimatedHouseDetails(T);
      drawVectorExitDoor();
      drawPixelPhysicsBuffer();
      ctx.drawImage(staticWallsCanvas, -CACHE_PAD, -CACHE_PAD, CW + CACHE_PAD * 2, CH + CACHE_PAD * 2);

      for (const en of enemies) {
        if (en.defeated) continue;
        drawVectorCharacter(en.curX * CELL, en.curY * CELL, 'enemy', en.fallen ? 'shocked' : 'happy', -1);
      }
      drawVectorCharacter(hero.x * CELL, hero.y * CELL, 'hero', hero.mood, hero.facing);

      // Expressive Hero Speech Bubble with curved pointer tail & pop-in scale (crisp offset shadow, zero shadowBlur)
      if (heroBubble) {
        const bx = hero.x * CELL, by = (hero.y - 18) * CELL;
        const popScale = Math.min(1, 0.4 + (heroBubble.age || 10) * 0.12);
        ctx.save();
        ctx.translate(bx, by - 10);
        ctx.scale(popScale, popScale);
        ctx.font = '900 11px system-ui, sans-serif';
        const tw = ctx.measureText(heroBubble.text).width + 16;
        ctx.fillStyle = 'rgba(30, 48, 62, 0.18)';
        ctx.beginPath();
        ctx.roundRect(-tw / 2, -9, tw, 22, 11);
        ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2b3a4a'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-tw / 2, -12, tw, 22, 11);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-4, 9); ctx.lineTo(0, 15); ctx.lineTo(5, 9);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-4, 10); ctx.lineTo(0, 15); ctx.lineTo(5, 10);
        ctx.stroke();
        ctx.fillStyle = '#2b3a4a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(heroBubble.text, 0, -1);
        ctx.restore();
      }

      for (const p of pins) drawVectorPin(p);

      // Expanding Dopamine Shockwave Rings
      for (const sw of shockwaves) {
        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // Rich Multi-Shape Particles (stars, circles, embers, bubbles, squares)
      for (const sp of sparkles) {
        ctx.save();
        const alpha = sp.maxLife ? Math.min(1, sp.life / (sp.maxLife * 0.45)) : 1;
        ctx.globalAlpha = alpha;
        const sz = sp.size || 4;
        if (sp.shape === 'star') {
          ctx.fillStyle = sp.col;
          drawFourPointStar(sp.x, sp.y, sz * 1.15, sz * 0.38);
        } else if (sp.shape === 'ember') {
          ctx.fillStyle = sp.col;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, sz * 0.55, 0, Math.PI * 2); ctx.fill();
        } else if (sp.shape === 'bubble') {
          ctx.strokeStyle = sp.col;
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, sz * 0.65, 0, Math.PI * 2); ctx.stroke();
        } else if (sp.shape === 'circle') {
          ctx.fillStyle = sp.col;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, sz * 0.55, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = sp.col;
          ctx.fillRect(sp.x - sz / 2, sp.y - sz / 2, sz, sz);
        }
        ctx.restore();
      }

      // Victory Confetti Ribbons
      for (const cf of confetti) {
        ctx.save();
        ctx.translate(cf.x, cf.y);
        ctx.rotate(cf.rot);
        ctx.fillStyle = cf.col;
        ctx.fillRect(-cf.w / 2, -cf.h / 2, cf.w, cf.h);
        ctx.restore();
      }

      // Floating Reaction & Combo Popups!
      for (const pp of popups) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, pp.life / 18);
        ctx.translate(pp.x, pp.y);
        ctx.scale(pp.scale, pp.scale);
        ctx.textAlign = 'center';
        ctx.font = '900 16px system-ui, sans-serif';
        ctx.lineWidth = 4.2; ctx.strokeStyle = '#2b3a4a';
        ctx.strokeText(pp.text, 0, 0);
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, 0, 0);
        if (pp.sub) {
          ctx.font = '800 11px system-ui, sans-serif';
          ctx.lineWidth = 3; ctx.strokeText(pp.sub, 0, 14);
          ctx.fillStyle = '#fef9c3'; ctx.fillText(pp.sub, 0, 14);
        }
        ctx.restore();
      }

      ctx.restore();

      // Full-screen impact/celebration flash + hardware-composited danger tension heartbeat rim
      if (flashAlpha > 0.01) {
        ctx.fillStyle = (status === 'lost' ? 'rgba(239, 68, 68, ' : 'rgba(255, 255, 255, ') + flashAlpha.toFixed(3) + ')';
        ctx.fillRect(0, 0, viewW, viewH);
      }
      let nextDangerOp = 0;
      if (flashAlpha <= 0.01 && dangerLevel > 0.2 && status === 'playing') {
        nextDangerOp = (0.5 + 0.5 * Math.sin(tick * 0.14)) * dangerLevel * 0.16;
      }
      if (Math.abs(nextDangerOp - lastDangerOp) >= 0.004 || (nextDangerOp === 0 && lastDangerOp !== 0)) {
        lastDangerOp = nextDangerOp;
        if (dangerEl) dangerEl.style.opacity = nextDangerOp === 0 ? '0' : nextDangerOp.toFixed(3);
      }
    }

    // Pointer Tap or Drag for Re-insertable Pins
    function toStage(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      return {
        x: (clientX - r.left - stageOffX) / stageScale,
        y: (clientY - r.top - stageOffY) / stageScale,
      };
    }

    function findPin(px, py) {
      let best = -1, bestD = 34;
      for (const pin of pins) {
        const { sx1, sy1, sx2, sy2, hx, hy } = getPinCoords(pin);
        const dh = Math.hypot(px - hx, py - hy);
        if (dh < bestD) { bestD = dh; best = pin.index; }
        const vx = sx2 - sx1, vy = sy2 - sy1, len2 = vx * vx + vy * vy || 1;
        const t = Math.max(0, Math.min(1, ((px - sx1) * vx + (py - sy1) * vy) / len2));
        const ds = Math.hypot(px - (sx1 + t * vx), py - (sy1 + t * vy));
        if (ds < 18 && ds < bestD) { bestD = ds; best = pin.index; }
      }
      return best;
    }

    canvas.addEventListener('pointerdown', (e) => {
      ensureAudio();
      const pt = toStage(e.clientX, e.clientY);
      const pi = findPin(pt.x, pt.y);
      if (pi !== -1) {
        canvas.setPointerCapture(e.pointerId);
        dragState = {
          pinIndex: pi,
          startX: pt.x,
          startY: pt.y,
          startAnim: pins[pi].anim,
          moved: false,
        };
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!dragState) return;
      const pt = toStage(e.clientX, e.clientY);
      const pin = pins[dragState.pinIndex];
      const dx = pt.x - dragState.startX;
      const dy = pt.y - dragState.startY;
      if (Math.hypot(dx, dy) > 6) dragState.moved = true;
      const proj = (dx * pin.dirX + dy * pin.dirY) / (pin.pullDist * CELL);
      pin.anim = Math.max(0, Math.min(1, dragState.startAnim + proj));
    });

    function finishDrag() {
      if (!dragState) return;
      const pin = pins[dragState.pinIndex];
      if (!dragState.moved) {
        togglePin(pin);
      } else {
        togglePin(pin, pin.anim > 0.45);
      }
      dragState = null;
    }
    canvas.addEventListener('pointerup', finishDrag);
    canvas.addEventListener('pointercancel', finishDrag);

    window.PIN_ESCAPE = {
      reset: () => loadLevel(currentLevel),
      loadLevel: (lvl) => loadLevel(lvl),
      updateAssets: (cfg) => applyAssets(cfg),
      setSound: (en) => { soundOn = !!en; },
      triggerHint: () => { hintPulseFrames = 140; },
    };

    window.addEventListener('message', (e) => {
      try {
        const msg = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (!msg || !msg.cmd) return;
        if (msg.cmd === 'reset') window.PIN_ESCAPE.reset();
        else if (msg.cmd === 'loadLevel') window.PIN_ESCAPE.loadLevel(msg.level);
        else if (msg.cmd === 'updateAssets') window.PIN_ESCAPE.updateAssets(msg.assets);
        else if (msg.cmd === 'setSound') window.PIN_ESCAPE.setSound(msg.enabled);
        else if (msg.cmd === 'hint') window.PIN_ESCAPE.triggerHint();
      } catch {}
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        accum = 0;
        lastTs = 0;
      }
    });

    loadLevel(currentLevel);
    function loop(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(50, Math.max(0, ts - lastTs));
      lastTs = ts;
      accum += dt;

      let steps = 0;
      let stepped = false;
      while (accum >= FIXED_DT && steps < 3) {
        tick++;
        stepPhysics();
        accum -= FIXED_DT;
        steps++;
        stepped = true;
      }
      if (steps >= 3 && accum > FIXED_DT) accum = 0;
      if (stepped || tick === 0) draw();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  </script>
</body>
</html>`;
}
