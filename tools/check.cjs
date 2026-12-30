// Whole-page check: opens the page in a hidden headless Chrome at desktop and phone width, scrolls it from top
// to bottom, and fails on anything a visitor would notice as broken.
//
//   python3 -m http.server 8112 --bind 127.0.0.1        (from the repo folder, once)
//   NODE_PATH=$(npm root -g) node tools/check.cjs [--base URL] [--sound]
//
// It reports: page errors, files that did not load, scenes that threw, a scene hook with no scene behind it,
// sideways overflow, hosts other than the page's own and Google Fonts, a version that does not match the
// newest release note, and a cursor dot that does not follow the mouse. Exit code 1 when any of them is found.
// With --sound it also presses the sound button, starts every sound bed in turn and measures its level, and walks
// every scene from start to end in small steps so that each one-shot sound fires once. Nobody can hear a hidden
// browser, so this only proves that the sound code runs and that no bed is silent or far louder than the others.
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.error('playwright not found: run with NODE_PATH=$(npm root -g)'); process.exit(2); }
const i = process.argv.indexOf('--base');
const base = i < 0 ? 'http://127.0.0.1:8112/' : process.argv[i + 1];
const OK_HOSTS = [new URL(base).host, 'fonts.googleapis.com', 'fonts.gstatic.com'];

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const problems = [];
  for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 780 }]]) {
    const ctx = await browser.newContext({ viewport, isMobile: name === 'phone', hasTouch: name === 'phone' });
    const page = await ctx.newPage();
    const bad = (what) => problems.push(`${name}: ${what}`);
    page.on('pageerror', (e) => bad(`page error: ${String(e).split('\n')[0]}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad(`console: ${m.text().slice(0, 200)}`); });
    page.on('requestfailed', (r) => bad(`did not load: ${r.url()}`));
    page.on('response', (r) => { if (r.status() >= 400) bad(`${r.status()}: ${r.url()}`); });
    page.on('request', (r) => { const u = new URL(r.url()); if (u.protocol.startsWith('http') && !OK_HOSTS.includes(u.host)) bad(`other host: ${u.host}`); });
    const resp = await page.goto(base, { waitUntil: 'load' });
    if (!resp || !resp.ok() || !(await page.evaluate(() => !!window.LIFE))) { bad(`the page did not load from ${base} (status ${resp ? resp.status() : 'none'})`); await ctx.close(); continue; }
    await page.waitForTimeout(800);
    // The cursor: with a mouse a dot follows it, swells on a button and hides the arrow. A phone has no dot.
    if (name === 'phone') { if (await page.evaluate(() => !!document.querySelector('.cur'))) bad('the cursor dot is drawn on a phone'); }
    else {
      const box = await page.locator('#menu-btn').boundingBox();
      await page.mouse.move(box.x - 200, box.y + 200);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(300);
      const cur = await page.evaluate(() => { const d = document.querySelector('.cur-dot'); return d ? `${getComputedStyle(d).opacity} ${d.classList.contains('on')} ${getComputedStyle(document.body).cursor}` : 'missing'; });
      if (cur !== '1 true none') bad(`cursor dot on the menu button: expected "1 true none" (shown, swollen, arrow hidden), got "${cur}"`);
    }
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += viewport.height * 2.5) { // every scene gets several frames on the way down
      await page.evaluate((v) => scrollTo(0, v), y);
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({
      over: document.documentElement.scrollWidth - innerWidth,
      dead: window.LIFE.hooks.filter((h) => h.dead).map((h) => h.el.dataset.scene),
      missing: [...document.querySelectorAll('[data-scene]')].map((el) => el.dataset.scene).filter((s) => !window.SCENES[s]),
      silent: [...document.querySelectorAll('[data-sound]')].map((el) => el.dataset.sound).filter((s) => !window.Sound.beds[s]),
      ver: window.LIFE.VER, note: window.LIFE.NOTES[0][0],
      imgs: [...document.images].filter((im) => im.complete && !im.naturalWidth).map((im) => im.src),
      scenes: window.LIFE.hooks.length, chapters: document.querySelectorAll('.chapter').length,
    }));
    if (r.over > 1) bad(`the page is ${r.over}px wider than the screen`);
    r.dead.forEach((s) => bad(`scene threw: ${s}`));
    r.missing.forEach((s) => bad(`no scene registered for data-scene="${s}"`));
    [...new Set(r.silent)].forEach((s) => bad(`no sound bed for data-sound="${s}"`));
    r.imgs.forEach((s) => bad(`broken picture: ${s}`));
    if (r.ver !== r.note) bad(`version ${r.ver} but the newest release note is ${r.note}`);
    console.log(`${name}: ${r.chapters} chapters, ${r.scenes} scenes running, page ${height}px tall, version ${r.ver}`);
    await ctx.close();
  }
  if (process.argv.includes('--sound')) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const bad = (what) => problems.push(`sound: ${what}`);
    page.on('pageerror', (e) => bad(`page error: ${String(e).split('\n')[0]}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad(`console: ${m.text().slice(0, 200)}`); });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForTimeout(600);
    await page.click('#sound');
    const r = await page.evaluate(async () => {
      const S = window.Sound, out = { state: S.ctx ? S.ctx.state : 'none', beds: [], walks: [] };
      if (!S.ctx) return out;
      const an = S.ctx.createAnalyser(); an.fftSize = 2048; S.master.connect(an);
      const buf = new Float32Array(an.fftSize);
      const rms = () => { an.getFloatTimeDomainData(buf); return Math.sqrt(buf.reduce((a, v) => a + v * v, 0) / buf.length); };
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      for (const name of Object.keys(S.beds)) {
        let err = null, level = 0;
        try { S.chapter(name); } catch (e) { err = String(e); }
        for (let k = 0; k < 14; k++) { await wait(150); level = Math.max(level, rms()); }
        out.beds.push({ name, err, level });
      }
      S.chapter(null);
      await wait(500);
      for (const h of window.LIFE.hooks) { // a slow scroll down through every scene: each one-shot crosses its mark once
        let err = null;
        try { for (let q = 0; q <= 1.0001; q += .004) h.sc.frame(q, q * 40, h.el, h.st); } catch (e) { err = String(e); }
        out.walks.push({ name: h.el.dataset.scene, err });
      }
      await wait(400);
      return out;
    });
    if (r.state !== 'running') bad(`the audio context is "${r.state}", not running`);
    const levels = r.beds.map((b) => b.level).sort((a, b) => a - b), mid = levels[Math.floor(levels.length / 2)] || 0;
    r.beds.forEach((b) => {
      if (b.err) bad(`bed ${b.name} threw: ${b.err}`);
      else if (b.level < .0005) bad(`bed ${b.name} is silent`);
      else if (b.level > mid * 4) bad(`bed ${b.name} is ${(b.level / mid).toFixed(1)} times louder than the middle one`);
    });
    r.walks.forEach((w) => { if (w.err) bad(`scene ${w.name} threw with sound on: ${w.err}`); });
    console.log(`sound: ${r.beds.length} beds started; levels ${r.beds.map((b) => `${b.name} ${b.level.toFixed(3)}`).join(', ')}`);
    await ctx.close();
  }
  await browser.close();
  const uniq = [...new Set(problems)];
  console.log(uniq.length ? `PROBLEMS (${uniq.length}):\n  ${uniq.join('\n  ')}` : 'no problems found');
  process.exit(uniq.length ? 1 : 0);
})();
