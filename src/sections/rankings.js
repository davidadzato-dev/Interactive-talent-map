import { RANKINGS } from '../data/sample.js';

const fmt = (n) => n.toLocaleString('en-GB');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SHORT = 7;

function sparkPath(pts) {
  const min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
  return pts.map((v, i) => `${i ? 'L' : 'M'}${(i * 64) / (pts.length - 1)},${(16 - ((v - min) / span) * 14).toFixed(1)}`).join(' ');
}

/** Rankings section: period switch and "See the full list" on each card. */
export function initRankings() {
  const st = { period: 'week', open: { jobs: false, skills: false, regions: false } };
  const subs = {
    jobs: (p) => `Open roles on GTH ${p}`,
    skills: (p) => `Growth in verified skills vs last ${p.replace('this ', '')}`,
    regions: (p) => `Moments on GTH ${p}`,
  };

  function render() {
    const R = RANKINGS[st.period];
    for (const card of document.querySelectorAll('.rank')) {
      const key = card.dataset.list;
      const rows = R[key];
      const n = st.open[key] ? rows.length : SHORT;
      const max = key === 'skills' ? 0 : Math.max(...rows.map((r) => r[1]));
      card.querySelector('[data-sub]').textContent = subs[key](R.label);
      card.querySelector('.rk').innerHTML = rows.slice(0, n).map((r, i) => {
        if (key === 'jobs') return `<li style="animation-delay:${i * 25}ms"><span class="n">${i + 1}</span><span class="nm">${esc(r[0])}</span><b>${fmt(r[1])}</b><span class="up">${r[2]}</span><span class="bar"><i style="width:${(r[1] / max) * 100}%"></i></span></li>`;
        if (key === 'skills') return `<li style="animation-delay:${i * 25}ms"><span class="n">${i + 1}</span><span class="nm">${esc(r[0])}</span><svg class="sp" viewBox="0 0 64 18" aria-hidden="true"><path d="${sparkPath(r[2])}"/></svg><span class="up">${r[1]}</span></li>`;
        return `<li style="animation-delay:${i * 25}ms"><span class="n">${i + 1}</span><span class="nm">${esc(r[0])}</span><b>${fmt(r[1])}</b><span></span><span class="bar"><i style="width:${(r[1] / max) * 100}%"></i></span></li>`;
      }).join('');
      const more = card.querySelector('.more');
      more.textContent = st.open[key] ? 'Show top 7 ↑' : `See the full list (${rows.length}) →`;
      more.setAttribute('aria-expanded', String(st.open[key]));
    }
    document.querySelectorAll('[data-period]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.period === st.period)));
  }

  document.querySelectorAll('[data-period]').forEach((b) => b.addEventListener('click', () => { st.period = b.dataset.period; render(); }));
  document.querySelectorAll('.rank .more').forEach((b) => b.addEventListener('click', () => {
    const key = b.closest('.rank').dataset.list; st.open[key] = !st.open[key]; render();
  }));
  render();
  return st;
}
