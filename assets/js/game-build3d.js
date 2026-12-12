/*
 * Game 3: Build-a-PC in 3D (Three.js)
 *
 *   Desk view   - monitor, keyboard, mouse, speakers and the system unit. Click the system unit to look closer.
 *   Back view   - the ports on the back of the system unit.
 *   Inside view - the open system unit, where parts go into their slots.
 *
 *   1. Build: pick a part in the list, then click a glowing box to put it there.
 *   2. Power On test: checks for missing parts, parts in the wrong slot, and loose cables.
 *   3. Troubleshooting: scenarios from the database break the same computer; the learner finds and fixes the fault.
 *
 * The system unit, monitor and keyboard come from a realistic 3D model (assets/models/pc.glb, loaded with GLTFLoader).
 * If that file cannot be loaded, every part falls back to simple shapes built in code, so the game still works.
 */
import * as THREE from 'three';

window.__bitsy3dStarted = true;
const cfg = window.BITSY;

/* Realistic PC model (optional). Any failure leaves PCMODEL = null and the simple built-in shapes are used. */
let PCMODEL = null;
if (!cfg.noWebGL) {
  try {
    // found relative to this script, so no import map entry or config value is needed
    const loaderUrl = new URL('../vendor/GLTFLoader.js', import.meta.url).href;
    const modelUrl = cfg.pcModelUrl || new URL('../models/pc.glb', import.meta.url).href;
    const mod = await import(loaderUrl);
    PCMODEL = await new mod.GLTFLoader().loadAsync(modelUrl);
  } catch (err) {
    console.warn('The realistic PC model could not be loaded. Using simple shapes instead.', err);
  }
}

if (!cfg.noWebGL) {
  try {
    main();
  } catch (err) {
    console.error(err);
    document.getElementById('game').hidden = true;
    document.getElementById('g3-fallback').hidden = false;
    const t = (window.Bitsy && window.Bitsy.T) ? window.Bitsy.T : (s => s);
    document.getElementById('g3-fallback-msg').textContent = t('The 3D scene could not start on this device (:msg).', { msg: err.message });
  }
}

function main() {
  const B = window.Bitsy, I = window.BitsyIcons, el = B.el, T = B.T;
  const LV = cfg.level;

  /* =====================================================================
   * Layout constants (metres). The system unit (case) sits on the desk.
   * Slot positions are in case coordinates: x to the open side, y up, z to the front.
   * =================================================================== */
  const C = {
    ink: 0x1d2340, dark: 0x3b4263, mid: 0x6b7190, light: 0xd9dce8, metal: 0xc7ccd9, pale: 0xeef0f6,
    pcb: 0x2e9e6b, orange: 0xff7a45, yellow: 0xffc94a, teal: 0x2bb5a0, blue: 0x3a7bfd, red: 0xe5484d,
    shell: 0x2a2f45, front: 0x343a58, wood: 0xc99a6b, leg: 0x8a6a4a, copper: 0xc9824f
  };
  const CASE_POS = new THREE.Vector3(0.55, 0.754, -0.08);   // a few millimetres above the desk, like the case feet
  const CW = PCMODEL ? 0.2504 : 0.22, CH = 0.48, CD = 0.46;   // the realistic tower is scaled to this size
  const MB = { x: -0.09, y: 0.29, z: -0.095 };          // motherboard surface centre
  const mbp = (u, v, dx) => [MB.x + (dx || 0), MB.y + v, MB.z + u];
  const NX = [1, 0, 0], NZ = [0, 0, -1];
  const MBREQ = [['mb-standoffs', 'motherboard']];

  const SLOTS = {
    'port-usb1': { label: T('USB port 1'), view: 'back', pos: [-0.072, 0.44, -0.236], size: [0.04, 0.028, 0.016], n: NZ, accepts: ['keyboard', 'mouse'] },
    'port-usb2': { label: T('USB port 2'), view: 'back', pos: [-0.072, 0.40, -0.236], size: [0.04, 0.028, 0.016], n: NZ, accepts: ['keyboard', 'mouse'] },
    'port-lan': { label: T('Ethernet (LAN) port'), view: 'back', pos: [-0.072, 0.36, -0.236], size: [0.04, 0.03, 0.016], n: NZ, accepts: [] },
    'port-hdmi': { label: T('HDMI port'), view: 'back', pos: [-0.072, 0.32, -0.236], size: [0.04, 0.028, 0.016], n: NZ, accepts: ['monitor'] },
    'port-audio': { label: T('Audio jack (green)'), view: 'back', pos: [-0.072, 0.28, -0.236], size: [0.04, 0.028, 0.016], n: NZ, accepts: ['speakers'] },
    'port-power': { label: T('Power inlet (on the power supply)'), view: 'back', pos: [-0.045, 0.05, -0.229], size: [0.046, 0.036, 0.016], n: NZ, accepts: ['power-cable'], req: [['psu-bay', 'psu']] },
    'mb-standoffs': { label: T('Motherboard mounting area'), view: 'inside', pos: [MB.x - 0.004, MB.y, MB.z], size: [0.012, 0.3, 0.24], n: NX, accepts: ['motherboard'] },
    'psu-bay': { label: T('Power supply bay (bottom back)'), view: 'inside', pos: [-0.025, 0.05, -0.15], size: [0.152, 0.088, 0.142], n: NX, accepts: ['psu'] },
    'drive-bay': { label: T('Drive bay (bottom front)'), view: 'inside', pos: [-0.04, 0.03, 0.13], size: [0.104, 0.03, 0.15], n: NX, accepts: ['hdd'] },
    'cpu-socket': { label: T('CPU socket'), view: 'inside', pos: mbp(-0.03, 0.06, 0.004), size: [0.012, 0.056, 0.056], n: NX, accepts: ['cpu'], req: MBREQ },
    'cooler-mount': { label: T('On top of the CPU'), view: 'inside', pos: mbp(-0.03, 0.06, 0.009), size: [0.02, 0.072, 0.072], n: NX, accepts: ['cpu-cooler'], req: [['cpu-socket', 'cpu']] },
    'ram-slot-1': { label: T('Memory (RAM) slot 1'), view: 'inside', pos: mbp(0.055, 0.06, 0.008), size: [0.016, 0.137, 0.012], n: NX, accepts: ['ram'], req: MBREQ },
    'ram-slot-2': { label: T('Memory (RAM) slot 2'), view: 'inside', pos: mbp(0.072, 0.06, 0.008), size: [0.016, 0.137, 0.012], n: NX, accepts: ['ram'], req: MBREQ },
    'm2-slot': { label: T('M.2 slot'), view: 'inside', pos: mbp(-0.03, -0.035, 0.004), size: [0.01, 0.026, 0.086], n: NX, accepts: ['ssd'], req: MBREQ },
    'pcie-slot': { label: T('PCIe x16 slot'), view: 'inside', pos: mbp(-0.065, -0.085, 0.008), size: [0.014, 0.014, 0.092], n: NX, accepts: ['gpu'], req: MBREQ },
    'mb-24pin': { label: T('24-pin power connector (motherboard)'), view: 'inside', pos: mbp(0.11, 0.02, 0.016), size: [0.018, 0.06, 0.016], n: NX, accepts: ['atx-24pin'], req: [['mb-standoffs', 'motherboard'], ['psu-bay', 'psu']] },
    'mb-sata': { label: T('SATA port (motherboard)'), view: 'inside', pos: mbp(0.11, -0.14, 0.008), size: [0.016, 0.02, 0.016], n: NX, accepts: ['sata-cable'], req: MBREQ },
    'hdd-sata': { label: T('SATA port (on the hard drive)'), view: 'inside', pos: [-0.06, 0.03, 0.0525], size: [0.024, 0.02, 0.012], n: NZ, accepts: ['sata-cable'], req: [['drive-bay', 'hdd']] }
  };

  /* The realistic tower has its own rear panel. Put each slot on the matching real port (positions measured from the model). */
  if (PCMODEL) {
    const at = (id, x, y, w, h, z) => { SLOTS[id].pos = [x, y, z || -0.226]; SLOTS[id].size = [w, h, 0.016]; };
    at('port-usb1', -0.1066, 0.3163, 0.014, 0.016);
    at('port-usb2', -0.0943, 0.3163, 0.014, 0.016);
    at('port-lan', -0.075, 0.3163, 0.016, 0.016);
    at('port-hdmi', -0.0166, 0.4054, 0.03, 0.013);
    at('port-audio', -0.0833, 0.3461, 0.013, 0.013);
    at('port-power', -0.0737, 0.0304, 0.042, 0.028);
  }

  const LEVELS = {
    1: {
      title: T('Connect the devices'),
      intro: T('Plug each device into the right port on the back of the system unit.'),
      tray: ['monitor', 'keyboard', 'mouse', 'speakers', 'power-cable'],
      slots: ['port-usb1', 'port-usb2', 'port-lan', 'port-hdmi', 'port-audio', 'port-power'],
      pre: { 'psu-bay': 'psu' },
      views: ['desk', 'back'], main: 'back', open: false
    },
    2: {
      title: T('Install the parts'),
      intro: T('The case is open. Put each part into the right place on the motherboard.'),
      tray: ['cpu', 'cpu-cooler', 'ram', 'ssd', 'gpu'],
      slots: ['cpu-socket', 'cooler-mount', 'ram-slot-1', 'ram-slot-2', 'm2-slot', 'pcie-slot'],
      pre: { 'port-hdmi': 'monitor', 'port-usb1': 'keyboard', 'port-usb2': 'mouse', 'port-audio': 'speakers', 'port-power': 'power-cable',
             'mb-standoffs': 'motherboard', 'psu-bay': 'psu', 'mb-24pin': 'atx-24pin' },
      views: ['desk', 'inside', 'back'], main: 'inside', open: true
    },
    3: {
      title: T('Build the whole computer'),
      intro: T('The case is empty. Install every part, then connect the power and data cables.'),
      tray: ['motherboard', 'psu', 'cpu', 'cpu-cooler', 'ram', 'gpu', 'hdd', 'atx-24pin', 'sata-cable', 'power-cable'],
      slots: ['mb-standoffs', 'psu-bay', 'drive-bay', 'cpu-socket', 'cooler-mount', 'ram-slot-1', 'ram-slot-2', 'pcie-slot',
              'mb-24pin', 'mb-sata', 'hdd-sata', 'port-power'],
      pre: { 'port-hdmi': 'monitor', 'port-usb1': 'keyboard', 'port-usb2': 'mouse', 'port-audio': 'speakers' },
      views: ['desk', 'inside', 'back'], main: 'inside', open: true
    }
  };
  const L = LEVELS[LV];

  // fit = the narrowest screen shape (width / height) that still shows the whole view
  const VIEWS = {
    desk: { label: T('Desk'), pos: [0.1, 1.6, 1.8], target: [0.1, 0.93, -0.1], fit: 1.45 },
    back: { label: T('Back'), pos: [0.22, 1.14, -1.08], target: [0.5, 0.98, -0.31], fit: 1.0 },
    inside: { label: T('Inside'), pos: [1.35, 1.15, 0.16], target: [0.5, 0.98, -0.06], fit: 1.0 }
  };

  const KIND = {
    monitor: 'device', keyboard: 'device', mouse: 'device', speakers: 'device',
    'power-cable': 'cable', 'atx-24pin': 'cable', 'sata-cable': 'cable'
  };
  const ENDS = { 'sata-cable': 2 };
  const HOME = {
    monitor: [-0.1, 0.75, -0.18], keyboard: [-0.1, 0.75, 0.12], mouse: [0.22, 0.75, 0.14], speakers: [-0.52, 0.75, -0.16]
  };
  const ATTACH = { monitor: [0, 0.24, -0.02], keyboard: [0, 0.012, -0.076], mouse: [0, 0.01, -0.056], speakers: [0.03, 0.05, -0.046] };
  const ROUTE = {
    monitor: [[-0.1, 0.82, -0.22], [-0.05, 0.756, -0.3], [0.3, 0.756, -0.37]],
    keyboard: [[0.05, 0.755, -0.05], [0.2, 0.755, -0.25], [0.34, 0.756, -0.37]],
    mouse: [[0.2, 0.755, -0.05], [0.24, 0.755, -0.3], [0.38, 0.756, -0.38]],
    speakers: [[-0.47, 0.756, -0.3], [0.0, 0.756, -0.38], [0.32, 0.758, -0.385]]
  };
  const CABLE_LOOK = {
    monitor: { r: 0.003, color: C.ink }, keyboard: { r: 0.0025, color: 0x55597a }, mouse: { r: 0.0022, color: 0x55597a },
    speakers: { r: 0.0022, color: C.pcb }, 'power-cable': { r: 0.0045, color: 0x15182a },
    'atx-24pin': { r: 0.007, color: 0x23263a }, 'sata-cable': { r: 0.0026, color: C.red }
  };
  const DEAD = ['power-cable', 'psu', 'atx-24pin', 'motherboard'];

  const nameOf = (slug) => (cfg.parts && cfg.parts[slug] ? cfg.parts[slug].name : (cfg.components[slug] ? cfg.components[slug].name : slug));
  const W = (a) => new THREE.Vector3(a[0], a[1], a[2]).add(CASE_POS);
  const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

  /* =====================================================================
   * State
   * =================================================================== */
  const placements = Object.assign({}, L.pre);           // slotId -> part slug
  const locked = new Set(Object.values(L.pre));
  const scenarios = cfg.scenarios || [];
  const st = {
    phase: 'build', selected: null, removeAsk: null, msg: null,
    pcOn: false, screen: 'off', view: 'desk',
    buildMistakes: 0, penalized: new Set(), partWrong: {},
    si: 0, fault: null, wrong: 0, hintUsed: false, results: [],
    flash: null,
    dragging: null, dockTab: 'drag'
  };

  /* =====================================================================
   * Renderer, scene, camera
   * =================================================================== */
  const stage = document.getElementById('g3-stage');
  const panel = document.getElementById('g3-panel');
  const tip = document.getElementById('g3-tooltip');
  const viewsBar = document.getElementById('g3-views');
  const dock = document.getElementById('g3-dock');

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.localClippingEnabled = true;     // used to take the side panel off the realistic case
  const canvas = renderer.domElement;
  canvas.className = 'g3-canvas';
  stage.insertBefore(canvas, stage.firstChild);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9eef6);
  const camera = new THREE.PerspectiveCamera(40, 1.6, 0.01, 30);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9ad98, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(1.2, 3, 2.2);
  scene.add(sun);
  const side = new THREE.DirectionalLight(0xffffff, 0.9);
  side.position.set(2.5, 1.4, 0.3);
  scene.add(side);
  const rear = new THREE.DirectionalLight(0xffffff, 0.7);
  rear.position.set(-0.6, 1.6, -2.5);
  scene.add(rear);

  /* ---------- small builders ---------- */
  const matCache = {};
  function mat(color, extra) {
    const key = color + (extra ? JSON.stringify(extra) : '');
    if (!matCache[key]) matCache[key] = new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.62, metalness: 0.05 }, extra || {}));
    return matCache[key];
  }
  function box(w, h, d, m, x, y, z, parent) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(mesh);
    return mesh;
  }
  function cyl(r, h, m, x, y, z, axis, parent, seg) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 24), m);
    if (axis === 'x') mesh.rotation.z = Math.PI / 2;
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(mesh);
    return mesh;
  }
  const rotors = [];   // spinning fan rotors (each spins around its own x axis)
  function rotor(parent, r, axis, x, y, z, hubColor) {
    const holder = new THREE.Group();         // points the fan the right way
    holder.position.set(x, y, z);
    if (axis === 'y') holder.rotation.z = Math.PI / 2;
    if (axis === 'z') holder.rotation.y = Math.PI / 2;
    const spin = new THREE.Group();           // turns when the computer is on
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const blade = box(0.0025, r * 0.9, r * 0.42, mat(C.light), 0, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, spin);
      blade.rotation.x = a;
    }
    cyl(r * 0.32, 0.006, mat(hubColor || C.orange), 0, 0, 0, 'x', spin);
    holder.add(spin);
    parent.add(holder);
    rotors.push(spin);
    return holder;
  }

  /* ---------- Monitor screen (drawn on a canvas) ---------- */
  const scr = document.createElement('canvas');
  scr.width = 512; scr.height = 300;
  const sx = scr.getContext('2d');
  const screenTex = new THREE.CanvasTexture(scr);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const screenTexGlb = new THREE.CanvasTexture(scr);       // same picture, for the realistic monitor
  screenTexGlb.colorSpace = THREE.SRGBColorSpace;
  const screenMatGlb = new THREE.MeshBasicMaterial({ map: screenTexGlb });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x223322, emissive: 0x000000 });
  const monLedMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000 });

  function rr(x, y, w, h, r) {
    sx.beginPath();
    sx.moveTo(x + r, y); sx.lineTo(x + w - r, y); sx.quadraticCurveTo(x + w, y, x + w, y + r);
    sx.lineTo(x + w, y + h - r); sx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    sx.lineTo(x + r, y + h); sx.quadraticCurveTo(x, y + h, x, y + h - r);
    sx.lineTo(x, y + r); sx.quadraticCurveTo(x, y, x + r, y); sx.closePath();
  }
  function drawBitsy(cx, cy, s) {
    sx.fillStyle = '#2bb5a0'; rr(cx - 36 * s, cy - 34 * s, 72 * s, 68 * s, 14 * s); sx.fill();
    sx.fillStyle = '#eafff9'; rr(cx - 26 * s, cy - 24 * s, 52 * s, 46 * s, 9 * s); sx.fill();
    sx.fillStyle = '#1d2340';
    sx.beginPath(); sx.arc(cx - 10 * s, cy - 6 * s, 5 * s, 0, 7); sx.fill();
    sx.beginPath(); sx.arc(cx + 10 * s, cy - 6 * s, 5 * s, 0, 7); sx.fill();
    sx.strokeStyle = '#1d2340'; sx.lineWidth = 4 * s; sx.lineCap = 'round';
    sx.beginPath(); sx.moveTo(cx - 10 * s, cy + 8 * s); sx.quadraticCurveTo(cx, cy + 18 * s, cx + 10 * s, cy + 8 * s); sx.stroke();
  }
  function desktopBase() {
    const g = sx.createLinearGradient(0, 0, 512, 300);
    g.addColorStop(0, '#2bb5a0'); g.addColorStop(1, '#3a7bfd');
    sx.fillStyle = g; sx.fillRect(0, 0, 512, 300);
    sx.fillStyle = 'rgba(255,255,255,.18)';
    for (let i = 0; i < 4; i++) { rr(18, 18 + i * 52, 38, 38, 8); sx.fill(); }
    sx.fillStyle = 'rgba(15,20,40,.75)'; sx.fillRect(0, 272, 512, 28);
    sx.fillStyle = '#ffc94a'; rr(8, 277, 18, 18, 4); sx.fill();
    sx.fillStyle = '#fff'; sx.font = 'bold 14px Arial'; sx.textAlign = 'right'; sx.fillText('10:30 AM', 500, 291);
  }
  function windowBox(x, y, w, h, title) {
    sx.fillStyle = 'rgba(0,0,0,.18)'; rr(x + 4, y + 6, w, h, 10); sx.fill();
    sx.fillStyle = '#fff'; rr(x, y, w, h, 10); sx.fill();
    sx.fillStyle = '#eef0f6'; rr(x, y, w, 30, 10); sx.fill(); sx.fillRect(x, y + 20, w, 10);
    sx.fillStyle = '#1d2340'; sx.font = 'bold 15px Arial'; sx.textAlign = 'left'; sx.fillText(title, x + 14, y + 20);
  }
  function setScreen(state, prog) {
    st.screen = state;
    sx.save();
    sx.textAlign = 'center';
    if (state === 'off') {
      sx.fillStyle = '#06080d'; sx.fillRect(0, 0, 512, 300);
      const g = sx.createLinearGradient(0, 0, 512, 300); g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(0.5, 'rgba(255,255,255,0)');
      sx.fillStyle = g; sx.fillRect(0, 0, 512, 300);
    } else if (state === 'nosignal') {
      sx.fillStyle = '#000'; sx.fillRect(0, 0, 512, 300);
      sx.strokeStyle = '#fff'; sx.lineWidth = 3; rr(146, 110, 220, 80, 10); sx.stroke();
      sx.fillStyle = '#fff'; sx.font = 'bold 30px Arial'; sx.fillText(T('No signal'), 256, 152);
      sx.font = '16px Arial'; sx.fillText(T('Check the video cable'), 256, 176);
    } else if (state === 'black') {
      sx.fillStyle = '#000'; sx.fillRect(0, 0, 512, 300);
      sx.fillStyle = '#aaa'; sx.fillRect(16, 16, 14, 4);
    } else if (state === 'hot') {
      sx.fillStyle = '#12050a'; sx.fillRect(0, 0, 512, 300);
      sx.fillStyle = '#e5484d'; rr(56, 80, 400, 140, 14); sx.fill();
      sx.fillStyle = '#fff'; sx.font = 'bold 26px Arial'; sx.fillText(T('WARNING'), 256, 122);
      sx.font = 'bold 18px Arial'; sx.fillText(T('CPU temperature is too high!'), 256, 156);
      sx.font = '16px Arial'; sx.fillText(T('Shutting down to protect the processor...'), 256, 186);
    } else if (state === 'noboot') {
      sx.fillStyle = '#000'; sx.fillRect(0, 0, 512, 300);
      sx.fillStyle = '#d0d0d0'; sx.font = '18px Courier New, monospace'; sx.textAlign = 'left';
      sx.fillText(T('No bootable device found.'), 20, 40);
      sx.fillText(T('Operating system not found.'), 20, 66);
      sx.fillText(T('Insert boot disk and press any key_'), 20, 92);
    } else if (state === 'boot') {
      sx.fillStyle = '#0f1630'; sx.fillRect(0, 0, 512, 300);
      drawBitsy(256, 118, 1.1);
      sx.fillStyle = '#fff'; sx.font = 'bold 26px Arial'; sx.fillText('Bitsy OS', 256, 200);
      sx.fillStyle = 'rgba(255,255,255,.2)'; rr(156, 222, 200, 10, 5); sx.fill();
      sx.fillStyle = '#ffc94a'; rr(156, 222, Math.max(10, 200 * (prog || 0)), 10, 5); sx.fill();
    } else {
      desktopBase();
      if (state === 'video') {
        windowBox(110, 46, 300, 190, T('Video player'));
        sx.fillStyle = '#1d2340'; sx.fillRect(122, 84, 276, 140);
        sx.fillStyle = '#fff'; sx.beginPath(); sx.moveTo(245, 128); sx.lineTo(245, 180); sx.lineTo(285, 154); sx.closePath(); sx.fill();
        sx.fillStyle = '#ff7a45'; sx.fillRect(122, 214, 120, 6);
      } else if (state === 'typing') {
        windowBox(110, 46, 300, 190, T('Notes'));
        sx.fillStyle = '#6b7190'; sx.font = '17px Arial'; sx.textAlign = 'left'; sx.fillText(T('Type here:'), 128, 104);
        sx.fillStyle = '#1d2340'; sx.fillRect(128, 116, 3, 24);
      } else {
        windowBox(130, 70, 260, 140, T('Welcome'));
        drawBitsy(196, 150, 0.6);
        sx.fillStyle = '#1d2340'; sx.font = 'bold 18px Arial'; sx.textAlign = 'left';
        sx.fillText(T('It works!'), 236, 140);
        sx.font = '15px Arial'; sx.fillText(T('Your computer started.'), 236, 164);
      }
    }
    sx.restore();
    screenTex.needsUpdate = true;
    screenTexGlb.needsUpdate = true;
    monLedMat.emissive.setHex(state === 'off' && !st.pcOn ? 0x000000 : 0x2bb5a0);
  }

  /* =====================================================================
   * Realistic model: cut the glTF into game-sized pieces
   * (units are metres, y up, front of every piece faces +z)
   * =================================================================== */
  const PC = {};
  let towerLight = null;
  if (PCMODEL) {
    PCMODEL.scene.updateMatrixWorld(true);
    // takes the meshes of one node, bakes their position into the geometry and applies matrix M
    const grab = (nodeName, M) => {
      const out = new THREE.Group();
      const node = PCMODEL.scene.getObjectByName(nodeName);
      if (!node) throw new Error('model part missing: ' + nodeName);
      node.traverse(o => {
        if (!o.isMesh) return;
        const geo = o.geometry.clone();
        geo.applyMatrix4(o.matrixWorld);
        geo.applyMatrix4(M);
        geo.computeBoundingBox();
        geo.computeBoundingSphere();
        const mt = o.material.clone();
        mt.metalness = Math.min(mt.metalness || 0, 0.15);   // there is no reflection map in the scene, so metal would look black
        const m = new THREE.Mesh(geo, mt);
        m.userData.srcName = o.material.name;
        out.add(m);
      });
      return out;
    };
    const xf = (sx, sy, sz, tx, ty, tz) =>
      new THREE.Matrix4().makeScale(sx, sy, sz).multiply(new THREE.Matrix4().makeTranslation(tx, ty, tz));
    const hasName = (g, n) => g.children.find(m => m.userData.srcName === n);

    // monitor: origin = middle of the base on the desk
    PC.monitor = grab('pc_monitor', xf(0.6, 0.6, 0.6, 0, 0.0118, -0.008));
    const scrMesh = hasName(PC.monitor, 'Screen');
    if (scrMesh) { scrMesh.material = screenMatGlb; scrMesh.userData.keepMat = true; }
    // keyboard: origin = middle of the keyboard on the desk
    PC.keyboard = grab('pc_keyboard', xf(0.46, 0.46, 0.46, 0.0125, 0.0118, -0.442));
    // system unit: origin = bottom middle of the case; width/height/depth match the slot layout
    const TM = xf(CW / 0.3532, CH / 0.6773, CD / 0.906, 0.72196, 0.0118, -0.08695);   // depth runs from the recessed rear plate to the front
    PC.towerFront = grab('pc_tower_front', TM);
    PC.towerShell = grab('pc_tower_shell', TM);
    [PC.towerFront, PC.towerShell].forEach(g => g.children.forEach(m => {
      if (m.userData.srcName !== 'LightMat') m.material.color.multiplyScalar(1.5);   // the original black is hard to read in this bright room
    }));
    const lm = hasName(PC.towerFront, 'LightMat');
    if (lm) towerLight = lm.material;
  }

  /* =====================================================================
   * Static scene: floor, desk and the case shell
   * =================================================================== */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), mat(0xe4ddd0));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const desk = new THREE.Group();
  box(1.6, 0.04, 0.8, mat(C.wood), 0, 0.73, 0, desk);
  [[-0.76, -0.36], [0.76, -0.36], [-0.76, 0.36], [0.76, 0.36]].forEach(p => box(0.04, 0.71, 0.04, mat(C.leg), p[0], 0.355, p[1], desk));
  // a mug and a notebook, just for a friendly desk
  cyl(0.035, 0.09, mat(C.orange), -0.68, 0.795, 0.02, null, desk);
  box(0.16, 0.012, 0.22, mat(0xffffff), -0.5, 0.756, 0.22, desk).rotation.y = -0.3;
  scene.add(desk);

  const caseShell = new THREE.Group();
  caseShell.position.copy(CASE_POS);
  caseShell.userData.pick = { type: 'case' };
  if (PCMODEL) {
    // ---- realistic case ----
    caseShell.add(PC.towerFront);
    const shell = PC.towerShell.children[0];
    const outer = new THREE.Mesh(shell.geometry, shell.material);
    if (L.open) {
      // take the right side panel off: cut it away, and show the inside of the other walls in plain dark metal
      outer.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), CASE_POS.x + CW / 2 - 0.012)];
      const inner = new THREE.Mesh(shell.geometry, new THREE.MeshStandardMaterial({ color: 0x2c3040, roughness: 0.85, metalness: 0.1, side: THREE.BackSide }));
      caseShell.add(inner);
    }
    caseShell.add(outer);
    // HDMI port (the real panel only has older video ports): a small black port on a free expansion slot
    box(0.03, 0.011, 0.005, mat(0x0c0e12), SLOTS['port-hdmi'].pos[0], SLOTS['port-hdmi'].pos[1], -CD / 2 - 0.001, caseShell);
    box(0.034, 0.015, 0.002, mat(0x9aa0ad), SLOTS['port-hdmi'].pos[0], SLOTS['port-hdmi'].pos[1], -CD / 2 - 0.0005, caseShell);
    // rear exhaust fan inside the case (behind the round vent on the back panel)
    const exhaust = new THREE.Group();
    box(0.14, 0.14, 0.02, mat(C.dark), 0, 0, 0, exhaust);
    rotor(exhaust, 0.058, 'z', 0, 0, 0.012, C.ink);
    exhaust.position.set(0.049, 0.217, -CD / 2 + 0.013);
    caseShell.add(exhaust);
  } else {
  const shellM = mat(C.shell), frontM = mat(C.front);
  box(0.006, CH, CD, shellM, -CW / 2 + 0.003, CH / 2, 0, caseShell);            // left wall (behind the motherboard)
  box(CW, 0.006, CD, shellM, 0, CH - 0.003, 0, caseShell);                       // top
  box(CW, 0.006, CD, shellM, 0, 0.003, 0, caseShell);                            // bottom
  box(CW, CH, 0.014, frontM, 0, CH / 2, CD / 2 - 0.007, caseShell);              // front
  box(CW, CH - 0.1, 0.006, shellM, 0, 0.1 + (CH - 0.1) / 2, -CD / 2 + 0.003, caseShell); // back (upper)
  box(0.055, 0.1, 0.006, shellM, CW / 2 - 0.0275, 0.05, -CD / 2 + 0.003, caseShell);      // back (beside the power supply opening)
  if (!L.open) box(0.006, CH, CD, shellM, CW / 2 - 0.003, CH / 2, 0, caseShell);         // right side panel (closed case)
  // front panel details
  box(0.006, CH - 0.06, 0.003, mat(C.teal), -CW / 2 + 0.02, CH / 2, CD / 2 + 0.0005, caseShell);
  cyl(0.013, 0.006, mat(C.metal, { metalness: 0.5 }), 0.03, CH - 0.05, CD / 2 + 0.002, 'z', caseShell);
  box(0.012, 0.004, 0.003, ledMat, -0.01, CH - 0.05, CD / 2 + 0.001, caseShell);
  box(0.014, 0.006, 0.004, mat(C.ink), 0.03, CH - 0.09, CD / 2 + 0.001, caseShell);
  box(0.014, 0.006, 0.004, mat(C.ink), 0.05, CH - 0.09, CD / 2 + 0.001, caseShell);
  [[-0.09, -0.2], [0.09, -0.2], [-0.09, 0.2], [0.09, 0.2]].forEach(p => box(0.03, 0.008, 0.03, mat(C.ink), p[0], -0.004, p[1], caseShell));
  // back panel: I/O shield and port shells
  box(0.06, 0.21, 0.002, mat(C.metal, { metalness: 0.4 }), -0.072, 0.36, -CD / 2 - 0.001, caseShell);
  [['port-usb1', C.blue], ['port-usb2', C.blue], ['port-lan', C.ink], ['port-hdmi', C.ink], ['port-audio', C.pcb]].forEach(([id, col]) => {
    const s = SLOTS[id];
    box(s.size[0] * 0.62, s.size[1] * 0.5, 0.004, mat(col), s.pos[0], s.pos[1], -CD / 2 - 0.003, caseShell);
  });
  for (let i = 0; i < 6; i++) box(0.012, 0.09, 0.002, mat(C.metal, { metalness: 0.4 }), -0.04 + i * 0.017, 0.19, -CD / 2 - 0.001, caseShell);
  cyl(0.042, 0.003, mat(C.ink), 0.045, 0.37, -CD / 2 - 0.001, 'z', caseShell);
  // rear exhaust fan inside the case
  const exhaust = new THREE.Group();
  box(0.08, 0.08, 0.022, mat(C.dark), 0, 0, 0, exhaust);
  rotor(exhaust, 0.034, 'z', 0, 0, 0.013, C.ink);
  exhaust.position.set(0.045, 0.37, -CD / 2 + 0.017);
  caseShell.add(exhaust);
  }
  scene.add(caseShell);

  function showPowerLight(on) {          // the green stripe on the realistic case glows only when the computer is on
    if (!towerLight) return;
    towerLight.emissive.setHex(on ? 0x28ff0c : 0x0a1f08);
    towerLight.emissiveIntensity = on ? 1 : 0.15;
    towerLight.color.setHex(on ? 0x0dff40 : 0x0f2a14);
  }
  showPowerLight(false);

  const dyn = new THREE.Group();      // parts and cables that change
  scene.add(dyn);
  const staticRotors = rotors.length;

  /* =====================================================================
   * Part models (origin = the slot's mount point; motherboard parts face +x)
   * =================================================================== */
  const BUILD = {
    monitor() {
      const g = new THREE.Group();
      box(0.22, 0.012, 0.15, mat(C.dark), 0, 0.006, 0, g);
      box(0.04, 0.17, 0.025, mat(C.dark), 0, 0.095, -0.03, g);
      box(0.56, 0.34, 0.03, mat(C.dark), 0, 0.33, 0, g);
      const scrMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.53, 0.31), screenMat);
      scrMesh.position.set(0, 0.33, 0.0155);
      scrMesh.userData.keepMat = true;
      g.add(scrMesh);
      const led = box(0.008, 0.004, 0.002, monLedMat, 0.25, 0.168, 0.0155, g);
      led.userData.keepMat = true;
      return g;
    },
    keyboard() {
      const g = new THREE.Group();
      box(0.44, 0.022, 0.15, mat(C.dark), 0, 0.011, 0, g);
      const keyGeo = new THREE.BoxGeometry(0.022, 0.008, 0.022);
      const keys = new THREE.InstancedMesh(keyGeo, mat(C.light), 75);
      const m4 = new THREE.Matrix4();
      let k = 0;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) {
        m4.makeTranslation(-0.196 + c * 0.028, 0.026, -0.056 + r * 0.028);
        keys.setMatrixAt(k++, m4);
      }
      keys.instanceMatrix.needsUpdate = true;
      g.add(keys);
      return g;
    },
    mouse() {
      const g = new THREE.Group();
      if (PCMODEL) {
        const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), mat(0x1b1d22, { roughness: 0.35 }));
        body.scale.set(0.032, 0.019, 0.055);
        body.position.y = 0.014;
        g.add(body);
        box(0.0015, 0.001, 0.026, mat(0x0b0c0f), 0, 0.0325, -0.016, g);          // button split line
        cyl(0.0045, 0.006, mat(0x8c919e), 0, 0.031, -0.02, 'x', g);              // scroll wheel
        return g;
      }
      const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat(C.light));
      body.scale.set(0.033, 0.02, 0.055);
      body.position.y = 0.016;
      g.add(body);
      cyl(0.005, 0.004, mat(C.orange), 0, 0.034, -0.02, 'x', g);
      return g;
    },
    speakers() {
      const g = new THREE.Group();
      [[0, 0, 0], [0.86, 0, -0.08]].forEach(p => {
        const s = new THREE.Group();
        box(0.09, 0.17, 0.09, mat(C.dark), 0, 0.085, 0, s);
        cyl(0.03, 0.006, mat(C.metal), 0, 0.06, 0.046, 'z', s);
        cyl(0.014, 0.006, mat(C.metal), 0, 0.13, 0.046, 'z', s);
        s.position.set(p[0], p[1], p[2]);
        g.add(s);
      });
      return g;
    },
    motherboard() {
      const g = new THREE.Group();
      box(0.004, 0.305, 0.244, mat(C.pcb), 0.002, 0, 0, g);
      const d = (w, h, dd, col, v, u, x) => box(w, h, dd, mat(col), 0.004 + (x || w / 2), v, u, g);
      d(0.004, 0.05, 0.05, 0xd7dbe6, 0.06, -0.03);                  // CPU socket
      d(0.012, 0.022, 0.07, C.dark, 0.105, -0.03);                  // VRM heatsinks
      d(0.012, 0.07, 0.02, C.dark, 0.06, -0.085);
      d(0.008, 0.135, 0.006, C.ink, 0.06, 0.055);                   // RAM slots
      d(0.008, 0.135, 0.006, C.ink, 0.06, 0.072);
      d(0.004, 0.024, 0.008, C.ink, -0.035, -0.072);                // M.2 connector + screw post
      d(0.004, 0.006, 0.006, C.metal, -0.035, 0.012);
      d(0.008, 0.008, 0.09, C.ink, -0.085, -0.065);                 // PCIe x16
      d(0.008, 0.008, 0.026, C.ink, -0.12, -0.095);                 // PCIe x1
      d(0.01, 0.04, 0.04, C.dark, -0.105, 0.06);                    // chipset heatsink
      d(0.014, 0.055, 0.012, C.pale, 0.02, 0.11);                   // 24-pin connector
      d(0.008, 0.016, 0.012, C.red, -0.14, 0.11);                   // SATA port
      d(0.03, 0.17, 0.022, C.metal, 0.065, -0.111);                 // rear I/O block
      const bat = cyl(0.01, 0.003, mat(C.metal, { metalness: 0.6 }), 0.0055, -0.065, 0.035, 'x', g);
      bat.userData.deco = true;
      return g;
    },
    cpu() {
      const g = new THREE.Group();
      box(0.002, 0.04, 0.04, mat(C.pcb), 0.001, 0, 0, g);
      box(0.003, 0.032, 0.032, mat(C.metal, { metalness: 0.6, roughness: 0.35 }), 0.0035, 0, 0, g);
      return g;
    },
    'cpu-cooler'() {
      const g = new THREE.Group();
      box(0.006, 0.04, 0.04, mat(C.copper, { metalness: 0.6 }), 0.003, 0, 0, g);
      for (let i = 0; i < 10; i++) box(0.036, 0.076, 0.003, mat(C.metal, { metalness: 0.5 }), 0.024, 0, -0.034 + i * 0.0076, g);
      box(0.022, 0.08, 0.08, mat(C.dark), 0.053, 0, 0, g);
      rotor(g, 0.033, 'x', 0.065, 0, 0, C.orange);
      return g;
    },
    ram() {
      const g = new THREE.Group();
      box(0.03, 0.133, 0.0015, mat(C.pcb), 0.015, 0, 0, g);
      box(0.027, 0.13, 0.005, mat(C.dark), 0.016, 0, 0, g);
      box(0.004, 0.13, 0.0055, mat(C.orange), 0.03, 0, 0, g);
      return g;
    },
    ssd() {
      const g = new THREE.Group();
      box(0.003, 0.022, 0.08, mat(C.dark), 0.0015, 0, 0.0, g);
      box(0.0015, 0.016, 0.022, mat(C.mid), 0.0035, 0, -0.012, g);
      box(0.0015, 0.016, 0.022, mat(C.mid), 0.0035, 0, 0.016, g);
      box(0.0012, 0.012, 0.014, mat(C.pale), 0.0034, 0, 0.034, g);
      return g;
    },
    gpu() {
      const g = new THREE.Group();
      box(0.11, 0.04, 0.24, mat(C.dark), 0.063, -0.02, 0.063, g);
      box(0.002, 0.008, 0.2, mat(C.orange), 0.119, -0.008, 0.063, g);
      box(0.12, 0.045, 0.002, mat(C.metal, { metalness: 0.5 }), 0.06, -0.018, -0.058, g);
      box(0.008, 0.004, 0.09, mat(C.yellow), 0.004, 0.001, 0.0, g);
      rotor(g, 0.034, 'y', 0.063, -0.043, 0.005, C.ink);
      rotor(g, 0.034, 'y', 0.063, -0.043, 0.12, C.ink);
      return g;
    },
    psu() {
      const g = new THREE.Group();
      box(0.15, 0.086, 0.14, mat(C.dark), 0, 0, 0, g);
      box(0.002, 0.06, 0.09, mat(C.yellow), 0.076, 0, 0, g);
      box(0.03, 0.022, 0.004, mat(C.ink), -0.02, 0, -0.072, g);
      for (let i = 0; i < 3; i++) box(0.003, 0.008, 0.003, mat(C.metal), -0.028 + i * 0.008, 0, -0.074, g);
      box(0.014, 0.02, 0.004, mat(C.ink), 0.025, 0, -0.072, g);
      const rocker = box(0.01, 0.008, 0.004, mat(C.orange), 0.025, 0.004, -0.075, g);
      g.userData.rocker = rocker;
      box(0.1, 0.03, 0.004, mat(C.ink), 0, 0, 0.071, g);
      for (let i = 0; i < 5; i++) box(0.06, 0.003, 0.002, mat(C.mid), 0.02, -0.03 + i * 0.012, -0.072, g);
      return g;
    },
    hdd() {
      const g = new THREE.Group();
      box(0.1, 0.026, 0.147, mat(C.metal, { metalness: 0.5, roughness: 0.4 }), 0, 0, 0, g);
      box(0.07, 0.001, 0.09, mat(C.pale), 0, 0.0135, 0.01, g);
      box(0.012, 0.008, 0.003, mat(C.ink), -0.02, 0, -0.075, g);
      box(0.02, 0.008, 0.003, mat(C.ink), 0.015, 0, -0.075, g);
      return g;
    }
  };

  if (PCMODEL) {
    BUILD.monitor = () => PC.monitor.clone(true);
    BUILD.keyboard = () => PC.keyboard.clone(true);
    ATTACH.monitor = [0, 0.17, -0.03];
  }

  /* Each part gets its own copy of its materials so it can glow on its own. */
  function makePart(slug) {
    const g = BUILD[slug]();
    g.traverse(o => { if (o.isMesh && !o.userData.keepMat) o.material = o.material.clone(); });
    g.userData.pick = { type: 'part', slug: slug };
    return g;
  }

  /* ---------- cables ---------- */
  function slotEnd(slotId, mode) {
    const s = SLOTS[slotId];
    const p = W(s.pos), n = V(s.n);
    const end = p.clone().addScaledVector(n, 0.006);
    let approach = p.clone().addScaledVector(n, 0.06);
    if (mode === 'loose') end.addScaledVector(n, 0.022);
    if (mode === 'unplugged') {
      end.addScaledVector(n, 0.075).add(new THREE.Vector3(0.01, -0.05, 0));
      approach = p.clone().addScaledVector(n, 0.11).add(new THREE.Vector3(0, -0.01, 0));
    }
    return { end, approach, n };
  }
  function tube(points, look, slug) {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, Math.max(30, points.length * 14), look.r, 8, false);
    const m = new THREE.Mesh(geo, mat(look.color).clone());
    m.userData.pick = { type: 'part', slug: slug };
    return m;
  }
  function plug(end, n, size, color, slug) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), mat(color).clone());
    m.position.copy(end).addScaledVector(n, size[2] / 2);
    m.lookAt(m.position.clone().sub(n));
    m.userData.pick = { type: 'part', slug: slug };
    return m;
  }
  function faultMode(slug) {
    if (!st.fault || st.fault.slug !== slug) return null;
    return st.fault.type === 'switched_off' ? null : st.fault.type;
  }

  function deviceCable(slug, slotId) {
    const mode = faultMode(slug);
    const e = slotEnd(slotId, mode === 'missing' ? 'unplugged' : mode);
    const start = V(HOME[slug]).add(V(ATTACH[slug]));
    const pts = [start].concat(ROUTE[slug].map(V), [e.approach, e.end]);
    const grp = new THREE.Group();
    grp.add(tube(pts, CABLE_LOOK[slug], slug));
    grp.add(plug(e.end, e.n, [0.014, 0.009, 0.02], slug === 'speakers' ? C.pcb : C.ink, slug));
    return grp;
  }

  function cableObject(slug, slotIds) {
    const mode = faultMode(slug);
    const look = CABLE_LOOK[slug];
    const grp = new THREE.Group();
    if (slug === 'sata-cable') {
      const ends = slotIds.map((id, i) => slotEnd(id, mode === 'unplugged' && i === 0 ? 'unplugged' : (mode === 'loose' && i === 0 ? 'loose' : null)));
      let pts;
      if (ends.length >= 2) {
        const mid = ends[0].approach.clone().add(ends[1].approach).multiplyScalar(0.5).add(new THREE.Vector3(0.04, 0, 0));
        pts = [ends[0].end, ends[0].approach, mid, ends[1].approach, ends[1].end];
      } else {
        const a = ends[0];
        pts = [a.end, a.approach, a.approach.clone().add(new THREE.Vector3(0.03, -0.05, 0.03)), a.approach.clone().add(new THREE.Vector3(0.05, -0.08, 0.06))];
      }
      grp.add(tube(pts, look, slug));
      ends.forEach(e => grp.add(plug(e.end, e.n, [0.012, 0.008, 0.016], C.red, slug)));
      return grp;
    }
    const e = slotEnd(slotIds[0], mode === 'missing' ? 'unplugged' : mode);
    let pts;
    if (slug === 'power-cable') {
      pts = [new THREE.Vector3(0.78, 0.0, -0.62), new THREE.Vector3(0.72, 0.5, -0.56), new THREE.Vector3(0.62, 0.79, -0.45), e.approach, e.end];
      grp.add(plug(e.end, e.n, [0.03, 0.022, 0.03], 0x15182a, slug));
    } else {
      pts = [W([0.0, 0.094, -0.09]), W([0.03, 0.11, 0.0]), W([0.03, 0.18, 0.06]), W([-0.02, 0.28, 0.045]), e.approach, e.end];
      grp.add(plug(e.end, e.n, [0.016, 0.055, 0.02], C.pale, slug));
    }
    grp.add(tube(pts, look, slug));
    return grp;
  }

  /* =====================================================================
   * Rebuild the parts and cables from the current placements
   * =================================================================== */
  let partObjs = {};   // slug -> [objects]
  function clearGroup(g) {
    while (g.children.length) {
      const c = g.children.pop();
      c.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material && !o.userData.keepMat && o.material !== screenMat) o.material.dispose();
      });
    }
  }
  function slotsOf(slug) { return Object.keys(placements).filter(id => placements[id] === slug); }
  function placedSlugs() { return Array.from(new Set(Object.values(placements))); }

  function sync() {
    clearGroup(dyn);
    rotors.length = staticRotors;
    partObjs = {};
    placedSlugs().forEach(slug => {
      const ids = slotsOf(slug);
      const mode = faultMode(slug);
      const objs = [];
      if (KIND[slug] === 'device') {
        if (mode !== 'missing') {
          const g = makePart(slug);
          g.position.copy(V(HOME[slug]));
          dyn.add(g); objs.push(g);
        }
        const cab = deviceCable(slug, ids[0]);
        dyn.add(cab); objs.push(cab);
      } else if (KIND[slug] === 'cable') {
        if (mode !== 'missing') {
          const cab = cableObject(slug, ids);
          dyn.add(cab); objs.push(cab);
        }
      } else if (mode !== 'missing') {
        const s = SLOTS[ids[0]];
        const g = makePart(slug);
        g.position.copy(W(s.pos));
        if (mode === 'loose' || mode === 'unplugged') {
          g.position.addScaledVector(V(s.n), 0.016);
          g.rotation.y = 0.12;
          g.rotation.z = 0.06;
        }
        if (slug === 'psu' && g.userData.rocker) {
          const off = st.fault && st.fault.slug === 'psu' && st.fault.type === 'switched_off';
          g.userData.rocker.position.y = off ? -0.004 : 0.004;
          g.userData.rocker.material.color.setHex(off ? 0x6b7190 : C.orange);
        }
        dyn.add(g); objs.push(g);
      }
      partObjs[slug] = objs;
    });
    updateMarkers();
  }

  /* ---------- slot markers ---------- */
  const markers = {};
  L.slots.forEach(id => {
    const s = SLOTS[id];
    const m = new THREE.Mesh(new THREE.BoxGeometry(s.size[0], s.size[1], s.size[2]),
      new THREE.MeshBasicMaterial({ color: C.orange, transparent: true, opacity: 0.25, depthWrite: false }));
    m.position.copy(W(s.pos));
    m.userData.pick = { type: 'slot', id: id };
    m.renderOrder = 2;
    scene.add(m);
    markers[id] = m;
  });
  function reqOk(id) {
    return (SLOTS[id].req || []).every(r => placements[r[0]] === r[1]);
  }
  function slotOpen(id) { return !placements[id] && reqOk(id); }
  function updateMarkers() {
    Object.keys(markers).forEach(id => { markers[id].visible = st.phase === 'build' && slotOpen(id); });
  }

  /* =====================================================================
   * Camera: views, gentle orbit, zoom
   * =================================================================== */
  const cam = { pos: V(VIEWS.desk.pos), target: V(VIEWS.desk.target), yaw: 0, pitch: 0, zoom: 1, anim: null };
  const sph = new THREE.Spherical();
  const tmp = new THREE.Vector3();
  function applyCamera() {
    tmp.copy(cam.pos).sub(cam.target);
    sph.setFromVector3(tmp);
    sph.theta += cam.yaw;
    sph.phi = THREE.MathUtils.clamp(sph.phi + cam.pitch, 0.2, 1.75);
    sph.radius *= cam.zoom * Math.max(1, VIEWS[st.view].fit / camera.aspect);
    tmp.setFromSpherical(sph);
    camera.position.copy(cam.target).add(tmp);
    camera.lookAt(cam.target);
  }
  function setView(name, instant) {
    if (!VIEWS[name]) return;
    st.view = name;
    const from = { pos: camera.position.clone(), target: cam.target.clone() };
    cam.yaw = 0; cam.pitch = 0; cam.zoom = 1;
    if (instant) {
      cam.pos.copy(V(VIEWS[name].pos)); cam.target.copy(V(VIEWS[name].target)); cam.anim = null;
    } else {
      cam.pos.copy(from.pos);
      cam.anim = { from: from, to: { pos: V(VIEWS[name].pos), target: V(VIEWS[name].target) }, t0: performance.now(), dur: 750 };
    }
    renderViews();
  }
  function renderViews() {
    viewsBar.innerHTML = '';
    L.views.forEach(v => {
      viewsBar.appendChild(el('button', {
        type: 'button', class: 'view-btn' + (st.view === v ? ' is-active' : ''), 'aria-pressed': st.view === v ? 'true' : 'false',
        'data-view': v, text: VIEWS[v].label, onclick: () => setView(v)
      }));
    });
  }

  /* =====================================================================
   * Picking (mouse / touch)
   * =================================================================== */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pickAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const vis = Object.values(markers).filter(m => m.visible);
    let hits = vis.length ? raycaster.intersectObjects(vis, false) : [];
    if (hits.length) return hits[0].object.userData.pick;
    hits = raycaster.intersectObjects([dyn, caseShell], true);
    for (const h of hits) {
      let shown = true;                                   // ignore hidden objects (raycasting does not skip them)
      for (let q = h.object; q; q = q.parent) if (!q.visible) { shown = false; break; }
      if (!shown) continue;
      let o = h.object;
      while (o && !o.userData.pick) o = o.parent;
      if (o) return o.userData.pick;
    }
    return null;
  }

  let hover = null;
  function labelFor(p) {
    if (!p) return '';
    const holding = st.dragging || st.selected;
    if (p.type === 'slot') return SLOTS[p.id].label + (holding ? (st.dragging
      ? T(' · drop the :name here', { name: nameOf(holding) })
      : T(' · put the :name here', { name: nameOf(holding) })) : '');
    if (p.type === 'case') return st.view === 'desk' ? (L.main === 'back' ? T('System unit · click to look at the back') : T('System unit · click to look inside')) : '';
    if (p.type === 'part') return nameOf(p.slug) + (st.phase === 'trouble' ? T(' · click if this is the problem') : '');
    return '';
  }
  function setHover(p, x, y) {
    const key = p ? p.type + ':' + (p.id || p.slug || '') : null;
    const prev = hover ? hover.type + ':' + (hover.id || hover.slug || '') : null;
    if (key !== prev) {
      if (hover && hover.type === 'slot' && markers[hover.id]) markers[hover.id].userData.hot = false;
      if (hover && hover.type === 'part') glow(hover.slug, 0x000000, 0);
      hover = p;
      if (p && p.type === 'slot') markers[p.id].userData.hot = true;
      if (p && p.type === 'part' && (st.phase === 'trouble' || st.phase === 'build')) glow(p.slug, C.teal, 0.35);
    }
    const text = labelFor(p);
    canvas.style.cursor = text ? 'pointer' : 'grab';
    if (text) {
      tip.hidden = false;
      tip.textContent = text;
      const r = stage.getBoundingClientRect();
      tip.style.left = Math.min(x - r.left + 14, r.width - 220) + 'px';
      tip.style.top = (y - r.top + 14) + 'px';
    } else {
      tip.hidden = true;
    }
  }
  function glow(slug, color, intensity) {
    (partObjs[slug] || []).forEach(o => o.traverse(m => {
      if (m.isMesh && m.material && m.material.emissive && !m.userData.keepMat) {
        m.material.emissive.setHex(color);
        m.material.emissiveIntensity = intensity;
      }
    }));
  }

  let down = null;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch, moved: false, id: e.pointerId };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  canvas.addEventListener('pointermove', e => {
    if (down && down.id === e.pointerId) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true;
      if (down.moved) {
        cam.yaw = THREE.MathUtils.clamp(down.yaw - dx * 0.006, -1.1, 1.1);
        cam.pitch = THREE.MathUtils.clamp(down.pitch - dy * 0.005, -0.5, 0.5);
        tip.hidden = true;
        canvas.style.cursor = 'grabbing';
      }
      return;
    }
    setHover(pickAt(e.clientX, e.clientY), e.clientX, e.clientY);
  });
  canvas.addEventListener('pointerup', e => {
    if (down && down.id === e.pointerId && !down.moved) onPick(pickAt(e.clientX, e.clientY));
    down = null;
  });
  canvas.addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('pointerleave', () => { if (!down) setHover(null, 0, 0); });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    cam.zoom = THREE.MathUtils.clamp(cam.zoom * (e.deltaY > 0 ? 1.08 : 0.92), 0.4, 1.6);
  }, { passive: false });

  function onPick(p) {
    if (!p) return;
    if (p.type === 'case') {
      if (st.view === 'desk') setView(L.main);
      return;
    }
    if (st.phase === 'build') {
      if (p.type === 'slot') {
        if (st.selected) place(st.selected, p.id);
        else say('info', T('First pick a part from the list, then click where it goes.'));
        return;
      }
      if (p.type === 'part') {
        if (st.selected) {
          say('info', T('Click one of the glowing boxes to put the :name there.', { name: nameOf(st.selected) }));
        } else if (locked.has(p.slug)) {
          say('info', T('The :name is already installed for you in this level.', { name: nameOf(p.slug) }));
        } else {
          st.removeAsk = p.slug;
          renderPanel();
        }
      }
      return;
    }
    if (st.phase === 'trouble' && p.type === 'part') inspect(p.slug);
  }

  /* =====================================================================
   * Build phase
   * =================================================================== */
  function endsPlaced(slug) { return slotsOf(slug).length; }
  function need(slug) { return ENDS[slug] || 1; }

  function say(kind, text, items, foot) {
    st.msg = { kind: kind, text: text, items: items || null, foot: foot || null };
    renderPanel();
    if (kind !== 'info') panel.scrollTop = 0;
  }

  function selectPart(slug) {
    st.removeAsk = null;
    if (endsPlaced(slug) >= need(slug)) {
      st.selected = null;
      st.removeAsk = slug;
    } else {
      st.selected = st.selected === slug ? null : slug;
      if (st.selected && st.view === 'desk') setView(L.main);
    }
    st.msg = null;
    renderPanel();
  }

  function place(slug, slotId) {
    if (!slotOpen(slotId)) return;
    placements[slotId] = slug;
    const left = need(slug) - endsPlaced(slug);
    if (left <= 0) st.selected = null;
    sync();
    B.sparkle(canvas);   // a little spark when a part goes in
    say('info', T('You put the :name in the :place.', { name: nameOf(slug), place: SLOTS[slotId].label }) +
      (left > 0 ? ' ' + T('Now connect the other end.') : ''));
  }

  function removePart(slug) {
    Object.keys(placements).forEach(id => { if (placements[id] === slug && !locked.has(slug)) delete placements[id]; });
    // Take out anything that depended on it (for example the cooler on the CPU).
    let changed = true;
    while (changed) {
      changed = false;
      Object.keys(placements).forEach(id => {
        if (!locked.has(placements[id]) && !reqOk(id)) { delete placements[id]; changed = true; }
      });
    }
    st.removeAsk = null;
    sync();
    say('info', T('You took out the :name.', { name: nameOf(slug) }));
  }

  function powerTest() {
    const probs = [];
    L.tray.forEach(slug => {
      const n = endsPlaced(slug);
      if (n === 0) probs.push({ type: 'missing', slug: slug, text: T('The :name is missing.', { name: nameOf(slug) }) });
      else if (n < need(slug)) probs.push({ type: 'loose', slug: slug, text: T('The :name is loose. Only one end is connected.', { name: nameOf(slug) }) });
    });
    Object.keys(placements).forEach(id => {
      const slug = placements[id];
      if (locked.has(slug)) return;
      if (SLOTS[id].accepts.indexOf(slug) === -1) {
        probs.push({ type: 'wrong', slug: slug, slot: id, text: T('The :name is in the :place. That is the wrong place.', { name: nameOf(slug), place: SLOTS[id].label }) });
      }
    });
    return probs;
  }

  function powerOn() {
    st.selected = null; st.removeAsk = null;
    const probs = powerTest();
    if (probs.length) {
      let fresh = 0;
      probs.forEach(p => {
        if (p.type === 'missing') return;
        st.partWrong[p.slug] = true;
        const key = p.type + ':' + p.slug + ':' + (p.slot || '');
        if (!st.penalized.has(key)) { st.penalized.add(key); fresh++; }
      });
      st.buildMistakes += fresh;
      st.pcOn = false;
      setScreen('off');
      st.flash = { slugs: probs.filter(p => p.type !== 'missing').map(p => p.slug), until: performance.now() + 1800 };
      const missing = probs.filter(p => p.type === 'missing').map(p => nameOf(p.slug));
      const lines = probs.filter(p => p.type !== 'missing').map(p => p.text);
      if (missing.length) lines.push(T('Still missing: :list.', { list: missing.join(', ') }));
      say('bad', T('The computer did not start. The Power On test found :n problem(s):', { n: probs.length }),
        lines, T('Fix them, then press Power On again.'));
      B.shake(stage);   // a shake when the Power On test finds problems
      return;
    }
    st.phase = 'booting';
    st.pcOn = true;
    ledMat.emissive.setHex(0x22dd66);
    showPowerLight(true);
    updateMarkers();
    setView('desk');
    renderPanel();
    const t0 = performance.now();
    (function bootStep() {
      const p = Math.min(1, (performance.now() - t0) / 1600);
      setScreen('boot', p);
      if (p < 1) requestAnimationFrame(bootStep);
      else {
        setScreen('desktop');
        st.phase = 'booted';
        B.confetti();   // confetti when the computer starts
        say('good', T('It works! Every part is in the right place and the computer started.'));
      }
    })();
  }

  /* =====================================================================
   * Troubleshooting phase
   * =================================================================== */
  function screenFor(f) {
    const s = f.slug;
    if (DEAD.indexOf(s) !== -1) return 'off';
    if (s === 'monitor') return 'nosignal';
    if (s === 'ram' || s === 'cpu' || s === 'gpu') return 'black';
    if (s === 'cpu-cooler') return 'hot';
    if (s === 'ssd' || s === 'hdd' || s === 'sata-cable') return 'noboot';
    if (s === 'speakers') return 'video';
    if (s === 'keyboard') return 'typing';
    return 'desktop';
  }
  function setPower(on) {
    st.pcOn = on;
    ledMat.emissive.setHex(on ? 0x22dd66 : 0x000000);
    showPowerLight(on);
  }

  function startScenario() {
    while (st.si < scenarios.length && placedSlugs().indexOf(scenarios[st.si].fault_component) === -1) st.si++;
    if (st.si >= scenarios.length) { finish(); return; }
    const sc = scenarios[st.si];
    st.fault = { slug: sc.fault_component, type: sc.fault_type };
    st.wrong = 0; st.hintUsed = false; st.msg = null;
    st.phase = 'trouble';
    sync();
    const dead = DEAD.indexOf(st.fault.slug) !== -1;
    setPower(!dead);
    setScreen(dead ? 'off' : screenFor(st.fault));
    setView('desk');
    renderPanel();
  }

  function inspect(slug) {
    const sc = scenarios[st.si];
    if (slug === st.fault.slug) {
      st.results.push({ id: sc.id, wrong: st.wrong + (st.hintUsed ? 1 : 0) });
      /* Counts only a problem found with no wrong guess and no hint. */
      if (st.wrong === 0 && !st.hintUsed) B.streak.hit(); else B.streak.miss();
      st.fault = null;
      st.phase = 'fixed';
      sync();
      setPower(true);
      setScreen('desktop');
      st.flash = null;
      say('good', T('You found it! :explanation', { explanation: sc.explanation }));
    } else {
      st.wrong++;
      B.streak.miss();
      st.flash = { slugs: [slug], until: performance.now() + 900, color: 0x6b7190 };
      say('bad', T('The :name looks fine.', { name: nameOf(slug) }), null, T('Read the problem again. Which part could cause it? Try the Back and Inside views too.'));
    }
  }

  function finish() {
    st.phase = 'done';
    renderPanel();
    const fixedFirst = st.results.filter(r => r.wrong === 0).length;
    const extra = '<div class="g3-summary"><p>' + T('Build mistakes found by the Power On test:') + ' <b>' + st.buildMistakes + '</b></p>' +
      (st.results.length ? '<p>' + T('Problems fixed:') + ' <b>' + st.results.length + '</b> (' + T('on the first try:') + ' ' + fixedFirst + ')</p>' : '') + '</div>';
    B.finishLevel({
      build_mistakes: st.buildMistakes,
      build_placements: placements,
      scenarios: st.results
    }, extra);
  }

  /* =====================================================================
   * Side panel
   * =================================================================== */
  function msgBox() {
    if (!st.msg) return null;
    const m = st.msg;
    return el('div', { class: 'g3-msg is-' + m.kind, role: m.kind === 'bad' ? 'alert' : 'status' }, [
      el('p', { text: m.text }),
      m.items ? el('ul', {}, m.items.map(t => el('li', { text: t }))) : null,
      m.foot ? el('p', { class: 'small', text: m.foot }) : null
    ]);
  }
  function stepPill(text) { return el('p', { class: 'g3-step', text: text }); }

  function renderPanel() {
    renderPanelBody();
    renderDock();
  }

  function renderPanelBody() {
    panel.innerHTML = '';
    const total = scenarios.length ? 2 : 1;
    if (st.phase === 'build' || st.phase === 'booting' || st.phase === 'booted') {
      panel.appendChild(stepPill(T('Step 1 of :total · Build', { total: total })));
      panel.appendChild(el('h2', { text: L.title }));
      if (st.phase === 'build') {
        const mb0 = msgBox();
        if (mb0) panel.appendChild(mb0);
        else panel.appendChild(el('p', { class: 'g3-instr', text: L.intro + ' ' + T('Pick a part here and click a glowing box in the 3D view, or drag a part from the Drag & drop tab under the 3D view.') }));
        const ul = el('ul', { class: 'g3-tray' });
        L.tray.forEach(slug => {
          const n = endsPlaced(slug), nd = need(slug);
          const status = n === 0 ? T('Not placed') : (n < nd ? T(':n of :nd ends connected', { n: n, nd: nd }) : T('Placed'));
          ul.appendChild(el('li', {}, [el('button', {
            type: 'button',
            class: 'tray-btn' + (st.selected === slug ? ' is-selected' : '') + (n >= nd ? ' is-placed' : ''),
            'aria-pressed': st.selected === slug ? 'true' : 'false',
            onclick: () => selectPart(slug)
          }, [
            el('span', { class: 'tray-pic', html: I.forItem(cfg.parts[slug] || { icon: slug }) }),
            el('span', { class: 'tray-txt' }, [el('b', { text: nameOf(slug) }), el('small', { text: status })])
          ])]));
          if (st.selected === slug) {
            // Where can it go? Shown right under the chosen part.
            const open = L.slots.filter(slotOpen);
            const list = el('div', { class: 'g3-slotlist' });
            open.forEach(id => list.appendChild(el('button', {
              type: 'button', class: 'slot-btn',
              onclick: () => { if (st.view !== SLOTS[id].view) setView(SLOTS[id].view); place(st.selected, id); }
            }, [el('span', { text: SLOTS[id].label }), el('small', { text: VIEWS[SLOTS[id].view].label + ' ' + T('view') })])));
            if (!open.length) list.appendChild(el('p', { class: 'small', text: T('No free places right now.') }));
            ul.appendChild(el('li', { class: 'g3-choose' }, [
              el('p', { html: (endsPlaced(slug)
                ? T('Now connect the other end of the <b>:name</b>.', { name: B.esc(nameOf(slug)) })
                : T('Where does the <b>:name</b> go?', { name: B.esc(nameOf(slug)) })) + ' ' + T('Click a glowing box, or choose here:') }),
              list,
              el('p', { class: 'small muted', text: T('Some places appear only after another part is in. For example, the cooler goes on top of the CPU.') })
            ]));
          }
          if (st.removeAsk === slug) {
            ul.appendChild(el('li', { class: 'g3-choose' }, [
              el('p', { html: T('Take the <b>:name</b> out?', { name: B.esc(nameOf(slug)) }) }),
              el('div', { class: 'row-actions' }, [
                el('button', { type: 'button', class: 'btn btn-sm', text: T('Take it out'), onclick: () => removePart(slug) }),
                el('button', { type: 'button', class: 'btn btn-sm btn-ghost', text: T('Keep it'), onclick: () => { st.removeAsk = null; renderPanel(); } })
              ])
            ]));
          }
        });
        panel.appendChild(ul);
        if (st.removeAsk && L.tray.indexOf(st.removeAsk) === -1) st.removeAsk = null;
        panel.appendChild(el('div', { class: 'g3-power-wrap' }, [el('button', { type: 'button', class: 'btn btn-lg btn-block g3-power', onclick: powerOn }, [
          el('span', { class: 'pwr', html: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3v8M6.3 6.6a8 8 0 1 0 11.4 0" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>' }),
          T('Power On')
        ])]));
      } else if (st.phase === 'booting') {
        panel.appendChild(el('p', { class: 'g3-instr', text: T('Starting the computer…') }));
      }
      if (st.phase !== 'build') {
        const mb = msgBox();
        if (mb) panel.appendChild(mb);
      }
      if (st.phase === 'booted') {
        panel.appendChild(el('p', { class: 'small muted', text: T('Build mistakes found by the Power On test:') + ' ' + st.buildMistakes }));
        panel.appendChild(el('button', {
          type: 'button', class: 'btn btn-lg btn-block',
          text: scenarios.length ? T('Next: troubleshooting') : T('Finish level'),
          onclick: () => { if (scenarios.length) startScenario(); else finish(); }
        }));
      }
      return;
    }

    if (st.phase === 'trouble' || st.phase === 'fixed') {
      const sc = scenarios[st.si];
      panel.appendChild(stepPill(T('Step 2 of 2 · Troubleshoot · Problem :n of :total', { n: st.si + 1, total: scenarios.length })));
      panel.appendChild(el('h2', { text: sc.title }));
      const sym = el('div', { class: 'symptom' }, [el('b', { text: T('What happens:') }), document.createTextNode(' ' + sc.symptom)]);
      if (sc.fault_component === 'ram' && st.phase === 'trouble') sym.appendChild(el('p', { class: 'beep', text: T('You hear: beep… beep… beep…') }));
      panel.appendChild(sym);
      if (st.phase === 'trouble') {
        panel.appendChild(el('p', { class: 'g3-instr', text: T('Look around the computer and click the part that causes this problem. Use the Desk, Back and Inside buttons to look closer.') }));
        if (st.hintUsed) panel.appendChild(el('p', { class: 'hint', html: T('<b>Hint:</b> :hint', { hint: B.esc(sc.hint) }) }));
        else panel.appendChild(el('button', { type: 'button', class: 'btn btn-sm btn-ghost', text: T('Show a hint (counts as one try)'), onclick: () => { st.hintUsed = true; renderPanel(); } }));
        const det = el('details', { class: 'g3-list' }, [el('summary', { text: T('Hard to click? Choose the part from a list') })]);
        const list = el('div', { class: 'g3-slotlist' });
        placedSlugs().forEach(slug => list.appendChild(el('button', { type: 'button', class: 'slot-btn', text: nameOf(slug), onclick: () => inspect(slug) })));
        det.appendChild(list);
        panel.appendChild(det);
      }
      const mb = msgBox();
      if (mb) panel.appendChild(mb);
      if (st.phase === 'fixed') {
        const last = st.si + 1 >= scenarios.length;
        panel.appendChild(el('button', {
          type: 'button', class: 'btn btn-lg btn-block', text: last ? T('Finish level') : T('Next problem'),
          onclick: () => { st.si++; if (st.si < scenarios.length) startScenario(); else finish(); }
        }));
      }
      return;
    }

    if (st.phase === 'done') {
      panel.appendChild(el('h2', { text: T('Level complete!') }));
      panel.appendChild(el('p', { text: T('Saving your score…') }));
    }
  }


  /* =====================================================================
   * Drag & drop tab (under the 3D view)
   * Drag a part card onto a glowing box in the 3D view. The click method in
   * the side panel still works the same way.
   * =================================================================== */
  function dockStatus(slug) {
    const n = endsPlaced(slug), nd = need(slug);
    return n === 0 ? T('Drag me') : (n < nd ? T(':n of :nd ends', { n: n, nd: nd }) : T('Placed'));
  }

  function renderDock() {
    if (!dock) return;
    dock.innerHTML = '';
    const tab = (id, label) => el('button', {
      type: 'button', role: 'tab', class: 'dock-tab' + (st.dockTab === id ? ' is-active' : ''),
      'aria-selected': st.dockTab === id ? 'true' : 'false',
      text: label, onclick: () => { st.dockTab = id; renderDock(); }
    });
    dock.appendChild(el('div', { class: 'dock-tabs', role: 'tablist' }, [tab('drag', T('Drag & drop parts')), tab('help', T('How to play'))]));
    const body = el('div', { class: 'dock-body', role: 'tabpanel' });

    if (st.dockTab === 'help') {
      const names = L.views.map(v => VIEWS[v].label);
      const and = T(' and '), or = T(' or ');
      const viewList = names.length > 2 ? names.slice(0, -1).join(', ') + and + names[names.length - 1] : names.join(and);
      const viewOr = names.length > 2 ? names.slice(0, -1).join(', ') + or + names[names.length - 1] : names.join(or);
      body.appendChild(el('ol', { class: 'dock-help' }, [
        el('li', { html: T('<b>Look around:</b> use the :views buttons. Drag on the 3D view to turn it, scroll to zoom.', { views: viewList }) }),
        el('li', { html: T('<b>Drag and drop:</b> drag a part card from the <b>Drag &amp; drop parts</b> tab onto a glowing box in the 3D view. Drag over :views to change the view while you hold the part.', { views: viewOr }) }),
        el('li', { html: T('<b>Or click:</b> pick the part in the list on the right, then click a glowing box (or choose the place from the list).') }),
        el('li', { html: T('<b>Take a part out:</b> click it in the 3D view or in the list, then choose <b>Take it out</b>.') }),
        el('li', { html: T('<b>Power On:</b> the test tells you what is missing, in the wrong place, or loose.') }),
        el('li', { html: T('<b>Troubleshoot:</b> read what goes wrong, then click the part that causes it.') })
      ]));
    } else if (st.phase !== 'build') {
      body.appendChild(el('p', { class: 'dock-hint', text: st.phase === 'trouble' || st.phase === 'fixed'
        ? T('All parts are in. Now find the problem: click the part in the 3D view that causes it.')
        : T('All parts are in place. Nice work!') }));
    } else {
      body.appendChild(el('p', { class: 'dock-hint', html: T('Drag a part onto a <b>glowing box</b> in the 3D view.') + ' ' +
        (L.views.length > 2 ? T('To reach the back ports, drag over the <b>Back</b> button first.') : T('The ports are on the <b>Back</b> of the system unit.')) }));
      const row = el('div', { class: 'dock-parts' });
      const order = L.tray.filter(x => endsPlaced(x) < need(x)).concat(L.tray.filter(x => endsPlaced(x) >= need(x)));
      order.forEach(slug => {
        const done = endsPlaced(slug) >= need(slug);
        const card = el('button', {
          type: 'button',
          class: 'dock-card' + (done ? ' is-placed' : '') + (st.selected === slug ? ' is-selected' : ''),
          title: done ? T(':name: placed. Click to take it out.', { name: nameOf(slug) }) : T('Drag onto a glowing box, or click to choose'),
          'aria-label': done ? T(':name, placed', { name: nameOf(slug) }) : null,
          onclick: () => selectPart(slug)
        }, [
          el('span', { class: 'pic', html: I.forItem(cfg.parts[slug] || { icon: slug }) }),
          el('span', { class: 'dock-txt' }, [el('b', { text: nameOf(slug) }), el('small', { text: dockStatus(slug) })])
        ]);
        if (!done) dockDraggable(card, slug);
        row.appendChild(card);
      });
      body.appendChild(row);
    }
    dock.appendChild(body);
  }

  function dockDraggable(card, slug) {
    let pid = null, sx = 0, sy = 0, dragging = false, ghost = null, w = 0, h = 0, suppress = false;
    card.addEventListener('click', e => {
      if (suppress) { suppress = false; e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
    card.addEventListener('pointerdown', e => {
      if (st.phase !== 'build' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.pointerType === 'mouse') e.preventDefault();   // stop text selection while dragging
      pid = e.pointerId; sx = e.clientX; sy = e.clientY; dragging = false;
      try { card.setPointerCapture(pid); } catch (err) { /* ignore */ }
    });
    card.addEventListener('pointermove', e => {
      if (pid === null || e.pointerId !== pid) return;
      if (!dragging && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 8) {
        dragging = true;
        const r = card.getBoundingClientRect();
        w = r.width; h = r.height;
        ghost = card.cloneNode(true);
        ghost.classList.add('drag-ghost');
        ghost.style.width = w + 'px';
        document.body.appendChild(ghost);
        card.classList.add('is-dragging');
        dragStart(slug);
      }
      if (dragging) {
        ghost.style.left = (e.clientX - w / 2) + 'px';
        ghost.style.top = (e.clientY - h / 2) + 'px';
        dragMove(e.clientX, e.clientY);
      }
    });
    const end = (e, cancelled) => {
      if (pid === null || e.pointerId !== pid) return;
      pid = null;
      if (dragging) {
        suppress = true;
        if (ghost) ghost.remove();
        ghost = null;
        card.classList.remove('is-dragging');
        dragEnd(cancelled ? null : [e.clientX, e.clientY]);
      }
      dragging = false;
    };
    card.addEventListener('pointerup', e => end(e, false));
    card.addEventListener('pointercancel', e => end(e, true));
  }

  function overCanvas(x, y) {
    const r = canvas.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
    const hit = document.elementFromPoint(x, y);
    return !hit || !hit.closest('.g3-views, .g3-fs');
  }

  /* The slot under the pointer, or the nearest glowing box within a few pixels (small slots are easier to hit). */
  const proj = new THREE.Vector3();
  function dropTarget(x, y) {
    const p = pickAt(x, y);
    if (p && p.type === 'slot') return p;
    const r = canvas.getBoundingClientRect();
    let best = null, bestD = 44;
    Object.keys(markers).forEach(id => {
      const m = markers[id];
      if (!m.visible) return;
      proj.copy(m.position).project(camera);
      if (proj.z > 1) return;
      const px = r.left + (proj.x + 1) / 2 * r.width, py = r.top + (1 - proj.y) / 2 * r.height;
      const d = Math.hypot(px - x, py - y);
      if (d < bestD) { bestD = d; best = id; }
    });
    return best ? { type: 'slot', id: best } : null;
  }

  function dragStart(slug) {
    document.body.classList.add('is-dragging-part');
    if (window.getSelection) window.getSelection().removeAllRanges();
    st.dragging = slug;
    st.selected = null;
    st.removeAsk = null;
    if (st.view === 'desk') setView(L.main);
    stage.classList.add('is-drop-target');
    renderPanelBody();
  }

  function dragMove(x, y) {
    const hit = document.elementFromPoint(x, y);
    const vb = hit && hit.closest('.view-btn');
    if (vb && vb.dataset.view && vb.dataset.view !== st.view) setView(vb.dataset.view);
    if (overCanvas(x, y)) {
      const p = dropTarget(x, y);
      if (p) setHover(p, x, y);
      else {
        setHover(null, 0, 0);
        tip.hidden = false;
        tip.textContent = T('Drop the :name on a glowing box', { name: nameOf(st.dragging) });
        const r = stage.getBoundingClientRect();
        tip.style.left = Math.min(x - r.left + 14, r.width - 220) + 'px';
        tip.style.top = (y - r.top + 14) + 'px';
      }
    } else {
      setHover(null, 0, 0);
    }
  }

  function dragEnd(pt) {
    const slug = st.dragging;
    st.dragging = null;
    document.body.classList.remove('is-dragging-part');
    stage.classList.remove('is-drop-target');
    setHover(null, 0, 0);
    if (!slug) return;
    if (!pt || !overCanvas(pt[0], pt[1])) { renderPanel(); return; }
    const p = dropTarget(pt[0], pt[1]);
    if (p) place(slug, p.id);
    else say('info', T('Drop the :name on one of the glowing boxes in the 3D view.', { name: nameOf(slug) }));
  }

  /* =====================================================================
   * Resize and animation loop
   * =================================================================== */
  function resize() {
    const r = stage.getBoundingClientRect();
    const w = Math.max(320, Math.floor(r.width)), h = Math.max(260, Math.floor(r.height));
    renderer.setSize(w, h, false);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  let first = true;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    if (cam.anim) {
      const a = cam.anim;
      const k = Math.min(1, (performance.now() - a.t0) / a.dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      cam.pos.lerpVectors(a.from.pos, a.to.pos, e);
      cam.target.lerpVectors(a.from.target, a.to.target, e);
      if (k >= 1) cam.anim = null;
    }
    applyCamera();

    const pulse = (st.selected || st.dragging) ? 0.38 + 0.22 * Math.sin(t * 5) : 0.2;
    Object.values(markers).forEach(m => { m.material.opacity = m.userData.hot ? 0.75 : pulse; });

    if (st.pcOn) {
      for (let i = 0; i < rotors.length; i++) rotors[i].rotation.x += dt * 18;
    }
    if (st.flash) {
      const on = performance.now() < st.flash.until;
      st.flash.slugs.forEach(s => glow(s, on ? (st.flash.color || 0xff2b2b) : 0x000000, on ? 0.35 + 0.35 * Math.sin(t * 14) : 0));
      if (!on) st.flash = null;
    }
    renderer.render(scene, camera);
    if (first) {
      first = false;
      const ld = document.getElementById('g3-loading');
      if (ld) ld.remove();
    }
    requestAnimationFrame(frame);
  }

  /* =====================================================================
   * Fullscreen workspace
   *   The button toggles a class on #game. While it is set, the sidebar and
   *   the parts dock float over the 3D scene (see the .g3-full styles) and we
   *   also ask the browser for native fullscreen. The plain layout is
   *   untouched whenever the class is off.
   * =================================================================== */
  const shell = document.getElementById('game');
  const FS_ICONS = {
    on: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/></svg>',
    off: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M9 20v-5H4"/><path d="M15 20v-5h5"/></svg>'
  };
  const fsBtn = el('button', { type: 'button', class: 'g3-fs', 'aria-pressed': 'false' });
  function setFull(on) {
    shell.classList.toggle('g3-full', on);
    fsBtn.innerHTML = on ? FS_ICONS.off : FS_ICONS.on;
    fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    fsBtn.setAttribute('aria-label', on ? T('Leave fullscreen') : T('Fullscreen workspace'));
    fsBtn.title = on ? T('Leave fullscreen') : T('Fullscreen workspace');
    requestAnimationFrame(resize);   // the stage box changed size, keep the canvas in step
  }
  fsBtn.addEventListener('click', () => {
    const on = !shell.classList.contains('g3-full');
    setFull(on);
    try {
      if (on && shell.requestFullscreen) { const p = shell.requestFullscreen(); if (p && p.catch) p.catch(() => {}); }
      else if (!on && document.fullscreenElement && document.exitFullscreen) { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); }
    } catch (err) { /* native fullscreen is optional; the workspace class already does the job */ }
  });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && shell.classList.contains('g3-full')) setFull(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.fullscreenElement && shell.classList.contains('g3-full')) setFull(false);
  });
  setFull(false);
  stage.appendChild(fsBtn);

  /* ---------- start ---------- */
  resize();
  setScreen('off');
  sync();
  setView('desk', true);
  renderPanel();
  requestAnimationFrame(frame);
}
