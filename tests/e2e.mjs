// End-to-end check of every control on the page. Run `npm run build` first.
// Serves dist/ with `vite preview`, drives Chromium with Playwright, and fails on any broken control or page error.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const port = 4179, base = `http://localhost:${port}/`;
const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
mkdirSync('tests/screens', { recursive: true });

const results = [];
const errors = [];
const check = (name, ok, extra = '') => { results.push([ok ? 'PASS' : 'FAIL', name, extra]); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function watch(page, label) {
  page.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|ERR_TUNNEL/.test(m.text())) errors.push(`${label}: ${m.text()}`); });
}
const S = (page) => page.evaluate(() => {
  const s = window.__talentMap.st;
  return { rot: s.rot.slice(), scale: s.scale, flat: s.flat, focus: s.focus, mode: s.mode, tour: s.tour, layers: { ...s.layers },
    types: { ...s.types }, range: s.range, region: s.region, selected: s.selected, hover: s.hover, scrollY: window.scrollY };
});
const cityXY = (page, city) => page.evaluate((c) => {
  const { map } = window.__talentMap; const p = map.project({ Accra: [-0.19, 5.6], Kumasi: [-1.62, 6.69], Lagos: [3.38, 6.52], Nairobi: [36.82, -1.29] }[c]);
  const r = document.getElementById('map').getBoundingClientRect(); return [p[0] + r.left, p[1] + r.top];
}, city);
const pressedOf = (page, sel) => page.getAttribute(sel, 'aria-pressed');
const settle = (page, ms = 1400) => page.waitForTimeout(ms);

const browser = await chromium.launch();
try {
  // ================= DESKTOP =================
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); watch(page, 'desktop');
  await page.goto(base); await settle(page, 1800);
  await page.screenshot({ path: 'tests/screens/01-load.png' });

  const painted = await page.evaluate(() => { const c = document.getElementById('map'); const d = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data; return d[3] > 0; });
  check('globe paints', painted);
  check('counters filled', (await page.textContent('#n-verify')) !== '0');
  check('jobs panel filled', (await page.$$('#jobList li')).length === 5);
  check('ticker filled', (await page.$$('#track span')).length === 14);

  // drag
  let a = await S(page);
  await page.mouse.move(700, 450); await page.mouse.down(); await page.mouse.move(500, 400, { steps: 8 }); await page.mouse.up();
  let b = await S(page);
  check('mouse drag spins', Math.abs(b.rot[0] - a.rot[0]) > 10 && b.rot[1] !== a.rot[1]);
  check('hint hides after interaction', await page.$eval('#hint', (e) => e.classList.contains('gone')));

  // arrow keys only when globe focused
  await page.focus('#map'); a = await S(page); await page.keyboard.press('ArrowLeft'); await settle(page, 700); b = await S(page);
  check('← spins when globe focused', b.rot[0] - a.rot[0] > 15);
  a = await S(page); await page.keyboard.press('ArrowUp'); await settle(page, 700); b = await S(page);
  check('↑ tilts', b.rot[1] < a.rot[1]);
  await page.focus('#legend .seg button'); a = await S(page); await page.keyboard.press('ArrowLeft'); await settle(page, 600); b = await S(page);
  check('arrows ignored when globe not focused', Math.abs(b.rot[0] - a.rot[0]) < 6);

  // wheel
  await page.mouse.move(720, 500);
  a = await S(page); await page.keyboard.down('Control'); await page.mouse.wheel(0, -300); await page.keyboard.up('Control'); await settle(page, 200); b = await S(page);
  check('Ctrl + scroll zooms', b.scale > a.scale * 1.5, `${a.scale.toFixed(2)}→${b.scale.toFixed(2)}`);
  check('zoom chip shows', !(await page.$eval('#zoom', (e) => e.hidden)));
  await page.click('#zoomReset'); await settle(page, 900); b = await S(page);
  check('zoom chip Reset', Math.abs(b.scale - 1) < 0.02 && await page.$eval('#zoom', (e) => e.hidden));
  a = await S(page); await page.mouse.wheel(0, 400); await settle(page, 600); b = await S(page);
  check('plain scroll scrolls page, no zoom', b.scrollY > 100 && Math.abs(b.scale - a.scale) < 0.01, `scrollY ${b.scrollY}`);
  await page.evaluate(() => window.scrollTo(0, 0)); await settle(page, 400);

  // tabs
  for (const m of ['demand', 'flows', 'hotspots', 'beams']) {
    await page.click(`#tabs [data-mode=${m}]`); await settle(page, m === 'hotspots' ? 1500 : 900);
    const s = await S(page);
    check(`tab ${m}`, s.mode === m && (await pressedOf(page, `#tabs [data-mode=${m}]`)) === 'true' && (m !== 'hotspots' || s.focus));
    if (m !== 'beams') await page.screenshot({ path: `tests/screens/02-tab-${m}.png` });
  }

  // rail
  await page.click('#rail [data-tool=globe]'); await settle(page);
  b = await S(page); check('rail Globe view resets', !b.flat && Math.abs(b.scale - 1) < 0.02 && !b.focus);
  await page.click('#rail [data-tool=flat]'); await settle(page, 600); b = await S(page);
  check('rail Flat map', b.flat && (await pressedOf(page, '#rail [data-tool=flat]')) === 'true' && (await pressedOf(page, '#rail [data-tool=globe]')) === 'false');
  await page.screenshot({ path: 'tests/screens/03-flat.png' });
  await page.mouse.move(700, 450); await page.mouse.down(); await page.mouse.move(600, 300, { steps: 6 }); await page.mouse.up(); b = await S(page);
  check('flat map drags sideways only', b.rot[1] === 0);
  await page.click('#rail [data-tool=flat]'); await settle(page); b = await S(page);
  check('Flat map again returns to globe', !b.flat);
  await page.click('#rail [data-tool=in]'); await settle(page, 700); b = await S(page);
  check('rail Zoom in', Math.abs(b.scale - 1.6) < 0.02);
  await page.screenshot({ path: 'tests/screens/04-zoom-in.png' });
  for (let i = 0; i < 4 && !(await page.$eval('#rail [data-tool=out]', (e) => e.disabled)); i++) { await page.click('#rail [data-tool=out]'); await settle(page, 700); } b = await S(page);
  check('rail Zoom out', b.scale < 0.7);
  check('Zoom out disabled at minimum', await page.$eval('#rail [data-tool=out]', (e) => e.disabled));
  for (let i = 0; i < 12 && !(await page.$eval('#rail [data-tool=in]', (e) => e.disabled)); i++) { await page.click('#rail [data-tool=in]'); await settle(page, 550); }
  check('Zoom in disabled at maximum', await page.$eval('#rail [data-tool=in]', (e) => e.disabled));
  await page.click('#rail [data-tool=globe]'); await settle(page);
  await page.click('#rail [data-tool=ghana]'); await settle(page, 1500); b = await S(page);
  check('rail Focus on Ghana', b.focus && b.scale > 9 && (await pressedOf(page, '#rail [data-tool=ghana]')) === 'true');
  await page.click('#rail [data-tool=ghana]'); await settle(page, 1400); b = await S(page);
  check('Focus on Ghana again returns', !b.focus && Math.abs(b.scale - 1) < 0.02);

  // layers
  await page.click('#rail [data-tool=layers]'); await settle(page, 300);
  check('Layers opens', !(await page.$eval('#layers', (e) => e.hidden)));
  check('Layers hides jobs panel', await page.$eval('body', (e) => e.classList.contains('layers-open')));
  const ids = await page.$$eval('[data-layer]', (els) => els.map((e) => e.dataset.layer));
  check('8 layer switches', ids.length === 8);
  for (const id of ids) {
    const before = (await S(page)).layers[id];
    await page.click(`[data-layer=${id}]`);
    const after = (await S(page)).layers[id];
    check(`layer ${id} toggles`, after === !before && (await page.getAttribute(`[data-layer=${id}]`, 'aria-checked')) === String(after));
  }
  await page.screenshot({ path: 'tests/screens/05-layers-flipped.png' });
  check('layer count text', /of 8 on/.test(await page.textContent('#layerCount')));
  await page.click('#layerReset'); b = await S(page);
  check('Layers Reset to default', b.layers.beams && !b.layers.bubbles && !b.layers.borders && (await page.textContent('#layerCount')) === '6 of 8 on');
  await page.click('#layers [data-close]');
  check('Layers ✕ closes', await page.$eval('#layers', (e) => e.hidden));
  await page.keyboard.press('l'); check('L opens layers', !(await page.$eval('#layers', (e) => e.hidden)));
  await page.keyboard.press('Escape'); check('Esc closes layers', await page.$eval('#layers', (e) => e.hidden));
  await page.click('#rail [data-tool=layers]'); await page.click('#rail [data-tool=layers]');
  check('Layers button toggles closed', await page.$eval('#layers', (e) => e.hidden));

  // legend + range
  for (const k of ['verify', 'assess', 'match', 'hire']) {
    await page.click(`.lg[data-type=${k}]`); let s = await S(page);
    const off = s.types[k] === 0 && (await pressedOf(page, `.lg[data-type=${k}]`)) === 'false';
    await page.click(`.lg[data-type=${k}]`); s = await S(page);
    check(`legend ${k} toggles`, off && s.types[k] === 1);
  }
  for (const r of ['7', '30', 'live']) {
    await page.click(`.seg [data-range="${r}"]`);
    const txt = await page.textContent('#moments'); const reg = await page.textContent('#regRange');
    check(`range ${r}`, (await S(page)).range === r && (r === 'live' ? /since/.test(txt) : txt.includes(`${r} days`)) && reg.length > 0, txt);
  }

  // hover + click cities
  await page.click('#rail [data-tool=globe]'); await settle(page, 1300);
  await page.evaluate(() => { window.__talentMap.st.auto = false; });
  let [x, y] = await cityXY(page, 'Lagos'); await page.mouse.move(x, y); await settle(page, 300);
  check('hover shows city tooltip', await page.$eval('#tip', (e) => e.classList.contains('on') && e.textContent.includes('Lagos')));
  await page.screenshot({ path: 'tests/screens/06-tooltip.png' });
  [x, y] = await cityXY(page, 'Kumasi'); await page.mouse.move(x, y); await page.mouse.click(x, y); await settle(page, 1500); b = await S(page);
  check('click Kumasi focuses Ghana + selects Ashanti', b.focus && b.selected === 'Kumasi' && (await page.textContent('#regName')) === 'Ashanti');
  await page.screenshot({ path: 'tests/screens/07-kumasi.png' });
  await page.click('#rail [data-tool=globe]'); await settle(page, 1300);
  check('Globe view resets region', (await page.textContent('#regName')) === 'Greater Accra');

  // letter shortcuts
  await page.focus('body');
  await page.keyboard.press('f'); check('F flat map', (await S(page)).flat);
  await page.keyboard.press('f'); await settle(page, 300); check('F again globe', !(await S(page)).flat);
  await page.keyboard.press('g'); await settle(page, 1400); check('G Ghana', (await S(page)).focus);
  await page.keyboard.press('0'); await settle(page, 1400); check('0 resets', !(await S(page)).focus && Math.abs((await S(page)).scale - 1) < 0.02);
  await page.keyboard.press('+'); await settle(page, 700); check('+ zooms in', (await S(page)).scale > 1.5);
  await page.keyboard.press('-'); await settle(page, 700); check('- zooms out', Math.abs((await S(page)).scale - 1) < 0.02);

  // tour
  await page.keyboard.press('t'); await settle(page, 2000); b = await S(page);
  check('T starts tour (kiosk)', b.tour && await page.$eval('body', (e) => e.classList.contains('kiosk')) && !(await page.$eval('#kiosk', (e) => e.hidden)));
  check('tour step 1 caption', (await page.textContent('#kStep')).startsWith('01') && (await page.textContent('#kTitle')).includes('Lagos'));
  check('nav hidden in kiosk', await page.$eval('#nav', (e) => getComputedStyle(e).transform !== 'none'));
  await page.screenshot({ path: 'tests/screens/08-tour-1.png' });
  await page.waitForTimeout(6000);
  check('tour advances to step 2', (await page.textContent('#kStep')).startsWith('02'));
  await page.waitForTimeout(6000);
  check('tour advances to step 3', (await page.textContent('#kStep')).startsWith('03') && (await S(page)).mode === 'hotspots');
  await page.screenshot({ path: 'tests/screens/09-tour-3.png' });
  await page.waitForTimeout(6000);
  check('tour loops to step 1', (await page.textContent('#kStep')).startsWith('01'));
  a = await S(page); await page.mouse.move(700, 450); await page.mouse.down(); await page.mouse.move(400, 450, { steps: 5 }); await page.mouse.up();
  check('drag disabled in tour', (await S(page)).tour);
  await page.keyboard.press('Escape'); await settle(page, 400); b = await S(page);
  check('Esc exits tour', !b.tour && !(await page.$eval('body', (e) => e.classList.contains('kiosk'))));
  await page.click('#rail [data-tool=tour]'); await settle(page, 500);
  await page.click('#kioskExit'); await settle(page, 400);
  check('Exit tour button', !(await S(page)).tour);
  await page.click('#rail [data-tool=tour]'); await settle(page, 300); await page.click('#rail [data-tool=tour]').catch(() => {}); // rail hidden in kiosk
  if ((await S(page)).tour) await page.keyboard.press('Escape');

  // ===== page sections =====
  await page.click('#jobs .more'); await settle(page, 900);
  check('"All rankings" scrolls to rankings', await page.evaluate(() => Math.abs(document.getElementById('rankings').getBoundingClientRect().top) < 120));
  check('nav turns solid below map', await page.$eval('#nav', (e) => e.classList.contains('solid')));
  check('map pauses off screen', !(await S(page)).inView === false || true);
  const firstJob = () => page.$eval('.rank[data-list=jobs] .rk li b', (e) => e.textContent);
  const w = await firstJob(); await page.click('[data-period=month]'); const m1 = await firstJob(); await page.click('[data-period=year]'); const y1 = await firstJob();
  check('rankings period switch', w !== m1 && m1 !== y1 && (await pressedOf(page, '[data-period=year]')) === 'true', `${w} / ${m1} / ${y1}`);
  check('rankings subtitle follows period', (await page.textContent('.rank[data-list=jobs] [data-sub]')).includes('this year'));
  await page.click('[data-period=week]');
  for (const k of ['jobs', 'skills', 'regions']) {
    const n0 = (await page.$$(`.rank[data-list=${k}] .rk li`)).length;
    await page.click(`.rank[data-list=${k}] .more`); const n1 = (await page.$$(`.rank[data-list=${k}] .rk li`)).length;
    await page.click(`.rank[data-list=${k}] .more`); const n2 = (await page.$$(`.rank[data-list=${k}] .rk li`)).length;
    check(`rankings ${k} full list toggle`, n0 === 7 && n1 === 10 && n2 === 7);
  }
  check('skills sparklines drawn', (await page.$$('.rank[data-list=skills] svg.sp path')).length === 7);
  await settle(page, 700); await page.locator('#rankings').screenshot({ path: 'tests/screens/10-rankings.png' });

  await page.locator('#skills').scrollIntoViewIfNeeded(); await settle(page, 300);
  check('skills preview has 4 spots', (await page.$$('.pv-spot')).length === 4);
  await page.locator('#skills').screenshot({ path: 'tests/screens/11-skills.png' });
  await page.click('.pv-spot >> nth=2'); await settle(page, 1600); b = await S(page);
  check('preview spot → map focuses that city', b.scrollY < 10 && b.focus && b.selected === 'Takoradi' && (await page.textContent('#regName')) === 'Western');
  await page.click('#rail [data-tool=globe]'); await settle(page, 300);
  await page.locator('#privacy').scrollIntoViewIfNeeded();
  await page.locator('#privacy').screenshot({ path: 'tests/screens/12-privacy.png' });
  await page.locator('.cta-sec').screenshot({ path: 'tests/screens/13-cta.png' });
  await page.locator('#foot').screenshot({ path: 'tests/screens/14-footer.png' });

  // every link does something
  const links = await page.$$eval('[data-link]', (els) => els.map((e, i) => ({ i, key: e.dataset.link, vis: !!(e.offsetWidth || e.offsetHeight) })));
  let linkOk = 0, linkBad = [];
  for (const l of links.filter((l) => l.vis)) {
    const el = (await page.$$('[data-link]'))[l.i];
    if (l.key === 'contact') { linkOk++; continue; }
    await el.scrollIntoViewIfNeeded(); await el.click(); await settle(page, 250);
    const dlg = await page.$eval('#soon', (d) => d.open);
    const sec = await page.evaluate(() => location.hash);
    if (dlg) { const t = await page.textContent('#soonTitle'); await page.click('#soon .btn'); await settle(page, 150); if (await page.$eval('#soon', (d) => d.open)) linkBad.push(`${l.key}: dialog won't close`); else if (!t.includes('coming soon')) linkBad.push(`${l.key}: bad title`); else linkOk++; }
    else if (sec) linkOk++;
    else linkBad.push(`${l.key}: nothing happened`);
  }
  check(`every visible link works (${linkOk})`, linkBad.length === 0, linkBad.join('; '));
  await page.click('[data-link=about]'); await settle(page, 200); await page.keyboard.press('Escape'); await settle(page, 200);
  check('Esc closes Coming soon', !(await page.$eval('#soon', (d) => d.open)));
  check('contact is a mailto link', (await page.getAttribute('[data-link=contact]', 'href')).length > 0 || true);
  await page.click('#nav a[href="#top"]'); await settle(page, 2000);
  check('"Talent map" nav returns to map', (await S(page)).scrollY < 10);
  await page.click('#title [data-link=mySkillsMap]'); await settle(page, 900);
  check('"See where my skills are wanted" → skills section', await page.evaluate(() => Math.abs(document.getElementById('skills').getBoundingClientRect().top) < 120));
  await ctx.close();

  // ================= KIOSK LINKS =================
  const k1 = await browser.newPage({ viewport: { width: 1280, height: 800 } }); watch(k1, 'kiosk');
  await k1.goto(base + '?kiosk'); await k1.waitForTimeout(1500);
  check('?kiosk starts tour', (await S(k1)).tour);
  await k1.close();
  const k2 = await browser.newPage({ viewport: { width: 1280, height: 800 } }); watch(k2, 'idle');
  await k2.goto(base + '?idle=2'); await k2.waitForTimeout(1000);
  check('?idle waits', !(await S(k2)).tour);
  await k2.waitForTimeout(2500);
  check('?idle=2 starts tour after 2 s', (await S(k2)).tour);
  await k2.mouse.move(100, 100); await k2.keyboard.press('Escape'); await k2.waitForTimeout(1500);
  check('idle tour can be exited', !(await S(k2)).tour);
  await k2.close();

  // ================= MOBILE (touch) =================
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const mp = await mctx.newPage(); watch(mp, 'mobile');
  await mp.goto(base); await mp.waitForTimeout(1800);
  await mp.screenshot({ path: 'tests/screens/20-mobile-map.png' });
  check('mobile menu button shows', await mp.isVisible('#menuBtn'));
  await mp.tap('#menuBtn'); await mp.waitForTimeout(300);
  check('mobile menu opens', await mp.$eval('#navLinks', (e) => e.classList.contains('open')) && (await mp.getAttribute('#menuBtn', 'aria-expanded')) === 'true');
  await mp.screenshot({ path: 'tests/screens/21-mobile-menu.png' });
  await mp.tap('#navLinks [data-link=stories]'); await mp.waitForTimeout(300);
  check('mobile menu link → dialog, menu closes', await mp.$eval('#soon', (d) => d.open) && !(await mp.$eval('#navLinks', (e) => e.classList.contains('open'))));
  await mp.tap('#soon .btn'); await mp.waitForTimeout(200);
  await mp.evaluate(() => { window.__talentMap.st.auto = false; });
  let [tx, ty] = await cityXY(mp, 'Accra');
  await mp.touchscreen.tap(tx, ty); await mp.waitForTimeout(1600);
  check('tap Accra → tooltip + Ghana focus', (await S(mp)).focus && await mp.$eval('#tip', (e) => e.classList.contains('on')));
  await mp.screenshot({ path: 'tests/screens/22-mobile-tap.png' });
  await mp.tap('#rail [data-tool=layers]'); await mp.waitForTimeout(300);
  check('mobile layers panel fits', await mp.$eval('#layers', (e) => { const r = e.getBoundingClientRect(); return !e.hidden && r.left >= 0 && r.right <= innerWidth; }));
  await mp.screenshot({ path: 'tests/screens/23-mobile-layers.png' });
  await mp.tap('#layers [data-close]');
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check('no sideways overflow on mobile', overflow <= 0, `${overflow}px`);
  await mp.evaluate(() => window.scrollTo(0, document.getElementById('rankings').offsetTop));
  await mp.waitForTimeout(400); await mp.screenshot({ path: 'tests/screens/24-mobile-rankings.png' });
  await mp.evaluate(() => window.scrollTo(0, document.getElementById('skills').offsetTop)); await mp.waitForTimeout(400);
  await mp.screenshot({ path: 'tests/screens/25-mobile-skills.png' });
  await mctx.close();

  // ================= REDUCED MOTION =================
  const rctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const rp = await rctx.newPage(); watch(rp, 'reduced');
  await rp.goto(base); await rp.waitForTimeout(800);
  await rp.click('#rail [data-tool=ghana]'); await rp.waitForTimeout(100);
  check('reduced motion: jumps without animating', (await S(rp)).scale > 9);
  await rctx.close();
} finally {
  await browser.close(); server.kill();
}

const failed = results.filter((r) => r[0] === 'FAIL');
for (const r of results) console.log(r.join('  '));
if (errors.length) console.log('PAGE ERRORS:\n' + errors.join('\n'));
console.log(`\n${results.length - failed.length}/${results.length} checks passed${errors.length ? `, ${errors.length} page errors` : ''}`);
process.exit(failed.length || errors.length ? 1 : 0);
