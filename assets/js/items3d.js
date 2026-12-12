/*
 * Turnable 3D pictures for Game 1 (Identification) and Game 2 (Classification).
 *
 * The games draw every part as a flat picture (assets/js/icons.js) inside an
 * element that carries data-item3d="<slug>" (and data-item3d-icon, the picture
 * name). This module swaps each picture for a 3D model of the part, built in
 * code by build3d/item-models.js in the style of the PC Parts 3D Kit, which
 * the learner can turn to see it from every side:
 *
 *   data-3d-mode="live"   drag (or the arrow keys) to turn; turns slowly by itself when left alone
 *   data-3d-mode="turn"   inside an answer button: drag to turn, a plain click still answers
 *   data-3d-mode="card"   on a card that is dragged into a box: turns while the mouse is over it
 *   data-3d-mode="still"  a small picture that does not move
 *
 * A "live" picture that also carries data-3d-zoom (the Study corner's viewer) can be
 * zoomed with the mouse wheel or a two-finger pinch, and listens on its element for
 * these events: item3d:zoom (detail: a factor, below 1 comes closer), item3d:reset
 * (back to the first angle and size) and item3d:spin (detail: true or false, turn
 * round and round by itself).
 *
 * The pictures are looked for inside #game (the games), [data-item3d-root] (the
 * Study corner, the knowledge checks) or else the whole page (the admin pages),
 * including any added later.
 *
 * One WebGL renderer, off screen, draws every model in turn and each picture
 * gets a copy on its own 2D canvas, so a page full of cards needs only one
 * WebGL context. When WebGL, Three.js or the kit is missing, nothing happens
 * and the flat pictures stay.
 */
import * as THREE from 'three';
import { makeRoomEnv } from './build3d/render-kit.js';
import { createItemModels } from './build3d/item-models.js';

const root = document.getElementById('game') || document.querySelector('[data-item3d-root]') || document.body;
const B = window.Bitsy || {};
const T = (s, r) => (B.T ? B.T(s, r) : s);
const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const DEF_VIEW = [-0.55, 0.42];          // turn, tilt (radians) when a model has no angle of its own
const PITCH_MIN = -1.2, PITCH_MAX = 1.45;
// how close the camera comes: 1 keeps the whole reach of a model in view however it is turned;
// a little less fills the picture better (a model rarely reaches that far in every direction)
const ZOOM = { live: 0.92, turn: 0.86, card: 0.84, still: 0.82 };
const ZOOM_MIN = 0.4, ZOOM_MAX = 1.6;     // how far the viewer's zoom goes (times the normal distance)
const ROTATE_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

async function start() {
  if (!root) return;
  let K;
  try { K = await import('./build3d/pc-kit.js'); } catch (e) { return; }   // no kit: keep the flat pictures

  // no WebGL 2 (an old browser or graphics card): keep the flat pictures, without an error
  const attrs = { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' };
  const glCanvas = document.createElement('canvas');
  let gl = null;
  try { gl = glCanvas.getContext('webgl2', attrs); } catch (e) { gl = null; }
  if (!gl) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer(Object.assign({ canvas: glCanvas, context: gl }, attrs));
  } catch (e) { return; }
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.setScissorTest(true);
  const MODELS = createItemModels(K);

  /* ---------- one scene, lit like Game 3 ---------- */
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9ad98, 1.15));
  [[1.6, 1.2, 3, 2.2], [0.9, 2.5, 1.4, 0.3], [0.7, -0.6, 1.6, -2.5]].forEach(([i, x, y, z]) => {
    const l = new THREE.DirectionalLight(0xffffff, i);
    l.position.set(x, y, z);
    scene.add(l);
  });
  const env = makeRoomEnv(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 200);
  let rw = 0, rh = 0;                                   // the renderer's size; it only grows

  /* ---------- models: built once, kept for the next picture of the same part ---------- */
  const spare = {};
  function takeModel(key) {
    if (spare[key] && spare[key].length) return spare[key].pop();
    const model = MODELS.build(key);
    if (!model) return null;
    model.traverse(o => {
      if (!o.material) return;
      [].concat(o.material).forEach(m => {
        if (m.isMeshStandardMaterial && !m.envMap) { m.envMap = env; m.envMapIntensity = 0.85; }
      });
    });
    // centre it, and measure how far it reaches from the centre (so it fits however it is turned)
    model.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
    let r = 0.001;
    const s = new THREE.Sphere();
    model.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      if (o.isInstancedMesh) { o.computeBoundingSphere(); s.copy(o.boundingSphere); }
      else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); s.copy(o.geometry.boundingSphere); }
      s.applyMatrix4(o.matrixWorld);
      r = Math.max(r, s.center.distanceTo(c) + s.radius);
    });
    const pivot = new THREE.Group();
    model.position.sub(c);
    pivot.add(model);
    pivot.userData = { key: key, radius: r, view: model.userData.view || DEF_VIEW };
    return pivot;
  }
  function giveBack(pivot) {
    (spare[pivot.userData.key] = spare[pivot.userData.key] || []).push(pivot);
  }

  /* ---------- the pictures ---------- */
  const views = new Set();
  let dead = false;                                     // WebGL was lost: flat pictures from now on

  function makeView(host) {
    host.setAttribute('data-3d-done', '');
    const key = MODELS.keyFor(host.getAttribute('data-item3d')) || MODELS.keyFor(host.getAttribute('data-item3d-icon'));
    if (!key) return;                                   // no model for this part: keep its picture
    const mode = host.getAttribute('data-3d-mode') || 'card';
    const canvas = document.createElement('canvas');
    canvas.className = 'item3d item3d-' + mode;
    const v = {
      host, canvas, ctx: canvas.getContext('2d'), mode, key, pivot: null,
      yaw: 0, pitch: 0, yaw0: 0, pitch0: 0, vy: 0, vp: 0,
      w: 0, h: 0, cssW: 0, visible: true, dirty: true, hover: false, easing: false,
      pid: null, moved: false, lastX: 0, lastY: 0, lastT: 0, idleSince: performance.now(), shown: false,
      zoomable: mode === 'live' && host.hasAttribute('data-3d-zoom'), zoom: 1, zoomTo: 1, spin: false, pts: new Map(), pinch: null
    };
    if (mode === 'live') {
      const name = host.getAttribute('data-item3d-name');
      canvas.tabIndex = 0;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', name
        ? T('3D model of :name. Drag, or use the arrow keys, to turn it.', { name: name })
        : T('3D picture. Drag, or use the arrow keys, to turn it.'));
      v.hint = document.createElement('span');
      v.hint.className = 'item3d-hint';
      v.hint.setAttribute('aria-hidden', 'true');
      v.hint.innerHTML = ROTATE_ICON + '<span>' + B.esc(T('Drag to turn')) + '</span>';
    } else {
      canvas.setAttribute('aria-hidden', 'true');
      if (mode === 'turn') {
        v.hint = document.createElement('span');
        v.hint.className = 'item3d-hint is-small';
        v.hint.setAttribute('aria-hidden', 'true');
        v.hint.innerHTML = ROTATE_ICON;
      }
    }
    views.add(v);
    if (mode === 'live' || mode === 'turn') bindTurning(v);
    if (v.zoomable) bindViewer(v);
    if (mode !== 'still') bindHover(v);
    resizeObs.observe(host);
    seeObs.observe(host);
    queue.push(v);
    wake();
  }

  // builds the model and shows the canvas in place of the flat picture (a few each frame)
  const queue = [];
  function setUp(v) {
    v.pivot = takeModel(v.key);
    if (!v.pivot) { views.delete(v); return; }
    const [y0, p0] = v.pivot.userData.view;
    v.yaw = v.yaw0 = y0;
    v.pitch = v.pitch0 = p0;
    measure(v);
    v.host.appendChild(v.canvas);
    if (v.hint) v.host.appendChild(v.hint);
    v.host.classList.add('has-3d');
    v.shown = true;
    v.dirty = true;
  }

  function measure(v) {
    // the size inside the padding (clientWidth ignores transforms such as a card lifted when picked)
    const cs = getComputedStyle(v.host);
    const cw = Math.max(1, v.host.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    const ch = Math.max(1, v.host.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    v.cssW = cw;
    if (v.hint && v.mode === 'live') v.hint.classList.toggle('is-small', cw < 150);
    if (w !== v.w || h !== v.h) {
      v.w = v.canvas.width = Math.min(w, 2048);
      v.h = v.canvas.height = Math.min(h, 2048);
      v.dirty = true;
    }
  }

  function draw(v) {
    v.dirty = false;
    if (!v.pivot || v.w < 2 || v.h < 2) return;
    if (v.w > rw || v.h > rh) {
      rw = Math.max(rw, v.w);
      rh = Math.max(rh, v.h);
      renderer.setSize(rw, rh, false);
    }
    const aspect = v.w / v.h;
    camera.aspect = aspect;
    const half = THREE.MathUtils.degToRad(15);
    const fit = Math.min(Math.sin(half), Math.sin(Math.atan(Math.tan(half) * aspect)));
    const R = v.pivot.userData.radius;
    camera.position.set(0, 0, R / fit * (ZOOM[v.mode] || 0.9) * v.zoom);
    camera.near = R * 0.05;
    camera.far = R * 20;
    camera.updateProjectionMatrix();
    v.pivot.rotation.set(v.pitch, v.yaw, 0, 'XYZ');
    scene.add(v.pivot);
    renderer.setViewport(0, 0, v.w, v.h);
    renderer.setScissor(0, 0, v.w, v.h);
    renderer.render(scene, camera);
    scene.remove(v.pivot);
    v.ctx.clearRect(0, 0, v.w, v.h);
    v.ctx.drawImage(renderer.domElement, 0, rh - v.h, v.w, v.h, 0, 0, v.w, v.h);
  }

  /* ---------- turning ---------- */
  function bindTurning(v) {
    const c = v.canvas;
    c.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (v.zoomable) {
        v.pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (v.pts.size === 2) {                         // a second finger: pinch to zoom instead of turning
          v.pinch = { d: ptsDist(v), z: v.zoomTo };
          v.pid = null; v.vy = v.vp = 0;
          try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
          e.preventDefault();
          return;
        }
      }
      v.pid = e.pointerId; v.moved = false; v.easing = false;
      v.sx = v.lastX = e.clientX; v.sy = v.lastY = e.clientY; v.lastT = performance.now();
      v.vy = v.vp = 0;
      if (v.mode === 'live') {
        try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        e.preventDefault();
      }
    });
    c.addEventListener('pointermove', e => {
      if (v.pinch && v.pts.has(e.pointerId)) {
        v.pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (v.pts.size === 2) setZoom(v, v.pinch.z * v.pinch.d / Math.max(10, ptsDist(v)));
        return;
      }
      if (v.pid !== e.pointerId) return;
      const dx = e.clientX - v.lastX, dy = e.clientY - v.lastY;
      if (!v.moved) {
        if (Math.abs(e.clientX - v.sx) + Math.abs(e.clientY - v.sy) < 6) return;
        v.moved = true;
        if (v.mode === 'turn') { try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
        if (v.hint) v.hint.classList.add('is-gone');
      }
      const now = performance.now(), dt = Math.max(1, now - v.lastT) / 1000;
      const k = 6 / Math.max(120, v.cssW);              // a drag across the picture turns it about once
      v.yaw += dx * k;
      if (v.mode === 'live' || e.pointerType !== 'touch') v.pitch = clampPitch(v.pitch + dy * k);
      v.vy = v.vy * 0.4 + (dx * k / dt) * 0.6;
      v.vp = v.vp * 0.4 + (dy * k / dt) * 0.6;
      v.lastX = e.clientX; v.lastY = e.clientY; v.lastT = now;
      v.idleSince = now;
      v.dirty = true;
      wake();
    });
    const up = e => {
      if (v.pts.delete(e.pointerId) && v.pinch) { if (v.pts.size < 2) v.pinch = null; return; }
      if (v.pid !== e.pointerId) return;
      v.pid = null;
      v.idleSince = performance.now();
      if (performance.now() - v.lastT > 80) { v.vy = v.vp = 0; }   // held still before letting go: no spin
      if (REDUCED) { v.vy = v.vp = 0; }
      if (v.moved) wake();
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', e => {
      if (v.pts.delete(e.pointerId) && v.pts.size < 2) v.pinch = null;
      if (v.pid === e.pointerId) { v.pid = null; v.vy = v.vp = 0; }
    });
    // a drag is not a click: do not answer the question when the learner only turned the picture
    c.addEventListener('click', e => {
      if (v.moved) { v.moved = false; e.stopPropagation(); e.preventDefault(); }
    });
    if (v.mode === 'live') {
      c.addEventListener('dblclick', () => reset(v));
      c.addEventListener('keydown', e => {
        const step = 0.3;
        if (e.key === 'ArrowLeft') v.yaw -= step;
        else if (e.key === 'ArrowRight') v.yaw += step;
        else if (e.key === 'ArrowUp') v.pitch = clampPitch(v.pitch - step);
        else if (e.key === 'ArrowDown') v.pitch = clampPitch(v.pitch + step);
        else if (e.key === 'Home') { reset(v); e.preventDefault(); return; }
        else if (v.zoomable && (e.key === '+' || e.key === '=')) { setZoom(v, v.zoomTo / 1.25); e.preventDefault(); return; }
        else if (v.zoomable && (e.key === '-' || e.key === '_')) { setZoom(v, v.zoomTo * 1.25); e.preventDefault(); return; }
        else return;
        e.preventDefault();
        v.easing = false;
        v.vy = v.vp = 0;
        v.idleSince = performance.now();
        if (v.hint) v.hint.classList.add('is-gone');
        v.dirty = true;
        wake();
      });
    }
  }
  function bindHover(v) {
    // a card's picture may let the pointer through to the card (Game 2): watch the whole card
    const target = v.mode === 'live' ? v.canvas : (v.host.closest('button, [data-item3d-card]') || v.host);
    target.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      v.hover = true;
      v.easing = false;
      wake();
    });
    target.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse') return;
      v.hover = false;
      v.idleSince = performance.now();
      if (v.mode !== 'live' && v.pid === null) v.easing = true;   // cards turn back to how they started
      wake();
    });
  }
  function reset(v) {
    v.vy = v.vp = 0;
    v.easing = true;
    v.zoomTo = 1;
    v.idleSince = performance.now();
    wake();
  }
  // the Study corner's viewer: wheel and pinch zoom, and the buttons beside it (as events on its element)
  function bindViewer(v) {
    v.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      setZoom(v, v.zoomTo * Math.exp(Math.max(-1, Math.min(1, e.deltaY / 240)) * 0.35));
    }, { passive: false });
    v.host.addEventListener('item3d:zoom', e => setZoom(v, v.zoomTo * (+e.detail || 1)));
    v.host.addEventListener('item3d:reset', () => { v.spin = false; reset(v); });
    v.host.addEventListener('item3d:spin', e => { v.spin = !!e.detail; v.easing = false; v.idleSince = performance.now(); wake(); });
  }
  function setZoom(v, z) {
    v.zoomTo = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
    if (v.hint) v.hint.classList.add('is-gone');
    v.host.dispatchEvent(new CustomEvent('item3d:zoomed', { detail: { zoom: v.zoomTo, min: ZOOM_MIN, max: ZOOM_MAX } }));
    wake();
  }
  function ptsDist(v) {
    const [a, b] = [...v.pts.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  function clampPitch(p) { return Math.max(PITCH_MIN, Math.min(PITCH_MAX, p)); }

  // moves one picture on by dt seconds; true while it is still moving
  function step(v, dt, now) {
    let moving = false;
    if (Math.abs(v.zoomTo - v.zoom) > 0.0005) {          // glide to the new zoom
      v.zoom += (v.zoomTo - v.zoom) * (REDUCED ? 1 : 1 - Math.exp(-dt * 12));
      if (Math.abs(v.zoomTo - v.zoom) <= 0.0005) v.zoom = v.zoomTo;
      v.dirty = true;
      moving = true;
    }
    if (v.pid !== null || v.pinch) return true;
    if (Math.abs(v.vy) > 0.02 || Math.abs(v.vp) > 0.02) {
      v.yaw += v.vy * dt;
      v.pitch = clampPitch(v.pitch + v.vp * dt);
      const f = Math.exp(-dt * 3.5);
      v.vy *= f; v.vp *= f;
      v.dirty = true;
      moving = true;
    } else { v.vy = v.vp = 0; }
    if (v.easing) {
      // the nearest whole turn of the starting angle, so it does not unwind
      const target = v.yaw0 + Math.round((v.yaw - v.yaw0) / (Math.PI * 2)) * Math.PI * 2;
      const f = 1 - Math.exp(-dt * 8);
      v.yaw += (target - v.yaw) * f;
      v.pitch += (v.pitch0 - v.pitch) * f;
      if (Math.abs(target - v.yaw) < 0.002 && Math.abs(v.pitch0 - v.pitch) < 0.002) { v.yaw = target; v.pitch = v.pitch0; v.easing = false; }
      else moving = true;
      v.dirty = true;
    } else if (v.spin) {
      v.yaw += dt * 0.9;                                // the viewer's Spin button: round and round
      v.dirty = true;
      moving = true;
    } else if (!REDUCED && v.hover && v.mode !== 'live') {
      v.yaw += dt * 1.1;                                // cards and answer pictures turn while pointed at
      v.dirty = true;
      moving = true;
    } else if (!REDUCED && v.mode === 'live' && !v.hover && now - v.idleSince > 2500) {
      v.yaw += dt * 0.35;                               // left alone, a big picture turns slowly by itself
      v.dirty = true;
      moving = true;
    } else if (!REDUCED && v.mode === 'live') {
      moving = true;                                    // keep the clock running until it starts turning
    }
    return moving;
  }

  /* ---------- the drawing loop: runs only while something moves or changed ---------- */
  let raf = 0, last = 0;
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    let busy = false;
    // set up a few waiting pictures each frame, so a page full of cards stays responsive
    const t0 = performance.now();
    while (queue.length && performance.now() - t0 < 14) {
      const v = queue.shift();
      if (views.has(v) && v.host.isConnected) setUp(v);
    }
    if (queue.length) busy = true;
    views.forEach(v => {
      if (!v.host.isConnected) { drop(v); return; }
      if (!v.shown) return;
      if (step(v, dt, now) && v.visible) busy = true;
      if (v.dirty && v.visible) draw(v);
    });
    if (busy) raf = requestAnimationFrame(frame);
  }
  function drop(v) {
    views.delete(v);
    resizeObs.unobserve(v.host);
    seeObs.unobserve(v.host);
    if (v.pivot) giveBack(v.pivot);
    v.pivot = null;
  }

  const resizeObs = new ResizeObserver(entries => {
    entries.forEach(en => views.forEach(v => { if (v.host === en.target && v.shown) measure(v); }));
    wake();
  });
  const seeObs = new IntersectionObserver(entries => {
    entries.forEach(en => views.forEach(v => { if (v.host === en.target) v.visible = en.isIntersecting; }));
    wake();
  });

  /* ---------- find the pictures, now and whenever the game draws new ones ---------- */
  function scan() {
    if (dead) return;
    root.querySelectorAll('[data-item3d]:not([data-3d-done])').forEach(makeView);
  }
  let pending = false;
  new MutationObserver(() => {
    if (pending) return;
    pending = true;
    Promise.resolve().then(() => { pending = false; scan(); wake(); });   // wake: let go of pictures that were taken away
  }).observe(root, { childList: true, subtree: true });
  scan();

  // if the graphics card drops WebGL, go back to the flat pictures
  renderer.domElement.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    dead = true;
    views.forEach(v => {
      v.host.classList.remove('has-3d');
      v.canvas.remove();
      if (v.hint) v.hint.remove();
    });
    views.clear();
    queue.length = 0;
  });
  window.__bitsyItems3d = {
    count: () => views.size, shown: () => [...views].filter(v => v.shown).length,
    viewer: () => { const v = [...views].find(x => x.zoomable && x.shown); return v ? { zoom: v.zoomTo, spin: v.spin, yaw: v.yaw, key: v.key } : null; }
  };
  document.documentElement.classList.add('has-items3d');
}

start().catch(() => { /* keep the flat pictures */ });
