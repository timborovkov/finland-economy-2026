import {D, field, setHome, map} from './core.js';
import {panel, esc, num, eur, sum} from './ui.js';
import {showMap, MAPHOME} from './views-map.js';
import {analyticsNote} from './analytics.js';
const S = [
  ['Statistics Finland, StatFin database', 'https://pxdata.stat.fi/PXWeb/pxweb/en/StatFin/', [['National accounts', '2000–2025'], ['Regional accounts', '2024, totals to 2025'], ['Input-output tables, 64 industries', '2024'], ['Government finances, taxes, functions, debt', '2025'], ['Employment and workplaces by municipality', '2024 and 2025'], ['Population, births and migration', '1900–2025'], ['Languages, origins and religion', '1990–2025'], ['Population projection', '2024–2045'], ['Income distribution, taxes and benefits by group', '2025'], ['Trade in services', '2025'], ['Ports, airports, electricity', '2025'], ['Enterprises by size', '2024']]],
  ['Statistics Finland, statistical areas', 'https://stat.fi/org/avoindata/paikkatietoaineistot_en.html', [['Municipal and regional boundaries', '2025']]],
  ['Eurostat Comext, reported by Finnish Customs', 'https://ec.europa.eu/eurostat/comext/newxtweb/', [['Goods trade by country and product', '2002–2025']]],
  ['Eurostat, experimental tax statistics', 'https://ec.europa.eu/eurostat/databrowser/view/icw_tax_03/default/table', [['VAT as a share of household income', '2020']]],
  ['State Treasury, tutkihallintoa.fi', 'https://avoindata.tutkihallintoa.fi/', [['State budget outturn by ministry', '2025'], ['State staff by agency', 'December 2025']]],
  ['Stock listings, Asiakastieto, company releases, Wikipedia', '', [['Large companies and industrial plants', 'linked on each entry']]],
  ['© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright', [['Coordinates of most plants', 'read December 2026']]],
  ['Natural Earth', 'https://www.naturalearthdata.com/', [['Neighbouring coasts, lakes, world map', 'public domain']]],
];
export const sources = {
  enter() { showMap(true); field('sea'); map.tint(null); setHome(...MAPHOME);
    const io = D.io, W = D.trade.find(c => c.c === 'AA'), g = D.nation.gdp;
    panel.innerHTML = `<h1>Every number here comes from public data</h1><p>The data were read in December 2026. Figures for 2025 from the national accounts are preliminary and will be revised.</p>${S.map(([n, u, r]) => `<h2>${u ? `<a href="${u}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n)}</h2><dl class="srcs">${r.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`).join('')}
    <h2>Where the sources differ</h2><p>Customs counts goods crossing the border: ${eur(W.e[10])} of exports in 2025. The national accounts count goods changing owner: ${eur(g.P61K.at(-1))}. Both are right for their purpose, so the trade view uses Customs and the headline uses the national accounts.</p>
    <p>Employment also has two measures. Workplace statistics count ${num(sum(D.munis, m => m.jobs))} jobs with a known location in 2024, while the national accounts count ${num(sum(io.e) * 1000)} people working, including short-term work.</p>
    <h2>What is not here</h2><p>There is no complete public register of company revenue, so the company list is a hand-built sample of ${D.companies.length} large ones. LocalTapiola, Elo and Fennia are among those missing, and not every figure was checked against an annual report. Individual people are never shown: figures stand for 1,000 residents. Municipal budgets for 2025 are not included.</p>${analyticsNote()}`; },
  leave() {}
};
