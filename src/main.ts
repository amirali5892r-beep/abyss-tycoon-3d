import * as THREE from 'three';
import { AudioManager } from './audio';
import { loadSave, persistSave, registerAutoSave, setTouchControls } from './platform';
import { PlayerController } from './player';
import { TycoonSimulation } from './simulation';
import { GameStateSnapshot, ScreenState, ToolId } from './types';
import { GameUI } from './ui';
import { QuarryWorld } from './world';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

// Three.js Renderer setup
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 240);
scene.add(camera);

const audio = new AudioManager();
const world = new QuarryWorld(scene);
const player = new PlayerController(camera, canvas, world.loader);

let screenState: ScreenState = 'title';
let paused = false;
let nearRegister = false;
let elapsed = 0;
let saveReady = false;
let startQueued = false;

let ui!: GameUI;

const sim = new TycoonSimulation(world, audio, {
  onCashPopup: (amount, fromAuto) => {
    ui?.spawnCashPopup(amount, fromAuto);
  },
  onPitCompleted: (tier, bonusCash) => {
    player.exitPointerLock();
    setTouchControls(false);
    ui?.showStageComplete(tier, bonusCash);
  },
  onStateChanged: () => {
    ui?.updateHud();
  },
});

function selectTool(tool: ToolId): void {
  sim.save.activeTool = tool;
  player.setTool(tool);
  audio.play('click', 0.05);
  ui.updateHud();
}

function cycleTool(delta: number): void {
  const order: ToolId[] = ['shovel', 'wheelbarrow', 'launcher'];
  const idx = order.indexOf(sim.save.activeTool);
  const next = order[(idx + delta + order.length) % order.length];
  selectTool(next);
}

function toggleLedger(force?: boolean): void {
  if (screenState !== 'playing') return;
  const next = force !== undefined ? force : !ui.ledgerOpen;
  ui.setLedgerOpen(next);
  if (next) {
    player.exitPointerLock();
    setTouchControls(false);
    audio.play('cash', 0.04);
  } else {
    setTouchControls(true, (dx, dy) => player.lookBy(dx, dy));
    audio.play('click', 0.04);
  }
  ui.updateHud();
}

function performDrop(): boolean {
  if (screenState !== 'playing' || ui.ledgerOpen || paused) return false;
  const dir = player.getForwardVector(new THREE.Vector3());
  const res = sim.triggerManualDrop(player.position, dir);
  if (res.fired) {
    player.triggerToolAnimation(Math.min(0.45, res.cooldown * 0.8));
    if (navigator.vibrate) navigator.vibrate(12);
    ui.updateHud();
  }
  return res.fired;
}

function startGame(): void {
  if (screenState === 'playing') return;
  if (!saveReady) {
    startQueued = true;
    return;
  }
  audio.unlock();
  audio.play('click');
  screenState = 'playing';
  ui.setPlaying(true);
  ui.updateHud();
  player.setTool(sim.save.activeTool);
  player.moveTo(0, 16.2, 0, -6.5, 0);
  player.requestPointerLock(canvas);
  setTouchControls(true, (dx, dy) => player.lookBy(dx, dy));
}

ui = new GameUI(sim, {
  onStart: startGame,
  onSelectTool: selectTool,
  onToggleLedger: toggleLedger,
  onToggleMute: () => {
    audio.unlock();
    const muted = audio.toggleMute();
    ui.setMutedState(muted);
  },
  onNextPitTier: () => {
    sim.advanceToNextPitTier();
    setTouchControls(true, (dx, dy) => player.lookBy(dx, dy));
    player.requestPointerLock(canvas);
  },
  onBuyAutomation: (id) => sim.buyAutomation(id),
  onBuyMaterial: (id) => sim.buyMaterial(id),
  onBuyToolUpgrade: (id) => sim.buyToolUpgrade(id),
  onBuyGearUpgrade: (id) => sim.buyGearUpgrade(id),
});

// Hydrate save data asynchronously without blocking title screen
loadSave().then((loaded) => {
  sim.applyLoadedSave(loaded);
  player.setTool(sim.save.activeTool);
  ui.updateHud();
  saveReady = true;
  if (startQueued) startGame();
}).catch(() => {
  // Keep the game playable even if both persistence providers fail.
  saveReady = true;
  if (startQueued) startGame();
});

registerAutoSave(() => sim.save);

// Input bindings for gameplay actions
window.addEventListener('keydown', (e) => {
  if (screenState === 'title') {
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      startGame();
    }
    return;
  }

  if (e.code === 'KeyE' || e.code === 'Tab') {
    e.preventDefault();
    toggleLedger();
    return;
  }
  if (e.code === 'Escape' && ui.ledgerOpen) {
    toggleLedger(false);
    return;
  }
  if (e.code === 'KeyM') {
    audio.unlock();
    ui.setMutedState(audio.toggleMute());
    return;
  }

  if (ui.ledgerOpen) return;

  if (e.code === 'Digit1') selectTool('shovel');
  else if (e.code === 'Digit2') selectTool('wheelbarrow');
  else if (e.code === 'Digit3') selectTool('launcher');
  else if (e.code === 'KeyQ') cycleTool(1);
  else if (e.code === 'Space') {
    e.preventDefault();
    performDrop();
  }
});

window.addEventListener('wheel', (e) => {
  if (screenState !== 'playing' || ui.ledgerOpen) return;
  cycleTool(e.deltaY > 0 ? 1 : -1);
});

canvas.addEventListener('pointerdown', (e) => {
  if (screenState !== 'playing' || ui.ledgerOpen) return;
  audio.unlock();
  if (e.button === 0) {
    if (!player.isPointerLocked && e.pointerType === 'mouse') {
      player.requestPointerLock(canvas);
    }
    // If clicking while directly facing the cash register, open ledger; otherwise drop!
    if (nearRegister && Math.hypot(player.position.x - world.deskPosition.x, player.position.z - world.deskPosition.z) < 4.2) {
      toggleLedger(true);
    } else {
      performDrop();
    }
  }
});

// Responsive resize & WebGL context recovery
function handleResize(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', handleResize);
handleResize();

canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  paused = true;
});
canvas.addEventListener('webglcontextrestored', () => {
  paused = false;
});

// Fixed-step simulation & state handle
const FIXED_DT = 1 / 60;
let hudSyncTimer = 0;

function getStateSnapshot(): GameStateSnapshot {
  return {
    screen: screenState,
    score: sim.save.totalEarned,
    cash: sim.save.cash,
    pitFill: Number(sim.save.pitFill.toFixed(1)),
    pitCapacity: sim.save.pitCapacity,
    fillPercent: Number(sim.getFillPercent().toFixed(2)),
    pitTier: sim.save.pitTier,
    itemsDropped: sim.save.itemsDropped,
    activeTool: sim.save.activeTool,
    weather: sim.weather,
    rainSlowdownPct: sim.getRainSlowdownPct(),
    ledgerOpen: ui.ledgerOpen,
    nearRegister,
    autoCashPerSec: Number(sim.getAutoCashPerSec().toFixed(2)),
    lives: 1,
    player: {
      x: Number(player.position.x.toFixed(2)),
      y: Number(player.position.y.toFixed(2)),
      z: Number(player.position.z.toFixed(2)),
      yaw: Number(player.yaw.toFixed(3)),
      pitch: Number(player.pitch.toFixed(3)),
    },
  };
}

function stepGame(dt: number): void {
  elapsed += dt;

  if (screenState === 'title') {
    // Scenic slow orbit around the sunlit pit rim behind the title screen
    const ang = elapsed * 0.14 + Math.PI * 0.45;
    camera.position.set(Math.cos(ang) * 20.5, 8.2, Math.sin(ang) * 20.5);
    camera.lookAt(0, -4.5, 0);
    world.update(dt, elapsed, sim.save.pitFill / Math.max(1, sim.save.pitCapacity), false);
    return;
  }

  const canControl = screenState === 'playing' && !ui.ledgerOpen && !sim.pitCompletedPending;
  player.update(dt, canControl, sim.weather === 'rain');

  // Hardware gamepad drop / ledger buttons
  if (canControl && navigator.getGamepads) {
    const pad = navigator.getGamepads()[0];
    if (pad && pad.buttons[0]?.pressed) {
      performDrop();
    }
  }

  sim.step(dt, !paused);
  world.update(
    dt,
    elapsed,
    sim.save.pitFill / Math.max(1, sim.save.pitCapacity),
    sim.weather === 'rain'
  );
  audio.update(dt);

  nearRegister = player.isLookingAtRegister(world.registerInteractMeshes, world.deskPosition);
  ui.setRegisterPromptVisible(nearRegister);

  hudSyncTimer += dt;
  if (hudSyncTimer >= 0.12) {
    hudSyncTimer = 0;
    ui.updateHud();
  }
}

// Expose typed window.game handle for deterministic testing & debugging
const gameHandle = {
  get state(): GameStateSnapshot {
    return getStateSnapshot();
  },
  sim(seconds: number): void {
    const steps = Math.max(1, Math.round(seconds / FIXED_DT));
    for (let i = 0; i < steps; i++) {
      stepGame(FIXED_DT);
    }
    ui.updateHud();
  },
  pause(): void {
    paused = true;
  },
  resume(): void {
    paused = false;
  },
  triggerRain(durationSec = 26): void {
    sim.triggerRain(durationSec);
    ui.updateHud();
  },
  clearWeather(): void {
    sim.clearWeather();
    ui.updateHud();
  },
  addCash(amount: number): void {
    sim.save.cash += amount;
    sim.save.totalEarned += amount;
    persistSave(sim.save);
    ui.updateHud();
  },
  openLedger(open: boolean): void {
    toggleLedger(open);
  },
  dropNow(): boolean {
    return performDrop();
  },
  moveToRegister(): void {
    player.moveTo(4.2, 17.5, world.deskPosition.x, 1.25, world.deskPosition.z);
  },
  moveToPitEdge(): void {
    player.moveTo(0, 15.2, 0, -8.5, 0);
  },
};
window.game = gameHandle;

// Main Animation Loop using THREE.Timer
const timer = new THREE.Timer();
function animate(time?: number): void {
  requestAnimationFrame(animate);
  timer.update(time);
  const dt = Math.min(timer.getDelta(), 0.05);
  if (!paused) {
    stepGame(dt);
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
