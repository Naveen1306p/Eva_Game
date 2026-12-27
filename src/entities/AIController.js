import { ARENA_RADIUS } from '../core/config.js';

// Intelligent steering controller for 20-30 rival AI snakes
export class AIController {
  constructor(snake, difficulty = 'balanced', aggressive = false) {
    this.snake = snake;
    this.difficulty = difficulty; // 'forager' | 'balanced' | 'hunter'
    this.aggressive = aggressive;
    this.thinkTimer = Math.random() * 0.15;
    this.wanderAngle = snake.angle;
    this.wanderTimer = 1 + Math.random() * 2;
  }

  update(dt, snakes, foodManager) {
    const s = this.snake;
    if (!s.alive) return;

    this.thinkTimer -= dt;
    this.wanderTimer -= dt;
    if (this.wanderTimer <= 0) {
      this.wanderTimer = 1.4 + Math.random() * 2.2;
      this.wanderAngle = s.angle + (Math.random() - 0.5) * 1.4;
    }

    if (this.thinkTimer > 0) return;
    this.thinkTimer = 0.08 + Math.random() * 0.06;

    let steerX = 0;
    let steerZ = 0;
    let dangerLevel = 0;
    let wantsBoost = false;

    // 1. Strong Arena Boundary Avoidance
    const distFromCenter = Math.hypot(s.x, s.z);
    if (distFromCenter > ARENA_RADIUS - 22) {
      const pull = (distFromCenter - (ARENA_RADIUS - 22)) / 22;
      steerX += (-s.x / distFromCenter) * pull * 5.2;
      steerZ += (-s.z / distFromCenter) * pull * 5.2;
      if (distFromCenter > ARENA_RADIUS - 12) dangerLevel += 2;
    }

    // 2. Rival Snake Body Avoidance (plus opportunistic hunting for hunters!)
    const senseRange = this.difficulty === 'hunter' ? 24 : this.difficulty === 'balanced' ? 19 : 15;
    const senseSq = senseRange * senseRange;

    for (const other of snakes) {
      if (!other.alive || other.id === s.id) continue;

      // Sample body segments with stride for speed
      for (let i = 0; i < other.segments.length; i += 2) {
        const seg = other.segments[i];
        const dx = s.x - seg.x;
        const dz = s.z - seg.z;
        const dSq = dx * dx + dz * dz;
        if (dSq > senseSq || dSq < 0.01) continue;

        const d = Math.sqrt(dSq);
        const weight = ((senseRange - d) / senseRange) ** 2;
        steerX += (dx / d) * weight * 6.0;
        steerZ += (dz / d) * weight * 6.0;
        if (d < 8.5) dangerLevel += weight * 2.5;
      }

      // Hunters try to cut off nearby smaller rivals when safe!
      if ((this.difficulty === 'hunter' || this.aggressive) && other.growthPoints < s.growthPoints * 0.92) {
        const hdx = other.x + Math.sin(other.angle) * 8 - s.x;
        const hdz = other.z + Math.cos(other.angle) * 8 - s.z;
        const hd = Math.hypot(hdx, hdz);
        if (hd < 28 && hd > 6 && dangerLevel < 0.6) {
          steerX += (hdx / hd) * 2.4;
          steerZ += (hdz / hd) * 2.4;
          if (hd < 18 && s.boostEnergy > 38) wantsBoost = true;
        }
      }
    }

    // 3. Seek nearest valuable food orb / gem / death drop cluster
    if (dangerLevel < 1.2) {
      const targetFood = foodManager.findNearest(s.x, s.z, 34);
      if (targetFood) {
        const dx = targetFood.x - s.x;
        const dz = targetFood.z - s.z;
        const d = Math.hypot(dx, dz) || 1;
        const attraction = targetFood.kind === 'gem' ? 3.2 : targetFood.kind === 'drop' ? 2.8 : 1.75;
        steerX += (dx / d) * attraction;
        steerZ += (dz / d) * attraction;
        if ((targetFood.kind === 'gem' || targetFood.kind === 'drop') && d < 16 && s.boostEnergy > 40) {
          wantsBoost = true;
        }
      } else {
        steerX += Math.sin(this.wanderAngle) * 1.1;
        steerZ += Math.cos(this.wanderAngle) * 1.1;
      }
    }

    if (Math.hypot(steerX, steerZ) > 0.05) {
      s.targetAngle = Math.atan2(steerX, steerZ);
    }

    // Strategic boost when escaping tight danger or chasing rare orbs
    if (dangerLevel > 1.3 && s.boostEnergy > 28 && s.growthPoints > 12) {
      wantsBoost = true;
    }
    s.boosting = wantsBoost;
  }
}
