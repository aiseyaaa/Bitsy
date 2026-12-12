/*
 * The 3D models for every installable part.
 *
 * Each builder returns a group whose origin is the slot's mount point, so the
 * part can simply be placed at the slot position. Motherboard parts face +x.
 * When the realistic PC model loaded, the monitor and keyboard come from it
 * instead (see the override at the bottom).
 */
import * as THREE from 'three';

export function createParts({ C, kit, screen, PCMODEL, PC, ATTACH }) {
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

  return { BUILD, makePart };
}
