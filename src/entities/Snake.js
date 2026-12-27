import * as THREE from 'three';
import {
  ARENA_RADIUS,
  SNAKE_BASE_SPEED,
  SNAKE_BOOST_SPEED,
  SNAKE_TURN_RATE,
  SNAKE_SEGMENT_SPACING,
  SNAKE_INITIAL_LENGTH,
  SNAKE_MAX_SEGMENTS
} from '../core/config.js';

// Shared geometries for fast instancing-like performance across 28+ snakes
const SEG_GEO = new THREE.SphereGeometry(1, 14, 12);
const EYE_WHITE_GEO = new THREE.SphereGeometry(0.32, 10, 8);
const PUPIL_GEO = new THREE.SphereGeometry(0.17, 8, 8);
const TONGUE_GEO = new THREE.BoxGeometry(0.18, 0.08, 0.72);

export class Snake {
  constructor(scene, { id, name, skin, isPlayer = false, x = 0, z = 0, angle = 0, initialLength = SNAKE_INITIAL_LENGTH }) {
    this.scene = scene;
    this.id = id;
    this.name = name;
    this.skin = skin;
    this.isPlayer = isPlayer;
    this.alive = true;

    this.x = x;
    this.z = z;
    this.angle = angle;
    this.targetAngle = angle;
    this.speed = SNAKE_BASE_SPEED;
    this.boosting = false;
    this.boostEnergy = 100;
    this.boostSpendTimer = 0;

    this.score = Math.round(initialLength * 5);
    this.growthPoints = initialLength; // continuous length value
    this.kills = 0;
    this.foodEaten = 0;
    this.spawnProtection = isPlayer ? 2.5 : 1.0;
    this.hitByWall = false;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    // Pre-build materials from skin palette (very few allocations per snake!)
    this.materials = skin.colors.map((hex) => new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      emissive: new THREE.Color(skin.emissive),
      emissiveIntensity: skin.emissiveIntensity,
      metalness: skin.metalness,
      roughness: skin.roughness
    }));

    this.headGroup = new THREE.Group();
    this.buildHead();
    this.group.add(this.headGroup);

    // Smooth path history for natural body following
    this.path = [];
    const totalHistory = Math.ceil((SNAKE_MAX_SEGMENTS * SNAKE_SEGMENT_SPACING) / 0.25) + 40;
    for (let i = 0; i < totalHistory; i++) {
      this.path.push({
        x: x - Math.sin(angle) * i * 0.24,
        z: z - Math.cos(angle) * i * 0.24
      });
    }

    this.segments = [];
    this.syncSegmentCount();
    this.updateVisuals(0);
  }

  buildHead() {
    const headMesh = new THREE.Mesh(SEG_GEO, this.materials[0]);
    headMesh.scale.set(1.06, 0.96, 1.24);
    headMesh.castShadow = true;
    this.headGroup.add(headMesh);

    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: this.skin.eyeColor || 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0a0a14 });

    [-0.5, 0.5].forEach((side) => {
      const ew = new THREE.Mesh(EYE_WHITE_GEO, eyeWhiteMat);
      ew.position.set(side, 0.52, 0.58);
      this.headGroup.add(ew);

      const pupil = new THREE.Mesh(PUPIL_GEO, pupilMat);
      pupil.position.set(side * 0.98, 0.56, 0.8);
      this.headGroup.add(pupil);
    });

    // Subtle glowing forked tongue
    const tongueMat = new THREE.MeshBasicMaterial({ color: 0xff2a6d });
    this.tongue = new THREE.Mesh(TONGUE_GEO, tongueMat);
    this.tongue.position.set(0, -0.05, 1.28);
    this.headGroup.add(this.tongue);
  }

  get radius() {
    // Gradually grows thicker with score/length up to a clean cap
    return Math.min(1.65, 0.86 + Math.log10(Math.max(10, this.growthPoints)) * 0.34);
  }

  get targetSegmentCount() {
    return Math.min(SNAKE_MAX_SEGMENTS, Math.max(8, Math.floor(this.growthPoints)));
  }

  syncSegmentCount() {
    const target = this.targetSegmentCount;
    while (this.segments.length < target) {
      const idx = this.segments.length;
      const mat = this.materials[idx % this.materials.length];
      const mesh = new THREE.Mesh(SEG_GEO, mat);
      mesh.castShadow = false;
      this.group.add(mesh);
      this.segments.push({ mesh, x: this.x, z: this.z });
    }
    while (this.segments.length > target) {
      const s = this.segments.pop();
      this.group.remove(s.mesh);
    }
  }

  addGrowth(amount, scoreValue = 0) {
    this.growthPoints = Math.min(SNAKE_MAX_SEGMENTS + 60, this.growthPoints + amount);
    this.score += scoreValue || Math.round(amount * 15);
    this.foodEaten++;
    this.boostEnergy = Math.min(100, this.boostEnergy + amount * 3.2);
  }

  update(dt, elapsed, foodManager, particles, noWallKill = false) {
    if (!this.alive) return;
    if (this.spawnProtection > 0) this.spawnProtection -= dt;

    // Smooth angle interpolation toward targetAngle
    let diff = this.targetAngle - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turnRate = this.boosting ? SNAKE_TURN_RATE * 1.18 : SNAKE_TURN_RATE;
    this.angle += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));

    // Boost logic (consumes a bit of growth when boosting, just like Snake.io!)
    const canBoost = this.boosting && this.growthPoints > 9 && this.boostEnergy > 2;
    const targetSpeed = canBoost ? SNAKE_BOOST_SPEED : SNAKE_BASE_SPEED;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 8.5);

    if (canBoost) {
      this.boostEnergy = Math.max(0, this.boostEnergy - dt * 16);
      this.boostSpendTimer += dt;
      if (this.boostSpendTimer >= 0.22) {
        this.boostSpendTimer = 0;
        this.growthPoints = Math.max(9, this.growthPoints - 0.35);
        this.score = Math.max(10, this.score - 2);
        const tail = this.segments[this.segments.length - 1];
        if (tail && foodManager) {
          const hex = this.materials[0].color.getHex();
          foodManager.spawn({ x: tail.x, z: tail.z, kind: 'small', color: hex, value: 1 });
        }
      }
      if (particles && Math.random() < 0.55) {
        particles.trail(this.x - Math.sin(this.angle) * 0.9, this.z - Math.cos(this.angle) * 0.9, this.skin.emissive);
      }
    } else {
      this.boostEnergy = Math.min(100, this.boostEnergy + dt * 14);
    }

    // Move head forward
    const stepDist = this.speed * dt;
    this.x += Math.sin(this.angle) * stepDist;
    this.z += Math.cos(this.angle) * stepDist;

    // Boundary check
    const distFromCenter = Math.hypot(this.x, this.z);
    if (distFromCenter >= ARENA_RADIUS - this.radius * 0.85) {
      if (noWallKill) {
        // Gently bounce/steer inward in Endless Growth mode
        const nx = this.x / distFromCenter;
        const nz = this.z / distFromCenter;
        this.x = nx * (ARENA_RADIUS - this.radius - 0.5);
        this.z = nz * (ARENA_RADIUS - this.radius - 0.5);
        this.angle = Math.atan2(-nx, -nz);
        this.targetAngle = this.angle;
      } else {
        this.hitByWall = true;
      }
    }

    // Record path samples at smooth spacing
    const headPath = this.path[0];
    if (Math.hypot(this.x - headPath.x, this.z - headPath.z) >= 0.22) {
      this.path.unshift({ x: this.x, z: this.z });
      const maxHist = this.segments.length * 5 + 30;
      if (this.path.length > maxHist) this.path.length = maxHist;
    }

    this.syncSegmentCount();
    this.updateVisuals(elapsed, canBoost);
  }

  updateVisuals(elapsed, isBoostingNow = false) {
    const r = this.radius;

    // Rainbow animated skin wave
    if (this.skin.animated === 'rainbow') {
      this.materials.forEach((m, idx) => {
        const hue = (elapsed * 0.35 + idx * 0.18) % 1;
        m.color.setHSL(hue, 0.95, 0.58);
        m.emissive.setHSL(hue, 0.9, 0.38);
      });
    } else {
      const glow = isBoostingNow ? this.skin.emissiveIntensity + 0.55 : this.skin.emissiveIntensity;
      for (const m of this.materials) {
        m.emissiveIntensity = glow;
      }
    }

    // Position head
    this.headGroup.position.set(this.x, r * 0.92, this.z);
    this.headGroup.rotation.y = this.angle;
    this.headGroup.scale.setScalar(r);

    // Subtle flicking tongue animation
    if (this.tongue) {
      this.tongue.visible = Math.sin(elapsed * 7 + this.x * 0.1) > 0.35;
      this.tongue.position.z = 1.25 + Math.sin(elapsed * 22) * 0.12;
    }

    // Follow path along exact arc-length intervals so body never bunches or stretches!
    const spacing = SNAKE_SEGMENT_SPACING * (0.85 + r * 0.22);
    let pathIdx = 0;
    let distAccum = 0;

    for (let i = 0; i < this.segments.length; i++) {
      const targetDist = (i + 1) * spacing;
      while (pathIdx < this.path.length - 1 && distAccum < targetDist) {
        const p0 = this.path[pathIdx];
        const p1 = this.path[pathIdx + 1];
        distAccum += Math.hypot(p1.x - p0.x, p1.z - p0.z);
        pathIdx++;
      }
      const p = this.path[Math.min(pathIdx, this.path.length - 1)];
      const seg = this.segments[i];
      seg.x = p.x;
      seg.z = p.z;

      // Taper smoothly toward tail tip
      const t = i / Math.max(1, this.segments.length - 1);
      const segScale = r * (0.98 - t * 0.42);
      seg.mesh.position.set(p.x, segScale * 0.88, p.z);
      seg.mesh.scale.setScalar(segScale);
    }
  }

  getPrimaryColorHex() {
    return this.materials[0].color.getHex();
  }

  destroy() {
    this.alive = false;
    this.scene.remove(this.group);
    for (const m of this.materials) m.dispose();
  }
}
