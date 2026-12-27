import { storage } from './core/storage.js';
import { AudioManager } from './core/audio.js';
import { GameEngine } from './game/GameEngine.js';
import { UIManager } from './game/UIManager.js';

const canvas = document.getElementById('game-canvas');
const minimapCanvas = document.getElementById('minimap-canvas');
const uiRoot = document.getElementById('ui-root');

const audio = new AudioManager(storage.data.settings);
let ui = null;

const engine = new GameEngine(canvas, minimapCanvas, audio, storage, {
  onHudUpdate: (h) => ui?.updateHud(h),
  onPause: (paused) => ui?.showScreen(paused ? 'pause' : 'hud'),
  onGameOver: (data) => ui?.showGameOver(data),
  onLevelComplete: (data) => ui?.showLevelComplete(data),
  onKillToast: (msg) => ui?.showToast(msg)
});

ui = new UIManager(uiRoot, audio, storage, engine);
