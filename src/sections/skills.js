import * as d3 from 'd3';
import geo from '../data/geo.json';
import { CITIES, SKILLS_PREVIEW } from '../data/sample.js';

/** "Your skills on the map" preview card: a small Ghana map with hoverable, focusable spots. */
export function initSkillsPreview({ onSpot } = {}) {
  const P = SKILLS_PREVIEW;
  document.getElementById('pvAv').textContent = P.initials;
  document.getElementById('pvName').textContent = P.name;
  document.getElementById('pvMeta').textContent = P.meta;
  document.getElementById('pvNext').textContent = `Next best skill: ${P.next[0]}`;
  document.getElementById('pvNextSub').textContent = P.next[1];

  const svg = d3.select('#pvSvg');
  const W = 560, H = 340;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid meet');
  const g = geo.af.find((f) => f.n === 'Ghana');
  const ghana = { type: 'Feature', geometry: { type: g.t, coordinates: g.c } };
  const proj = d3.geoMercator().fitExtent([[150, 18], [W - 150, H - 18]], ghana);
  svg.append('path').attr('d', d3.geoPath(proj)(ghana)).attr('fill', '#2F7A47').attr('stroke', '#FFD86B').attr('stroke-width', 1.6)
    .attr('filter', 'drop-shadow(0 0 8px rgba(255,216,107,.45))');

  const max = Math.max(...P.spots.map((s) => s[2]));
  // label sides chosen so cards never cover each other
  const side = { Accra: [1, 1], Kumasi: [-1, 0], Takoradi: [-1, -1], Tamale: [1, -1] };
  P.spots.forEach(([city, skill, roles], i) => {
    const [x, y] = proj(CITIES[city]);
    const r = 8 + 22 * Math.sqrt(roles / max);
    const grp = svg.append('g').attr('class', 'pv-spot').attr('tabindex', 0).attr('role', 'button')
      .attr('aria-label', `${city}: ${skill}, ${roles} roles. Show on the live map`);
    grp.append('circle').attr('class', 'halo').attr('cx', x).attr('cy', y).attr('r', r + 8).attr('fill', 'rgba(255,216,107,.18)').attr('opacity', 0.4);
    grp.append('circle').attr('cx', x).attr('cy', y).attr('r', r).attr('fill', 'rgba(255,216,107,.28)').attr('stroke', 'rgba(255,216,107,.8)');
    grp.append('circle').attr('cx', x).attr('cy', y).attr('r', 3.5).attr('fill', '#FFD86B');
    const [sx, sy] = side[city] || [1, 0];
    const lw = 150, lh = 38;
    const lx = sx > 0 ? x + r + 6 : x - r - 6 - lw, ly = y - lh / 2 + sy * 18;
    const lab = grp.append('g').attr('class', 'lab');
    lab.append('rect').attr('x', lx).attr('y', ly).attr('width', lw).attr('height', lh).attr('rx', 8);
    lab.append('text').attr('x', lx + 10).attr('y', ly + 16).text(city);
    lab.append('text').attr('class', 's').attr('x', lx + 10).attr('y', ly + 30).text(`${skill} · ${roles} roles`);
    const go = () => onSpot?.(city);
    grp.on('click', go).on('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    grp.style('animation-delay', `${i * 80}ms`);
  });
}
