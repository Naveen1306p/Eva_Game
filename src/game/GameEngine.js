import * as THREE from 'three';
import {
  ARENA_RADIUS,
  BASE_FOOD_COUNT,
  LARGE_ORB_COUNT,
  RARE_GEM_COUNT,
  GAME_MODES,
  AI_NAMES,
  QUALITY_PRESETS
} from '../core/config.js';
import { SKINS, getSkinById } from '../core/skins.js';
import { LEVELS, getLevelById } from '../core/levels.js';
import { Arena } from '../world/Arena.js';
import { FoodManager } from '../entities/FoodManager.js';
import { Snake } from '../entities/Snake.js';
import { AIController } from '../entities/AIController.js';
import { Particles } from '../effects/Particles.js';

export class GameEngine {
  constructor(canvas, minimapCanvas, audio, storage, callbacks = {}) {
    this.canvas = canvas;
    this.minimapCanvas = minimapCanvas;
    this.minimapCtx = minimapCanvas?.getContext('2d') || null;
    this.audio = audio;
    this.storage = storage;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.applyQuality(storage.data.settings.quality || 'high');

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 1, 480);
    this.camPos = new THREE.Vector3(0, 58, 48);
    this.camLook = new THREE.Vector3(0, 0, 0);

    this.arena = new Arena(this.scene);
    this.food = new FoodManager(this.scene, 700);
    this.particles = new Particles(this.scene, 280);

    this.mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
    this.selectedGameMode = GAME_MODES[0];
    this.activeLevel = null; // null in free play; level object in campaign mode
    this.snakes = [];
    this.aiControllers = [];
    this.player = null;
    this.nextSnakeId = 1;
    this.timeLeft = 0;
    this.bestRank = 99;
    this.maxLength = 0;
    this.hudTimer = 0;
    this.respawnQueue = [];
    this.shake = 0;

    // Input state
    this.mouseActive = true;
    this.pointerX = 0;
    this.pointerY = 0;
    this.keys = new Set();
    this.pointerBoost = false;
    this.touchDir = null; // { x, z }
    this.touchBoost = false;

    this.elapsed = 0;
    this.lastTime = performance.now();

    // Populate scenic live arena behind the menu
    this.setupBackgroundBattle();
    this.bindEvents();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  applyQuality(presetKey) {
    const q = QUALITY_PRESETS[presetKey] || QUALITY_PRESETS.high;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
    this.renderer.shadowMap.enabled = q.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('pointermove', (e) => {
      this.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
      this.mouseActive = true;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.audio.ensure();
      if (this.mode === 'playing' && e.button === 0) {
        this.pointerBoost = true;
      }
    });
    window.addEventListener('pointerup', () => {
      this.pointerBoost = false;
    });

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (this.mode === 'playing') e.preventDefault();
      }
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        this.mouseActive = false;
      }
      if ((e.code === 'Escape' || e.code === 'KeyP') && (this.mode === 'playing' || this.mode === 'paused')) {
        this.togglePause();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  setGameMode(modeId) {
    this.selectedGameMode = GAME_MODES.find((m) => m.id === modeId) || GAME_MODES[0];
  }

  clearMatch() {
    for (const s of this.snakes) s.destroy();
    this.snakes = [];
    this.aiControllers = [];
    this.player = null;
    this.respawnQueue = [];
  }

  setupBackgroundBattle() {
    this.clearMatch();
    this.food.populate(260, 26, 8);
    for (let i = 0; i < 16; i++) this.spawnAI(false);
  }

  startMatch(modeId = null) {
    this.activeLevel = null;
    if (modeId) this.setGameMode(modeId);
    const gm = this.selectedGameMode;
    this.audio.ensure();
    this.audio.startMusic();
    this.clearMatch();

    const gemCount = gm.bonusOrbs ? RARE_GEM_COUNT * 2 : RARE_GEM_COUNT;
    const largeCount = gm.bonusOrbs ? LARGE_ORB_COUNT + 18 : LARGE_ORB_COUNT;
    this.food.populate(BASE_FOOD_COUNT, largeCount, gemCount);

    const playerSkin = getSkinById(this.storage.data.selectedSkin);
    this.player = new Snake(this.scene, {
      id: this.nextSnakeId++,
      name: this.storage.data.playerName || 'Player',
      skin: playerSkin,
      isPlayer: true,
      x: 0,
      z: 0,
      angle: 0,
      initialLength: 14
    });
    this.snakes.push(this.player);

    for (let i = 0; i < gm.aiCount; i++) {
      this.spawnAI(gm.aggressiveAI);
    }

    this.timeLeft = gm.timeLimit || 0;
    this.bestRank = gm.aiCount + 1;
    this.maxLength = 14;
    this.mode = 'playing';
    this.pointerBoost = false;
    this.emitHud();
  }

  startLevel(levelId) {
    const lvl = getLevelById(levelId);
    this.activeLevel = lvl;
    this.selectedGameMode = {
      id: `level_${lvl.id}`,
      name: `Level ${lvl.id}: ${lvl.name}`,
      short: `LVL ${lvl.id}`,
      icon: '🎯',
      aiCount: lvl.aiCount,
      timeLimit: lvl.timeLimit || 0,
      aggressiveAI: lvl.aggressiveAI,
      bonusOrbs: lvl.bonusOrbs,
      autoRespawn: false,
      killBonus: 140,
      scoreMult: lvl.scoreMult
    };
    this.audio.ensure();
    this.audio.startMusic();
    this.clearMatch();

    const gemCount = lvl.bonusOrbs ? RARE_GEM_COUNT * 2 : RARE_GEM_COUNT;
    const largeCount = lvl.bonusOrbs ? LARGE_ORB_COUNT + 18 : LARGE_ORB_COUNT;
    this.food.populate(BASE_FOOD_COUNT, largeCount, gemCount);

    const playerSkin = getSkinById(this.storage.data.selectedSkin);
    this.player = new Snake(this.scene, {
      id: this.nextSnakeId++,
      name: this.storage.data.playerName || 'Player',
      skin: playerSkin,
      isPlayer: true,
      x: 0,
      z: 0,
      angle: 0,
      initialLength: 14
    });
    this.snakes.push(this.player);

    for (let i = 0; i < lvl.aiCount; i++) {
      this.spawnAI(lvl.aggressiveAI);
    }

    this.timeLeft = lvl.timeLimit || 0;
    this.bestRank = lvl.aiCount + 1;
    this.maxLength = 14;
    this.mode = 'playing';
    this.pointerBoost = false;
    this.emitHud();
  }

  checkLevelGoals() {
    if (!this.activeLevel || !this.player || !this.player.alive || this.mode !== 'playing') return;
    const g = this.activeLevel.goals;
    const okScore = g.score ? this.player.score >= g.score : true;
    const okKills = g.kills ? this.player.kills >= g.kills : true;
    const okLen = g.length ? Math.floor(this.player.growthPoints) >= g.length : true;
    const okFood = g.food ? this.player.foodEaten >= g.food : true;
    if (okScore && okKills && okLen && okFood) {
      this.completeLevel();
    }
  }

  completeLevel() {
    const lvl = this.activeLevel;
    const p = this.player;
    this.mode = 'gameover';
    this.audio.levelUp();

    const score = Math.round(p.score);
    const [s1, s2, s3] = lvl.starThresholds;
    const stars = score >= s3 ? 3 : score >= s2 ? 2 : score >= s1 ? 1 : 1;
    const coins = lvl.rewards.coins + (stars - 1) * 50;
    const xp = lvl.rewards.xp + (stars - 1) * 40;

    const { leveledUp } = this.storage.recordLevelWin(lvl.id, score, stars, coins, xp, LEVELS.length);
    const runRewards = this.storage.recordRun({
      score,
      kills: p.kills || 0,
      food: p.foodEaten || 0,
      maxLength: Math.max(this.maxLength, Math.floor(p.growthPoints || 0)),
      mode: `Level ${lvl.id}`,
      reachedFirst: this.bestRank === 1
    });

    this.callbacks.onLevelComplete?.({
      level: lvl,
      score,
      kills: p.kills || 0,
      length: Math.floor(p.growthPoints || 0),
      stars,
      coins: coins + runRewards.coinsEarned,
      xp: xp + runRewards.xpEarned,
      leveledUp: leveledUp || runRewards.leveledUp,
      newlyUnlocked: runRewards.newlyUnlocked,
      hasNext: lvl.id < LEVELS.length
    });
  }

  spawnAI(aggressive = false) {
    const rad = 24 + Math.random() * (ARENA_RADIUS - 38);
    const ang = Math.random() * Math.PI * 2;
    const skin = SKINS[Math.floor(Math.random() * SKINS.length)];
    const name = AI_NAMES[Math.floor(Math.random() * AI_NAMES.length)];
    const diffs = ['forager', 'balanced', 'hunter'];
    const diff = aggressive ? 'hunter' : diffs[Math.floor(Math.random() * diffs.length)];
    const initLen = 10 + Math.floor(Math.random() * 20);

    const snake = new Snake(this.scene, {
      id: this.nextSnakeId++,
      name,
      skin,
      isPlayer: false,
      x: Math.cos(ang) * rad,
      z: Math.sin(ang) * rad,
      angle: Math.random() * Math.PI * 2,
      initialLength: initLen
    });
    this.snakes.push(snake);
    this.aiControllers.push(new AIController(snake, diff, aggressive));
    return snake;
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.callbacks.onPause?.(true);
    } else if (this.mode === 'paused') {
      this.mode = 'playing';
      this.lastTime = performance.now();
      this.callbacks.onPause?.(false);
    }
  }

  returnToMenu() {
    this.mode = 'menu';
    this.setupBackgroundBattle();
  }

  setTouchInput(dir, boosting) {
    this.touchDir = dir;
    this.touchBoost = boosting;
  }

  handlePlayerInput() {
    const p = this.player;
    if (!p || !p.alive) return;

    if (this.touchDir && (Math.abs(this.touchDir.x) > 0.1 || Math.abs(this.touchDir.z) > 0.1)) {
      p.targetAngle = Math.atan2(this.touchDir.x, this.touchDir.z);
    } else {
      let kx = 0;
      let kz = 0;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kz -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kz += 1;

      if (kx !== 0 || kz !== 0) {
        p.targetAngle = Math.atan2(kx, kz);
      } else if (this.mouseActive) {
        p.targetAngle = Math.atan2(this.pointerX, this.pointerY);
      }
    }

    p.boosting = this.pointerBoost || this.touchBoost || this.keys.has('Space');
    if (p.boosting && p.boostEnergy > 5 && p.growthPoints > 9) {
      this.audio.boost();
    }
  }

  eliminateSnake(victim, killer = null) {
    if (!victim.alive) return;
    victim.alive = false;

    const color = victim.getPrimaryColorHex();
    this.particles.burst(victim.x, victim.z, color, 26, 15, 1.35);

    // Drop glowing food orbs along victim's body!
    const step = victim.segments.length > 50 ? 3 : 2;
    for (let i = 0; i < victim.segments.length; i += step) {
      const seg = victim.segments[i];
      this.food.spawn({
        x: seg.x + (Math.random() - 0.5) * 1.4,
        z: seg.z + (Math.random() - 0.5) * 1.4,
        kind: i % 6 === 0 ? 'large' : 'drop',
        color,
        value: i % 6 === 0 ? 5 : 3
      });
    }

    if (killer && killer.alive) {
      killer.kills++;
      const bonus = this.selectedGameMode.killBonus || 120;
      killer.addGrowth(3.5, Math.round(bonus * this.selectedGameMode.scoreMult));
      if (killer.isPlayer) {
        this.audio.eliminate();
        this.shake = 0.65;
        this.callbacks.onKillToast?.(`ELIMINATED ${victim.name}! +${Math.round(bonus * this.selectedGameMode.scoreMult)}`);
      }
    }

    const isPlayerVictim = victim.isPlayer;
    victim.destroy();
    this.snakes = this.snakes.filter((s) => s.id !== victim.id);
    this.aiControllers = this.aiControllers.filter((c) => c.snake.id !== victim.id);

    if (isPlayerVictim && this.mode === 'playing') {
      if (this.selectedGameMode.autoRespawn) {
        // Endless Growth mode: instant smooth respawn keeping streak
        const skin = getSkinById(this.storage.data.selectedSkin);
        this.player = new Snake(this.scene, {
          id: this.nextSnakeId++,
          name: this.storage.data.playerName || 'Player',
          skin,
          isPlayer: true,
          x: (Math.random() - 0.5) * 40,
          z: (Math.random() - 0.5) * 40,
          angle: Math.random() * Math.PI * 2,
          initialLength: 14
        });
        this.snakes.push(this.player);
        this.callbacks.onKillToast?.('RESPAWNED!');
      } else {
        this.endMatch(victim, 'Eliminated!');
      }
    } else {
      this.respawnQueue.push(1.8 + Math.random() * 1.6);
    }
  }

  checkCollisions() {
    // Food collection
    for (const s of this.snakes) {
      if (!s.alive) continue;
      const eatRadius = s.radius + 1.15;
      for (const item of this.food.items) {
        if (!item.active) continue;
        const dx = item.x - s.x;
        const dz = item.z - s.z;
        const dSq = dx * dx + dz * dz;
        const thresh = eatRadius + item.radius;
        if (dSq <= thresh * thresh) {
          this.food.consume(item);
          const pts = Math.round(item.value * 12 * (s.isPlayer ? this.selectedGameMode.scoreMult : 1));
          s.addGrowth(item.value * 0.42, pts);
          if (s.isPlayer && this.mode === 'playing') {
            this.audio.eat(item.kind === 'gem' || item.kind === 'large');
            this.particles.burst(item.x, item.z, item.color, item.kind === 'gem' ? 10 : 4, 6, 0.75);
          }
        }
      }
    }

    // Wall kills & snake-vs-snake body collisions
    const victims = [];
    for (const s of this.snakes) {
      if (!s.alive) continue;
      if (s.hitByWall && !this.selectedGameMode.autoRespawn) {
        victims.push({ victim: s, killer: null });
        continue;
      }
      if (s.spawnProtection > 0) continue;

      const hr = s.radius * 0.78;
      let hit = false;
      for (const other of this.snakes) {
        if (!other.alive || other.id === s.id) continue;
        for (let i = 0; i < other.segments.length; i++) {
          const seg = other.segments[i];
          const dx = s.x - seg.x;
          const dz = s.z - seg.z;
          const sumR = hr + other.radius * 0.72;
          if (dx * dx + dz * dz < sumR * sumR) {
            victims.push({ victim: s, killer: other });
            hit = true;
            break;
          }
        }
        if (hit) break;
      }
    }

    for (const v of victims) {
      if (v.victim.alive) this.eliminateSnake(v.victim, v.killer);
    }
  }

  endMatch(playerSnapshot, reason = 'Game Over') {
    this.mode = 'gameover';
    this.audio.gameOver();

    const p = playerSnapshot || this.player || { score: 0, kills: 0, foodEaten: 0, growthPoints: 0 };
    const rewards = this.storage.recordRun({
      score: Math.round(p.score),
      kills: p.kills || 0,
      food: p.foodEaten || 0,
      maxLength: Math.max(this.maxLength, Math.floor(p.growthPoints || 0)),
      mode: this.selectedGameMode.name,
      reachedFirst: this.bestRank === 1
    });

    if (rewards.leveledUp) this.audio.levelUp();

    this.callbacks.onGameOver?.({
      reason,
      score: Math.round(p.score),
      kills: p.kills || 0,
      length: Math.floor(p.growthPoints || 0),
      bestRank: this.bestRank,
      modeName: this.selectedGameMode.name,
      ...rewards
    });
  }

  getLeaderboard() {
    return [...this.snakes]
      .filter((s) => s.alive)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((s, idx) => ({
        rank: idx + 1,
        name: s.name,
        score: Math.round(s.score),
        isPlayer: s.isPlayer,
        color: s.skin.colors[0]
      }));
  }

  emitHud() {
    if (!this.callbacks.onHudUpdate) return;
    const sorted = [...this.snakes].filter((s) => s.alive).sort((a, b) => b.score - a.score);
    const rank = this.player ? sorted.findIndex((s) => s.id === this.player.id) + 1 : sorted.length + 1;
    if (rank > 0 && rank < this.bestRank) this.bestRank = rank;
    if (this.player) this.maxLength = Math.max(this.maxLength, Math.floor(this.player.growthPoints));

    this.callbacks.onHudUpdate({
      score: this.player ? Math.round(this.player.score) : 0,
      length: this.player ? Math.floor(this.player.growthPoints) : 0,
      kills: this.player ? this.player.kills : 0,
      food: this.player ? this.player.foodEaten : 0,
      rank: rank || 1,
      total: sorted.length,
      boost: this.player ? this.player.boostEnergy : 0,
      timeLeft: this.timeLeft,
      mode: this.selectedGameMode,
      activeLevel: this.activeLevel,
      leaderboard: this.getLeaderboard()
    });
  }

  drawMinimap() {
    const ctx = this.minimapCtx;
    if (!ctx || this.mode !== 'playing') return;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const mapR = w * 0.46;

    ctx.clearRect(0, 0, w, h);

    // Circular radar background
    ctx.beginPath();
    ctx.arc(cx, cy, mapR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(7, 13, 28, 0.82)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.55)';
    ctx.stroke();

    // Inner ring
    ctx.beginPath();
    ctx.arc(cx, cy, mapR * 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const scale = mapR / ARENA_RADIUS;

    // Rare gems
    ctx.fillStyle = '#ffcf33';
    for (const f of this.food.items) {
      if (!f.active || f.kind !== 'gem') continue;
      ctx.fillRect(cx + f.x * scale - 1.5, cy + f.z * scale - 1.5, 3, 3);
    }

    // AI snakes
    for (const s of this.snakes) {
      if (!s.alive || s.isPlayer) continue;
      ctx.beginPath();
      ctx.arc(cx + s.x * scale, cy + s.z * scale, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = s.skin.colors[0];
      ctx.fill();
    }

    // Player dot
    if (this.player && this.player.alive) {
      ctx.beginPath();
      ctx.arc(cx + this.player.x * scale, cy + this.player.z * scale, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  updateCamera(dt) {
    let targetX = 0;
    let targetY = 66;
    let targetZ = 56;
    let lookX = 0;
    let lookZ = 0;

    if (this.mode === 'menu') {
      const a = this.elapsed * 0.14;
      targetX = Math.cos(a) * 64;
      targetZ = Math.sin(a) * 64;
      targetY = 50;
    } else if (this.player && this.player.alive) {
      const zoom = Math.min(48, Math.max(0, (this.player.growthPoints - 14) * 0.42));
      targetX = this.player.x;
      targetZ = this.player.z + 24 + zoom * 0.65;
      targetY = 34 + zoom * 0.85;
      lookX = this.player.x;
      lookZ = this.player.z;
    }

    const lerp = Math.min(1, dt * 4.5);
    this.camPos.x += (targetX - this.camPos.x) * lerp;
    this.camPos.y += (targetY - this.camPos.y) * lerp;
    this.camPos.z += (targetZ - this.camPos.z) * lerp;
    this.camLook.x += (lookX - this.camLook.x) * lerp;
    this.camLook.z += (lookZ - this.camLook.z) * lerp;

    let sx = 0;
    let sz = 0;
    if (this.shake > 0.01) {
      sx = (Math.random() - 0.5) * this.shake * 2.2;
      sz = (Math.random() - 0.5) * this.shake * 2.2;
      this.shake *= Math.pow(0.04, dt);
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y, this.camPos.z + sz);
    this.camera.lookAt(this.camLook.x, 0, this.camLook.z);
  }

  loop(now) {
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.mode !== 'paused') {
      this.elapsed += dt;

      if (this.mode === 'playing') {
        this.handlePlayerInput();
        if (this.selectedGameMode.timeLimit > 0) {
          this.timeLeft = Math.max(0, this.timeLeft - dt);
          if (this.timeLeft <= 0 && this.player) {
            this.endMatch(this.player, 'Time Up!');
          }
        }
      }

      for (const ai of this.aiControllers) ai.update(dt, this.snakes, this.food);
      for (const s of this.snakes) s.update(dt, this.elapsed, this.food, this.particles, this.selectedGameMode.autoRespawn);
      this.checkCollisions();
      if (this.mode === 'playing' && this.activeLevel) this.checkLevelGoals();

      // Handle AI respawns
      for (let i = this.respawnQueue.length - 1; i >= 0; i--) {
        this.respawnQueue[i] -= dt;
        if (this.respawnQueue[i] <= 0) {
          this.respawnQueue.splice(i, 1);
          this.spawnAI(this.selectedGameMode.aggressiveAI);
        }
      }

      const gemTarget = this.selectedGameMode.bonusOrbs ? RARE_GEM_COUNT * 2 : RARE_GEM_COUNT;
      this.food.update(this.elapsed, BASE_FOOD_COUNT, LARGE_ORB_COUNT, gemTarget);
      this.particles.update(dt);
      this.arena.update(this.elapsed);

      this.hudTimer += dt;
      if (this.hudTimer >= 0.14 && this.mode === 'playing') {
        this.hudTimer = 0;
        this.emitHud();
      }
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
    this.drawMinimap();
  }
}
