import * as d3 from 'd3';
import geo from '../data/geo.json';
import { BEAMS, CITIES, COLORS, DEMAND, NEAR_ACCRA, FLOWS, HEAT, PULSE_CITIES, GHANA_CITIES } from '../data/sample.js';

// ---- geometry (built once) ----
const feature = (t, c, n) => ({ type: 'Feature', properties: { name: n }, geometry: { type: t, coordinates: c } });
const LAND = { type: 'FeatureCollection', features: geo.land.map((f) => feature(f.t, f.c)) };
const AFRICA = { type: 'FeatureCollection', features: geo.af.filter((f) => f.n !== 'Ghana').map((f) => feature(f.t, f.c, f.n)) };
const g = geo.af.find((f) => f.n === 'Ghana');
const GHANA = feature(g.t, g.c, 'Ghana');
const GRATICULE = d3.geoGraticule10();
const SPHERE = { type: 'Sphere' };

const beams = BEAMS.map(([a, b, t], i) => ({
  a, b, t, offset: (i * 0.97) % 7,
  ip: d3.geoInterpolate(CITIES[a], CITIES[b]),
  dist: d3.geoDistance(CITIES[a], CITIES[b]),
}));
const flows = FLOWS.map(([c, v]) => ({ c, v, ip: d3.geoInterpolate(CITIES.Accra, CITIES[c]), dist: d3.geoDistance(CITIES.Accra, CITIES[c]) }));

export const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
const fmt = (n) => n.toLocaleString('en-GB');

/**
 * Canvas renderer for the talent globe / flat map.
 * Reads from `st` every frame; never writes UI.
 */
export function createRenderer(canvas, st) {
  const ctx = canvas.getContext('2d');
  const path = d3.geoPath().context(ctx);
  let W = 0, H = 0, base = 1, proj;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth || window.innerWidth; H = canvas.clientHeight || window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    base = Math.min(W, H) * 0.42;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeProjection() {
    const cx = W / 2, cy = H * 0.53;
    proj = st.flat
      ? d3.geoNaturalEarth1().rotate([st.rot[0], 0]).scale(base * 0.62 * st.scale).translate([cx, cy])
      : d3.geoOrthographic().rotate(st.rot).scale(base * st.scale).translate([cx, cy]).clipAngle(90);
    path.projection(proj);
  }

  const center = () => [-st.rot[0], -st.rot[1]];
  const visible = (ll) => st.flat || d3.geoDistance(ll, center()) < Math.PI / 2 - 0.02;
  const project = (ll) => proj(ll);

  function lifted(ll, k) {
    const p = proj(ll);
    if (st.flat) return [p[0], p[1] - k * base * st.scale * 0.16];
    const [cx, cy] = proj.translate();
    return [cx + (p[0] - cx) * (1 + k), cy + (p[1] - cy) * (1 + k)];
  }

  function arc(b, t0, t1, n = 36) {
    const pts = [], h = 0.06 + 0.42 * b.dist, c = center();
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / Math.max(1, n);
      const ll = b.ip(t);
      if (!st.flat && !(Math.cos(d3.geoDistance(ll, c)) > 0.02)) { pts.push(null); continue; }
      pts.push(lifted(ll, h * Math.sin(Math.PI * t)));
    }
    return pts;
  }

  function strokePts(pts) {
    ctx.beginPath();
    let pen = false;
    for (const p of pts) {
      if (!p) { pen = false; continue; }
      if (pen) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); pen = true; }
    }
    ctx.stroke();
  }

  function drawBase() {
    const [cx, cy] = proj.translate(), R = proj.scale();
    if (!st.flat) {
      const glow = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.25);
      glow.addColorStop(0, 'rgba(46,122,65,.55)'); glow.addColorStop(0.35, 'rgba(46,122,65,.16)'); glow.addColorStop(1, 'rgba(46,122,65,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, R * 1.25, 0, 7); ctx.fill();
      const ocean = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
      ocean.addColorStop(0, '#0C2A1B'); ocean.addColorStop(0.7, '#061910'); ocean.addColorStop(1, '#030D08');
      ctx.fillStyle = ocean;
    } else ctx.fillStyle = '#061910';
    ctx.beginPath(); path(SPHERE); ctx.fill();
    if (st.flat) { ctx.strokeStyle = 'rgba(46,122,65,.5)'; ctx.lineWidth = 1.2; ctx.stroke(); }

    if (st.layers.graticule) { ctx.strokeStyle = 'rgba(255,255,255,.055)'; ctx.lineWidth = 0.8; ctx.beginPath(); path(GRATICULE); ctx.stroke(); }
    ctx.fillStyle = '#123A27'; ctx.strokeStyle = '#1F4A33'; ctx.lineWidth = 0.6; ctx.beginPath(); path(LAND); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1D5236'; ctx.strokeStyle = st.layers.borders ? 'rgba(255,255,255,.28)' : '#2F6B48';
    ctx.lineWidth = st.layers.borders ? 0.9 : 0.7; ctx.beginPath(); path(AFRICA); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.shadowColor = 'rgba(255,216,107,.7)'; ctx.shadowBlur = 12; ctx.fillStyle = '#2F7A47'; ctx.strokeStyle = '#FFD86B'; ctx.lineWidth = 1.6;
    ctx.beginPath(); path(GHANA); ctx.fill(); ctx.stroke(); ctx.restore();

    if (!st.flat) {
      if (st.layers.night) {
        const shade = ctx.createLinearGradient(cx - R * 0.6, cy - R * 0.6, cx + R, cy + R);
        shade.addColorStop(0.4, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.5)');
        ctx.fillStyle = shade; ctx.beginPath(); path(SPHERE); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(126,224,143,.35)'; ctx.lineWidth = 2; ctx.beginPath(); path(SPHERE); ctx.stroke();
    }
  }

  function drawBeams(T) {
    ctx.lineCap = 'round';
    for (const b of beams) {
      if (!st.types[b.t]) continue;
      const col = COLORS[b.t];
      if (st.layers.beams) { ctx.strokeStyle = rgba(col, 0.07); ctx.lineWidth = 1; strokePts(arc(b, 0, 1, 30)); }
      const tl = st.reduce ? 1.2 : (((T / 1000 - b.offset) % 8) + 8) % 8;
      if (st.layers.beams && tl < 1.6) {
        const head = Math.min(1, tl / 0.9), tail = Math.max(0, Math.min(1, (tl - 0.45) / 1));
        if (head > tail) {
          ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 8; ctx.strokeStyle = col; ctx.lineWidth = b.t === 'hire' ? 2.2 : 1.8;
          strokePts(arc(b, tail, head, 24)); ctx.restore();
          const hp = arc(b, head, head, 0)[0];
          if (hp && head < 1) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hp[0], hp[1], 2.2, 0, 7); ctx.fill(); }
        }
      }
      if (st.layers.rings && tl > 0.85 && tl < 3 && visible(CITIES[b.b])) {
        const p = proj(CITIES[b.b]), k = Math.min(1, (tl - 0.85) / 0.95);
        if (tl < 1.8) { ctx.strokeStyle = rgba(col, 1 - k); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p[0], p[1], 3 + k * 18, 0, 7); ctx.stroke(); }
        ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 10;
        ctx.fillStyle = rgba('#FFFFFF', tl > 2.4 ? Math.max(0, 1 - (tl - 2.4) / 0.6) : 1);
        ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, 7); ctx.fill(); ctx.restore();
      }
    }
  }

  function drawPulses(T) {
    if (!st.layers.pulses) return;
    PULSE_CITIES.forEach((c, i) => {
      const k = i % 2 ? 'assess' : 'verify';
      if (!st.types[k] || !visible(CITIES[c])) return;
      const p = proj(CITIES[c]);
      const ph = st.reduce ? 0.4 : ((((T / 1000 - i * 0.35) % 2) + 2) % 2) / 1.7;
      const z = Math.min(3, st.scale);
      if (ph < 1) { ctx.strokeStyle = rgba(COLORS[k], 0.9 * (1 - ph)); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p[0], p[1], ((4 + ph * 14) * z) / 1.4, 0, 7); ctx.stroke(); }
      ctx.fillStyle = COLORS[k]; ctx.beginPath(); ctx.arc(p[0], p[1], 2.2, 0, 7); ctx.fill();
    });
  }

  function drawDemand(T, grow = 1) {
    for (const [c, v] of Object.entries(DEMAND)) {
      if (!visible(CITIES[c])) continue;
      const zoomedOut = st.scale < 2.5;
      if (zoomedOut && NEAR_ACCRA.includes(c)) continue;
      const value = zoomedOut && c === 'Accra' ? v + NEAR_ACCRA.reduce((s, n) => s + DEMAND[n], 0) - DEMAND.Lagos - DEMAND.Abidjan : v;
      const p = proj(CITIES[c]);
      const breathe = st.reduce ? 1 : 1 + 0.06 * Math.sin(T / 600 + v);
      const r = Math.sqrt(value) * 1.6 * grow * breathe * Math.sqrt(st.scale);
      const fill = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
      fill.addColorStop(0, 'rgba(255,216,107,.55)'); fill.addColorStop(0.8, 'rgba(255,216,107,.18)'); fill.addColorStop(1, 'rgba(255,216,107,.05)');
      ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(255,216,107,.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); ctx.stroke();
      if (value >= 60 && grow > 0.9) {
        ctx.fillStyle = '#fff'; ctx.font = '800 12px Nunito, sans-serif';
        ctx.fillText(c === 'Accra' && zoomedOut ? `Ghana ${fmt(value)}` : fmt(value), p[0] + r + 4, p[1] + 4);
      }
    }
  }

  function drawFlows(T) {
    const k = Math.max(0.001, Math.min(1, (T - st.modeT) / 1400));
    ctx.lineCap = 'round';
    for (const f of flows) {
      ctx.save(); ctx.shadowColor = 'rgba(255,216,107,.6)'; ctx.shadowBlur = 10; ctx.strokeStyle = 'rgba(255,216,107,.85)';
      ctx.lineWidth = Math.max(1.5, f.v / 5); strokePts(arc(f, 0, k, 40)); ctx.restore();
      if (k > 0.95) {
        const m = arc(f, 0.55, 0.55, 0)[0];
        if (!m) continue;
        const label = `${f.c}  ${f.v}`;
        ctx.font = '800 11px Nunito, sans-serif';
        const w = ctx.measureText(label).width + 16;
        ctx.fillStyle = 'rgba(6,18,11,.88)'; ctx.strokeStyle = 'rgba(255,216,107,.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(m[0] - w / 2, m[1] - 11, w, 22, 11); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillText(label, m[0] - w / 2 + 8, m[1] + 4);
      }
    }
  }

  function drawHeat(T) {
    for (const [c, v] of Object.entries(HEAT)) {
      if (!visible(CITIES[c])) continue;
      const p = proj(CITIES[c]);
      const breathe = st.reduce ? 1 : 0.8 + 0.2 * Math.sin(T / 900 + v);
      const r = ((v * st.scale) / 12) * breathe;
      const fill = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
      fill.addColorStop(0, 'rgba(168,224,99,.6)'); fill.addColorStop(0.5, 'rgba(168,224,99,.2)'); fill.addColorStop(1, 'rgba(168,224,99,0)');
      ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill();
    }
  }

  function drawLabels() {
    if (st.layers.labels) {
      ctx.font = '800 11px Nunito, sans-serif';
      const close = st.scale > 3;
      const list = close ? GHANA_CITIES.concat(['Lomé', 'Abidjan'])
        : ['London', 'Berlin', 'Lisbon', 'Cairo', 'Dubai', 'Doha', 'Lagos', 'Nairobi', 'Johannesburg', 'Cape Town', 'Dakar', 'Kinshasa', 'New York', 'Toronto'];
      for (const c of list) {
        if (!visible(CITIES[c])) continue;
        const p = proj(CITIES[c]);
        ctx.fillStyle = close && GHANA_CITIES.includes(c) ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.55)';
        ctx.fillText(c.toUpperCase(), p[0] + 9, p[1] - 6);
      }
      if (!close && visible(CITIES.Tamale)) {
        const p = proj(CITIES.Tamale);
        ctx.fillStyle = '#FFD86B'; ctx.font = '800 12px Nunito, sans-serif'; ctx.fillText('GHANA', p[0] - 58, p[1] - 12);
      }
    }
    for (const c of new Set([st.hover, st.selected])) {
      if (!c || !visible(CITIES[c])) continue;
      const p = proj(CITIES[c]);
      ctx.strokeStyle = '#FFD86B'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p[0], p[1], 13, 0, 7); ctx.stroke();
      if (c === st.selected) { ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(p[0], p[1], 19, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    }
  }

  function draw(T) {
    ctx.clearRect(0, 0, W, H);
    makeProjection();
    drawBase();
    const grow = Math.max(0, Math.min(1, (T - st.modeT) / 700));
    if (st.mode === 'beams') {
      if (st.layers.bubbles) drawDemand(T, 1);
      drawBeams(T); drawPulses(T);
    } else if (st.mode === 'demand') drawDemand(T, grow);
    else if (st.mode === 'flows') drawFlows(T);
    else { drawHeat(T); drawPulses(T); }
    drawLabels();
  }

  /** Nearest city with a tooltip within `radius` px of a screen point. */
  function hitTest(x, y, names, radius = 16) {
    let best = null, bestD = radius;
    for (const c of names) {
      if (!visible(CITIES[c])) continue;
      const p = proj(CITIES[c]);
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  }

  return { resize, draw, hitTest, project, size: () => ({ W, H }) };
}
