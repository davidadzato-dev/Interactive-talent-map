// Smoke test (run `npm run build` first): serves dist/ with `vite preview`, clicks through every tool and fails on any page error.
// Needs Playwright: npx playwright install chromium
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const port = 4179;
const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
mkdirSync('tests/screens', { recursive: true });
const errors = [];
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|net::/.test(m.text())) errors.push(m.text()); });
  await page.goto(`http://localhost:${port}/`);
  await page.waitForTimeout(2000);
  const shot = (n) => page.screenshot({ path: `tests/screens/${n}.png` });
  await shot('01-globe');
  await page.mouse.move(720, 450); await page.mouse.down(); await page.mouse.move(520, 430, { steps: 10 }); await page.mouse.up();
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(800); await shot('02-spun');
  await page.click('#tabs [data-mode=flows]'); await page.waitForTimeout(1800); await shot('03-flows');
  await page.click('#tabs [data-mode=beams]');
  await page.click('#rail [data-tool=flat]'); await page.waitForTimeout(800); await shot('04-flat');
  await page.click('#rail [data-tool=globe]'); await page.click('#rail [data-tool=in]'); await page.waitForTimeout(900); await shot('05-zoom-in');
  await page.click('#rail [data-tool=out]'); await page.click('#rail [data-tool=out]'); await page.waitForTimeout(900); await shot('06-zoom-out');
  await page.click('#rail [data-tool=ghana]'); await page.waitForTimeout(1600); await shot('07-ghana');
  await page.click('#rail [data-tool=globe]'); await page.waitForTimeout(1300);
  await page.click('#rail [data-tool=layers]'); await page.waitForTimeout(300);
  await page.click('[data-layer=bubbles]'); await page.click('[data-layer=borders]'); await page.waitForTimeout(500); await shot('08-layers');
  await page.keyboard.press('Escape');
  await page.click('#rail [data-tool=tour]'); await page.waitForTimeout(2200); await shot('09-tour-1');
  await page.waitForTimeout(6000); await shot('10-tour-2');
  await page.waitForTimeout(6000); await shot('11-tour-3');
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  const st = await page.evaluate(() => ({ tour: window.__talentMap.st.tour, kiosk: document.body.classList.contains('kiosk') }));
  if (st.tour || st.kiosk) errors.push('Esc did not exit the tour');
  await page.setViewportSize({ width: 400, height: 820 }); await page.waitForTimeout(1200); await shot('12-mobile');
} finally {
  await browser.close(); server.kill();
}
if (errors.length) { console.error('FAIL', errors); process.exit(1); }
console.log('PASS · screenshots in tests/screens/');
