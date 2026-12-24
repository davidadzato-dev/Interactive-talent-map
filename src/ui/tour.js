import { TOUR } from '../data/sample.js';

const $ = (s) => document.querySelector(s);
export const STEP_MS = 6000;

/**
 * Kiosk mode: hides the page chrome, steps through TOUR every 6 s and loops.
 * `camera` must provide flyTo(rot, scale, ms) and setMode(mode).
 */
export function createTour(st, camera, { onStart, onStop } = {}) {
  let timer = null, step = 0;

  function show(i) {
    step = i;
    const s = TOUR[i];
    camera.setMode(s.mode);
    camera.flyTo([s.rot[0], s.rot[1], 0], s.scale, 1600);
    st.focus = s.scale > 2.5;
    const k = $('#kiosk');
    k.style.setProperty('--k', s.color);
    $('#kStep').textContent = `0${i + 1} / 0${TOUR.length}`;
    $('#kTag').textContent = s.tag;
    $('#kTitle').textContent = s.title;
    $('#kSub').textContent = s.sub;
    $('#kStats').innerHTML = s.stats.map(([v, l, c]) => `<div class="k-stat" style="--c:${c}"><i></i><div><b>${v}</b><span>${l}</span></div></div>`).join('');
    const bars = [...document.querySelectorAll('#kProgress span')];
    bars.forEach((b, j) => {
      b.className = j < i ? 'done' : '';
      if (j === i) { void b.offsetWidth; b.className = 'now'; }
    });
    k.style.setProperty('--dur', `${STEP_MS}ms`);
  }

  function start() {
    if (st.tour) return;
    st.tour = true; st.auto = false;
    document.body.classList.add('kiosk');
    $('#kiosk').hidden = false;
    onStart?.();
    show(0);
    timer = setInterval(() => show((step + 1) % TOUR.length), STEP_MS);
    $('#kioskExit').focus({ preventScroll: true });
  }

  function stop() {
    if (!st.tour) return;
    st.tour = false;
    clearInterval(timer); timer = null;
    document.body.classList.remove('kiosk');
    $('#kiosk').hidden = true;
    onStop?.();
  }

  $('#kioskExit').addEventListener('click', stop);
  return { start, stop, get step() { return step; } };
}
