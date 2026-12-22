// Trade: every container is €50m of goods or services. The same containers regroup by partner, product and year.
import {THREE, D, T, scene, field, setLabels, setPicks, setFrame, view, Towers, relax, dispose, fly} from './core.js';
import {num, eur, pct, sgn, esc, sum, panel, $, bars, facts, seg, pick, onSeg, onPick, onBars, legend, src, lines} from './ui.js';
import {showMap} from './views-map.js';
const EXC = '#ee6a2c', IMC = '#0fa3b1', UNIT = 50, CX = .46, CY = .4, CZ = .92, YRS = Array.from({length: 24}, (_, i) => 2002 + i);
const G = () => [['Food & drink', '#2f9e5a', [0, 1, 4]], ['Raw materials', '#9a5a24', [2]], ['Energy', '#d92c3a', [3]], ['Chemicals & medicines', '#e05aa6', [5]], ['Paper, metals & other basics', '#e0a526', [6]], ['Machinery & vehicles', T.dark ? '#5b93f5' : '#1351c4', [7]], ['Other goods', T.dark ? '#b08cf5' : '#7b4fd1', [8, 9]], ['Services', T.dark ? '#c5cfe0' : '#a9b6cb', null]];
const OF = {0: 0, 1: 0, 4: 0, 2: 1, 3: 2, 5: 3, 6: 4, 7: 5, 8: 6, 9: 6};
const PN = {'00': 'Live animals', '01': 'Meat', '02': 'Dairy & eggs', '03': 'Fish', '04': 'Cereals', '05': 'Fruit & vegetables', '06': 'Sugar', '07': 'Coffee, tea & cocoa', '08': 'Animal feed', '09': 'Other food', 11: 'Drinks', 12: 'Tobacco', 21: 'Hides & furs', 24: 'Timber', 25: 'Pulp', 27: 'Minerals', 28: 'Metal ores & scrap', 29: 'Plants & flowers', 32: 'Coal & coke', 33: 'Oil & fuels', 34: 'Gas', 35: 'Electricity', 51: 'Organic chemicals', 52: 'Inorganic chemicals', 53: 'Paints & dyes', 54: 'Medicines', 55: 'Cosmetics & cleaning', 56: 'Fertilisers', 57: 'Plastics', 58: 'Plastic products', 59: 'Chemical products', 62: 'Rubber products', 63: 'Wood products', 64: 'Paper & board', 65: 'Textiles', 66: 'Glass, stone & cement', 67: 'Iron & steel', 68: 'Copper, nickel & zinc', 69: 'Metal products', 71: 'Engines & turbines', 72: 'Specialised machinery', 73: 'Machine tools', 74: 'General machinery', 75: 'Computers', 76: 'Phones & telecoms', 77: 'Electrical equipment', 78: 'Cars & road vehicles', 79: 'Ships, aircraft & trains', 81: 'Lighting & plumbing', 82: 'Furniture', 84: 'Clothing', 85: 'Footwear', 87: 'Instruments', 88: 'Cameras & optics', 89: 'Toys, print & plastic items', 97: 'Gold'};
const SV = {SA: 'Processing for others', SB: 'Repairs', SC: 'Transport', SD: 'Travel', SE: 'Construction', SF: 'Insurance', SG: 'Finance', SH: 'Licences & patents', SI: 'IT & telecoms', SJ: 'Business services', SK: 'Culture & leisure'};
const nice = n => ({'United States of America': 'United States', 'Dem. Rep. Congo': 'DR Congo'})[n] || n, the = n => /^(United|Netherlands|Czech R|Philippines)/.test(n) ? 'the ' + n : n;
const low = n => (/^IT /.test(n) ? n : n[0].toLowerCase() + n.slice(1)).replace(/ & /g, '\u00a0&\u00a0');
const EUR = 'DE SE NL NO PL GB DK EE BE FR IE IT CH ES AT LT CZ LV PT HU GR RO LU SK BG UA SI HR RS CY MT IS BY BA MK AL MD ME LI FO GI XK AD SM VA TR'.split(' ');
const BLOC = () => [['Russia', '#d92c3a', ['RU', 'SU']], ['Sweden', '#e0a526', ['SE']], ['Germany', '#2f9e5a', ['DE']], ['Rest of Europe', T.dark ? '#5b93f5' : '#1351c4', EUR.filter(c => c !== 'SE' && c !== 'DE')], ['United States', '#e05aa6', ['US']], ['China', T.dark ? '#b08cf5' : '#7b4fd1', ['CN']], ['Rest of the world', '#8a94a8', null]];
const lr = (vals, tot) => { const s = sum(vals) || 1, q = vals.map(v => v / s * tot), f = q.map(Math.floor); let r = tot - sum(f); q.map((v, i) => [v - f[i], i]).sort((a, b) => b[0] - a[0]).slice(0, r).forEach(([, i]) => f[i]++); return f; };
// Two flat maps. Europe is an equal-area map; the world is seen from Finland, with true directions and gently squeezed distances.
const rad = Math.PI / 180, RR = 40, RO = d => RR * Math.pow(d / Math.PI, .75), polar = (lon, lat, c, f) => { const l = (lon - c[0]) * rad, a = lat * rad, p = c[1] * rad, d = Math.acos(Math.max(-1, Math.min(1, Math.sin(p) * Math.sin(a) + Math.cos(p) * Math.cos(a) * Math.cos(l)))), b = Math.atan2(Math.sin(l) * Math.cos(a), Math.cos(p) * Math.sin(a) - Math.sin(p) * Math.cos(a) * Math.cos(l)), r = f(d); return [r * Math.sin(b), -r * Math.cos(b)]; };
const world = (lon, lat) => polar(lon, lat, [25.5, 62], RO), europe = (lon, lat) => polar(lon, lat, [12, 52], d => 88 * 2 * Math.sin(d / 2));
const SPOT = {RU: [37.6, 55.7], FR: [2.4, 46.6], NO: [9, 61], SE: [15.5, 60.5], GB: [-1.5, 52.8], TR: [32, 39.5], FI: [26, 62.5], PT: [-8.2, 39.6], HR: [16.2, 45.6], US: [-98, 39]};

export const trade = {
  mode: 'who', area: 'eu', what: 'all', dir: 'i', one: null,
  enter() {
    showMap(false); field('snow'); this.g = new THREE.Group(); scene.add(this.g);
    this.tw ||= (() => { const t = new Towers(5600, 'box', {coat: .25, rough: .5}); scene.add(t.mesh); return t; })();
    this.C = D.trade.filter(c => c.c !== 'AA').map(c => { const s = (a, x) => G().map(g => g[2] ? sum(g[2], k => a[k]) : x || 0), e = s(c.e, c.se), i = s(c.i, c.si); return {c, id: c.c, n: nice(c.n), e, i, E: sum(e), I: sum(i)}; });
    this.W = D.trade.find(c => c.c === 'AA'); this.one ? this.show(this.one) : this.list();
  },
  leave() { this.tw.set([], {instant: true}); dispose(this.g); this.g = null; this.floor = null; },
  clear() { [...this.g.children].forEach(o => dispose(o)); this.floor = null; },
  part(a) { return this.what === 'all' ? a : a.map((v, i) => i === +this.what ? v : 0); },
  // ---------- one pad: exports on the left, imports on the right, stacked from the same footprint so heights compare
  size(p, unit) { p.ne = Math.round(sum(p.e) / unit); p.ni = Math.round(sum(p.i) / unit); const n = Math.max(p.ne, p.ni); p.a = Math.max(1, Math.round(Math.cbrt(n * 1.1))); p.b = Math.max(1, Math.round(p.a / 2)); p.w = p.a * CX * 2 + .3; p.d = p.b * CZ; p.h = Math.ceil(n / p.a / p.b) * CY; return p; },
  put(p, it, picks, unit, click) {
    [['e', p.ne, -1, EXC, 'Exports'], ['i', p.ni, 1, IMC, 'Imports']].forEach(([k, n, s, col, t]) => {
      const w = p.a * CX + .12, m = new THREE.Mesh(new THREE.BoxGeometry(w, .14, p.d + .16), new THREE.MeshStandardMaterial({color: col, roughness: .7})), x0 = s < 0 ? -.12 - p.a * CX : .12; m.position.set(p.x + x0 + p.a * CX / 2, .09, p.z); m.receiveShadow = true; this.g.add(m);
      const tip = () => `<b>${esc(p.n)}</b>Exports ${eur(sum(p.e))}<br>Imports ${eur(sum(p.i))}<br>Balance ${sgn(sum(p.e) - sum(p.i), eur)}`; picks.push({obj: m, tip, click: click && (() => click(p))});
      const cnt = lr(p[k], n), seq = [7, 0, 1, 2, 3, 4, 5, 6].flatMap(j => Array(cnt[j]).fill(j)), g = this.cols;
      for (let q = 0; q < n; q++) { const l = Math.floor(q / (p.a * p.b)), r = q % (p.a * p.b), j = seq[q]; it.push({x: p.x + x0 + (r % p.a + .5) * CX, z: p.z + (Math.floor(r / p.a) - (p.b - 1) / 2) * CZ, y: .16 + l * CY, h: CY * .92, r: CX * .46, rz: CZ * .47, c: g[j][1], p, tip: `<b>${esc(p.n)}</b>${t}: ${esc(p.lab ? p.lab : g[j][0])}<br>${eur(p.lab ? sum(p[k]) : p[k][j])}`}); }
    });
  },
  finish(it, lab, picks, click) { this.tw.set(it, {ease: .09}); setLabels(lab); setPicks([{obj: this.tw.mesh, tip: h => this.tw.items[h.instanceId]?.tip, click: click && (h => { const t = this.tw.items[h.instanceId]; if (t?.p) click(t.p); })}, ...picks]); },
  pads() { const m = innerWidth <= 700; return [m ? 60 : 24, 24, m ? 36 : 80, 24]; },
  ground(eu) {
    const N = 2048, R = eu ? 62 : RR, pr = eu ? europe : world, cv = Object.assign(document.createElement('canvas'), {width: N, height: N}), c = cv.getContext('2d'), k = N / 2 / R, P = (lo, la) => { const [x, z] = pr(lo, la); return [N / 2 + x * k, N / 2 + z * k]; };
    c.beginPath(); c.arc(N / 2, N / 2, N / 2 - 2, 0, 7); c.fillStyle = T.dark ? '#0f2350' : '#d5e2fa'; c.fill(); c.clip(); c.lineJoin = 'round';
    if (!eu) { c.strokeStyle = T.dark ? '#27427d' : '#a9c1ec'; c.lineWidth = 2; c.setLineDash([7, 9]); for (const km of [5000, 10000]) { c.beginPath(); c.arc(N / 2, N / 2, RO(km / 6371) * k, 0, 7); c.stroke(); } c.setLineDash([]); }
    c.strokeStyle = T.dark ? '#0f2350' : '#b9c8e2'; c.lineWidth = eu ? 2.2 : 1.3;
    for (const [iso, polys] of D.world) { if (iso === 'AQ') continue; c.fillStyle = iso === 'FI' ? (T.dark ? '#dbe4f3' : '#14213d') : T.dark ? '#2f4678' : '#ffffff'; c.beginPath(); for (const p of polys) { if (eu && !p[0].some((v, i) => i % 2 === 0 && v > -40 && v < 75 && p[0][i + 1] > 15)) continue; for (const r of p) { for (let i = 0; i < r.length; i += 2) c[i ? 'lineTo' : 'moveTo'](...P(r[i], r[i + 1])); c.closePath(); } } c.fill('evenodd'); c.stroke(); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshBasicMaterial({map: tx, transparent: true, toneMapped: false})); m.rotation.x = -Math.PI / 2; m.position.y = -.06; m.renderOrder = -2; this.g.add(m);
  },
  drawWho() {
    const eu = this.area === 'eu', pr = eu ? europe : world, g = this.cols = G(); this.clear(); this.ground(eu); const it = [], picks = [], inEu = c => EUR.includes(c.id), all = this.C.filter(c => c.c.lon != null).map(c => ({...c, e: this.part(c.e), i: this.part(c.i)}));
    let P = eu ? all.filter(c => inEu(c) || c.id === 'RU') : all.filter(c => !inEu(c)); if (!eu) { const E = all.filter(inEu); P.push({id: 'EU', n: 'Europe', at: [12, 47], e: g.map((_, k) => sum(E, c => c.e[k])), i: g.map((_, k) => sum(E, c => c.i[k]))}); }
    P = P.map(p => this.size(p, UNIT)).filter(p => p.ne + p.ni > 1).sort((a, b) => b.ne + b.ni - a.ne - a.ni); P.forEach(p => { [p.x, p.z] = pr(...(p.at || SPOT[p.id] || [p.c.lon, p.c.lat])); p.r = Math.max(p.w * .52, p.d * .6 + .5, .85) + (eu ? .35 : .1); });
    const [hx, hz] = pr(...SPOT.FI); relax([{x: hx, z: hz, r: eu ? 4 : 1.2}, ...P], .12, 260);
    const lab = [{x: hx, y: .1, z: hz - (eu ? 5 : 0), t: 'Finland', p: 1e6, cls: 'min', side: 'c'}], pts = [], open = p => { if (p.id === 'EU') { this.area = 'eu'; this.list(); } else this.show(p.id); }, v = view();
    for (const p of P) { this.put(p, it, picks, UNIT, open); const t = sum(p.e) + sum(p.i); lab.push({x: p.x, y: 0, z: p.z + p.d / 2 + .1, t: p.n, s: v.w > 700 && t > 6000 ? eur(t) : '', p: t, side: 'b', top: t > 6500 ? p.h + .3 : null, topz: p.z - p.d / 2}); if (!eu || v.w > v.h || !['IS', 'CY'].includes(p.id)) pts.push([p.x - p.w / 2 - .6, 0, p.z], [p.x + p.w / 2 + .6, 0, p.z + 1.4], [p.x, p.h, p.z]); }
    if (!eu) [[5000, '5,000 km'], [10000, '10,000 km']].forEach(([km, t]) => { const r = RO(km / 6371); lab.push({x: -r * .5, y: 0, z: r * .866, t, p: .5, side: 'c'}); });
    this.finish(it, lab, picks, open); setFrame(pts, [0, 1, v.h > v.w ? .42 : .6], this.pads());
  },
  // Pads in rows, sorted from the biggest surplus to the biggest deficit
  shelf(P, unit, heads) {
    this.clear(); const it = [], picks = [], lab = [], pts = [], v = view(), small = v.w < 420, tight = heads && v.w < 700; P.forEach(p => { this.size(p, unit); p.bal = sum(p.e) - sum(p.i); }); P.sort((a, b) => b.bal - a.bal);
    const plan = (W, px) => { const room = small && heads ? .8 : (tight ? 44 : 60) / px, slot = small && heads ? 1.5 : (tight ? 90 : 108) / px; P.forEach(p => p.slot = Math.max(p.w + .9, slot)); const R = []; let r = null, neg = false; for (const p of P) { if (!r || r.w + p.slot > W || (heads && p.bal < 0 && !neg)) { r = {w: 0, ps: [], neg: p.bal < 0, first: heads && (!R.length || (p.bal < 0 && !neg))}; if (p.bal < 0) neg = true; R.push(r); } r.ps.push(p); r.w += p.slot; } let z = 0; for (const q of R) { const d = Math.max(...q.ps.map(p => p.d)), h = Math.max(...q.ps.map(p => p.h)); q.h = h; z += (q.first ? 34 / px : 0) + h * .8 + .3 + d; q.z = z - d / 2; q.d = d; z += room; } return {R, W: Math.max(...R.map(r => r.w)), Z: z}; };
    let best; for (let px = 60; px > 1.5; px *= .97) { best = {...plan((v.w - 70) / px, px), s: px}; if (best.Z * .84 * px <= v.h - 130 && best.W * px <= v.w - 60) break; } // the largest scale at which every row fits
    for (const r of best.R) { let x = -best.W / 2; if (r.first) lab.push({x: x + .4, y: 0, z: r.z - r.d / 2 - r.h * .8 - 16 / best.s, t: r.neg ? 'Finland buys more than it sells' : 'Finland sells more than it buys', p: 1e7, cls: 'min', side: 'r'}); for (const p of r.ps) { p.x = x + p.slot / 2; p.z = r.z - best.Z / 2; x += p.slot; this.put(p, it, picks, unit, p.click); if (!small || p.ne + p.ni > 90 || !heads) lab.push({x: p.x, y: 0, z: p.z + p.d / 2 + .1, t: p.n, s: tight ? '' : sgn(p.bal, eur), p: sum(p.e) + sum(p.i), cls: 'stk rip', side: 'b'}); } }
    lab.filter(l => l.side === 'r').forEach(l => l.z -= best.Z / 2);
    for (const x of [-best.W / 2, best.W / 2]) pts.push([x, 0, -best.Z / 2], [x, 0, best.Z / 2]); { const q = best.R[0]; pts.push([0, q.h, q.z - best.Z / 2 - q.d / 2]); } this.finish(it, lab, picks); setFrame(pts, [0, 1, .72], this.pads());
  },
  items(min) { // goods divisions and service types; small ones are gathered within their group
    const g = G(), one = (n, k, e, i) => ({n, lab: n, k, e: g.map((_, j) => j === k ? e : 0), i: g.map((_, j) => j === k ? i : 0)}), big = [], rest = g.map(() => [0, 0]);
    for (const [id, name, e, i] of D.nation.prod2) { const k = OF[+id[0]]; if (e + i >= min) big.push(one(PN[id] || name, k, e, i)); else { rest[k][0] += e; rest[k][1] += i; } }
    for (const [id, [, e, i]] of Object.entries(D.nation.svc)) if (SV[id]) { if (e + i >= min) big.push(one(SV[id], 7, e, i)); else { rest[7][0] += e; rest[7][1] += i; } }
    // what the published divisions leave out, so that the page adds up to the total
    g.forEach((q, k) => { if (q[2]) for (const [d, a] of [[0, this.W.e], [1, this.W.i]]) rest[k][d] = Math.max(0, sum(q[2], s => a[s]) - sum(big.filter(b => b.k === k), b => (d ? b.i : b.e)[k])); });
    const nm = ['Other food & drink', 'Other raw materials', 'Gas, power & coal', 'Other chemicals', 'Other basic goods', 'Other machinery', 'Other goods', 'Other services']; rest.forEach(([e, i], k) => { if (e + i > 60) big.push(one(nm[k], k, e, i)); }); return big;
  },
  drawTime() {
    this.clear(); const B = BLOC(), k = this.dir === 'e' ? 't2' : 't1', col = this.dir === 'e' ? EXC : IMC, tot = YRS.map((_, j) => this.W[k][j]), S = B.map(b => YRS.map((_, j) => b[2] ? sum(D.trade.filter(c => b[2].includes(c.c)), c => c[k]?.[j]) : 0)); S[6] = tot.map((t, j) => t - sum(S.slice(0, 6), s => s[j])); this.S = S;
    const it = [], lab = [], picks = [], pts = [], pitch = 1.5, per = 2, dp = view().h > view().w ? 2 : 3, top = Math.max(...tot);
    YRS.forEach((y, j) => { const x = (j - 11.5) * pitch, n = Math.round(tot[j] / 500), seq = lr(S.map(s => s[j]), n).flatMap((c, q) => Array(c).fill(q)); const m = new THREE.Mesh(new THREE.BoxGeometry(1.06, .14, dp * CZ + .16), new THREE.MeshStandardMaterial({color: col, roughness: .7})); m.position.set(x, .09, 0); this.g.add(m);
      for (let q = 0; q < n; q++) { const l = Math.floor(q / (per * dp)), r = q % (per * dp), b = seq[q]; it.push({x: x + (r % per - .5) * CX, z: (Math.floor(r / per) - (dp - 1) / 2) * CZ, y: .16 + l * CY, h: CY * .92, r: CX * .46, rz: CZ * .47, c: B[b][1], tip: `<b>${y}, ${esc(B[b][0])}</b>${this.dir === 'e' ? 'Exports' : 'Imports'} ${eur(S[b][j])}<br>${pct(S[b][j] / tot[j] * 100, 0)} of ${eur(tot[j])}`}); }
      const hot = [2002, 2008, 2009, 2020, 2022, 2025].includes(y); if (hot) lab.push({x, y: Math.ceil(n / per / dp) * CY + .3, z: 0, t: eur(tot[j]), p: y === 2009 || y === 2020 ? 5 : 9}); lab.push({x, y: 0, z: dp * CZ / 2 + .1, t: String(y), p: [2002, 2025].includes(y) ? 8 : [2008, 2015, 2022].includes(y) ? 7 : 1, side: 'b'}); });
    pts.push([-18.2, 0, 1.6], [18.2, 0, 1.6], [-18.2, top / 500 / per / dp * CY + .8, -1.4], [18.2, top / 500 / per / dp * CY + .8, -1.4]); this.finish(it, lab, picks); setFrame(pts, [-.22, .34, 1], this.pads());
  },
  // ---------- panel
  duo(rows, id) { const mx = Math.max(...rows.flatMap(r => [r.e, r.i]), 1); return `<div class="duo" ${id ? `id="${id}"` : ''}>` + rows.map(r => { const t = r.id ? 'button' : 'div'; return `<${t} class="dr" ${r.id ? `data-id="${esc(r.id)}"` : ''}><b>${esc(r.n)}</b><span>${eur(r.e)}</span><span>${eur(r.i)}</span><i><i style="width:${r.e / mx * 100}%;background:${EXC}"></i></i><i><i style="width:${r.i / mx * 100}%;background:${IMC}"></i></i></${t}>`; }).join('') + '</div>'; },
  src: 'Eurostat Comext, from Finnish Customs data (goods, 2025) and Statistics Finland (services, 2025). Goods from inside the EU count under the country that sent them, so the Netherlands and Germany include goods made elsewhere. Goods from outside the EU count under the country that made them. Services by country are published rounded, and some small amounts are withheld.',
  list() {
    this.one = null; const W = this.W, g = G(), ru = D.trade.find(c => c.c === 'RU'), key = legend([['Exports, left', EXC], ['Imports, right', IMC]]), E = W.e[10] + W.se, I = W.i[10] + W.si;
    const head = seg('tm', [['who', 'Partners'], ['what', 'Products'], ['time', 'Since 2002']], this.mode, 'Group trade by'); let h;
    if (this.mode === 'who') {
      const C = this.C.map(c => ({id: c.c.lon != null ? c.id : null, n: c.n, e: sum(this.part(c.e)), i: sum(this.part(c.i)), lon: c.c.lon})).filter(c => c.lon != null && c.e + c.i > 0).sort((a, b) => b.e + b.i - a.e - a.i), all = this.what === 'all', k = +this.what, te = all ? E : k === 7 ? W.se : sum(g[k][2], s => W.e[s]), ti = all ? I : k === 7 ? W.si : sum(g[k][2], s => W.i[s]);
      const bal = [...C].sort((a, b) => b.e - b.i - a.e + a.i), T3 = C.slice(0, 3).map(c => the(c.n)), list = `${T3[0]}, ${T3[1]} and ${T3[2]}`;
      h = `<h1>${esc(list[0].toUpperCase() + list.slice(1))} trade the most ${all ? '' : esc(g[k][0].toLowerCase()) + ' '}with Finland</h1><p>One container is €50 million of goods or services. ${this.area === 'eu' ? 'Each country’s stacks stand on the country, or beside it where space is tight. Exports are on the left, imports on the right.' : 'Europe is gathered into one stack here. The map is seen from Finland, with true directions.'}</p>${head}${seg('ta', [['eu', 'Europe'], ['world', 'World']], this.area, 'Area')}
      <div class="ctl one">${pick('tw', [['all', 'Everything'], ...g.map((q, i) => [String(i), q[0], q[1]])], this.what, 'What is inside')}</div>${key}${legend(all ? g.map(q => [q[0], q[1]]) : [[g[k][0], g[k][1]]])}
      ${facts([['Exports', eur(te), '2025'], ['Imports', eur(ti), '2025'], ['Balance', sgn(te - ti, eur), 'exports minus imports'], ['With Europe', pct(sum(C.filter(c => EUR.includes(c.id)), c => c.e + c.i) / (te + ti) * 100, 0), 'of all this trade, without Russia']])}
      <h2>Biggest partners</h2><p class="note">Exports, then imports. Choose one to unpack it.</p>${this.duo(C.slice(0, 20), 'tc')}
      <h2>Where Finland earns the most on balance</h2>${bars(bal.slice(0, 6).map(c => ({n: c.n, v: c.e - c.i, t: sgn(c.e - c.i, eur), c: EXC, id: c.id})), {id: 'tb1'})}<h2>And where it pays the most</h2>${bars(bal.slice(-6).reverse().map(c => ({n: c.n, v: c.i - c.e, t: sgn(c.e - c.i, eur), c: IMC, id: c.id})), {id: 'tb2'})}
      ${src(this.src + ' Partners with less than about €100 million in total are left off the map.')}`;
    } else if (this.mode === 'what') {
      const v = view(); this.P = this.items(v.w * v.h < 6e5 ? 3000 : 1500); const P = this.items(1500), b = P.map(p => ({n: p.n, e: sum(p.e), i: sum(p.i)})).sort((x, y) => y.e - y.i - x.e + x.i), real = b.filter(p => !/^Other/.test(p.n)), S = real.slice(0, 2), B = real.slice(-2).reverse();
      h = `<h1>Finland earns most from ${esc(low(S[0].n))} and ${esc(low(S[1].n))} on balance</h1><p>One container is €50 million. Products run from the biggest surplus to the biggest deficit, where ${esc(low(B[0].n))} and ${esc(low(B[1].n))} cost Finland the most.</p>${head}${key}${legend(g.map(q => [q[0], q[1]]))}
      ${facts([['Goods balance', sgn(W.e[10] - W.i[10], eur), `${eur(W.e[10])} out, ${eur(W.i[10])} in`], ['Services balance', sgn(W.se - W.si, eur), `${eur(W.se)} out, ${eur(W.si)} in`]])}
      <h2>By group</h2>${this.duo(g.map((q, k) => ({n: q[0], e: q[2] ? sum(q[2], s => W.e[s]) : W.se, i: q[2] ? sum(q[2], s => W.i[s]) : W.si})))}<h2>Most exported</h2>${bars([...b].sort((x, y) => y.e - x.e).slice(0, 12).map(p => ({n: p.n, v: p.e, t: eur(p.e), c: EXC})))}<h2>Most imported</h2>${bars([...b].sort((x, y) => y.i - x.i).slice(0, 12).map(p => ({n: p.n, v: p.i, t: eur(p.i), c: IMC})))}
      ${src(this.src + ' Some goods are only published at group level, for confidentiality. They are included in the “other” stacks.')}`;
    } else {
      const j = YRS.indexOf(2021), pk = Math.max(...ru.t2), pi = Math.max(...ru.t1), L = a => a.at(-1);
      h = `<h1>Trade with Russia has nearly vanished</h1><p>Goods trade in the money of each year. Here one container is €500 million, and Russia sits at the bottom of every stack in red.</p>${head}${seg('td', [['e', 'Exports'], ['i', 'Imports']], this.dir, 'Direction')}${legend(BLOC().map(b => [b[0], b[1]]))}
      ${facts([['Exports to Russia', eur(L(ru.t2)), `peak ${eur(pk)} in ${YRS[ru.t2.indexOf(pk)]}`], ['Imports from Russia', eur(L(ru.t1)), `peak ${eur(pi)} in ${YRS[ru.t1.indexOf(pi)]}`], ['Russia’s share of imports', pct(L(ru.t1) / L(W.t1) * 100), `${pct(ru.t1[j] / W.t1[j] * 100)} in 2021`], ['US share of exports', pct(L(D.trade.find(c => c.c === 'US').t2) / L(W.t2) * 100), `${pct(D.trade.find(c => c.c === 'US').t2[0] / W.t2[0] * 100)} in 2002`]])}
      <h2>Trade with Russia</h2><p class="note">Imports, mostly energy and raw materials, fell after Russia’s full-scale invasion of Ukraine in 2022 and the sanctions that followed.</p>${lines(YRS, [{n: 'Exports', c: EXC, v: ru.t2}, {n: 'Imports', c: IMC, v: ru.t1}], eur)}<h2>All goods</h2>${lines(YRS, [{n: 'Exports', c: EXC, v: W.t2}, {n: 'Imports', c: IMC, v: W.t1}], eur)}
      <h2>Biggest changes in exports since 2021</h2>${bars(D.trade.filter(c => c.c !== 'AA' && c.lon != null && c.t2).map(c => ({n: nice(c.n), v: L(c.t2) - c.t2[j]})).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 10).map(c => ({...c, t: sgn(c.v, eur), c: c.v > 0 ? EXC : '#8a94a8'})))}
      ${src('Eurostat Comext, from Finnish Customs data, 2002 to 2025. Goods only, without services. Not adjusted for inflation, so high prices make some years look bigger, 2022 above all.')}`;
    }
    panel.innerHTML = h; onSeg('tm', v => { this.mode = v; panel.parentNode.scrollTop = 0; this.list(); }); onPick('tw', v => { this.what = v; this.list(); }); onSeg('ta', v => { this.area = v; this.list(); }); onSeg('td', v => { this.dir = v; this.drawTime(); }); for (const id of ['tc', 'tb1', 'tb2']) onBars(id, c => this.show(c));
    if (this.mode === 'who') this.drawWho(); else if (this.mode === 'what') { this.cols = g; this.shelf(this.P, UNIT, true); } else this.drawTime();
  },
  show(id) { // one country, unpacked by product group
    const p = this.C.find(c => c.id === id), c = p.c, g = this.cols = G(), t = p.E + p.I, unit = t > 6000 ? 50 : t > 600 ? 10 : 1, b = p.E - p.I; this.one = id;
    const gs = g.map((q, k) => ({n: q[0], e: p.e[k], i: p.i[k]})), hi = [...gs].sort((x, y) => y.e - x.e)[0], lo = [...gs].sort((x, y) => y.i - x.i)[0], N = the(p.n), rank = [...this.C].filter(x => x.c.lon != null).sort((x, y) => y.E + y.I - x.E - x.I).indexOf(p) + 1;
    panel.innerHTML = `<button class="back" id="back">Back</button><h1>Finland ${b >= 0 ? 'sells' : 'buys'} ${eur(Math.abs(b))} more ${b >= 0 ? 'to' : 'from'} ${esc(N)} than it ${b >= 0 ? 'buys' : 'sells'}</h1><p>Its trade, unpacked by what is inside. Here one container is ${eur(unit).replace('.0m', 'm').replace('m', ' million')}.</p>${legend([['Exports, left', EXC], ['Imports, right', IMC]])}
    ${facts([['Exports', eur(p.E), `goods ${eur(c.e[10])}`], ['Imports', eur(p.I), `goods ${eur(c.i[10])}`], ['Partner rank', num(rank), 'by total trade'], ['Share of all trade', pct(t / (this.W.e[10] + this.W.se + this.W.i[10] + this.W.si) * 100), '2025']])}
    <h2>What moves</h2><p class="note">${hi === lo ? `${esc(hi.n)} are the biggest group both ways.` : `Finland sells mostly ${esc(low(hi.n))} and buys mostly ${esc(low(lo.n))}.`}</p>${this.duo(gs.filter(x => x.e + x.i > 0).sort((x, y) => y.e + y.i - x.e - x.i))}<h2>Goods since 2002</h2>${lines(YRS, [{n: 'Exports', c: EXC, v: c.t2 || YRS.map(() => 0)}, {n: 'Imports', c: IMC, v: c.t1 || YRS.map(() => 0)}], eur)}${src(this.src)}`;
    $('#back').onclick = () => { panel.parentNode.scrollTop = 0; this.list(); }; panel.parentNode.scrollTop = 0;
    this.shelf(gs.map((x, k) => ({...x, lab: x.n, e: g.map((_, j) => j === k ? x.e : 0), i: g.map((_, j) => j === k ? x.i : 0)})).filter(x => sum(x.e) + sum(x.i) >= unit), unit, false);
  }
};
