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
import { makeLayout } from './build3d/layout.js';
import { createKit } from './build3d/render-kit.js';
import { createScreen } from './build3d/screen.js';
import { createParts } from './build3d/parts.js';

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
   * Layout data (metres). The system unit (case) sits on the desk; slot
   * positions are in case coordinates (x to the open side, y up, z to the
   * front). See build3d/layout.js. L is this level's configuration.
   * =================================================================== */
  const {
    C, CASE_POS, CW, CH, CD,
    SLOTS, LEVELS, VIEWS, KIND, ENDS, HOME, ATTACH, ROUTE, CABLE_LOOK, DEAD
  } = makeLayout({ T, hasModel: !!PCMODEL });
  const L = LEVELS[LV];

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

  /* ---------- small builders (see build3d/render-kit.js) ---------- */
  const kit = createKit({ C });
  const { mat, box, cyl, rotor, rotors } = kit;

  /* ---------- Monitor screen (see build3d/screen.js) ---------- */
  const screen = createScreen({ T, st });
  const { setScreen, screenMat, screenMatGlb, ledMat, monLedMat } = screen;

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

  /* ---------- Part models (see build3d/parts.js) ---------- */
  const { BUILD, makePart } = createParts({ C, kit, screen, PCMODEL, PC, ATTACH });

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

  /* Reuse the shared drag helper (common.js). Slots live in the 3D scene, so we
   * disable the DOM target lookup and resolve the drop ourselves in dragEnd. */
  function dockDraggable(card, slug) {
    B.draggable(card, {
      threshold: 8,
      canStart: () => st.phase === 'build',
      targetAt: () => null,
      onStart: () => dragStart(slug),
      onMove: (x, y) => dragMove(x, y),
      onEnd: (pt) => dragEnd(pt)
    });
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
