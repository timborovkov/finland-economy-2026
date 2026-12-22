// Google Analytics, only after a visitor says yes. With no measurement ID nothing here runs: no prompt, no request.
const ID = '';
const KEY = 'analytics-choice', view = () => location.hash.slice(1) || 'places';
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let bar = null, sending = false;
function gtag() { window.dataLayer.push(arguments); }
const seen = () => { if (sending) gtag('event', 'open_view', {view_name: view()}); };
function on() {
  window['ga-disable-' + ID] = false; sending = true;
  if (!window.dataLayer) {
    window.dataLayer = []; gtag('js', new Date()); gtag('config', ID, {allow_google_signals: false, allow_ad_personalization_signals: false});
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.append(s); addEventListener('hashchange', seen);
  }
  seen();
}
function off() {
  window['ga-disable-' + ID] = true; sending = false;
  const host = location.hostname.split('.');
  for (const c of document.cookie.split('; ').map(c => c.split('=')[0]).filter(c => /^_ga(_|$)/.test(c))) for (let i = 0; i < host.length; i++) for (const d of ['', '; domain=.' + host.slice(i).join('.')]) document.cookie = `${c}=; path=/; max-age=0${d}`;
}
function choose(v) { try { localStorage.setItem(KEY, v); } catch {} bar?.remove(); bar = null; v === 'yes' ? on() : off(); }
function ask(focus) {
  if (bar) return; bar = document.createElement('section'); bar.id = 'consent'; bar.setAttribute('aria-label', 'Visitor statistics');
  bar.innerHTML = '<p>May this site use Google Analytics cookies to count visits? You can change this under Sources.</p><div><button data-v="no">No thanks</button><button data-v="yes">Allow</button></div>';
  bar.onclick = e => { const b = e.target.closest('button'); if (b) choose(b.dataset.v); }; document.body.append(bar); if (focus) bar.querySelector('button').focus();
}
export const analyticsNote = () => ID ? `<h2>Visitor statistics</h2><p>If you allow it, Google Analytics counts visits and which views are opened. You have ${saved() === 'yes' ? 'allowed' : saved() === 'no' ? 'declined' : 'not answered'} this.</p><button class="back" id="ga-choice">Change choice</button>` : '';
export function startAnalytics() {
  if (!ID) return; const v = saved(); if (v === 'yes') on(); else if (v !== 'no') ask(); // nothing loads until the answer is yes
  addEventListener('click', e => { if (e.target.id === 'ga-choice') ask(true); });
}
