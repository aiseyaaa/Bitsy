/*
 * The 3D models for every installable part.
 *
 * Each builder returns a group whose origin is the slot's mount point, so the
 * part can simply be placed at the slot position. Motherboard parts face +x.
 *
 * When the PC Parts 3D Kit loaded (build3d/pc-kit.js, passed in as KIT), the
 * detailed kit models are used (see KIT_BUILD below); the simple shapes in
 * BUILD are the fallback, and the speakers always come from BUILD.
 */
import * as THREE from 'three';

export function createParts({ C, kit, screen, KIT, applyEnv }) {
  const { mat, box, cyl, rotor } = kit;
  const { screenMat, monLedMat } = screen;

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

  /* ---------- the PC Parts 3D Kit models (1 kit unit = 100 mm) ---------- */
  const S = 0.1;
  const scaled = (obj) => { const w = new THREE.Group(); obj.scale.multiplyScalar(S); obj.position.multiplyScalar(S); w.add(obj); return w; };
  // obj is in motherboard units with its origin at the slot's mount point; the board stands upright facing +x
  const onBoard = (obj) => { const w = new THREE.Group(), b = new THREE.Group(); b.rotation.z = -Math.PI / 2; b.scale.setScalar(S); b.add(obj); w.add(b); return w; };
  const KIT_BUILD = KIT ? {
    motherboard: () => onBoard(KIT.Board(false, true)),
    cpu: () => onBoard(KIT.CPU()),
    'cpu-cooler': () => onBoard(KIT.Cooler(false)),
    ram: () => onBoard(KIT.RAM()),
    ssd: () => { const n = KIT.NVMe(); n.rotation.y = Math.PI / 2; return onBoard(n); },
    gpu: () => {
      // the card stands on its gold fingers in the PCIe slot, bracket to the back of the case
      const g = KIT.GPU();
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
      g.position.set(0, 0.6, 0.83);
      return onBoard(g);
    },
    psu: () => scaled(KIT.PSU(false)),
    hdd: () => scaled(KIT.HDD()),
    monitor: () => { const m = KIT.Slim(false); m.position.z = 0.6; return scaled(m); },    // base centred on the origin
    keyboard: () => scaled(KIT.Keyboard(false)),
    mouse: () => { const m = KIT.Mouse(false, 2); m.position.y = 0.06; return scaled(m); }    // on its mouse pad
  } : {};

  /*
   * Cable plugs (kit convention: the end that goes in faces -y at y = 0, the wire leaves at +y).
   * Each returns [model, scale]; userData.ey on the result is where the wire leaves, in metres.
   */
  const usbPlug = () => {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.09), KIT.steel); shell.position.y = 0.1; g.add(shell);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.14), KIT.M(0x1a1c21, 0.3, 0.55)); body.position.y = 0.36; g.add(body);
    const relief = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.12, 16), KIT.blk); relief.position.y = 0.58; g.add(relief);
    g.userData.ey = 0.64;
    return g;
  };
  const audioPlug = () => {
    const g = new THREE.Group();
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.22, 16), KIT.steel); tip.position.y = 0.11; g.add(tip);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 16), KIT.blk); band.position.y = 0.08; g.add(band);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 20), KIT.M(0x2a8a3a, 0.2, 0.5)); body.position.y = 0.37; g.add(body);
    const relief = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, 0.12, 16), KIT.blk); relief.position.y = 0.58; g.add(relief);
    g.userData.ey = 0.64;
    return g;
  };
  const PLUG_BUILD = KIT ? {
    hdmi: () => [KIT.HdmiPlug(), 0.8],      // into the HDMI port on the back of the case
    hdmi1: () => [KIT.HdmiPlug(), 1],       // into the monitor
    usb: () => [usbPlug(), 1],
    audio: () => [audioPlug(), 1],
    ac: () => [KIT.AcPlug(), 1],
    wall: () => [KIT.WallPlug(), 1],
    atx24: () => [KIT.Plug('atx24'), 1],
    sdata: () => [KIT.Plug('sdata'), 1]
  } : {};
  function plugTemplate(type) {
    const key = 'plug:' + type;
    if (!templates[key]) {
      const [m, k] = PLUG_BUILD[type]();
      const w = new THREE.Group();
      m.scale.setScalar(S * k);
      w.add(m);
      w.userData.ey = (m.userData.ey || 0) * S * k;
      prepare(w);
      templates[key] = w;
    }
    return templates[key];
  }
  /* A plug model (with its own materials), or null without the kit. */
  function makePlug(type) {
    if (!PLUG_BUILD[type]) return null;
    return ownCopy(plugTemplate(type));
  }
  const plugEy = (type) => (PLUG_BUILD[type] ? plugTemplate(type).userData.ey : 0);

  /* Each kit model is built once; every part placed in the scene is a copy that shares its geometry. */
  const templates = {};
  function prepare(g) {
    g.traverse(o => {
      // links to other objects would be copied as JSON by clone(), so drop them
      Object.keys(o.userData).forEach(k => {
        const v = o.userData[k];
        if (v && typeof v === 'object' && (v.isObject3D || k === 'links' || k === 'dnd')) delete o.userData[k];
      });
      if (!o.isMesh) return;
      o.userData.keepGeo = true;
      if (o.material === screenMat || o.material === monLedMat) o.userData.keepMat = true;
      else [].concat(o.material).forEach(applyEnv);
    });
    return g;
  }
  function template(slug) {
    return templates[slug] || (templates[slug] = prepare(KIT_BUILD[slug]()));
  }
  function ownCopy(tpl) {
    const g = tpl.clone(true);
    const copies = new Map();
    const own = (m) => { if (!copies.has(m)) copies.set(m, m.clone()); return copies.get(m); };
    g.traverse(o => { if (o.isMesh && !o.userData.keepMat) o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material); });
    return g;
  }

  /* Each part gets its own copy of its materials so it can glow on its own. */
  function makePart(slug) {
    let g;
    if (KIT_BUILD[slug]) {
      g = ownCopy(template(slug));
    } else {
      g = BUILD[slug]();
      g.traverse(o => { if (o.isMesh && !o.userData.keepMat) o.material = o.material.clone(); });
    }
    if (slug === 'psu') {
      // the rocker switch on the back of the power supply (I = on, O = off)
      const rocker = g.userData.rocker || g.getObjectsByProperty('isMesh', true).find(o => o.userData.label === 'PSU power switch');
      const onColor = rocker ? rocker.material.color.getHex() : 0;
      g.userData.setSwitch = (off) => {
        if (!rocker) return;
        if (g.userData.rocker) rocker.position.y = off ? -0.004 : 0.004;
        else rocker.rotation.x = off ? -0.4 : 0.4;
        rocker.material.color.setHex(off ? 0x6b7190 : onColor);
      };
    }
    g.userData.pick = { type: 'part', slug: slug };
    return g;
  }

  return { BUILD, makePart, makePlug, plugEy };
}
