# Interactive talent map

A live 3D map of Ghanaian talent for the **Ghana Talent Hub** landing page. Every beam is a Ghanaian talent matched to a job somewhere in Africa or beyond. It's town level only, shown 15 minutes late, with no names.

It's the coded version of **P-07 v2 · Talent map** in the Figma file *Gh Design system · Talents*.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static site in dist/
npm run preview   # serve dist/
```

## What it does

| Area | Behaviour |
|---|---|
| Globe | Drag to spin (with momentum), scroll to zoom, ← → ↑ ↓ to spin and tilt. It turns slowly on its own until you touch it. |
| View tabs | Live beams · Job demand (bubbles by city) · Talent flows (thick arcs with counts) · Skill hotspots (Ghana heat map). |
| Tool rail | Globe view · Flat map (Natural Earth) · Focus on Ghana · Zoom in / out (62%–1400%, with a zoom chip and Reset) · Auto tour · Layers. |
| Layers panel | 8 switches: talent beams, arrival rings, Ghana pulses, demand bubbles, city labels, country borders, graticule, day and night. Reset to default. |
| Auto tour (kiosk) | Hides the page chrome, then steps through 3 stories every 6 s and loops. Esc or **Exit tour** leaves it. |
| Legend | Live / 7 days / 30 days range, and four event types you can toggle (skill verified, assessment, match, first job). |
| Tooltips | Hover a city for its card. Click a Ghanaian city to focus on Ghana and select its region. |

### Keyboard

`← → ↑ ↓` spin · `+` `−` zoom · `F` flat map · `G` Ghana · `L` layers · `T` tour · `0` reset · `Esc` close or exit.

### Kiosk links (event screens)

- `?kiosk` starts the tour straight away.
- `?idle=60` starts the tour after 60 s with no input. Any touch stops it.

## Project layout

```
index.html            markup for the page, panels, rail and kiosk overlay
src/main.js           state, camera, interactions, keyboard, boot
src/map/renderer.js   canvas drawing (d3-geo): globe, flat map, beams, bubbles, flows, heat, labels
src/ui/panels.js      region, jobs, ticker, counters, layers panel, toast
src/ui/tour.js        kiosk tour
src/data/sample.js    sample data: cities, beams, demand, flows, ranges, tour steps, layers
src/data/geo.json     simplified Natural Earth land and African countries
tests/smoke.mjs       clicks every tool in Chromium and fails on any page error
```

## Data and privacy

`src/data/sample.js` is **sample data**, and the page says so. When the live feed is ready, swap that module for an API client with the same shapes. Keep these rules server-side:

- town or region level only
- a 15-minute delay
- groups under 5 hidden
- under-18s appear in counts only

## Colours

| Event | Colour |
|---|---|
| Skill verified | `#A8E063` lime |
| Assessment | `#7CC6FF` sky |
| Match | `#FFD86B` gold |
| First job | `#FF8A65` coral |

Text never takes a series colour. Glass panels are `rgba(6,18,11,.66)` with a white 8% border and a 20px blur, on a `#030906` stage.

## Tests

```bash
npx playwright install chromium   # once
npm run build && npm test
```

## Deploy

Pushing to `main` builds the site and publishes it to GitHub Pages (`.github/workflows/pages.yml`). Turn Pages on under **Settings → Pages → Source: GitHub Actions**.

Map data: Natural Earth (public domain), via world-atlas.
