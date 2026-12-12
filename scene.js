// Latar 3D: ribuan partikel yang berubah bentuk mengikuti section yang sedang dibaca.
// Bentuk: jaringan saraf (AI) -> daun (SiPakar) -> simpul (kode/skill).
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const canvas = document.getElementById('scene');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = () => innerWidth <= 720;
const COUNT = isSmall() ? 1800 : 4200;

function sphere(n) {
  const a = new Float32Array(n * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    // tiap 7 titik masuk ke dalam: membentuk "akson" ke pusat seperti jaringan saraf
    const R = i % 7 === 0 ? 0.35 + Math.random() * 1.2 : 1.65 + (Math.random() - 0.5) * 0.08;
    a.set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], i * 3);
  }
  return a;
}

function leaf(n) {
  const a = new Float32Array(n * 3);
  const tilt = -0.55;
  for (let i = 0; i < n; i++) {
    let u = Math.random();
    let v = Math.random() * 2 - 1;
    const k = Math.random();
    if (k < 0.16) v = Math.sign(v) || 1; // tepi daun
    else if (k < 0.28) v = (Math.random() - 0.5) * 0.04; // tulang daun utama
    else if (k < 0.46) { // urat daun miring ke arah ujung
      const t = Math.random();
      u = Math.min(0.1 + Math.floor(Math.random() * 8) * 0.1 + t * 0.16, 0.98);
      v = (Math.random() < 0.5 ? -1 : 1) * t * 0.95;
    }
    const w = Math.pow(Math.sin(Math.PI * u), 0.85) * (1 - 0.35 * u) * 0.95;
    let x = (u - 0.5) * 3.6;
    let y = v * w;
    const z = 0.25 * Math.sin(Math.PI * u) - 0.35 * v * v * w;
    if (k > 0.985) { x = -1.8 - Math.random() * 0.5; y = (Math.random() - 0.5) * 0.03; } // tangkai
    a.set([x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), z], i * 3);
  }
  return a;
}

function knot(n) {
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const r = Math.cos(3 * t) + 2;
    const off = () => (Math.random() - 0.5) * 0.32;
    a.set([r * Math.cos(2 * t) * 0.55 + off(), r * Math.sin(2 * t) * 0.55 + off(), -Math.sin(3 * t) * 0.55 + off()], i * 3);
  }
  return a;
}

const vertexShader = /* glsl */ `
  attribute vec3 aLeaf;
  attribute vec3 aKnot;
  attribute float aRand;
  uniform float uMorph;
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  varying float vRand;
  void main() {
    vec3 p;
    if (uMorph <= 1.0) {
      float t = smoothstep(0.0, 1.0, clamp((uMorph - aRand * 0.3) / 0.7, 0.0, 1.0));
      p = mix(position, aLeaf, t);
    } else {
      float t = smoothstep(0.0, 1.0, clamp((uMorph - 1.0 - aRand * 0.3) / 0.7, 0.0, 1.0));
      p = mix(aLeaf, aKnot, t);
    }
    p += 0.035 * vec3(sin(uTime * 1.3 + aRand * 20.0), cos(uTime * 1.1 + aRand * 15.0), sin(uTime * 0.9 + aRand * 10.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio * (0.45 + aRand) / -mv.z;
    vRand = aRand;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying float vRand;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.0, d);
    vec3 green = vec3(0.29, 0.87, 0.50);
    vec3 lime = vec3(0.64, 0.90, 0.21);
    vec3 teal = vec3(0.18, 0.83, 0.75);
    vec3 col = mix(green, lime, vRand);
    col = mix(col, teal, step(0.86, vRand));
    gl_FragColor = vec4(col, alpha * uOpacity);
  }
`;

// Target posisi/ukuran/kecerahan per section. Desktop: objek di samping teks; HP: di belakang, lebih redup.
const STAGES = {
  top: { morph: 0, x: 1.9, y: 0, scale: 1, opacity: 1, sx: 0, sy: -1.55, sscale: 0.8, sopacity: 0.7 },
  project: { morph: 1, x: 2.6, y: 0.2, scale: 1.05, opacity: 0.5, sx: 0, sy: 0, sscale: 0.9, sopacity: 0.22 },
  skill: { morph: 2, x: -2.7, y: 0, scale: 0.95, opacity: 0.42, sx: 0, sy: 0, sscale: 0.9, sopacity: 0.22 },
  pendidikan: { morph: 2, x: 2.7, y: 0, scale: 0.9, opacity: 0.4, sx: 0, sy: 0, sscale: 0.9, sopacity: 0.22 },
  kontak: { morph: 0, x: 0, y: 0, scale: 1.3, opacity: 0.35, sx: 0, sy: 0, sscale: 1, sopacity: 0.25 },
};

function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
  camera.position.z = 7;

  const rand = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) rand[i] = Math.random();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(sphere(COUNT), 3));
  geo.setAttribute('aLeaf', new THREE.BufferAttribute(leaf(COUNT), 3));
  geo.setAttribute('aKnot', new THREE.BufferAttribute(knot(COUNT), 3));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));

  const uniforms = {
    uMorph: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: isSmall() ? 22 : 28 },
    uPixelRatio: { value: 1 },
    uOpacity: { value: 0 },
  };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false;

  // Cincin orbit tipis untuk kesan kedalaman
  const ringPos = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) {
    const t = (i / 500) * Math.PI * 2;
    ringPos.set([Math.cos(t) * 2.5, (Math.random() - 0.5) * 0.04, Math.sin(t) * 2.5], i * 3);
  }
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPos, 3));
  const ringMat = new THREE.PointsMaterial({ color: 0x4ade80, size: 0.025, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const ring = new THREE.Points(ringGeo, ringMat);
  ring.rotation.set(1.15, 0, 0.35);

  const group = new THREE.Group();
  group.add(points, ring);
  scene.add(group);

  const sections = Object.keys(STAGES).map((id) => [document.getElementById(id), STAGES[id]]).filter(([el]) => el);
  const currentStage = () => {
    let cur = sections[0][1];
    for (const [el, stage] of sections) if (el.getBoundingClientRect().top <= innerHeight * 0.45) cur = stage;
    return cur;
  };

  const resize = () => {
    const pr = Math.min(devicePixelRatio, isSmall() ? 1.5 : 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    uniforms.uPixelRatio.value = pr;
  };
  addEventListener('resize', resize);
  resize();

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  const s = { morph: 0, x: 0, y: 0, scale: 1, opacity: 0 };
  let spin = 0;
  let first = true;
  const clock = new THREE.Clock();

  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const st = currentStage();
    const small = isSmall();
    const target = {
      morph: st.morph,
      x: small ? st.sx : st.x,
      y: small ? st.sy : st.y,
      scale: small ? st.sscale : st.scale,
      opacity: small ? st.sopacity : st.opacity,
    };
    const k = reduce || first ? 1 : 1 - Math.pow(0.002, dt);
    for (const key in s) s[key] += (target[key] - s[key]) * (key === 'opacity' && first && !reduce ? 0 : k);
    first = false;

    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;
    if (!reduce) spin += dt * 0.12;

    uniforms.uMorph.value = s.morph;
    uniforms.uOpacity.value = s.opacity;
    uniforms.uTime.value = reduce ? 0 : clock.elapsedTime;
    ringMat.opacity = s.opacity * 0.45;
    group.position.set(s.x, s.y, 0);
    group.scale.setScalar(s.scale);
    group.rotation.set(0.15 + pointer.sy * 0.2, spin + pointer.sx * 0.35, 0);
    ring.rotation.z += reduce ? 0 : dt * 0.1;

    renderer.render(scene, camera);
    if (!reduce) requestAnimationFrame(frame);
  };

  if (reduce) {
    // Tanpa animasi: gambar ulang hanya saat scroll/resize
    addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
    addEventListener('resize', () => requestAnimationFrame(frame));
  }
  requestAnimationFrame(frame);
  canvas.classList.add('ready');
}

try {
  init();
} catch (err) {
  canvas.remove();
  console.warn('Latar 3D dimatikan:', err);
}
