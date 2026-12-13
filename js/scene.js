// AERON GT-01: Persistent WebGL Automotive Studio Scene
// Adapted & transformed from the Lumen MIT Three.js + PMREM + Bloom pipeline.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const canvas = document.getElementById('gl');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => innerWidth < 900;

const BG = new THREE.Color('#080B0F');
const BLUE = new THREE.Color('#7ADFFF');
const VOLT = new THREE.Color('#CBFF42');
const SILVER = new THREE.Color('#C9D0D6');

const S = {
  hero: 0,
  storyIn: 0,
  story: 0,
  config: 0,
  cta: 0,
  intro: 0,
};

const cfgState = {
  paintColor: new THREE.Color('#171D24'),
  paintTarget: new THREE.Color('#171D24'),
  roughness: 0.24,
  targetRoughness: 0.24,
  metalness: 0.88,
  targetMetalness: 0.88,
  mode: 'range', // 'range' | 'sport' | 'track'
  orbitYaw: 0,
  orbitPitch: 0,
  targetYaw: 0.62,
  targetPitch: 0.14,
  preset: 'hero',
  view: 'exterior',
};

let renderer, composer, bloom;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    stencil: false,
  });
} catch (err) {
  document.documentElement.classList.add('no-webgl');
  window.AERON = {
    S,
    setActive: () => {},
    setPaint: () => {},
    setMode: () => {},
    setCameraPreset: () => {},
    addOrbitDelta: () => {},
    setView: () => {},
    intro: () => { S.intro = 1; },
  };
  throw err;
}

const MAX_PIXELS = isMobile() ? 1.0e6 : 2.1e6;
let quality = 1;
const targetDpr = () => {
  const budget = Math.sqrt(MAX_PIXELS / Math.max(1, innerWidth * innerHeight));
  return Math.max(0.5, Math.min(devicePixelRatio || 1, isMobile() ? 1.4 : 1.35, budget) * quality);
};

renderer.setPixelRatio(targetDpr());
renderer.setSize(innerWidth, innerHeight, false);
renderer.setClearColor(BG, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = BG;
scene.fog = new THREE.FogExp2('#080B0F', 0.042);

const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.35, 9.6);

// ---------- Studio Softbox Radiance Environment (PMREM) ----------
function buildEnv() {
  const env = new THREE.Scene();
  env.background = new THREE.Color('#05070a');
  const box = (w, h, color, intensity, pos) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      })
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  box(14, 2.4, '#F5F7F8', 3.4, [0, 8, 1.2]);   // Overhead architectural strip
  box(12, 1.0, '#7ADFFF', 3.6, [-7.5, 2.5, -2.5]); // Electric blue left softbox
  box(10, 1.0, '#C9D0D6', 2.4, [7.5, 2.8, 2.5]);   // Brushed silver right kicker
  box(8, 0.8, '#CBFF42', 1.4, [0, 3.2, -8.5]);     // Subtle volt rim accent
  box(16, 1.4, '#7ADFFF', 0.8, [0, -6.5, 2.0]);    // Floor studio bounce
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.04).texture;
  pmrem.dispose();
  return tex;
}
scene.environment = buildEnv();

// ---------- Direct Studio Lights ----------
const keyLight = new THREE.DirectionalLight('#F5F7F8', 2.7);
keyLight.position.set(4.5, 7.5, 5.5);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight('#7ADFFF', 1.15);
fillLight.position.set(-5.0, 2.5, 4.5);
scene.add(fillLight);

const rimLight = new THREE.SpotLight('#7ADFFF', 22, 26, Math.PI * 0.38, 0.7, 1.2);
rimLight.position.set(-5.5, 4.2, -4.5);
scene.add(rimLight);

const underGlow = new THREE.PointLight('#7ADFFF', 2.2, 8, 1.5);
underGlow.position.set(0, -0.35, 0);
scene.add(underGlow);

// ---------- World Container ----------
const world = new THREE.Group();
scene.add(world);

const carRoot = new THREE.Group();
world.add(carRoot);

const chassisGroup = new THREE.Group();
carRoot.add(chassisGroup);

// ---------- Materials ----------
const bodyMat = new THREE.MeshPhysicalMaterial({
  color: cfgState.paintColor,
  metalness: cfgState.metalness,
  roughness: cfgState.roughness,
  clearcoat: 1.0,
  clearcoatRoughness: 0.06,
  envMapIntensity: 1.45,
});

const carbonMat = new THREE.MeshStandardMaterial({
  color: '#0d1117',
  metalness: 0.55,
  roughness: 0.34,
  envMapIntensity: 1.1,
});

const silverMat = new THREE.MeshStandardMaterial({
  color: '#C9D0D6',
  metalness: 0.96,
  roughness: 0.16,
  envMapIntensity: 1.5,
});

const glassMat = new THREE.MeshPhysicalMaterial({
  color: '#0c1520',
  metalness: 0.25,
  roughness: 0.05,
  clearcoat: 1.0,
  transparent: true,
  opacity: 0.9,
  envMapIntensity: 1.8,
});

const drlMat = new THREE.MeshBasicMaterial({ color: BLUE.clone().multiplyScalar(2.4) });
const tailMat = new THREE.MeshBasicMaterial({ color: BLUE.clone().multiplyScalar(2.2) });
const caliperMat = new THREE.MeshStandardMaterial({
  color: '#7ADFFF',
  emissive: '#7ADFFF',
  emissiveIntensity: 0.45,
  metalness: 0.4,
  roughness: 0.3,
});

// ---------- Sculpted GT-01 Monocoque Body ----------
function createBodyMesh() {
  // Smooth aerodynamic side-profile silhouette extruded along Z, then centered
  const shape = new THREE.Shape();
  shape.moveTo(-2.38, 0.18);
  shape.bezierCurveTo(-2.36, 0.44, -2.05, 0.56, -1.55, 0.63); // Front nose & hood
  shape.bezierCurveTo(-1.12, 0.69, -0.78, 0.72, -0.45, 0.98); // Windshield base
  shape.bezierCurveTo(-0.08, 1.24, 0.48, 1.25, 0.98, 1.02);  // Canopy crest
  shape.bezierCurveTo(1.42, 0.82, 1.88, 0.77, 2.24, 0.72);   // Fastback tail
  shape.bezierCurveTo(2.38, 0.68, 2.42, 0.48, 2.36, 0.24);   // Rear fascia
  shape.lineTo(1.88, 0.18);
  shape.lineTo(-2.38, 0.18);

  const extrudeSettings = {
    depth: 1.76,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.09,
    bevelSegments: 5,
    curveSegments: 32,
  };
  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geo.translate(0, 0, -0.88);
  const mesh = new THREE.Mesh(geo, bodyMat);
  chassisGroup.add(mesh);

  // Sculpted front & rear fender haunches
  const haunchGeo = new THREE.SphereGeometry(0.56, 24, 18);
  haunchGeo.scale(1.35, 0.52, 0.68);
  [
    [-1.42, 0.46, 0.72],
    [-1.42, 0.46, -0.72],
    [1.36, 0.54, 0.74],
    [1.36, 0.54, -0.74],
  ].forEach(([x, y, z]) => {
    const h = new THREE.Mesh(haunchGeo, bodyMat);
    h.position.set(x, y, z);
    chassisGroup.add(h);
  });

  // Smoked Glass Panoramic Canopy
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(-0.76, 0.72);
  canopyShape.bezierCurveTo(-0.32, 1.18, 0.42, 1.24, 0.96, 1.02);
  canopyShape.bezierCurveTo(1.32, 0.86, 1.56, 0.76, 1.68, 0.72);
  canopyShape.lineTo(-0.76, 0.72);

  const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, {
    depth: 1.34,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 24,
  });
  canopyGeo.translate(0, 0, -0.67);
  const canopy = new THREE.Mesh(canopyGeo, glassMat);
  canopy.position.y = 0.03;
  chassisGroup.add(canopy);

  // Carbon Lower Splitter, Side Skirts & Rear Venturi Diffuser
  const skirtGeo = new THREE.BoxGeometry(4.78, 0.11, 1.98);
  const skirt = new THREE.Mesh(skirtGeo, carbonMat);
  skirt.position.set(0.02, 0.16, 0);
  chassisGroup.add(skirt);

  // Front Aero Blade Lip
  const lipGeo = new THREE.BoxGeometry(0.45, 0.06, 2.02);
  const lip = new THREE.Mesh(lipGeo, silverMat);
  lip.position.set(-2.34, 0.14, 0);
  chassisGroup.add(lip);

  // Rear Diffuser Vertical Fins
  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.03), carbonMat);
    fin.position.set(2.28, 0.19, i * 0.24);
    chassisGroup.add(fin);
  }

  // Full-width Front LED DRL Blade
  const frontBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.028, 1.82), drlMat);
  frontBlade.position.set(-2.46, 0.39, 0);
  chassisGroup.add(frontBlade);

  // Side DRL Matrix Projectors
  [-0.78, 0.78].forEach((z) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.18), drlMat);
    pod.position.set(-2.32, 0.43, z);
    chassisGroup.add(pod);
  });

  // Full-width Rear LED Lightbar
  const rearBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.032, 1.86), tailMat);
  rearBlade.position.set(2.41, 0.62, 0);
  chassisGroup.add(rearBlade);
}
createBodyMesh();

// ---------- Active Deployable Rear Wing ----------
const rearWingGroup = new THREE.Group();
rearWingGroup.position.set(2.12, 0.76, 0);
chassisGroup.add(rearWingGroup);

const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.032, 1.72), carbonMat);
wingBlade.position.set(0.1, 0.09, 0);
rearWingGroup.add(wingBlade);

const wingEdge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.036, 1.72), silverMat);
wingEdge.position.set(0.27, 0.09, 0);
rearWingGroup.add(wingEdge);

[-0.45, 0.45].forEach((z) => {
  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.03), silverMat);
  strut.position.set(0.04, 0.02, z);
  rearWingGroup.add(strut);
});

// ---------- 4 Forged Turbine Wheels ----------
const wheelSpinners = [];
function createWheels() {
  const tireGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.28, 36);
  tireGeo.rotateX(Math.PI / 2);

  const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.29, 28);
  rimGeo.rotateX(Math.PI / 2);

  const discGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.06, 24);
  discGeo.rotateX(Math.PI / 2);

  const positions = [
    [-1.44, 0.37, 0.89],
    [-1.44, 0.37, -0.89],
    [1.40, 0.37, 0.91],
    [1.40, 0.37, -0.91],
  ];

  positions.forEach(([x, y, z]) => {
    const wheelMount = new THREE.Group();
    wheelMount.position.set(x, y, z);

    const spinGroup = new THREE.Group();
    wheelMount.add(spinGroup);

    const tire = new THREE.Mesh(tireGeo, new THREE.MeshStandardMaterial({ color: '#090b0f', roughness: 0.72, metalness: 0.1 }));
    spinGroup.add(tire);

    const rim = new THREE.Mesh(rimGeo, new THREE.MeshStandardMaterial({ color: '#171D24', metalness: 0.85, roughness: 0.25 }));
    spinGroup.add(rim);

    // 5 Twin Turbine Spokes
    for (let s = 0; s < 5; s++) {
      const angle = (s / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.46, 0.30), silverMat);
      spoke.rotation.z = angle;
      spinGroup.add(spoke);
    }

    const disc = new THREE.Mesh(discGeo, silverMat);
    spinGroup.add(disc);

    // Brake Caliper (fixed, does not spin)
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.12), caliperMat);
    caliper.position.set(x < 0 ? 0.12 : -0.12, 0.06, z > 0 ? 0.04 : -0.04);
    wheelMount.add(caliper);

    carRoot.add(wheelMount);
    wheelSpinners.push(spinGroup);
  });
}
createWheels();

// ---------- Reflective Studio Turntable & Telemetry Ring ----------
const floorGroup = new THREE.Group();
carRoot.add(floorGroup);

const turntable = new THREE.Mesh(
  new THREE.CylinderGeometry(3.4, 3.4, 0.04, 64),
  new THREE.MeshStandardMaterial({
    color: '#0a0e13',
    metalness: 0.82,
    roughness: 0.22,
    envMapIntensity: 1.15,
  })
);
turntable.position.y = -0.02;
floorGroup.add(turntable);

const ringGeo = new THREE.RingGeometry(3.22, 3.26, 96);
ringGeo.rotateX(-Math.PI / 2);
const ringMat = new THREE.MeshBasicMaterial({
  color: BLUE,
  transparent: true,
  opacity: 0.55,
  side: THREE.DoubleSide,
});
const ringMesh = new THREE.Mesh(ringGeo, ringMat);
ringMesh.position.y = 0.005;
floorGroup.add(ringMesh);

// ---------- Wind-Tunnel Laminar Airflow Particles ----------
const P_COUNT = isMobile() ? 550 : 1100;
const pPos = new Float32Array(P_COUNT * 3);
const pSeed = new Float32Array(P_COUNT);
for (let i = 0; i < P_COUNT; i++) {
  pPos[i * 3] = (Math.random() - 0.5) * 9.5;
  pPos[i * 3 + 1] = 0.12 + Math.random() * 1.6;
  pPos[i * 3 + 2] = (Math.random() - 0.5) * 3.8;
  pSeed[i] = Math.random();
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));

const pUniforms = {
  uTime: { value: 0 },
  uSpeed: { value: 1.0 },
  uColor: { value: BLUE.clone() },
  uAlpha: { value: 0.65 },
  uPx: { value: renderer.getPixelRatio() },
};

const pMat = new THREE.ShaderMaterial({
  uniforms: pUniforms,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
    attribute float aSeed;
    uniform float uTime;
    uniform float uSpeed;
    uniform float uPx;
    varying float vFade;
    void main() {
      vec3 pos = position;
      float travel = mod(pos.x + uTime * uSpeed * (0.9 + aSeed * 0.7) + 4.75, 9.5) - 4.75;
      pos.x = travel;
      // Aerodynamic lift curve over the canopy
      float overCar = smoothstep(2.4, 0.0, abs(travel)) * smoothstep(1.3, 0.2, abs(pos.z));
      pos.y += overCar * 0.45;
      vec4 mv = modelViewMatrix * vec4(pos, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = (2.2 + aSeed * 2.4) * uPx * (8.0 / max(2.0, -mv.z));
      vFade = smoothstep(-4.75, -3.0, travel) * (1.0 - smoothstep(3.0, 4.75, travel));
    }
  `,
  fragmentShader: /* glsl */`
    uniform vec3 uColor;
    uniform float uAlpha;
    varying float vFade;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      if (d > 0.5) discard;
      float soft = smoothstep(0.5, 0.0, d);
      gl_FragColor = vec4(uColor, soft * vFade * uAlpha);
    }
  `,
});
const airflow = new THREE.Points(pGeo, pMat);
carRoot.add(airflow);

// ---------- Post-Processing Composer ----------
composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.42, 0.55, 0.88);
composer.addPass(bloom);
composer.addPass(new OutputPass());

let useBloom = !isMobile();

// ---------- Pointer Parallax ----------
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
if (matchMedia('(pointer: fine)').matches) {
  addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / innerWidth - 0.5) * 2;
    mouse.y = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });
}

// ---------- Resize & Adaptive Performance ----------
function resize() {
  const w = innerWidth;
  const h = innerHeight;
  renderer.setPixelRatio(targetDpr());
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 46 : 34;
  camera.updateProjectionMatrix();
  pUniforms.uPx.value = renderer.getPixelRatio();
}
addEventListener('resize', resize);
resize();

// ---------- Public Control API ----------
let active = true;
const configEl = document.getElementById('configViewport');

window.AERON = {
  S,
  setActive: (v) => { active = v; },
  setPaint: (hex, roughness = 0.24, metalness = 0.88) => {
    cfgState.paintTarget.set(hex);
    cfgState.targetRoughness = roughness;
    cfgState.targetMetalness = metalness;
  },
  setMode: (mode) => {
    cfgState.mode = mode;
  },
  setCameraPreset: (preset) => {
    cfgState.preset = preset;
    if (preset === 'hero') { cfgState.targetYaw = 0.62; cfgState.targetPitch = 0.14; }
    else if (preset === 'side') { cfgState.targetYaw = 0.0; cfgState.targetPitch = 0.08; }
    else if (preset === 'rear') { cfgState.targetYaw = 2.45; cfgState.targetPitch = 0.16; }
    else if (preset === 'top') { cfgState.targetYaw = 0.45; cfgState.targetPitch = 0.62; }
  },
  addOrbitDelta: (dx, dy) => {
    cfgState.targetYaw += dx * 0.008;
    cfgState.targetPitch = Math.max(-0.04, Math.min(0.75, cfgState.targetPitch + dy * 0.004));
  },
  setView: (view) => {
    cfgState.view = view;
  },
  intro: () => {
    if (reduce) { S.intro = 1; return; }
    const start = performance.now();
    const step = (now) => {
      S.intro = Math.min(1, (now - start) / 1400);
      if (S.intro < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
};

// ---------- Frame Loop ----------
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const clock = new THREE.Clock();
let t = 0;
let wheelAngle = 0;
const cur = {
  x: 1.5,
  y: -0.2,
  s: 1,
  ry: 0.6,
  rx: 0.12,
  rideY: 0,
  wingLift: 0,
  wingTilt: 0,
  flowSpeed: 1,
};

const targetLightColor = new THREE.Color().copy(BLUE);
const currentLightColor = new THREE.Color().copy(BLUE);

let acc = 0, frames = 0, settle = 0;
function adapt(dt) {
  if (settle > 0) { settle -= dt; return; }
  acc += dt;
  frames++;
  if (acc < 1.5) return;
  const avg = acc / frames;
  acc = 0;
  frames = 0;
  if (avg > 1 / 48) {
    if (quality > 0.6) {
      quality = Math.max(0.6, quality * 0.8);
      resize();
    } else if (useBloom) {
      useBloom = false;
    }
    settle = 0.6;
  }
}

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!active) return;
  t += reduce ? dt * 0.1 : dt;

  const mob = isMobile();
  mouse.sx = lerp(mouse.sx, mouse.x, 0.06);
  mouse.sy = lerp(mouse.sy, mouse.y, 0.06);

  const heroP = ease(clamp01(S.hero));
  const storyIn = ease(clamp01(S.storyIn));
  const storyP = clamp01(S.story);
  const ctaP = ease(clamp01(S.cta));
  const introP = ease(clamp01(S.intro));

  // Automatically detect when #configViewport is visibly framed in the viewport
  let cfgRect = null;
  let cfgTarget = 0;
  if (configEl) {
    cfgRect = configEl.getBoundingClientRect();
    const visibleH = Math.min(innerHeight, cfgRect.bottom) - Math.max(0, cfgRect.top);
    if (visibleH > Math.min(220, cfgRect.height * 0.45)) cfgTarget = 1;
  }
  S.config = lerp(S.config, cfgTarget, 0.14);
  const cfgP = ease(clamp01(S.config));

  // Target world framing across Hero -> Story -> Configurator -> Final Experience
  let tx = mob ? 0 : 1.85;
  let ty = mob ? 1.48 : -0.32;
  let ts = mob ? 0.50 : 0.84;
  let tryRot = 0.58 + Math.sin(t * 0.25) * 0.06 + mouse.sx * 0.16;
  let trxRot = 0.14 + mouse.sy * 0.05;

  // Drift away slightly after hero statement
  tx = lerp(tx, mob ? 0 : 2.15, heroP);
  ty = lerp(ty, mob ? 1.55 : -0.48, heroP);
  ts = lerp(ts, mob ? 0.42 : 0.66, heroP);
  tryRot = lerp(tryRot, 1.35, heroP);

  // Story stage choreography (4 stages across 0..3)
  const stX = mob ? 0 : 1.72;
  const stY = mob ? 1.25 : -0.22;
  const stS = mob ? 0.48 : 0.82;
  tx = lerp(tx, stX, storyIn);
  ty = lerp(ty, stY, storyIn);
  ts = lerp(ts, stS, storyIn);
  const storyRot = 0.25 + storyP * 1.95; // Smoothly sweeps front 3/4 -> side -> rear aero -> canopy
  const storyPitch = 0.12 + Math.sin((storyP / 3) * Math.PI) * 0.14;
  tryRot = lerp(tryRot, storyRot + mouse.sx * 0.14, storyIn);
  trxRot = lerp(trxRot, storyPitch, storyIn);

  // Configurator projection directly into #configViewport DOM bounding rect
  if (cfgP > 0.02 && cfgRect) {
    const ndcX = ((cfgRect.left + cfgRect.width * 0.5) / innerWidth) * 2 - 1;
    const ndcY = -(((cfgRect.top + cfgRect.height * 0.5) / innerHeight) * 2 - 1);
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
    const halfW = halfH * camera.aspect;
    const boxWorldW = (cfgRect.width / innerWidth) * halfW * 2;
    const cfgScale = Math.min(0.84, Math.max(0.32, boxWorldW / 7.8));
    tx = lerp(tx, ndcX * halfW, cfgP);
    ty = lerp(ty, ndcY * halfH - 0.16 * cfgScale, cfgP);
    ts = lerp(ts, cfgScale, cfgP);

    cfgState.orbitYaw = lerp(cfgState.orbitYaw, cfgState.targetYaw, 0.09);
    cfgState.orbitPitch = lerp(cfgState.orbitPitch, cfgState.targetPitch, 0.09);
    tryRot = lerp(tryRot, cfgState.orbitYaw, cfgP);
    trxRot = lerp(trxRot, cfgState.orbitPitch, cfgP);
  }

  // Final Experience: centered dramatic rise below headline copy
  tx = lerp(tx, 0, ctaP);
  ty = lerp(ty, mob ? -1.12 : -1.35, ctaP);
  ts = lerp(ts, mob ? 0.56 : 0.96, ctaP);
  tryRot = lerp(tryRot, 0.42 + mouse.sx * 0.18, ctaP);
  trxRot = lerp(trxRot, 0.09, ctaP);

  // Intro scale in
  ts *= lerp(0.76, 1, introP);

  cur.x = lerp(cur.x, tx, 0.09);
  cur.y = lerp(cur.y, ty, 0.09);
  cur.s = lerp(cur.s, ts, 0.09);
  cur.ry = lerp(cur.ry, tryRot, 0.08);
  cur.rx = lerp(cur.rx, trxRot, 0.08);

  world.position.set(cur.x, cur.y, 0);
  world.scale.setScalar(cur.s);
  carRoot.rotation.y = cur.ry;
  carRoot.rotation.x = cur.rx;

  // Material + Mode physics interpolation
  bodyMat.color.lerp(cfgState.paintTarget, 0.08);
  bodyMat.roughness = lerp(bodyMat.roughness, cfgState.targetRoughness, 0.08);
  bodyMat.metalness = lerp(bodyMat.metalness, cfgState.targetMetalness, 0.08);

  const isTrack = cfgState.mode === 'track' || (storyIn > 0.5 && storyP > 1.6 && storyP < 2.5);
  const isSport = cfgState.mode === 'sport';

  const targetRide = isTrack ? -0.05 : isSport ? -0.025 : 0;
  const targetWingLift = isTrack ? 0.11 : isSport ? 0.05 : 0;
  const targetWingTilt = isTrack ? -0.24 : isSport ? -0.1 : 0;
  const targetFlow = isTrack ? 3.2 : isSport ? 1.8 : 1.0 + heroP * 0.9;

  cur.rideY = lerp(cur.rideY, targetRide, 0.08);
  cur.wingLift = lerp(cur.wingLift, targetWingLift, 0.08);
  cur.wingTilt = lerp(cur.wingTilt, targetWingTilt, 0.08);
  cur.flowSpeed = lerp(cur.flowSpeed, targetFlow, 0.06);

  chassisGroup.position.y = cur.rideY;
  rearWingGroup.position.y = 0.76 + cur.wingLift;
  rearWingGroup.rotation.z = cur.wingTilt;

  // Lighting color shift: Electric Blue (Range) -> Silver/Blue (Sport) -> Volt Green (Track)
  targetLightColor.copy(isTrack ? VOLT : isSport ? SILVER : BLUE);
  currentLightColor.lerp(targetLightColor, 0.06);

  ringMat.color.copy(currentLightColor);
  underGlow.color.copy(currentLightColor);
  rimLight.color.copy(isTrack ? VOLT : BLUE);
  caliperMat.color.copy(isTrack ? VOLT : BLUE);
  caliperMat.emissive.copy(isTrack ? VOLT : BLUE);
  tailMat.color.copy(isTrack ? VOLT : BLUE).multiplyScalar(2.1);
  drlMat.color.copy(BLUE).multiplyScalar(2.2 * introP);

  // Spin wheels proportionally to airflow/mode
  const wheelRate = reduce ? 0 : (0.55 + cur.flowSpeed * 0.95);
  wheelAngle += dt * wheelRate;
  wheelSpinners.forEach((w) => { w.rotation.z = wheelAngle; });

  pUniforms.uTime.value = t;
  pUniforms.uSpeed.value = cur.flowSpeed;
  pUniforms.uColor.value.copy(currentLightColor);
  pUniforms.uAlpha.value = (cfgState.view === 'interior' && cfgP > 0.5) ? 0.0 : 0.62 * introP;

  camera.position.x = mouse.sx * 0.18;
  camera.position.y = 1.35 - mouse.sy * 0.12;
  camera.lookAt(0, 0, 0);

  bloom.strength = lerp(0.36, 0.56, ctaP + (isTrack ? 0.15 : 0));
  if (useBloom) composer.render();
  else renderer.render(scene, camera);

  adapt(dt);
}

frame();
document.documentElement.classList.add('gl-ready');
window.dispatchEvent(new Event('aeron:ready'));
