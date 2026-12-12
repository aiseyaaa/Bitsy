/*
 * Small geometry builders shared by every 3D part and the static furniture.
 *
 * mat() caches materials so a hundred boxes of the same colour share one
 * material. rotor() returns a spinning fan; every rotor is pushed onto the
 * shared `rotors` list so the animation loop can turn them all at once.
 */
import * as THREE from 'three';

export function createKit({ C }) {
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

  return { mat, box, cyl, rotor, rotors };
}

/*
 * A soft studio "room" for reflections, made with PMREMGenerator. The kit's
 * metal parts (steel, gold, heatsinks) need something to reflect, or they
 * look black. Only the kit materials get it (see applyEnv in game-build3d.js).
 */
export function makeRoomEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const room = new THREE.Scene();
  const own = [];
  const add = (geo, color, x, y, z, rx, ry, side) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: color, side: side || THREE.FrontSide }));
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, 0);
    room.add(m);
    own.push(m);
  };
  add(new THREE.BoxGeometry(12, 7, 12), new THREE.Color(0.42, 0.44, 0.47), 0, 2.5, 0, 0, 0, THREE.BackSide);   // walls
  add(new THREE.PlaneGeometry(12, 12), new THREE.Color(0.25, 0.22, 0.19), 0, -0.99, 0, -Math.PI / 2);         // floor
  add(new THREE.PlaneGeometry(5, 3), new THREE.Color(5, 5, 5), 0, 5.9, 0, Math.PI / 2);                       // ceiling light
  add(new THREE.PlaneGeometry(4, 2.5), new THREE.Color(2.4, 2.4, 2.6), 5.9, 2.5, 1, 0, -Math.PI / 2);         // window
  add(new THREE.PlaneGeometry(3, 2), new THREE.Color(1.6, 1.6, 1.6), -5.9, 2.5, -1, 0, Math.PI / 2);
  add(new THREE.PlaneGeometry(4, 2), new THREE.Color(1.8, 1.8, 1.8), 0, 2.8, 5.9, 0, Math.PI);
  const tex = pm.fromScene(room, 0.04).texture;
  own.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
  pm.dispose();
  return tex;
}
