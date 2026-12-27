import { SKINS } from './skins.js';
import { ACHIEVEMENTS } from './config.js';

const SAVE_KEY = 'snake_io_3d_arena_save_v1';

const DEFAULT_STATE = {
  playerName: 'Player',
  selectedSkin: 'neon',
  unlockedSkins: SKINS.map((s) => s.id), // All skins unlocked for testing!
  coins: 500,
  xp: 0,
  level: 1,
  stats: {
    bestScore: 0,
    totalScore: 0,
    totalKills: 0,
    totalFood: 0,
    gamesPlayed: 0,
    longestLength: 0,
    reachedFirst: false
  },
  highScores: [], // [{ name, score, mode, kills, date }]
  achievements: [],
  campaign: {
    unlockedLevel: 1,
    levels: {} // { [levelId]: { completed, stars, bestScore } }
  },
  daily: {
    streak: 0,
    lastClaimDate: ''
  },
  settings: {
    sfxVolume: 0.72,
    musicVolume: 0.35,
    sfxEnabled: true,
    musicEnabled: true,
    quality: 'high',
    controlMode: 'mouse' // 'mouse' | 'keys'
  }
};

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

export class StorageManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return clone(DEFAULT_STATE);
      const p = JSON.parse(raw);
      return {
        ...clone(DEFAULT_STATE),
        ...p,
        stats: { ...clone(DEFAULT_STATE.stats), ...(p.stats || {}) },
        campaign: {
          unlockedLevel: p.campaign?.unlockedLevel || 1,
          levels: p.campaign?.levels || {}
        },
        daily: { ...clone(DEFAULT_STATE.daily), ...(p.daily || {}) },
        settings: { ...clone(DEFAULT_STATE.settings), ...(p.settings || {}) },
        unlockedSkins: Array.from(new Set([...SKINS.map((s) => s.id), ...(p.unlockedSkins || [])]))
      };
    } catch {
      return clone(DEFAULT_STATE);
    }
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota errors
    }
  }

  reset() {
    this.data = clone(DEFAULT_STATE);
    this.save();
  }

  xpForNextLevel(level = this.data.level) {
    return 180 + (level - 1) * 140;
  }

  addXp(amount) {
    this.data.xp += Math.round(amount);
    let leveledUp = false;
    while (this.data.xp >= this.xpForNextLevel(this.data.level)) {
      this.data.xp -= this.xpForNextLevel(this.data.level);
      this.data.level++;
      this.data.coins += 120;
      leveledUp = true;
    }
    this.save();
    return leveledUp;
  }

  recordRun({ score, kills, food, maxLength, mode, reachedFirst }) {
    const coinsEarned = Math.max(15, Math.round(score * 0.08 + kills * 35));
    const xpEarned = Math.max(20, Math.round(score * 0.12 + kills * 45 + food * 0.8));

    this.data.coins += coinsEarned;
    this.data.stats.gamesPlayed += 1;
    this.data.stats.totalScore += score;
    this.data.stats.totalKills += kills;
    this.data.stats.totalFood += food;
    this.data.stats.bestScore = Math.max(this.data.stats.bestScore, score);
    this.data.stats.longestLength = Math.max(this.data.stats.longestLength, maxLength);
    if (reachedFirst) this.data.stats.reachedFirst = true;

    this.data.highScores.push({
      name: this.data.playerName || 'Player',
      score,
      mode,
      kills,
      date: new Date().toLocaleDateString()
    });
    this.data.highScores.sort((a, b) => b.score - a.score);
    this.data.highScores = this.data.highScores.slice(0, 12);

    const leveledUp = this.addXp(xpEarned);
    const newlyUnlocked = this.checkAchievements();
    this.save();

    return { coinsEarned, xpEarned, leveledUp, newlyUnlocked };
  }

  checkAchievements() {
    const unlocked = [];
    for (const ach of ACHIEVEMENTS) {
      if (this.data.achievements.includes(ach.id)) continue;
      if (ach.check(this.data)) {
        this.data.achievements.push(ach.id);
        this.data.coins += ach.reward;
        unlocked.push(ach);
      }
    }
    return unlocked;
  }

  canClaimDaily() {
    const today = new Date().toISOString().slice(0, 10);
    return this.data.daily.lastClaimDate !== today;
  }

  claimDaily(reward) {
    if (!this.canClaimDaily()) return false;
    const today = new Date().toISOString().slice(0, 10);
    this.data.daily.lastClaimDate = today;
    this.data.daily.streak = (this.data.daily.streak % 7) + 1;
    this.data.coins += reward.coins;
    const leveledUp = this.addXp(reward.xp);
    this.save();
    return { leveledUp };
  }

  updateSettings(partial) {
    this.data.settings = { ...this.data.settings, ...partial };
    this.save();
  }

  isLevelUnlocked(levelId) {
    return levelId <= (this.data.campaign?.unlockedLevel || 1);
  }

  getLevelProgress(levelId) {
    return this.data.campaign?.levels?.[levelId] || { completed: false, stars: 0, bestScore: 0 };
  }

  getTotalCampaignStars() {
    return Object.values(this.data.campaign?.levels || {}).reduce((sum, l) => sum + (l.stars || 0), 0);
  }

  recordLevelWin(levelId, score, stars, coinsReward, xpReward, totalLevels = 15) {
    if (!this.data.campaign) this.data.campaign = { unlockedLevel: 1, levels: {} };
    const prev = this.getLevelProgress(levelId);
    this.data.campaign.levels[levelId] = {
      completed: true,
      stars: Math.max(prev.stars || 0, stars),
      bestScore: Math.max(prev.bestScore || 0, score)
    };
    if (levelId >= this.data.campaign.unlockedLevel && levelId < totalLevels) {
      this.data.campaign.unlockedLevel = levelId + 1;
    }
    this.data.coins += coinsReward;
    const leveledUp = this.addXp(xpReward);
    this.save();
    return { leveledUp };
  }
}

export const storage = new StorageManager();
