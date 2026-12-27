import * as THREE from 'three';

// Object-pooled 3D particles for collection bursts, boost trails, and eliminations
export class Particles {
  constructor(scene, maxCount = 260) {
    this.scene = scene;
    this.pool = [];
    const geo = new THREE.SphereGeometry(0.32, 7, 7);

    for (let i = 0; i < maxCount; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.pool.push({
        active: false,
        mesh,
        mat,
        vx: 0, vy: 0, vz: 0,
        life: 0,
        maxLife: 1,
        scale0: 1
      });
    }
  }

  getFree() {
    for (const p of this.pool) if (!p.active) return p;
    return null;
  }

  spawn(x, y, z, vx, vy, vz, color, scale = 0.8, life = 0.5) {
    const p = this.getFree();
    if (!p) return;
    p.active = true;
    p.mesh.position.set(x, y, z);
    p.mesh.scale.setScalar(scale);
    p.mat.color.setHex(color);
    p.mat.opacity = 1;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = life;
    p.maxLife = life;
    p.scale0 = scale;
    p.mesh.visible = true;
  }

  burst(x, z, color, count = 12, speed = 10, scale = 1.0) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.spawn(
        x, 0.85, z,
        Math.cos(a) * s, 2.5 + Math.random() * 6, Math.sin(a) * s,
        color,
        scale * (0.6 + Math.random() * 0.6),
        0.38 + Math.random() * 0.35
      );
    }
  }

  trail(x, z, color) {
    this.spawn(
      x + (Math.random() - 0.5) * 0.5,
      0.65,
      z + (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * 2.2,
      1.2 + Math.random() * 1.5,
      (Math.random() - 0.5) * 2.2,
      color,
      0.75,
      0.28
    );
  }

  update(dt) {
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 12 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.2, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      const t = p.life / p.maxLife;
      p.mat.opacity = t;
      p.mesh.scale.setScalar(p.scale0 * t);
    }
  }
}
