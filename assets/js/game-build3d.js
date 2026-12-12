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
 * The system unit, the parts and the monitor, keyboard and mouse come from the PC Parts 3D Kit
 * (build3d/pc-kit.js): detailed models built in code, no files to download.
 * If that module cannot be loaded, every part falls back to simple shapes, so the game still works.
 */
import * as THREE from 'three';
import { makeLayout } from './build3d/layout.js';
import { createKit, makeRoomEnv, mergeStatic } from './build3d/render-kit.js';
import { createScreen } from './build3d/screen.js';
import { createParts } from './build3d/parts.js';

window.__bitsy3dStarted = true;
const cfg = window.BITSY;

/* PC Parts 3D Kit (optional). Any failure leaves KIT = null and the simple built-in shapes are used. */
let KIT = null;
if (!cfg.noWebGL) {
  try {
    KIT = await import('./build3d/pc-kit.js');
  } catch (err) {
    console.warn('The detailed PC models could not be loaded. Using simple shapes instead.', err);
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
    SLOTS, LEVELS, VIEWS, KIND, ENDS, HOME, ATTACH, ROUTE, CABLE_LOOK, DEAD, POWER_PATH, REAR_IO, REAR_Z, SCENE, kc
  } = makeLayout({ T, hasKit: !!KIT });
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
    dragging: null, dragFrom: null, dragPulled: false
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
  const canvas = renderer.domElement;
  canvas.className = 'g3-canvas';
  stage.insertBefore(canvas, stage.firstChild);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9eef6);
  const FOV = 40;                                   // the lens when the 3D view is wide enough (see applyCamera)
  const camera = new THREE.PerspectiveCamera(FOV, 1.6, 0.01, 30);
  let freeAspect = 1.6;                              // the shape of the part of the 3D view that nothing covers (see resize)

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

  /* Reflections for the kit's metal parts (see build3d/render-kit.js). */
  const envMap = KIT ? makeRoomEnv(renderer) : null;
  function applyEnv(m) {
    if (m && m.isMeshStandardMaterial && !m.envMap) { m.envMap = envMap; m.envMapIntensity = 0.85; }
  }
  if (KIT) KIT.setKitOptions({ screenMat: screenMat, ledMat: monLedMat });

  /* ---------- Part models and cable plugs (see build3d/parts.js) ---------- */
  const { BUILD, makePart, makePlug, plugEy } = createParts({ C, kit, screen, KIT, applyEnv });
  const PLUG_OF = { monitor: 'hdmi', keyboard: 'usb', mouse: 'usb', speakers: 'audio', 'power-cable': 'ac', 'atx-24pin': 'atx24', 'sata-cable': 'sdata' };
  const UP = new THREE.Vector3(0, 1, 0);
  // turns a kit plug so that its wire end points along n (out of the port); xh = which way its wide side goes
  function plugQuat(n, xh) {
    const y = n.clone().normalize();
    const x = xh ? V(xh) : (Math.abs(y.x) > 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0));
    x.addScaledVector(y, -x.dot(y)).normalize();
    const z = new THREE.Vector3().crossVectors(x, y);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }
  function kitPlug(type, at, n, slug, slotId, xh) {
    const p = makePlug(type);
    p.position.copy(at);
    p.quaternion.copy(plugQuat(n, xh));
    if (slug) p.userData.pick = { type: 'part', slug: slug };
    if (slotId) p.userData.plugSlot = slotId;
    return p;
  }
  // where the wire leaves a plug that sits at `at` pointing along n
  const plugExit = (type, at, n) => at.clone().addScaledVector(n, plugEy(type));

  /* =====================================================================
   * Static scene: the room, the desk and the case shell
   * =================================================================== */
  const blinkMats = [];     // the network rack's lights
  if (KIT) {
    // the kit's computer lab (without its props: no mug, lamp, plants or other desks), its desk and a
    // power strip; the room and desk are merged into a few meshes
    const room = mergeStatic(KIT.Lab(true));
    room.scale.setScalar(0.1);
    room.position.fromArray(SCENE.lab);
    const kdesk = mergeStatic(KIT.Desk());
    kdesk.scale.setScalar(0.1);
    kdesk.position.set(0, 0.75, 0);
    const strip = KIT.Strip();
    strip.scale.setScalar(0.1);
    strip.position.fromArray(SCENE.strip);
    const outlet = KIT.Outlet();
    outlet.rotation.x = -Math.PI / 2;
    outlet.scale.setScalar(0.1);
    outlet.position.fromArray(SCENE.floorOutlet);
    [room, kdesk, strip, outlet].forEach(g => {
      g.traverse(o => {
        if (!o.isMesh) return;
        [].concat(o.material).forEach(m => { applyEnv(m); if (m.userData.blink && blinkMats.indexOf(m) === -1) blinkMats.push(m); });
      });
      scene.add(g);
    });
    // the strip's own cord runs along the back of the desk, down through the grommet to the floor outlet
    const fo = V(SCENE.floorOutlet).add(new THREE.Vector3(0, 0.005, -0.023));
    scene.add(kitPlug('wall', fo, UP));
    const cord = [
      [SCENE.strip[0] + 0.12, 0.76, SCENE.strip[2]], [0.3, 0.754, -0.352], [0.45, 0.754, -0.345], [0.62, 0.754, -0.33], [0.69, 0.752, -0.306],
      [0.7, 0.7, -0.303], [0.7, 0.4, -0.31], [0.71, 0.05, -0.345], [fo.x, fo.y + 0.08, fo.z]
    ].map(V).concat([plugExit('wall', fo, UP)]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cord), 80, 0.0035, 8, false), KIT.M(0x0a0a0a, 0.1, 0.8)));
  } else {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), mat(0xe4ddd0));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    const desk = new THREE.Group();
    box(1.6, 0.04, 0.8, mat(C.wood), 0, 0.73, 0, desk);
    [[-0.76, -0.36], [0.76, -0.36], [-0.76, 0.36], [0.76, 0.36]].forEach(p => box(0.04, 0.71, 0.04, mat(C.leg), p[0], 0.355, p[1], desk));
    scene.add(desk);
  }

  const caseShell = new THREE.Group();
  caseShell.position.copy(CASE_POS);
  caseShell.userData.pick = { type: 'case' };
  const powerLeds = [];   // the green and amber lights on the kit case, lit only while the computer is on
  if (KIT) {
    // ---- PC Parts 3D Kit tower (kit units, origin in the middle of the case) ----
    const tower = new THREE.Group();
    tower.scale.setScalar(0.1);
    tower.position.y = 0.229;
    // open case: no side panel, and the two expansion covers behind the graphics card are out
    tower.add(KIT.Case(L.open ? [1, 2] : [], L.open));
    // rear I/O shield with the ports the devices plug into (positions in layout.js REAR_IO)
    const io = new THREE.Group();
    io.userData.label = 'Rear I/O panel';
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.48, 0.02), KIT.M(0xaeb3bc, 0.8, 0.35));
    plate.position.set(-0.24, 0.54, REAR_Z);
    io.add(plate);
    REAR_IO.forEach(([type, x, y, scale]) => {
      const port = KIT.Port(type);
      port.rotation.y = Math.PI;      // facing the back
      port.scale.setScalar(scale);
      port.position.set(x, y, REAR_Z - 0.005);
      io.add(port);
    });
    tower.add(io);
    tower.traverse(o => {
      if (!o.isMesh) return;
      [].concat(o.material).forEach(m => {
        applyEnv(m);
        const hex = m.emissive ? m.emissive.getHex() : 0;
        if ((hex === 0x22ff44 || hex === 0xffa000) && powerLeds.indexOf(m) === -1) { m.userData.onIntensity = m.emissiveIntensity; powerLeds.push(m); }
      });
    });
    caseShell.add(tower);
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

  function showPowerLight(on) {          // the power, drive and network lights on the kit case glow only when the computer is on
    powerLeds.forEach(m => { m.emissiveIntensity = on ? m.userData.onIntensity : 0.04; });
  }
  showPowerLight(false);

  const dyn = new THREE.Group();      // parts and cables that change
  scene.add(dyn);
  const staticRotors = rotors.length;


  /* ---------- cables ----------
   * Every plug model points its wire end along its own +y (the kit's plugs are built that way, and so are
   * the simple box plugs used without the kit), and userData.reach says how far the wire end is from the
   * plug's face. A cable is a tube through fixed points and the wire ends of its plugs; whenever a plug
   * moves (while it is held, while it slides into a port) the tube is drawn again, so the wire stays on it.
   */
  const BOX_PLUG = {   // without the kit: [width, length (along the wire), thickness, colour]
    monitor: [0.014, 0.02, 0.009, C.ink], keyboard: [0.014, 0.02, 0.009, C.ink], mouse: [0.014, 0.02, 0.009, C.ink],
    speakers: [0.012, 0.02, 0.009, C.pcb], 'power-cable': [0.03, 0.03, 0.022, 0x15182a],
    'atx-24pin': [0.016, 0.02, 0.055, C.pale], 'sata-cable': [0.012, 0.016, 0.008, C.red]
  };
  function plugModel(slug, type) {
    if (KIT) {
      const t = type || PLUG_OF[slug];
      const p = makePlug(t);
      p.userData.reach = plugEy(t);
      return p;
    }
    const s = BOX_PLUG[slug] || BOX_PLUG.monitor;
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(s[0], s[1], s[2]), mat(s[3]).clone());
    m.position.y = s[1] / 2;
    g.add(m);
    g.userData.reach = s[1];
    return g;
  }
  // a plug with its face at `at` and its wire end pointing along n (xh: which way its wide side goes)
  function newPlug(slug, at, n, xh, type, pick) {
    const p = plugModel(slug, type);
    p.position.copy(at);
    p.quaternion.copy(plugQuat(n, xh));
    p.userData.pick = Object.assign({ type: 'part', slug: slug }, pick || {});
    return p;
  }
  const wireDir = (p) => UP.clone().applyQuaternion(p.quaternion);
  const wireExit = (p) => p.position.clone().addScaledVector(wireDir(p), p.userData.reach || 0);
  const reachOf = (slug) => (KIT ? plugEy(PLUG_OF[slug]) : (BOX_PLUG[slug] || BOX_PLUG.monitor)[1]);

  // the points a cable passes as it leaves a plug: straight out of it, then (drop) down towards the desk
  function leadPoints(q) {
    const d = wireDir(q.plug), e = wireExit(q.plug);
    const lead = q.lead === undefined ? 0.045 : q.lead;
    const pts = [e, e.clone().addScaledVector(d, lead)];
    if (q.drop) pts.push(e.clone().addScaledVector(d, lead + 0.04).add(new THREE.Vector3(0, -q.drop, 0)));
    return pts;
  }
  // parts: fixed points (Vector3) and plug ends { plug, lead, drop }, in order along the cable
  function cablePoints(parts) {
    const pts = [];
    parts.forEach((q, i) => {
      if (q.isVector3) { pts.push(q); return; }
      const lp = leadPoints(q);
      pts.push.apply(pts, i === 0 ? lp : lp.reverse());
    });
    const out = [];
    pts.forEach(p => { if (!out.length || out[out.length - 1].distanceToSquared(p) > 1e-6) out.push(p); });
    if (out.length < 2) out.push(out[0].clone().add(new THREE.Vector3(0, 0.001, 0)));
    return out;
  }
  function tubeGeo(pts, r) {
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(30, pts.length * 12), r, 8, false);
  }
  // pick: extra pick data (a loose cable can be grabbed by its wire as well as its plug)
  function cable(slug, parts, look, pick) {
    look = look || CABLE_LOOK[slug];
    const m = new THREE.Mesh(tubeGeo(cablePoints(parts), look.r), mat(look.color).clone());
    m.userData.pick = Object.assign({ type: 'part', slug: slug }, pick);
    m.userData.wire = true;
    m.userData.refresh = () => { m.geometry.dispose(); m.geometry = tubeGeo(cablePoints(parts), look.r); };
    parts.forEach(q => { if (q.plug) q.plug.userData.cable = m; });
    return m;
  }
  function faultMode(slug) {
    if (!st.fault || st.fault.slug !== slug) return null;
    return st.fault.type === 'switched_off' ? null : st.fault.type;
  }

  // the plug in a slot. loose: half out; unplugged: hanging just below the port
  function slotPlug(slug, slotId, mode) {
    const s = SLOTS[slotId], n = V(s.n);
    const at = W(s.pos).addScaledVector(n, 0.006);
    let dir = n;
    if (mode === 'loose') at.addScaledVector(n, 0.022);
    if (mode === 'unplugged') {
      at.addScaledVector(n, 0.07).add(new THREE.Vector3(0.01, -0.06, 0));
      dir = n.clone().add(new THREE.Vector3(0, 0.7, 0)).normalize();
    }
    const p = newPlug(slug, at, dir, s.plugX, null, { plugSlot: slotId });
    p.userData.plugSlot = slotId;
    return p;
  }
  // cables plugged in at the back fall towards the desk soon after leaving the port, so they do not hide the other ports
  const slotEndPart = (plug, slotId) => ({ plug: plug, drop: SLOTS[slotId].view === 'back' ? 0.07 : 0 });

  /* Where the far (fixed) end of each cable is: the device, the plug in the power strip, or the plug in the PSU.
     grp gets any plug that end needs. */
  function cableHead(slug, grp) {
    if (KIND[slug] === 'device') {
      const start = V(HOME[slug]).add(V(ATTACH[slug]));
      if (KIT && slug === 'monitor') {          // the monitor's cable starts from the HDMI plug in its back
        const p = newPlug(slug, start, new THREE.Vector3(0, 0, -1), null, 'hdmi1');
        grp.add(p);
        return [{ plug: p }];
      }
      return [start];
    }
    if (slug === 'power-cable' || slug === 'atx-24pin') {
      if (KIT && SCENE.from[slug]) {
        const [type, pos, n, space] = SCENE.from[slug];
        const p = newPlug(slug, space === 'case' ? W(pos) : V(pos), V(n), null, type);
        grp.add(p);
        return [{ plug: p, lead: 0.012 }];
      }
      return [slug === 'power-cable' ? V(POWER_PATH[slug][0]) : W(POWER_PATH[slug][0])];
    }
    return [];
  }

  /* Where a cable lies before it is plugged in (build phase): its plug rests on the desk (or hangs from the PSU). */
  const REST = {
    monitor: [0.19, 0.761, -0.25], keyboard: [0.2, 0.759, -0.12], mouse: [0.35, 0.759, -0.03],
    speakers: [-0.36, 0.759, -0.3], 'power-cable': [0.36, 0.763, -0.36]
  };
  function restObjects(slug) {
    const grp = new THREE.Group();
    const head = cableHead(slug, grp);
    let rest;
    if (REST[slug]) {
      const at = V(REST[slug]);
      const to = (head[0].isVector3 ? head[0] : head[0].plug.position).clone().sub(at);
      to.y = 0;
      to.normalize();
      rest = newPlug(slug, at, to, new THREE.Vector3().crossVectors(to, UP), null, { loose: true });   // lying flat
      const h = head[head.length - 1], hp = h.isVector3 ? h : wireExit(h.plug);
      const mid = hp.clone().lerp(at, 0.5);
      mid.y = 0.755 + CABLE_LOOK[slug].r;
      grp.add(rest);
      grp.add(cable(slug, head.concat([mid, { plug: rest, lead: 0.03 }]), null, { loose: true }));
    } else if (slug === 'atx-24pin' && KIT && placements['psu-bay'] === 'psu') {
      rest = newPlug(slug, W(kc(0.35, 0.55, -1.6)), UP, null, null, { loose: true });                    // hanging from the PSU
      grp.add(rest);
      grp.add(cable(slug, head.concat([W(kc(0.25, 1.3, -1.2)), { plug: rest, lead: 0.03 }]), null, { loose: true }));
    } else {
      return null;
    }
    return grp;
  }

  function deviceCable(slug, slotId) {
    const mode = faultMode(slug);
    const grp = new THREE.Group();
    const head = cableHead(slug, grp);
    const end = slotPlug(slug, slotId, mode === 'missing' ? 'unplugged' : mode);
    grp.add(end);
    grp.add(cable(slug, head.concat(ROUTE[slug].map(V), [slotEndPart(end, slotId)])));
    return grp;
  }

  /* The monitor's own power cord, from its AC inlet to the power strip (kit scene only). */
  function monitorCord() {
    const grp = new THREE.Group();
    const inlet = V(HOME.monitor).add(new THREE.Vector3(0.09, 0.145, 0.0058));
    const at = new THREE.Vector3(SCENE.monitorOutlet, SCENE.stripTop, SCENE.strip[2]);
    const a = newPlug('monitor', inlet, new THREE.Vector3(0, 0, -1), null, 'ac');
    const b = newPlug('monitor', at, UP, null, 'wall');
    grp.add(a, b);
    grp.add(cable('monitor', [{ plug: a, lead: 0.03 }, new THREE.Vector3(at.x - 0.005, 0.8, at.z + 0.035), { plug: b, lead: 0.02 }], CABLE_LOOK['power-cable']));
    return grp;
  }

  function cableObject(slug, slotIds) {
    const mode = faultMode(slug);
    const grp = new THREE.Group();
    if (slug === 'sata-cable') {
      const plugs = slotIds.map((id, i) => slotPlug(slug, id, i === 0 && (mode === 'unplugged' || mode === 'loose') ? mode : null));
      plugs.forEach(p => grp.add(p));
      if (plugs.length >= 2) {
        const mid = wireExit(plugs[0]).lerp(wireExit(plugs[1]), 0.5).add(new THREE.Vector3(0.05, 0, 0));
        grp.add(cable(slug, [slotEndPart(plugs[0], slotIds[0]), mid, slotEndPart(plugs[1], slotIds[1])]));
      } else if (st.dragging !== slug) {
        // only one end is in: the other end hangs loose below it and can be picked up
        const e = wireExit(plugs[0]);
        const loose = newPlug(slug, e.clone().add(new THREE.Vector3(0.03, -0.1, 0.04)), UP, null, null, { loose: true });
        grp.add(loose);
        grp.add(cable(slug, [slotEndPart(plugs[0], slotIds[0]), e.clone().add(new THREE.Vector3(0.06, -0.03, 0.03)), { plug: loose, lead: 0.03 }]));
      }
      return grp;
    }
    const head = cableHead(slug, grp);
    const end = slotPlug(slug, slotIds[0], mode === 'missing' ? 'unplugged' : mode);
    grp.add(end);
    const path = POWER_PATH[slug].slice(1).map(slug === 'power-cable' ? V : W);
    grp.add(cable(slug, head.concat(path, [slotEndPart(end, slotIds[0])])));
    return grp;
  }

  /* =====================================================================
   * Rebuild the parts and cables from the current placements
   * =================================================================== */
  let partObjs = {};   // slug -> [objects]
  function disposeTree(c) {
    c.traverse(o => {
      if (o.geometry && !o.userData.keepGeo) o.geometry.dispose();      // kit parts share their geometry with a cached model
      if (o.material && !o.userData.keepMat) [].concat(o.material).forEach(m => { if (m !== screenMat && m !== screenMatGlb) m.dispose(); });
    });
  }
  function clearGroup(g) {
    while (g.children.length) disposeTree(g.children.pop());
  }

  /* ---------- small animations: parts sliding into their slot, parts lifted out ---------- */
  const REDUCE = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  const fx = new THREE.Group();     // the drag ghost and parts on their way out (never picked)
  scene.add(fx);
  const tweens = [];
  let actx = null;
  function clickSound() {           // a short "click" when a part seats
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime;
      o.type = 'square'; o.frequency.value = 880;
      g.gain.setValueAtTime(0.04, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
      o.connect(g); g.connect(actx.destination);
      o.start(t0); o.stop(t0 + 0.07);
    } catch (e) { /* no sound is fine */ }
  }
  const isPlugged = (slug) => KIND[slug] === 'device' || KIND[slug] === 'cable';
  // slide the new part (or the cable's plug) from `from` to a point just over the slot, then into it, then a small pop
  // from / fromQ: where the held ghost was and how it was turned, so the part carries on from there
  function seatAnim(slug, slotId, from, fromQ) {
    if (REDUCE) { clickSound(); return; }
    const n = V(SLOTS[slotId].n), plugged = isPlugged(slug), pull = plugged ? 0.04 : 0.07;
    const objs = [];
    (partObjs[slug] || []).forEach(o => {
      if (!plugged) objs.push(o);
      else o.traverse(c => { if (c.userData.plugSlot === slotId) objs.push(c); });
    });
    objs.forEach(o => {
      const c = o.position.clone();
      const b = c.clone().addScaledVector(n, pull);
      const a = from ? from.clone() : c.clone().addScaledVector(n, pull * 1.8);
      o.position.copy(a);
      const q1 = o.quaternion.clone(), q0 = from && fromQ ? fromQ.clone() : null;
      if (q0) o.quaternion.copy(q0);
      tweens.push({ kind: 'seat', o: o, a: a, b: b, c: c, q0: q0, q1: q1, s0: o.scale.clone(), t0: performance.now(), clicked: false });
    });
  }
  // a dropped cable that did not go into a port falls back to where it was lying
  function returnAnim(slug, from, fromQ) {
    if (REDUCE || !from) return;
    (partObjs[slug] || []).forEach(o => o.traverse(c => {
      if (!c.userData.pick || !c.userData.pick.loose || c.userData.wire) return;
      const to = c.position.clone();
      const b = from.clone().lerp(to, 0.5).add(new THREE.Vector3(0, 0.04, 0));
      const q1 = c.quaternion.clone(), q0 = fromQ ? fromQ.clone() : null;
      c.position.copy(from);
      if (q0) c.quaternion.copy(q0);
      tweens.push({ kind: 'seat', o: c, a: from.clone(), b: b, c: to, q0: q0, q1: q1, s0: c.scale.clone(), t0: performance.now(), clicked: true, noPop: true });
    }));
  }
  // take the objects out of the scene's part group and float them away while they fade
  function liftOut(objs, dir) {
    objs.forEach(o => {
      if (o.parent) o.parent.remove(o);
      if (REDUCE) { disposeTree(o); return; }
      fx.add(o);
      const mats = [];
      o.traverse(m => {
        if (!m.material || m.userData.keepMat) return;
        [].concat(m.material).forEach(mt => { if (mt !== screenMat && mt !== screenMatGlb) { mt.transparent = true; mats.push(mt); } });
      });
      tweens.push({ kind: 'lift', o: o, a: o.position.clone(), b: o.position.clone().addScaledVector(dir, 0.1), mats: mats, t0: performance.now() });
    });
  }
  function runTweens(now) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const w = tweens[i], o = w.o, t = (now - w.t0) / 1000;
      if (w.kind === 'seat') {
        if (t < 0.2) {                       // to just in front of the port, turning to line up with it
          const k = t / 0.2, e = 1 - (1 - k) * (1 - k);
          o.position.lerpVectors(w.a, w.b, e);
          if (w.q0) o.quaternion.slerpQuaternions(w.q0, w.q1, e);
        } else if (t < 0.42) {               // then straight in along the port
          const k = (t - 0.2) / 0.22;
          o.position.lerpVectors(w.b, w.c, k * k);
          if (w.q0) o.quaternion.copy(w.q1);
        } else {
          o.position.copy(w.c);
          if (w.q0) o.quaternion.copy(w.q1);
          if (!w.clicked) { w.clicked = true; clickSound(); }
          const k = w.noPop ? 1 : Math.min(1, (t - 0.42) / 0.18);
          o.scale.copy(w.s0).multiplyScalar(1 + 0.05 * Math.sin(k * Math.PI));
          if (k >= 1) { o.scale.copy(w.s0); tweens.splice(i, 1); }
        }
        if (o.userData.cable) o.userData.cable.userData.refresh();     // the wire stays on the moving plug
      } else {
        const k = Math.min(1, t / 0.35);
        o.position.lerpVectors(w.a, w.b, 1 - (1 - k) * (1 - k));
        w.mats.forEach(m => { m.opacity = 1 - k; });
        if (k >= 1) { fx.remove(o); disposeTree(o); tweens.splice(i, 1); }
      }
    }
  }

  /* ---------- the kit's lights: RGB strips cycle while the computer is on ---------- */
  const rgbMats = [];
  function collectRgb(root, list) {
    root.traverse(o => {
      if (!o.material) return;
      [].concat(o.material).forEach(m => { if (m.userData && m.userData.rgb !== undefined && list.indexOf(m) === -1) list.push(m); });
    });
  }
  const staticRgb = [];
  collectRgb(caseShell, staticRgb);
  function slotsOf(slug) { return Object.keys(placements).filter(id => placements[id] === slug); }
  function placedSlugs() { return Array.from(new Set(Object.values(placements))); }

  function deviceBody(slug, objs, pick) {
    const g = makePart(slug);
    g.position.copy(V(HOME[slug]));
    if (pick) g.userData.pick = Object.assign({ type: 'part', slug: slug }, pick);
    dyn.add(g); objs.push(g);
    if (KIT && slug === 'monitor') { const cord = monitorCord(); dyn.add(cord); objs.push(cord); }
    return g;
  }

  function sync() {
    for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].kind === 'seat') tweens.splice(i, 1);
    clearGroup(dyn);
    rotors.length = staticRotors;
    partObjs = {};
    placedSlugs().forEach(slug => {
      const ids = slotsOf(slug);
      const mode = faultMode(slug);
      const objs = [];
      const held = st.dragging === slug;          // while a cable is held, the drag ghost draws it
      if (KIND[slug] === 'device') {
        if (mode !== 'missing') deviceBody(slug, objs);
        if (!held) { const cab = deviceCable(slug, ids[0]); dyn.add(cab); objs.push(cab); }
      } else if (KIND[slug] === 'cable') {
        if (mode !== 'missing' && !held) {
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
        if (g.userData.setSwitch) g.userData.setSwitch(!!(st.fault && st.fault.slug === 'psu' && st.fault.type === 'switched_off'));
        g.traverse(o => { if (o.userData.spin) rotors.push(o); });      // kit fans
        dyn.add(g); objs.push(g);
      }
      partObjs[slug] = objs;
    });
    // not plugged in yet: the devices stand on the desk and their cables lie loose, ready to be picked up
    if (st.phase === 'build') L.tray.forEach(slug => {
      if (!isPlugged(slug) || endsPlaced(slug) > 0) return;
      const objs = [];
      if (KIND[slug] === 'device') deviceBody(slug, objs, { unplaced: true });
      if (st.dragging !== slug) { const r = restObjects(slug); if (r) { dyn.add(r); objs.push(r); } }
      partObjs[slug] = objs;
    });
    rgbMats.length = 0;
    staticRgb.forEach(m => rgbMats.push(m));
    collectRgb(dyn, rgbMats);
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
    // a bright outline drawn on top of everything while a part is held, so the open slots are easy to see
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),
      new THREE.LineBasicMaterial({ color: 0xffd23f, depthTest: false, transparent: true }));
    edge.renderOrder = 999;
    edge.visible = false;
    m.add(edge);
    m.userData.edge = edge;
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
  // The camera stays inside the lab, in front of the lockers on the wall behind the desk and away from the
  // other walls, so zooming out or turning never hides the computer behind them. The numbers are the kit
  // lab's walls (X0..X1, Z0..Z1 in Lab() of pc-kit.js) at the lab's scale and place, minus a margin.
  const ROOM = KIT ? (() => {
    const at = V(SCENE.lab), s = 0.1;
    return {
      min: new THREE.Vector3(at.x + s * -34 + 0.3, 0.15, at.z + s * -20 + 0.2),
      max: new THREE.Vector3(at.x + s * 38 - 0.6, 2.35, at.z + s * 24 - 0.3)
    };
  })() : null;
  // How far the camera can go from `from` along the unit vector `dir` before it leaves the room.
  function roomReach(from, dir) {
    if (!ROOM) return Infinity;
    let t = Infinity;
    ['x', 'y', 'z'].forEach(a => {
      const d = dir[a];
      if (Math.abs(d) < 1e-6) return;
      t = Math.min(t, ((d > 0 ? ROOM.max[a] : ROOM.min[a]) - from[a]) / d);
    });
    return Math.max(0.05, t);
  }
  function applyCamera() {
    tmp.copy(cam.pos).sub(cam.target);
    sph.setFromVector3(tmp);
    sph.theta += cam.yaw;
    sph.phi = THREE.MathUtils.clamp(sph.phi + cam.pitch, 0.2, 1.75);
    // A 3D view narrower than the view's shape (fit) must show more to the sides. The camera backs
    // off a little and the lens widens for the rest.
    const k = Math.max(1, VIEWS[st.view].fit / freeAspect), back = Math.min(k, 1.15);
    const base = sph.radius;
    sph.radius = 1;
    tmp.setFromSpherical(sph);                                 // the direction from the target to the camera
    const reach = roomReach(cam.target, tmp);
    // zooming out stops at the walls (the zoom itself is held there, so zooming back in answers at once)
    if (cam.zoom > 1 && base * cam.zoom * back > reach) cam.zoom = Math.max(1, reach / (base * back));
    let r = base * cam.zoom * back, closer = 1;
    if (r > reach) { closer = r / reach; r = reach; }         // even the normal view would leave the room: move in, widen the lens to match
    tmp.multiplyScalar(r);
    camera.position.copy(cam.target).add(tmp);
    camera.lookAt(cam.target);
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.min(3, Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * k / back * closer)));
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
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
      const labels = [];
      while (o && !o.userData.pick) { if (o.userData.label) labels.push(o.userData.label); o = o.parent; }
      if (o) {
        if (o.userData.label) labels.push(o.userData.label);
        // the kit names the bits of its models (ports, sockets, fans): show the one under the pointer
        return labels.length >= 2 ? Object.assign({}, o.userData.pick, { sub: labels[0] }) : o.userData.pick;
      }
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
    if (p.type === 'case') return st.view === 'desk' ? (L.main === 'back' ? T('System unit · click to look at the back') : T('System unit · click to look inside')) : (p.sub ? T(p.sub) : '');
    if (p.type === 'part') {
      let hint = '';
      if (st.phase === 'trouble') hint = T(' · click if this is the problem');
      else if (st.phase === 'build' && !holding && liftable(p)) {       // the same rule the pointer uses to pick it up
        if (p.plugSlot) hint = T(' · drag to unplug it');
        else if (p.loose || p.unplaced) hint = T(' · drag it to a port');
        else hint = T(' · drag to move it');
      }
      return nameOf(p.slug) + (p.sub ? ' · ' + T(p.sub) : '') + hint;
    }
    return '';
  }
  function setHover(p, x, y) {
    const key = p ? p.type + ':' + (p.id || p.slug || '') + ':' + (p.sub || '') : null;
    const prev = hover ? hover.type + ':' + (hover.id || hover.slug || '') + ':' + (hover.sub || '') : null;
    if (key !== prev) {
      if (hover && hover.type === 'slot' && markers[hover.id]) markers[hover.id].userData.hot = false;
      if (hover && hover.type === 'part' && !(p && p.type === 'part' && p.slug === hover.slug)) glow(hover.slug, 0x000000, 0);
      hover = p;
      if (p && p.type === 'slot') markers[p.id].userData.hot = true;
      if (p && p.type === 'part' && (st.phase === 'trouble' || st.phase === 'build')) glow(p.slug, C.teal, 0.35);
    }
    const text = labelFor(p);
    canvas.style.cursor = liftable(p) ? 'grab' : (text ? 'pointer' : 'grab');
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
  // glow(slug, 0x000000, 0) puts every material back to its own glow (the kit has lit parts such as RGB strips)
  function glow(slug, color, intensity) {
    (partObjs[slug] || []).forEach(o => o.traverse(m => {
      if (!m.isMesh || !m.material || m.userData.keepMat) return;
      [].concat(m.material).forEach(mt => {
        if (!mt.emissive) return;
        if (mt.userData.baseEmissive === undefined) { mt.userData.baseEmissive = mt.emissive.getHex(); mt.userData.baseIntensity = mt.emissiveIntensity; }
        const reset = !intensity;
        mt.userData.hl = !reset;
        mt.emissive.setHex(reset ? mt.userData.baseEmissive : color);
        mt.emissiveIntensity = reset ? mt.userData.baseIntensity : intensity;
      });
    }));
  }

  let down = null;
  canvas.style.touchAction = 'none';
  // a part inside the case that the player may pick up and drag to another slot
  // What the player may pick up and drag in the 3D view (build phase):
  //   a plug that is in a port (pulls it out), a cable or device that is not plugged in yet, or a part inside the case
  function liftable(p) {
    if (!p || p.type !== 'part' || st.phase !== 'build' || st.selected || locked.has(p.slug)) return false;
    if (p.plugSlot) return placements[p.plugSlot] === p.slug;
    if (p.loose || p.unplaced) return endsPlaced(p.slug) < need(p.slug);
    return !isPlugged(p.slug) && endsPlaced(p.slug) > 0;
  }
  // where the picked thing is now, so the drag starts from there
  function grabPoint(p) {
    if (p.plugSlot) return W(SLOTS[p.plugSlot].pos).addScaledVector(V(SLOTS[p.plugSlot].n), 0.006);
    let at = null;
    (partObjs[p.slug] || []).forEach(o => o.traverse(c => { if (!at && c.userData.pick && c.userData.pick.loose && !c.userData.wire) at = c.position.clone(); }));
    if (at) return at;
    const objs = partObjs[p.slug] || [];
    return objs[0] ? objs[0].getWorldPosition(new THREE.Vector3()) : null;
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = pickAt(e.clientX, e.clientY);
    down = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch, moved: false, id: e.pointerId, part: liftable(p) ? p : null, drag: false };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  canvas.addEventListener('pointermove', e => {
    if (down && down.id === e.pointerId) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true;
      if (down.moved && down.part && !down.drag) {          // pick it up
        const p = down.part, slug = p.slug, at = grabPoint(p);
        let from = null;
        down.drag = true;
        if (p.plugSlot) removeEnd(slug, p.plugSlot);                                      // pull the plug out of its port
        else if (!p.loose && !p.unplaced) { from = slotsOf(slug)[0]; removePart(slug, { quiet: true, keep: slug }); }
        dragStart(slug, at, from, !!p.plugSlot);
      }
      if (down.drag) { dragMove(e.clientX, e.clientY); return; }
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
    if (down && down.id === e.pointerId) {
      if (down.drag) dragEnd([e.clientX, e.clientY]);
      else if (!down.moved) onPick(pickAt(e.clientX, e.clientY));
    }
    down = null;
  });
  canvas.addEventListener('pointercancel', () => { if (down && down.drag) dragEnd(null); down = null; });
  canvas.addEventListener('pointerleave', () => { if (!down) setHover(null, 0, 0); });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    // by how far the wheel turned, so a touchpad's many small steps zoom gently (a mouse notch is about 8%)
    const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    cam.zoom = THREE.MathUtils.clamp(cam.zoom * Math.exp(THREE.MathUtils.clamp(px, -120, 120) * 0.0008), 0.4, 1.35);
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
        } else if (!p.plugSlot && endsPlaced(p.slug) < need(p.slug)) {
          selectPart(p.slug);                     // a device or cable that is not plugged in yet: choose it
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

  function place(slug, slotId, from, fromQ) {
    if (!slotOpen(slotId)) return;
    placements[slotId] = slug;
    const left = need(slug) - endsPlaced(slug);
    if (left <= 0) st.selected = null;
    sync();
    seatAnim(slug, slotId, from, fromQ);
    B.sparkle(canvas);   // a little spark and a click when a part goes in
    B.sfx('drop');
    say('info', T('You put the :name in the :place.', { name: nameOf(slug), place: SLOTS[slotId].label }) +
      (left > 0 ? ' ' + T('Now connect the other end.') : ''));
  }

  // opts.quiet: no message (the part was picked up to be dragged); opts.keep: a slug whose models are not floated away
  function removePart(slug, opts) {
    opts = opts || {};
    const before = placedSlugs();
    const dirs = {};
    before.forEach(s => { const id = slotsOf(s)[0]; dirs[s] = isPlugged(s) || !id ? UP.clone() : V(SLOTS[id].n); });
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
    const now = placedSlugs();
    before.forEach(s => { if (now.indexOf(s) === -1 && s !== opts.keep && !isPlugged(s)) liftOut(partObjs[s] || [], dirs[s]); });
    sync();
    if (!opts.quiet) { B.sfx('unplug'); say('info', T('You took out the :name.', { name: nameOf(slug) })); }
  }

  // pull one end of a cable out of its slot (it is about to be dragged somewhere else)
  function removeEnd(slug, slotId) {
    if (locked.has(slug) || placements[slotId] !== slug) return;
    delete placements[slotId];
    let changed = true;
    while (changed) {
      changed = false;
      Object.keys(placements).forEach(id => {
        if (!locked.has(placements[id]) && !reqOk(id)) { delete placements[id]; changed = true; }
      });
    }
    st.removeAsk = null;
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
      B.shake(stage);   // a shake, a red glow and three beeps when the Power On test finds problems
      B.flash('bad');
      B.sfx('powerFail');
      return;
    }
    st.phase = 'booting';
    const sr = stage.getBoundingClientRect();
    if (sr.top < 0 || sr.bottom > window.innerHeight) stage.scrollIntoView({ behavior: 'smooth', block: 'center' });   // watch it start
    B.sfx('powerUp');   // the fan spins up, then one short beep: the start-up check passed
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
        say('good', T('It works! Every part is in the right place and the computer started.'));
        buildDone();   // "Build complete!", then the flashing "Next: troubleshooting" button
      }
    })();
  }

  /* =====================================================================
   * Build finished: a "Build complete!" stamp pops up over the 3D view with a
   * chime, a green glow, sparkles and confetti. Then a "Next: troubleshooting"
   * button flashes on the scene (the same button flashes in the side panel);
   * the player clicks either one to go on.
   * =================================================================== */
  let nextCta = null;
  const TICK = '<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ARROW = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function hideNextCta() {
    if (nextCta) nextCta.remove();
    nextCta = null;
    stage.classList.remove('has-next');
  }
  function goNext() {
    hideNextCta();
    B.sfx('whoosh');
    if (scenarios.length) startScenario(); else finish();
  }
  function buildDone() {
    const total = scenarios.length ? 2 : 1;
    const stamp = el('div', { class: 'g3-stamp', 'aria-hidden': 'true' }, [
      el('span', { class: 'g3-stamp-ico', html: TICK }),
      el('span', { class: 'g3-stamp-txt' }, [el('b', { text: T('Build complete!') }), el('small', { text: T('Step 1 of :total done', { total: total }) })])
    ]);
    stage.appendChild(stamp);
    B.sfx('complete', true);
    B.flash('good');
    B.confetti();
    setTimeout(() => B.sparkle(stamp), 220);
    setTimeout(() => stamp.classList.add('is-out'), 1700);
    setTimeout(() => stamp.remove(), 2100);
    setTimeout(() => {
      if (st.phase !== 'booted' || nextCta) return;   // the player already went on from the side panel
      nextCta = el('button', { type: 'button', class: 'g3-nextcta', onclick: goNext }, [
        el('span', { text: scenarios.length ? T('Next: troubleshooting') : T('Finish level') }),
        el('span', { class: 'arr', html: ARROW })
      ]);
      stage.appendChild(nextCta);
      stage.classList.add('has-next');   // the controls hint steps aside for the button
      nextCta.focus({ preventScroll: true });
    }, 1500);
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
      B.good(stage, 0);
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
      B.bad();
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
  /*
   * The step box at the top of the side panel: an icon, "Step 2 of 2" in small
   * capitals, and the rest of the step's name in big letters. It pops when the
   * step changes, and turns green with a tick once the build works.
   */
  let lastStep = '';
  const STEP_ICO = {
    build: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    trouble: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    done: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function stepPill(text, done, kind) {
    const parts = String(text).split(' · ');
    const head = parts.length > 1 ? parts.shift() : '';
    const fresh = text !== lastStep;
    lastStep = text;
    return el('div', { class: 'g3-step is-' + (kind || 'build') + (done ? ' is-done' : '') + (fresh ? ' is-new' : '') }, [
      el('span', { class: 'g3-step-ico', html: STEP_ICO[done ? 'done' : (kind || 'build')] }),
      el('span', { class: 'g3-step-txt' }, [head ? el('small', { text: head }) : null, el('b', { text: parts.shift() }),
        parts.length ? el('em', { text: parts.join(' · ') }) : null])
    ]);
  }

  function renderPanel() {
    renderPanelBody();
    renderDock();
  }

  function renderPanelBody() {
    panel.innerHTML = '';
    const total = scenarios.length ? 2 : 1;
    if (st.phase === 'build' || st.phase === 'booting' || st.phase === 'booted') {
      panel.appendChild(stepPill(T('Step 1 of :total · Build', { total: total }), st.phase === 'booted', 'build'));
      panel.appendChild(el('h2', { text: L.title }));
      if (st.phase === 'build') {
        const mb0 = msgBox();
        if (mb0) panel.appendChild(mb0);
        else panel.appendChild(el('p', { class: 'g3-instr', text: L.intro + ' ' + T('Drag a part from this list onto a glowing box in the 3D view, or click the part and then the box.') }));
        const ul = el('ul', { class: 'g3-tray' });
        L.tray.forEach(slug => {
          const n = endsPlaced(slug), nd = need(slug);
          const status = n === 0 ? T('Not placed') : (n < nd ? T(':n of :nd ends connected', { n: n, nd: nd }) : T('Placed'));
          const btn = el('button', {
            type: 'button',
            class: 'tray-btn' + (st.selected === slug ? ' is-selected' : '') + (n >= nd ? ' is-placed' : ' can-drag'),
            'aria-pressed': st.selected === slug ? 'true' : 'false',
            onclick: () => selectPart(slug)
          }, [
            el('span', { class: 'tray-pic', html: I.forItem(cfg.parts[slug] || { icon: slug }) }),
            el('span', { class: 'tray-txt' }, [el('b', { text: nameOf(slug) }), el('small', { text: status })])
          ]);
          if (n < nd) partDraggable(btn, slug, true);     // drag it straight from the list onto the 3D view
          ul.appendChild(el('li', {}, [btn]));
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
        // The way on is the flashing button on the 3D view, shown after the "Build complete!" stamp.
      }
      return;
    }

    if (st.phase === 'trouble' || st.phase === 'fixed') {
      const sc = scenarios[st.si];
      panel.appendChild(stepPill(T('Step 2 of 2 · Troubleshoot · Problem :n of :total', { n: st.si + 1, total: scenarios.length }), false, 'trouble'));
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
          type: 'button', class: 'btn btn-lg btn-block g3-next-flash', text: last ? T('Finish level') : T('Next problem'),
          onclick: () => { B.sfx('whoosh'); st.si++; if (st.si < scenarios.length) startScenario(); else finish(); }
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
   * Parts dock (under the 3D view, on phones and narrow windows)
   * On a computer screen the parts list on the right is dragged instead and
   * the dock is hidden (see style.css), so the 3D view gets the room.
   * =================================================================== */
  function dockStatus(slug) {
    const n = endsPlaced(slug), nd = need(slug);
    return n === 0 ? T('Drag me') : (n < nd ? T(':n of :nd ends', { n: n, nd: nd }) : T('Placed'));
  }

  function renderDock() {
    if (!dock) return;
    dock.innerHTML = '';
    const body = el('div', { class: 'dock-body' });
    if (st.phase !== 'build') {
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
        if (!done) partDraggable(card, slug, false);
        row.appendChild(card);
      });
      body.appendChild(row);
    }
    dock.appendChild(body);
  }

  /* The steps, shown by the How to play button over the 3D view. */
  function helpList() {
    const names = L.views.map(v => VIEWS[v].label);
    const and = T(' and '), or = T(' or ');
    const viewList = names.length > 2 ? names.slice(0, -1).join(', ') + and + names[names.length - 1] : names.join(and);
    const viewOr = names.length > 2 ? names.slice(0, -1).join(', ') + or + names[names.length - 1] : names.join(or);
    return el('ol', { class: 'dock-help' }, [
      el('li', { html: T('<b>Look around:</b> use the :views buttons. Drag on the 3D view to turn it, scroll to zoom.', { views: viewList }) }),
      el('li', { html: T('<b>Drag and drop:</b> drag a part from the list onto a glowing box in the 3D view. Drag over :views to change the view while you hold the part.', { views: viewOr }) }),
      el('li', { html: T('<b>Or click:</b> pick the part in the list on the right, then click a glowing box (or choose the place from the list).') }),
      el('li', { html: T('<b>In the 3D view:</b> grab a loose plug (or the device) and drag it to a port. Drag a plug that is in to pull it out, or a part inside the case to move it.') }),
      el('li', { html: T('<b>Take a part out:</b> click it in the 3D view or in the list, then choose <b>Take it out</b>.') }),
      el('li', { html: T('<b>Power On:</b> the test tells you what is missing, in the wrong place, or loose.') }),
      el('li', { html: T('<b>Troubleshoot:</b> read what goes wrong, then click the part that causes it.') })
    ]);
  }

  /* Reuse the shared drag helper (common.js). Slots live in the 3D scene, so we
   * disable the DOM target lookup and resolve the drop ourselves in dragEnd.
   * fromList: the button is in the side panel, which must not be redrawn while
   * it is held (the helper listens on the button itself). */
  function partDraggable(node, slug, fromList) {
    B.draggable(node, {
      threshold: 8,
      canStart: () => st.phase === 'build',
      targetAt: () => null,
      onStart: () => dragStart(slug, null, null, false, fromList),
      onMove: (x, y) => dragMove(x, y),
      onEnd: (pt) => dragEnd(pt)
    });
  }

  function overCanvas(x, y) {
    const r = canvas.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
    const hit = document.elementFromPoint(x, y);
    return hit === canvas;          // not under a button, the parts list or the title floating over the scene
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

  /* ---------- the 3D ghost that follows the pointer while a part is held ---------- */
  let ghost = null;
  const dragPlane = new THREE.Plane(), planeHit = new THREE.Vector3(), camDir = new THREE.Vector3();
  const NO_TURN = new THREE.Quaternion();
  function ghostModel(slug) {
    return isPlugged(slug) ? plugModel(slug) : makePart(slug);
  }
  // the wire of the held plug: from its device (or the plug in the strip / PSU / the other SATA end) to the hand
  function ghostCable(slug, gp) {
    const grp = new THREE.Group();
    let head = cableHead(slug, grp);
    const other = slug === 'sata-cable' ? slotsOf(slug)[0] : null;
    if (other) { const p = slotPlug(slug, other, null); grp.add(p); head = [slotEndPart(p, other)]; }
    const slack = new THREE.Vector3();
    const hand = { plug: gp, lead: 0.035 };
    const parts = head.length ? head.concat([slack, hand]) : [hand, slack];
    const tube = cable(slug, parts);
    grp.add(tube);
    const update = () => {
      const e = wireExit(gp);
      if (head.length) {
        const h = head[head.length - 1];
        const hp = h.isVector3 ? h : wireExit(h.plug).addScaledVector(wireDir(h.plug), 0.08);
        slack.copy(hp).lerp(e, 0.5);
        slack.y = Math.max(0.757, slack.y - 0.03 - 0.12 * hp.distanceTo(e));   // the wire sags, but not through the desk
      } else {
        slack.copy(e).add(new THREE.Vector3(0, 0.12, 0));
      }
      tube.userData.refresh();
    };
    return { grp: grp, tube: tube, update: update };
  }
  function ghostShow(slug, at) {
    ghostHide();
    const obj = ghostModel(slug);
    ghost = { slug: slug, obj: obj, target: new THREE.Vector3(), quat: new THREE.Quaternion() };
    obj.visible = !!at;
    if (at) { obj.position.copy(at); ghost.target.copy(at); }
    fx.add(obj);
    if (isPlugged(slug)) {
      if (at) obj.quaternion.copy(heldPlugQuat());
      ghost.wire = ghostCable(slug, obj);
      ghost.wire.tube.visible = obj.visible;
      fx.add(ghost.wire.grp);
      if (obj.visible) ghost.wire.update();
    }
  }
  function ghostHide() {
    if (ghost) {
      fx.remove(ghost.obj); disposeTree(ghost.obj);
      if (ghost.wire) { fx.remove(ghost.wire.grp); disposeTree(ghost.wire.grp); }
      ghost = null;
    }
    document.body.classList.remove('g3-ghost');
  }
  // a held plug points its face into the scene (the way it will go into a port), tipped down a little,
  // so it only turns a bit when it reaches a port
  const heldDir = new THREE.Vector3();
  function heldPlugQuat() {
    camera.getWorldDirection(camDir);
    heldDir.copy(camDir).negate().multiplyScalar(0.75).addScaledVector(UP, 0.65).normalize();
    return plugQuat(heldDir);
  }
  // over a slot the ghost waits just in front of it; elsewhere it floats under the pointer
  function ghostAim(x, y, slotId) {
    if (!ghost) return;
    const plugged = isPlugged(ghost.slug);
    if (slotId) {
      const s = SLOTS[slotId], n = V(s.n);
      ghost.target.copy(W(s.pos)).addScaledVector(n, plugged ? 0.04 : 0.07);
      ghost.quat.copy(plugged ? plugQuat(n, s.plugX) : NO_TURN);
    } else {
      const r = canvas.getBoundingClientRect();
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      camera.getWorldDirection(camDir);
      dragPlane.setFromNormalAndCoplanarPoint(camDir, cam.target.clone().lerp(camera.position, 0.3));
      if (!raycaster.ray.intersectPlane(dragPlane, planeHit)) return;
      ghost.target.copy(planeHit);
      ghost.quat.copy(plugged ? heldPlugQuat() : NO_TURN);
    }
    if (!ghost.obj.visible) { ghost.obj.visible = true; ghost.obj.position.copy(ghost.target); ghost.obj.quaternion.copy(ghost.quat); }
    if (ghost.wire) ghost.wire.tube.visible = true;
  }

  // fromSlot: a part lifted out of the case goes back there if it is dropped on nothing.
  // pulled: a plug pulled out of its port stays out (it falls onto the desk) if it is dropped on nothing.
  // keepPanel: the part came from the side panel's list, so that button stays where it is until the drop.
  function dragStart(slug, at, fromSlot, pulled, keepPanel) {
    if (window.getSelection) window.getSelection().removeAllRanges();
    ghostShow(slug, at);
    st.dragFrom = fromSlot || null;
    st.dragPulled = !!pulled;
    st.dragging = slug;
    B.sfx(pulled ? 'unplug' : 'pick');
    sync();
    st.selected = null;
    st.removeAsk = null;
    if (st.view === 'desk') setView(L.main);
    stage.classList.add('is-drop-target');
    if (keepPanel) {
      panel.querySelectorAll('.g3-choose').forEach(n => n.remove());
      panel.querySelectorAll('.tray-btn.is-selected').forEach(b => { b.classList.remove('is-selected'); b.setAttribute('aria-pressed', 'false'); });
    } else renderPanelBody();
    if (at) renderDock();          // picked up in 3D: the dock card shows it is out again (a dock drag keeps its card)
  }

  function dragMove(x, y) {
    const hit = document.elementFromPoint(x, y);
    const vb = hit && hit.closest('.view-btn');
    if (vb && vb.dataset.view && vb.dataset.view !== st.view) setView(vb.dataset.view);
    const over = overCanvas(x, y);
    document.body.classList.toggle('g3-ghost', over && !!ghost);   // the 3D ghost takes over from the card
    if (ghost && !over) { ghost.obj.visible = false; if (ghost.wire) ghost.wire.tube.visible = false; }
    if (over) {
      const p = dropTarget(x, y);
      ghostAim(x, y, p && p.id);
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
    const slug = st.dragging, back = st.dragFrom, pulled = st.dragPulled;
    const from = ghost && ghost.obj.visible ? ghost.obj.position.clone() : null;
    const fromQ = from ? ghost.obj.quaternion.clone() : null;
    st.dragging = null;
    st.dragFrom = null;
    st.dragPulled = false;
    ghostHide();
    stage.classList.remove('is-drop-target');
    setHover(null, 0, 0);
    if (!slug) return;
    const p = pt && overCanvas(pt[0], pt[1]) ? dropTarget(pt[0], pt[1]) : null;
    if (p) { place(slug, p.id, from, fromQ); return; }
    if (back && slotOpen(back)) { place(slug, back, from, fromQ); return; }   // a part picked up in 3D goes back where it was
    sync();
    returnAnim(slug, from, fromQ);                                            // an unplugged cable falls back onto the desk
    if (pulled) { say('info', T('You unplugged the :name.', { name: nameOf(slug) })); return; }
    if (!pt || !overCanvas(pt[0], pt[1])) { renderPanel(); return; }
    say('info', T('Drop the :name on one of the glowing boxes in the 3D view.', { name: nameOf(slug) }));
  }

  /* =====================================================================
   * Resize and animation loop
   * =================================================================== */
  // On a computer screen the parts list floats over the right side of the 3D view (see style.css).
  // The camera then aims at the middle of the space left of it, so the computer is never hidden behind it.
  function resize() {
    const r = stage.getBoundingClientRect();
    const w = Math.max(320, Math.floor(r.width)), h = Math.max(260, Math.floor(r.height));
    renderer.setSize(w, h, false);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    let cover = 0;
    const side = document.querySelector('.g3-side');
    if (side) {
      const sr = side.getBoundingClientRect();
      if (sr.width && sr.left > r.left && sr.left < r.right && sr.top < r.bottom && sr.bottom > r.top) cover = Math.min(Math.round(r.right - sr.left), Math.round(w * 0.45));
    }
    if (cover > 0) {
      camera.aspect = (w + cover) / h;
      camera.setViewOffset(w + cover, h, cover, 0, w, h);   // a wider picture, cut so its middle sits left of the list
    } else {
      camera.aspect = w / h;
      camera.clearViewOffset();
    }
    freeAspect = (w - cover) / h;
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

    const holding = !!(st.selected || st.dragging);
    const pulse = holding ? 0.38 + 0.22 * Math.sin(t * 5) : 0.2;
    Object.values(markers).forEach(m => {
      m.material.opacity = m.userData.hot ? 0.75 : pulse;
      const edge = m.userData.edge;
      edge.visible = holding;
      if (holding) { edge.material.color.setHex(m.userData.hot ? 0x3ddc84 : 0xffd23f); edge.material.opacity = m.userData.hot ? 1 : 0.55 + 0.45 * Math.sin(t * 5); }
    });

    if (ghost && ghost.obj.visible) {         // the held part eases after the pointer
      const k = REDUCE ? 1 : 1 - Math.exp(-dt * 18);
      ghost.obj.position.lerp(ghost.target, k);
      ghost.obj.quaternion.slerp(ghost.quat, k);
      if (ghost.wire) ghost.wire.update();
    }
    if (tweens.length) runTweens(performance.now());

    for (let i = 0; i < rgbMats.length; i++) {
      const m = rgbMats[i];
      if (m.userData.hl) continue;
      m.emissive.setHSL(((REDUCE ? 0 : t / 8) + m.userData.rgb) % 1, 1, 0.5);
      m.emissiveIntensity = st.pcOn ? 1.6 : 0.12;
    }
    for (let i = 0; i < blinkMats.length; i++) {
      const b = blinkMats[i].userData.blink;
      blinkMats[i].emissiveIntensity = REDUCE ? 1 : 1 + Math.sin(t * b[0] + b[1]) * 0.9;
    }

    if (st.pcOn) {
      for (let i = 0; i < rotors.length; i++) {
        const r = rotors[i];
        if (r.userData.spin === 'z') r.rotation.z -= dt * 18; else r.rotation.x += dt * 18;
      }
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
      B.levelIntro();   // "Ready? Go!" once the 3D computer is on screen
    }
    requestAnimationFrame(frame);
  }

  /* =====================================================================
   * How to play
   *   A button next to the camera buttons opens the steps over the scene.
   *   The button, the close button or Esc hides them again.
   * =================================================================== */
  const howBtn = el('button', { type: 'button', class: 'g3-howbtn', 'aria-label': T('How to play'), title: T('How to play'), 'aria-expanded': 'false', 'aria-controls': 'g3-howto' }, [
    el('span', { class: 'q', 'aria-hidden': 'true', text: '?' }), el('span', { class: 'lbl', text: T('How to play') })
  ]);
  const howBox = el('div', { class: 'g3-howto', id: 'g3-howto', role: 'region', 'aria-label': T('How to play') });
  howBox.hidden = true;
  function showHow(on) {
    howBox.hidden = !on;
    howBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
    howBtn.classList.toggle('is-active', on);
    if (!on) return;
    howBox.innerHTML = '';
    howBox.appendChild(el('div', { class: 'g3-howto-head' }, [
      el('h3', { text: T('How to play') }),
      el('button', { type: 'button', class: 'g3-howto-x', 'aria-label': T('Close'), title: T('Close'), text: '×', onclick: () => { showHow(false); howBtn.focus(); } })
    ]));
    howBox.appendChild(helpList());
  }
  howBtn.addEventListener('click', () => showHow(howBox.hidden));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !howBox.hidden) { showHow(false); howBtn.focus(); } });
  // the camera buttons and How to play share one row over the scene
  const tools = el('div', { class: 'g3-tools' });
  viewsBar.parentNode.insertBefore(tools, viewsBar);
  tools.appendChild(viewsBar);
  tools.appendChild(howBtn);
  stage.appendChild(howBox);

  /* ---------- start ---------- */
  resize();
  setScreen('off');
  sync();
  setView('desk', true);
  renderPanel();
  requestAnimationFrame(frame);
}
