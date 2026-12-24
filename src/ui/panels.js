import { COLORS, RANGES, TOP_JOBS, TICKER, LAYERS } from '../data/sample.js';

const $ = (s) => document.querySelector(s);
export const fmt = (n) => n.toLocaleString('en-GB');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function renderJobs() {
  $('#jobList').innerHTML = TOP_JOBS.map(([name, open, change], i) =>
    `<li><small>0${i + 1}</small><span style="font-weight:${i ? 600 : 800}">${esc(name)}</span><b>${open}</b><em>${change}</em></li>`).join('');
}

export function renderTicker() {
  $('#track').innerHTML = TICKER.concat(TICKER).map(([k, text, ago]) =>
    `<span><i style="background:${COLORS[k]}"></i>${esc(text)}<small>${ago.toUpperCase()} AGO</small></span>`).join('');
}

export function renderCounters(st) {
  const d = RANGES[st.range];
  for (const k of ['verify', 'assess', 'match', 'hire']) $(`#n-${k}`).textContent = fmt(d[k]);
  $('#moments').textContent = `${fmt(d.verify + d.assess + d.match + d.hire)} moments ${d.label}`;
  document.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.range === st.range));
}

const CITY_REGION = { Accra: 'Greater Accra', Kumasi: 'Ashanti', Tamale: 'Northern', Takoradi: 'Western', 'Cape Coast': 'Central',
  Ho: 'Volta', Koforidua: 'Eastern', Sunyani: 'Bono', Techiman: 'Bono East', Bolgatanga: 'Upper East', Wa: 'Upper West' };
const REGION_SHARE = { 'Greater Accra': 1, Ashanti: 0.756, Northern: 0.373, Western: 0.32, Central: 0.236, Volta: 0.193, Eastern: 0.184,
  Bono: 0.119, 'Bono East': 0.1, 'Upper East': 0.094, 'Upper West': 0.076 };
export const regionOf = (city) => CITY_REGION[city] || 'Greater Accra';

/** Region panel. st.region is a region name; Greater Accra is the default "most active". */
export function renderRegion(st) {
  const name = REGION_SHARE[st.region] ? st.region : 'Greater Accra';
  const top = name === 'Greater Accra';
  const values = RANGES[st.range].region.map((v) => Math.round(v * REGION_SHARE[name]));
  const rank = Object.keys(REGION_SHARE).indexOf(name) + 1;
  $('#regLabel').textContent = top ? 'Most active region' : 'Selected region';
  $('#regName').textContent = name;
  $('#regRank').textContent = `#${rank} of 16`;
  $('#regRange').textContent = RANGES[st.range].short;
  const labels = ['Skills verified', 'Assessments', 'Matches', 'First jobs'];
  const keys = ['verify', 'assess', 'match', 'hire'];
  $('#regRows').innerHTML = labels.map((l, i) =>
    `<div class="row"><span>${l}</span><span class="bar"><i style="width:${Math.max(4, (values[i] / values[0]) * 100)}%;background:${COLORS[keys[i]]}"></i></span><b>${fmt(values[i])}</b></div>`).join('');
}

/** Layers panel. Calls onChange(id, value) when a switch flips. */
export function renderLayers(st, onChange) {
  const list = $('#layerList');
  let html = '', group = '';
  for (const l of LAYERS) {
    if (l.group !== group) {
      if (group) html += '<div class="div"></div>';
      group = l.group;
      html += `<div class="group">${group}</div>`;
    }
    html += `<button class="layer" role="switch" data-layer="${l.id}" aria-checked="${!!st.layers[l.id]}">
      <span class="sw" style="background:${l.color}24"><i style="background:${l.color}"></i></span>
      <span class="t"><b>${l.label}</b><small>${l.sub}</small></span><span class="switch" aria-hidden="true"></span></button>`;
  }
  list.innerHTML = html;
  const count = () => { $('#layerCount').textContent = `${LAYERS.filter((l) => st.layers[l.id]).length} of ${LAYERS.length} on`; };
  list.querySelectorAll('.layer').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.layer;
    st.layers[id] = !st.layers[id];
    b.setAttribute('aria-checked', st.layers[id]);
    count(); onChange?.(id, st.layers[id]);
  }));
  count();
}

export function defaultLayers() {
  return Object.fromEntries(LAYERS.map((l) => [l.id, l.on]));
}

let toastTimer;
export function toast(text) {
  const el = $('#toast');
  el.textContent = text; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 1800);
}
