// Loads the data, then switches between the seven views.
import {D, start, buildMap, onTheme, setLabels, setPicks, scene, reduced} from './core.js';
import {places, production, companies, showMap} from './views-map.js';
import {government, people} from './views-scene.js';
import {trade} from './views-trade.js';
import {model} from './model.js';
import {sources} from './sources.js';
import {startAnalytics} from './analytics.js';
const V = {places, production, trade, companies, government, people, model, sources};
const load = document.getElementById('load'), files = ['geo', 'munis', 'nation', 'io', 'trade', 'world', 'companies', 'sites', 'airports'];
let got = 0, cur = null;
async function grab(n) {
  const r = await fetch(`data/${n}.json`); if (!r.ok) throw new Error(`${n}.json returned ${r.status}`);
  const rd = r.body.getReader(), parts = []; for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); got += value.length; load.querySelector('span').textContent = `${Math.round(got / 1024).toLocaleString('en-GB')} KB of public data read`; }
  D[n] = JSON.parse(await new Blob(parts).text());
}
function go() {
  const k = V[location.hash.slice(1)] ? location.hash.slice(1) : 'places'; if (k === cur) return;
  if (cur) V[cur].leave(); cur = k; setLabels([]); setPicks([]);
  document.querySelectorAll('nav a').forEach(a => { const on = a.hash === '#' + k; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on) a.scrollIntoView({block: 'nearest', inline: 'center'}); });
  document.getElementById('panel').scrollTop = 0; V[k].enter();
}
try {
  await Promise.all(files.map(grab)); D.companies.sort((a, b) => b.rev - a.rev);
  buildMap(); start(); go(); addEventListener('hashchange', go); onTheme(() => { const k = cur; V[k].leave(); V[k].enter(); });
  load.remove(); document.documentElement.dataset.ready = '1'; startAnalytics();
} catch (e) { console.error(e); load.innerHTML = '<b>The map could not start</b><span></span>'; load.querySelector('span').textContent = e.message + '. Reload the page to try again.'; }
document.getElementById('fold').onclick = e => { const p = document.getElementById('panel'), c = p.classList.toggle('shut'); e.currentTarget.setAttribute('aria-expanded', !c); e.currentTarget.textContent = c ? 'Show panel' : 'Hide panel'; };
addEventListener('claude:export', e => e.detail.setRows?.('#mlist', (D.munis || []).map(m => ({Municipality: m.n, Population: String(m.pop), Jobs: String(m.jobs), 'Median income €': String(m.inc), 'Employment rate %': String(m.er)}))));
