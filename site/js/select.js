// The page's own dropdown. A long list gets a search box. Reads like a <select>: element.value, and onPick for changes.
import {esc} from './ui.js';
const store = new Map(), LONG = 14; let open = null;
const dot = c => c ? `<i class="dot" style="background:${c}"></i>` : '';
// opts: [value, text, colour?]
export function pick(id, opts, cur, label) {
  store.set(id, opts); const o = opts.find(q => q[0] === cur) || opts[0];
  return `<div class="pick"><span id="${id}-l">${esc(label)}</span><button type="button" class="sel" id="${id}" data-v="${esc(o[0])}" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="${id}-l ${id}-t"><span id="${id}-t">${dot(o[2])}<b>${esc(o[1])}</b></span><svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5 6 6l4.5-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`;
}
export function onPick(id, f) {
  const btn = document.getElementById(id); if (!btn) return; const opts = store.get(id); let val = btn.dataset.v;
  Object.defineProperty(btn, 'value', {get: () => val, set: v => { const o = opts.find(q => q[0] === v); if (o) { val = v; btn.firstElementChild.innerHTML = `${dot(o[2])}<b>${esc(o[1])}</b>`; } }});
  const choose = v => { close(); const same = v === val; btn.value = v; if (!same) f(v); document.getElementById(id)?.focus({preventScroll: true}); };
  btn.onclick = () => open?.btn === btn ? close() : show(btn, opts, val, choose);
  btn.onkeydown = e => { if (open?.btn === btn) return open.key(e); if (['ArrowDown', 'ArrowUp'].includes(e.key) || (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey)) { e.preventDefault(); show(btn, opts, val, choose); if (e.key.length === 1) open.type(e.key); } };
}
function close() { if (!open) return; const {btn, box, off} = open; open = null; off.abort(); box.remove(); btn.setAttribute('aria-expanded', 'false'); btn.removeAttribute('aria-activedescendant'); btn.removeAttribute('aria-controls'); }
function show(btn, opts, val, choose) {
  close(); const box = document.createElement('div'), off = new AbortController(), on = {signal: off.signal}, long = opts.length > LONG, lid = btn.id + '-list';
  box.className = 'pop'; box.innerHTML = `${long ? `<input type="text" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="${lid}" aria-autocomplete="list" aria-label="Search the list" placeholder="Search ${opts.length} choices">` : ''}<ul role="listbox" id="${lid}" aria-labelledby="${btn.id}-l"></ul>`;
  document.body.append(box); const ul = box.querySelector('ul'), inp = box.querySelector('input'); let rows = opts, at = 0, typed = '', last = 0;
  const mark = (i, scroll = true) => { at = i; [...ul.children].forEach((li, k) => li.classList.toggle('at', k === i)); const li = ul.children[i]; for (const el of [btn, inp]) if (el) li?.id ? el.setAttribute('aria-activedescendant', li.id) : el.removeAttribute('aria-activedescendant'); if (scroll) li?.scrollIntoView({block: 'nearest'}); };
  const draw = () => { ul.innerHTML = rows.map((o, i) => `<li role="option" id="${lid}-${i}" data-i="${i}" aria-selected="${o[0] === val}">${dot(o[2])}<span>${esc(o[1])}</span></li>`).join('') || '<li class="none">Nothing matches</li>'; mark(Math.max(0, rows.findIndex(o => o[0] === val))); };
  // Fixed to the window, so the panel cannot cut it off. Opens upward where there is more room above.
  const place = () => { if (!btn.isConnected) return close(); const r = btn.getBoundingClientRect(), H = innerHeight, below = H - r.bottom - 14, above = r.top - 14, w = Math.min(Math.max(r.width, long ? 300 : 0), innerWidth - 16); box.style.width = ''; box.style.minWidth = w + 'px'; box.style.maxHeight = ''; const need = Math.min(box.scrollHeight, 420), up = below < need && above > below; box.style.maxHeight = Math.min(420, up ? above : below) + 'px'; box.style.left = Math.max(8, Math.min(r.left, innerWidth - box.offsetWidth - 8)) + 'px'; box.style.top = up ? '' : r.bottom + 6 + 'px'; box.style.bottom = up ? H - r.top + 6 + 'px' : ''; };
  const type = ch => { const now = performance.now(); typed = now - last > 700 ? ch : typed + ch; last = now; if (inp) { inp.value = typed; filter(); return; } const i = opts.findIndex(o => o[1].toLowerCase().startsWith(typed.toLowerCase())); if (i >= 0) mark(i); };
  const filter = () => { const q = inp.value.trim().toLowerCase(); rows = opts.filter(o => o[1].toLowerCase().includes(q)); draw(); if (q) mark(0); };
  const key = e => { const k = e.key, n = rows.length, go = i => { e.preventDefault(); if (n) mark((i + n) % n); };
    if (k === 'ArrowDown') go(at + 1); else if (k === 'ArrowUp') go(at - 1); else if (k === 'Home' && !inp) go(0); else if (k === 'End' && !inp) go(n - 1); else if (k === 'PageDown') { e.preventDefault(); mark(Math.min(n - 1, at + 8)); } else if (k === 'PageUp') { e.preventDefault(); mark(Math.max(0, at - 8)); }
    else if (k === 'Enter' || (k === ' ' && !inp)) { e.preventDefault(); if (rows[at]) choose(rows[at][0]); } else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); btn.focus({preventScroll: true}); } else if (k === 'Tab') { close(); if (inp) btn.focus({preventScroll: true}); } else if (!inp && k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); type(k); } };
  open = {btn, box, off, key, type}; btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-controls', lid); draw(); place(); mark(at);
  ul.addEventListener('pointermove', e => { const li = e.target.closest('[data-i]'); if (li && +li.dataset.i !== at) mark(+li.dataset.i, false); });
  ul.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') e.preventDefault(); }); ul.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) choose(rows[+li.dataset.i][0]); });
  if (inp) { inp.oninput = filter; inp.onkeydown = key; if (matchMedia('(pointer:fine)').matches) inp.focus({preventScroll: true}); }
  addEventListener('pointerdown', e => { if (!box.contains(e.target) && !btn.contains(e.target)) close(); }, {...on, capture: true});
  addEventListener('scroll', e => { if (!box.contains(e.target)) close(); }, {...on, capture: true}); addEventListener('resize', () => open && place(), on); addEventListener('hashchange', close, on);
}
