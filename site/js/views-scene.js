// Views with a scene of their own: public money and people.
import {popViews} from './views-pop.js';
import {THREE, D, SECT, SCOL, T, scene, camera, controls, field, setLabels, setPicks, setHome, setFrame, fly, Towers, map, relax, LAND, dirty, dispose, animate, reduced} from './core.js';
import {num, eur, pct, sgn, esc, sum, panel, $, bars, facts, seg, pick, onSeg, onPick, onBars, legend, stack, src, lines} from './ui.js';
import {showMap, MAPHOME} from './views-map.js';
const back = '<button class="back" id="back">Back</button>';

// ================= GOVERNMENT
const FN = {G01: ['General services & interest', '#6b7690'], G02: ['Defence', '#1f8f4a'], G03: ['Police, courts & safety', '#0fa3b1'], G04: ['Economy & transport', '#8f4a12'], G05: ['Environment', '#5d8a2a'], G06: ['Housing & communities', '#b08a3a'], G07: ['Health', '#d94f9c'], G08: ['Culture, sport & church', '#7b4fd1'], G09: ['Education', '#d99a00'], G10: ['Pensions, care & benefits', '#c92a3a']};
function moneyFlows() {
  const N = D.nation, t = N.tax, G = N.gov, st = t.S1311, mu = t.S1313, all = t.S13, nodes = {}, links = [];
  const node = (id, n, c, col) => nodes[id] = {id, n, c, col, in: 0, out: 0};
  [['inc', 'Income tax', '#1351c4'], ['cor', 'Corporate tax', '#3f78dd'], ['vat', 'VAT', '#0fa3b1'], ['exc', 'Fuel, alcohol & other duties', '#44b9c4'], ['pro', 'Property, inheritance & transfer tax', '#7b4fd1'], ['pen', 'Pension contributions', '#d94f9c'], ['soc', 'Other social contributions', '#e58bbf'], ['oth', 'Fees, property income & other', '#6b7690'], ['bor', 'Borrowing', '#14213d']].forEach(a => node(a[0], a[1], a[2], 0));
  node('S1311', 'State', '#c92a3a', 1);
  [['S13132', '21 wellbeing counties & HUS', '#d94f9c'], ['S13131', '308 municipalities', '#d99a00'], ['S13141', 'Employment pension funds', '#7b4fd1'], ['S13149', 'Kela & other social security', '#0fa3b1']].forEach(a => node(a[0], a[1], a[2], 2));
  Object.entries(FN).forEach(([k, v]) => node(k, v[0], v[1], 3)); node('sav', 'Surplus saved', '#14213d', 3);
  const L = (a, b, v) => { if (v > 1) { links.push({a, b, v}); nodes[a].out += v; nodes[b].in += v; } };
  const taxes = (s, id) => { L('inc', id, s['1100']); L('cor', id, s['1200']); L('vat', id, s['511101']); L('exc', id, s['5000'] - s['511101']); L('pro', id, s['4000']); };
  taxes(st, 'S1311'); taxes(mu, 'S13131');
  const pen = all['210001'] + all['220001']; L('pen', 'S13141', pen); L('soc', 'S13149', all['2000'] - pen);
  const tr = {S13131: G.S1311.D73KS13131, S13132: G.S1311.D73KS13132, S13141: G.S1311.D73KS13141, S13149: G.S1311.D73KS13149};
  for (const s of ['S1311', 'S13132', 'S13131', 'S13141', 'S13149']) {
    const rev = G[s].OTRU, exp = G[s].OTEU; if (tr[s]) L('S1311', s, tr[s]);
    L('oth', s, rev - nodes[s].in); L('bor', s, exp - rev); const cf = N.cofog[s]; for (const k in FN) if (cf[k]) L(s, k, cf[k]); if (rev > exp) L(s, 'sav', rev - exp);
  }
  return {nodes, links};
}
// One block is €100m of public spending. The same 1,618 blocks are regrouped by source, by spender and by purpose.
const BODY = {S1311: ['State', '#1351c4'], S13131: ['308 municipalities', '#d99a00'], S13141: ['Employment pension funds', '#7b4fd1'], S13132: ['21 wellbeing counties & HUS', '#d94f9c'], S13149: ['Kela & other social security', '#0fa3b1']};
const ink = c => T.dark && c === '#14213d' ? '#c3d0ea' : c;
function sourcesOf() {
  const t = D.nation.tax.S13, g = D.nation.gov, pen = t['210001'] + t['220001'], fee = g.S13.P11R + g.S13.P131R, own = g.S13.D4RS, rest = g.S13.OTRS - (t['1100'] + t['1200'] + t['4000'] + t['5000'] + t['2000']) - fee - own;
  return [['inc', 'Income tax', '#1351c4', t['1100']], ['pen', 'Pension contributions', '#d94f9c', pen], ['vat', 'VAT', '#0fa3b1', t['511101']], ['fee', 'Fees & sales', '#6b7690', fee], ['own', 'Interest & dividends', '#7b4fd1', own], ['bor', 'Borrowing', '#14213d', -g.S13.B9], ['exc', 'Fuel, alcohol & other duties', '#ee6a2c', t['5000'] - t['511101']], ['cor', 'Corporate tax', '#1f8f4a', t['1200']], ['soc', 'Other social contributions', '#e58bbf', t['2000'] - pen], ['rem', 'Other income', '#9aa5ba', rest], ['pro', 'Property & inheritance tax', '#d99a00', t['4000']]].map(([id, n, c, v]) => ({id, n, c, v})).sort((p, q) => q.v - p.v);
}
export const government = {
  mode: 'flow', by: 'for', mb: 'bud', sel: null,
  enter() { showMap(false); field('snow'); this.list(); },
  leave() { if (this.g) dispose(this.g); this.g = null; this.tw?.set([]); this.bw?.set([]); controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity; },
  draw() { if (this.g) dispose(this.g); this.g = null; const men = this.mode === 'city' && this.mb === 'staff'; if (men) { this.bw?.set([]); this.g = new THREE.Group(); scene.add(this.g); this.crowd(); } else { this.tw?.set([]); this.mode === 'flow' ? this.blocks() : this.budget(); } },
  groups() {
    const cf = D.nation.cofog; if (this.by === 'src') return sourcesOf();
    return Object.entries(this.by === 'by' ? BODY : FN).map(([id, [n, c]]) => ({id, n, c, v: this.by === 'by' ? cf[id].SSS : cf.S13[id]})).sort((p, q) => q.v - p.v);
  },
  blocks() {
    const cf = D.nation.cofog, fo = Object.keys(FN).sort((p, q) => cf.S13[q] - cf.S13[p]), tot = Math.round(cf.S13.SSS / 100);
    if (!this.unit) { const cells = Object.keys(BODY).flatMap(b => fo.map(k => [b, k, cf[b][k] || 0])), n = lr(cells.map(c => c[2]), tot); this.unit = cells.flatMap(([b, k], i) => Array.from({length: n[i]}, () => ({b, k}))); const so = sourcesOf(), sn = lr(so.map(x => x.v), tot); let i = 0; so.forEach((x, j) => { for (let q = 0; q < sn[j]; q++) this.unit[i++].s = x.id; }); }
    const key = {src: 's', by: 'b', for: 'k'}[this.by], sc = Object.fromEntries(sourcesOf().map(x => [x.id, x]));
    this.colour = t => { const u = t.u, c = ink(this.by === 'src' ? sc[u.s].c : FN[u.k][1]), q = this.sel; return !q || u.b === q || u.k === q || (this.by === 'src' && u.s === q) ? c : T.dark ? '#2b3a5c' : '#c9d1de'; };
    this.pile(this.groups(), this.unit.map(u => ({u, id: u[key], tip: this.by === 'src' ? `<b>${esc(sc[u.s].n)}</b>` : `<b>${esc(FN[u.k][0])}</b>spent by ${esc(BODY[u.b][0])}`})), '€100m', id => this.node(id));
  },
  // Stand blocks in labelled towers, tallest at the back
  pile(G, units, size, click) {
    const tw = this.bw ||= (() => { const t = new Towers(2000, 'box', {uniform: true, coat: .5, rough: .35}); scene.add(t.mesh); return t; })();
    const small = innerWidth <= 700, rows = G.length > 12 ? 3 : G.length > 5 ? 2 : 1, per = Math.ceil(G.length / rows), W = 5, S = .7, gap = per > 5 ? 7.4 : 8.4, Z = [[0], [-6, 10], [-13, 1, 14]][rows - 1], at = {}, cnt = {}; let hi = 0;
    G.forEach((g, i) => { at[g.id] = {x: (i % per - (per - 1) / 2) * gap, z: Z[Math.floor(i / per)]}; cnt[g.id] = 0; });
    const it = units.map(u => { const n = cnt[u.id]++, p = at[u.id], y = Math.floor(n / (W * W)), k = u.k || 1, solo = k < 1; hi = Math.max(hi, y); return {...u, x: p.x + (solo ? 0 : (n % W - (W - 1) / 2) * S), z: p.z + (solo ? 0 : (Math.floor(n / W) % W - (W - 1) / 2) * S), y: y * S, h: S * .94 * k, r: S * .47 * k, c: '#fff'}; });
    it.forEach(t => t.c = this.colour(t)); tw.set(it, {ease: .09});
    setLabels(G.map((g, i) => ({x: at[g.id].x, y: Math.ceil(cnt[g.id] / (W * W)) * S + .2, z: at[g.id].z, t: g.n, s: eur(g.v), p: 100 - i, cls: 'stk'})));
    setPicks([{obj: tw.mesh, tip: h => { const t = it[h.instanceId]; return t && `${t.tip}<br>${t.k < 1 ? 'Less than one block of ' + size : 'One block is ' + size}`; }, click: click && (h => { const t = it[h.instanceId]; if (t) click(t.id); })}]);
    controls.minAzimuthAngle = -.75; controls.maxAzimuthAngle = .75;
    setHome([0, rows === 1 ? 5 : hi * S * (rows === 3 ? .42 : .3) + 1, 0], [.06, [.3, .46, .62][rows - 1], 1], [64, 76, 82][rows - 1] * (small ? 1.12 : 1));
  },
  // ----- ministries: the budget as blocks, the staff as figures
  budget(m) {
    const M = D.nation.min, size = !m || m.v > 16000 ? 50 : m.v > 1600 ? 10 : 1, un = [], add = (id, v, seq) => { const n = Math.round(v / size); if (!n) un.push({id, ...seq(0), k: Math.max(.3, Math.cbrt(v / size))}); for (let q = 0; q < n; q++) un.push({id, ...seq(q)}); };
    const G = m ? m.ch.map(([n, v], i) => ({id: i, n, v})) : M.map(x => ({id: x.id, n: x.n, v: x.v})); G.sort((p, q) => q.v - p.v);
    if (m) G.forEach(g => add(g.id, g.v, () => ({band: 0, tip: `<b>${esc(g.n)}</b>${eur(g.v)}`})));
    else for (const x of M) { const n = lr(x.ch.map(c => c[1]), Math.max(1, Math.round(x.v / size))), seq = n.flatMap((k, i) => Array(k).fill(i)); add(x.id, x.v, q => { const i = seq[q] ?? 0; return {band: i % 2, tip: `<b>${esc(x.n)}</b>${esc(x.ch[i][0])}, ${eur(x.ch[i][1])}`}; }); }
    this.colour = t => t.band ? (T.dark ? '#a9c4fa' : '#7ea6ee') : (T.dark ? '#4c82ee' : '#1351c4');
    this.pile(G, un, '€' + size + 'm', m ? null : id => this.ministry(M.find(x => x.id === id)));
  },
  office: a => /^(Ministry|Foreign Ministry|Prime Minister)/.test(a.n),
  crowd() {
    const M = D.nation.min.filter(m => m.ag.length), R = .42, SP = .47, plate = T.dark ? '#22365f' : '#ffffff', it = [], lab = [], pk = [];
    const tw = this.tw ||= (() => { const t = new Towers(1700, 'pawn', {uniform: true, coat: .3, rough: .45}); scene.add(t.mesh); return t; })();
    const cl = M.map((m, i) => { const ag = relax(m.ag.map((a, j) => { const n = Math.max(1, Math.round(a.s / 50)); return {x: Math.cos(j * 2.4) * .5 * j, z: Math.sin(j * 2.4) * .5 * j, r: Math.sqrt(n) * SP + .35, n, a}; }), .25, 300); let cx = 0, cz = 0; for (let k = 0; k < 600; k++) { let f = ag[0], fd = -1; for (const p of ag) { const e = Math.hypot(p.x - cx, p.z - cz) + p.r; if (e > fd) { fd = e; f = p; } } const w = .3 / (1 + k * .05); cx += (f.x - cx) * w * (fd > f.r ? 1 : 0) * .5; cz += (f.z - cz) * w * .5; } ag.forEach(p => { p.x -= cx; p.z -= cz; }); return {m, ag, r: Math.max(...ag.map(p => Math.hypot(p.x, p.z) + p.r)) + .6, s: sum(m.ag, a => a.s)}; }).sort((p, q) => q.s - p.s);
    cl.forEach((c, i) => { c.x = Math.cos(i * 2.4) * 7 * Math.sqrt(i) * 1.25; c.z = Math.sin(i * 2.4) * 7 * Math.sqrt(i) * .85; }); this.cl = relax(cl, 3.2, 400);
    for (const c of this.cl) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r + .15, .4, 64), new THREE.MeshStandardMaterial({color: plate, roughness: .8})); d.position.set(c.x, .2, c.z); d.receiveShadow = d.castShadow = true; this.g.add(d);
      pk.push({obj: d, tip: () => `<b>${esc(c.m.n)}</b>${num(c.s)} staff in ${c.ag.length} ${c.ag.length > 1 ? 'bodies' : 'body'}`, click: () => this.ministry(c.m)});
      lab.push({x: c.x, y: .4, z: c.z + c.r + .6, t: c.m.n, s: num(c.s), p: 1e5 + c.s, cls: 'min'});
      for (const p of c.ag) { for (let q = 0; q < p.n; q++) { const a = q * 2.39996, r = Math.sqrt(q) * SP; it.push({x: c.x + p.x + Math.cos(a) * r, z: c.z + p.z + Math.sin(a) * r, y: .4, h: R * 2, r: R, c: '#fff', a: p.a, m: c.m}); } if (p.a.s >= 600 && c.ag.length > 1) lab.push({x: c.x + p.x, y: 1.4, z: c.z + p.z, t: p.a.n, s: num(p.a.s), p: p.a.s}); }
    }
    this.colour = t => this.sel && this.sel !== t.m.id ? (T.dark ? '#3a4b70' : '#c9d1de') : this.office(t.a) ? '#ee6a2c' : T.dark ? '#5b93f5' : '#1351c4'; it.forEach(t => t.c = this.colour(t));
    tw.set(it, {ease: .09}); setLabels(lab); setPicks([...pk, {obj: tw.mesh, tip: h => { const t = it[h.instanceId]; return t && `<b>${esc(t.a.n)}</b>${esc(t.a.fi)}<br>${num(t.a.s)} staff. One figure is about 50 people`; }, click: h => it[h.instanceId] && this.ministry(it[h.instanceId].m)}]);
    controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity; this.crowdHome();
  },
  crowdHome() { const x0 = Math.min(...this.cl.map(c => c.x - c.r)), x1 = Math.max(...this.cl.map(c => c.x + c.r)), z0 = Math.min(...this.cl.map(c => c.z - c.r)), z1 = Math.max(...this.cl.map(c => c.z + c.r)); setHome([(x0 + x1) / 2, 0, (z0 + z1) / 2 + 3], [0, 1, .75], Math.max((x1 - x0) * 1.55, (z1 - z0) * 1.85)); },
  list() {
    const N = D.nation, c = N.cofog, gdp = N.gdp.B1GMH.at(-1), S = c.S13.SSS, d = N.debt.S13, bor = -N.gov.S13.B9, debt = d['jali-D'].at(-1), ys = N.debt.years;
    const s = seg('gm', [['flow', 'All public money'], ['city', 'Ministries & agencies']], this.mode, 'What to show'); let html;
    if (this.mode === 'flow') { this.sel = null; const G = this.groups(), leg = this.by === 'by'; html = `<h1>${eur(S)} of public money, block by block</h1><p>One block is €100 million. The same blocks regroup to show where the money comes from, who spends it and what it pays for.</p>${s}
      ${seg('gb', [['src', 'Comes from'], ['by', 'Spent by'], ['for', 'Spent on']], this.by, 'Group the money')}
      <h2>${{src: 'Where it comes from', by: 'Who spends it', for: 'What it pays for'}[this.by]}</h2><p class="note">${{src: `Taxes and contributions cover ${pct(N.tax.S13.SSS / S * 100, 0)}. The public sector borrowed the last ${eur(bor)}.`, by: 'Colours show what each body spends on. Money the state hands to others is counted where it is finally spent.', for: 'Choose one to see who spends it.'}[this.by]}</p>
      ${bars(G.map(g => ({n: g.n, v: g.v, t: eur(g.v) + ', ' + pct(g.v / S * 100, g.v / S < .01 ? 1 : 0), c: leg ? 'var(--mark)' : ink(g.c), id: g.id})), {id: 'gf'})}
      ${leg ? `<h2>Find a purpose in the towers</h2>${bars(Object.entries(FN).map(([k, v]) => ({n: v[0], v: c.S13[k], t: eur(c.S13[k]), c: v[1], id: k})).sort((a, b) => b.v - a.v), {id: 'gk'})}` : ''}
      <h2>The size of it</h2>${facts([['Public spending', pct(S / gdp * 100), 'of GDP, 2025'], ['Taxes and contributions', pct(N.tax.S13.SSS / gdp * 100), 'of GDP'], ['Public debt', eur(debt), pct(d.Ratio_D.at(-1)) + ' of GDP'], ['Public-sector jobs', num(N.es.S13 * 1000), pct(N.es.S13 / N.es.S1 * 100, 0) + ' of all employment']])}
      <h2>Who employs</h2>${bars([['Wellbeing counties', 'S13132'], ['Municipalities', 'S13131'], ['State', 'S1311'], ['Social security funds', 'S1314']].map(([n, k]) => ({n, v: N.es[k], t: num(N.es[k] * 1000)})))}
      <h2>Public debt since 1975</h2>${lines(ys, [{n: 'Debt to GDP', c: SCOL[7], v: d.Ratio_D}], pct)}
      ${src('Statistics Finland: general government revenue and expenditure, taxes, expenditure by function, deficit and debt, 2025 preliminary. Transfers between public bodies are removed, so every euro is counted once. Taxes are not tied to particular purposes, so the first grouping is not linked to the other two. Block counts are rounded to €100 million.')}`; }
    else { this.sel = null; const M = N.min, tot = sum(M, m => m.v), all = M.flatMap(m => m.ag), st = sum(all, a => a.s), off = sum(all.filter(this.office), a => a.s), items = M.flatMap(m => m.ch.map(([n, v]) => ({n, v, m}))).filter(x => !['Other', 'Administration'].includes(x.n)).sort((a, b) => b.v - a.v), mb = seg('gx', [['bud', 'Budget'], ['staff', 'Staff']], this.mb, 'Money or people');
      if (this.mb === 'bud') html = `<h1>The state’s largest bill is ${eur(items[0].v)} for the wellbeing counties</h1><p>One block is €50 million. Each tower is a ministry’s part of state spending, and the light and dark bands are its budget lines. Choose a tower to open it.</p>${s}${mb}
        <h2>Ministries</h2>${bars([...M].sort((a, b) => b.v - a.v).map(m => ({n: m.n, v: m.v, t: eur(m.v) + ', ' + pct(m.v / tot * 100, m.v / tot < .01 ? 1 : 0), id: m.id})), {id: 'gmn'})}
        <h2>Largest budget lines</h2><div class="long">${bars(items.slice(0, 15).map(x => ({n: x.n, v: x.v, t: eur(x.v), id: x.m.id})), {id: 'gln'})}</div>
        <h2>How it is paid for</h2>${facts([['State spending', eur(tot), 'booked in 2025'], ['Tax revenue', eur(N.rev['11']), 'state budget'], ['Net borrowing & loans', eur(N.rev['15']), 'state budget']])}${src('State Treasury open data (tutkihallintoa.fi): state budget outturn 2025 by main title and chapter. This is the state’s own bookkeeping, so its total differs from the national accounts. English names are translations.')}`;
      else html = `<h1>Only ${pct(off / st * 100, 0)} of state staff work in a ministry itself</h1><p>One figure is about 50 people. Each disc is a ministry’s field, with its agencies standing in separate crowds.</p>${s}${mb}${legend([['In agencies, courts and offices', T.dark ? '#5b93f5' : '#1351c4', num(st - off)], ['In the ministries', '#ee6a2c', num(off)]])}
        <h2>Staff by field</h2>${bars(M.filter(m => m.ag.length).map(m => ({n: m.n, v: sum(m.ag, a => a.s), id: m.id})).sort((a, b) => b.v - a.v).map(m => ({...m, t: num(m.v) + ', ' + pct(m.v / st * 100, m.v / st < .01 ? 1 : 0)})), {id: 'gmn'})}
        <h2>Largest employers</h2>${bars([...all].sort((a, b) => b.s - a.s).slice(0, 20).map(a => ({n: a.n, v: a.s, t: num(a.s)})))}${src('State Treasury open data (tutkihallintoa.fi): staff by agency, December 2025. Universities, wellbeing counties and municipalities are not state staff. The Foreign Ministry includes embassies. English names are translations.')}`; }
    panel.innerHTML = html; onSeg('gm', v => { this.mode = v; this.list(); }); onSeg('gb', v => { this.by = v; this.list(); }); onBars('gf', k => this.node(k)); onBars('gk', k => this.node(k)); onSeg('gx', v => { this.mb = v; this.list(); }); onBars('gmn', id => this.ministry(N.min.find(m => m.id === id))); onBars('gln', id => this.ministry(N.min.find(m => m.id === id))); this.draw();
  },
  node(id) {
    this.sel = id; this.bw.recolor(this.colour);
    const {links, nodes} = this.f ||= moneyFlows(), N = D.nation, cf = N.cofog, S = cf.S13.SSS, body = BODY[id], fn = FN[id], sb = sourcesOf().find(x => x.id === id), B = Object.keys(BODY), g = body ? {n: body[0], v: cf[id].SSS} : fn ? {n: fn[0], v: cf.S13[id]} : sb;
    const top = `${back}<h1>${esc(g.n)}</h1>${facts([[body ? 'Spends' : fn ? 'Costs' : id === 'bor' ? 'Borrowed' : 'Brings in', eur(g.v), '2025'], ['Share', pct(g.v / S * 100), 'of all public spending']])}`; let h = '';
    const tab = a => bars(a.filter(x => x.v > 0.5).sort((p, q) => q.v - p.v).map(x => ({t: eur(x.v), ...x})));
    if (fn) h = `<h2>Who spends it</h2>${tab(B.map(b => ({n: BODY[b][0], v: cf[b][id] || 0, c: fn[1]})))}<h2>In detail</h2>${tab(Object.keys(N.cofogl).filter(k => k.startsWith(id) && k.length === 5 && cf.S13[k]).map(k => ({n: N.cofogl[k], v: cf.S13[k], c: fn[1]})))}`;
    else if (body) { const on = links.filter(l => l.a === id && BODY[l.b]); h = `<h2>What it spends on</h2>${tab(Object.keys(FN).map(k => ({n: FN[k][0], v: cf[id][k] || 0, c: FN[k][1]})))}<h2>Where its money comes from</h2>${tab(links.filter(l => l.b === id).map(l => ({n: l.a === 'S1311' ? 'From the state' : nodes[l.a].n, v: l.v})))}${on.length ? `<h2>What it hands to others</h2><p class="note">${eur(sum(on, l => l.v))} on top of its own spending. The blocks count it where it is finally spent.</p>${tab(on.map(l => ({n: nodes[l.b].n, v: l.v})))}` : ''}`; }
    else if (id === 'bor') h = `<h2>Balance of each body</h2>${bars(B.map(b => ({n: BODY[b][0], v: N.gov[b].B9, t: sgn(N.gov[b].B9, eur)})).sort((p, q) => p.v - q.v))}<p class="note">A minus sign means spending above income. The pension funds’ surplus offsets part of what the others borrow.</p>`;
    else { const per = {fee: b => N.gov[b].P11R + N.gov[b].P131R, own: b => N.gov[b].D4RS}[id], a = per ? B.map(b => ({n: BODY[b][0], v: per(b), c: sb.c})) : links.filter(l => l.a === id).map(l => ({n: nodes[l.b].n, v: l.v, c: sb.c})); h = a.length ? `<h2>Who receives it</h2>${tab(a)}` : '<p class="note">Mostly transfers and capital income that fit none of the other groups.</p>'; }
    panel.innerHTML = top + h + src('Statistics Finland, 2025 preliminary.');
    $('#back').onclick = () => this.list(); panel.parentNode.scrollTop = 0;
  },
  ministry(m) {
    const st = sum(m.ag, a => a.s), tot = sum(D.nation.min, x => x.v), bud = this.mb === 'bud', size = m.v > 16000 ? 50 : m.v > 1600 ? 10 : 1;
    if (bud) this.budget(m); else { this.sel = m.id; this.tw.recolor(this.colour); const c = this.cl.find(c => c.m === m); if (c) fly([c.x, 0, c.z], [0, 1, .8], Math.max(26, c.r * 3.6)); }
    const money = `<h2>Where the money goes</h2>${bud ? `<p class="note">Here one block is €${size} million.</p>` : ''}${bars([...m.ch].sort((p, q) => q[1] - p[1]).map(([n, v]) => ({n, v, t: eur(v)})))}`, men = m.ag.length ? `<h2>Who works there</h2>${bars(m.ag.map(a => ({n: a.n, v: a.s, t: num(a.s), c: this.office(a) ? '#ee6a2c' : 'var(--mark)'})))}` : '';
    panel.innerHTML = `${back}<h1>${esc(m.n)}</h1>${facts([['Spent in 2025', eur(m.v), pct(m.v / tot * 100) + ' of state spending'], st && ['Staff', num(st), m.ag.length + (m.ag.length > 1 ? ' bodies' : ' body')]].filter(Boolean))}${bud ? money + men : men + money}${src('State Treasury open data, 2025. Staff counted in December 2025.')}`;
    $('#back').onclick = () => this.list(); panel.parentNode.scrollTop = 0;
  }
};

// ================= PEOPLE
const ACT = [['21', 'Children under 15', '#d99a00'], ['22', 'Students', '#0fa3b1'], ['25', 'Conscripts', '#1f8f4a'], ['11', 'Employed', '#1351c4'], ['12', 'Unemployed', '#c92a3a'], ['99', 'Others outside work', '#7d879b'], ['24+29', 'Pensioners', '#7b4fd1']];
const AC = k => T.dark && k === '11' ? '#5b93f5' : ACT.find(a => a[0] === k)[2];
const lr = (vals, tot) => { const s = sum(vals), q = vals.map(v => v / s * tot), f = q.map(Math.floor); let r = tot - sum(f); q.map((v, i) => [v - f[i], i]).sort((a, b) => b[0] - a[0]).slice(0, r).forEach(([, i]) => f[i]++); return f; };
const LIFE = () => [['Children under 18', T.dark ? '#f0bd3e' : '#d99a00'], ['Aged 18 to 64', T.dark ? '#5b93f5' : '#1351c4'], ['65 and over', T.dark ? '#b08cf5' : '#7b4fd1']];
const eu0 = v => (v < 0 ? '−' : '') + '€' + num(Math.abs(v));
export const people = {
  mode: 'age', nb: 'dec', vat: false,
  enter() { this.tw ||= (() => { const t = new Towers(5700, 'pawn', {uniform: true, coat: .3, rough: .45}); scene.add(t.mesh); return t; })(); this.land ||= (() => { const t = new Towers(1800, 'box', {coat: .15, rough: .6}); scene.add(t.mesh); return t; })(); this.list(); },
  leave() { this.tw.set([], {instant: true}); this.land.set([], {instant: true}); this.wipe(); showMap(false); map.tint(null); },
  wipe() { if (this.g) dispose(this.g); this.g = null; },
  draw() {
    this.wipe();
    const N = D.nation, tot = Math.round(sum(D.munis, m => m.pop) / 1000), it = [], lab = [], R = .27; let tip;
    const aa = N.actAge.filter(a => a[0] !== 'SSS');
    if (this.mode === 'age') {
      showMap(false); field('snow'); const ages = [...new Set(aa.map(a => a[0]))].sort((a, b) => parseInt(a) - parseInt(b)), cnt = lr(ages.map(g => sum(aa.filter(a => a[0] === g), a => a[2])), tot), W = 11, sp = .47, bw = W * sp + .75, x0 = -(ages.length * bw) / 2;
      ages.forEach((g, i) => { const mix = lr(ACT.map(([k]) => aa.find(a => a[0] === g && a[1] === k)?.[2] || 0), cnt[i]); let n = 0; mix.forEach((c, j) => { for (let q = 0; q < c; q++, n++) it.push({x: x0 + i * bw + (n % W) * sp, z: 16 - Math.floor(n / W) * sp, h: R * 2, r: R, c: AC(ACT[j][0]), t: g + ' years, ' + ACT[j][1].toLowerCase()}); }); lab.push({x: x0 + i * bw + W * sp / 2, y: .6, z: 17.6, t: g === '75-' ? '75+' : g.replace('-', '–'), p: 50 - i % 2}); });
      const top = 16 - Math.max(...cnt) / W * sp; setFrame([[x0, 0, 18], [-x0, 0, 18], [x0, 0, top], [-x0, 0, top]], [0, 1, .7]);
    } else if (this.mode === 'act') {
      showMap(false); field('snow'); const v = ACT.map(([k]) => sum(aa.filter(a => a[1] === k), a => a[2])), c = lr(v, tot), pos = relax(c.map((n, i) => ({x: [-14, -20, -8, 6, 18, 24, -2][i], z: [-10, 6, 12, -8, 9, -2, 12][i], r: Math.sqrt(n) * .285 + .9, n, i})), .8, 400);
      pos.forEach(p => { for (let q = 0; q < p.n; q++) { const a = q * 2.39996, r = Math.sqrt(q) * .28; it.push({x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, h: R * 2, r: R, c: AC(ACT[p.i][0]), t: ACT[p.i][1]}); } lab.push({x: p.x, y: .8, z: p.z, t: ACT[p.i][1], s: num(v[p.i]), p: p.n}); }); setFrame(pos.flatMap(p => [[p.x - p.r, 0, p.z], [p.x + p.r, 0, p.z], [p.x, 0, p.z - p.r], [p.x, 0, p.z + p.r]]), [0, 1, .85]);
    } else if (this.mode === 'net' && this.nb !== 'map') tip = this.stairs(it, lab, tot);
    else if (this.mode === 'born' && this.bv === 'land') tip = this.landscape(lab);
    else if (this.mode === 'born' || (this.mode === 'roots' && this.rk === 'map')) this.popMap(it, lab, this.mode === 'born');
    else if (this.mode === 'roots') this.crowds(it, lab);
    else {
      showMap(true); field('sea'); map.tint(null); const c = lr(D.munis.map(m => m.pop), tot), pos = relax(D.munis.map((m, i) => ({x: m.x, z: -m.y, r: Math.sqrt(c[i]) * .235, m, n: c[i]})), .1, 220), net = this.mode === 'net', AG = [['under 15', '#d99a00'], ['15 to 64', T.dark ? '#3f78dd' : '#1351c4'], ['65 and over', '#7b4fd1']];
      pos.forEach(p => { const bal = net && this.bal(p.m), mix = lr([p.m.young, 100 - p.m.young - p.m.old, p.m.old], p.n), seq = mix.flatMap((k, j) => Array(k).fill(j)); for (let q = 0; q < p.n; q++) { const a = q * 2.39996, r = Math.sqrt(q) * .235, j = seq[(q * 7919) % p.n] ?? 1; it.push({x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, y: LAND, h: .44, r: .22, c: net ? this.shade(bal, 1) : AG[j][1], t: net ? p.m.n : p.m.n + ', ' + AG[j][0], x2: net && `${sgn(Math.round(bal), eu0)} per resident`}); } if (p.n > 45) lab.push({x: p.x, y: LAND + .6, z: p.z, t: p.m.n, s: net ? sgn(Math.round(bal), eu0) : num(p.m.pop), p: p.n}); }); setHome(...MAPHOME);
    }
    if (!(this.mode === 'born' && this.bv === 'land')) this.land.set([], {instant: true});
    this.tw.set(it, {ease: .085}); setLabels(lab); setPicks([...(tip ? [{obj: this.land.mesh, tip}] : []), ...(this.g ? this.steps : []), {obj: this.tw.mesh, tip: h => { const t = it[h.instanceId]; return t && `<b>${esc(t.t)}</b>${t.x2 ? t.x2 + '<br>' : ''}One figure is 1,000 people`; }}]);
  },
  // ----- who pays in: people stand on terraces, as high as their average balance with the public purse
  bal(m) { const [a, b] = D.nation.net.mun[m.id]; return a - b; },
  shade: (v, land) => v > 2000 ? (T.dark && !land ? '#5b93f5' : '#1351c4') : v > 0 ? (T.dark && !land ? '#9fc0fb' : land ? '#5f90ea' : '#7ea6ee') : v > -4000 ? (land ? '#ee9a55' : '#f2b27e') : land ? '#c4520c' : '#e0701f',
  groups() { const g = D.nation.net[this.nb].map(x => ({...x, v: x.paid + (this.vat ? x.vat : 0) - x.got})); return this.nb === 'dec' ? g : g.sort((a, b) => a.v - b.v); },
  stairs(it, lab, tot) {
    showMap(false); field('snow'); const G = this.groups(), n = lr(G.map(g => g.p), Math.round(sum(G, g => g.p) / 1000)), sp = .56, R = .27, W = 72, w = W * sp, lo = Math.min(...G.map(g => g.v)), K = 17 / Math.max(28000, Math.max(...G.map(g => g.v)) - lo), Y = v => .8 + (v - lo) * K, y0 = Y(0), pts = []; let z = 0, zc = null; const g3 = this.g = new THREE.Group(); scene.add(g3);
    const mat = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: .75, ...o}), box = (d, a, b, zz, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w + 1, b - a, d), m); q.position.set(0, (a + b) / 2, zz); q.receiveShadow = q.castShadow = true; g3.add(q); this.steps.push({obj: q, tip: (g => () => say(g))(cur)}); }, plain = mat(T.dark ? '#2a3d68' : '#ffffff'), side = mat(T.dark ? '#2f5fc0' : '#a9c4f5'), rise = [side, side, plain, plain, side, side];
    this.steps = []; const say = g => `<b>${esc(g.n)}</b>Pays in €${num(g.paid + (this.vat ? g.vat : 0))}, gets €${num(g.got)} a year on average<br>${num(g.p)} people: ${lr(g.mix, 100).map((v, j) => [v, ['children', 'aged 18–64', '65 and over'][j]]).filter(q => q[0]).map(q => q[0] + '% ' + q[1]).join(', ')}`; let cur;
    G.forEach((g, i) => { cur = g;
      const rows = Math.ceil(n[i] / W), d = Math.max(2.2, rows * sp + .7), y = Y(g.v), zm = z - d / 2; if (g.v > 0) { zc ??= z; box(d, 0, y0, zm, plain); box(d, y0, y, zm, rise); } else box(d, 0, y, zm, plain);
      const z1 = z - .55 - (d - rows * sp - .5) / 2; const LF = LIFE(), who = lr(g.mix, n[i]).flatMap((k, j) => Array(k).fill(j)); // columns run from children to the oldest
      Array.from({length: n[i]}, (_, q) => q).sort((p, q) => p % W - q % W || p - q).forEach((q, o) => it.push({x: ((q % W) - (W - 1) / 2) * sp, y, z: z1 - Math.floor(q / W) * sp, h: who[o] ? R * 2 : R * 1.45, r: who[o] ? R : R * .75, c: LF[who[o]][1], t: g.n + (this.nb === 'age' ? '' : ', ' + LF[who[o]][0].toLowerCase()), x2: `Pays in €${num(g.paid + (this.vat ? g.vat : 0))}, gets €${num(g.got)} a year on average`}));
      lab.push({x: -w / 2 - .5, y, z: zm, t: g.n.replace('–', '\u2060–\u2060'), s: sgn(g.v, eu0), p: 100 - (i % 2) * 20 + (i === G.length - 1 || !i ? 50 : 0), cls: 'stk', side: 'l'}); pts.push([-w / 2, y, z], [w / 2, y, z], [w / 2, y, z - d], [-w / 2, y, z - d]); z -= d; });
    const end = zc ?? z, glass = new THREE.Mesh(new THREE.PlaneGeometry(w + 1, -end + 1.5), new THREE.MeshBasicMaterial({color: T.dark ? '#8fb6ff' : '#1351c4', transparent: true, opacity: T.dark ? .13 : .09, depthWrite: false, side: THREE.DoubleSide})); glass.rotation.x = -Math.PI / 2; glass.position.set(0, y0, (end + 1.5) / 2); g3.add(glass);
    const e = [[-w / 2 - .5, end], [-w / 2 - .5, 1.5], [w / 2 + .5, 1.5], [w / 2 + .5, end], [-w / 2 - .5, end]], tube = new THREE.MeshBasicMaterial({color: T.dark ? '#cfe0ff' : '#1351c4'}); for (let i = 0; i < 4; i++) { const a = new THREE.Vector3(e[i][0], y0, e[i][1]), b = new THREE.Vector3(e[i + 1][0], y0, e[i + 1][1]); g3.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, .09, 6), tube)); }
    lab.push({x: w / 2 - 3, y: y0, z: 1.5, t: 'Break-even level', p: 200, cls: 'min'}); pts.push([-w / 2, 0, 1.5], [w / 2, 0, 1.5], [w / 2, y0, 1.5]);
    setFrame(pts, [.1, .95, 1], [innerWidth <= 700 ? 64 : 24, 16, 76, 98]);
  },
  netList(head) {
    const N = D.nation, X = N.net, G = this.nb === 'map' ? [] : this.groups(), a = X.all, vat = x => this.vat ? x.vat : 0, tot = (k, g = a) => g.p * k(g) / 1e6, paid = x => x.paid + vat(x), up = G.filter(g => g.v > 0), top = X.dec[9], cf = N.cofog.S13, serv = (cf.G07 + cf.G09) * 1e6 / sum(D.munis, m => m.pop), mu = D.munis.map(m => ({n: m.n, v: this.bal(m)})).sort((p, q) => q.v - p.v), word = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][up.length], mx = Math.max(...G.map(g => Math.max(paid(g), g.got)));
    const h1 = {dec: `The top ${word} income tenths pay in more than they get back`, age: `People aged 25 to 64 pay in; the young and the old get back`, src: 'Work and property pay in; pensions and benefits pay out', map: `Residents pay in more than they get back in ${mu.filter(m => m.v > 0).length} of 308 municipalities`}[this.nb];
    panel.innerHTML = `<h1>${h1}</h1><p>${this.nb === 'map' ? 'Everyone is counted, from babies to pensioners. Every figure stands for 1,000 people, coloured by the average balance of their municipality: taxes paid minus benefits received.' : 'This is everyone, working or not: each figure is 1,000 people. The higher they stand, the more their group pays in than it gets back. Above the glass level they are net contributors.'}</p>${head}
      ${seg('nb', [['dec', 'Income'], ['age', 'Age'], ['src', 'Livelihood'], ['map', 'Map']], this.nb, 'Compare by')}
      ${this.nb === 'map' ? legend([['Pays in over €2,000', this.shade(3000, 1)], ['Pays in a little', this.shade(1, 1)], ['Gets back a little', this.shade(-1, 1)], ['Gets back over €4,000', this.shade(-5000, 1)]]) : `<label class="check"><input type="checkbox" id="nv" ${this.vat ? 'checked' : ''}><span>Add the VAT people pay when shopping (estimate)</span></label>${legend(LIFE().map(([n, c], j) => [n, c, num(a.mix[j] / 1e6, 2) + 'm']))}`}
      ${facts([['Paid in', eur(tot(paid)), `€${num(paid(a))} a person`], ['Paid out in benefits', eur(tot(x => x.got)), `€${num(a.got)} a person`], ['Highest tenth pays', pct(tot(paid, top) / tot(paid) * 100, 0), 'of all of it'], ['Top 1% pays', pct(tot(paid, X.top1) / tot(paid) * 100, 0), `€${num(paid(X.top1))} a person`]])}
      ${this.nb === 'map' ? `<h2>Highest balance</h2><p class="note">Per resident and year.</p>${bars(mu.slice(0, 12).map(m => ({n: m.n, v: Math.abs(m.v), t: sgn(m.v, eu0), c: this.shade(m.v, 1)})))}<h2>Lowest balance</h2>${bars(mu.slice(-10).reverse().map(m => ({n: m.n, v: Math.abs(m.v), t: sgn(m.v, eu0), c: this.shade(m.v, 1)})))}`
        : `<h2>Paid in and got back</h2><p class="note">Average per person and year, children included.</p>${legend([['Pays in', T.dark ? '#5b93f5' : '#1351c4'], ['Gets back', '#e0701f']])}<ul class="pair">${[...G].reverse().map(g => `<li><div><b>${esc(g.n)}</b><span>${sgn(g.v, eu0)}</span></div><i style="width:${paid(g) / mx * 100}%;background:${T.dark ? '#5b93f5' : '#1351c4'}"></i><i style="width:${g.got / mx * 100}%;background:#e0701f"></i><small>€${num(paid(g))} in, €${num(g.got)} back</small></li>`).join('')}</ul>`}
      <h2>What people get back</h2>${bars([...X.kinds].sort((p, q) => q[1] - p[1]).map(([n, v]) => ({n, v, t: eur(v), c: '#e0701f'})))}
      <h2>What people pay in</h2>${bars([...X.pays, ...(this.vat ? [['VAT (estimate)', tot(x => x.vat)]] : [])].sort((p, q) => q[1] - p[1]).map(([n, v]) => ({n, v, t: eur(v), c: T.dark ? '#5b93f5' : '#1351c4'})))}
      <h2>What this leaves out</h2><p class="note">Public health care and education are worth about €${num(Math.round(serv / 100) * 100)} per resident a year and would lift what people get back. Contributions paid by employers and taxes paid by companies would lift what is paid in. Pensions count as benefits here although people paid towards them earlier.</p><p class="note">The figures cover ${num(a.p)} people: every resident who lives in an ordinary household. About ${num(Math.round((sum(D.munis, m => m.pop) - a.p) / 1000) * 1000)} others, such as people living in institutions, are not in the statistics. Children stand with their household. These are averages of groups in one year. Most people get back as children and pensioners and pay in between.</p>
      ${src('Statistics Finland, income distribution 2025: current transfers paid (income taxes and social contributions) and received (pensions and benefits), by income tenth, age, main income source and municipality. Income tenths are formed from household income adjusted for household size. VAT estimate: Eurostat experimental statistics for Finland 2020, median VAT as a share of gross income.')}`;
    onSeg('nb', v => { this.nb = v; this.list(); }); if ($('#nv')) $('#nv').onchange = e => { this.vat = e.target.checked; this.list(); $('#nv').focus(); }; this.draw();
  },
  list() {
    const head = seg('pmode', [['age', 'Age'], ['act', 'Daily life'], ['map', 'Map'], ['net', 'Who pays'], ['born', 'Births'], ['roots', 'Roots']], this.mode, 'Group people').replace('"seg"', '"seg six"'), own = {net: 'netList', born: 'birthsList', roots: 'rootsList'}[this.mode];
    if (own) { this[own](head); onSeg('pmode', v => { this.mode = v; this.list(); }); return; }
    const N = D.nation, aa = N.actAge.filter(a => a[0] !== 'SSS'), pop = sum(D.munis, m => m.pop), A = k => sum(aa.filter(a => a[1] === k), a => a[2]), old = sum(N.age.filter(a => parseInt(a[1]) >= 65), a => a[2]), young = sum(N.age.filter(a => parseInt(a[1]) < 15), a => a[2]), dec = N.dec, Dk = Object.keys(dec).filter(k => k !== 'SS').sort((a, b) => a - b), dn = ['Lowest tenth', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', 'Highest tenth'], cons = N.cons.slice(1).sort((a, b) => b[1] - a[1]);
    const CN = s => { s = s.toLowerCase(); return s[0].toUpperCase() + s.slice(1); };
    panel.innerHTML = `<h1>${num(A('11') / 1e6, 1)} million workers carry a country of ${num(pop / 1e6, 2)} million</h1><p>Every figure stands for 1,000 people. Regroup them to see age, work and place.</p>${head}<div id="plg"></div>
    ${facts([['Aged 65 and over', pct(old / pop * 100), num(old)], ['Under 15', pct(young / pop * 100), num(young)], ['Unemployed', num(A('12')), pct(A('12') / (A('11') + A('12')) * 100) + ' of the labour force'], ['Pensioners', num(A('24+29')), pct(A('24+29') / pop * 100, 0) + ' of residents']])}
    <h2>What people do</h2>${bars(ACT.map(([k, n]) => ({n, v: A(k), t: num(A(k)), c: AC(k)})).sort((a, b) => b.v - a.v))}
    <h2>Household income by tenth</h2><p class="note">Average disposable cash income per household, 2025.</p>${bars(Dk.map((k, i) => ({n: dn[i], v: dec[k].kturaha, t: '€' + num(dec[k].kturaha)})))}
    <h2>What households spend on</h2><p class="note">Consumption inside Finland, 2025: ${eur(N.cons[0][1])}.</p>${bars(cons.map(([n, v]) => ({n: CN(n), v, t: eur(v)})))}
    <h2>Population by age and sex</h2><div class="pyr" id="pyr"></div>${src('Unemployed people are counted from registers at the end of 2025, so the rate is higher than in the labour force survey. Statistics Finland: main type of activity by age, population structure, income distribution, household consumption, 2025.')}`;
    const g = {}; N.age.forEach(([s, a, v]) => (g[a] ||= [0, 0])[s === '1' ? 0 : 1] += v); const ks = Object.keys(g).sort((a, b) => parseInt(b) - parseInt(a)), mx = Math.max(...Object.values(g).flat());
    $('#pyr').innerHTML = '<div><b>Men</b><span></span><b>Women</b></div>' + ks.map(k => `<div title="${k}: ${num(g[k][0])} men, ${num(g[k][1])} women"><i style="width:${g[k][0] / mx * 100}%"></i><span>${k.replace(/-$/, '+').replace('-', '–')}</span><i style="width:${g[k][1] / mx * 100}%"></i></div>`).join('');
    const upd = () => { $('#plg').innerHTML = this.mode === 'map' ? legend([['Under 15', '#d99a00'], ['15 to 64', T.dark ? '#3f78dd' : '#1351c4'], ['65 and over', '#7b4fd1']]) : legend(ACT.map(([k, n]) => [n, AC(k)])); this.draw(); };
    onSeg('pmode', v => { this.mode = v; ['net', 'born', 'roots'].includes(v) ? this.list() : upd(); }); upd();
  }
};
Object.assign(people, popViews);
