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

/*
 * Merge the meshes of a static model (the lab room, the desk) into one mesh
 * per look, so the room costs tens of draw calls instead of hundreds.
 * Meshes that animate, are see-through, are instanced or use several
 * materials are kept as they are. Returns a new group in the same space.
 */
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const rel = new THREE.Matrix4();
  const looks = new Map();
  const keep = [];
  const sig = (m) => [m.type, m.color && m.color.getHex(), m.emissive && m.emissive.getHex(), m.emissiveIntensity, m.metalness, m.roughness,
    m.map && m.map.uuid, m.emissiveMap && m.emissiveMap.uuid, m.bumpMap && m.bumpMap.uuid, m.side, m.opacity].join('|');
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material, a = o.geometry.attributes;
    if (o.isInstancedMesh || Array.isArray(m) || m.transparent || m.userData.blink || m.userData.rgb !== undefined || !a.normal || !a.uv) { keep.push(o); return; }
    const k = sig(m);
    if (!looks.has(k)) looks.set(k, { mat: m, list: [] });
    looks.get(k).list.push(o);
  });
  const out = new THREE.Group();
  looks.forEach(({ mat, list }) => {
    const parts = list.map(o => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      rel.multiplyMatrices(inv, o.matrixWorld);
      g.applyMatrix4(rel);
      if (rel.determinant() < 0) {          // a mirrored part: turn its triangles round so they still face out
        ['position', 'normal', 'uv'].forEach(n => {
          const at = g.attributes[n], s = at.itemSize, arr = at.array, tmp = new Float32Array(s);
          for (let i = 0; i < at.count; i += 3) {
            tmp.set(arr.subarray((i + 1) * s, (i + 2) * s));
            arr.copyWithin((i + 1) * s, (i + 2) * s, (i + 3) * s);
            arr.set(tmp, (i + 2) * s);
          }
        });
      }
      return g;
    });
    const count = parts.reduce((n, g) => n + g.attributes.position.count, 0);
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), uv = new Float32Array(count * 2);
    let at = 0;
    parts.forEach(g => {
      pos.set(g.attributes.position.array, at * 3);
      nor.set(g.attributes.normal.array, at * 3);
      uv.set(g.attributes.uv.array, at * 2);
      at += g.attributes.position.count;
      g.dispose();
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    out.add(new THREE.Mesh(geo, mat));
  });
  keep.forEach(o => {
    rel.multiplyMatrices(inv, o.matrixWorld);
    o.removeFromParent();
    rel.decompose(o.position, o.quaternion, o.scale);
    out.add(o);
  });
  return out;
}
