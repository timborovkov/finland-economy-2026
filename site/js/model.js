// The working model: a 64-industry Leontief input-output system for 2024.
// A change in final demand is pushed through the supply chain round by round.
import {THREE, D, SECT, SCOL, T, scene, field, setLabels, setPicks, setHome, setFrame, view, relax, Towers, map, LAND, dirty, dispose, reduced} from './core.js';
import {num, eur, pct, sgn, esc, sum, panel, $, bars, facts, seg, pick, onSeg, onPick, onBars, legend, stack, src} from './ui.js';
import {showMap, MAPHOME} from './views-map.js';
// Stages of the ripple: first hit, its suppliers, what workers stop (or start) buying, and the ripple from that
const KEEP = .6; // share of a changed wage bill that workers spend
const LOSS = () => T.dark ? ['#f0525f', '#f08a4b', '#f5cf5e', '#c792f0'] : ['#c92a3a', '#e8702a', '#dba11c', '#8b52c9'], GAIN = () => T.dark ? ['#5b93f5', '#2cc0cc', '#7fd6a2', '#d9d46a'] : ['#1351c4', '#0fa3b1', '#4fae79', '#a39a1c'], tone = v => v < 0 ? LOSS() : GAIN();
const STAGE = ['First hit', 'Suppliers', 'Consumer spending', 'Ripple from that'];
const FD = {exp: 'Exports', hh: 'Household spending', gov: 'Government spending', inv: 'Investment'}, WHAT = {exp: ['exports', n => n + ' exports'], hh: ['household spending', n => 'household spending on ' + n], gov: ['government spending', n => 'government spending on ' + n], inv: ['investment', n => 'investment in ' + n]};
const GOODS = d => 'ABC'.includes(d.c[0]);
export const PRESETS = [
  ['paper', 'Pulp and paper exports fall 20%', {k: 'exp', w: ['C17'], p: -20}],
  ['mach', 'Machinery exports fall 15%', {k: 'exp', w: ['C28'], p: -15}],
  ['goods', 'All goods exports fall 10%', {k: 'exp', w: 'goods', p: -10}],
  ['soft', 'Software exports grow 25%', {k: 'exp', w: ['J62_J63'], p: 25}],
  ['ships', 'Ship exports grow 50%', {k: 'exp', w: ['C30'], p: 50}],
  ['build', 'Construction investment grows 10%', {k: 'inv', w: ['F'], p: 10}],
  ['house', 'Households cut spending 2%', {k: 'hh', w: 'all', p: -2}],
  ['health', 'Public health care spending falls 5%', {k: 'gov', w: ['Q86'], p: -5}],
];
// Solve x = A x + f (+ wages re-spent) by adding up rounds; returns the rounds too.
export function run(f, {spend = 0, rounds = 80} = {}) {
  const io = D.io, n = io.x.length, Z = io.Z, x = io.x, out = Float64Array.from(f), rs = [Float64Array.from(f)], cd = spend ? io.hh.map(v => v / io.hhTot.tot * spend) : null, wr = io.w.map((w, i) => w / x[i]); let cur = Float64Array.from(f);
  for (let r = 1; r < rounds; r++) {
    const nx = new Float64Array(n); for (let j = 0; j < n; j++) { const s = cur[j] / x[j]; if (s) for (let i = 0; i < n; i++) nx[i] += Z[i][j] * s; }
    if (cd) { let w = 0; for (let j = 0; j < n; j++) w += cur[j] * wr[j]; for (let i = 0; i < n; i++) nx[i] += cd[i] * w; }
    for (let i = 0; i < n; i++) out[i] += nx[i]; rs.push(nx); cur = nx; if (r > 14 && Math.max(...nx.map(Math.abs)) < 1e-4) break;
  }
  return {x: out, rs};
}
const totals = dx => { const io = D.io, per = a => dx.reduce((s, v, i) => s + v * a[i] / io.x[i], 0); return {va: per(io.va), jobs: per(io.e) * 1000, wages: per(io.w), imp: per(io.imp), out: dx.reduce((s, v) => s + v, 0)}; };
export const model = {
  s: {k: 'exp', w: ['C17'], p: -20}, preset: 'paper', spend: true, mode: 'net', timers: [],
  enter() { this.tw ||= (() => { const t = new Towers(1500, 'pawn', {uniform: true, coat: .3, rough: .45}); scene.add(t.mesh); return t; })(); this.tm ||= (() => { const t = new Towers(320, 'round'); scene.add(t.mesh); return t; })(); this.panel(); },
  leave() { this.halt(); this.tw.set([], {instant: true}); this.tm.set([]); if (this.g) dispose(this.g); this.g = null; showMap(false); map.tint(null); },
  halt() { this.timers.forEach(clearTimeout); this.timers = []; },
  shock() { const io = D.io, {k, w, p} = this.s; return io.ind.map((d, i) => (w === 'all' || (w === 'goods' ? GOODS(d) : w.includes(d.c))) ? io[k][i] * p / 100 : 0); },
  panel() {
    const io = D.io, opts = [['all', 'Everything'], ['goods', 'All goods'], ...io.ind.map(d => [d.c, d.n])], cw = Array.isArray(this.s.w) ? this.s.w[0] : this.s.w;
    panel.innerHTML = `<h1 id="mh"></h1><p id="mp0"></p>
    <div class="ctl one">${pick('mp', [['', 'Your own event'], ...PRESETS.map(p => [p[0], p[1]])], this.preset, 'Event')}</div>
    <div class="ctl">${pick('mk', Object.entries(FD), this.s.k, 'Which demand')}${pick('mw', opts, cw, 'Whose products')}</div>
    <label class="slide"><span>Change <output id="mo"></output></span><input type="range" id="mr" min="-100" max="100" step="1" value="${this.s.p}"></label>
    <label class="check"><input type="checkbox" id="ms" ${this.spend ? 'checked' : ''}><span>Include consumer spending: workers spend 60% of the pay they gain or lose</span></label>
    ${seg('mm', [['net', 'The ripple'], ['map', 'On the map']], this.mode, 'Where to show the effect')}
    <div id="mres"></div><button class="go" id="mgo">Play the ripple again</button><div id="mmore"></div>
    <h2>Which industries carry the most jobs</h2><p class="note">Jobs across Finland per €1 million of demand, suppliers included. Choose one to test it.</p><div class="long">${this.mult()}</div>
    ${src('Statistics Finland, input-output table at basic prices 2024 (14yn) and workplaces by municipality 2024 (115h). A standard Leontief model: it assumes fixed recipes, fixed prices and no shortage of workers or capacity, so it shows the size of the exposure and is not a forecast. Local effects assume each industry shrinks or grows evenly across the country.')}`;
    const sync = () => { $('#mk').value = this.s.k; $('#mw').value = Array.isArray(this.s.w) ? this.s.w[0] : this.s.w; $('#mr').value = this.s.p; }, own = () => { this.preset = ''; $('#mp').value = ''; };
    onPick('mp', v => { this.preset = v; const p = PRESETS.find(q => q[0] === v); if (p) { this.s = {...p[2]}; sync(); } this.go(); });
    onPick('mk', v => { this.s.k = v; own(); this.go(); }); onPick('mw', v => { this.s.w = v === 'all' || v === 'goods' ? v : [v]; own(); this.go(); });
    let wait = 0; $('#mr').oninput = e => { this.s.p = +e.target.value; own(); cancelAnimationFrame(wait); wait = requestAnimationFrame(() => this.go(true)); };
    $('#ms').onchange = e => { this.spend = e.target.checked; this.go(); }; $('#mgo').onclick = () => { panel.parentNode.scrollTop = 0; this.go(); }; onSeg('mm', v => { this.mode = v; this.go(); });
    onBars('mb', c => { const i = io.ind.findIndex(d => d.c === c); this.s = {k: Object.keys(FD).sort((a, b) => io[b][i] - io[a][i])[0], w: [c], p: this.s.p || -20}; own(); sync(); panel.parentNode.scrollTop = 0; this.go(); });
    this.go();
  },
  mult() { if (this._m) return this._m; const io = D.io, n = io.ind.length; const r = io.ind.map((d, i) => { const f = new Float64Array(n); f[i] = 1; const t = totals(run(f, {rounds: 40}).x); return {n: d.n, v: t.jobs, t: num(t.jobs, 1), id: d.c}; }).filter((_, i) => io.x[i] > 50).sort((a, b) => b.v - a.v); return this._m = bars(r, {id: 'mb'}); },
  title(jobs) {
    const {k, w, p} = this.s, io = D.io, low = t => /^[A-Z]{2}/.test(t) ? t : t[0].toLowerCase() + t.slice(1), n = w === 'goods' ? 'goods' : w === 'all' ? '' : low(io.ind.find(d => d.c === w[0]).n), t = n ? WHAT[k][1](n) : WHAT[k][0], j = num(Math.abs(jobs) < 100 ? Math.round(Math.abs(jobs)) : Math.round(Math.abs(jobs) / 10) * 10), T1 = t[0].toUpperCase() + t.slice(1);
    return !p || Math.abs(jobs) < .5 ? 'Change one thing and watch it ripple through the economy' : p === -100 ? `${T1} stopping would put ${j} jobs at risk` : `${T1} ${p < 0 ? 'falling' : 'growing'} ${Math.abs(p)}% would ${p < 0 ? 'put' : 'support'} ${j} ${p < 0 ? 'jobs at risk' : 'more jobs'}`;
  },
  go(live = false) {
    this.halt(); const io = D.io, f = this.shock(), r0 = run(f), r1 = this.spend ? run(f, {spend: KEEP}) : r0, dx = r1.x, t = totals(dx), va0 = sum(io.va), e0 = sum(io.e) * 1000, J = a => a.map((v, i) => v * io.e[i] / io.x[i] * 1000);
    const fc = io.hh.map(v => this.spend ? v / io.hhTot.tot * KEEP * t.wages : 0), st = this.st = [Array.from(f), Array.from(r0.x).map((v, i) => v - f[i]), fc, Array.from(r1.x).map((v, i) => this.spend ? v - r0.x[i] - fc[i] : 0)], sj = this.sj = st.map(J), tj = sj.map(a => sum(a)), jobs = J(Array.from(dx)), C = tone(t.jobs); this.dx = dx; this.jobs = jobs; this.r1 = r0.rs[1] || new Float64Array(io.x.length);
    const M = this.M = new Float64Array(D.munis.length); io.ind.forEach((d, i) => { const m = io.mj[d.c]; let s = 0; for (let k = 1; k < m.length; k += 2) s += m[k]; for (let k = 0; k < m.length; k += 2) M[m[k]] += jobs[i] * m[k + 1] / s; });
    const rel = D.munis.map((m, i) => ({m, v: M[i], r: M[i] / m.jobs * 100})), R = {}, noun = t.jobs < 0 ? 'at risk' : 'gained', none = sum(f, Math.abs) < .01, sj0 = v => sgn(Math.round(v), q => num(q)); rel.forEach(q => R[q.m.r] = (R[q.m.r] || 0) + q.v);
    $('#mh').textContent = this.title(t.jobs); $('#mo').textContent = `${sgn(this.s.p, v => num(v) + '%')}, or ${sgn(sum(f), eur)} a year`; $('#mgo').hidden = none || this.mode !== 'net' || reduced;
    $('#mres').innerHTML = none ? '<p class="note">Nothing changes: this industry sells nothing of this kind, or the change is zero. Pick another demand or move the slider.</p>' : `
      ${stack(tj.map((v, k) => ({n: STAGE[k], v: Math.abs(v), t: num(Math.abs(v)), c: C[k]})), Math.abs(t.jobs))}${legend(tj.map((v, k) => [STAGE[k], C[k], num(Math.abs(v)) + ' jobs']).filter((_, k) => k < 2 || this.spend))}
      ${facts([['Jobs', sj0(t.jobs), sgn(t.jobs / e0 * 100, v => pct(v, 2)) + ' of all jobs'], ['Value added', sgn(t.va, eur), sgn(t.va / va0 * 100, v => pct(v, 2)) + ' of the economy'], ['Wages', sgn(t.wages, eur), 'incl. social contributions'], ['Imported inputs', sgn(t.imp, eur), 'bought by Finnish industry']])}`;
    const idx = io.ind.map((_, i) => i).sort((a, b) => Math.abs(jobs[b]) - Math.abs(jobs[a]));
    $('#mmore').innerHTML = none ? '' : `${this.spend ? `<h2>From pay packets to shops</h2>${bars([[t.wages < 0 ? 'Pay lost' : 'Pay gained', t.wages], [t.wages < 0 ? 'Workers cut spending by' : 'Workers spend', t.wages * KEEP], ['Of that, on Finnish products', sum(fc)], ['Orders that ripple on from there', sum(st[3])]].map(([n, v]) => ({n, v: Math.abs(v), t: eur(Math.abs(v)), c: C[2]})))}<p class="note">The rest of the spending goes to imports and product taxes. The 60% is an assumption: pay here includes taxes and contributions, and unemployment benefits would soften a real fall.</p>` : ''}<h2>Industries by jobs ${noun}</h2><ul class="pair">${idx.slice(0, 12).map(i => `<li><div><b>${esc(io.ind[i].n)}</b><span>${sj0(jobs[i])}</span></div><div class="split">${sj.map((a, k) => `<i style="width:${Math.abs(a[i]) / Math.abs(jobs[idx[0]]) * 100}%;background:${C[k]}"></i>`).join('')}</div><small>${pct(Math.abs(jobs[i]) / (io.e[i] * 1000) * 100, 1)} of the industry</small></li>`).join('')}</ul>
      <h2>Municipalities most exposed</h2><p class="note">Jobs ${noun} as a share of all local jobs.</p>${bars([...rel].filter(q => q.m.jobs > 500).sort((a, b) => Math.abs(b.r) - Math.abs(a.r)).slice(0, 12).map(q => ({n: q.m.n, v: Math.abs(q.r), t: `${sgn(q.r, v => pct(v, 1))}, ${num(Math.abs(q.v))} jobs`, c: C[0]})))}
      <h2>Regions</h2>${bars(D.nation.regions.map(r => ({n: r.n, v: Math.abs(R[r.id]), t: sj0(R[r.id]) + ' jobs', c: C[0]})).sort((a, b) => b.v - a.v).slice(0, 10))}`;
    $('#mp0').textContent = none ? 'Every industry buys from others. Pick an event to see who feels it.' : 'Each column shows the jobs affected in one municipality.'; this.mode === 'net' ? this.ripple(live) : this.onMap(live);
  },
  // First hit in the middle, suppliers around it, workers' spending outside. One figure is a fixed number of jobs.
  ripple(live) {
    this.tm.set([]); showMap(false); map.tint(null); field('snow'); if (this.g) dispose(this.g); const g3 = this.g = new THREE.Group(); scene.add(g3);
    const io = D.io, sj = this.sj, tot = sum(this.jobs, Math.abs), C = tone(sum(this.jobs)), small = innerWidth <= 700; if (tot < .5) { this.tw.set([]); setLabels([]); setPicks([]); setHome([0, 0, 0], [0, 1, .8], 70); return; }
    const unit = this.unit = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(u => tot / u <= 1150) || 1e4, SP = .5, narrow = view().w < 640, GAP = 4.4, top = [narrow ? 3 : 4, small ? 6 : narrow ? 8 : 11, small ? 4 : narrow ? 7 : 10];
    $('#mp0').textContent = `${sum(this.jobs) < 0 ? 'Orders dry up' : 'New orders arrive'} in the middle, then at the suppliers around it${this.spend ? `. On the outer ring, workers ${sum(this.jobs) < 0 ? 'cut back' : 'spend more'}, and that ripples on too` : ''}. One figure is ${unit === 1 ? 'one job' : num(unit) + ' jobs'}.`;
    const late = sj[2].map((v, i) => v + sj[3][i]), rings = [sj[0], sj[1], late].map((a, k) => { const o = a.map((v, i) => ({i, k, v, on: k === 2 ? sj[3][i] : 0})).filter(q => Math.abs(q.v) >= Math.max(.5, unit * .1)).sort((p, q) => Math.abs(q.v) - Math.abs(p.v)), big = o.slice(0, top[k]), rest = o.slice(top[k]); if (rest.length === 1) big.push(rest[0]); else if (rest.length) big.push({k, v: sum(rest, q => q.v), on: sum(rest, q => q.on), rest}); return big.map(q => { const n = Math.max(1, Math.round(Math.abs(q.v) / unit)); return {...q, n, r: Math.max(1.15, Math.sqrt(n) * SP + .55)}; }); });
    // middle
    const hit = relax(rings[0].map((d, q) => ({...d, x: Math.cos(q * 2.4) * q * .4, z: Math.sin(q * 2.4) * q * .4})), 3, 300).map(d => ({...d, z: d.z * 1.4})), big0 = hit[0]; if (hit.length === 1) { big0.x = 0; big0.z = 0; }
    let R = Math.max(...hit.map(d => Math.hypot(d.x, d.z) + d.r)); const v = view(), q = Math.max(.85, Math.min(1.35, v.h / v.w / .85)), all = [...hit], RR = [];
    for (const k of [1, 2]) { const L = rings[k]; if (!L.length) continue; const m = Math.max(...L.map(d => d.r)), need = sum(L, d => 2 * d.r + GAP) / (2 * Math.PI) / Math.sqrt(q); R = Math.max(R + m + 4.4, need); let a = -Math.PI / 2; const w = sum(L, d => 2 * d.r + GAP); L.forEach((d, j) => { const s = (2 * d.r + GAP) / w * Math.PI * 2; if (j) a += s / 2; else a = -Math.PI / 2; d.a = a; d.x = Math.cos(a) * R; d.z = Math.sin(a) * R * q; a += s / 2; }); all.push(...L); RR.push([k, R]); R += m + .4; }
    const plate = new THREE.MeshStandardMaterial({color: T.dark ? '#22365f' : '#ffffff', roughness: .8}), picks = [], lab = [], pts = [], it = [], flat = (c, o) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthWrite: false}), rays = [];
    for (const [k, r] of RR) { const rg = new THREE.Mesh(new THREE.RingGeometry(r - .06, r + .06, 128), flat(C[k], .5)); rg.rotation.x = -Math.PI / 2; rg.scale.y = q; rg.position.y = .02; g3.add(rg); }
    const mv = Math.max(...rings[1].map(d => Math.abs(d.v)), 1);
    for (const d of rings[1]) { const L = Math.hypot(d.x, d.z), w = Math.max(.14, Math.min(d.r * 1.5, 2.6 * Math.abs(d.v) / mv)), m = new THREE.Mesh(new THREE.PlaneGeometry(L, w), flat(C[1], T.dark ? .45 : .35)); m.rotation.set(-Math.PI / 2, 0, -Math.atan2(d.z, d.x)); m.position.set(d.x / 2, .05, d.z / 2); m.userData.w = 1; g3.add(m); rays.push(m); }
    if (rings[2].length && RR.length > 1) { const r1 = RR[0][1], mo = Math.max(...rings[2].map(d => Math.abs(d.v))); for (const d of rings[2]) { const x = Math.cos(d.a) * r1, z = Math.sin(d.a) * r1 * q, L = Math.hypot(d.x - x, d.z - z), m = new THREE.Mesh(new THREE.PlaneGeometry(L, Math.max(.14, Math.min(d.r * 1.5, 2.2 * Math.abs(d.v) / mo))), flat(C[2], T.dark ? .4 : .35)); m.rotation.set(-Math.PI / 2, 0, -Math.atan2(d.z - z, d.x - x)); m.position.set((d.x + x) / 2, .05, (d.z + z) / 2); m.userData.w = 3; g3.add(m); rays.push(m); } }
    const name = d => d.rest ? `${d.rest.length} other industries` : io.ind[d.i].n, via = i => { let b = -1, bv = 0; for (let j = 0; j < io.x.length; j++) { const w = Math.abs(io.Z[i][j] / io.x[j] * this.dx[j]); if (w > bv && j !== i) { bv = w; b = j; } } return b; };
    const tip = d => { const s = `<b>${esc(name(d))}</b>${sgn(Math.round(d.v), x => num(x))} jobs${d.k === 2 ? `<br>${sgn(Math.round(d.v - d.on), x => num(x))} from consumer spending<br>${sgn(Math.round(d.on), x => num(x))} from the ripple after it` : ', ' + STAGE[d.k].toLowerCase()}`; if (d.rest) return s + '<br>' + d.rest.slice(0, 4).map(x => esc(io.ind[x.i].n)).join(', '); const e = this.st[d.k][d.i] + (d.k === 2 ? this.st[3][d.i] : 0); return s + `<br>Orders ${sgn(e, eur)}<br>${pct(Math.abs(d.v) / (io.e[d.i] * 1000) * 100, 1)} of the industry’s jobs` + (d.k === 1 && via(d.i) >= 0 ? `<br>Mostly sells to ${esc(io.ind[via(d.i)].n)}` : ''); };
    all.forEach((d, j) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(d.r, d.r + .12, .3, 56), plate); m.position.set(d.x, .15, d.z); m.receiveShadow = true; g3.add(m); picks.push({obj: m, tip: () => tip(d)});
      const first = d.k === 1 && d.i != null && this.st[1][d.i] ? Math.min(1, Math.abs(this.r1[d.i] / this.st[1][d.i])) : 1, own = d.k === 2 ? Math.round(d.n * (1 - d.on / d.v)) : d.n;
      for (let p = 0; p < d.n; p++) { const a = p * 2.39996, r = Math.sqrt(p) * SP; it.push({x: d.x + Math.cos(a) * r, z: d.z + Math.sin(a) * r, y: .3, h: .56, r: .28, c: C[p < own ? d.k : 3], d, wave: d.k === 0 ? 0 : d.k === 2 ? (p < own ? 3 : 4) : p < d.n * first ? 1 : 2}); }
      lab.push({x: d.x, y: .3, z: d.z + d.r, t: name(d), s: sgn(Math.round(d.v), x => num(x)), p: (d.k === 0 ? 1e7 : 0) + Math.abs(d.v), cls: 'stk rip', side: 'b', k: d.k}); pts.push([d.x - d.r, 0, d.z], [d.x + d.r, 0, d.z], [d.x, 0, d.z - d.r], [d.x, 0, d.z + d.r]);
    });
    const src0 = big0 || {x: 0, z: 0}, show = w => { this.tw.set(it.map((t, j) => t.wave <= w ? t : {...t, x: src0.x + Math.cos(j) * .8, z: src0.z + Math.sin(j) * .8, y: .1, r: .004, h: .004}), {ease: .1}); rays.forEach(m => m.visible = w >= m.userData.w); setLabels(lab.filter(l => l.k <= [0, 1, 1, 2, 2][w]).map(l => ({...l}))); };
    if (live || reduced) show(4); else { this.tw.set([], {instant: true}); show(0); this.timers = [1, 2, 3, 4].filter(w => w < 3 || this.spend).map(w => setTimeout(() => show(w), 300 + w * 900)); }
    setPicks([...picks, {obj: this.tw.mesh, tip: h => { const t = this.tw.items[h.instanceId]; return t && tip(t.d) + `<br>One figure is ${unit === 1 ? 'one job' : num(unit) + ' jobs'}`; }}]);
    setFrame(pts, [0, 1, .62], [small ? 60 : 18, 34, small ? 44 : 104, 34]);
  },
  onMap(live) {
    this.tw.set([], {instant: true}); if (this.g) { dispose(this.g); this.g = null; } showMap(true); field('sea'); const M = this.M, mx = Math.max(...M.map(Math.abs), .001), K = 26 / mx, rel = D.munis.map((m, i) => Math.abs(M[i]) / m.jobs), hi = [...rel].sort((a, b) => b - a)[6] || 1; map.tint((m => rel[D.munis.indexOf(m)] / hi));
    const it = D.munis.map((m, i) => ({x: m.x, z: -m.y, y: LAND, h: Math.abs(M[i]) * K, r: .6, c: tone(M[i])[0], m, v: M[i]})); this.tm.set(it);
    setLabels(it.slice().sort((a, b) => b.h - a.h).slice(0, 40).map((t, i) => ({x: t.x, y: LAND + t.h, z: t.z, t: t.m.n, s: sgn(Math.round(t.v), v => num(v)) + ' jobs', p: 100 - i})));
    const tip = i => `<b>${esc(D.munis[i].n)}</b>${sgn(M[i], v => num(v, Math.abs(v) < 10 ? 1 : 0))} jobs<br>${sgn(M[i] / D.munis[i].jobs * 100, v => pct(v, 2))} of local jobs`;
    setPicks([{obj: this.tm.mesh, tip: h => tip(h.instanceId)}, {obj: map.land, tip: h => tip(D.munis.indexOf(map.pick(h)))}]); if (!live) setHome(...MAPHOME);
  }
};
