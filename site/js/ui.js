// Panel building blocks: number formats, bar lists, line charts, segmented controls.
const nf = (n, d = 0) => n.toLocaleString('en-GB', {minimumFractionDigits: d, maximumFractionDigits: d}).replace('-', '−');
export const num = (v, d = 0) => v == null || isNaN(v) ? 'n/a' : nf(v, d);
export const eur = m => { if (m == null) return 'n/a'; const a = Math.abs(m); return (m < 0 ? '−' : '') + '€' + (a >= 1e5 ? nf(a / 1e3) + 'bn' : a >= 1e3 ? nf(a / 1e3, 1) + 'bn' : a >= 10 ? nf(a) + 'm' : (a ? nf(a, 1) + 'm' : '0')); };
export const pct = (v, d = 1) => v == null ? 'n/a' : nf(v, d) + '%';
export const sgn = (v, f) => (v > 0 ? '+' : '') + f(v);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
export const sum = (a, f = x => x) => a.reduce((s, x) => s + (f(x) || 0), 0);
export const panel = document.getElementById('body');
export const $ = (s, r = document) => r.querySelector(s);
// rows: {n, v, t, c, id, sub}
export function bars(rows, {max, id = '', signed} = {}) {
  max = max || Math.max(...rows.map(r => Math.abs(r.v)), 1e-9);
  return `<div class="bars" ${id && `id="${id}"`}>` + rows.map(r => {
    const tag = r.id != null ? 'button' : 'div', w = Math.max(.6, Math.abs(r.v) / max * 100);
    return `<${tag} class="bar" ${r.id != null ? `data-id="${esc(r.id)}"` : ''}><span class="bn">${esc(r.n).replace(/&#39;/g, '’')}</span><span class="bv">${esc(r.t)}</span><i class="bt"><i style="width:${w}%;background:${r.c || 'var(--mark)'}"></i></i></${tag}>`;
  }).join('') + '</div>';
}
export const facts = a => '<dl class="facts">' + a.map(([k, v, s]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd>${s ? `<small>${esc(s)}</small>` : ''}</div>`).join('') + '</dl>';
export const seg = (id, opts, cur, label) => `<div class="seg" role="group" aria-label="${esc(label)}" id="${id}">` + opts.map(([v, t]) => `<button data-v="${esc(v)}" aria-pressed="${v === cur}">${esc(t)}</button>`).join('') + '</div>';
export {pick, onPick} from './select.js';
export function onSeg(id, f) { $('#' + id)?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); f(b.dataset.v); }); }
export function onBars(id, f) { $('#' + id)?.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) f(b.dataset.id); }); }
export const legend = a => '<ul class="legend">' + a.map(([n, c, v]) => `<li><i style="background:${c}"></i>${esc(n)}${v ? ` <b>${esc(v)}</b>` : ''}</li>`).join('') + '</ul>';
export const stack = (parts, tot) => `<div class="stack" role="img" aria-label="${esc(parts.map(p => p.n + ' ' + p.t).join(', '))}">` + parts.filter(p => p.v > 0).map(p => `<i style="flex:${p.v / tot};background:${p.c}" title="${esc(p.n + ' ' + p.t)}"></i>`).join('') + '</div>';
export const src = t => `<p class="src">${t}</p>`;
// lines: series {n,c,v[]} over xs, one axis, crosshair on hover
let cid = 0;
export function lines(xs, series, fmt, {h = 150, zero = true} = {}) {
  const id = 'ch' + ++cid;
  queueMicrotask(() => {
    const box = document.getElementById(id); if (!box) return;
    const draw = () => {
      const W = box.clientWidth, H = h, L = 4, R = 4, Tp = 14, B = 20; if (!W) return;
      const all = series.flatMap(s => s.v.filter(v => v != null)), hi = Math.max(...all), lo = zero ? Math.min(0, ...all) : Math.min(...all), pad = zero ? 0 : (hi - lo) * .12;
      const X = i => L + i / (xs.length - 1) * (W - L - R), Y = v => Tp + (1 - (v - lo + pad) / (hi - lo + 2 * pad || 1)) * (H - Tp - B);
      const grid = [lo, (lo + hi) / 2, hi].map(v => `<line x1="0" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/>`).join(''), ticks = [lo, (lo + hi) / 2, hi].map(v => `<text x="0" y="${Y(v) - 4}" class="ax">${esc(v ? fmt(v) : fmt(v).replace(/0\.0+/, '0'))}</text>`).join('');
      const path = s => { let d = '', pen = 'M'; s.v.forEach((v, i) => { if (v == null) { pen = 'M'; return; } d += pen + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = 'L'; }); return `<path d="${d}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round"/>`; };
      box.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(series.map(s => s.n + ': ' + fmt(s.v[0]) + ' in ' + xs[0] + ', ' + fmt(s.v.at(-1)) + ' in ' + xs.at(-1)).join('; '))}">${grid}${series.map(path).join('')}${ticks}<g class="cur"></g><text x="${L}" y="${H - 4}" class="ax">${xs[0]}</text><text x="${W - R}" y="${H - 4}" class="ax" text-anchor="end">${xs.at(-1)}</text></svg><output></output>`;
      const out = box.querySelector('output'), cur = box.querySelector('.cur');
      const say = i => { out.innerHTML = `<b>${xs[i]}</b> ` + series.map(s => `<span><i style="background:${s.c}"></i>${esc(s.n)} ${esc(fmt(s.v[i]))}</span>`).join(''); cur.innerHTML = `<line x1="${X(i)}" x2="${X(i)}" y1="${Tp}" y2="${H - B}" class="hair"/>` + series.filter(s => s.v[i] != null).map(s => `<circle cx="${X(i)}" cy="${Y(s.v[i])}" r="4" fill="${s.c}" class="dot"/>`).join(''); };
      say(xs.length - 1);
      box.onpointermove = e => { const r = box.getBoundingClientRect(); say(Math.max(0, Math.min(xs.length - 1, Math.round((e.clientX - r.left - L) / (W - L - R) * (xs.length - 1))))); };
      box.onpointerleave = () => say(xs.length - 1);
    };
    const ro = new ResizeObserver(draw); ro.observe(box);
  });
  return `<div class="chart" id="${id}" style="min-height:${h + 24}px"></div>`;
}
