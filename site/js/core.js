// Scene, camera, labels, picking and the reusable 3D parts every view is built from.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
export {THREE};

export const D = {};                       // all data files, filled by app.js
export const SECT = ['Farming & forestry','Industry','Energy & utilities','Construction','Trade, transport & hospitality','Information & finance','Property & business services','Public & social services'];
export const SCOL = ['#1f8f4a','#d94f9c','#d99a00','#0fa3b1','#8f4a12','#ee6a2c','#7b4fd1','#c92a3a'];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const canvas = document.getElementById('gl'), stage = document.getElementById('stage'), labelBox = document.getElementById('labels'), tip = document.getElementById('tip');
export const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(32, 1, 1, 900);
export const controls = new OrbitControls(camera, canvas);
Object.assign(controls, {enableDamping: true, dampingFactor: .09, maxPolarAngle: 1.45, minDistance: 12, maxDistance: 330, zoomToCursor: true});
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .42;
const hemi = new THREE.HemisphereLight('#ffffff', '#b8c6de', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e2', 2.3);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, {left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 330});
sun.position.set(-85, 105, 60); scene.add(sun, sun.target);

let need = 2; export const anims = new Set();

// ---------- theme
export function theme() {
  const a = document.documentElement.dataset.theme;
  const dark = a ? a === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  return dark
    ? {dark, sea: '#0c2f78', coast: '#17408f', snow: '#13213d', land0: '#dbe4f3', land1: '#42557a', lake: '#2a59b4', line: '#7f93b8', ink: '#0a1530', tower: '#101d3d', floor: '#1e2f52', globeLand: '#dbe4f3'}
    : {dark, sea: '#1351c4', coast: '#2f6bd8', snow: '#f4f6f8', land0: '#ffffff', land1: '#5d6f8d', lake: '#5a8fe8', line: '#b9c4d6', ink: '#14213d', tower: '#14213d', floor: '#e4e9f0', globeLand: '#ffffff'};
}
export let T = theme();
const themeSubs = [];
export const onTheme = f => themeSubs.push(f);
function retheme() { T = theme(); hemi.intensity = T.dark ? .95 : 1.5; sun.intensity = T.dark ? 1.5 : 2.3; themeSubs.forEach(f => f()); dirty(); }
new MutationObserver(retheme).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
T.dark && Object.assign(hemi, {intensity: .95}) && Object.assign(sun, {intensity: 1.5});

// ---------- background: one flat field of colour that shadows fall on
const bg = new THREE.Color(T.sea), bgTo = new THREE.Color(T.sea);
scene.background = bg;
const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({opacity: .2}));
shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.position.y = .06; shadowPlane.receiveShadow = true; scene.add(shadowPlane);
export function field(kind) { bgTo.set(kind === 'sea' ? T.sea : T.snow); shadowPlane.visible = kind !== 'globe'; stage.dataset.field = kind; dirty(); }

// ---------- render on demand
export function dirty() { need = 3; }
export function animate(fn) { anims.add(fn); dirty(); return () => anims.delete(fn); }
controls.addEventListener('change', dirty);

// ---------- camera
let flight = null, home = null;
let inset = {x: 0, y: 0};
export function resize() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  const p = document.getElementById('panel').getBoundingClientRect(), s = stage.getBoundingClientRect();
  const side = p.width < s.width * .8; inset = side ? {x: p.right - s.left, y: 0} : {x: 0, y: Math.max(0, s.bottom - p.top)};
  const vw = w - inset.x, vh = h - inset.y;
  camera.setViewOffset(w, h, -inset.x / 2, inset.y / 2, w, h);
  camera.userData.fit = Math.max(1, 1.12 / (vw / vh)) * (h / vh); // pull back in narrow windows
  camera.updateProjectionMatrix(); dirty();
}
export function fly(target, dir, dist, ms = 1300) {
  const t1 = new THREE.Vector3(...target), d = new THREE.Vector3(...dir).normalize().multiplyScalar(dist * (camera.userData.fit || 1));
  const p1 = t1.clone().add(d), p0 = camera.position.clone(), t0 = controls.target.clone(), s = performance.now();
  if (reduced || ms === 0) { camera.position.copy(p1); controls.target.copy(t1); flight = null; controls.update(); dirty(); return; }
  flight = () => { const k = Math.min(1, (performance.now() - s) / ms), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(t0, t1, e); if (k >= 1) flight = null; dirty(); };
  dirty();
}
export function setHome(t, d, r) { home = [t, d, r]; fly(t, d, r); }
export const view = () => ({w: stage.clientWidth - inset.x, h: stage.clientHeight - inset.y});
// Frame a set of points exactly in the free part of the window. pad is in pixels: top, right, bottom, left
const probe = new THREE.PerspectiveCamera(32, 1, 1, 900);
function framed(pts, dir, pad) {
  const W = stage.clientWidth, H = stage.clientHeight, d = new THREE.Vector3(...dir).normalize(), t = pts.reduce((a, p) => a.add(new THREE.Vector3(...p)), new THREE.Vector3()).divideScalar(pts.length), v = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3(); let r = 80;
  const X0 = inset.x + pad[3], X1 = W - pad[1], Y0 = pad[0], Y1 = H - inset.y - pad[2]; probe.copy(camera, false);
  for (let k = 0; k < 24; k++) {
    probe.position.copy(t).addScaledVector(d, r); probe.lookAt(t); probe.updateMatrixWorld(); let a = 1e9, b = -1e9, c = 1e9, e = -1e9;
    for (const p of pts) { v.set(...p).project(probe); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y); }
    const u = 2 * r * Math.tan(16 * Math.PI / 180) / H; rt.setFromMatrixColumn(probe.matrixWorld, 0); up.setFromMatrixColumn(probe.matrixWorld, 1);
    t.addScaledVector(rt, ((a + b) / 2 - (X0 + X1) / 2) * u).addScaledVector(up, -((c + e) / 2 - (Y0 + Y1) / 2) * u); r = Math.max(12, Math.min(600, r * (1 + .8 * (Math.max((b - a) / Math.max(80, X1 - X0), (e - c) / Math.max(80, Y1 - Y0)) - 1))));
  }
  return [t.toArray(), dir, r / (camera.userData.fit || 1)];
}
export function setFrame(pts, dir, pad = [20, 20, 70, 20]) { home = () => framed(pts, dir, pad); fly(...home()); }
document.getElementById('home').onclick = () => home && fly(...(typeof home === 'function' ? home() : home), 800);
const zoom = f => { camera.position.sub(controls.target).multiplyScalar(f).add(controls.target); dirty(); };
document.getElementById('zin').onclick = () => zoom(.78);
document.getElementById('zout').onclick = () => zoom(1.28);
canvas.addEventListener('pointerdown', () => flight = null);
canvas.addEventListener('wheel', () => flight = null, {passive: true});
canvas.addEventListener('keydown', e => {
  const a = {ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1]}[e.key];
  if (a) { const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); s.theta += a[0]; s.phi = Math.min(1.45, Math.max(.05, s.phi + a[1])); camera.position.setFromSpherical(s).add(controls.target); e.preventDefault(); dirty(); }
  if (e.key === '+' || e.key === '=') zoom(.85); if (e.key === '-') zoom(1.18);
});

// ---------- labels: HTML, projected, with the important ones winning space
let labels = [];
export function setLabels(list) { // {x,y,z,t,s,p(priority),cls}
  labelBox.textContent = '';
  labels = list.sort((a, b) => (b.p || 0) - (a.p || 0)).slice(0, 90).map(l => {
    const el = document.createElement('div'); el.className = 'lb ' + (l.cls || '');
    const b = document.createElement('b'); b.textContent = l.t; el.append(b);
    if (l.s) { const s = document.createElement('span'); s.textContent = l.s; el.append(s); }
    labelBox.append(el); return {...l, el, v: new THREE.Vector3(l.x, l.y, l.z), w: el.offsetWidth, h: el.offsetHeight};
  }); dirty();
}
const v3 = new THREE.Vector3();
function placeLabels() {
  const w = stage.clientWidth, h = stage.clientHeight, used = [], c = camera.position;
  for (const l of labels) for (let alt = 0; alt < (l.top == null ? 1 : 2); alt++) { // a crowded label may move above its stack
    const side = alt ? null : l.side; v3.copy(l.v); if (alt) { v3.y = l.top; v3.z = l.topz; } let on = true;
    if (l.globe) on = v3.clone().normalize().dot(c.clone().sub(v3).normalize()) > .12;
    v3.project(camera);
    const x = (v3.x + 1) / 2 * w, y = (1 - v3.y) / 2 * h; let x0 = side === 'l' ? x - l.w - 12 : side === 'r' ? x + 12 : x - l.w / 2, y0 = side === 'c' ? y - l.h / 2 : side === 'b' ? y + 4 : side ? y - l.h / 2 : y - l.h - 5;
    if (x > inset.x && x < w) x0 = Math.max(inset.x + 6, Math.min(w - l.w - 6, x0));
    if (l.fit && l.fit * h / (c.distanceTo(l.v) * Math.tan(16 * Math.PI / 180)) < l.w * .95) on = false; // names appear once their disc is wide enough
    if (v3.z > 1 || x0 < inset.x + 4 || x0 + l.w > w - 4 || y0 < 4 || y0 + l.h > h - inset.y) on = false;
    if (on && !l.free) for (const u of used) if (x0 < u[2] && x0 + l.w > u[0] && y0 < u[3] && y0 + l.h > u[1]) { on = false; break; }
    if (on) { used.push([x0 - 3, y0 - 2, x0 + l.w + 3, y0 + l.h + 2]); l.el.style.transform = `translate(${x0.toFixed(1)}px,${y0.toFixed(1)}px)`; }
    l.el.style.visibility = on ? 'visible' : 'hidden'; if (on) break;
  }
}

// ---------- hover and click
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let picks = [], downAt = null, moved = null, lastHit = null;
export function setPicks(p) { picks = p; hideTip(); } // {obj, tip(hit)->html, click(hit)}
function hitAt(e) {
  const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
  let best = null;
  for (const p of picks) { if (!p.obj.visible) continue; const h = ray.intersectObject(p.obj, false)[0]; if (h && (!best || h.distance < best.h.distance)) best = {p, h}; }
  return best;
}
function hideTip() { tip.hidden = true; canvas.style.cursor = ''; }
canvas.addEventListener('pointermove', e => { if (e.buttons) { hideTip(); return; } moved = e; dirty(); });
canvas.addEventListener('pointerleave', () => { moved = null; hideTip(); });
canvas.addEventListener('pointerdown', e => downAt = [e.clientX, e.clientY]);
canvas.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const b = hitAt(e); if (b && b.p.click) b.p.click(b.h); if (b && e.pointerType === 'touch') showTip(b, e);
});
function showTip(b, e) {
  const html = b.p.tip && b.p.tip(b.h); if (!html) return hideTip();
  tip.innerHTML = html; tip.hidden = false; canvas.style.cursor = b.p.click ? 'pointer' : '';
  const s = stage.getBoundingClientRect(), x = e.clientX - s.left, y = e.clientY - s.top;
  tip.style.left = Math.min(x + 14, s.width - tip.offsetWidth - 8) + 'px'; tip.style.top = Math.max(8, Math.min(y + 14, s.height - tip.offsetHeight - 8)) + 'px';
}

// ---------- loop
function frame() {
  requestAnimationFrame(frame);
  if (flight) flight();
  if (controls.update()) need = Math.max(need, 1);
  if (!bg.equals(bgTo)) { bg.lerp(bgTo, reduced ? 1 : .12); if (Math.abs(bg.r - bgTo.r) + Math.abs(bg.g - bgTo.g) + Math.abs(bg.b - bgTo.b) < .004) bg.copy(bgTo); need = 2; }
  for (const a of [...anims]) if (a() === false) anims.delete(a);
  if (anims.size) need = Math.max(need, 1);
  if (need <= 0) return; need--;
  if (moved) { const e = moved; moved = null; const b = hitAt(e); if (b) showTip(b, e); else hideTip(); }
  renderer.render(scene, camera); placeLabels();
}
export function start() { new ResizeObserver(resize).observe(stage); new ResizeObserver(resize).observe(document.getElementById('panel')); resize(); frame(); }

// ---------- towers: glass-like columns whose height is always linear in the value
const prof = [[0, 0], [1, 0], [1, .965], [.93, 1], [0, 1]].map(p => new THREE.Vector2(...p));
const GEO = {round: new THREE.LatheGeometry(prof, 28), box: new THREE.BoxGeometry(2, 1, 2).translate(0, .5, 0), pawn: new THREE.LatheGeometry([[0, 0], [.5, 0], [.5, .1], [.26, .5], [.3, .62], [.36, .82], [.24, 1.02], [0, 1.08]].map(p => new THREE.Vector2(...p)), 8)};
const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), col = new THREE.Color();
export class Towers {
  constructor(max, shape = 'round', opt = {}) {
    this.mesh = new THREE.InstancedMesh(GEO[shape], new THREE.MeshPhysicalMaterial({roughness: opt.rough ?? .22, metalness: 0, clearcoat: opt.coat ?? .8, clearcoatRoughness: .12}), max);
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; this.max = max;
    this.cur = new Float32Array(max * 6); this.to = new Float32Array(max * 6); this.items = []; this.uniform = opt.uniform; this.on = false;
    for (let i = 0; i < max; i++) this.mesh.setColorAt(i, col.set('#fff'));
  }
  set(items, {instant = false, ease = .13} = {}) { // {x,z,y,h,r,c}
    this.items = items; const n = Math.min(this.max, items.length); this.mesh.count = Math.max(n, this.shrink = this.mesh.count); this.ease = reduced ? 1 : ease;
    for (let i = 0; i < this.mesh.count; i++) {
      const o = i * 6, t = items[i];
      if (t) { this.to.set([t.x, t.y || 0, t.z, t.h, t.r, t.rz ?? t.r], o); if (this.cur[o + 4] < .001) this.cur.set([t.x, t.y || 0, t.z, this.uniform ? t.h : .001, t.r, t.rz ?? t.r], o); this.mesh.setColorAt(i, col.set(t.c)); }
      else this.to[o + 3] = 0, this.to[o + 4] = 0;
    }
    this.mesh.instanceColor.needsUpdate = true; if (instant) this.cur.set(this.to); this.n = n;
    if (!this.on) { this.on = true; animate(() => this.step()); }
  }
  step() {
    let d = 0; const c = this.cur, t = this.to;
    for (let i = 0, k = this.mesh.count; i < k; i++) {
      const o = i * 6, e = this.uniform && this.ease < 1 ? this.ease * (.55 + .45 * Math.sin(i * 12.9)) : this.ease;
      for (let j = 0; j < 6; j++) { const x = t[o + j] - c[o + j]; if (Math.abs(x) > .004) { c[o + j] += x * e; d++; } else c[o + j] = t[o + j]; }
      const r = Math.max(c[o + 4], .0001), h = this.uniform ? r * 2 : Math.max(c[o + 3], .0001);
      m4.makeScale(r, h, Math.max(c[o + 5], .0001)); m4.setPosition(c[o], c[o + 1], c[o + 2]); this.mesh.setMatrixAt(i, m4);
    }
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.boundingSphere = null;
    if (!d) { this.mesh.count = this.n; this.on = false; return false; }
  }
  recolor(f) { this.items.forEach((t, i) => i < this.max && this.mesh.setColorAt(i, col.set(t.c = f(t)))); this.mesh.instanceColor.needsUpdate = true; dirty(); }
}

// ---------- the map
export const map = {group: new THREE.Group()};
const shapeOf = r => { const pt = a => { const p = []; for (let i = 0; i < a.length; i += 2) p.push(new THREE.Vector2(a[i], a[i + 1])); return p; }; const s = new THREE.Shape(pt(r[0])); for (let i = 1; i < r.length; i++) s.holes.push(new THREE.Path(pt(r[i]))); return s; };
export const LAND = .55;
export function buildMap() {
  const g = map.group, geo = D.geo; scene.add(g);
  const pos = [], nor = [], tri = []; let nv = 0; const range = [];
  const idx = Object.fromEntries(D.munis.map((m, i) => [m.id, i]));
  geo.m.forEach(([id, polys]) => {
    const start = nv;
    for (const p of polys) {
      const e = new THREE.ExtrudeGeometry(shapeOf(p), {depth: LAND, bevelEnabled: false}); e.rotateX(-Math.PI / 2);
      const a = e.attributes.position.array, b = e.attributes.normal.array; for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(b[i]); }
      nv += a.length / 3; for (let i = 0; i < a.length / 9; i++) tri.push(idx[id]);
    }
    range[idx[id]] = [start, nv];
  });
  const bgx = new THREE.BufferGeometry(); bgx.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bgx.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); bgx.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  const land = new THREE.Mesh(bgx, new THREE.MeshStandardMaterial({vertexColors: true, roughness: .95, envMapIntensity: .5})); land.receiveShadow = land.castShadow = true; g.add(land);
  const lines = (rs, y) => { const p = []; for (const r of rs) for (const a of r) for (let i = 0; i < a.length; i += 2) { const j = (i + 2) % a.length; p.push(a[i], y, -a[i + 1], a[j], y, -a[j + 1]); } return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); };
  const lm = new THREE.LineBasicMaterial({color: T.line, transparent: true, opacity: .55}), rm = new THREE.LineBasicMaterial({color: T.ink, transparent: true, opacity: .55});
  g.add(new THREE.LineSegments(lines(geo.m.flatMap(m => m[1]), LAND + .012), lm), new THREE.LineSegments(lines(geo.r.flatMap(m => m[1]), LAND + .02), rm));
  const flat = (rs, y, c) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(rs.map(shapeOf)), new THREE.MeshBasicMaterial({color: c})); m.rotation.x = -Math.PI / 2; m.position.y = y; g.add(m); return m; };
  const nb = flat(geo.n.flatMap(n => n[1]), .02, T.coast), lk = flat(geo.l, LAND + .008, T.lake);
  const hl = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: '#c92a3a'})); g.add(hl); hl.visible = false;
  map.land = land; map.pick = h => D.munis[tri[h.faceIndex]];
  const c0 = new THREE.Color(), c1 = new THREE.Color(), cc = new THREE.Color(); let last = null;
  map.tint = f => { last = f; c0.set(T.land0); c1.set(T.land1); const ca = bgx.attributes.color; D.munis.forEach((m, i) => { const k = f ? f(m) : 0; cc.copy(c0).lerp(c1, Math.max(0, Math.min(1, k || 0))); const [a, b] = range[i]; for (let j = a; j < b; j++) ca.setXYZ(j, cc.r, cc.g, cc.b); }); ca.needsUpdate = true; dirty(); };
  map.mark = ids => { hl.visible = !!ids; if (ids) { hl.geometry.dispose(); const p = []; geo.m.filter(m => ids.includes(m[0])).forEach(m => { for (const k of [.03, .05, .07]) p.push(...lines(m[1], LAND + k).attributes.position.array); }); hl.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); } dirty(); };
  onTheme(() => { lm.color.set(T.line); rm.color.set(T.ink); nb.material.color.set(T.coast); lk.material.color.set(T.lake); map.tint(last); });
  map.tint(null);
}
// Push overlapping circles apart while keeping them near their true place.
export function relax(ps, pad = .15, it = 160) {
  ps.forEach((p, i) => { p.ox = p.x; p.oz = p.z; p.x += Math.cos(i * 2.4) * .05 * Math.sqrt(i); p.z += Math.sin(i * 2.4) * .05 * Math.sqrt(i); });
  for (let k = 0; k < it; k++) {
    for (const p of ps) { p.x += (p.ox - p.x) * .03; p.z += (p.oz - p.z) * .03; }
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const a = ps[i], b = ps[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .001, m = a.r + b.r + pad; if (d < m) { const f = (m - d) / d / 2; a.x -= dx * f; a.z -= dz * f; b.x += dx * f; b.z += dz * f; } }
  }
  return ps;
}
export function dispose(g) { g.traverse(o => { if (o.isMesh || o.isLine) { if (!o.isInstancedMesh) o.geometry.dispose(); o.material.dispose?.(); if (o.isInstancedMesh) o.dispose(); } }); g.removeFromParent(); }
