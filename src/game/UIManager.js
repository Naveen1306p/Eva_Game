import * as THREE from 'three';
import { GAME_MODES, DAILY_REWARDS, ACHIEVEMENTS, QUALITY_PRESETS } from '../core/config.js';
import { LEVELS } from '../core/levels.js';
import { SKINS, getSkinById } from '../core/skins.js';

export class UIManager {
  constructor(root, audio, storage, engine) {
    this.root = root;
    this.audio = audio;
    this.storage = storage;
    this.engine = engine;
    this.previewRenderer = null;
    this.previewScene = null;
    this.previewCamera = null;
    this.previewSnakeGroup = null;
    this.previewAnimId = null;

    this.buildDOM();
    this.refreshMenuStats();
    this.showScreen('menu');
  }

  buildDOM() {
    this.root.innerHTML = `
      <div id="toast-layer" class="toast-layer"></div>

      <!-- MAIN MENU -->
      <div id="screen-menu" class="screen menu-screen">
        <div class="menu-top">
          <div class="player-chip">
            <span class="lvl-badge">LVL <b id="menu-level">1</b></span>
            <div class="xp-col">
              <strong id="menu-name">Player</strong>
              <div class="xp-bar"><div id="menu-xp-fill" class="xp-fill"></div></div>
            </div>
          </div>
          <div class="top-stats">
            <div class="pill">🪙 <span id="menu-coins">0</span></div>
            <div class="pill">🏆 <span id="menu-best">0</span></div>
          </div>
        </div>

        <div class="menu-center">
          <div class="logo-wrap">
            <div class="eyebrow">3D ARENA SURVIVAL</div>
            <h1 class="logo">SNAKE<span>.IO</span></h1>
          </div>

          <div class="name-row">
            <input id="input-name" class="name-input" type="text" maxlength="16" placeholder="Enter your name" />
          </div>

          <div id="mode-pills" class="mode-pills"></div>

          <div class="play-row">
            <button id="btn-play" class="btn btn-play">▶ PLAY NOW</button>
            <button id="btn-levels" class="btn btn-levels">🎯 LEVELS</button>
          </div>

          <div class="menu-grid-btns">
            <button class="btn btn-glass" data-open="skins">🎨 Skins</button>
            <button class="btn btn-glass" data-open="leaderboard">🏆 Leaderboard</button>
            <button class="btn btn-glass" data-open="stats">📊 Stats</button>
            <button class="btn btn-glass" data-open="daily">🎁 Daily <span id="daily-dot" class="notif-dot"></span></button>
            <button class="btn btn-glass" data-open="settings">⚙️ Settings</button>
            <button class="btn btn-glass" data-open="help">❓ How to Play</button>
          </div>
        </div>
      </div>

      <!-- LEVEL SELECT -->
      <div id="screen-levels" class="screen overlay">
        <div class="panel panel-wide">
          <div class="panel-head">
            <button class="icon-btn" data-back="menu">←</button>
            <h2>CAMPAIGN LEVELS</h2>
            <div class="pill">⭐ <span id="levels-stars">0/45</span></div>
          </div>
          <div id="levels-grid" class="levels-grid"></div>
        </div>
      </div>

      <!-- LEVEL COMPLETE -->
      <div id="screen-levelwin" class="screen overlay">
        <div class="panel panel-sm">
          <div class="go-badge win-badge">LEVEL COMPLETE!</div>
          <h2 id="lw-title">Level 1</h2>
          <div id="lw-stars" class="lw-stars"><span>★</span><span>★</span><span>★</span></div>
          <div class="go-stats">
            <div><span>Score</span><strong id="lw-score">0</strong></div>
            <div><span>Kills</span><strong id="lw-kills">0</strong></div>
            <div><span>Length</span><strong id="lw-len">0</strong></div>
            <div><span>Coins</span><strong id="lw-coins" class="gold">+0</strong></div>
            <div><span>XP</span><strong id="lw-xp" class="cyan">+0</strong></div>
          </div>
          <div id="lw-extras" class="go-extras"></div>
          <div class="stack-btns">
            <button id="btn-lw-next" class="btn btn-play">NEXT LEVEL ▶</button>
            <button id="btn-lw-replay" class="btn btn-glass">↻ REPLAY</button>
            <button id="btn-lw-levels" class="btn btn-glass">🎯 ALL LEVELS</button>
          </div>
        </div>
      </div>

      <!-- SKINS WITH LIVE 3D PREVIEW -->
      <div id="screen-skins" class="screen overlay">
        <div class="panel panel-wide">
          <div class="panel-head">
            <button class="icon-btn" data-back="menu">←</button>
            <h2>SNAKE SKINS</h2>
            <div class="pill">🪙 <span id="skins-coins">0</span></div>
          </div>
          <div class="skins-layout">
            <div class="skin-preview-box">
              <canvas id="skin-preview-canvas" width="320" height="240"></canvas>
              <h3 id="preview-skin-name">Neon Pulse</h3>
              <p id="preview-skin-desc">Electric cyan & magenta glow</p>
            </div>
            <div id="skin-grid" class="skin-grid"></div>
          </div>
        </div>
      </div>

      <!-- LEADERBOARD -->
      <div id="screen-leaderboard" class="screen overlay">
        <div class="panel">
          <div class="panel-head">
            <button class="icon-btn" data-back="menu">←</button>
            <h2>HIGH SCORES</h2>
            <div style="width:40px"></div>
          </div>
          <div id="lb-list" class="lb-list"></div>
        </div>
      </div>

      <!-- STATS & ACHIEVEMENTS -->
      <div id="screen-stats" class="screen overlay">
        <div class="panel panel-wide">
          <div class="panel-head">
            <button class="icon-btn" data-back="menu">←</button>
            <h2>STATISTICS & ACHIEVEMENTS</h2>
            <div style="width:40px"></div>
          </div>
          <div id="stats-grid" class="stats-grid"></div>
          <h3 class="subhead">ACHIEVEMENTS</h3>
          <div id="ach-grid" class="ach-grid"></div>
        </div>
      </div>

      <!-- DAILY REWARDS -->
      <div id="screen-daily" class="screen overlay">
        <div class="panel panel-wide">
          <div class="panel-head">
            <button class="icon-btn" data-back="menu">←</button>
            <h2>DAILY REWARDS</h2>
            <div style="width:40px"></div>
          </div>
          <div id="daily-grid" class="daily-grid"></div>
        </div>
      </div>

      <!-- SETTINGS -->
      <div id="screen-settings" class="screen overlay">
        <div class="panel">
          <div class="panel-head">
            <button class="icon-btn" data-back="menu">←</button>
            <h2>SETTINGS</h2>
            <div style="width:40px"></div>
          </div>
          <div class="settings-list">
            <div class="setting-row"><span>Sound Effects</span><div class="ctrl"><input id="s-sfx" type="range" min="0" max="1" step="0.05" /><button id="s-sfx-t" class="toggle">ON</button></div></div>
            <div class="setting-row"><span>Background Music</span><div class="ctrl"><input id="s-mus" type="range" min="0" max="1" step="0.05" /><button id="s-mus-t" class="toggle">ON</button></div></div>
            <div class="setting-row"><span>Graphics Quality</span><select id="s-qual" class="select-box">${Object.entries(QUALITY_PRESETS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></div>
            <div class="setting-row"><span>Reset Progress</span><button id="btn-reset" class="btn btn-danger btn-sm">RESET</button></div>
          </div>
        </div>
      </div>

      <!-- HOW TO PLAY -->
      <div id="screen-help" class="screen overlay">
        <div class="panel">
          <div class="panel-head">
            <button class="icon-btn" data-back="menu">←</button>
            <h2>HOW TO PLAY</h2>
            <div style="width:40px"></div>
          </div>
          <div class="help-list">
            <div class="help-item"><strong>🖱️ Move</strong><span>Steer smoothly with your mouse, <kbd>WASD</kbd>, <kbd>Arrow Keys</kbd>, or touch joystick.</span></div>
            <div class="help-item"><strong>⚡ Boost</strong><span>Hold <kbd>Space</kbd> or <b>Left-Click</b> to surge forward (drops tiny energy trail).</span></div>
            <div class="help-item"><strong>💥 Eliminate</strong><span>Cut off rival snakes so their head hits your body — collect the glowing burst!</span></div>
            <div class="help-item"><strong>🚧 Boundary</strong><span>Avoid the glowing neon arena wall (safe bounce in Endless Growth mode).</span></div>
          </div>
        </div>
      </div>

      <!-- IN-GAME HUD -->
      <div id="screen-hud" class="hud">
        <div class="hud-top-row">
          <div class="hud-left-col">
            <div class="hud-card">
              <div class="hud-stat"><span>SCORE</span><strong id="hud-score">0</strong></div>
              <div class="hud-stat"><span>LENGTH</span><strong id="hud-len">14</strong></div>
              <div class="hud-stat"><span>RANK</span><strong id="hud-rank">#1</strong></div>
              <div id="hud-time-wrap" class="hud-stat hidden"><span>TIME</span><strong id="hud-time">120s</strong></div>
            </div>
            <div id="hud-goals" class="hud-goals hidden"></div>
          </div>
          <div class="hud-lb">
            <div class="hud-lb-title">LEADERBOARD</div>
            <div id="hud-lb-rows"></div>
          </div>
          <button id="hud-pause" class="icon-btn pause-btn">⏸</button>
        </div>

        <div class="hud-bottom-row">
          <div id="mobile-joy" class="mobile-joy"><div id="mobile-knob" class="mobile-knob"></div></div>
          <div class="boost-wrap">
            <span>⚡ BOOST</span>
            <div class="boost-bar"><div id="hud-boost-fill" class="boost-fill"></div></div>
          </div>
          <button id="mobile-boost" class="mobile-boost">⚡</button>
        </div>
      </div>

      <!-- PAUSE -->
      <div id="screen-pause" class="screen overlay">
        <div class="panel panel-sm">
          <h2>PAUSED</h2>
          <div class="stack-btns">
            <button id="btn-resume" class="btn btn-play">▶ RESUME</button>
            <button id="btn-restart-p" class="btn btn-glass">↻ RESTART</button>
            <button id="btn-menu-p" class="btn btn-glass">🏠 MAIN MENU</button>
          </div>
        </div>
      </div>

      <!-- GAME OVER -->
      <div id="screen-gameover" class="screen overlay">
        <div class="panel panel-sm">
          <div class="go-badge" id="go-reason">ELIMINATED</div>
          <h2 id="go-score">0 PTS</h2>
          <div class="go-stats">
            <div><span>Kills</span><strong id="go-kills">0</strong></div>
            <div><span>Length</span><strong id="go-len">0</strong></div>
            <div><span>Best Rank</span><strong id="go-rank">#1</strong></div>
            <div><span>Coins</span><strong id="go-coins" class="gold">+0</strong></div>
            <div><span>XP</span><strong id="go-xp" class="cyan">+0</strong></div>
          </div>
          <div id="go-extras" class="go-extras"></div>
          <div class="stack-btns">
            <button id="btn-again" class="btn btn-play">↻ PLAY AGAIN</button>
            <button id="btn-go-menu" class="btn btn-glass">🏠 MAIN MENU</button>
          </div>
        </div>
      </div>
    `;

    this.bindEvents();
    this.renderModePills();
    this.syncSettings();
  }

  bindEvents() {
    const nameInput = this.root.querySelector('#input-name');
    nameInput.value = this.storage.data.playerName || 'Player';
    nameInput.addEventListener('input', () => {
      this.storage.data.playerName = nameInput.value.trim() || 'Player';
      this.storage.save();
    });

    this.root.querySelector('#btn-play').addEventListener('click', () => {
      this.audio.ensure();
      this.audio.click();
      this.showScreen('hud');
      this.engine.startMatch();
    });

    this.root.querySelector('#btn-levels').addEventListener('click', () => {
      this.audio.ensure();
      this.audio.click();
      this.renderLevels();
      this.showScreen('levels');
    });

    this.root.querySelector('#btn-lw-next').addEventListener('click', () => {
      this.audio.click();
      const nextId = (this.engine.activeLevel?.id || 0) + 1;
      if (nextId <= LEVELS.length) {
        this.showScreen('hud');
        this.engine.startLevel(nextId);
      } else {
        this.renderLevels();
        this.showScreen('levels');
      }
    });
    this.root.querySelector('#btn-lw-replay').addEventListener('click', () => {
      this.audio.click();
      if (this.engine.activeLevel) {
        this.showScreen('hud');
        this.engine.startLevel(this.engine.activeLevel.id);
      }
    });
    this.root.querySelector('#btn-lw-levels').addEventListener('click', () => {
      this.audio.click();
      this.engine.returnToMenu();
      this.renderLevels();
      this.showScreen('levels');
    });

    this.root.querySelectorAll('[data-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.click();
        const t = btn.dataset.open;
        if (t === 'skins') { this.renderSkins(); this.showScreen('skins'); this.startSkinPreview(); }
        else if (t === 'leaderboard') { this.renderLeaderboard(); this.showScreen('leaderboard'); }
        else if (t === 'stats') { this.renderStats(); this.showScreen('stats'); }
        else if (t === 'daily') { this.renderDaily(); this.showScreen('daily'); }
        else if (t === 'settings') { this.syncSettings(); this.showScreen('settings'); }
        else if (t === 'help') { this.showScreen('help'); }
      });
    });

    this.root.querySelectorAll('[data-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.click();
        this.stopSkinPreview();
        this.refreshMenuStats();
        this.showScreen(btn.dataset.back);
      });
    });

    // HUD & Pause & Game Over
    this.root.querySelector('#hud-pause').addEventListener('click', () => { this.audio.click(); this.engine.togglePause(); });
    this.root.querySelector('#btn-resume').addEventListener('click', () => { this.audio.click(); this.engine.togglePause(); });
    this.root.querySelector('#btn-restart-p').addEventListener('click', () => {
      this.audio.click();
      this.showScreen('hud');
      if (this.engine.activeLevel) this.engine.startLevel(this.engine.activeLevel.id);
      else this.engine.startMatch();
    });
    this.root.querySelector('#btn-menu-p').addEventListener('click', () => { this.audio.click(); this.engine.returnToMenu(); this.refreshMenuStats(); this.showScreen('menu'); });
    this.root.querySelector('#btn-again').addEventListener('click', () => {
      this.audio.click();
      this.showScreen('hud');
      if (this.engine.activeLevel) this.engine.startLevel(this.engine.activeLevel.id);
      else this.engine.startMatch();
    });
    this.root.querySelector('#btn-go-menu').addEventListener('click', () => { this.audio.click(); this.engine.returnToMenu(); this.refreshMenuStats(); this.showScreen('menu'); });

    // Settings
    const sfx = this.root.querySelector('#s-sfx');
    const sfxT = this.root.querySelector('#s-sfx-t');
    const mus = this.root.querySelector('#s-mus');
    const musT = this.root.querySelector('#s-mus-t');
    const qual = this.root.querySelector('#s-qual');
    sfx.addEventListener('input', () => { this.storage.updateSettings({ sfxVolume: +sfx.value }); this.audio.applySettings(this.storage.data.settings); });
    sfxT.addEventListener('click', () => { this.storage.updateSettings({ sfxEnabled: !this.storage.data.settings.sfxEnabled }); this.audio.applySettings(this.storage.data.settings); this.syncSettings(); });
    mus.addEventListener('input', () => { this.storage.updateSettings({ musicVolume: +mus.value }); this.audio.applySettings(this.storage.data.settings); });
    musT.addEventListener('click', () => { this.storage.updateSettings({ musicEnabled: !this.storage.data.settings.musicEnabled }); this.audio.applySettings(this.storage.data.settings); this.syncSettings(); });
    qual.addEventListener('change', () => { this.storage.updateSettings({ quality: qual.value }); this.engine.applyQuality(qual.value); });
    this.root.querySelector('#btn-reset').addEventListener('click', () => {
      this.storage.reset();
      this.syncSettings();
      this.refreshMenuStats();
      this.showToast('Progress Reset');
    });

    // Mobile Touch Joystick & Boost Button
    this.setupMobileControls();
  }

  setupMobileControls() {
    const joy = this.root.querySelector('#mobile-joy');
    const knob = this.root.querySelector('#mobile-knob');
    const boostBtn = this.root.querySelector('#mobile-boost');
    let dragging = false;
    let boosting = false;

    const updateJoy = (e) => {
      const r = joy.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const d = Math.hypot(dx, dy);
      const max = r.width * 0.36;
      if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.engine.setTouchInput({ x: dx / max, z: dy / max }, boosting);
    };

    joy.addEventListener('pointerdown', (e) => { dragging = true; updateJoy(e); });
    window.addEventListener('pointermove', (e) => { if (dragging) updateJoy(e); });
    window.addEventListener('pointerup', () => {
      if (dragging) {
        dragging = false;
        knob.style.transform = 'translate(0,0)';
        this.engine.setTouchInput(null, boosting);
      }
    });
    boostBtn.addEventListener('pointerdown', () => { boosting = true; this.engine.setTouchInput(null, true); });
    boostBtn.addEventListener('pointerup', () => { boosting = false; this.engine.setTouchInput(null, false); });
  }

  renderModePills() {
    const el = this.root.querySelector('#mode-pills');
    el.innerHTML = '';
    GAME_MODES.forEach((m) => {
      const btn = document.createElement('button');
      btn.className = `mode-pill ${this.engine.selectedGameMode.id === m.id ? 'active' : ''}`;
      btn.style.setProperty('--m-accent', m.accent);
      btn.innerHTML = `${m.icon} ${m.short}`;
      btn.title = m.desc;
      btn.addEventListener('click', () => {
        this.audio.click();
        this.engine.setGameMode(m.id);
        this.renderModePills();
      });
      el.appendChild(btn);
    });
  }

  syncSettings() {
    const s = this.storage.data.settings;
    this.root.querySelector('#s-sfx').value = s.sfxVolume;
    this.root.querySelector('#s-mus').value = s.musicVolume;
    this.root.querySelector('#s-qual').value = s.quality;
    const st = this.root.querySelector('#s-sfx-t');
    st.textContent = s.sfxEnabled ? 'ON' : 'OFF';
    st.classList.toggle('off', !s.sfxEnabled);
    const mt = this.root.querySelector('#s-mus-t');
    mt.textContent = s.musicEnabled ? 'ON' : 'OFF';
    mt.classList.toggle('off', !s.musicEnabled);
  }

  refreshMenuStats() {
    const d = this.storage.data;
    this.root.querySelector('#menu-level').textContent = d.level;
    this.root.querySelector('#menu-name').textContent = d.playerName || 'Player';
    this.root.querySelector('#menu-coins').textContent = d.coins.toLocaleString();
    this.root.querySelector('#menu-best').textContent = d.stats.bestScore.toLocaleString();
    const pct = Math.min(100, (d.xp / this.storage.xpForNextLevel()) * 100);
    this.root.querySelector('#menu-xp-fill').style.width = `${pct}%`;
    this.root.querySelector('#daily-dot').style.display = this.storage.canClaimDaily() ? 'inline-block' : 'none';
  }

  showScreen(name) {
    this.root.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    const hud = this.root.querySelector('#screen-hud');
    const minimap = document.getElementById('minimap-canvas');
    if (name === 'hud' || name === 'pause' || name === 'gameover' || name === 'levelwin') {
      hud.classList.add('active');
      if (minimap) minimap.style.display = 'block';
      if (name !== 'hud') this.root.querySelector(`#screen-${name}`).classList.add('active');
    } else {
      hud.classList.remove('active');
      if (minimap) minimap.style.display = 'none';
      this.root.querySelector(`#screen-${name}`)?.classList.add('active');
    }
  }

  renderSkins() {
    this.root.querySelector('#skins-coins').textContent = this.storage.data.coins.toLocaleString();
    const grid = this.root.querySelector('#skin-grid');
    grid.innerHTML = '';
    SKINS.forEach((skin) => {
      const selected = this.storage.data.selectedSkin === skin.id;
      const card = document.createElement('button');
      card.className = `skin-card ${selected ? 'selected' : ''}`;
      const swatches = skin.colors.map((c) => `<span style="background:${c}"></span>`).join('');
      card.innerHTML = `<div class="skin-swatches">${swatches}</div><strong>${skin.name}</strong><small>${selected ? 'EQUIPPED' : 'SELECT'}</small>`;
      card.addEventListener('click', () => {
        this.audio.click();
        this.storage.data.selectedSkin = skin.id;
        this.storage.save();
        this.renderSkins();
        this.buildPreviewSnake(skin);
      });
      grid.appendChild(card);
    });
    const cur = getSkinById(this.storage.data.selectedSkin);
    this.root.querySelector('#preview-skin-name').textContent = cur.name;
    this.root.querySelector('#preview-skin-desc').textContent = cur.desc;
  }

  startSkinPreview() {
    const canvas = this.root.querySelector('#skin-preview-canvas');
    if (!this.previewRenderer) {
      this.previewRenderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      this.previewRenderer.setSize(320, 240);
      this.previewScene = new THREE.Scene();
      this.previewCamera = new THREE.PerspectiveCamera(40, 320 / 240, 0.1, 60);
      this.previewCamera.position.set(0, 5.5, 11);
      this.previewCamera.lookAt(0, 0, 0);
      this.previewScene.add(new THREE.HemisphereLight(0xffffff, 0x223355, 1.1));
      const dl = new THREE.DirectionalLight(0xffffff, 1.2);
      dl.position.set(8, 12, 10);
      this.previewScene.add(dl);
      this.previewSnakeGroup = new THREE.Group();
      this.previewScene.add(this.previewSnakeGroup);
    }
    this.buildPreviewSnake(getSkinById(this.storage.data.selectedSkin));
    const animate = () => {
      this.previewAnimId = requestAnimationFrame(animate);
      this.previewSnakeGroup.rotation.y += 0.018;
      this.previewRenderer.render(this.previewScene, this.previewCamera);
    };
    animate();
  }

  buildPreviewSnake(skin) {
    if (!this.previewSnakeGroup) return;
    while (this.previewSnakeGroup.children.length > 0) this.previewSnakeGroup.remove(this.previewSnakeGroup.children[0]);
    this.root.querySelector('#preview-skin-name').textContent = skin.name;
    this.root.querySelector('#preview-skin-desc').textContent = skin.desc;

    const geo = new THREE.SphereGeometry(0.75, 16, 14);
    for (let i = 0; i < 12; i++) {
      const a = i * 0.42 - 1.8;
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(skin.colors[i % skin.colors.length]),
        emissive: new THREE.Color(skin.emissive),
        emissiveIntensity: skin.emissiveIntensity,
        metalness: skin.metalness,
        roughness: skin.roughness
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(Math.sin(a) * 3.1, Math.cos(i * 0.6) * 0.35, Math.cos(a) * 2.2 - 0.5);
      m.scale.setScalar(i === 0 ? 1.18 : 1 - i * 0.04);
      this.previewSnakeGroup.add(m);
    }
  }

  stopSkinPreview() {
    if (this.previewAnimId) { cancelAnimationFrame(this.previewAnimId); this.previewAnimId = null; }
  }

  renderLeaderboard() {
    const list = this.root.querySelector('#lb-list');
    const scores = this.storage.data.highScores;
    if (!scores.length) {
      list.innerHTML = `<p class="empty-msg">No runs recorded yet. Jump in and claim #1!</p>`;
      return;
    }
    list.innerHTML = scores.map((s, i) => `
      <div class="lb-row ${i === 0 ? 'top' : ''}">
        <span class="lb-rank">#${i + 1}</span>
        <span class="lb-name">${s.name} <small>${s.mode}</small></span>
        <strong class="lb-score">${s.score.toLocaleString()}</strong>
      </div>
    `).join('');
  }

  renderStats() {
    const s = this.storage.data.stats;
    this.root.querySelector('#stats-grid').innerHTML = `
      <div class="stat-box"><span>Best Score</span><strong>${s.bestScore.toLocaleString()}</strong></div>
      <div class="stat-box"><span>Total Kills</span><strong>${s.totalKills}</strong></div>
      <div class="stat-box"><span>Food Eaten</span><strong>${s.totalFood.toLocaleString()}</strong></div>
      <div class="stat-box"><span>Matches</span><strong>${s.gamesPlayed}</strong></div>
      <div class="stat-box"><span>Longest</span><strong>${s.longestLength}</strong></div>
      <div class="stat-box"><span>Total Score</span><strong>${s.totalScore.toLocaleString()}</strong></div>
    `;
    this.root.querySelector('#ach-grid').innerHTML = ACHIEVEMENTS.map((a) => {
      const done = this.storage.data.achievements.includes(a.id);
      return `<div class="ach-card ${done ? 'done' : ''}"><span>${a.icon}</span><div><strong>${a.name}</strong><small>${a.desc}</small></div><b>+${a.reward} 🪙</b></div>`;
    }).join('');
  }

  renderDaily() {
    const grid = this.root.querySelector('#daily-grid');
    const canClaim = this.storage.canClaimDaily();
    const curStreak = this.storage.data.daily.streak;
    grid.innerHTML = '';
    DAILY_REWARDS.forEach((r, idx) => {
      const claimed = idx < curStreak && !canClaim;
      const isNext = idx === (curStreak % 7) && canClaim;
      const card = document.createElement('button');
      card.className = `daily-card ${claimed ? 'claimed' : ''} ${isNext ? 'ready' : ''}`;
      card.disabled = !isNext;
      card.innerHTML = `<strong>${r.label}</strong><div class="daily-amt">🪙 ${r.coins}</div><small>+${r.xp} XP</small><span class="daily-tag">${claimed ? 'CLAIMED' : isNext ? 'CLAIM!' : 'LOCKED'}</span>`;
      if (isNext) {
        card.addEventListener('click', () => {
          this.audio.levelUp();
          this.storage.claimDaily(r);
          this.showToast(`Claimed +${r.coins} coins & +${r.xp} XP!`);
          this.renderDaily();
          this.refreshMenuStats();
        });
      }
      grid.appendChild(card);
    });
  }

  updateHud(h) {
    this.root.querySelector('#hud-score').textContent = h.score.toLocaleString();
    this.root.querySelector('#hud-len').textContent = String(h.length);
    this.root.querySelector('#hud-rank').textContent = `#${h.rank}/${h.total}`;
    this.root.querySelector('#hud-boost-fill').style.width = `${Math.round(h.boost)}%`;

    const tw = this.root.querySelector('#hud-time-wrap');
    if (h.mode.timeLimit > 0) {
      tw.classList.remove('hidden');
      this.root.querySelector('#hud-time').textContent = `${Math.ceil(h.timeLeft)}s`;
    } else {
      tw.classList.add('hidden');
    }

    this.root.querySelector('#hud-lb-rows').innerHTML = h.leaderboard.map((row) => `
      <div class="hud-lb-row ${row.isPlayer ? 'me' : ''}">
        <span>${row.rank}.</span>
        <i style="background:${row.color}"></i>
        <span class="n">${row.name}</span>
        <b>${row.score.toLocaleString()}</b>
      </div>
    `).join('');

    const goalsEl = this.root.querySelector('#hud-goals');
    if (h.activeLevel) {
      goalsEl.classList.remove('hidden');
      const g = h.activeLevel.goals;
      const rows = [];
      if (g.score) rows.push({ label: 'Score', cur: h.score, tgt: g.score });
      if (g.kills) rows.push({ label: 'Kills', cur: h.kills, tgt: g.kills });
      if (g.length) rows.push({ label: 'Length', cur: h.length, tgt: g.length });
      if (g.food) rows.push({ label: 'Food', cur: h.food, tgt: g.food });
      goalsEl.innerHTML = `<div class="goals-title">LVL ${h.activeLevel.id}: ${h.activeLevel.name}</div>` +
        rows.map((r) => {
          const done = r.cur >= r.tgt;
          return `<div class="goal-row ${done ? 'done' : ''}"><span>${done ? '✔' : '○'} ${r.label}</span><b>${Math.min(r.cur, r.tgt)}/${r.tgt}</b></div>`;
        }).join('');
    } else {
      goalsEl.classList.add('hidden');
    }
  }

  renderLevels() {
    this.root.querySelector('#levels-stars').textContent = `${this.storage.getTotalCampaignStars()}/${LEVELS.length * 3}`;
    const grid = this.root.querySelector('#levels-grid');
    grid.innerHTML = '';
    LEVELS.forEach((lvl) => {
      const unlocked = this.storage.isLevelUnlocked(lvl.id);
      const prog = this.storage.getLevelProgress(lvl.id);
      const card = document.createElement('button');
      card.className = `level-card ${unlocked ? 'unlocked' : 'locked'}`;
      card.style.setProperty('--lvl-accent', lvl.accent);
      card.disabled = !unlocked;
      const g = lvl.goals;
      const goalTags = [];
      if (g.score) goalTags.push(`${g.score} pts`);
      if (g.kills) goalTags.push(`${g.kills} kills`);
      if (g.length) goalTags.push(`len ${g.length}`);
      if (g.food) goalTags.push(`${g.food} food`);
      if (lvl.timeLimit) goalTags.push(`${lvl.timeLimit}s`);
      const stars = [0, 1, 2].map((i) => `<span class="${i < (prog.stars || 0) ? 'lit' : ''}">★</span>`).join('');
      card.innerHTML = unlocked
        ? `<div class="lvl-top"><span class="lvl-id">LVL ${lvl.id}</span><span class="lvl-tier">${lvl.tier}</span></div><strong>${lvl.name}</strong><div class="lvl-goals">${goalTags.join(' • ')}</div><div class="lvl-stars">${stars}</div>`
        : `<div class="lvl-lock">🔒</div><strong>Level ${lvl.id}</strong><small>${lvl.tier}</small>`;
      if (unlocked) {
        card.addEventListener('click', () => {
          this.audio.click();
          this.showScreen('hud');
          this.engine.startLevel(lvl.id);
        });
      }
      grid.appendChild(card);
    });
  }

  showLevelComplete(data) {
    this.root.querySelector('#lw-title').textContent = `Level ${data.level.id}: ${data.level.name}`;
    this.root.querySelector('#lw-score').textContent = data.score.toLocaleString();
    this.root.querySelector('#lw-kills').textContent = String(data.kills);
    this.root.querySelector('#lw-len').textContent = String(data.length);
    this.root.querySelector('#lw-coins').textContent = `+${data.coins} 🪙`;
    this.root.querySelector('#lw-xp').textContent = `+${data.xp} XP`;
    const nextBtn = this.root.querySelector('#btn-lw-next');
    nextBtn.style.display = data.hasNext ? 'inline-block' : 'none';
    const stars = this.root.querySelectorAll('#lw-stars span');
    stars.forEach((s, i) => {
      s.classList.toggle('lit', i < data.stars);
    });
    const extras = [];
    if (data.leveledUp) extras.push(`<div class="extra-pill">🎉 LEVEL UP! (+120 coins)</div>`);
    if (data.newlyUnlocked?.length) {
      extras.push(...data.newlyUnlocked.map((a) => `<div class="extra-pill">${a.icon} ${a.name} (+${a.reward} 🪙)</div>`));
    }
    this.root.querySelector('#lw-extras').innerHTML = extras.join('');
    this.showScreen('levelwin');
  }

  showToast(msg) {
    const layer = this.root.querySelector('#toast-layer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }

  showGameOver(data) {
    this.root.querySelector('#go-reason').textContent = data.reason.toUpperCase();
    this.root.querySelector('#go-score').textContent = `${data.score.toLocaleString()} PTS`;
    this.root.querySelector('#go-kills').textContent = String(data.kills);
    this.root.querySelector('#go-len').textContent = String(data.length);
    this.root.querySelector('#go-rank').textContent = `#${data.bestRank}`;
    this.root.querySelector('#go-coins').textContent = `+${data.coinsEarned} 🪙`;
    this.root.querySelector('#go-xp').textContent = `+${data.xpEarned} XP`;

    const extras = [];
    if (data.leveledUp) extras.push(`<div class="extra-pill">🎉 LEVEL UP! (+120 coins)</div>`);
    if (data.newlyUnlocked?.length) {
      extras.push(...data.newlyUnlocked.map((a) => `<div class="extra-pill">${a.icon} ${a.name} (+${a.reward} 🪙)</div>`));
    }
    this.root.querySelector('#go-extras').innerHTML = extras.join('');
    this.showScreen('gameover');
  }
}
