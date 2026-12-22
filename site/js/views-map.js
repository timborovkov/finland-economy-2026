// Views that live on the map: places, production, companies.
import {THREE, D, SECT, SCOL, T, scene, field, setLabels, setPicks, setHome, setFrame, view, fly, Towers, map, relax, LAND, dirty, dispose, onTheme} from './core.js';
import {num, eur, pct, sgn, esc, sum, panel, $, bars, facts, seg, pick, onSeg, onPick, onBars, legend, stack, src, lines} from './ui.js';
export const MAPHOME = [[4, 0, 3], [-.12, 1, .86], 178];
const LET = {A: 'Farming & forestry', B: 'Mining', C: 'Manufacturing', D: 'Energy', E: 'Water & waste', F: 'Construction', G: 'Shops & wholesale', H: 'Transport & storage', I: 'Hotels & restaurants', J: 'Information & communication', K: 'Finance & insurance', L: 'Real estate', M: 'Professional services', N: 'Administrative services', O: 'Public administration', P: 'Education', Q: 'Health & social care', R: 'Arts & recreation', S: 'Other services', T: 'Household employers'};
let tw; const stackT = () => tw ||= (() => { const t = new Towers(2700, 'round'); scene.add(t.mesh); return t; })();
export const showMap = on => { map.group.visible = on; if (!on) map.mark(null); };
const back = '<button class="back" id="back">Back</button>';
const reg = id => D.nation.regions.find(r => r.id === id);
const norm = f => { const v = D.munis.map(f).filter(x => x != null).sort((a, b) => a - b), lo = v[Math.floor(v.length * .03)], hi = v[Math.floor(v.length * .97)]; return {k: m => (f(m) - lo) / (hi - lo), lo, hi}; };

// ================= PLACES
const HEI = {jobs: ['Jobs', m => m.jobs, v => num(v), 'people working in the municipality, 2024'], pop: ['Population', m => m.pop, v => num(v), 'residents, end of 2025'], tov: ['Business turnover', m => m.tov / 1000, eur, 'turnover of enterprise establishments, 2024'], est: ['Business sites', m => m.est, v => num(v), 'establishments of enterprises, 2024']};
const TIN = {inc: ['Median income', m => m.inc, v => '€' + num(v), 'personal disposable income a year, 2025'], er: ['Employment rate', m => m.er, pct, 'ages 18–64, end of 2025'], ur: ['Unemployment rate', m => m.ur, pct, 'ages 18–64, end of 2025'], old: ['Aged 65 and over', m => m.old, pct, 'share of residents, 2025'], edu: ['Higher education', m => m.edu, pct, 'share of over-15s with a tertiary degree'], fl: ['Foreign-language speakers', m => m.fl, pct, 'share of residents, 2025'], gr: ['Population growth', m => m.gr, v => sgn(v, pct), 'change during 2025'], wss: ['Jobs per resident worker', m => m.wss, pct, 'workplace self-sufficiency, 2024']};
export const places = {
  h: 'jobs', c: 'inc', sel: null,
  enter() { showMap(true); field('sea'); setHome(...MAPHOME); this.draw(); this.list(); },
  leave() { stackT().set([]); map.tint(null); map.mark(null); },
  draw() {
    const [, f, fm] = HEI[this.h], mx = Math.max(...D.munis.map(f)), K = 36 / mx, items = [];
    for (const m of D.munis) {
      if (this.h === 'jobs') { let y = LAND; const t = sum(m.js); m.js.forEach((v, i) => { if (!v) return; const h = v * K; items.push({x: m.x, z: -m.y, y, h, r: .55, c: SCOL[i], m, s: i, v}); y += h; }); }
      else items.push({x: m.x, z: -m.y, y: LAND, h: f(m) * K, r: .55, c: T.tower, m});
    }
    stackT().set(items);
    const [, tf] = TIN[this.c], n = norm(tf); map.tint(n.k);
    const top = [...D.munis].sort((a, b) => f(b) - f(a));
    setLabels(top.slice(0, 45).map((m, i) => ({x: m.x, y: LAND + f(m) * K, z: -m.y, t: m.n, s: fm(f(m)), p: 100 - i})));
    const mt = m => { const [tn, tf2, tfm] = TIN[this.c]; return `<b>${esc(m.n)}</b>${HEI[this.h][0]} ${fm(f(m))}<br>${tn} ${tfm(tf2(m))}`; };
    setPicks([{obj: stackT().mesh, tip: h => { const t = stackT().items[h.instanceId]; return t && mt(t.m) + (t.s != null ? `<br>${SECT[t.s]} ${num(t.v)}` : ''); }, click: h => this.show(stackT().items[h.instanceId]?.m)}, {obj: map.land, tip: h => mt(map.pick(h)), click: h => this.show(map.pick(h))}]);
    const tn = TIN[this.c]; const k = $('#tkey'); if (k) k.innerHTML = `<i style="background:linear-gradient(90deg,${T.land0},${T.land1})"></i><span>${tn[2](n.lo)}</span><span>${tn[2](n.hi)} and over</span>`;
  },
  list() {
    const g = D.nation.gdp, L = a => a.at(-1), big = [...D.munis].sort((a, b) => b.jobs - a.jobs), tj = sum(D.munis, m => m.jobs), n = big.slice(0, 5);
    panel.innerHTML = `<h1>Five cities hold ${Math.round(sum(n, m => m.jobs) / tj * 100)}% of Finland’s jobs</h1>
    <p>Each tower is one of ${D.munis.length} municipalities. ${esc(n.map(m => m.n).slice(0, 4).join(', '))} and ${esc(n[4].n)} rise above a country where the median municipality has ${num(big[Math.floor(big.length / 2)].jobs)} jobs.</p>
    ${facts([['Gross domestic product', eur(L(g.B1GMH)), '2025, preliminary'], ['People', num(sum(D.munis, m => m.pop)), 'end of 2025'], ['Exports', eur(L(g.P6K)), 'goods and services'], ['Imports', eur(L(g.P7R)), 'goods and services']])}
    <div class="ctl">${pick('hsel', Object.entries(HEI).map(([k, v]) => [k, v[0]]), this.h, 'Tower height')}${pick('csel', Object.entries(TIN).map(([k, v]) => [k, v[0]]), this.c, 'Land shade')}</div>
    <p class="note" id="hnote"></p><div class="ramp" id="tkey"></div><div id="leg"></div>
    <label class="find"><span>Find a municipality</span><input id="mfind" type="search" autocomplete="off" placeholder="Oulu, Naantali, Utsjoki"></label><div id="mlist"></div>${src('Statistics Finland: population structure, employment, income distribution, regional entrepreneurial activity. Boundaries 2025.')}`;
    const upd = () => { $('#hnote').textContent = `Height: ${HEI[this.h][3]}. Shade: ${TIN[this.c][3]}.`; $('#leg').innerHTML = this.h === 'jobs' ? legend(SECT.map((s, i) => [s, SCOL[i], pct(sum(D.munis, m => m.js[i]) / tj * 100, 0)])) : ''; this.draw(); rows(); };
    const rows = () => { const q = $('#mfind').value.trim().toLowerCase(), [, f, fm] = HEI[this.h]; const r = D.munis.filter(m => !q || [m.n, m.fi, m.sv].some(s => s.toLowerCase().includes(q))).sort((a, b) => f(b) - f(a)); $('#mlist').innerHTML = r.length ? bars(r.slice(0, q ? 30 : 15).map(m => ({n: m.n, v: f(m), t: fm(f(m)), id: m.id, c: T.dark ? '#8fb0ea' : T.tower})), {id: 'mb', max: Math.max(...D.munis.map(f))}) : '<p class="note">No municipality matches. Try the Finnish or Swedish name.</p>'; onBars('mb', id => this.show(D.munis.find(m => m.id === id))); };
    onPick('hsel', v => { this.h = v; upd(); }); onPick('csel', v => { this.c = v; upd(); }); $('#mfind').oninput = rows; upd();
  },
  show(m) {
    if (!m) return; map.mark([m.id]); fly([m.x, 2, -m.y], [-.12, .8, .9], 62);
    const t = sum(m.js), ys = Object.keys(m.pt), co = (D.companies || []).filter(c => c.hq === m.n || c.hq === m.fi).sort((a, b) => b.rev - a.rev), r = reg(m.r), let1 = Object.entries(m.jl).sort((a, b) => b[1] - a[1]);
    panel.innerHTML = `${back}<h1>${esc(m.n)}</h1><p>${m.sv !== m.fi ? esc(m.fi + ' / ' + m.sv) + ', ' : ''}${esc(r.n)}. ${num(m.km2)} km², ${num(m.pop / m.km2, m.pop / m.km2 < 10 ? 1 : 0)} residents per km².</p>
    ${facts([['Residents', num(m.pop), sgn(m.gr, pct) + ' in 2025'], ['Jobs', num(m.jobs), num(m.wss) + ' per 100 resident workers'], ['Median income', '€' + num(m.inc), 'disposable, per adult'], ['Business turnover', eur(m.tov / 1000), num(m.est) + ' sites'], ['Employment rate', pct(m.er), 'ages 18–64'], ['Unemployment', pct(m.ur), 'ages 18–64'], ['Aged 65 and over', pct(m.old), 'under 15: ' + pct(m.young)], ['Higher education', pct(m.edu), 'of over-15s'], ['Foreign-language', pct(m.fl), 'Swedish: ' + pct(m.svp)], ['At risk of poverty', pct(m.pov), 'Gini ' + num(m.gini, 1)]])}
    <h2>Jobs by sector</h2>${stack(m.js.map((v, i) => ({n: SECT[i], v, t: num(v), c: SCOL[i]})), t)}${bars(let1.map(([k, v]) => ({n: LET[k] || k, v, t: num(v), c: SCOL['ABCDEFGHIJKLMNOPQRST'.includes(k) ? {A: 0, B: 1, C: 1, D: 2, E: 2, F: 3, G: 4, H: 4, I: 4, J: 5, K: 5, L: 6, M: 6, N: 6}[k] ?? 7 : 7]})))}
    <h2>Population since ${ys[0]}</h2>${lines(ys, [{n: 'Residents', c: 'var(--mark)', v: Object.values(m.pt)}], v => num(v))}
    ${co.length ? `<h2>Large companies based here</h2>${bars(co.slice(0, 12).map(c => ({n: c.n, v: c.rev, t: eur(c.rev), c: SCOL[c.g]})))}` : ''}${src('Statistics Finland, latest year available for each figure (2024 or 2025).')}`;
    $('#back').onclick = () => { map.mark(null); setHome(...MAPHOME); this.list(); }; panel.parentNode.scrollTop = 0;
  }
};

// ================= PRODUCTION
const indCol = i => SCOL[i.g];
export const production = {
  mode: 'total', ind: null,
  enter() { showMap(true); field('sea'); setHome(...MAPHOME); this.list(); },
  leave() { stackT().set([]); map.tint(null); map.mark(null); },
  draw() {
    const R = D.nation.regions, per = this.mode === 'cap', f = r => per ? r.cap : r.va2024, mx = Math.max(...R.map(f)), K = (per ? 16 : 36) / mx, items = [];
    for (const r of R) { let y = LAND; r.g.forEach((v, i) => { const h = v / r.va2024 * f(r) * K; if (h <= 0) return; items.push({x: r.x, z: -r.y, y, h, r: 1.7, c: SCOL[i], reg: r, s: i, v}); y += h; }); }
    stackT().set(items); const caps = R.map(r => r.cap), lo = Math.min(...caps), hi = Math.max(...caps), by = Object.fromEntries(R.map(r => [r.id, r]));
    map.tint(m => (by[m.r].cap - lo) / (hi - lo));
    setLabels(R.map(r => ({x: r.x, y: LAND + f(r) * K, z: -r.y, t: r.n, s: per ? '€' + num(r.cap) + ' per person' : eur(r.va2024), p: r.va2024})));
    const tip = r => `<b>${esc(r.n)}</b>Value added ${eur(r.va2024)}<br>GDP per person €${num(r.cap)}`;
    setPicks([{obj: stackT().mesh, tip: h => { const t = stackT().items[h.instanceId]; return t && tip(t.reg) + `<br>${SECT[t.s]} ${eur(t.v)}`; }, click: h => this.region(stackT().items[h.instanceId].reg)}, {obj: map.land, tip: h => tip(by[map.pick(h).r]), click: h => this.region(by[map.pick(h).r])}]);
  },
  list() {
    const io = D.io, R = D.nation.regions, tot = sum(io.va), gs = SECT.map((s, i) => [s, sum(io.ind, (d, _) => 0)]); io.ind.forEach((d, i) => gs[d.g][1] += io.va[i]);
    const e = D.nation.elec, L = a => a.at(-1) || 0, prod = e['1'].at(-1), el = [['Nuclear', '1.4'], ['Wind', '1.2'], ['Hydro', '1.1'], ['Wood fuels', '1.9'], ['Solar', '1.3']].map(([n, k]) => [n, L(e[k])]); el.push(['Fossil, peat & other', prod - sum(el, x => x[1])]);
    panel.innerHTML = `<h1>${esc(R[0].n)} makes ${Math.round(R[0].va2024 / sum(R, r => r.va2024) * 100)}% of everything Finland produces</h1>
    <p>Towers show value added in each of the ${R.length} regions, split into eight sectors. Darker land means higher GDP per person.</p>
    ${seg('pm', [['total', 'Total output'], ['cap', 'Per person']], this.mode, 'Tower height')}
    ${legend(gs.map(([n, v], i) => [n, SCOL[i], eur(v)]))}
    <h2>All ${io.ind.length} industries</h2><p class="note">Value added in 2024. Choose one to see which municipalities employ it.</p>
    <div class="long">${bars(io.ind.map((d, i) => ({n: d.n, v: io.va[i], t: eur(io.va[i]), c: indCol(d), id: i})).sort((a, b) => b.v - a.v), {id: 'il'})}</div>
    <h2>Where the electricity comes from</h2><p class="note">${num(prod / 1000, 1)} TWh generated in 2025, plus ${num(e['2'].at(-1) / 1000, 1)} TWh net imports.</p>
    ${bars(el.map(([n, v]) => ({n, v, t: pct(v / prod * 100, 0), c: n.startsWith('Fossil') ? '#8a93a3' : SCOL[2]})))}
    ${lines(D.nation.years, [{n: 'Nuclear', c: SCOL[6], v: e['1.4'].map(v => v / 1000)}, {n: 'Wind', c: SCOL[3], v: e['1.2'].map(v => (v || 0) / 1000)}], v => num(v, 1) + ' TWh')}
    ${src('Statistics Finland: regional accounts 2024, input-output tables 2024, energy supply 2025.')}`;
    onSeg('pm', v => { this.mode = v; this.draw(); }); onBars('il', i => this.industry(+i)); this.draw();
  },
  region(r) {
    const m = D.munis.filter(x => x.r === r.id); map.mark(m.map(x => x.id)); fly([r.x, 3, -r.y], [-.12, .8, .9], 95); const N = {A: 'Farming & forestry', ...{}};
    const lab = {A: ['Farming & forestry', 0], B: ['Mining', 1], C10TC12: ['Food & drink', 1], C13TC15: ['Textiles', 1], C16: ['Sawmills & wood', 1], C17_C18: ['Paper & printing', 1], C19TC22: ['Chemicals & refining', 1], C23: ['Glass, cement & stone', 1], C24_C25: ['Metals', 1], C26_C27: ['Electronics & electrical', 1], C28: ['Machinery', 1], C29_C30: ['Vehicles & ships', 1], C31TC33: ['Other manufacturing', 1], D_E: ['Energy, water & waste', 2], F: ['Construction', 3], G: ['Shops & wholesale', 4], H: ['Transport & storage', 4], I: ['Hotels & restaurants', 4], J: ['Information & communication', 5], K: ['Finance & insurance', 5], L681_L68209_L683: ['Real estate', 6], L68201_L68202: ['Housing', 6], M: ['Professional services', 6], N: ['Administrative services', 6], O: ['Public administration', 7], P: ['Education', 7], Q: ['Health & social care', 7], R_S: ['Culture & other services', 7]};
    const mig = D.nation.mig.filter(x => x[1] === r.id), out = D.nation.mig.filter(x => x[0] === r.id);
    panel.innerHTML = `${back}<h1>${esc(r.n)}</h1><p>${m.length} municipalities around ${esc(r.cap_n)}, ${num(sum(m, x => x.pop))} residents.</p>
    ${facts([['Value added', eur(r.va2024), '2024'], ['GDP per person', '€' + num(r.cap), num(r.eu) + '% of the EU average (PPS)'], ['Jobs', num(sum(m, x => x.jobs)), '2024'], ['Net domestic migration', sgn(sum(mig, x => x[2]) - sum(out, x => x[2]), v => num(v)), '2025']])}
    <h2>What it produces</h2>${bars(Object.entries(lab).filter(([k]) => r.d[k] > 0).map(([k, [n, g]]) => ({n, v: r.d[k], t: eur(r.d[k]), c: SCOL[g]})).sort((a, b) => b.v - a.v))}
    <h2>GDP since 2000</h2>${lines(D.nation.years, [{n: 'GDP', c: 'var(--mark)', v: r.ts}], eur)}
    <h2>Municipalities</h2>${bars(m.map(x => ({n: x.n, v: x.jobs, t: num(x.jobs) + ' jobs'})).sort((a, b) => b.v - a.v).slice(0, 15))}${src('Statistics Finland: regional accounts, migration.')}`;
    $('#back').onclick = () => { map.mark(null); setHome(...MAPHOME); this.list(); }; panel.parentNode.scrollTop = 0;
  },
  industry(i) {
    const io = D.io, d = io.ind[i], mj = io.mj[d.c], at = []; for (let k = 0; k < mj.length; k += 2) at.push([D.munis[mj[k]], mj[k + 1]]); at.sort((a, b) => b[1] - a[1]);
    const mx = at[0]?.[1] || 1, tj = sum(at, a => a[1]), K = 30 / mx; map.mark(null); map.tint(null);
    stackT().set(at.map(([m, v]) => ({x: m.x, z: -m.y, y: LAND, h: v * K, r: .6, c: indCol(d), m, v})));
    setLabels(at.slice(0, 40).map(([m, v], k) => ({x: m.x, y: LAND + v * K, z: -m.y, t: m.n, s: num(v), p: 100 - k})));
    setPicks([{obj: stackT().mesh, tip: h => { const t = stackT().items[h.instanceId]; return t && `<b>${esc(t.m.n)}</b>${num(t.v)} jobs in ${esc(d.n.toLowerCase())}`; }}]);
    const n = io.ind.length, sup = io.ind.map((x, k) => [x, io.Z[k][i]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), buy = io.ind.map((x, k) => [x, io.Z[i][k]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    const fin = [['Exports', io.exp[i]], ['Households', io.hh[i]], ['Government', io.gov[i]], ['Investment', io.inv[i]], ['Other Finnish industries', sum(io.Z[i])]].filter(x => x[1] > .5).sort((a, b) => b[1] - a[1]);
    panel.innerHTML = `${back}<h1>${esc(d.n)}</h1><p class="note">${esc(d.full)}</p>
    ${facts([['Output', eur(io.x[i]), '2024'], ['Value added', eur(io.va[i]), pct(io.va[i] / io.x[i] * 100, 0) + ' of output'], ['Employment', num(io.e[i] * 1000), 'people'], ['Imported inputs', eur(io.imp[i]), pct(io.imp[i] / io.x[i] * 100, 0) + ' of output'], ['Wages', eur(io.w[i]), 'incl. social contributions'], ['Exports', eur(io.exp[i]), pct(io.exp[i] / io.x[i] * 100, 0) + ' of output']])}
    <h2>Who buys it</h2>${bars(fin.map(([n, v]) => ({n, v, t: eur(v), c: indCol(d)})))}
    <h2>Largest Finnish suppliers</h2>${bars(sup.slice(0, 8).map(([x, v]) => ({n: x.n, v, t: eur(v), c: indCol(x)})))}
    ${buy.length ? `<h2>Largest Finnish customers</h2>${bars(buy.slice(0, 8).map(([x, v]) => ({n: x.n, v, t: eur(v), c: indCol(x)})))}` : ''}
    <h2>Where the jobs are</h2>${bars(at.slice(0, 12).map(([m, v]) => ({n: m.n, v, t: num(v) + ' (' + pct(v / tj * 100, 0) + ')', c: indCol(d)})))}${src('Statistics Finland: input-output tables 2024; workplaces by municipality 2024.')}`;
    $('#back').onclick = () => { setHome(...MAPHOME); this.list(); }; setHome(...MAPHOME); panel.parentNode.scrollTop = 0;
  }
};

// ================= COMPANIES AND SITES
const TYPE = {'pulp & paper': 1, 'steel & metals': 1, 'refinery & chemicals': 1, mine: 0, nuclear: 2, power: 2, shipyard: 1, 'data centre': 5, port: 4, airport: 4, 'machinery & electronics': 1, food: 1};
const OWN = {listed: 'Listed companies', foreign: 'Foreign parent', 'family/private': 'Private & other', state: 'State', municipal: 'Cities & towns', cooperative: 'Cooperatives'};
const brief = n => n.replace(/ \(.*\)/, '').replace('Sandvik Mining and Construction', 'Sandvik').replace('UPM-Kymmene', 'UPM').replace('Osuuskauppa ', '').replace(' Osuuskauppa', '');
export const companies = {
  mode: 'co', by: 'ind', q: '',
  enter() { this.list(); },
  leave() { stackT().set([]); map.mark(null); showMap(false); if (this.g) { dispose(this.g); this.g = null; } },
  groups() { // [key, name, companies]; parts of a listed parent stay out of the sums
    const C = D.companies, by = {}; D.munis.forEach(m => { by[m.n] = m; by[m.fi] = m; }); const reg = Object.fromEntries(D.nation.regions.map(r => [r.id, r.n])), cap = ['Helsinki', 'Espoo', 'Vantaa'], cnt = {}; C.forEach(c => { const m = by[c.hq]; if (m) cnt[m.r] = (cnt[m.r] || 0) + 1; });
    const key = {ind: c => c.ind, own: c => OWN[c.own], hq: c => { if (cap.includes(c.hq)) return c.hq; const m = by[c.hq]; return !m || cnt[m.r] < 3 ? 'Other regions' : reg[m.r] === 'Uusimaa' ? 'Rest of Uusimaa' : reg[m.r]; }}[this.by], G = {};
    C.forEach(c => (G[key(c)] ||= []).push(c)); return Object.entries(G).map(([n, a]) => ({n, a, v: sum(a.filter(c => !c.part), c => c.rev), k: a.filter(c => !c.part).length, at: by[a[0].hq]})).sort((p, q) => q.v - p.v);
  },
  list() {
    const C = D.companies, S = D.sites, rev = sum(C, c => c.rev), ent = D.nation.ent, E = k => ent.find(e => e[0] === k), big = E('1000-'), all = E('SSS'), cap = C.filter(c => ['Helsinki', 'Espoo', 'Vantaa'].includes(c.hq));
    const seg1 = seg('cm', [['co', 'Companies'], ['site', 'Plants'], ['port', 'Ports'], ['air', 'Airports']], this.mode, 'What to show');
    let html = '';
    if (this.mode === 'co') { const G = this.groups(), tot = sum(G, g => g.v), h1 = {ind: () => `${G[0].n} takes the most revenue among large companies`, own: () => `Listed companies bring in ${pct(G.find(g => g.n === OWN.listed).v / tot * 100, 0)} of large-company revenue`, hq: () => `${cap.length} of ${C.length} large companies are run from three neighbouring cities`}[this.by]();
      html = `<h1>${h1}</h1><p>Every disc is a company, and its area is a year’s revenue, for most including sales abroad. Zoom in to see more names.</p>${seg1}
      ${seg('cb', [['ind', 'Industry'], ['own', 'Owner'], ['hq', 'Head office']], this.by, 'Group the companies')}
      ${legend([1, 2, 3, 4, 5, 6, 7].filter(g => C.some(c => c.g === g)).map(g => [SECT[g], SCOL[g]]))}<p class="note">Pale discs are parts of a larger group shown here and are left out of the totals.</p>
      <label class="find"><span>Find a company</span><input id="cfind" type="search" autocomplete="off" placeholder="Name, town or industry" value="${esc(this.q)}"></label>
      <div id="cgw"><h2>${{ind: 'By industry', own: 'By owner', hq: 'By head office'}[this.by]}</h2>${bars(G.map(g => ({n: g.n, v: g.v, t: `${eur(g.v)}, ${g.k} ${g.k === 1 ? 'company' : 'companies'}`, id: g.n})), {id: 'cg'})}
      ${this.by === 'own' ? '<p class="note">The state also holds large stakes in listed companies, including most of Fortum and Finnair.</p>' : ''}
      </div><h2 id="ch2">Largest by revenue</h2><div class="long" id="cwrap"></div>
      <h2>And ${num(all[1])} enterprises in all</h2><p class="note">Share of turnover inside Finland by number of staff, 2024. The ${big[1]} enterprises with 1,000 or more people take ${pct(big[2] / all[2] * 100, 0)}.</p>${bars(ent.filter(e => e[0] !== 'SSS').map(e => ({n: e[0].replace('-', '–').replace(/–$/, ' and over').replace('1000', '1,000') + ' staff', v: e[2], t: `${eur(e[2])}, ${num(e[1])} firms`})))}
      ${src('Company figures: mostly 2025, from stock listings, the Asiakastieto business register, company releases and Wikipedia, linked on each company. Not all were checked against annual reports, and the list is not complete. Banks and insurers are shown by income or premiums. Some figures cover the whole group and others only the Finnish company, as noted on each. Enterprise totals: Statistics Finland.')}`; }
    if (this.mode === 'site') html = `<h1>The heavy industry sits by water, wood and ore</h1><p>${S.length} major plants, mines and power stations. Choose one for details.</p>${seg1}${bars(S.map((s, i) => ({n: s.n, v: 1, t: s.t, id: i, c: SCOL[TYPE[s.t] ?? 1]})), {id: 'sl', max: 1}).replace('class="bars"', 'class="bars plain"')}${src('Plant facts from public pages, linked on each plant. Coordinates: © OpenStreetMap contributors, Wikipedia and Global Energy Monitor; some pins are approximate.')}`;
    if (this.mode === 'port') { const P = D.nation.ports, t = P[0]; html = `<h1>Finland trades by sea: ${num(t.t / 1e6)} million tonnes in 2025</h1><p>Each port’s tower is split into imports and exports. ${esc(P[1].n)}, the oil harbour by Porvoo, handles the most.</p>${seg1}${legend([['Exports', SCOL[5], num(t.e / 1e6, 1) + ' Mt'], ['Imports', SCOL[3], num(t.i / 1e6, 1) + ' Mt']])}${bars(P.slice(1, 26).map(p => ({n: p.n, v: p.t, t: num(p.t / 1e6, 1) + ' Mt', id: p.n})), {id: 'pl'})}<div id="cargo"></div>${src('Statistics Finland: foreign shipping traffic 2025.')}`; }
    if (this.mode === 'air') { const A = Object.entries(D.nation.air).filter(a => a[1].matkustajat), t = A.find(a => a[0] === 'Total')[1], a = A.filter(x => x[0] !== 'Total').sort((x, y) => y[1].matkustajat - x[1].matkustajat); html = `<h1>${pct(a[0][1].matkustajat / t.matkustajat * 100, 0)} of air passengers pass through Helsinki-Vantaa</h1><p>${num(t.matkustajat / 1e6, 1)} million passengers were counted at Finnish airports in 2025.</p>${seg1}${bars(a.map(([n, v]) => ({n, v: v.matkustajat, t: num(v.matkustajat)})))}${src('Statistics Finland: air transport 2025. Arrivals and departures; a domestic trip counts at both ends.')}`; }
    panel.innerHTML = html; onSeg('cm', v => { this.mode = v; this.list(); }); onSeg('cb', v => { this.by = v; this.list(); }); onBars('cg', n => this.group(n)); this.draw();
    if ($('#cfind')) { const rows = () => { this.q = $('#cfind').value; const r = C.filter(c => this.hit(c)); $('#ch2').textContent = this.q.trim() ? `${r.length} ${r.length === 1 ? 'match' : 'matches'}` : 'Largest by revenue'; $('#cwrap').innerHTML = r.length ? bars(r.map(c => ({n: c.n, v: c.rev, t: eur(c.rev), c: SCOL[c.g], id: c.n})), {id: 'cl', max: C[0].rev}) : '<p class="note">No company in this list matches.</p>'; onBars('cl', n => this.show(C.find(c => c.n === n))); $('#cgw').hidden = !!this.q.trim(); if (this.mode === 'co' && this.lab) { stackT().recolor(t => this.tone(t.o)); setLabels(this.names()); dirty(); } }; $('#cfind').oninput = rows; rows(); }
    onBars('sl', i => this.site(S[i])); onBars('pl', n => this.port(D.nation.ports.find(p => p.n === n)));
  },
  hit(c) { const q = this.q.trim().toLowerCase(); return !q || (c.n + ' ' + c.hq + ' ' + c.ind).toLowerCase().includes(q); },
  tone(c) { const base = new THREE.Color(T.dark ? '#22365f' : '#d3dbeb'), k = new THREE.Color(SCOL[c.g]); return '#' + (this.hit(c) ? c.part ? k.lerp(base, .58) : k : base.lerp(new THREE.Color(T.dark ? '#5b6d95' : '#c9d1de'), .6)).getHexString(); },
  coins() {
    const C = D.companies, G = this.groups(), R = c => .115 * Math.sqrt(c.rev / 10), v = view(), q = Math.max(.7, Math.min(1.9, v.h / v.w)), lab = [], pk = [], pts = [], pos = new Map(); this.g = new THREE.Group(); scene.add(this.g);
    // pack each group from its largest company outwards, then the groups around each other
    for (const g of G) { const put = []; for (const c of g.a) { const r = R(c) + .07; let best = null; if (!put.length) best = [0, 0]; else for (const p of put) for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, x = p.x + Math.cos(a) * (p.r + r), z = p.z + Math.sin(a) * (p.r + r), d = Math.hypot(x, z) + r * .5; if ((!best || d < best[2]) && !put.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r - .002)) best = [x, z, d]; } put.push({x: best[0], z: best[1], r, c}); }
      let cx = 0, cz = 0; for (let k = 0; k < 500; k++) { let f = put[0], fd = -1; for (const p of put) { const e = Math.hypot(p.x - cx, p.z - cz) + p.r; if (e > fd) { fd = e; f = p; } } cx += (f.x - cx) * .1 / (1 + k * .04); cz += (f.z - cz) * .1 / (1 + k * .04); } put.forEach(p => { p.x -= cx; p.z -= cz; }); g.put = put; g.r = Math.max(...put.map(p => Math.hypot(p.x, p.z) + p.r)) + .35; }
    // each group keeps room for its own name below it; the room depends on the final scale, so pack three times
    const small = v.w < 420, W = small ? 74 : 88, H = small ? 34 : 54; let u = .06;
    for (let pass = 0; pass < 3; pass++) {
      const done = [], w = W * u / 2, h = H * u, hit = (x, z, R0, o) => { const dx = Math.max(0, Math.abs(x - o.x) - w), dz = Math.max(0, Math.abs(z - (o.z + o.r + h / 2)) - h / 2); return dx * dx + dz * dz < R0 * R0; };
      const clash = (g, o) => Math.hypot(o.x - g.x, o.z - g.z) < o.r + g.r + .5 || hit(g.x, g.z, g.r, o) || hit(o.x, o.z, o.r, g) || (Math.abs(o.x - g.x) < 2 * w && Math.abs(o.z + o.r - g.z - g.r) < h);
      for (const g of G) { let best = null; if (!done.length) best = [0, 0]; else for (const p of done) for (const e of [0, .35, .7, 1]) for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2, d0 = p.r + g.r + .52 + e * h, x = p.x + Math.cos(a) * d0, z = p.z + Math.sin(a) * d0, d = Math.max(Math.abs(x) + g.r, (Math.abs(z + h / 2) + g.r + h / 2) / q) + .12 * Math.hypot(x, z / q); if ((!best || d < best[2]) && !done.some(o => clash({x, z, r: g.r}, o))) best = [x, z, d]; } g.x = best[0]; g.z = best[1]; done.push(g); }
      const X = Math.max(...G.map(g => g.x + g.r)) - Math.min(...G.map(g => g.x - g.r)), Z = Math.max(...G.map(g => g.z + g.r + h)) - Math.min(...G.map(g => g.z - g.r)); u = Math.max(X / (v.w - 40), Z * .92 / (v.h - 90)) * 1.05;
    }
    const mat = new THREE.MeshStandardMaterial({color: T.dark ? '#22365f' : '#ffffff', roughness: .8});
    for (const g of G) { const d = new THREE.Mesh(new THREE.CylinderGeometry(g.r, g.r + .12, .3, 72), mat); d.position.set(g.x, .15, g.z); d.receiveShadow = true; this.g.add(d); pk.push({obj: d, tip: () => `<b>${esc(g.n)}</b>${eur(g.v)}<br>${g.k} ${g.k === 1 ? 'company' : 'companies'}`, click: () => this.group(g.n)});
      if (!small || g.r / u > 24) lab.push({x: g.x, y: .3, z: g.z + g.r, t: g.n, s: small ? '' : eur(g.v), p: 1e6 + g.v, cls: 'stk rip', side: 'b'}); pts.push([g.x - g.r, 0, g.z], [g.x + g.r, 0, g.z], [g.x, 0, g.z - g.r], [g.x, 0, g.z + g.r]); g.put.forEach(p => pos.set(p.c, {x: g.x + p.x, z: g.z + p.z, r: p.r - .07, g})); }
    this.G = G; this.pos = pos; const items = C.map(c => { const p = pos.get(c), h = .25 + p.r * .3; lab.push({c, x: p.x, y: .3 + h, z: p.z, t: brief(c.n), p: c.rev, cls: 'on' + ((c.part ? T.dark : [4, 6].includes(c.g)) ? '' : ' dk'), side: 'c', fit: p.r}); return {x: p.x, z: p.z, y: .3, h, r: p.r, c: this.tone(c), o: c}; });
    setFrame(pts, [0, 1, .5], [innerWidth <= 700 ? 58 : 18, 20, innerWidth <= 700 ? 42 : 104, 20]); this.lab = lab; return {items, lab: this.names(), pk};
  },
  names() { return this.q.trim() ? this.lab.filter(l => l.c && this.hit(l.c)).map(l => ({...l, cls: '', side: '', fit: 0})) : this.lab; }, // a search names every match
  group(n) {
    const g = this.G.find(g => g.n === n), t = sum(this.G, x => x.v), own = this.by === 'own', cut = (f, h) => { const m = {}; g.a.filter(c => !c.part).forEach(c => m[f(c)] = (m[f(c)] || 0) + c.rev); const e = Object.entries(m).sort((a, b) => b[1] - a[1]); return e.length > 1 ? `<h2>${h}</h2>${bars(e.slice(0, 8).map(([k, v]) => ({n: k, v, t: eur(v)})))}` : ''; };
    fly([g.x, 0, g.z], [0, 1, .55], Math.max(9, g.r * 4.6));
    panel.innerHTML = `${back}<h1>${esc(g.n)}</h1>${facts([['Revenue', eur(g.v), pct(g.v / t * 100, 0) + ' of this list'], ['Companies', num(g.k), 'parts of groups left out']])}<h2>Companies</h2>${bars(g.a.map(c => ({n: c.n, v: c.rev, t: eur(c.rev), c: this.tone(c), id: c.n})), {id: 'gco'})}${own ? cut(c => c.ind, 'By industry') : cut(c => OWN[c.own], 'By owner')}${this.by === 'hq' ? cut(c => c.ind, 'By industry') : cut(c => c.hq, 'By head office')}${src('Mostly 2025. Sources are linked on each company.')}`;
    $('#back').onclick = () => this.list(); onBars('gco', k => this.show(D.companies.find(c => c.n === k), n)); panel.parentNode.scrollTop = 0;
  },
  draw() {
    if (this.g) { dispose(this.g); this.g = null; } const co = this.mode === 'co'; showMap(!co); field(co ? 'snow' : 'sea'); map.mark(null); map.tint(null); const tt = stackT(); let pk = []; let items = [], lab = [], tip = () => '', click;
    if (co) { const r = this.coins(); items = r.items; lab = r.lab; pk = r.pk; tip = t => `<b>${esc(t.o.n)}</b>${esc(t.o.ind)}, ${esc(t.o.hq)}<br>${t.o.ind === 'Finance & insurance' ? 'Income' : 'Revenue'} ${eur(t.o.rev)} (${t.o.y})${t.o.emp ? '<br>' + num(t.o.emp) + ' staff' : ''}${t.o.part ? '<br>Part of ' + esc(t.o.part) : ''}`; click = t => this.show(t.o); }
    if (this.mode === 'site') { const p = relax(D.sites.map(s => ({x: s.x, z: -s.y, r: .7, s})), .1); items = p.map(p => ({x: p.x, z: p.z, y: LAND, h: 3, r: .7, c: SCOL[TYPE[p.s.t] ?? 1], o: p.s})); lab = items.map((t, i) => ({x: t.x, y: LAND + 3, z: t.z, t: t.o.n, p: t.o.t === 'nuclear' ? 90 : 60 - i * .5})); tip = t => `<b>${esc(t.o.n)}</b>${esc(t.o.t)}${t.o.op ? '<br>' + esc(t.o.op) : ''}`; click = t => this.site(t.o); setHome(...MAPHOME); }
    if (this.mode === 'port') { const P = D.nation.ports.slice(1).filter(p => p.x != null), K = 26 / P[0].t; for (const p of P) { let y = .1; for (const [v, c, n] of [[p.i || 0, SCOL[3], 'Imports'], [p.e || 0, SCOL[5], 'Exports']]) { if (!v) continue; items.push({x: p.x, z: -p.y, y, h: v * K, r: .85, c, o: p, n, v}); y += v * K; } } lab = P.map(p => ({x: p.x, y: p.t * K, z: -p.y, t: p.n, s: num(p.t / 1e6, 1) + ' Mt', p: p.t})); tip = t => `<b>${esc(t.o.n)}</b>${t.n} ${num(t.v / 1e6, 2)} million tonnes`; click = t => this.port(t.o); setHome([2, 0, 18], [-.1, .9, .95], 140); }
    if (this.mode === 'air') { const A = D.airports.filter(a => D.nation.air[a.n]?.matkustajat), K = 30 / D.nation.air['Helsinki-Vantaa'].matkustajat; items = A.map(a => ({x: a.x, z: -a.y, y: LAND, h: Math.max(.08, D.nation.air[a.n].matkustajat * K), r: .9, c: SCOL[4], o: a})); lab = items.map(t => ({x: t.x, y: LAND + t.h, z: t.z, t: t.o.n, s: num(D.nation.air[t.o.n].matkustajat), p: t.h})); tip = t => `<b>${esc(t.o.n)}</b>${num(D.nation.air[t.o.n].matkustajat)} passengers<br>${num(D.nation.air[t.o.n].rahti || 0)} tonnes of freight`; setHome(...MAPHOME); }
    tt.set(items); setLabels(lab); setPicks([...pk, {obj: tt.mesh, tip: h => tt.items[h.instanceId] && tip(tt.items[h.instanceId]), click: click && (h => click(tt.items[h.instanceId]))}]);
  },
  link: u => /^https?:/.test(u || '') ? `<p class="src">Source: <a href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace('www.', ''))}</a></p>` : '',
  show(c, from) {
    const p = this.pos.get(c); fly([p.x, 0, p.z], [0, 1, .6], Math.max(7, p.r * 9));
    panel.innerHTML = `${back}<h1>${esc(c.n)}</h1><p>${esc(c.ind)}, head office in ${esc(c.hq)}.${c.own === 'listed' ? ' Listed on the stock exchange.' : c.own === 'cooperative' ? ' Owned by cooperatives or their members.' : c.own === 'state' ? ' Majority-owned by the state.' : c.own === 'municipal' ? ' Owned by cities or towns.' : c.own === 'foreign' ? ' Has a foreign parent or main owner.' : ''}${c.part ? ` Part of ${esc(c.part)}.` : ''}</p>
    ${facts([[c.ind === 'Finance & insurance' ? 'Income' : 'Revenue', eur(c.rev), String(c.y)], ['Rank in this list', '#' + (D.companies.indexOf(c) + 1), 'of ' + D.companies.length], ['Staff', c.emp ? num(c.emp) : 'Not stated', c.emp ? 'as given by the source' : '']])}
    ${c.note ? `<p class="note">${esc(c.note)}</p>` : ''}<h2>Same industry</h2>${bars(D.companies.filter(x => x.ind === c.ind).slice(0, 12).map(x => ({n: x.n, v: x.rev, t: eur(x.rev), c: this.tone(x), id: x.n})), {id: 'si'})}${this.link(c.src)}`;
    onBars('si', k => this.show(D.companies.find(x => x.n === k), from)); $('#back').onclick = () => from ? this.group(from) : this.list(); panel.parentNode.scrollTop = 0;
  },
  site(s) { fly([s.x, 1, -s.y], [-.1, .8, .9], 50); panel.innerHTML = `${back}<h1>${esc(s.n)}</h1><p>${esc(s.t[0].toUpperCase() + s.t.slice(1))}${s.op ? ', run by ' + esc(s.op) : ''}.</p><p>${esc(s.note || '')}</p>${this.link(s.src)}`; $('#back').onclick = () => this.list(); panel.parentNode.scrollTop = 0; },
  port(p) { if (p.x != null) fly([p.x, 3, -p.y], [-.1, .7, .95], 55); panel.innerHTML = `${back}<h1>Port of ${esc(p.n)}</h1>${facts([['Imports', num((p.i || 0) / 1e6, 2) + ' Mt'], ['Exports', num((p.e || 0) / 1e6, 2) + ' Mt']])}<h2>Cargo</h2>${bars(Object.entries(p.c).sort((a, b) => b[1] - a[1]).map(([n, v]) => ({n, v, t: num(v / 1000) + ' kt'})))}${src('Statistics Finland, 2025.')}`; $('#back').onclick = () => this.list(); panel.parentNode.scrollTop = 0; }
};
