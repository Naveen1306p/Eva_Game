import * as THREE from 'three';
import { ARENA_RADIUS } from '../core/config.js';

function createHexGridTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Deep futuristic slate-navy base
  ctx.fillStyle = '#0d1424';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tile gradient glow
  const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 300);
  g.addColorStop(0, 'rgba(30, 58, 95, 0.35)');
  g.addColorStop(1, 'rgba(10, 16, 30, 0.1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp glowing hexagonal grid
  const r = 32;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.lineWidth = 2;

  for (let row = -1; row < 12; row++) {
    for (let col = -1; col < 12; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = cx + Math.cos(a) * (r - 1.5);
        const py = cy + Math.sin(a) * (r - 1.5);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      // Subtle center node dot
      ctx.fillStyle = 'rgba(0, 245, 212, 0.08)';
      ctx.beginPath();
      ctx.arc(cx, cy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Arena {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.floatingDust = [];
    this.boundaryRings = [];
    this.build();
  }

  build() {
    this.scene.background = new THREE.Color(0x070b16);
    this.scene.fog = new THREE.FogExp2(0x070b16, 0.0052);

    // Lighting
    const hemi = new THREE.HemisphereLight(0x8be9fd, 0x1e1b4b, 0.85);
    this.group.add(hemi);

    const dir = new THREE.DirectionalLight(0xffffff, 1.15);
    dir.position.set(60, 120, 70);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 1024;
    dir.shadow.mapSize.height = 1024;
    dir.shadow.camera.near = 20;
    dir.shadow.camera.far = 280;
    const d = 95;
    dir.shadow.camera.left = -d;
    dir.shadow.camera.right = d;
    dir.shadow.camera.top = d;
    dir.shadow.camera.bottom = -d;
    this.group.add(dir);

    const magentaRim = new THREE.DirectionalLight(0xf15bb5, 0.45);
    magentaRim.position.set(-80, 50, -70);
    this.group.add(magentaRim);

    // Main circular arena floor
    const tex = createHexGridTexture();
    const floorGeo = new THREE.CylinderGeometry(ARENA_RADIUS + 1.2, ARENA_RADIUS + 4, 4, 72);
    const floorMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.55,
      metalness: 0.25
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -2;
    floor.receiveShadow = true;
    this.group.add(floor);

    // Subtle concentric arena rings for spatial orientation
    [35, 70, 105].forEach((radius, idx) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius - 0.35, radius + 0.35, 64),
        new THREE.MeshBasicMaterial({
          color: idx === 1 ? 0x9b5de5 : 0x00bbf9,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      this.group.add(ring);
    });

    // Center emblem
    const centerRing = new THREE.Mesh(
      new THREE.RingGeometry(5.5, 6.2, 48),
      new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.05;
    this.group.add(centerRing);

    // Glowing Energy Boundary Wall
    const wallGeo = new THREE.CylinderGeometry(ARENA_RADIUS, ARENA_RADIUS, 7.5, 84, 1, true);
    const wallMat = new THREE.MeshBasicMaterial({
      color: 0xff2a85,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide
    });
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.y = 3.75;
    this.group.add(wall);

    // Bright top & bottom neon boundary tori
    [0.25, 3.6, 7.4].forEach((h, i) => {
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(ARENA_RADIUS, i === 0 ? 0.55 : 0.3, 10, 96),
        new THREE.MeshBasicMaterial({
          color: i === 1 ? 0x00f5d4 : 0xff2a85,
          transparent: true,
          opacity: i === 0 ? 0.95 : 0.72
        })
      );
      torus.rotation.x = Math.PI / 2;
      torus.position.y = h;
      this.group.add(torus);
      this.boundaryRings.push(torus);
    });

    // Perimeter Neon Pylons
    const pylonGeo = new THREE.CylinderGeometry(0.9, 1.4, 12, 6);
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0x162038, roughness: 0.4, metalness: 0.7 });
    const capGeo = new THREE.OctahedronGeometry(1.1);
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const px = Math.cos(ang) * (ARENA_RADIUS + 2.2);
      const pz = Math.sin(ang) * (ARENA_RADIUS + 2.2);
      const pylon = new THREE.Mesh(pylonGeo, pylonMat);
      pylon.position.set(px, 6, pz);
      this.group.add(pylon);

      const cap = new THREE.Mesh(
        capGeo,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00f5d4 : 0xff2a85 })
      );
      cap.position.set(px, 13.2, pz);
      this.group.add(cap);
    }

    // Surrounding floating ambient energy particles
    const starCount = 160;
    const starGeo = new THREE.SphereGeometry(0.28, 6, 6);
    const colors = [0x00f5d4, 0x38bdf8, 0xff2a85, 0xffcf33, 0xa855f7];
    for (let i = 0; i < starCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.42 + Math.random() * 0.35
      });
      const m = new THREE.Mesh(starGeo, mat);
      const rad = Math.random() * (ARENA_RADIUS + 18);
      const ang = Math.random() * Math.PI * 2;
      m.position.set(Math.cos(ang) * rad, 3 + Math.random() * 26, Math.sin(ang) * rad);
      this.group.add(m);
      this.floatingDust.push({
        mesh: m,
        baseY: m.position.y,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.1
      });
    }
  }

  update(elapsed) {
    for (const d of this.floatingDust) {
      d.mesh.position.y = d.baseY + Math.sin(elapsed * d.speed + d.phase) * 1.2;
    }
    this.boundaryRings.forEach((r, i) => {
      if (i > 0) r.material.opacity = 0.55 + Math.sin(elapsed * 2.5 + i) * 0.22;
    });
  }
}
