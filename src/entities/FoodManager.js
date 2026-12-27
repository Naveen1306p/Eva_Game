import * as THREE from 'three';
import { ARENA_RADIUS } from '../core/config.js';

const FOOD_COLORS = [
  0x00f5d4, 0x38bdf8, 0xffbe0b, 0xff006e,
  0x8338ec, 0x4ade80, 0xfb5607, 0xf472b6
];

// Object-pooled glowing food pellets, energy orbs, and rare bonus gems
export class FoodManager {
  constructor(scene, maxFood = 680) {
    this.scene = scene;
    this.maxFood = maxFood;
    this.items = [];
    this.activeCount = 0;

    this.smallGeo = new THREE.SphereGeometry(0.46, 10, 8);
    this.largeGeo = new THREE.SphereGeometry(0.86, 12, 10);
    this.gemGeo = new THREE.OctahedronGeometry(1.15, 0);

    for (let i = 0; i < maxFood; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.1
      });
      const mesh = new THREE.Mesh(this.smallGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);

      this.items.push({
        active: false,
        mesh,
        mat,
        x: 0,
        z: 0,
        value: 1,
        radius: 0.5,
        kind: 'small', // 'small' | 'large' | 'gem' | 'drop'
        phase: Math.random() * Math.PI * 2,
        color: 0xffffff
      });
    }
  }

  clearAll() {
    for (const item of this.items) {
      item.active = false;
      item.mesh.visible = false;
    }
    this.activeCount = 0;
  }

  getFree() {
    for (const item of this.items) {
      if (!item.active) return item;
    }
    return null;
  }

  spawn({ x, z, kind = 'small', color = null, value = null }) {
    const item = this.getFree();
    if (!item) return null;

    // Keep safely inside boundary
    const dist = Math.hypot(x, z);
    const maxR = ARENA_RADIUS - 3.5;
    if (dist > maxR) {
      x = (x / dist) * maxR;
      z = (z / dist) * maxR;
    }

    const col = color ?? (kind === 'gem' ? 0xffcf33 : FOOD_COLORS[Math.floor(Math.random() * FOOD_COLORS.length)]);
    item.active = true;
    item.kind = kind;
    item.x = x;
    item.z = z;
    item.color = col;
    item.value = value ?? (kind === 'gem' ? 10 : kind === 'large' ? 4 : kind === 'drop' ? 3 : 1);
    item.radius = kind === 'gem' ? 1.25 : kind === 'large' ? 0.92 : kind === 'drop' ? 0.72 : 0.52;

    item.mesh.geometry = kind === 'gem' ? this.gemGeo : (kind === 'large' || kind === 'drop') ? this.largeGeo : this.smallGeo;
    const scale = kind === 'drop' ? 0.85 : 1;
    item.mesh.scale.setScalar(scale);
    item.mat.color.setHex(col);
    item.mat.emissive.setHex(col);
    item.mat.emissiveIntensity = kind === 'gem' ? 1.35 : 0.82;
    item.mesh.position.set(x, kind === 'gem' ? 1.1 : 0.65, z);
    item.mesh.visible = true;
    this.activeCount++;
    return item;
  }

  spawnRandom(kind = 'small') {
    const rad = Math.sqrt(Math.random()) * (ARENA_RADIUS - 6);
    const ang = Math.random() * Math.PI * 2;
    return this.spawn({
      x: Math.cos(ang) * rad,
      z: Math.sin(ang) * rad,
      kind
    });
  }

  populate(smallCount, largeCount, gemCount) {
    this.clearAll();
    for (let i = 0; i < smallCount; i++) this.spawnRandom('small');
    for (let i = 0; i < largeCount; i++) this.spawnRandom('large');
    for (let i = 0; i < gemCount; i++) this.spawnRandom('gem');
  }

  consume(item) {
    if (!item || !item.active) return;
    item.active = false;
    item.mesh.visible = false;
    this.activeCount--;
  }

  findNearest(x, z, maxDist = 28) {
    let best = null;
    let bestScore = Infinity;
    const maxSq = maxDist * maxDist;
    for (const item of this.items) {
      if (!item.active) continue;
      const dx = item.x - x;
      const dz = item.z - z;
      const dSq = dx * dx + dz * dz;
      if (dSq > maxSq) continue;
      // Weight higher-value orbs closer so AI chases juicy clusters & gems
      const weight = item.kind === 'gem' ? 0.35 : item.kind === 'drop' ? 0.45 : item.kind === 'large' ? 0.65 : 1.0;
      const score = dSq * weight;
      if (score < bestScore) {
        bestScore = score;
        best = item;
      }
    }
    return best;
  }

  update(elapsed, targetSmall = 320, targetLarge = 36, targetGem = 12) {
    let small = 0;
    let large = 0;
    let gem = 0;

    for (const item of this.items) {
      if (!item.active) continue;
      if (item.kind === 'gem') {
        gem++;
        item.mesh.position.y = 1.15 + Math.sin(elapsed * 3.2 + item.phase) * 0.35;
        item.mesh.rotation.y = elapsed * 2.2 + item.phase;
        item.mesh.rotation.x = elapsed * 1.1 + item.phase;
      } else if (item.kind === 'large') {
        large++;
        item.mesh.position.y = 0.78 + Math.sin(elapsed * 2.6 + item.phase) * 0.22;
      } else {
        small++;
        item.mesh.position.y = 0.52 + Math.sin(elapsed * 2.2 + item.phase) * 0.14;
      }
    }

    // Keep arena richly populated
    if (small < targetSmall) this.spawnRandom('small');
    if (large < targetLarge) this.spawnRandom('large');
    if (gem < targetGem) this.spawnRandom('gem');
  }
}
