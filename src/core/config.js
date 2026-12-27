// Arena, gameplay, modes, AI names, daily rewards, and achievement definitions

export const ARENA_RADIUS = 135;
export const AI_COUNT = 26;
export const BASE_FOOD_COUNT = 340;
export const LARGE_ORB_COUNT = 38;
export const RARE_GEM_COUNT = 12;

export const SNAKE_BASE_SPEED = 16.5;
export const SNAKE_BOOST_SPEED = 29.5;
export const SNAKE_TURN_RATE = 4.6;
export const SNAKE_SEGMENT_SPACING = 0.72;
export const SNAKE_INITIAL_LENGTH = 14;
export const SNAKE_MAX_SEGMENTS = 140;

export const GAME_MODES = [
  {
    id: 'classic',
    name: 'Classic Survival',
    short: 'Classic',
    icon: '👑',
    desc: 'Grow massive, outsmart 26 AI rivals, and dominate the arena.',
    aiCount: 26,
    timeLimit: 0,
    noSelfKill: false,
    scoreMult: 1.0,
    accent: '#38bdf8'
  },
  {
    id: 'time',
    name: 'Time Challenge',
    short: 'Time Attack',
    icon: '⏱️',
    desc: 'Score as high as possible before the 120-second clock hits zero!',
    aiCount: 24,
    timeLimit: 120,
    noSelfKill: false,
    scoreMult: 1.25,
    accent: '#f59e0b'
  },
  {
    id: 'endless',
    name: 'Endless Growth',
    short: 'Endless',
    icon: '♾️',
    desc: 'Relaxed boundary-safe growth. Auto-respawn keeps the streak alive!',
    aiCount: 20,
    timeLimit: 0,
    autoRespawn: true,
    scoreMult: 0.85,
    accent: '#34d399'
  },
  {
    id: 'battle',
    name: 'AI Battle',
    short: 'AI Battle',
    icon: '⚔️',
    desc: 'Aggressive hunters! Every elimination grants massive bonus XP & coins.',
    aiCount: 28,
    timeLimit: 0,
    aggressiveAI: true,
    killBonus: 180,
    scoreMult: 1.5,
    accent: '#f43f5e'
  },
  {
    id: 'highscore',
    name: 'High Score Challenge',
    short: 'High Score',
    icon: '🏆',
    desc: 'Golden orbs spawn twice as often — shatter your all-time record!',
    aiCount: 26,
    timeLimit: 0,
    bonusOrbs: true,
    scoreMult: 1.6,
    accent: '#a855f7'
  }
];

export const AI_NAMES = [
  'NovaViper', 'CryoFang', 'Solaris', 'KobraX', 'Zephyr', 'Nebula',
  'TitanCoil', 'Pulse', 'Vortex', 'Ember', 'Aether', 'Glitch',
  'Pyro', 'FrostByte', 'Venom', 'Onyx', 'Stryker', 'Echo',
  'Luminary', 'Drift', 'Apex', 'Mirage', 'Zenith', 'Krypton',
  'Spectre', 'Quasar', 'Riptide', 'Blaze', 'Cinder', 'Hyperion',
  'Orbit', 'Jinx', 'Sable', 'Volt', 'Prism', 'Phantom'
];

export const DAILY_REWARDS = [
  { day: 1, coins: 100, xp: 80, label: 'Day 1' },
  { day: 2, coins: 180, xp: 120, label: 'Day 2' },
  { day: 3, coins: 260, xp: 180, label: 'Day 3' },
  { day: 4, coins: 350, xp: 240, label: 'Day 4' },
  { day: 5, coins: 480, xp: 320, label: 'Day 5' },
  { day: 6, coins: 650, xp: 450, label: 'Day 6' },
  { day: 7, coins: 1000, xp: 750, label: 'Day 7' }
];

export const ACHIEVEMENTS = [
  { id: 'first_blood', name: 'First Strike', desc: 'Eliminate your first rival snake.', icon: '⚡', reward: 120, check: (s) => s.stats.totalKills >= 1 },
  { id: 'hunter_10', name: 'Apex Hunter', desc: 'Eliminate 10 rival snakes.', icon: '🎯', reward: 300, check: (s) => s.stats.totalKills >= 10 },
  { id: 'foodie_100', name: 'Energy Seeker', desc: 'Collect 100 food orbs.', icon: '✨', reward: 150, check: (s) => s.stats.totalFood >= 100 },
  { id: 'score_1k', name: 'Rising Coil', desc: 'Reach a score of 1,000 in one run.', icon: '🔥', reward: 200, check: (s) => s.stats.bestScore >= 1000 },
  { id: 'score_5k', name: 'Arena Legend', desc: 'Reach a score of 5,000 in one run.', icon: '👑', reward: 500, check: (s) => s.stats.bestScore >= 5000 },
  { id: 'rank_1', name: 'King of the Pit', desc: 'Claim #1 rank on the live leaderboard.', icon: '🏆', reward: 350, check: (s) => s.stats.reachedFirst },
  { id: 'games_5', name: 'Dedicated Viper', desc: 'Complete 5 arena matches.', icon: '🎮', reward: 180, check: (s) => s.stats.gamesPlayed >= 5 }
];

export const QUALITY_PRESETS = {
  low: { label: 'Low', pixelRatio: 1, shadows: false, particles: 0.5 },
  medium: { label: 'Medium', pixelRatio: 1.5, shadows: true, particles: 0.8 },
  high: { label: 'High', pixelRatio: 2, shadows: true, particles: 1.0 }
};
