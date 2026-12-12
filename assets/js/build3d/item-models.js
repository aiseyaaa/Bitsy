/*
 * Turnable 3D models of every part, device and cable in Games 1 and 2.
 *
 * The models that the PC Parts 3D Kit already has (monitor, keyboard, mouse,
 * system unit, motherboard, CPU, cooler, RAM, SSD, hard drive, power supply,
 * graphics card, case fan and the HDMI / VGA / power / SATA / 24-pin plugs) are
 * taken from build3d/pc-kit.js. Everything else is made here in the same style:
 * the kit's materials (dark plastics, brushed steel, gold contacts), its
 * rounded-rectangle shapes and its printed labels.
 *
 * build(key) returns a new THREE.Group, or null when there is no model. The key
 * is an item's slug, or its picture name (icon) for parts the content manager
 * added later. The size of a model does not matter: the viewer frames it.
 * Front faces +z, up is +y.
 */
import * as THREE from 'three';

export function createItemModels(K) {
  const T = THREE, PI = Math.PI;
  const { M, box, cyl, st, tbl, Pg, Rr, slab, ring, dots, steel, blk, gold } = K;
  const V = (x, y, z) => new T.Vector3(x, y, z);

  /* ---------- shapes in the kit's style ---------- */
  const plastic = M(0x1d2026, 0.25, 0.55), plasticMid = M(0x2a2d34, 0.3, 0.5), rubber = M(0x111214, 0, 0.9);
  const light = M(0xe4e6ea, 0.1, 0.45), lightTrim = M(0xc9cdd3, 0.2, 0.45);
  const led = (c) => M(0x111111, 0, 0.4, { emissive: c, emissiveIntensity: 1.6 });

  // A box with rounded corners (radius r) and softened edges.
  // axis 'z': rounded when seen from the front (w along x, h along y, depth d along z)
  // axis 'y': rounded when seen from above (w along x, d along z, height h along y)
  function rbox(p, w, h, d, r, m, x, y, z, axis) {
    const up = axis === 'y';
    const W = w, H = up ? d : h, D = up ? h : d;
    const b = Math.min(r * 0.5, D * 0.3);
    const rr = Math.max(0.0005, Math.min(r, W / 2 - b - 0.0005, H / 2 - b - 0.0005) - b * 0.2);
    const sh = K.rrp(new T.Shape(), W - 2 * b, H - 2 * b, rr);
    const geo = new T.ExtrudeGeometry(sh, { depth: Math.max(0.0005, D - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 12 });
    geo.translate(0, 0, -Math.max(0.0005, D - 2 * b) / 2);
    if (up) geo.rotateX(-PI / 2);
    const o = new T.Mesh(geo, m);
    o.position.set(x || 0, y || 0, z || 0);
    p.add(o);
    return o;
  }
  // a cylinder lying along x or z (the kit's cyl stands along y)
  function cylAx(p, r, h, m, x, y, z, axis, seg) {
    const o = new T.Mesh(new T.CylinderGeometry(r, r, h, seg || 32), m);
    if (axis === 'x') o.rotation.z = PI / 2;
    if (axis === 'z') o.rotation.x = PI / 2;
    o.position.set(x || 0, y || 0, z || 0);
    p.add(o);
    return o;
  }
  function tube(p, pts, r, m, seg, radial) {
    const curve = new T.CatmullRomCurve3(pts);
    const o = new T.Mesh(new T.TubeGeometry(curve, seg || 64, r, radial || 10), m);
    p.add(o);
    return o;
  }
  function torus(p, R, r, m, x, y, z, rx, ry, arc) {
    const o = new T.Mesh(new T.TorusGeometry(R, r, 12, 48, arc || PI * 2), m);
    o.position.set(x || 0, y || 0, z || 0);
    o.rotation.set(rx || 0, ry || 0, 0);
    p.add(o);
    return o;
  }
  // a speaker cone facing +z: a shallow cone, a rubber surround and a dust cap
  function cone(p, R, x, y, z) {
    const g = new T.Group();
    const prof = [V(0.2 * R, -0.28 * R, 0), V(0.5 * R, -0.18 * R, 0), V(0.86 * R, -0.04 * R, 0), V(0.9 * R, 0, 0)].map(v => new T.Vector2(v.x, v.y));
    const c = new T.Mesh(new T.LatheGeometry(prof, 40), M(0x15171a, 0.1, 0.8, { side: T.DoubleSide }));
    c.rotation.x = PI / 2;
    g.add(c);
    torus(g, 0.94 * R, 0.07 * R, rubber, 0, 0, 0.0);
    const cap = new T.Mesh(new T.SphereGeometry(0.24 * R, 24, 12, 0, PI * 2, 0, PI / 2), M(0x2a2d33, 0.4, 0.4));
    cap.rotation.x = PI / 2;
    cap.scale.y = 0.5;
    cap.position.z = -0.24 * R;
    g.add(cap);
    torus(g, 1.04 * R, 0.035 * R, M(0x3a3d44, 0.7, 0.35), 0, 0, 0.02 * R);
    g.position.set(x, y, z);
    p.add(g);
    return g;
  }
  // a speaker grille / microphone mesh: dots on a dark metal
  let GRILLE = null;
  function grilleTex() {
    if (GRILLE) return GRILLE;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const q = c.getContext('2d');
    q.fillStyle = '#3a3e46'; q.fillRect(0, 0, 256, 256);
    q.fillStyle = '#0d0e11';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { q.beginPath(); q.arc(x * 16 + 8 + (y % 2) * 8, y * 16 + 8, 5, 0, 7); q.fill(); }
    GRILLE = new T.CanvasTexture(c);
    GRILLE.colorSpace = T.SRGBColorSpace;
    GRILLE.wrapS = GRILLE.wrapT = T.RepeatWrapping;
    return GRILLE;
  }
  const grille = (rx, ry) => { const t = grilleTex().clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return new T.MeshStandardMaterial({ map: t, metalness: 0.6, roughness: 0.45 }); };

  /* ---------- plugs for the cables (kit convention: the end that goes in faces -y, the wire leaves at +y) ---------- */
  // a round piece standing along y (rTop at the top), used for plug boots and jack plugs
  function yc(p, rTop, rBot, h, m, y, seg) {
    const o = new T.Mesh(new T.CylinderGeometry(rTop, rBot, h, seg || 20), m);
    o.position.y = y;
    p.add(o);
    return o;
  }
  // a metal shell of the given outline, from y = 0 (the end that goes in) up to y = h
  function shell(p, outline, h, m) {
    const geo = new T.ExtrudeGeometry(outline(new T.Shape()), { depth: h, bevelEnabled: false, curveSegments: 12 });
    geo.rotateX(PI / 2);
    geo.translate(0, h, 0);
    const o = new T.Mesh(geo, m);
    p.add(o);
    return o;
  }
  function usbAPlug() {
    const g = new T.Group();
    box(g, 0.24, 0.2, 0.09, steel, 0, 0.1, 0);
    box(g, 0.2, 0.17, 0.035, M(0x2f6fd6, 0.1, 0.5), 0, 0.09, 0.012);              // the blue tongue inside (USB 3)
    [-0.05, 0.05].forEach(x => box(g, 0.04, 0.04, 0.005, blk, x, 0.06, 0.046));    // the two square holes
    rbox(g, 0.3, 0.34, 0.14, 0.04, plastic, 0, 0.36, 0);
    st(g, 'USB', '', 0.16, 0.07, '#1d2026', '#c9cdd3', 0, 0.4, 0.071);
    yc(g, 0.035, 0.06, 0.14, blk, 0.59, 16);
    g.userData.ey = 0.66; g.userData.wr = 0.035;
    return g;
  }
  function usbBPlug() {
    const g = new T.Group();
    shell(g, Pg([[-0.11, -0.1], [0.11, -0.1], [0.11, 0.04], [0.06, 0.1], [-0.06, 0.1], [-0.11, 0.04]]), 0.16, steel);
    rbox(g, 0.32, 0.32, 0.26, 0.05, plastic, 0, 0.32, 0);
    yc(g, 0.035, 0.06, 0.14, blk, 0.54, 16);
    g.userData.ey = 0.61; g.userData.wr = 0.035;
    return g;
  }
  function usbCPlug() {
    const g = new T.Group(), wh = M(0xeeeeee, 0.1, 0.5);
    shell(g, Rr(0.17, 0.065, 0.03), 0.16, steel);
    rbox(g, 0.26, 0.36, 0.12, 0.05, wh, 0, 0.34, 0);
    yc(g, 0.03, 0.05, 0.12, wh, 0.57, 16);
    g.userData.ey = 0.63; g.userData.wr = 0.03;
    return g;
  }
  function dpPlug() {
    const g = new T.Group();
    shell(g, Pg([[-0.11, -0.04], [0.08, -0.04], [0.11, -0.01], [0.11, 0.04], [-0.11, 0.04]]), 0.16, steel);   // one corner cut off
    rbox(g, 0.32, 0.36, 0.13, 0.04, plastic, 0, 0.34, 0);
    box(g, 0.12, 0.08, 0.02, plasticMid, 0, 0.27, 0.07);                             // the latch button
    st(g, 'DP', '', 0.12, 0.06, '#1d2026', '#c9cdd3', 0, 0.42, 0.066);
    yc(g, 0.035, 0.06, 0.13, blk, 0.58, 16);
    g.userData.ey = 0.64; g.userData.wr = 0.035;
    return g;
  }
  function rj45Plug() {
    const g = new T.Group(), clear = M(0xdde8f0, 0.1, 0.1, { transparent: true, opacity: 0.55 }), boot = M(0x2f6fd6, 0.1, 0.55);
    box(g, 0.24, 0.3, 0.2, clear, 0, 0.15, 0);
    for (let i = 0; i < 8; i++) box(g, 0.012, 0.08, 0.03, gold, -0.0875 + i * 0.025, 0.05, 0.09);   // the eight contacts
    const clip = box(g, 0.1, 0.22, 0.012, clear, 0, 0.17, -0.12);                       // the clip that locks it in
    clip.rotation.x = 0.25;
    rbox(g, 0.26, 0.24, 0.24, 0.06, boot, 0, 0.4, 0);
    yc(g, 0.045, 0.07, 0.12, boot, 0.58, 16);
    g.userData.ey = 0.64; g.userData.wr = 0.04;
    return g;
  }
  function audioPlug(col) {
    const g = new T.Group();
    yc(g, 0.034, 0.034, 0.22, steel, 0.11, 16);
    yc(g, 0.001, 0.034, 0.03, steel, -0.015, 16).rotation.x = PI;                    // the rounded tip
    [0.05, 0.12].forEach(y => yc(g, 0.036, 0.036, 0.012, blk, y, 16));              // the black rings
    yc(g, 0.07, 0.07, 0.3, M(col || 0x2a8a3a, 0.2, 0.5), 0.37, 24);
    yc(g, 0.03, 0.055, 0.12, blk, 0.58, 16);
    g.userData.ey = 0.64; g.userData.wr = 0.03;
    return g;
  }

  /* A cable with a plug at each end, laid in a loose loop behind them, so both plugs face the viewer. */
  function cableItem(makeA, makeB, color, opts) {
    opts = opts || {};
    const g = new T.Group(), S = opts.spread || 0.75;
    const ends = [[makeA(), -1], [makeB(), 1]].map(([pl, s]) => {
      const holder = new T.Group();
      holder.quaternion.setFromEuler(new T.Euler(-PI / 2 - 0.3, s * 0.45, 0, 'YXZ'));
      holder.position.set(s * S, 0, 0.35 * S);
      holder.add(pl);
      g.add(holder);
      holder.updateMatrixWorld(true);
      return {
        q: holder.quaternion,
        exit: V(0, pl.userData.ey || 0.4, 0).applyMatrix4(holder.matrixWorld),
        dir: V(0, 1, 0).applyQuaternion(holder.quaternion),
        wr: pl.userData.wr
      };
    });
    const [A, B] = ends;
    const r = opts.r || A.wr || 0.035;
    const pts = [
      A.exit, A.exit.clone().addScaledVector(A.dir, 0.3 * S),
      V(-0.95 * S, -0.2 * S, -0.75 * S), V(-0.35 * S, -0.05 * S, -1.45 * S), V(0.45 * S, 0.05 * S, -1.4 * S),
      V(1.0 * S, -0.15 * S, -0.7 * S),
      B.exit.clone().addScaledVector(B.dir, 0.3 * S), B.exit
    ];
    if (opts.wires) {
      // a bundle of coloured wires (the 24-pin cable): one thin tube for each wire, side by side
      const n = pts.length, q = new T.Quaternion();
      opts.wires.forEach(([dx, dz, c]) => {
        const wp = pts.map((p, i) => { q.slerpQuaternions(A.q, B.q, i / (n - 1)); return p.clone().add(V(dx, 0, dz).applyQuaternion(q)); });
        tube(g, wp, r, M(c, 0.1, 0.7), 90, 6);
      });
    } else {
      tube(g, pts, r, M(color, 0.1, 0.75), 120, 12);
    }
    return g;
  }

  /* ---------- the models ---------- */
  const MODELS = {
    /* ----- from the kit ----- */
    monitor: () => K.Slim(false),
    keyboard: () => K.Keyboard(false),
    mouse: () => K.Mouse(false, 0),
    'system-unit': () => K.Full(),
    motherboard: () => K.Board(false, false),
    cpu: () => K.CPU(),
    ram: () => K.RAM(),
    ssd: () => K.NVMe(),
    hdd: () => K.HDD(),
    psu: () => K.PSU(true),
    gpu: () => K.GPU(),
    'cpu-cooler': () => K.Cooler(false),
    'case-fan': () => K.fan(),

    /* ----- devices made in the kit's style ----- */
    printer() {
      const g = new T.Group();
      rbox(g, 4.2, 1.4, 3.0, 0.28, light, 0, 0.7, 0, 'y');                               // body
      rbox(g, 3.9, 0.14, 1.9, 0.2, lightTrim, 0, 1.45, -0.45, 'y');                       // top lid
      const tray = new T.Group(); tray.position.set(0, 1.4, -1.25); tray.rotation.x = -0.95; g.add(tray);   // paper going in at the back
      box(tray, 3.2, 1.8, 0.05, lightTrim, 0, 0.9, 0);
      box(tray, 2.7, 1.6, 0.03, M(0xffffff, 0, 0.8), 0, 1.0, 0.04);
      box(g, 3.3, 0.16, 0.08, blk, 0, 0.5, 1.5);                                           // the slot the paper comes out of
      box(g, 3.1, 0.05, 1.2, lightTrim, 0, 0.3, 2.05);                                    // output tray
      st(g, 'Hello, Bitsy!', 'Printed page', 2.5, 0.95, '#ffffff', '#1d2340', 0, 0.34, 2.05, -PI / 2);
      box(g, 1.25, 0.06, 0.55, plastic, 1.25, 1.42, 1.05);                                 // control panel
      box(g, 0.5, 0.01, 0.3, M(0x0b1220, 0.2, 0.3, { emissive: 0x2bb5a0, emissiveIntensity: 0.6 }), 1.05, 1.455, 1.05);
      [1.5, 1.72].forEach(x => cyl(g, 0.07, 0.04, plasticMid, x, 1.46, 1.05));
      cyl(g, 0.035, 0.02, led(0x38d27a), 1.85, 1.46, 0.85);
      st(g, 'LX-420', 'INKJET PRINTER', 1.1, 0.3, '#e4e6ea', '#2a2d34', -1.3, 1.0, 1.501);
      [[-1.8, -1.2], [1.8, -1.2], [-1.8, 1.2], [1.8, 1.2]].forEach(([x, z]) => cyl(g, 0.12, 0.06, rubber, x, 0.0, z));
      return g;
    },
    microphone() {
      const g = new T.Group();
      cyl(g, 0.75, 0.14, plastic, 0, 0.07, 0);                                             // base
      torus(g, 0.75, 0.04, rubber, 0, 0.02, 0, PI / 2);
      cyl(g, 0.07, 1.25, steel, 0, 0.75, 0);                                               // stem
      torus(g, 0.5, 0.05, plastic, 0, 1.75, 0, 0, 0, PI);                                  // the U that holds the head
      g.children[g.children.length - 1].rotation.z = PI;
      [-0.48, 0.48].forEach(x => cylAx(g, 0.09, 0.2, steel, x, 1.75, 0, 'x'));
      const head = new T.Group(); head.position.y = 2.0; head.rotation.x = 0.12; g.add(head);
      const cap = new T.Mesh(new T.CapsuleGeometry(0.4, 0.75, 12, 32), grille(3, 3));
      head.add(cap);
      cyl(head, 0.415, 0.42, M(0x23262c, 0.5, 0.4), 0, -0.35, 0);                         // the solid lower half
      torus(head, 0.415, 0.025, gold, 0, -0.14, 0, PI / 2);
      cylAx(head, 0.07, 0.04, led(0x38d27a), 0, -0.3, 0.42, 'z');
      st(head, 'MIC', '', 0.3, 0.12, '#23262c', '#c9cdd3', 0, -0.47, 0.418);
      return g;
    },
    'flash-drive'() {
      const g = new T.Group();
      rbox(g, 4.2, 0.9, 1.9, 0.4, plastic, -0.4, 0, 0, 'y');                               // body
      rbox(g, 1.5, 0.92, 1.92, 0.3, M(0xff7a45, 0.2, 0.5), 0.6, 0, 0, 'y');               // coloured slider
      box(g, 1.2, 0.45, 1.2, steel, 2.3, 0, 0);                                            // the USB plug
      box(g, 1.1, 0.12, 1.05, M(0x2f6fd6, 0.1, 0.5), 2.36, 0.1, 0);
      [-0.3, 0.3].forEach(z => box(g, 0.25, 0.02, 0.25, blk, 2.45, 0.226, z));
      torus(g, 0.32, 0.08, steel, -2.75, 0, 0, PI / 2);                                    // key ring loop
      cyl(g, 0.07, 0.02, led(0x3ad1c8), -1.9, 0.46, 0.55);
      st(g, '16 GB', 'USB 3.0', 1.7, 0.85, '#1d2026', '#e5e7eb', -1.0, 0.452, 0, -PI / 2);
      return g;
    },
    speakers() {
      const g = new T.Group();
      [-1, 1].forEach(s => {
        const sp = new T.Group(); sp.position.set(s * 0.75, 0, 0); sp.rotation.y = -s * 0.22; g.add(sp);
        rbox(sp, 1.0, 1.7, 1.2, 0.1, plastic, 0, 0.85, 0, 'y');
        box(sp, 0.9, 1.6, 0.02, plasticMid, 0, 0.85, 0.6);
        cone(sp, 0.34, 0, 0.55, 0.61);
        cone(sp, 0.12, 0, 1.25, 0.61);
        if (s > 0) {
          cylAx(sp, 0.08, 0.06, steel, 0.32, 0.18, 0.62, 'z');                               // volume knob
          cylAx(sp, 0.03, 0.02, led(0x3a8cff), -0.32, 0.18, 0.61, 'z');
        }
      });
      tube(g, [V(-0.75, 0.08, -0.6), V(-0.4, 0.02, -0.9), V(0.4, 0.02, -0.9), V(0.75, 0.08, -0.6)], 0.025, blk);
      return g;
    },
    webcam() {
      const g = new T.Group();
      const body = new T.Mesh(new T.CapsuleGeometry(0.55, 1.6, 12, 32), plastic);
      body.rotation.z = PI / 2; body.position.y = 1.0; g.add(body);
      cylAx(g, 0.42, 0.12, M(0x0b0c0e, 0.4, 0.2), 0, 1.0, 0.5, 'z');                       // lens
      cylAx(g, 0.32, 0.13, M(0x0a1424, 0.9, 0.05), 0, 1.0, 0.51, 'z');
      cylAx(g, 0.15, 0.135, M(0x1b3f8f, 0.9, 0.05), 0, 1.0, 0.515, 'z');
      torus(g, 0.42, 0.03, steel, 0, 1.0, 0.57);
      cylAx(g, 0.04, 0.12, led(0x38d27a), 0.75, 1.15, 0.47, 'z');
      cylAx(g, 0.1, 0.5, plasticMid, 0, 0.45, 0, 'x');                                     // hinge
      box(g, 0.25, 0.45, 0.25, plasticMid, 0, 0.62, 0);
      rbox(g, 1.3, 0.1, 0.9, 0.12, plastic, 0, 0.4, 0.05, 'y');                            // the clip that sits on a monitor
      const leg = rbox(g, 1.3, 0.8, 0.1, 0.12, plastic, 0, 0.05, -0.38, 'z'); leg.rotation.x = -0.15;
      return g;
    },
    headphones() {
      const g = new T.Group();
      const arc = [];
      for (let i = 0; i <= 20; i++) { const a = PI * i / 20; arc.push(V(-Math.cos(a) * 1.55, Math.sin(a) * 1.55, 0)); }
      tube(g, arc, 0.1, plastic, 60, 12);                                                  // headband
      tube(g, arc.slice(5, 16).map(p => p.clone().multiplyScalar(0.94)), 0.13, M(0x2a2d34, 0, 0.9), 40, 12);   // its cushion
      [-1, 1].forEach(s => {
        box(g, 0.08, 0.6, 0.18, steel, s * 1.55, -0.2, 0);                                  // slider
        const cup = new T.Group(); cup.position.set(s * 1.5, -0.75, 0); g.add(cup);
        cylAx(cup, 0.62, 0.36, plastic, 0, 0, 0, 'x');
        torus(cup, 0.5, 0.17, M(0x2a2d34, 0, 0.95), -s * 0.2, 0, 0, 0, PI / 2);              // ear cushion
        torus(cup, 0.45, 0.035, M(0x2bb5a0, 0.3, 0.4), s * 0.19, 0, 0, 0, PI / 2);          // coloured ring
        cylAx(cup, 0.38, 0.02, M(0x3a3d44, 0.7, 0.35), s * 0.18, 0, 0, 'x');
      });
      const cable = [V(-1.5, -1.3, 0.05), V(-1.45, -1.8, 0.2), V(-1.0, -2.2, 0.35), V(-0.4, -2.3, 0.3)];
      tube(g, cable, 0.03, blk);
      const pl = audioPlug(0x111111); pl.scale.setScalar(1.6); pl.rotation.z = PI / 2; pl.position.set(0.62, -2.3, 0.3); g.add(pl);
      return g;
    },
    'game-controller'() {
      const g = new T.Group();
      const P = [[0, 1.05], [1.5, 1.15], [2.45, 0.95], [3.05, 0.2], [3.35, -1.0], [3.15, -1.9], [2.55, -2.1], [2.0, -1.6], [1.45, -0.8], [0.6, -0.65],
        [-0.6, -0.65], [-1.45, -0.8], [-2.0, -1.6], [-2.55, -2.1], [-3.15, -1.9], [-3.35, -1.0], [-3.05, 0.2], [-2.45, 0.95], [-1.5, 1.15]];
      const sh = new T.Shape(); sh.moveTo(P[0][0], P[0][1]); sh.splineThru(P.slice(1).concat([P[0]]).map(([x, y]) => new T.Vector2(x, y)));
      const geo = new T.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.22, bevelSegments: 5, curveSegments: 48 });
      geo.translate(0, 0, -0.225); geo.rotateX(-PI / 2);
      g.add(new T.Mesh(geo, M(0x23262c, 0.2, 0.55)));
      const top = 0.45;
      const stick = (x, z) => { cyl(g, 0.5, 0.08, blk, x, top, z); cyl(g, 0.16, 0.25, plasticMid, x, top + 0.12, z); cyl(g, 0.42, 0.14, rubber, x, top + 0.3, z); torus(g, 0.38, 0.03, M(0x2a2d34, 0, 0.9), x, top + 0.37, z, PI / 2); };
      stick(-1.75, -0.25); stick(1.0, 0.55);
      box(g, 0.95, 0.14, 0.3, plasticMid, -1.0, top + 0.07, 0.55); box(g, 0.3, 0.14, 0.95, plasticMid, -1.0, top + 0.07, 0.55);   // D-pad
      [['Y', 0xf2c12e, 0, -0.42], ['B', 0xe03030, 0.42, 0], ['A', 0x38b54a, 0, 0.42], ['X', 0x3a6fd6, -0.42, 0]].forEach(([l, c, dx, dz]) => {
        const x = 2.0 + dx, z = -0.25 + dz, hex = '#' + c.toString(16).padStart(6, '0');
        cyl(g, 0.24, 0.2, M(c, 0.2, 0.35), x, top + 0.1, z);
        st(g, l, '', 0.3, 0.3, hex, '#ffffff', x, top + 0.201, z, -PI / 2);
      });
      cyl(g, 0.26, 0.08, led(0x2bb5a0), 0, top + 0.05, -0.55);                              // home button
      [-0.45, 0.45].forEach(x => rbox(g, 0.28, 0.06, 0.16, 0.06, plasticMid, x, top + 0.03, -0.05, 'y'));
      [-1, 1].forEach(s => rbox(g, 1.3, 0.3, 0.45, 0.15, plasticMid, s * 2.05, 0.15, -1.05, 'y'));   // shoulder buttons
      return g;
    },
    scanner() {
      const g = new T.Group();
      rbox(g, 4.3, 0.55, 3.0, 0.16, M(0x2a2d34, 0.3, 0.5), 0, 0.275, 0, 'y');
      box(g, 3.6, 0.02, 2.4, M(0x6fb3d2, 0.1, 0.05, { transparent: true, opacity: 0.55 }), -0.15, 0.56, 0.05);   // glass
      box(g, 3.6, 0.03, 0.12, led(0xbff6ff), -0.15, 0.53, 0.4);                             // scanning light
      st(g, 'PHOTO', 'Grandma, 1999', 1.4, 1.0, '#f6efe2', '#7a5a3a', -1.0, 0.575, 0.3, -PI / 2);
      const lid = new T.Group(); lid.position.set(0, 0.56, -1.5); lid.rotation.x = -0.62; g.add(lid);
      rbox(lid, 4.3, 0.16, 3.0, 0.16, light, 0, 0.08, 1.5, 'y');
      box(lid, 4.0, 0.02, 2.7, M(0xffffff, 0, 0.9), 0, -0.005, 1.5);
      st(lid, 'SCAN-300', 'FLATBED SCANNER', 1.3, 0.36, '#e4e6ea', '#2a2d34', 0, 0.165, 2.4, -PI / 2);
      [1.3, 1.55, 1.8].forEach(x => cyl(g, 0.06, 0.03, plasticMid, x, 0.56, 1.3));
      cyl(g, 0.035, 0.02, led(0x38d27a), 1.05, 0.56, 1.3);
      return g;
    },
    projector() {
      const g = new T.Group();
      rbox(g, 3.0, 1.0, 2.3, 0.32, light, 0, 0.55, 0, 'y');
      rbox(g, 2.6, 0.04, 1.2, 0.2, lightTrim, 0.15, 1.05, -0.35, 'y');                     // top panel
      cylAx(g, 0.5, 0.2, plastic, -0.75, 0.55, 1.15, 'z');                                 // lens
      cylAx(g, 0.42, 0.25, M(0x2a2d34, 0.4, 0.4), -0.75, 0.55, 1.2, 'z');
      cylAx(g, 0.34, 0.26, M(0x101828, 0.9, 0.05, { emissive: 0x334466, emissiveIntensity: 0.4 }), -0.75, 0.55, 1.21, 'z');
      torus(g, 0.43, 0.025, steel, -0.75, 0.55, 1.33);
      for (let i = 0; i < 7; i++) box(g, 0.9, 0.04, 0.02, blk, 0.75, 0.3 + i * 0.07, 1.156);   // air vents
      [[-0.2, 0], [0.15, 0], [0.5, 0]].forEach(([x]) => cyl(g, 0.08, 0.04, plasticMid, x + 0.6, 1.08, 0.1));
      cyl(g, 0.04, 0.02, led(0x3a8cff), 1.2, 1.08, -0.3);
      [[-0.2, 1.05], [-0.5, 1.05]].forEach(([dx]) => box(g, 0.08, 0.02, 0.5, plasticMid, -0.75 + dx + 0.35, 1.07, 0.55));   // focus and zoom sliders
      st(g, 'PJ-800', 'PROJECTOR', 1.0, 0.3, '#c9cdd3', '#2a2d34', 0.6, 1.071, -0.6, -PI / 2);
      [[-1.1, 0.85], [1.1, 0.85], [-1.1, -0.85], [1.1, -0.85]].forEach(([x, z]) => cyl(g, 0.1, 0.1, rubber, x, 0.05, z));
      return g;
    },
    'memory-card'() {
      const g = new T.Group();
      const s = Pg([[-1.2, -1.6], [1.2, -1.6], [1.2, 1.2], [0.8, 1.6], [-1.2, 1.6]])(new T.Shape());
      const geo = new T.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2 });
      geo.translate(0, 0, -0.07);
      g.add(new T.Mesh(geo, M(0x1b2340, 0.2, 0.5)));
      st(g, 'SD', '32 GB · HC', 2.0, 2.2, '#2a3a8a', '#ffffff', 0, -0.25, 0.106);
      for (let i = 0; i < 8; i++) box(g, 0.17, 0.45, 0.01, gold, -0.95 + i * 0.25, 1.2, -0.107);   // contacts on the back
      box(g, 0.08, 0.35, 0.1, M(0xf2f2f2, 0.1, 0.5), -1.23, 0.4, 0);                        // lock switch
      return g;
    },
    'graphics-tablet'() {
      const g = new T.Group();
      rbox(g, 2.6, 0.09, 1.7, 0.12, plastic, 0, 0.045, 0, 'y');
      box(g, 1.85, 0.006, 1.3, M(0x2a2d34, 0.1, 0.85), 0.28, 0.093, 0);                     // drawing area
      [[-0.62, -0.62], [1.18, -0.62], [-0.62, 0.62], [1.18, 0.62]].forEach(([x, z]) => box(g, 0.08, 0.008, 0.08, M(0x6b7190, 0.1, 0.6), x, 0.095, z));
      for (let i = 0; i < 4; i++) rbox(g, 0.22, 0.03, 0.16, 0.05, plasticMid, -1.05, 0.1, -0.5 + i * 0.22, 'y');   // shortcut keys
      torus(g, 0.13, 0.025, M(0x3a3d44, 0.6, 0.4), -1.05, 0.1, 0.48, PI / 2);
      cyl(g, 0.02, 0.01, led(0x3ad1c8), -1.05, 0.096, 0.72);
      st(g, 'PEN TABLET', '', 0.6, 0.1, '#1d2026', '#7a8394', 0.28, 0.0905, 0.76, -PI / 2);
      const pen = new T.Group(); pen.position.set(0.35, 0.16, 0.05); pen.rotation.set(0, -0.55, 0); g.add(pen);
      cylAx(pen, 0.045, 1.2, plastic, 0, 0, 0, 'x');
      cylAx(pen, 0.05, 0.35, rubber, 0.35, 0, 0, 'x');
      [0.15, 0.25].forEach(x => box(pen, 0.07, 0.03, 0.04, plasticMid, x, 0.045, 0));
      const tip = new T.Mesh(new T.ConeGeometry(0.045, 0.14, 24), plastic); tip.rotation.z = -PI / 2; tip.position.x = 0.67; pen.add(tip);
      cylAx(pen, 0.008, 0.05, steel, 0.75, 0, 0, 'x');
      return g;
    },
    'barcode-reader'() {
      const g = new T.Group(), gun = M(0x2a2d34, 0.25, 0.5);
      rbox(g, 1.5, 1.0, 2.2, 0.35, gun, 0, 3.0, 0.2, 'y');                               // head
      box(g, 1.15, 0.6, 0.04, M(0x300000, 0.1, 0.1, { emissive: 0xff2020, emissiveIntensity: 1.1 }), 0, 3.0, 1.3);   // red window
      const h = rbox(g, 0.85, 2.6, 0.95, 0.35, gun, 0, 1.7, -0.45, 'z'); h.rotation.x = 0.32;    // handle
      const tr = rbox(g, 0.4, 0.55, 0.25, 0.1, M(0xf2c12e, 0.2, 0.45), 0, 2.2, 0.25, 'z'); tr.rotation.x = 0.3;     // trigger
      st(g, 'SCAN', '', 0.6, 0.2, '#2a2d34', '#c9cdd3', 0, 3.502, -0.2, -PI / 2);
      tube(g, [V(0, 0.45, -0.9), V(0, 0.1, -1.1), V(0.2, -0.1, -1.6), V(0.6, -0.15, -2.0)], 0.07, blk);
      const pack = new T.Group(); pack.position.set(0.4, 0.6, 2.5); pack.rotation.y = 1.1; g.add(pack);   // a product with a barcode
      box(pack, 1.6, 1.2, 0.7, M(0xe9c27a, 0, 0.8), 0, 0, 0);
      tbl(pack, ['', '4 806512 345678'], 1.2, 0.75, 0, -0.05, 0.352, 0, 0, '#ffffff', '#111111', true);
      return g;
    },
    'optical-drive'() {
      const g = new T.Group();
      box(g, 1.46, 0.41, 1.65, M(0xa9adb5, 0.85, 0.35), 0, 0, 0);
      tbl(g, ['DVD-RW DRIVE', 'SATA  ·  24x DVD±R', 'MODEL DV-24S'], 0.9, 0.5, 0, 0.207, -0.2, -PI / 2, 0, '#e8eaee', '#111', true);
      box(g, 1.48, 0.42, 0.06, plastic, 0, 0, 0.85);                                        // front panel
      box(g, 1.25, 0.012, 0.01, blk, 0, 0.05, 0.882);
      box(g, 0.14, 0.05, 0.02, plasticMid, 0.55, -0.12, 0.885);                             // eject button
      box(g, 0.05, 0.02, 0.01, led(0x38d27a), 0.38, -0.12, 0.882);
      st(g, 'DVD', 'RW', 0.2, 0.12, '#1d2026', '#c9cdd3', -0.55, -0.11, 0.881);
      const tr = new T.Group(); tr.position.set(0, 0.05, 1.5); g.add(tr);                  // the tray, pushed out
      box(tr, 1.3, 0.06, 1.3, plastic, 0, 0, 0);
      cyl(tr, 0.62, 0.015, M(0x0f1013, 0.3, 0.5), 0, 0.035, 0.05);
      const disc = new T.Mesh(new T.CylinderGeometry(0.58, 0.58, 0.012, 64), new T.MeshPhysicalMaterial({ color: 0xdfe6ee, metalness: 1, roughness: 0.15, iridescence: 1, iridescenceIOR: 1.5 }));
      disc.position.set(0, 0.05, 0.05); tr.add(disc);
      cyl(tr, 0.08, 0.016, M(0x2a2d34, 0.3, 0.5), 0, 0.052, 0.05);
      box(g, 0.3, 0.1, 0.03, blk, -0.4, 0, -0.84); box(g, 0.2, 0.1, 0.03, blk, -0.05, 0, -0.84);    // SATA ports on the back
      box(g, 0.24, 0.02, 0.031, gold, -0.4, 0, -0.84); box(g, 0.14, 0.02, 0.031, gold, -0.05, 0, -0.84);
      return g;
    },

    /* ----- cables ----- */
    'usb-cable': () => cableItem(usbAPlug, usbBPlug, 0x2a2d33),
    'usb-c-cable': () => cableItem(usbCPlug, usbCPlug, 0xeeeeee),
    'hdmi-cable': () => cableItem(K.HdmiPlug, K.HdmiPlug, 0x15171a),
    'vga-cable': () => cableItem(K.VgaPlug, K.VgaPlug, 0x3a3d44),
    'displayport-cable': () => cableItem(dpPlug, dpPlug, 0x15171a),
    'ethernet-cable': () => cableItem(rj45Plug, rj45Plug, 0x2f6fd6),
    'audio-cable': () => cableItem(() => audioPlug(0x2a8a3a), () => audioPlug(0x2a8a3a), 0x15171a, { spread: 0.55 }),
    'power-cable': () => cableItem(K.AcPlug, K.WallPlug, 0x111111, { spread: 0.6 }),
    'sata-cable': () => cableItem(() => K.Plug('sdata'), () => K.Plug('sdata'), 0xb8322a, { spread: 0.4 }),
    'atx-24pin': () => {
      const wc = { y: 0xf2d21b, k: 0x111111, o: 0xff8a1f, r: 0xe03030, b: 0x3a6fd6, g: 0x2a8a3a, w: 0xeeeeee, p: 0x8a4fb0, e: 0x888888 };
      const wires = K.Plug('atx24').userData.w.map(([x, z, c]) => [x, z, wc[c] || 0x111111]);
      return cableItem(() => K.Plug('atx24'), () => K.Plug('atx24'), 0x111111, { wires: wires, spread: 0.85, r: 0.0085 });
    }
  };
  // a few other picture names map to the same models
  const ALIAS = { 'usb-a-cable': 'usb-cable', 'sd-card': 'memory-card', 'dvd-drive': 'optical-drive', 'fan': 'case-fan', 'cooler': 'cpu-cooler' };
  const keyFor = (k) => (k && (MODELS[k] ? k : (ALIAS[k] && MODELS[ALIAS[k]] ? ALIAS[k] : null)));

  // the angle each model is first shown at: [turn, tilt] in radians (the viewer's default is [-0.55, 0.42])
  const VIEW = { mouse: [0.6, 0.75], 'barcode-reader': [-1.1, 0.35], 'game-controller': [-0.45, 0.6], 'graphics-tablet': [-0.35, 0.65] };
  Object.keys(MODELS).forEach(k => { if (/cable|atx-24pin/.test(k)) VIEW[k] = [0, 0.5]; });

  return {
    has: (k) => !!keyFor(k),
    keyFor: keyFor,
    // a new model, with userData.view set to the angle it is first shown at
    build: (k) => {
      const key = keyFor(k);
      if (!key) return null;
      const g = MODELS[key]();
      g.userData.view = VIEW[key] || null;
      return g;
    },
    names: Object.keys(MODELS)
  };
}
