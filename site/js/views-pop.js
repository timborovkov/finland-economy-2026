// Two parts of the People view: births and ageing, and languages and origins. Mixed into `people`.
import {THREE, D, T, scene, field, setHome, setFrame, view, Towers, map, relax, LAND} from './core.js';
import {num, eur, pct, sgn, esc, sum, panel, $, bars, facts, seg, onSeg, legend, src, lines} from './ui.js';
import {showMap, MAPHOME} from './views-map.js';
const BLUE = () => T.dark ? '#5b93f5' : '#1351c4', STAGES = () => [['Under 20', T.dark ? '#f0bd3e' : '#d99a00'], ['20 to 64', BLUE()], ['65 and over', T.dark ? '#b08cf5' : '#7b4fd1']];
const BOOM = () => T.dark ? '#ff5a4d' : '#d92c20';
const lr = (vals, tot) => { const s = sum(vals), q = vals.map(v => v / s * tot), f = q.map(Math.floor); let r = tot - sum(f); q.map((v, i) => [v - f[i], i]).sort((a, b) => b[0] - a[0]).slice(0, r).forEach(([, i]) => f[i]++); return f; };
const ages = i => i === 17 ? '85 and over' : `${i * 5}–${i * 5 + 4}`, old = r => sum(r.slice(13)), work = r => sum(r.slice(4, 13)), mil = v => num(v / 1e6, 2) + ' million';
const FERT = [[1.1, '#c4520c', 'Under 1.1'], [1.4, '#ee9a55', '1.1 to 1.4'], [1.8, '#5f90ea', '1.4 to 1.8'], [99, '#1351c4', '1.8 and over']], fert = v => FERT.find(f => v < f[0])[1];
const EU = ['810', '233', '804', '890', '792', '643', '752', '642', '616', '276', '826', '428', '380', '100', '348', '724'], AF = ['706', '566', '180', '504', '231', '288', '404'], AM = ['840'];
const CONT = () => ({EUR: ['Europe', '#12a3b0'], AAS: ['Asia', '#ee7a2c'], AFR: ['Africa', T.dark ? '#b08cf5' : '#7b4fd1'], AME: ['Americas & Oceania', '#2f9e5a'], X: ['Unknown', '#8a94a8']}), contOf = k => EU.includes(k) ? 'EUR' : AF.includes(k) ? 'AFR' : AM.includes(k) ? 'AME' : 'AAS';
const short = n => ({'Former Soviet Union': 'Former USSR', 'Democratic Republic of the Congo': 'DR Congo'})[n] || n;

// Place circles around the largest one, each with room for its name below it.
function pack(G, small) {
  const v = view(), q = Math.max(.75, Math.min(1.9, v.h / v.w)), W = small ? 44 : 92, H = small ? 15 : 54; let u = .08;
  for (let pass = 0; pass < 3; pass++) {
    const done = [], w = W * u / 2, h = H * u, hit = (x, z, r, o) => { const dx = Math.max(0, Math.abs(x - o.x) - w), dz = Math.max(0, Math.abs(z - (o.z + o.r + h / 2)) - h / 2); return dx * dx + dz * dz < r * r; };
    const clash = (g, o) => Math.hypot(o.x - g.x, o.z - g.z) < o.r + g.r + .5 || hit(g.x, g.z, g.r, o) || hit(o.x, o.z, o.r, g) || (Math.abs(o.x - g.x) < 2 * w && Math.abs(o.z + o.r - g.z - g.r) < h);
    for (const g of G) { let best = null; if (!done.length) best = [0, 0]; else for (const p of done) for (const e of [0, .35, .7, 1]) for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2, d0 = p.r + g.r + .52 + e * h, x = p.x + Math.cos(a) * d0, z = p.z + Math.sin(a) * d0, d = Math.max(Math.abs(x) + Math.max(g.r, w), (Math.abs(z + h / 2) + g.r + h / 2) / q) + .12 * Math.hypot(x, z / q); if ((!best || d < best[2]) && !done.some(o => clash({x, z, r: g.r}, o))) best = [x, z, d]; } g.x = best[0]; g.z = best[1]; done.push(g); }
    const X = Math.max(...G.map(g => g.x + Math.max(g.r, w))) - Math.min(...G.map(g => g.x - Math.max(g.r, w))), Z = Math.max(...G.map(g => g.z + g.r + h)) - Math.min(...G.map(g => g.z - g.r)); u = Math.max(X / (v.w - 40), Z * .9 / (v.h - 90)) * 1.04;
  }
  return u;
}
export const popViews = {
  bv: 'land', bz: 'proj', rk: 'lang',
  // ---------- births and ageing
  birthsList(head) {
    const P = D.nation.pop, L = P.age, now = L.at(-1), a = P.proj.at(-1), b = P.zero.at(-1), last = k => P[k].at(-1), low = Math.min(...P.tfr), reg = D.nation.regions.map(r => ({n: r.n, v: P.reg[r.id][1], o: P.reg[r.id][0]})).sort((x, y) => y.v - x.v), cap = r => num(old(r) / work(r) * 100, 0);
    const mu = D.munis.filter(m => m.pop > 10000).map(m => ({n: m.n, v: P.mun[m.id][0]})).sort((x, y) => y.v - x.v), mapped = this.bv === 'map';
    panel.innerHTML = `<h1>Finland has ${num(last('tfr'), 1)} children per woman; about 2.1 would keep the population level</h1>
    <p>${mapped ? 'Every figure stands for 1,000 people, coloured by the number of children women have in their municipality.' : 'Time runs from 1950 at the back to 2045 at the front, and age from left to right. Follow the red baby boom as it grows old, with fewer children behind it.'}</p>${head}
    ${seg('bv', [['land', 'Ages over time'], ['map', 'Map']], this.bv, 'What to show')}
    ${mapped ? legend(FERT.map(f => [f[2], f[1]])) : `${legend([...STAGES(), ['Baby boom, born around 1947', BOOM()]])}${seg('bz', [['proj', 'With migration'], ['zero', 'Without']], this.bz, 'Projection after 2025')}`}
    ${facts([['Children per woman', num(last('tfr'), 2), `1.87 in 2010, record low ${num(low, 2)} in ${1900 + P.tfr.indexOf(low)}`], ['First-time mothers', num(P.first[1], 1) + ' years', `${num(P.first[0], 1)} in 1990`], ['Births', num(last('born')), 'in 2025'], ['Deaths', num(last('died')), 'in 2025'], ['Net immigration', sgn(last('imm') - last('emi'), num), 'in 2025'], ['Population change', sgn(last('pop') - P.pop.at(-2), num), 'in 2025']])}
    <h2>What migration changes by 2045</h2><p class="note">More people have died than been born every year since 2016. Immigration is why the population still grows.</p>${bars([['Today', now, BLUE()], ['2045, official projection', a, BLUE()], ['2045, no migration', b, '#e0701f']].map(([n, r, c]) => ({n, v: sum(r), t: mil(sum(r)), c})))}
    <h2>People aged 65 and over per 100 of working age</h2><p class="note">Working age here is 20 to 64. This is what pushes up the cost of pensions and care.</p>${bars([['1970', L[20]], ['Today', now], ['2045, official projection', a], ['2045, no migration', b]].map(([n, r]) => ({n, v: old(r) / work(r), t: cap(r), c: STAGES()[2][1]})))}
    <h2>Children per woman since 1900</h2>${lines(P.tfr.map((_, i) => 1900 + i), [{n: 'Children per woman', c: BLUE(), v: P.tfr}], v => num(v, 2))}
    <h2>Births and deaths since 1950</h2>${lines(P.born.map((_, i) => 1950 + i), [{n: 'Births', c: BLUE(), v: P.born}, {n: 'Deaths', c: '#e0701f', v: P.died}], v => num(Math.round(v)))}
    <h2>By education</h2><p class="note">Children per woman in 2025, women born in Finland. In brackets, 2010.</p>${bars(P.edu.map(([n, o, v]) => ({n, v, t: `${num(v, 2)} (${num(o, 2)})`})))}
    <h2>By background</h2><p class="note">Women with a foreign background had clearly more children in 1990. The gap has nearly closed.</p>${bars([['Finnish background', 1], ['Foreign background', 2]].map(([n, i]) => ({n, v: P.bo[2][i], t: `${num(P.bo[2][i], 2)} (${num(P.bo[0][i], 2)} in 1990)`})))}
    <h2>By region</h2>${bars(reg.map(r => ({n: r.n, v: r.v, t: `${num(r.v, 2)} (${num(r.o, 2)} in 2010)`})))}
    ${mapped ? `<h2>Towns with the most children per woman</h2><p class="note">Municipalities with over 10,000 people, average of 2022 to 2025.</p>${bars(mu.slice(0, 8).map(m => ({...m, t: num(m.v, 2), c: fert(m.v)})))}<h2>And the fewest</h2>${bars(mu.slice(-8).reverse().map(m => ({...m, t: num(m.v, 2), c: fert(m.v)})))}` : ''}
    ${src('Statistics Finland: births, deaths, migration and population structure to 2025; population projection 2024 and self-sufficiency projection 2024. Children per woman is the total fertility rate: the number a woman would have if one year’s birth rates lasted her whole life. Projections continue recent trends and are not forecasts. The path without migration starts from the end of 2023, so it steps down slightly after 2025. Small municipalities’ rates swing by chance.')}`;
    onSeg('bv', v => { this.bv = v; this.list(); }); onSeg('bz', v => { this.bz = v; this.draw(); }); this.draw();
  },
  landscape(lab) {
    showMap(false); field('snow'); const P = D.nation.pop, rows = [...P.age, ...P[this.bz]], n = rows.length, dx = 1.2, dz = .36, top = 11, K = top / Math.max(...rows.flat()), X = i => (i - 8.5) * dx, Z = j => (j - (n - 1) / 2) * dz, C = STAGES().map(s => s[1]), fade = new THREE.Color(T.dark ? '#14213f' : '#dfe6f3'), it = [];
    rows.forEach((r, j) => r.forEach((v, i) => { const y = 1950 + j, boom = i < 17 && Math.abs(y - 5 * i - 2 - 1947) <= 2, c = new THREE.Color(boom ? BOOM() : C[i < 4 ? 0 : i < 13 ? 1 : 2]); if (y > 2025) c.lerp(fade, boom ? .15 : .4); if (y % 10 === 0 && !boom) c.multiplyScalar(.78); it.push({x: X(i), z: Z(j), y: .05, h: v * K, r: dx * .485, rz: dz * .5, c: '#' + c.getHexString(), y0: y, i, v}); }));
    const g = this.g = new THREE.Group(); scene.add(g); this.steps = []; const zt = Z(75) + dz / 2, w = 18 * dx + 1.4, sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, 7), new THREE.MeshBasicMaterial({color: T.dark ? '#8fb6ff' : '#1351c4', transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false})); sheet.position.set(0, 3.5, zt); g.add(sheet);
    this.land.set(it, {ease: .1}); const e = 9 * dx, at = (y, a) => [X(a), P.age[y - 1950]?.[a] * K || 0, Z(y - 1950)];
    for (const y of [1950, 1970, 1990, 2010, 2025, 2045]) lab.push({x: -e - .4, y: .1, z: Z(y - 1950), t: String(y), p: y === 2010 ? 40 : 90, cls: 'stk', side: 'l'});
    [0, 4, 8, 13, 17].forEach(i => lab.push({x: X(i), y: 0, z: Z(n - 1) + .5, t: i === 17 ? '85+' : 'Age ' + ages(i), p: 80 - i % 2, cls: 'stk', side: 'b'}));
    const [bx, by, bz] = at(1978, 6); lab.push({x: bx, y: by + .3, z: bz, t: 'Baby boom', s: 'aged 30–34 in 1978', p: 200}); lab.push({x: e - 2, y: 7, z: zt, t: 'Projection from here', p: 190, cls: 'min'});
    const pts = []; for (const x of [-e - 2.2, e + .6]) for (const j of [0, n]) pts.push([x, 0, Z(j)]); pts.push([-e, top, Z(0)], [-e + 4, top * .85, Z(0)], [e, 7, zt], [0, 0, Z(n) + 1.5]); setFrame(pts, [.16, .78, .95], [innerWidth <= 700 ? 60 : 24, 20, innerWidth <= 700 ? 40 : 90, 44]);
    return h => { const t = this.land.items[h.instanceId]; return t && `<b>Aged ${ages(t.i)} in ${t.y0}</b>${num(t.v)} people${t.i < 17 ? `<br>Born ${t.y0 - t.i * 5 - 4}–${t.y0 - t.i * 5}` : ''}${t.y0 > 2025 ? '<br>Projection' : ''}`; };
  },
  // ---------- languages, origins, religion
  rootGroups() {
    const P = D.nation.pop, [tot, fi, sv, se, fl] = P.langtot, B = BLUE();
    if (this.rk === 'lang') { const o = P.lang.filter(l => !['fi', 'sv', 'se'].includes(l[0])), top = o.slice(0, 14); return [{n: 'Finnish', p: fi, c: B}, {n: 'Swedish', p: sv, c: '#e0a526'}, ...top.map(l => ({n: l[1], p: l[2], c: '#ee7a2c'})), {n: 'Other languages', p: fl - sum(top, l => l[2]), c: '#ee7a2c'}, {n: 'Sámi', p: se, c: '#2f9e5a'}]; }
    if (this.rk === 'orig') { const C = CONT(), top = P.orig.slice(0, 12), G = [{n: 'Finnish background', p: P.cont['246'], c: B}, ...top.map(o => ({n: short(o[1]), p: o[2], c: C[contOf(o[0])][1], s: o[4]}))]; for (const k of ['EUR', 'AAS', 'AFR', 'AME', 'X']) { const v = P.cont[k] + (k === 'AME' ? P.cont.OSE : 0) - sum(top.filter(o => k !== 'X' && contOf(o[0]) === k), o => o[2]); G.push({n: ['AME', 'X'].includes(k) ? C[k][0] : 'Rest of ' + C[k][0], p: v, c: C[k][1]}); } return G; }
    const c = [B, '#8a94a8', '#e0a526', '#12a3b0', T.dark ? '#b08cf5' : '#7b4fd1', '#ee7a2c']; return P.relig.map(([n, p], i) => ({n, p, c: c[i]}));
  },
  rootsList(head) {
    const P = D.nation.pop, [tot, fi, sv, se, fl] = P.langtot, C = CONT(), G = this.rk === 'map' ? [] : this.rootGroups(), oc = n => n.replace(/^\d+ /, '').replace(/ \(Level 2\)/, '').replace(/, excluding electricians/, '').replace(/, wood working, garment and other craft and related trades workers/, ' and craft workers').replace(' and related trades workers', ' workers').replace('Information and communications technology', 'ICT'), er = P.lang.filter(l => l[5]).slice(0, 18);
    const h1 = {lang: `One in ${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][Math.round(tot / fl)] || num(tot / fl, 0)} residents has a first language other than Finnish, Swedish or Sámi`, orig: `${pct(P.bg[4] / tot * 100, 0)} of residents have a foreign background, up from under 1% in 1990`, relig: `${pct(P.relig[1][1] / tot * 100, 0)} belong to no registered religion, up from ${pct(P.relig[1][2] / P.ltot[0] * 100, 0)} in 1990`, map: 'Swedish lives along the coast, and new languages in the cities'}[this.rk];
    const intro = {lang: 'Every figure stands for 1,000 people, gathered by the first language in the population register.', orig: 'Every figure stands for 1,000 people. Foreign background means that both parents, or the only known parent, were born abroad.', relig: 'Every figure stands for 1,000 people, gathered by registered religious community.', map: 'Every figure stands for 1,000 people, coloured by first language.'}[this.rk], top = f => [...D.munis].map(m => ({n: m.n, v: f(P.mun[m.id]) / m.pop * 100, pop: m.pop})).sort((a, b) => b.v - a.v).slice(0, 8);
    panel.innerHTML = `<h1>${h1}</h1><p>${intro}</p>${head}${seg('rk', [['lang', 'Language'], ['orig', 'Origin'], ['relig', 'Religion'], ['map', 'Map']], this.rk, 'Group people by')}
    ${this.rk === 'orig' ? legend([['Finland', BLUE()], ...Object.values(C)]) : this.rk === 'relig' ? '' : legend([['Finnish', BLUE()], ['Swedish', '#e0a526'], ['Sámi', '#2f9e5a'], ['Other', '#ee7a2c']])}
    ${facts([['Foreign background', num(P.bg[4]), `${num(P.second)} of them born in Finland`], ['Foreign first language', num(fl), pct(fl / tot * 100) + ` of residents, ${pct(P.fl[0] / P.ltot[0] * 100)} in 1990`], ['Moved to Finland', num(P.imm.at(-1)), `in 2025, ${num(P.imm.at(-3))} in 2023`], ['Moved away', num(P.emi.at(-1)), 'in 2025']])}
    ${this.rk === 'map' ? [['Swedish', x => x[2] || 0, '#e0a526'], ['Sámi', x => x[3] || 0, '#2f9e5a'], ['Other languages', x => x[4] || 0, '#ee7a2c']].map(([n, f, c]) => `<h2>${n}: highest shares</h2>${bars(top(f).slice(0, n === 'Sámi' ? 4 : 8).map(m => ({n: m.n, v: m.v, t: pct(m.v), c})))}`).join('')
      : this.rk === 'relig' ? `<h2>Members in 2025</h2>${bars(P.relig.map(([n, p, o], i) => ({n, v: p, t: `${num(p)} (${num(o)} in 1990)`, c: G[i].c})))}<p class="note">Only registered communities are counted. Many people practise a religion without joining one: most Muslims, for example, are not in these figures.</p>`
      : this.rk === 'orig' ? `<h2>Largest foreign backgrounds</h2><div class="long">${bars(P.orig.map(o => ({n: o[1], v: o[2], t: `${num(o[2])} (${num(o[3])} in 2000)`, c: C[contOf(o[0])][1]})))}</div>`
      : `<h2>First languages after Finnish</h2><p class="note">The register holds one language per person, so bilingual people are counted once.</p><div class="long">${bars(P.lang.slice(1).map(l => ({n: l[1], v: l[2], t: `${num(l[2])} (${num(l[3])} in 2010)`, c: l[0] === 'sv' ? '#e0a526' : l[0] === 'se' ? '#2f9e5a' : '#ee7a2c'})))}</div>`}
    <h2>Moving in and out since 1950</h2>${lines(P.imm.map((_, i) => 1950 + i), [{n: 'Moved in', c: BLUE(), v: P.imm}, {n: 'Moved out', c: '#e0701f', v: P.emi}], v => num(Math.round(v)))}
    <h2>Who moved in during 2025</h2><p class="note">By citizenship.</p>${bars(P.came.map(([n, v]) => ({n, v, t: num(v)})))}
    <h2>Jobs done by people with a foreign background</h2><p class="note">Share of workers in 2024, and in 2010 in brackets. Across all jobs: ${pct(P.occall[0])} (${pct(P.occall[1])}).</p>${bars(P.occ.slice(0, 12).map(o => ({n: oc(o[1]), v: o[2], t: `${pct(o[2])} (${pct(o[3])})`})))}
    <h2>Employment by first language</h2><p class="note">Share of people aged 18 to 64 in work at the end of 2025. For all foreign languages together it is ${pct(P.er.SSS2025[1])}, up from ${pct(P.er.SSS2015[1])} in 2015: ${pct(P.er['12025'][1])} for men and ${pct(P.er['22025'][1])} for women. The groups differ in why and when they came: some are mostly recent refugees or students, others mostly came for a job.</p>${bars(er.map(l => ({n: l[1], v: l[5], t: pct(l[5]), c: l[0] === 'fi' ? BLUE() : l[0] === 'sv' ? '#e0a526' : '#ee7a2c'})), {max: 100})}
    ${src('Statistics Finland: population structure 2025 (language, origin, religious community), migration 2025, employment 2025 and occupations 2024. Origin follows the parents’ country of birth. Former Soviet Union and Yugoslavia are recorded as they were at the time of birth. Turkey is grouped with Europe, as in the source.')}`;
    onSeg('rk', v => { this.rk = v; this.list(); }); this.draw();
  },
  crowds(it, lab) {
    showMap(false); field('snow'); const G = this.rootGroups(), n = lr(G.map(g => g.p), Math.round(sum(G, g => g.p) / 1000)), sp = .3, R = .27, small = view().w < 420; G.forEach((g, i) => { g.k = n[i]; g.r = Math.sqrt(n[i]) * sp + .75; }); const O = [...G].sort((a, b) => b.k - a.k), u = pack(O, small), pts = [];
    const plate = new THREE.MeshStandardMaterial({color: T.dark ? '#22365f' : '#ffffff', roughness: .8}), g3 = this.g = new THREE.Group(); scene.add(g3); this.steps = [];
    for (const g of O) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(g.r, g.r + .12, .3, 72), plate), tip = `<b>${esc(g.n)}</b>${num(g.p)} people${g.s ? `<br>${num(g.s)} of them born in Finland` : ''}`; m.position.set(g.x, .15, g.z); m.receiveShadow = true; g3.add(m); this.steps.push({obj: m, tip: () => tip});
      for (let q = 0; q < g.k; q++) { const a = q * 2.39996, r = Math.sqrt(q) * sp; it.push({x: g.x + Math.cos(a) * r, z: g.z + Math.sin(a) * r, y: .3, h: R * 2, r: R, c: g.c, t: g.n, x2: num(g.p) + ' people'}); }
      if (!small || g.r / u > 14) lab.push({x: g.x, y: .3, z: g.z + g.r, t: g.n, s: small ? '' : num(g.p), p: g.p, cls: 'stk rip', side: 'b'}); pts.push([g.x - g.r, 0, g.z], [g.x + g.r, 0, g.z], [g.x, 0, g.z - g.r], [g.x, 0, g.z + g.r]);
    }
    setFrame(pts, [0, 1, .5], [innerWidth <= 700 ? 60 : 20, 34, innerWidth <= 700 ? 42 : 106, 34]);
  },
  popMap(it, lab, born) {
    showMap(true); field('sea'); map.tint(null); const P = D.nation.pop, c = lr(D.munis.map(m => m.pop), Math.round(sum(D.munis, m => m.pop) / 1000)), pos = relax(D.munis.map((m, i) => ({x: m.x, z: -m.y, r: Math.sqrt(c[i]) * .235, m, n: c[i]})), .1, 220), LG = [['Finnish', '#1351c4'], ['Swedish', '#e0a526'], ['Sámi', '#2f9e5a'], ['other languages', '#ee7a2c']];
    for (const p of pos) { const x = P.mun[p.m.id], seq = born ? 0 : lr(x.slice(1).map(v => v || 0), p.n).flatMap((k, j) => Array(k).fill(j)); for (let q = 0; q < p.n; q++) { const a = q * 2.39996, r = Math.sqrt(q) * .235, j = born ? 0 : seq[(q * 7919) % p.n]; it.push({x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, y: LAND, h: .44, r: .22, c: born ? fert(x[0]) : LG[j][1], t: p.m.n + (born ? '' : ', ' + LG[j][0]), x2: born ? `${num(x[0], 2)} children per woman` : `${pct((x[2] || 0) / p.m.pop * 100)} Swedish, ${pct((x[4] || 0) / p.m.pop * 100)} other languages`}); } if (p.n > 45) lab.push({x: p.x, y: LAND + .6, z: p.z, t: p.m.n, s: born ? num(x[0], 2) : pct((x[4] || 0) / p.m.pop * 100, 0) + ' other', p: p.n}); }
    setHome(...MAPHOME);
  }
};
