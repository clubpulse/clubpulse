'use client';

// The 3D replay: the player's clip as a figure standing in a cricket ground (outfield with mowing stripes, the
// square, pitch, creases, stumps, rope, pavilion, stands and a sky), never an empty void. Drag to turn, scroll to zoom.

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BONES, GROUND, HEAD_POINT, creaseLines, figureFrame, stumpPositions, type P3 } from '@/lib/replay/ground';

const FRAME_MS = 160;

function stripedGrass(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#3f8f3a' : '#4aa043'; g.fillRect(0, i * 32, 256, 32); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function skyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#3b82c4'); grad.addColorStop(0.7, '#9cd0f0'); grad.addColorStop(1, '#e8f3fb');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const mat = (color: string, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough });

function buildGround(): THREE.Group {
  const g = new THREE.Group();
  const outfield = new THREE.Mesh(new THREE.CircleGeometry(GROUND.boundaryRadius + 30, 96), new THREE.MeshStandardMaterial({ map: stripedGrass(), roughness: 1 }));
  outfield.rotation.x = -Math.PI / 2; outfield.receiveShadow = true; g.add(outfield);

  const square = new THREE.Mesh(new THREE.PlaneGeometry(GROUND.squareSize, GROUND.squareSize), mat('#5aae50'));
  square.rotation.x = -Math.PI / 2; square.position.y = 0.004; square.receiveShadow = true; g.add(square);

  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(GROUND.pitchWidth, GROUND.pitchLength + 2.4), mat('#c9b27c', 1));
  pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0.008; pitch.receiveShadow = true; g.add(pitch);

  const white = mat('#ffffff', 0.6);
  for (const [x1, z1, x2, z2] of creaseLines()) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.05, len), white);
    line.rotation.x = -Math.PI / 2; line.rotation.z = Math.atan2(x2 - x1, z2 - z1) * -1;
    line.position.set((x1 + x2) / 2, 0.012, (z1 + z2) / 2); g.add(line);
  }

  const wood = mat('#e8d9a8', 0.7);
  for (const [x, z] of stumpPositions()) {
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, GROUND.stumpHeight, 10), wood);
    stump.position.set(x, GROUND.stumpHeight / 2, z); stump.castShadow = true; g.add(stump);
  }
  for (const z of [-GROUND.pitchLength / 2, GROUND.pitchLength / 2]) for (const dx of [-0.057, 0.057]) {
    const bail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), wood);
    bail.rotation.z = Math.PI / 2; bail.position.set(dx, GROUND.stumpHeight + 0.01, z); g.add(bail);
  }

  const rope = new THREE.Mesh(new THREE.TorusGeometry(GROUND.boundaryRadius, 0.14, 8, 160), mat('#f4f4f4', 0.7));
  rope.rotation.x = Math.PI / 2; rope.position.y = 0.14; g.add(rope);

  // Pavilion with a roof and windows, and stepped stands curving round behind it.
  const p = GROUND.pavilion;
  const pav = new THREE.Group(); pav.position.set(0, 0, p.z);
  const body = new THREE.Mesh(new THREE.BoxGeometry(p.width, p.height, p.depth), mat('#efe6cf')); body.position.y = p.height / 2; body.castShadow = true; pav.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(p.width + 3, 0.8, p.depth + 3), mat('#7a2b2b')); roof.position.y = p.height + 0.4; roof.castShadow = true; pav.add(roof);
  const glass = mat('#2d4a63', 0.3);
  for (let i = -6; i <= 6; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 0.1), glass); w.position.set(i * 2.6, 4.4, p.depth / 2 + 0.06); pav.add(w); }
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(p.width, 0.3, 2.4), mat('#d9cfb6')); balcony.position.set(0, 2.6, p.depth / 2 + 1.2); pav.add(balcony);
  g.add(pav);

  const stand = mat('#5b6b7a', 0.8), seat = mat('#c0392b', 0.8);
  for (let i = 0; i < 18; i++) {
    const a = Math.PI * (0.18 + (i / 17) * 0.64) + Math.PI; // behind the bowler's end, round both sides
    const r = GROUND.boundaryRadius + 6;
    for (let tier = 0; tier < 3; tier++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(11, 1.2, 4), tier === 1 ? seat : stand);
      b.position.set(Math.cos(a) * (r + tier * 4), 0.6 + tier * 1.2, Math.sin(a) * (r + tier * 4));
      b.rotation.y = -a + Math.PI / 2; b.castShadow = true; g.add(b);
    }
  }
  const screen = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 0.4), mat('#f6f6f2')); screen.position.set(0, 3, GROUND.boundaryRadius + 3); g.add(screen);

  const leaf = mat('#2e6b34'), trunk = mat('#5a3d27');
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2, r = GROUND.boundaryRadius + 40 + (i % 3) * 6;
    const t = new THREE.Group(); t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 4, 8), trunk); tr.position.y = 2; t.add(tr);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(4 + (i % 4), 12, 10), leaf); cr.position.y = 7; t.add(cr);
    g.add(t);
  }
  return g;
}

export function CricketGround3D({ keypoints }: { keypoints: P3[][] }) {
  const host = useRef<HTMLDivElement>(null);
  const state = useRef({ frame: 0, playing: false, count: keypoints.length });
  const [playing, setPlaying] = useState(false);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const width = () => el.clientWidth || 640;
    const height = () => Math.max(320, Math.round(width() * 0.62));
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width(), height());
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = skyTexture();
    scene.fog = new THREE.Fog('#cfe6f5', 90, 230);
    scene.add(new THREE.HemisphereLight('#cfe6ff', '#4a7a40', 0.85));
    const sun = new THREE.DirectionalLight('#fff4d6', 1.6);
    sun.position.set(-24, 40, 18); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 });
    scene.add(sun);
    scene.add(buildGround());

    // The figure: joints and bones, rebuilt each frame from the clip's body points.
    const figure = new THREE.Group();
    figure.position.set(0, 0, GROUND.pitchLength / 2 - 1.0);
    figure.rotation.y = Math.PI; // facing the bowler's end
    scene.add(figure);
    const skin = mat('#f4a261', 0.6), kit = mat('#e9edf5', 0.7);
    const joints = Array.from({ length: 33 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(i === HEAD_POINT ? 0.11 : 0.04, 12, 10), i === HEAD_POINT ? skin : kit); m.castShadow = true; figure.add(m); return m; });
    const bones = BONES.map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), kit); m.castShadow = true; figure.add(m); return m; });
    const up = new THREE.Vector3(0, 1, 0);
    const draw = (i: number) => {
      const pts = figureFrame(keypoints[Math.min(i, keypoints.length - 1)]);
      pts.forEach((p, k) => joints[k].position.set(-p.x, p.y, -p.z));
      BONES.forEach(([a, b], k) => {
        const A = joints[a].position, B = joints[b].position;
        const d = new THREE.Vector3().subVectors(B, A);
        bones[k].scale.set(1, Math.max(d.length(), 0.001), 1);
        bones[k].position.copy(A).addScaledVector(d, 0.5);
        bones[k].quaternion.setFromUnitVectors(up, d.clone().normalize());
      });
    };
    draw(0);

    const camera = new THREE.PerspectiveCamera(45, width() / height(), 0.1, 400);
    camera.position.set(5.5, 2.3, GROUND.pitchLength / 2 + 5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1, GROUND.pitchLength / 2 - 1.0);
    controls.enableDamping = true; controls.minDistance = 2; controls.maxDistance = 45; controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();

    const onResize = () => { renderer.setSize(width(), height()); camera.aspect = width() / height(); camera.updateProjectionMatrix(); };
    window.addEventListener('resize', onResize);

    let raf = 0, last = performance.now(), acc = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const s = state.current;
      if (s.playing && s.count > 1) {
        acc += now - last;
        while (acc >= FRAME_MS) { acc -= FRAME_MS; s.frame = (s.frame + 1) % s.count; draw(s.frame); setFrame(s.frame); }
      }
      last = now;
      controls.update();
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    const seek = (e: Event) => { const i = (e as CustomEvent<number>).detail; state.current.frame = i; draw(i); };
    el.addEventListener('seek', seek);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      el.removeEventListener('seek', seek);
      controls.dispose();
      scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mt = m.material as THREE.Material | THREE.Material[] | undefined; if (mt) (Array.isArray(mt) ? mt : [mt]).forEach((x) => x.dispose()); });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [keypoints]);

  const toggle = () => { state.current.playing = !state.current.playing; setPlaying(state.current.playing); };
  const seek = (i: number) => { setFrame(i); host.current?.dispatchEvent(new CustomEvent('seek', { detail: i })); };

  return (
    <div style={{ width: '100%' }}>
      <div ref={host} role="img" aria-label="3D replay of your clip on a cricket ground. Drag to turn the view." style={{ width: '100%', borderRadius: 18, overflow: 'hidden', background: '#9cd0f0', touchAction: 'none' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
        <button type="button" onClick={toggle} style={{ minHeight: 44, padding: '0 22px', borderRadius: 999, border: 'none', background: '#C6FF1A', color: '#0A1024', fontWeight: 800 }}>{playing ? 'Pause' : 'Play'}</button>
        <input aria-label="Frame" type="range" min={0} max={Math.max(keypoints.length - 1, 0)} value={frame} onChange={(e) => seek(Number(e.target.value))} style={{ flex: 1 }} />
      </div>
      <p style={{ margin: '8px 0 0', fontSize: 13, color: 'rgba(255,255,255,.7)' }}>Drag to turn, pinch or scroll to zoom.</p>
    </div>
  );
}
