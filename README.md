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

## What's on the page

The whole **P-07 · Talent map** page from Figma: the live map at the top, then Rankings, "Your skills on the map", "Live, but never personal", the final call to action and the footer.

### The map

| Area | Behaviour |
|---|---|
| Globe | Drag to spin, with momentum. **Ctrl/⌘ + scroll** or a trackpad pinch zooms; a plain scroll keeps scrolling the page. On phones a sideways swipe spins and a vertical swipe scrolls. It turns slowly on its own until you touch it, and pauses when scrolled out of view. |
| View tabs | Live beams · Job demand (bubbles by city) · Talent flows (thick arcs with counts) · Skill hotspots (Ghana heat map). |
| Tool rail | Globe view · Flat map · Focus on Ghana · Zoom in / out (62%–1400%; the buttons grey out at each end) · Auto tour · Layers. Pressing Flat map, Focus on Ghana or Layers again undoes it. |
| Zoom chip | Shows the zoom %, with Reset. |
| Layers panel | 8 working switches: talent beams, arrival rings, Ghana pulses, demand bubbles, city labels, country borders, graticule, day and night. Reset to default; ✕, Layers again or Esc closes it. |
| Auto tour (kiosk) | Fills the screen, hides the page, steps through 3 stories every 6 s and loops. Esc or **Exit tour** leaves it. |
| Legend | Live / 7 days / 30 days range, and the four event types toggle on and off. |
| Cities | Hover a city (tap on phones) for its card. Click a Ghanaian city to fly in, select it and show its region in the left panel. |

### Keyboard

- `← → ↑ ↓` spin and tilt while the globe has focus (click it or Tab to it).
- `+` `−` zoom · `F` flat map · `G` Ghana · `L` layers · `T` tour · `0` reset (while the map is on screen).
- `Esc` exits the tour, closes the layers panel, the mobile menu or a dialog.

### Kiosk links (event screens)

- `?kiosk` starts the tour straight away.
- `?idle=60` starts the tour after 60 s with no input.

### The rest of the page

- **Rankings:** This week / This month / This year, and "See the full list" on each card (top 7 ↔ top 10).
- **Your skills on the map:** a preview for a sample talent. Click (or Enter on) a spot on the mini map to fly the live map to that city.
- **Links:** every link is set in `src/config.js`. A `#section` value scrolls on this page, a URL opens it, and an empty value shows a "Coming soon" dialog, so no click is ever dead. Fill in the URLs as the rest of the site goes live.
- **Nav:** collapses into a menu below 1180px and turns solid once you scroll past the map.

## Project layout

```
index.html            markup for the page, panels, rail and kiosk overlay
src/main.js           state, camera, interactions, keyboard, boot
src/map/renderer.js   canvas drawing (d3-geo): globe, flat map, beams, bubbles, flows, heat, labels
src/ui/panels.js      region, jobs, ticker, counters, layers panel, toast
src/ui/tour.js        kiosk tour
src/sections/         links + Coming soon dialog + mobile menu, rankings, skills preview
src/config.js         where every link goes
src/data/sample.js    sample data: cities, beams, demand, flows, ranges, tour steps, layers
src/data/geo.json     simplified Natural Earth land and African countries
tests/e2e.mjs         96 checks: every control, link, shortcut, kiosk link, phone and reduced motion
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

Screenshots of each state are saved to `tests/screens/`.

## Deploy

Pushing to `main` builds the site and publishes it to GitHub Pages (`.github/workflows/pages.yml`). Turn Pages on under **Settings → Pages → Source: GitHub Actions**.

Map data: Natural Earth (public domain), via world-atlas.
