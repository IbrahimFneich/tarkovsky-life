// Exile, 1982 to 1986: one sideways take through the last four years of Tarkovsky's life. Biography, not a film:
// every place is a real one with its real date, and everybody in it is small, anonymous and seen from far off.
//
//   0    – .14   Moscow, 7 March 1982: a block of flats in the snow, a boy at a window, an aeroplane leaving. One by one
//                the other windows go dark; his grandmother comes to stand beside him
//   .14  – .25   the hill village of San Gregorio da Sassola at dusk, and the house without a roof on the slope below
//   .25  – .375  Milan, 10 July 1984: the table, the microphones, the reporters' backs, the flashes
//   .375 – .485  a cinema at home, at night: a bare letter rail, the last blank board carried down, the poster frames empty
//   .485 – .58   West Berlin in winter: the Wall, a watchtower behind it, one walker
//   .58  – .665  a pale flat shore in the north, a small film crew, the light going
//   .665 – .795  Paris, 19 January 1986: a street in the snow, one lit window high up with a man in it. A boy and his
//                grandmother walk to the door; it closes behind them, and the window holds two figures
//   .795 – .885  Cannes, May 1986: the steps, the bright door, one boy
//   .885 – 1     the Russian cemetery at Sainte-Geneviève-des-Bois, 29 December 1986 and after
//
// What holds it together: a lit window with a boy (Moscow, and again beside the cinema) and a lit window with a man
// (Italy, and Paris) are never in one picture, until in Paris one window holds both.
//
// The world. Each place is drawn in its own units: x = 0 is its middle, y = 0 its ground line, up is negative, and 1
// is U (the screen height, or 1.35 widths on a phone, so that subjects fit both shapes). A desktop sees about ±.8
// across and a phone ±.37, so a phone's camera pans much further (tele against desk). Things that do not move are
// painted once into layers, which slide at their own speeds for depth. Places join without a cut: a dark wall passes
// the lens ('side'), or cloud and mist close over the picture and clear on the next place ('up', 'mist').
{
  const G = [[0, .14], [.14, .25], [.25, .375], [.375, .485], [.485, .58], [.58, .665], [.665, .795], [.795, .885], [.885, 1]];
  const JOIN = ['up', 'side', 'side', 'side', 'mist', 'side', 'side', 'side'], HALF = .011, WALL = .5; // half a join in p; wall width in U
  const TOP = 1.12, BOT = .62;             // how far above and below its ground line a place is painted, in U
  const FLASH = [.285, .305, .33, .352, .83, .85, .866]; // flashes that belong to the scroll, each with a soft tick

  // ---------- small tools ----------
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const fill = (g, pts, c) => { g.fillStyle = c; poly(g, pts); g.fill(); };
  const line = (g, pts, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const oval = (g, x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); };
  const down = (g, y0, y1, stops) => { const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => l.addColorStop(o, c)); return l; };
  const across = (g, x0, x1, stops) => { const l = g.createLinearGradient(x0, 0, x1, 0); stops.forEach(([o, c]) => l.addColorStop(o, c)); return l; };
  // the font is set at 100 px and scaled down, because the units here are far smaller than one pixel
  const sign = (g, s, x, y, size, c) => { g.save(); g.translate(x, y); g.scale(size / 100, size / 100); g.font = '700 100px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); };
  const WARM = sprite([[0, 'rgba(255,205,122,.85)'], [.3, 'rgba(255,186,96,.3)'], [1, 'rgba(255,170,80,0)']]);
  const COLD = sprite([[0, 'rgba(244,249,255,1)'], [.12, 'rgba(226,238,252,.75)'], [.4, 'rgba(190,212,238,.2)'], [1, 'rgba(180,205,235,0)']]);
  const lum = (g, s, x, y, r, a = 1, ry = r) => { if (a <= .004) return; const o = g.globalAlpha; g.globalAlpha = o * Math.min(1, a); g.drawImage(s, x - r, y - ry, r * 2, ry * 2); g.globalAlpha = o; };
  const fbm = (x, y) => noise2(x, y) * .5 + noise2(x * 2.1 + 5, y * 2.1) * .27 + noise2(x * 4.3, y * 4.3 + 8) * .15 + noise2(x * 9, y * 9) * .08;
  let CLOUD = null; // ragged cloud with soft edges, made on first use
  const cloud = () => {
    if (CLOUD) return CLOUD;
    CLOUD = make(320, 160); const g = CLOUD.getContext('2d'), d = g.createImageData(320, 160);
    for (let y = 0, i = 0; y < 160; y++) for (let x = 0; x < 320; x++, i += 4) {
      const n = fbm(x / 46, y / 22), e = Math.max(0, Math.min(1, x / 60, (320 - x) / 60, y / 45, (160 - y) / 45)), v = 150 + n * 60;
      d.data[i] = v - 14; d.data[i + 1] = v - 2; d.data[i + 2] = v + 12; d.data[i + 3] = 255 * c01((n - .3) * 2.4) * smooth(e);
    }
    g.putImageData(d, 0, 0); return CLOUD;
  };
  const clouds = (g, B, y0, y1, a, seed, n = 9) => { const r = rng(seed); g.save(); for (let i = 0; i < n; i++) { const s = .5 + r() * .9; g.globalAlpha = a * (.4 + r() * .6); g.drawImage(cloud(), mix(-B, B, r()) - s / 2, mix(y0, y1, r()) - s * .16, s, s * .32); } g.restore(); };
  const drift = (g, B, y, amp, freq, seed, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(-B, BOT); for (let x = -B; x <= B + .01; x += .01) g.lineTo(x, y - amp * (noise1((x + 9) * freq + seed) * .7 + noise1((x + 9) * freq * 3.1 + seed) * .3)); g.lineTo(B, BOT); g.fill(); };
  // soft unevenness on snow: pale and dark lenses that grow towards the camera
  const lumps = (g, B, y0, deep, n, seed, pale, dark) => { const r = rng(seed); for (let i = 0; i < n; i++) { const f = r() ** 1.4 * deep; oval(g, mix(-B, B, r()), y0 + f, .05 + f * .28, .003 + f * .017, r() > .5 ? pale : dark); } };

  // ---------- people ----------
  // One person, H tall, feet at (x, y). age 0 is a small child, 1 a grown man: children have bigger heads and shorter
  // legs. rim is the light that catches the shoulders; without it a dark figure is lost in a night picture.
  const person = (g, x, y, H, { walk = null, dir = 1, age = 1, col = '#0b0e13', rim = 'rgba(190,206,224,.5)', coat = .2, hat = 0, bag = 0, hand = null, bow = 0 } = {}) => {
    const hd = mix(.092, .064, age), sh = -1 + hd * 2.35, hip = mix(-.42, -.49, age), s = walk === null ? 0 : Math.sin(walk * TAU), c = walk === null ? 0 : Math.cos(walk * TAU);
    const paint = (tone, off) => {
      g.save(); g.translate(off, off * .5); g.strokeStyle = g.fillStyle = tone; g.lineCap = g.lineJoin = 'round';
      g.lineWidth = .078; // legs: the knee bends on the leg that is swinging forward
      [[s, c], [-s, -c]].forEach(([k, v], i) => { const lift = walk === null ? 0 : Math.max(0, v) * .06, fx = walk === null ? (i ? -.05 : .05) : k * .16; g.beginPath(); g.moveTo(i ? -.025 : .025, hip); g.lineTo(fx * .55 + lift * .9, hip * .5 - lift * .3); g.lineTo(fx, -.03 - lift); g.lineTo(fx + .05, -.018 - lift * .8); g.stroke(); });
      const hem = hip + coat, sw = s * .018;
      g.beginPath(); g.moveTo(-.045, sh - .012); g.quadraticCurveTo(-.125, sh + .01, -.128, sh + .1); g.lineTo(-.108, hip - .06); g.quadraticCurveTo(-.125, hip + .05, -.128 - coat * .12 + sw, hem); g.lineTo(.12 + coat * .12 + sw, hem); g.quadraticCurveTo(.115, hip + .04, .1, hip - .06); g.lineTo(.12, sh + .1); g.quadraticCurveTo(.115, sh + .01, .045, sh - .012); g.closePath(); g.fill();
      g.lineWidth = .06; // arms: the far one swings, the near one may hold something
      const near = hand || [bag ? .03 : .06 - s * .12, hip + .03];
      g.beginPath(); g.moveTo(.085, sh + .06); g.lineTo(mix(.13, near[0], .45), mix(sh, near[1], .55) + .02); g.lineTo(near[0], near[1]); g.moveTo(-.085, sh + .06); g.lineTo(-.12 + s * .05, (sh + hip) / 2 + .02); g.lineTo(-.08 + s * .12, hip + .03); g.stroke();
      g.save(); g.translate(bow * .06, sh); g.rotate(bow * .5); g.fillRect(-.03, -.05, .06, .08); g.beginPath(); g.ellipse(.008, -1 + hd - sh, hd * .86, hd, 0, 0, TAU); g.fill();
      if (hat) { g.beginPath(); g.ellipse(.004, -1 + hd * .62 - sh, hd * 1.08, hd * .74, 0, 0, TAU); g.fill(); }
      g.restore();
      if (bag) { g.fillRect(near[0] - .15, near[1] + .025, .3, .2); g.lineWidth = .018; g.strokeRect(near[0] - .05, near[1] - .008, .1, .04); }
      g.restore();
    };
    g.save(); g.translate(x, y); g.scale(H * dir, H); if (rim) paint(rim, -.018); paint(col, 0); g.restore();
  };
  // head and shoulders, for people behind a table or seen over the backs of others
  const bust = (g, x, y, H, col, rim, tilt = 0) => [[rim, -.05], [col, 0]].forEach(([c, o]) => { if (!c) return; g.save(); g.translate(x, y); g.scale(H, H); g.translate(o * .6, o); g.fillStyle = c; g.beginPath(); g.moveTo(-.62, .5); g.quadraticCurveTo(-.6, -.08, -.17, -.14); g.lineTo(.17, -.14); g.quadraticCurveTo(.6, -.08, .62, .5); g.fill(); g.rotate(tilt); g.fillRect(-.1, -.26, .2, .2); g.beginPath(); g.ellipse(0, -.42, .2, .25, 0, 0, TAU); g.fill(); g.restore(); });

  // ---------- trees, grown from a seed ----------
  const tree = (g, x, y, H, seed, c, { snow = 0, spread = .5, lw = .03 } = {}) => {
    const r = rng(seed), grow = (x0, y0, a, len, w, d) => {
      const x1 = x0 + Math.sin(a) * len, y1 = y0 - Math.cos(a) * len;
      line(g, [[x0, y0], [x1, y1]], Math.max(.0009, w), c);
      if (snow && d < 5 && Math.abs(Math.sin(a)) > .35) line(g, [[x0, y0 - w * .5], [x1, y1 - w * .5]], w * .42, snow);
      if (d > 6 || len < .012) return;
      const n = 2 + (r() > .62 ? 1 : 0);
      for (let i = 0; i < n; i++) grow(x1, y1, a + (i - (n - 1) / 2) * (spread + r() * .35) + (r() - .5) * .35, len * (.62 + r() * .17), w * .62, d + 1);
    };
    g.lineCap = 'round'; grow(x, y, (r() - .5) * .12, H * .3, H * lw, 0); g.lineCap = 'butt';
  };
  const birch = (g, x, y, H, seed, k) => { // k: 0 lost in haze … 1 close
    const r = rng(seed), lean = (r() - .5) * .12, w = H * .021, wood = rgba(mixc([92, 106, 124], [196, 204, 212], k)), dark = rgba(mixc([80, 94, 112], [22, 26, 32], k)), at = (f) => [x + lean * H * f * f, y - H * f];
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const f = .34 + r() * .62, [bx, by] = at(f), s = r() > .5 ? 1 : -1, l = H * (.07 + r() * .13) * (1.25 - f); g.strokeStyle = dark; g.lineWidth = Math.max(.0008, w * .16); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + s * l * .7, by - l * .9, bx + s * l, by - l * .2); for (let j = 0; j < 4; j++) { const q = .55 + j * .15, tx = bx + s * l * q, ty = by - l * (.55 - j * .1); g.moveTo(tx, ty); g.quadraticCurveTo(tx + s * l * .12, ty + l * .3, tx + s * l * .1, ty + l * (.6 + r() * .5)); } g.stroke(); }
    g.lineCap = 'butt';
    const [tx, ty] = at(1), [mx, my] = at(.5);
    g.fillStyle = across(g, x - w, x + w, [[0, wood], [.45, wood], [1, rgba(mixc([92, 106, 124], [104, 116, 132], k))]]); g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(mx - w * .7, my, tx, ty); g.quadraticCurveTo(mx + w * .7, my, x + w, y); g.fill();
    for (let i = 0; i < 22; i++) { const f = r() * .85, [bx, by] = at(f), q = w * (1 - f * .8); box(g, bx - q + r() * q * .9, by, q * (.4 + r() * .7), H * (.002 + r() * .006), dark); }
  };

  // ---------- 1. Moscow ----------
  const FL = .125, COL = .118, X0 = -.17;
  const winAt = (i, j) => [X0 + .032 + i * COL, -.655 + j * FL];
  const BOY = [2, 2]; // his column and floor
  const LIT = (() => { const r = rng(31), a = []; for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) if ((i !== BOY[0] || j !== BOY[1]) && r() < .36) a.push({ i, j, off: .12 + r() * .66, kind: r() * 4 | 0, tv: r() < .14 }); return a; })();
  const pane = (g, x, y, a, kind, tv) => { // a lit window: the room behind it, curtains, and what stands on the sill
    if (a <= 0) return; g.save(); g.globalAlpha *= a;
    lum(g, tv ? COLD : WARM, x + .031, y + .036, .11, tv ? .22 : .42);
    box(g, x, y, .062, .073, tv ? '#7f9cbd' : down(g, y, y + .073, [[0, '#ffe0a0'], [.5, '#f0b45e'], [1, '#c07f38']]));
    if (kind === 0) { fill(g, [[x, y], [x + .02, y], [x + .008, y + .073], [x, y + .073]], 'rgba(130,70,34,.6)'); fill(g, [[x + .062, y], [x + .042, y], [x + .054, y + .073], [x + .062, y + .073]], 'rgba(130,70,34,.6)'); }
    if (kind === 1) { line(g, [[x + .036, y], [x + .036, y + .016]], .0015, '#5a3216'); fill(g, [[x + .022, y + .029], [x + .03, y + .015], [x + .042, y + .015], [x + .05, y + .029]], '#b8562a'); }
    if (kind === 2) { oval(g, x + .016, y + .056, .009, .012, '#3a3a20'); oval(g, x + .022, y + .048, .006, .01, '#46482a'); box(g, x + .01, y + .064, .012, .009, '#6a3a20'); }
    if (kind === 3) box(g, x, y, .062, .034, 'rgba(255,240,206,.45)');
    line(g, [[x + .024, y], [x + .024, y + .073]], .003, '#2b2320'); line(g, [[x, y + .018], [x + .024, y + .018]], .002, '#2b2320'); g.restore();
  };
  const moscow = {
    desk: [[0, -.05], [1, .1]], tele: [[0, -.1], [.35, -.04], [1, .1]],
    layers: [[.35, (g, B) => {
      box(g, -B, -TOP, B * 2, TOP + BOT, down(g, -TOP, 0, [[0, '#0d131d'], [.5, '#1b2635'], [.85, '#3b4a5e'], [1, '#56667a']]));
      clouds(g, B, -.95, -.3, .2, 5);
      const r = rng(12);
      // one of the seven towers of the 1950s, far off in the snow air
      const tx = -.46, c = '#33425a'; [[.12, .13], [.085, .22], [.05, .3], [.028, .36]].forEach(([w, H]) => box(g, tx - w, -.04 - H, w * 2, H + .1, c)); fill(g, [[tx - .02, -.4], [tx, -.52], [tx + .02, -.4]], c); [-1, 1].forEach((s) => { fill(g, [[tx + s * .1, -.17], [tx + s * .09, -.21], [tx + s * .08, -.17]], c); fill(g, [[tx + s * .07, -.26], [tx + s * .06, -.3], [tx + s * .05, -.26]], c); });
      for (let i = 0; i < 46; i++) { const f = r(), w = .1 * (1 - f * .85); box(g, tx + (r() - .5) * 2 * w, -.06 - f * .3, .003, .005, r() > .4 ? 'rgba(255,206,130,.6)' : 'rgba(150,175,205,.35)'); }
      for (let x = -B; x < B;) { const w = .08 + r() * .13, H = .07 + r() * .12; if (Math.abs(x + w / 2 - tx) > .15) { box(g, x, -H, w, H + .1, '#28354a'); for (let i = 0; i < 9; i++) box(g, x + .008 + r() * (w - .02), -H + .01 + r() * H * .8, .005, .006, r() > .45 ? 'rgba(248,196,112,.75)' : 'rgba(140,165,195,.25)'); } x += w + .012; }
      box(g, -B, -.2, B * 2, .24, down(g, -.2, .02, [[0, 'rgba(120,138,160,0)'], [1, 'rgba(120,138,160,.42)']]));
    }], [1, (g, B) => {
      const r = rng(8), top = -.7;
      // the block of flats: concrete panels, five floors in view, balconies with snow on their rails
      box(g, X0, top, B - X0, .74, across(g, X0, B, [[0, '#3c4a5d'], [.6, '#2c3848'], [1, '#202a38']]));
      for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) { const [x, y] = winAt(i, j); box(g, x - .03, y - .026, COL - .002, FL - .002, `rgba(${r() > .5 ? '150,170,194' : '8,12,20'},${(r() * .09).toFixed(3)})`); }
      for (let i = 0; i < 12; i++) line(g, [[X0 + .002 + i * COL, top], [X0 + .002 + i * COL, .02]], .0022, 'rgba(10,14,22,.55)');
      for (let j = 0; j < 6; j++) line(g, [[X0, -.681 + j * FL], [B, -.681 + j * FL]], .0022, 'rgba(10,14,22,.55)');
      for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) {
        const [x, y] = winAt(i, j); box(g, x - .004, y - .004, .07, .081, '#5b6b80'); box(g, x, y, .062, .073, down(g, y, y + .073, [[0, '#101824'], [1, '#1d2a3c']])); fill(g, [[x, y + .05], [x + .05, y], [x + .062, y], [x, y + .066]], 'rgba(130,155,185,.1)');
        line(g, [[x + .024, y], [x + .024, y + .073]], .003, '#4c5b70'); box(g, x - .007, y + .076, .076, .007, '#a9bace');
        if (i % 4 === 0 && i) { box(g, x - .018, y + .045, .098, .05, '#465468'); for (let q = 0; q < 8; q++) line(g, [[x - .012 + q * .0125, y + .05], [x - .012 + q * .0125, y + .092]], .002, 'rgba(16,22,32,.6)'); box(g, x - .02, y + .039, .102, .008, '#b9c8da'); }
      }
      box(g, X0 - .012, top - .012, B, .022, '#4a5a70'); box(g, X0 - .014, top - .024, B, .014, '#b4c4d6');
      [-.05, .22, .5].forEach((x, i) => { line(g, [[x, top - .02], [x, top - .12 - i * .01]], .003, '#141b27'); [0, 1, 2].forEach((q) => line(g, [[x - .025 + q * .005, top - .11 + q * .02], [x + .025 - q * .005, top - .11 + q * .02]], .002, '#141b27')); });
      // the yard: snow, a trodden path to the door, a buried car, a lamp
      drift(g, B, 0, .016, 5, 2, '#8397ae'); box(g, -B, .02, B * 2, .7, down(g, .02, .4, [[0, '#8a9eb5'], [.3, '#6f849d'], [1, '#34445a']]));
      lumps(g, B, .03, .4, 70, 81, 'rgba(178,198,220,.16)', 'rgba(34,48,68,.17)');
      const dx = .36; box(g, dx, -.105, .09, .125, '#141b26'); box(g, dx + .008, -.095, .035, .11, '#26303f'); box(g, dx - .03, -.122, .15, .014, '#43536a'); box(g, dx - .032, -.134, .154, .014, '#c0cede');
      fill(g, [[dx + .005, .02], [dx + .085, .02], [dx - .06, .5], [dx - .42, .5]], 'rgba(48,64,86,.35)');
      for (let i = 0; i < 34; i++) { const f = i / 34, y = .035 + f * f * .5; oval(g, dx + .04 - f * f * .28 + (i % 2 ? .012 : -.012) * (1 + f * 2), y, .006 + f * .014, .0025 + f * .006, 'rgba(28,40,58,.6)'); }
      oval(g, .09, .062, .125, .014, 'rgba(20,30,46,.45)'); g.fillStyle = '#26364c'; g.beginPath(); g.moveTo(-.02, .055); g.lineTo(-.02, .018); g.lineTo(.03, .01); g.lineTo(.06, -.02); g.lineTo(.13, -.02); g.lineTo(.16, .01); g.lineTo(.2, .016); g.lineTo(.2, .055); g.fill();
      g.fillStyle = '#c3d1e1'; g.beginPath(); g.moveTo(-.024, .02); g.quadraticCurveTo(.03, -.01, .054, -.022); g.quadraticCurveTo(.095, -.05, .137, -.022); g.quadraticCurveTo(.16, .003, .204, .014); g.lineTo(.2, .024); g.lineTo(.15, .014); g.lineTo(.13, -.012); g.lineTo(.065, -.012); g.lineTo(.04, .016); g.fill(); [.02, .16].forEach((x) => oval(g, x, .055, .016, .016, '#0d131c'));
      tree(g, -.6, .05, .62, 4, '#151d2a', { snow: 'rgba(188,204,222,.75)' }); tree(g, -.93, .1, .8, 9, '#111824', { snow: 'rgba(188,204,222,.7)' }); tree(g, .66, .1, .5, 15, '#111824', { snow: 'rgba(188,204,222,.7)' });
      line(g, [[-.3, .06], [-.3, -.36], [-.285, -.385], [-.25, -.39]], .007, '#121a26'); box(g, -.262, -.394, .034, .01, '#c6d3e2');
    }]],
    live(c, k, t) {
      LIT.forEach((q) => { const [x, y] = winAt(q.i, q.j); pane(c, x, y, 1 - seg(k, q.off, q.off + .02), q.kind, q.tv); });
      const [bx, by] = winAt(...BOY); pane(c, bx, by, 1, 3); lum(c, WARM, bx + .031, by + .036, .2, .3);
      c.save(); c.beginPath(); c.rect(bx, by, .062, .073); c.clip();
      const gm = smooth(seg(k, .55, .72)); if (gm > 0) { c.globalAlpha = gm; bust(c, bx + .045 + (1 - gm) * .02, by + .05, .062, '#4a2a16', null); oval(c, bx + .045 + (1 - gm) * .02, by + .012, .0055, .0055, '#4a2a16'); c.globalAlpha = 1; } // his grandmother, her hair in a knot
      bust(c, bx + .024, by + .062, .046, '#1d120b', null, -.12 * smooth(seg(k, .1, .4))); c.restore();
      // the aeroplane: out from behind the roof, up and away to the left, its lights blinking
      const a = seg(k, .02, .78), hw = this.hw, px = mix(-.14, -Math.min(.7, hw + .12), a), py = hw < .5 ? mix(-.54, -.68, a) : mix(-.47, -.65, a), s = mix(.05, .017, a);
      const trail = across(c, px, px + .34, [[0, 'rgba(200,216,234,.42)'], [1, 'rgba(200,216,234,0)']]);
      c.save(); c.beginPath(); c.rect(-3, -2, 3 + X0 - .015, 3); c.clip(); fill(c, [[px, py - .001], [px + .34, py + .13], [px + .335, py + .145], [px, py + .003]], trail);
      c.translate(px, py); c.rotate(.33); c.scale(s, s); c.fillStyle = '#c3d0de';
      c.beginPath(); c.moveTo(-1, .06); c.quadraticCurveTo(-.9, -.1, -.6, -.1); c.lineTo(.7, -.1); c.lineTo(1.02, -.42); c.lineTo(1.14, -.42); c.lineTo(1.0, .02); c.quadraticCurveTo(.2, .14, -.8, .12); c.fill(); fill(c, [[-.18, .04], [.12, .04], [.62, .46], [.44, .46]], '#8294aa'); fill(c, [[-.1, -.08], [.1, -.08], [.4, -.36], [.3, -.36]], '#6e8098'); for (let i = 0; i < 9; i++) box(c, -.62 + i * .13, -.045, .05, .05, '#ffd68c');
      const bl = Math.max(0, Math.sin(t * 4)) ** 6; lum(c, COLD, 1.05, -.42, .8, .25 + .75 * bl); lum(c, WARM, -.95, .05, .6, .5); c.restore();
      lum(c, WARM, -.243, -.378, .3, .5); c.globalAlpha = .13; fill(c, [[-.255, -.384], [-.23, -.384], [-.06, .09], [-.42, .09]], '#ffdba0'); c.globalAlpha = 1; lum(c, WARM, -.24, .08, .24, .55, .045);
    },
    snow: 1,
  };

  // ---------- 2. San Gregorio da Sassola ----------
  const crest = (x) => -.2 - .1 * Math.cos((x + .08) * 2.5) - .012 * noise1((x + 4) * 9);
  const cypress = (g, x, y, H, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - H * .02, y); g.quadraticCurveTo(x - H * .15, y - H * .3, x, y - H); g.quadraticCurveTo(x + H * .15, y - H * .3, x + H * .02, y); g.fill(); };
  const RX = .3, RY = .15; // the ruined house: its middle, on the ground
  const RUIN = [[-.25, 0], [-.25, -.27], [-.235, -.3], [-.2, -.285], [-.17, -.31], [-.13, -.3], [-.115, -.255], [-.07, -.25], [-.045, -.27], [0, -.262], [.02, -.22], [.05, -.215], [.07, -.25], [.105, -.27], [.13, -.255], [.14, 0]];
  const HOUSES = (() => { const r = rng(6), a = []; for (let row = 0; row < 3; row++) for (let x = -.6 + row * .05; x < .5 - row * .06; x += .04 + r() * .03) a.push({ x, row, w: .045 + r() * .04, H: .055 + r() * .06, tone: r(), win: r(), on: r() * .8, lit: r() < .5 }); return a; })();
  const italy = {
    desk: [[0, -.08], [1, .08]], tele: [[0, -.16], [.35, -.06], [.8, .22], [1, .24]],
    layers: [[.35, (g, B) => {
      box(g, -B, -TOP, B * 2, TOP + BOT, down(g, -TOP, -.12, [[0, '#141d2d'], [.45, '#31425a'], [.75, '#66788c'], [.92, '#a39a90'], [1, '#b39d82']]));
      clouds(g, B, -.85, -.4, .3, 14, 8);
      const r = rng(3); for (let i = 0; i < 60; i++) { g.globalAlpha = r() * .7; box(g, mix(-B, B, r()), -TOP + r() * .55, .002, .002, '#dfe8f2'); } g.globalAlpha = 1;
      drift(g, B, -.2, .13, 2.2, 3, '#6b7a8b'); drift(g, B, -.14, .13, 3.1, 8, '#55667a'); box(g, -B, -.3, B * 2, .3, down(g, -.3, 0, [[0, 'rgba(150,158,166,0)'], [1, 'rgba(150,158,166,.4)']]));
    }], [1, (g, B) => {
      const r = rng(22);
      g.fillStyle = down(g, -.32, .1, [[0, '#3a4650'], [1, '#26313a']]); g.beginPath(); g.moveTo(-B, .3); for (let x = -B; x <= B; x += .01) g.lineTo(x, crest(x) + (Math.abs(x) > .62 ? .02 : 0)); g.lineTo(B, .3); g.fill();
      [-.72, -.66, .56, .6, .66, .73].forEach((x, i) => cypress(g, x, crest(x) + .03, .13 + (i % 3) * .025, '#17212a'));
      // three rows of stone houses stepping down the ridge, each with a lit side and a dark one
      const house = (x, y, w, H, tone) => { const c = mixc([92, 96, 100], [138, 134, 126], tone); box(g, x, y - H, w * .68, H + .03, rgba(c)); box(g, x + w * .68, y - H, w * .32, H + .03, rgba(mixc(c, [18, 26, 36], .55))); fill(g, [[x - .004, y - H + .002], [x + w * .1, y - H - .017], [x + w * .8, y - H - .017], [x + w + .004, y - H + .002]], rgba(mixc([98, 76, 66], [40, 44, 52], .45 + tone * .2))); for (let i = 0; i < 9; i++) box(g, x + r() * w * .6, y - H * r(), .006, .002, 'rgba(30,34,40,.28)'); };
      HOUSES.filter((q) => q.row === 0).forEach((q) => house(q.x, crest(q.x) + .015, q.w, q.H, q.tone));
      const ty = crest(-.13); box(g, -.15, ty - .24, .042, .27, '#8d8c88'); box(g, -.12, ty - .24, .012, .27, '#46505c'); box(g, -.156, ty - .245, .054, .008, '#a5a39c'); fill(g, [[-.154, ty - .245], [-.129, ty - .3], [-.104, ty - .245]], '#54504e'); box(g, -.139, ty - .215, .013, .032, '#1b2531'); line(g, [[-.129, ty - .3], [-.129, ty - .325]], .002, '#20262e');
      // the old castle at the end of the village
      const cy = crest(.2); box(g, .13, cy - .13, .17, .17, '#7f827f'); box(g, .25, cy - .13, .05, .17, '#434d59'); box(g, .118, cy - .175, .05, .21, '#8d8d88'); box(g, .152, cy - .175, .016, .21, '#49535f'); for (let i = 0; i < 12; i++) box(g, .13 + i * .0145, cy - .14, .008, .012, i > 7 ? '#434d59' : '#7f827f'); for (let i = 0; i < 4; i++) box(g, .118 + i * .0135, cy - .186, .008, .012, '#8d8d88');
      HOUSES.filter((q) => q.row).forEach((q) => house(q.x, crest(q.x) + .015 + q.row * .042, q.w, q.H * .82, q.tone));
      // the slope: terraces held by dry walls, olive trees, a white track winding down
      for (let j = 0; j < 4; j++) { const y = -.1 + j * .045; g.strokeStyle = `rgba(150,156,154,${.2 + j * .04})`; g.lineWidth = .005; g.beginPath(); for (let x = -B; x <= B; x += .02) { const yy = y + .02 * Math.sin(x * 4 + j) + noise1(x * 20 + j * 7 + 50) * .006; if (x > -B) g.lineTo(x, yy); else g.moveTo(x, yy); } g.stroke(); }
      for (let i = 0; i < 74; i++) { const f = r(), y = mix(-.09, .06, f), x = mix(-B, B, r()), s = .016 + f * .018; line(g, [[x, y], [x + s * .1, y - s]], .003, '#1a222a'); [0, 1, 2].forEach((q) => oval(g, x + (q - 1) * s * .5, y - s * (1.2 + (q === 1 ? .35 : 0)), s * .62, s * .48, ['#3f4d50', '#53625f', '#2f3b41'][(i + q) % 3])); }
      g.lineCap = 'round'; g.strokeStyle = 'rgba(166,166,156,.6)'; g.lineWidth = .009; g.beginPath(); g.moveTo(-.02, -.17); g.bezierCurveTo(.12, -.1, -.22, -.08, -.1, -.02); g.bezierCurveTo(0, .03, .2, .02, .1, .1); g.stroke(); g.lineCap = 'butt';
      g.fillStyle = down(g, .02, .5, [[0, '#4d5852'], [.35, '#37423f'], [1, '#141b1f']]); g.beginPath(); g.moveTo(-B, BOT); for (let x = -B; x <= B + .01; x += .01) g.lineTo(x, .115 - .035 * Math.sin(x * 2 + .4) - noise1(x * 12 + 60) * .008); g.lineTo(B, BOT); g.fill();
      // the ruin
      g.save(); g.translate(RX, RY); oval(g, .02, .008, .36, .025, 'rgba(8,12,16,.5)');
      fill(g, [[-.2, 0], [-.2, -.22], [-.12, -.24], [-.06, -.2], [.08, -.19], [.18, -.235], [.26, -.23], [.26, 0]], '#222b33'); // back wall
      fill(g, [[.13, 0], [.13, -.255], [.17, -.24], [.19, -.19], [.24, -.18], [.27, -.225], [.3, -.215], [.3, -.02]], '#39434b'); // side wall, in shade
      for (let i = 0; i < 80; i++) { const x = .135 + r() * .16, y = -r() * .2; box(g, x, y, .008 + r() * .014, .006, `rgba(${r() > .5 ? '116,124,128' : '16,22,28'},.28)`); }
      g.save(); poly(g, RUIN); g.clip(); box(g, -.26, -.33, .42, .34, '#7d7f7b');
      for (let y = -.33; y < 0; y += .0145) for (let x = -.27 - r() * .02; x < .15;) { const w = .014 + r() * .024; box(g, x, y, w - .0022, .0122, rgba(mixc([82, 86, 88], [166, 160, 146], r()))); box(g, x, y + .01, w - .0022, .0022, 'rgba(20,24,28,.4)'); x += w; }
      box(g, -.26, -.33, .42, .34, across(g, -.26, .15, [[0, 'rgba(210,190,160,.12)'], [1, 'rgba(14,20,30,.45)']])); for (let i = 0; i < 9; i++) oval(g, -.24 + r() * .36, -r() * .27, .02 + r() * .025, .01 + r() * .02, 'rgba(24,30,28,.22)');
      g.restore();
      const hole = (x, y, w, H, light) => { box(g, x - .007, y - .009, w + .014, .01, '#a9a597'); box(g, x, y, w, H, light ? '#8f8f8c' : '#10161c'); box(g, x, y, w * .22, H, '#30363a'); };
      hole(-.19, -.205, .055, .075, 1); hole(.055, -.18, .048, .07, 1); hole(-.07, -.14, .07, .14, 0); fill(g, [[-.07, 0], [0, 0], [.02, .02], [-.09, .02]], '#20282c');
      line(g, [[-.2, -.255], [.09, -.225]], .012, '#241d1a'); line(g, [[-.11, -.262], [-.02, -.06]], .009, '#1d1816'); // two beams left of the roof
      for (let i = 0; i < 60; i++) { const x = -.3 + r() * .66, s = .005 + r() * .014; oval(g, x, .004 + r() * .035, s, s * .6, rgba(mixc([52, 60, 64], [142, 138, 128], r()))); }
      tree(g, .19, 0, .32, 28, '#141b20', { spread: .55 }); for (let i = 0; i < 110; i++) { const a = r(); oval(g, -.255 + a * a * .06, -r() * .27, .006, .005, r() > .5 ? '#2b3a34' : '#1c2825'); }
      g.restore();
      [-.86, -.8, .8, .9].forEach((x, i) => cypress(g, x, .16, .42 + (i % 2) * .08, '#0e151b'));
      for (let i = 0; i < 900; i++) { const f = r(), y = .13 + f * .42, l = .01 + f * .028, x = mix(-B, B, r()); line(g, [[x, y], [x + (r() - .3) * l * .7, y - l]], .0013 + f * .001, ['#5d6a5e', '#2a3433', '#7a7f6c'][r() * 3 | 0]); }
    }]],
    live(c, k, t) {
      HOUSES.forEach((q, i) => { if (!q.lit) return; const a = seg(k, q.on, q.on + .05), y = crest(q.x) + .015 + q.row * .042 - q.H * (q.row ? .82 : 1) * .62; if (a) { c.globalAlpha = a * .9; box(c, q.x + q.w * (.12 + q.win * .36), y, .0065, .0095, i % 3 ? '#f3b765' : '#ffd38c'); c.globalAlpha = 1; } });
      const wy = crest(-.3) + .055; box(c, -.307, wy, .016, .021, '#ffdc96'); lum(c, WARM, -.299, wy + .01, .1, .7); // the man's window
      const m = .165, x = .015 + seg(k, .3, .75) * .012; oval(c, x + .02, RY + .042, .06, .006, 'rgba(6,10,14,.5)'); person(c, x, RY + .04, m, { coat: .24, col: '#0c1116', rim: 'rgba(224,206,176,.55)' });
      c.strokeStyle = '#141b25'; c.lineWidth = .0022; c.beginPath(); for (let i = 0; i < 9; i++) { const u = (hash(i) + t * .012 * (1 + hash(i + 3))) % 1, bx = mix(-.7, .8, u), by = -.52 - hash(i + 7) * .22 + Math.sin(t * .7 + i) * .02, f = Math.sin(t * 7 + i * 2) * .005; c.moveTo(bx - .011, by - f); c.quadraticCurveTo(bx - .004, by - .003, bx, by); c.quadraticCurveTo(bx + .004, by - .003, bx + .011, by - f); } c.stroke();
      c.lineWidth = .0021; [['#222c2c', 0], ['#66715f', 90]].forEach(([col, o]) => { c.strokeStyle = col; c.beginPath(); for (let i = 0; i < 170; i++) { const f = hash(i + o), gx = mix(-this.B, this.B, hash(i * 1.7 + o)), gy = .2 + f * .4, l = .03 + f * .06, b = Math.sin(t * 1.1 + gx * 6) * .25 + .25; c.moveTo(gx, gy); c.quadraticCurveTo(gx, gy - l * .6, gx + b * l, gy - l); } c.stroke(); });
    },
  };

  // ---------- 3. Milan ----------
  const MEN = [-.34, -.17, 0, .17, .34];
  const CAMS = [[-.6, .05], [-.27, .035], [-.09, .13], [.13, .06], [.3, .12], [.5, .04], [.72, .1]]; // raised cameras
  // Small local flashes: fewer than two a second by themselves, plus the ones that belong to the scroll.
  const flashes = (c, t, p, at, r) => {
    const n = Math.floor(t * 1.3), a = Math.exp(-((t * 1.3) % 1) * 7), i = Math.floor(hash(n * 3.7) * at.length);
    if (hash(n + .5) > .35) { lum(c, COLD, ...at[i], r, a * .8); lum(c, COLD, ...at[i], r * .25, a); }
    FLASH.forEach((q, j) => { const b = p >= q && p < q + .006 ? 1 - (p - q) / .006 : 0; if (b) { const s = at[(j * 3 + 1) % at.length]; lum(c, COLD, ...s, r * 1.5, b * .9); lum(c, COLD, ...s, r * .3, b); } });
  };
  const milan = {
    desk: [[0, -.06], [1, .08]], tele: [[0, -.22], [.55, .02], [1, .06]],
    layers: [[.85, (g, B) => {
      const r = rng(17);
      box(g, -B, -TOP, B * 2, TOP + .1, down(g, -TOP, .05, [[0, '#222b37'], [.4, '#465263'], [1, '#2b3441']]));
      for (let i = -4; i <= 4; i++) { // tall windows with the day behind them, and pilasters between
        const x = i * .34 + .17, w = .088, y0 = -.6;
        box(g, x - w - .03, y0 - .11, w * 2 + .06, .66, '#56637a'); g.save(); g.beginPath(); g.moveTo(x - w, -.09); g.lineTo(x - w, y0); g.arc(x, y0, w, Math.PI, 0); g.lineTo(x + w, -.09); g.closePath(); g.clip();
        box(g, x - w, y0 - w, w * 2, .7, down(g, y0 - w, -.08, [[0, '#a3b6ca'], [.6, '#cbd6e0'], [1, '#93a5b6']])); for (let q = 0; q < 14; q++) oval(g, x + (r() - .5) * w * 2, -.12 - r() * .16, .03, .022, 'rgba(94,116,120,.35)'); g.restore();
        [-.33, 0, .33].forEach((q) => line(g, [[x + w * q * 2, y0 - w * Math.sqrt(1 - q * q * 3.8)], [x + w * q * 2, -.09]], q ? .004 : .008, '#3a4658')); for (let q = 0; q < 5; q++) line(g, [[x - w, y0 + q * .115], [x + w, y0 + q * .115]], q ? .004 : .008, '#3a4658');
        g.strokeStyle = '#7a889c'; g.lineWidth = .009; g.beginPath(); g.moveTo(x - w - .006, -.07); g.lineTo(x - w - .006, y0); g.arc(x, y0, w + .006, Math.PI, 0); g.lineTo(x + w + .006, -.07); g.stroke();
        [-1, 1].forEach((s) => { for (let q = 0; q < 5; q++) { g.fillStyle = q % 2 ? '#3c4760' : '#27303f'; g.beginPath(); g.moveTo(x + s * (w + .025 - q * .011), y0 - .1); g.quadraticCurveTo(x + s * (w - .012 - q * .013), y0 + .26, x + s * (w + .022 - q * .006), -.06); g.lineTo(x + s * (w + .036), -.06); g.lineTo(x + s * (w + .036), y0 - .1); g.fill(); } }); box(g, x - w - .045, y0 - .122, w * 2 + .09, .022, '#6d7a8f');
        const px = i * .34; box(g, px - .026, -.76, .052, .8, across(g, px - .026, px + .026, [[0, '#8493a6'], [.5, '#66748a'], [1, '#3c475a']])); [-.012, 0, .012].forEach((q) => line(g, [[px + q, -.72], [px + q, -.06]], .003, 'rgba(26,34,48,.45)')); box(g, px - .035, -.76, .07, .03, '#8c98a8'); box(g, px - .035, -.04, .07, .08, '#5a677a');
      }
      box(g, -B, -.83, B * 2, .07, down(g, -.83, -.76, [[0, '#8492a4'], [.5, '#3e4a5d'], [1, '#748296']])); for (let x = -B; x < B; x += .022) box(g, x, -.785, .012, .014, '#96a3b4'); box(g, -B, -TOP, B * 2, .29, down(g, -TOP, -.83, [[0, '#1b2430'], [1, '#36424f']]));
      [-.17, .51, -.85].forEach((x) => { // chandeliers, not lit: it is July, and daytime
        line(g, [[x, -TOP], [x, -.68]], .003, '#8893a0'); [[.075, -.6], [.05, -.65]].forEach(([w, y]) => { g.strokeStyle = '#a99a78'; g.lineWidth = .004; g.beginPath(); g.ellipse(x, y, w, w * .24, 0, 0, TAU); g.stroke(); for (let q = 0; q < 14; q++) { const a = q / 14 * TAU, cx = x + Math.cos(a) * w, cy = y + Math.sin(a) * w * .24; line(g, [[cx, cy], [cx, cy - .02]], .003, '#dfe4e6'); line(g, [[cx, cy], [x + Math.cos(a) * w * .5, cy + .032]], .0012, 'rgba(214,226,238,.6)'); oval(g, cx, cy + .008, .0026, .005, 'rgba(228,238,248,.8)'); } }); oval(g, x, -.555, .011, .016, 'rgba(206,220,236,.7)');
      });
      box(g, -B, .02, B * 2, .6, down(g, .02, .4, [[0, '#4a4f58'], [1, '#191d24']])); for (let i = -4; i <= 4; i++) fill(g, [[i * .34 + .09, .03], [i * .34 + .25, .03], [i * .42 + .32, .3], [i * .42 + .1, .3]], 'rgba(176,194,214,.13)');
    }], [1, (g) => { // the table; the men sit behind it, so they are drawn live, before this layer (see under)
      const y = -.105; fill(g, [[-.5, y], [.5, y], [.53, y + .028], [-.53, y + .028]], '#8697a4'); box(g, -.53, y + .028, 1.06, .15, down(g, y, y + .18, [[0, '#33483f'], [1, '#16211f']]));
      for (let i = 0; i < 40; i++) { const x = -.525 + i * .027; g.fillStyle = i % 2 ? 'rgba(120,150,138,.14)' : 'rgba(4,10,10,.28)'; g.beginPath(); g.moveTo(x, y + .03); g.lineTo(x + .012, y + .03); g.lineTo(x + .017, y + .178); g.lineTo(x - .002, y + .178); g.fill(); }
      box(g, -.53, y + .026, 1.06, .005, '#a8b8c2'); MEN.forEach((x) => fill(g, [[x - .034, y + .022], [x + .034, y + .022], [x + .03, y + .004], [x - .03, y + .004]], '#dfe4e6'));
      [-.25, .085, .26].forEach((x) => { box(g, x, y - .028, .014, .04, 'rgba(190,212,226,.6)'); box(g, x + .02, y - .006, .009, .018, 'rgba(214,228,238,.65)'); });
      [-.05, -.034, -.018, .004, .02, .036, .052, -.18, -.33, .16, .34].forEach((x, i) => { const top = y - .035 - (i % 3) * .008; line(g, [[x * (i < 7 ? 1.25 : 1), y + .016], [x, top]], .003, '#0d1218'); oval(g, x, top - .005, .0055, .0085, '#10151b'); oval(g, x - .0015, top - .008, .0016, .003, 'rgba(190,206,222,.7)'); });
    }, 1]],
    under(c, k, t) { MEN.forEach((x, i) => { const mid = i === 2, up = mid ? smooth(seg(k, .3, .42)) * .01 : 0, col = ['#1a212c', '#232a33', '#0f141c', '#1d2530', '#262c36'][i]; bust(c, x + Math.sin(t * .35 + i * 2) * .0016, -.13 - up + (i % 2) * .006, .15, col, 'rgba(216,228,240,.55)', Math.sin(t * .3 + i * 1.7) * .03 + (i - 2) * -.05); if (mid) fill(c, [[-.012, -.148 - up], [.012, -.148 - up], [0, -.108 - up]], '#aab8c6'); }); },
    front: [1.35, (g, B) => { // the reporters, from behind, lit along the shoulders by the windows in front of them
      const r = rng(40);
      [[.115, .115, '#141a23', .5], [.235, .17, '#0b0f16', .38]].forEach(([y, H, c, a]) => { for (let x = -B; x < B; x += H * (.8 + r() * .35)) bust(g, x, y + r() * .02, H * (.9 + r() * .2), c, `rgba(178,198,220,${a})`, (r() - .5) * .25); });
      CAMS.forEach(([x, y]) => { const s = .2; [-1, 1].forEach((q) => line(g, [[x + q * s * .42, y + s * .75], [x + q * s * .38, y + s * .28], [x + q * s * .14, y + .012]], s * .13, '#0a0e14')); bust(g, x, y + s * .55, s, '#0a0e14', 'rgba(178,198,220,.45)'); box(g, x - .034, y - .026, .068, .045, '#070a0f'); box(g, x - .034, y - .028, .068, .004, 'rgba(178,198,220,.6)'); box(g, x + .008, y - .052, .028, .026, '#10151d'); });
      g.save(); g.translate(-.42, .06); line(g, [[0, 0], [-.05, .4]], .008, '#080b10'); line(g, [[0, 0], [.06, .4]], .008, '#080b10'); box(g, -.05, -.07, .1, .07, '#0a0e14'); box(g, -.052, -.074, .104, .005, 'rgba(178,198,220,.6)'); oval(g, -.02, -.09, .024, .024, '#0a0e14'); oval(g, .024, -.088, .02, .02, '#0a0e14'); oval(g, .036, -.045, .004, .004, '#c94a3a'); g.restore(); // a television camera
    }],
    over(c, k, t, p) { flashes(c, t, p, CAMS.map(([x, y]) => [x + .022, y - .04]), .15); },
  };

  // ---------- 4. the cinema ----------
  const LX = (i) => -.225 + i * .094, LAST = 3; // where the letter boards hung, and the one that is still up when we arrive
  const HOME = [-.63, -.315]; // the boy's window, in the flats beside the cinema
  const cinema = {
    desk: [[0, -.08], [1, .06]], tele: [[0, .24], [.5, .12], [.74, .02], [.88, -.38], [1, -.38]],
    layers: [[.4, (g, B) => {
      const r = rng(19); box(g, -B, -TOP, B * 2, TOP + BOT, down(g, -TOP, 0, [[0, '#0b111b'], [.6, '#1d2939'], [1, '#4a5b71']])); clouds(g, B, -.95, -.35, .16, 9);
      for (let x = -B; x < B;) { const w = .12 + r() * .16, H = .16 + r() * .2; box(g, x, -H, w, H + .05, '#243044'); for (let i = 0; i < 12; i++) box(g, x + .012 + (r() * 7 | 0) / 7 * (w - .03), -H + .014 + (r() * 8 | 0) * .022, .008, .01, r() > .68 ? 'rgba(244,190,108,.6)' : 'rgba(128,152,182,.18)'); x += w + .02; }
    }], [1, (g, B) => {
      // the flats next door, all asleep but one
      box(g, -B, -.52, B - .5, .56, across(g, -B, -.5, [[0, '#1a2331'], [1, '#2c394c']])); box(g, -B, -.532, B - .49, .014, '#a9bacd');
      for (let j = 0; j < 4; j++) for (let x = HOME[0]; x > -B; x -= .105) { const y = HOME[1] + (j - 1) * .115; box(g, x - .003, y - .003, .068, .079, '#46566b'); box(g, x, y, .062, .073, '#121a27'); line(g, [[x + .024, y], [x + .024, y + .073]], .003, '#46566b'); box(g, x - .005, y + .075, .072, .006, '#92a5bb'); }
      // the front: a ribbed concrete box on thin columns, over a glass foyer
      const L = -.33, W = .96, R0 = L + W; box(g, L, -.6, W, .3, down(g, -.6, -.3, [[0, '#4a596d'], [1, '#6a7b90']])); for (let x = L + .012; x < R0 - .01; x += .0265) { box(g, x, -.59, .009, .19, '#7f91a6'); box(g, x + .009, -.59, .005, .19, '#2e3a4b'); }
      box(g, L - .008, -.614, W + .016, .016, '#c0cedd'); box(g, L - .03, -.392, W + .06, .108, '#1c2533'); box(g, L - .03, -.396, W + .06, .008, '#b9c8d9'); box(g, L - .03, -.288, W + .06, .008, '#8193a8'); // the rail that carried the letters
      [-.375, -.304].forEach((y) => { box(g, L, y, W, .004, '#5d6e83'); box(g, L, y + .004, W, .002, '#0c121b'); });
      for (let i = 0; i < 9; i++) { const x = LX(i); box(g, x - .036, -.379, .072, .08, 'rgba(158,178,200,.24)'); box(g, x - .036, -.379, .072, .003, 'rgba(200,214,228,.3)'); [-.027, .027].forEach((a) => [-.373, -.302].forEach((b) => { oval(g, x + a, b, .0042, .0042, '#0a0f17'); oval(g, x + a - .001, b - .001, .0022, .0022, '#c6d2de'); })); if (i % 3 !== 1) line(g, [[x + .027, -.3], [x + .024, -.286 + (i % 2) * .008]], .002, 'rgba(96,74,60,.7)'); } // pale marks and bare fixings, a little rust
      box(g, L + .02, -.28, W - .04, .29, down(g, -.28, 0, [[0, '#1a2432'], [.5, '#39434c'], [1, '#55524a']]));
      for (let i = 0; i <= 12; i++) line(g, [[L + .02 + i * .0767, -.28], [L + .02 + i * .0767, .005]], .004, '#111924'); line(g, [[L + .02, -.075], [R0 - .02, -.075]], .003, '#111924');
      [.05, .2, .35].forEach((x) => { box(g, x - .015, -.205, .05, .21, '#26313d'); line(g, [[x + .01, -.205], [x + .01, .005]], .003, '#0c121b'); box(g, x + .002, -.11, .004, .03, '#9fb0c4'); box(g, x + .014, -.11, .004, .03, '#9fb0c4'); });
      [-.25, -.095, .455, .56].forEach((x) => { // four poster frames, lit, with nothing in them
        box(g, x - .008, -.248, .1, .19, '#0e141d'); box(g, x, -.24, .084, .174, down(g, -.24, -.066, [[0, '#dfe6ea'], [.4, '#aab8c5'], [1, '#76879a']])); [[.004, -.236], [.076, -.236], [.004, -.074], [.076, -.074]].forEach(([a, b]) => box(g, x + a, b, .004, .004, '#46525f')); fill(g, [[x + .002, -.238], [x + .017, -.238], [x + .003, -.219]], '#c9c0a8'); // a torn corner left under a pin
        line(g, [[x + .01, -.262], [x + .074, -.262]], .006, '#2a3544'); });
      [L + .03, L + .33, L + .63, L + .93].forEach((x) => box(g, x - .009, -.284, .018, .3, across(g, x - .009, x + .009, [[0, '#a4b5c7'], [1, '#48566a']])));
      box(g, .255, -.572, .36, .145, '#1c2533'); sign(g, 'КИНО', .438, -.455, .118, '#5f7389'); sign(g, 'КИНО', .435, -.459, .118, '#c5d3e1');
      // the wide steps and the snow
      [0, 1, 2].forEach((i) => { box(g, L - .04 - i * .03, .005 + i * .016, W + .08 + i * .06, .017, i % 2 ? '#8b9db2' : '#9eb0c4'); box(g, L - .04 - i * .03, .017 + i * .016, W + .08 + i * .06, .005, '#46566b'); });
      box(g, -B, .053, B * 2, .6, down(g, .053, .42, [[0, '#90a4ba'], [.3, '#6d829b'], [1, '#2e3d52']])); [-.25, -.095, .455, .56].forEach((x) => fill(g, [[x, .055], [x + .084, .055], [x + .12, .2], [x - .036, .2]], 'rgba(214,228,240,.16)'));
      lumps(g, B, .07, .4, 60, 23, 'rgba(186,204,224,.15)', 'rgba(30,44,62,.16)');
      line(g, [[-.42, .1], [-.42, -.42], [-.4, -.44], [-.37, -.44]], .007, '#111924'); tree(g, .86, .1, .7, 33, '#121a26', { snow: 'rgba(188,204,222,.7)' });
    }]],
    live(c, k, t) {
      pane(c, HOME[0], HOME[1], 1, 3); bust(c, HOME[0] + .04, HOME[1] + .059, .034, '#23150b', null, .08); box(c, HOME[0] - .005, HOME[1] + .073, .072, .006, '#a9bacd');
      // the last board, blank: lifted off its fixings, carried down the ladder, and away over the snow
      const off = smooth(seg(k, .16, .24)), climb = seg(k, .26, .62), go = seg(k, .68, .92), lx = LX(LAST), fx = lx + .1, tx = lx + .043, f = mix(.47, .02, climb), H = .165, last = go > 0;
      const blank = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); box(c, -.034, -.037, .072, .08, 'rgba(4,8,14,.6)'); box(c, -.036, -.04, .072, .08, '#dbe4ec'); box(c, -.036, .034, .072, .006, '#8b9cae'); [-.027, .027].forEach((q) => [-.033, .028].forEach((v) => oval(c, q, v, .0032, .0032, '#46566b'))); c.restore(); };
      c.lineCap = 'round'; [-.017, .017].forEach((o) => line(c, [[fx + o, .06], [tx + o, -.36]], .005, '#0b1018')); for (let i = 1; i < 15; i++) { const q = i / 15, x = mix(fx, tx, q), y = mix(.06, -.36, q); line(c, [[x - .017, y], [x + .017, y]], .0035, '#0b1018'); } c.lineCap = 'butt';
      const mx = last ? mix(fx - .01, fx - .32, go) : mix(fx, tx, f), my = last ? .068 : mix(.06, -.36, f), bx = mix(lx, mx - .05, off), by = mix(-.339, my - H * .55, off);
      if (last) oval(c, mx, .07, .05, .005, 'rgba(18,28,42,.4)');
      person(c, mx, my, H, { dir: -1, coat: .1, hat: 1, col: '#0a0f17', rim: 'rgba(198,214,232,.65)', walk: last ? go * .31 / (H * .64) : climb > 0 && climb < 1 ? climb * 4 : null, hand: [mix(.22, .2, off), mix(-1.02, -.5, off)] });
      blank(bx, by, -.1 * off);
      person(c, fx + .06, .078, .17, { dir: -1, coat: .2, hat: 1, col: '#0b1119', rim: 'rgba(198,214,232,.6)', hand: [.24, -.7] }); oval(c, fx + .05, .08, .08, .006, 'rgba(18,28,42,.4)');
      lum(c, WARM, -.366, -.43, .24, .5); lum(c, WARM, -.37, .1, .22, .5, .04);
      lum(c, COLD, .44, -.5, .34, .13 * (.55 + .25 * noise1(t * 3)), .14); // the sign hums, half dead
    },
    snow: 1.2,
  };

  // ---------- 5. West Berlin ----------
  const berlin = {
    desk: [[0, -.3], [1, .3]], tele: [[0, -.42], [1, .42]],
    layers: [[.25, (g, B) => {
      const r = rng(41); box(g, -B, -TOP, B * 2, TOP + BOT, down(g, -TOP, -.1, [[0, '#2b3543'], [.5, '#566476'], [1, '#95a1ad']])); clouds(g, B, -1, -.35, .42, 21, 14);
      const c = '#76848f', x = -.2; line(g, [[x, -.2], [x, -.7]], .009, c); line(g, [[x, -.7], [x, -.83]], .0035, c); oval(g, x, -.62, .027, .027, c); box(g, x - .012, -.66, .024, .02, c); fill(g, [[x - .015, -.2], [x + .015, -.2], [x + .005, -.5], [x - .005, -.5]], c); // the television tower in the East
      for (let q = -B; q < B;) { const w = .05 + r() * .13, H = .3 + r() * .13; box(g, q, -H - .06, w, .5, r() > .5 ? '#697786' : '#72808d'); for (let i = 0; i < 6; i++) box(g, q + .01 + r() * (w - .02), -H - .04 + r() * .09, .006, .008, 'rgba(48,60,74,.5)'); if (r() > .6) fill(g, [[q, -H - .06], [q + w / 2, -H - .1], [q + w, -H - .06]], '#697786'); q += w + r() * .02; }
      box(g, -B, -.5, B * 2, .4, down(g, -.5, -.1, [[0, 'rgba(158,170,180,0)'], [1, 'rgba(158,170,180,.5)']]));
    }], [.65, (g, B) => { // the strip behind the Wall: lamps on tall masts and one watchtower
      for (let x = -B + .1; x < B; x += .27) { line(g, [[x, 0], [x, -.5]], .0045, '#414e5c'); line(g, [[x - .025, -.5], [x + .025, -.5]], .005, '#414e5c'); lum(g, COLD, x - .02, -.495, .035, .8); lum(g, COLD, x + .02, -.495, .035, .8); }
      g.translate(0, .09); const x = .12; box(g, x - .042, -.56, .084, .6, across(g, x - .042, x + .042, [[0, '#7c8893'], [.6, '#58646f'], [1, '#394551']])); [-.5, -.44, -.38].forEach((y) => line(g, [[x - .042, y], [x + .042, y]], .002, 'rgba(24,32,42,.6)'));
      box(g, x - .064, -.665, .128, .11, '#4c5864'); box(g, x - .058, -.645, .116, .048, '#131b25'); [-.03, 0, .03].forEach((q) => box(g, x + q - .002, -.645, .004, .048, '#697682')); box(g, x - .07, -.678, .14, .014, '#c3ced8'); line(g, [[x - .06, -.7], [x + .06, -.7]], .002, '#2c3742'); [-.06, -.02, .02, .06].forEach((q) => line(g, [[x + q, -.7], [x + q, -.675]], .002, '#2c3742')); box(g, x + .03, -.71, .022, .016, '#2c3742');
    }], [1, (g, B) => {
      const r = rng(45), y0 = -.36, y1 = -.035;
      box(g, -B, y0, B * 2, y1 - y0, down(g, y0, y1, [[0, '#a2adb7'], [.7, '#808d99'], [1, '#5b6875']]));
      for (let x = -B, i = 0; x < B; x += .125, i++) { box(g, x, y0, .125, y1 - y0, `rgba(${i % 2 ? '216,224,230' : '26,36,48'},${(.03 + r() * .08).toFixed(3)})`); line(g, [[x, y0], [x, y1]], .0035, '#3d4955'); line(g, [[x + .003, y0], [x + .003, y1]], .0015, 'rgba(220,230,238,.35)'); for (let q = 0; q < 4; q++) { const sx = x + r() * .12; fill(g, [[sx, y0 + .02], [sx + .005 + r() * .01, y0 + .02], [sx + .004, y0 + .06 + r() * .17]], 'rgba(44,56,68,.17)'); } }
      // paint on the western side: loops and bars from many hands, faded; no words
      g.lineCap = g.lineJoin = 'round'; const PAL = ['112,72,72', '70,92,126', '146,134,92', '66,100,92', '222,228,232', '32,40,50'];
      for (let i = 0; i < 95; i++) { const x = mix(-B, B, r()), y = mix(-.29, -.085, r()), s = .012 + r() * .04; g.strokeStyle = `rgba(${PAL[r() * 6 | 0]},${(.22 + r() * .34).toFixed(2)})`; g.lineWidth = .002 + r() * .006; g.beginPath(); g.moveTo(x, y); for (let q = 0, n = 2 + r() * 4; q < n; q++) g.quadraticCurveTo(x + (q + r()) * s * .8, y + (r() - .5) * s * 2.6, x + (q + 1) * s * .7, y + (r() - .5) * s * 1.2); g.stroke(); } g.lineCap = 'butt';
      box(g, -B, y0 - .03, B * 2, .042, down(g, y0 - .03, y0 + .012, [[0, '#c9d2d9'], [.35, '#a0acb6'], [1, '#424e5a']])); for (let x = -B + .06; x < B; x += .5) box(g, x, y0 - .03, .003, .042, '#4a5662'); box(g, -B, y0 - .035, B * 2, .009, '#dbe4eb'); box(g, -B, y0 + .012, B * 2, .02, 'rgba(24,32,42,.35)'); // the pipe along the top
      drift(g, B, -.025, .02, 7, 12, '#a9b8c6'); box(g, -B, -.02, B * 2, .7, down(g, -.02, .4, [[0, '#a7b6c5'], [.35, '#8193a6'], [1, '#3f4f61']])); box(g, -B, .012, B * 2, .03, 'rgba(92,108,124,.3)');
      lumps(g, B, .02, .45, 80, 46, 'rgba(210,222,234,.2)', 'rgba(42,56,72,.16)');
      // a wooden stand for looking over the Wall, with nobody on it
      const p = -.62; [[0, 0], [.11, 0], [.02, .035], [.13, .035]].forEach(([a, b]) => line(g, [[p + a, b], [p + a, -.27 + b * .4]], .009, '#2b2b2c')); fill(g, [[p - .012, -.265], [p + .13, -.265], [p + .142, -.25], [p, -.25]], '#5a5550'); box(g, p - .012, -.272, .142, .008, '#cbd6df'); [-.3, -.33].forEach((y) => line(g, [[p, y], [p + .13, y]], .005, '#2b2b2c')); [0, .065, .13].forEach((a) => line(g, [[p + a, -.25], [p + a, -.335]], .005, '#2b2b2c')); [0, .02].forEach((o) => line(g, [[p + .13 + o * .4, -.25 + o], [p + .3 + o * .4, .03 + o]], .006, '#2b2b2c')); for (let i = 0; i < 9; i++) line(g, [[p + .14 + i * .018, -.23 + i * .029], [p + .165 + i * .018, -.222 + i * .029]], .005, '#6c6862');
      [[-.98, .03, .74, 51], [-.24, .034, .66, 54], [.56, .036, .72, 60], [1.02, .03, .7, 66]].forEach(([x, y, H, s]) => { oval(g, x, y, .07, .008, 'rgba(40,54,70,.4)'); tree(g, x, y, H, s, '#1b232d', { snow: 'rgba(214,224,234,.8)', lw: .027 }); });
    }]],
    live(c, k) {
      const H = .165, a = -.36, x = mix(a, .4, k), y = .062; c.fillStyle = 'rgba(48,62,80,.6)'; // his footprints stay behind him
      for (let i = 0, q = -1.6; q < x; i++, q += H * .32) { c.beginPath(); c.ellipse(q, y + (i % 2 ? .004 : -.002), .007, .0024, 0, 0, TAU); c.fill(); }
      oval(c, x + .02, y + .002, .06, .005, 'rgba(34,46,62,.45)'); person(c, x, y, H, { walk: (x - a) / (H * .64), coat: .26, col: '#0c1118', rim: 'rgba(226,234,242,.6)', bow: .5, hat: 1 });
    },
    snow: .8,
  };

  // ---------- 6. the shore ----------
  const shore = {
    desk: [[0, -.08], [1, .08]], tele: [[0, .06], [1, .2]],
    layers: [[.4, (g, B) => { box(g, -B, -TOP, B * 2, TOP + BOT, down(g, -TOP, -.15, [[0, '#55636f'], [.55, '#93a1ab'], [1, '#cfd5d6']])); clouds(g, B, -1, -.3, .5, 33, 13); box(g, -B, -.36, B * 2, .22, down(g, -.36, -.14, [[0, 'rgba(224,226,220,0)'], [1, 'rgba(224,226,220,.6)']])); }],
      [1, (g, B) => {
        const r = rng(35); box(g, -B, -.15, B * 2, .15, down(g, -.15, 0, [[0, '#8d9ba4'], [.4, '#77878f'], [1, '#98a3a5']])); fill(g, [[.3, -.15], [.45, -.158], [.8, -.166], [B, -.172], [B, -.146], [.3, -.147]], '#77858c');
        box(g, -B, -.012, B * 2, .7, down(g, -.012, .45, [[0, '#a9aea8'], [.2, '#989b92'], [.6, '#6a6d66'], [1, '#32383a']]));
        for (let i = 0; i < 26; i++) { const f = r(), y = .012 + f * .32, x = mix(-B, B, r()), a = .08 + f * .16 + r() * .1; g.fillStyle = down(g, y - .02, y + .02, [[0, '#8796a0'], [1, '#c2cacb']]); g.globalAlpha = .75; g.beginPath(); for (let q = 0; q <= 24; q++) { const an = q / 24 * TAU, n = .7 + .5 * noise1(i * 7 + 3 + 1.4 * Math.cos(an) + Math.sin(an)); g.lineTo(x + Math.cos(an) * a * n, y + Math.sin(an) * a * .055 * n); } g.fill(); g.globalAlpha = 1; } // shallow pools that hold the sky
        for (let i = 0; i < 260; i++) { const f = r() ** 1.5, y = .006 + f * .42, s = .002 + f * .016 * r(), x = mix(-B, B, r()); oval(g, x, y, s * 1.5, s * .75, rgba(mixc([58, 64, 66], [124, 128, 124], r()))); oval(g, x - s * .3, y - s * .3, s * .8, s * .3, 'rgba(206,212,210,.35)'); }
        for (let i = 0; i < 420; i++) { const f = r(), y = .2 + f * .36, l = .02 + f * .05, u = r() < .5 ? -1 : 1, x = u * mix(.45, B, Math.sqrt(r())); line(g, [[x, y], [x + l * (.2 + r() * .4), y - l]], .0018, r() > .5 ? '#5d5f52' : '#85836f'); }
        // rails for the camera, laid on boards over the wet sand
        for (let i = 0; i < 15; i++) line(g, [[-.02 + i * .036, .053], [-.034 + i * .037, .079]], .005, '#4c4a45'); line(g, [[-.04, .056], [.51, .056]], .003, '#23282c'); line(g, [[-.055, .074], [.51, .074]], .0035, '#23282c');
      }]],
    live(c, k, t) {
      for (let j = 0; j < 6; j++) { const f = (t * .035 + j / 6) % 1, y = mix(-.12, .004, f * f), a = Math.sin(f * Math.PI); c.strokeStyle = `rgba(232,238,238,${(a * .7).toFixed(3)})`; c.lineWidth = .001 + f * .004; c.beginPath(); for (let x = -this.B; x <= this.B; x += .03) c.lineTo(x, y + noise1(x * 6 + j * 9 + 40 + t * .05) * .014 * f); c.stroke(); }
      // a small crew: the camera on its dolly, somebody pushing, somebody with a board, and one who stands apart
      const dx = mix(.34, .14, smooth(seg(k, .1, .85))), o = { col: '#14191e', rim: 'rgba(226,232,232,.5)' };
      box(c, dx - .05, .052, .1, .012, '#1a1f24'); [-.035, .035].forEach((q) => oval(c, dx + q, .067, .008, .008, '#0e1216')); line(c, [[dx - .01, .05], [dx - .01, -.055]], .008, '#14191e'); box(c, dx - .034, -.088, .05, .034, '#14191e'); box(c, dx - .058, -.08, .026, .016, '#14191e'); oval(c, dx - .012, -.1, .013, .013, '#14191e'); oval(c, dx + .014, -.1, .013, .013, '#14191e');
      person(c, dx + .024, .052, .13, { ...o, dir: -1, bow: .8, hand: [.12, -.75] }); person(c, dx + .085, .078, .15, { ...o, dir: -1, walk: k > .1 && k < .85 ? dx * -10 : null, hand: [.2, -.62], hat: 1 }); person(c, .44, .072, .15, { ...o, dir: -1, hand: [.24, -.6] }); fill(c, [[.375, -.055], [.41, -.065], [.415, 0], [.38, .008]], '#e9ecea');
      person(c, -.1, .09, .165, { ...o, coat: .27, hat: 1, bow: .4, dir: -1 }); oval(c, -.1, .092, .05, .004, 'rgba(30,38,44,.35)');
      c.strokeStyle = '#4d5a63'; c.lineWidth = .0028; c.beginPath(); for (let i = 0; i < 7; i++) { const u = (hash(i + 20) + t * .014 * (1 + hash(i))) % 1, x = mix(this.hw + .1, -this.hw - .1, u), y = -.42 - hash(i + 4) * .25 + Math.sin(t * .5 + i * 2) * .02, f = .006 + Math.sin(t * 3 + i * 3) * .008; c.moveTo(x - .02, y - f * .4); c.quadraticCurveTo(x - .009, y - f - .004, x, y); c.quadraticCurveTo(x + .009, y - f - .004, x + .02, y - f * .4); } c.stroke();
      c.fillStyle = `rgba(14,22,34,${(.62 * smooth(seg(k, .4, .95))).toFixed(3)})`; c.fillRect(-this.B, -TOP, this.B * 2, TOP + BOT); // December: the day closes early
    },
  };

  // ---------- 7. Paris ----------
  const DOOR = -.0025, WX = .1325, WY = -.612; // the street door; the middle and the top of the lit window, third floor
  const paris = {
    desk: [[0, .12], [1, .03]], tele: [[0, .33], [.1, .33], [.55, .07], [1, .07]],
    layers: [[.5, (g, B) => {
      const r = rng(52); box(g, -B, -TOP, B * 2, TOP + BOT, down(g, -TOP, 0, [[0, '#0d141f'], [.55, '#223044'], [1, '#5a6b80']])); clouds(g, B, -1, -.4, .2, 71, 9);
      for (let x = -B; x < B;) { const w = .09 + r() * .08, H = .36 + r() * .16; box(g, x, -H, w, H + .1, '#33425a'); fill(g, [[x, -H], [x + .012, -H - .05], [x + w - .012, -H - .05], [x + w, -H]], '#2a3850'); box(g, x + .012, -H - .054, w - .024, .006, '#94a6ba'); box(g, x + w * .3, -H - .085, .02, .035, '#2a3850'); for (let i = 0; i < 8; i++) box(g, x + .012 + r() * (w - .03), -H + .03 + r() * H * .7, .007, .014, 'rgba(20,30,46,.6)'); x += w; }
      box(g, -B, -.45, B * 2, .5, down(g, -.45, 0, [[0, 'rgba(128,146,168,0)'], [1, 'rgba(128,146,168,.45)']]));
    }], [1, (g, B) => {
      const r = rng(58), P = .135, F = .145;
      // one stone apartment house: shops' height below, four floors with shutters and iron balconies, a zinc roof
      const house = (x0, n, top, tone, own) => {
        const w = n * P, x1 = x0 + w, st = (k) => rgba(mixc([24, 32, 44], tone, k));
        box(g, x0, top, w, .02 - top, across(g, x0, x1, [[0, st(1)], [1, st(.72)]]));
        for (let i = 0; i < 90; i++) box(g, x0 + r() * w * .96, mix(top, 0, r()), .012 + r() * .03, .0025, r() > .5 ? 'rgba(16,24,36,.13)' : 'rgba(206,218,230,.08)');
        fill(g, [[x0, top], [x0 + .035, top - .14], [x1 - .035, top - .14], [x1, top]], '#33435a'); for (let q = .02; q < w - .02; q += .022) line(g, [[x0 + q, top], [mix(x0 + q, (x0 + x1) / 2, .08), top - .14]], .0015, 'rgba(12,18,28,.4)'); box(g, x0 + .03, top - .146, w - .06, .009, '#bccbda'); [.16, .8].forEach((q) => { box(g, x0 + w * q, top - .235, .05, .1, '#435267'); box(g, x0 + w * q - .004, top - .24, .058, .008, '#c0cedd'); [0, 1, 2].forEach((i) => box(g, x0 + w * q + .006 + i * .015, top - .258, .008, .02, '#5c4a48')); });
        box(g, x0 - .01, top - .008, w + .02, .02, st(1.12)); box(g, x0 - .012, top - .014, w + .024, .007, '#c6d3e0'); for (let q = 0; q < w; q += .014) box(g, x0 + q, top + .013, .007, .008, st(.55));
        for (let y = -.185; y < 0; y += .03) line(g, [[x0, y], [x1, y]], .0025, 'rgba(14,20,32,.4)'); box(g, x0 - .004, -.204, w + .008, .012, st(1.1)); box(g, x0 - .004, -.207, w + .008, .004, '#b2c2d2');
        for (let i = 0; i < n; i++) {
          const x = x0 + P * (i + .5);
          box(g, x - .038, top + .055, .076, .092, '#46556a'); fill(g, [[x - .038, top + .055], [x, top + .03], [x + .038, top + .055]], '#46556a'); // the attic row is lower
          for (let y = -.322; y > top + .03; y -= F) {
            const mine = own && Math.abs(x - WX) < .01 && Math.abs(y - WY) < .02, shut = !mine && r() < .4;
            box(g, x - .042, y - .009, .084, .13, st(1.18)); box(g, x - .046, y - .014, .092, .007, st(1.3));
            box(g, x - .035, y, .07, .112, down(g, y, y + .112, [[0, '#0e1623'], [1, '#1c2a3d']])); line(g, [[x, y], [x, y + .112]], .004, '#64758a'); [.036, .072].forEach((q) => line(g, [[x - .035, y + q], [x + .035, y + q]], .0022, '#64758a'));
            (shut ? [-.035, 0] : [-.066, .04]).forEach((o) => { const sw = shut ? .035 : .026; box(g, x + o, y, sw, .112, '#54677c'); for (let q = .006; q < .108; q += .0065) box(g, x + o + .003, y + q, sw - .006, .0022, 'rgba(16,24,36,.6)'); box(g, x + o, y, .002, .112, '#8094a9'); });
            box(g, x - .064, y + .112, .128, .008, st(.6)); box(g, x - .064, y + .108, .128, .005, '#c8d5e2'); // balcony, with snow on its edge
          }
          if (own && Math.abs(x - DOOR) < .01) { box(g, x - .058, -.186, .116, .2, st(1.2)); box(g, x - .064, -.194, .128, .01, st(1.35)); box(g, x - .042, -.17, .084, .18, '#0c121b'); box(g, x - .054, .006, .108, .012, '#a9b9ca'); } else { box(g, x - .032, -.158, .064, .1, '#0f1826'); [-.02, 0, .02].forEach((q) => line(g, [[x + q, -.158], [x + q, -.058]], .003, '#3f4f64')); box(g, x - .038, -.058, .076, .007, '#b8c7d6'); }
        }
      };
      house(-1.62, 5, -.7, [92, 106, 124], 0); house(-.94, 4, -.62, [112, 122, 134], 0); box(g, -.4, -.62, .06, .64, '#3a485c'); house(.68, 6, -.68, [84, 98, 118], 0); house(-.34, 6, -.8, [138, 146, 154], 1);
      // the pavement, the kerb, and wet cobbles with the snow half melted on them
      box(g, -B, .012, B * 2, .05, down(g, .012, .062, [[0, '#8b9db1'], [1, '#a6b6c7']])); box(g, -B, .062, B * 2, .01, '#4b5a6e'); box(g, -B, .072, B * 2, .6, down(g, .072, .42, [[0, '#4d5e74'], [.4, '#36465b'], [1, '#182230']]));
      for (let y = .078, j = 0; y < .52; j++) { const s = .008 + (y - .07) * .075, sw = s * 2.3; for (let x = -B - (j % 2) * sw / 2; x < B; x += sw) { const v = r(); box(g, x + s * .1, y, sw - s * .22, s * .8, `rgba(${v > .5 ? '134,156,182' : '12,18,28'},${(.06 + v * .15).toFixed(3)})`); } y += s; }
      const streak = (x) => { for (let i = 0; i < 16; i++) lum(g, WARM, x + (hash(i + x * 9) - .5) * .02, .085 + i * .017, .03 + hash(i * 3 + x) * .03, .5 * (1 - i / 17), .008); }; // a light broken up by the stones
      const e = rng(77); for (let i = 0; i < 44; i++) { const f = e() ** 1.5, y = .08 + f * .36, x = mix(-B, B, e()), a = .05 + f * .2 + e() * .05; g.fillStyle = 'rgba(176,194,212,.5)'; g.beginPath(); for (let q = 0; q <= 20; q++) { const an = q / 20 * TAU, m = .6 + .6 * noise1(i * 7 + 3 + 1.5 * Math.cos(an) + Math.sin(an)); g.lineTo(x + Math.cos(an) * a * m, y + Math.sin(an) * a * .09 * m); } g.fill(); }
      streak(WX); // the lit window, long in the wet stones
      [-.27, .53].forEach((x) => { box(g, x - .012, .02, .024, .04, '#0f1722'); line(g, [[x, .05], [x, -.27]], .009, '#0f1722'); line(g, [[x - .022, -.255], [x + .022, -.255]], .005, '#0f1722'); fill(g, [[x - .012, -.27], [x + .012, -.27], [x + .021, -.322], [x - .021, -.322]], '#ffe2a6'); fill(g, [[x - .025, -.322], [x, -.35], [x + .025, -.322]], '#0f1722'); line(g, [[x, -.27], [x, -.322]], .003, '#4a3a24'); lum(g, WARM, x, -.297, .27, .6); lum(g, WARM, x, .055, .2, .5, .03); streak(x); });
    }]],
    live(c, k, t) {
      // the window: one man, and after the door has closed, the boy beside him. No other window on the street is lit
      const x = WX - .035, two = smooth(seg(k, .71, .78)); lum(c, WARM, WX, WY + .056, .26, .5 + .15 * two); box(c, x, WY, .07, .112, down(c, WY, WY + .112, [[0, '#ffe6ae'], [.6, '#f4bd68'], [1, '#c98a44']]));
      c.save(); c.beginPath(); c.rect(x, WY, .07, .112); c.clip(); bust(c, WX - .013 * two + Math.sin(t * .4) * .0008, WY + .068, .066, '#22150c', null, mix(-.1, .1, two)); if (two) { c.globalAlpha = two; bust(c, WX + .02 + (1 - two) * .03, WY + .08, .054, '#2a1a0f', null, -.12); c.globalAlpha = 1; } c.restore();
      [0, .07].forEach((o) => line(c, [[x + o, WY], [x + o, WY + .112]], .005, '#6a5236')); line(c, [[x, WY + .026], [x + .07, WY + .026]], .0025, '#6a5236');
      c.strokeStyle = '#0c131d'; c.lineWidth = .0026; c.beginPath(); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const bx = -.2725 + i * .135, by = -.322 - j * .145; if (by < -.7) continue; c.moveTo(bx - .06, by + .076); c.lineTo(bx + .06, by + .076); for (let q = -.06; q <= .061; q += .012) { c.moveTo(bx + q, by + .076); c.lineTo(bx + q, by + .108); } } c.stroke(); // the iron rails, in front of the glass
      // the two of them walk on the scroll; past the door sill they go in and are lost in the hall
      const boy = mix(.6, DOOR - .07, seg(k, .03, .6)), open = Math.min(smooth(seg(k, .38, .44)), 1 - smooth(seg(k, .61, .67)));
      if (open > 0) { box(c, DOOR - .042, -.17, .084, .18, down(c, -.17, .01, [[0, '#f3bd6c'], [1, '#a8702f']])); lum(c, WARM, DOOR, -.06, .2, .5 * open); c.globalAlpha = .4 * open; fill(c, [[DOOR - .04, .016], [DOOR + .04, .016], [DOOR + .085, .15], [DOOR - .085, .15]], '#ffc878'); c.globalAlpha = 1; }
      const walker = (at, H, o) => { const e = c01((DOOR - at) / .06), y = mix(.044, .008, e); if (e >= 1) return; c.save(); c.globalAlpha = 1 - e * e; if (!e) oval(c, at + .012, y + .001, H * .34, .004, 'rgba(18,28,42,.5)'); person(c, Math.max(DOOR, at), y, H * (1 - e * .06), { dir: -1, col: '#0a0f17', rim: 'rgba(255,216,156,.65)', walk: (.6 - at) / (H * .64), ...o }); c.restore(); };
      walker(boy - .075, .128, { coat: .3, bow: .6, hat: 1 }); walker(boy, .126, { age: .6, coat: .08, bag: 1 });
      const lw = .042 * (1 - open * .86); box(c, DOOR - .042, -.17, lw, .18, '#1f3a3a'); box(c, DOOR + .042 - lw, -.17, lw, .18, '#1f3a3a'); if (open < .3) { [-.036, .007].forEach((o) => { c.strokeStyle = '#47686a'; c.lineWidth = .002; c.strokeRect(DOOR + o, -.158, .029, .068); c.strokeRect(DOOR + o, -.08, .029, .07); }); line(c, [[DOOR, -.17], [DOOR, .01]], .002, '#0a1518'); oval(c, DOOR + .006, -.085, .003, .003, '#d8b45e'); }
    },
    snow: .9,
  };

  // ---------- 8. Cannes ----------
  const CX = .13, SY = -.21, STEP = 20, EDGE = (f) => mix(.19, .54, f), SYF = (f) => mix(SY, .4, f ** 1.35);
  const PRESS = [[-.28, .02], [-.42, .13], [-.17, -.05], [.44, -.04], [.55, .03], [.68, .12], [-.6, .06], [.8, .02]];
  const palm = (g, x, y, H, c, seed) => { const r = rng(seed), hx = x + H * .02, hy = y - H; g.strokeStyle = c; g.lineWidth = H * .022; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + H * .05, y - H * .5, hx, hy); g.stroke(); for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + r() * .3, l = H * (.24 + r() * .1), ex = hx + Math.cos(a) * l, ey = hy + Math.sin(a) * l * .55 + l * .4, mx = hx + Math.cos(a) * l * .55, my = hy + Math.sin(a) * l * .5 - l * .14; g.lineWidth = H * .005; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(mx, my, ex, ey); for (let q = 1; q < 12; q++) { const f = q / 12, u = 1 - f, px = u * u * hx + 2 * u * f * mx + f * f * ex, py = u * u * hy + 2 * u * f * my + f * f * ey, b = l * .2 * (1.15 - f); g.moveTo(px, py); g.lineTo(px + b * .25, py + b); g.moveTo(px, py); g.lineTo(px - b * .45, py + b * .8); } g.stroke(); } };
  const cannes = {
    desk: [[0, -.05], [1, .08]], tele: [[0, CX - .05], [1, CX]],
    layers: [[.4, (g, B) => { const r = rng(61); box(g, -B, -TOP, B * 2, TOP + BOT, down(g, -TOP, 0, [[0, '#0c1320'], [.6, '#22324a'], [1, '#4c6079']])); for (let i = 0; i < 70; i++) { g.globalAlpha = r() * .8; box(g, mix(-B, B, r()), -TOP + r() * .7, .002, .002, '#e4ecf5'); } g.globalAlpha = 1; for (let i = 0; i < 40; i++) lum(g, WARM, mix(-B, B, r()), -.05 - r() * .1, .012, .8); }],
      [1, (g, B) => {
        const r = rng(64);
        [[-.62, .72], [-.86, .6], [.93, .7]].forEach(([x, H], i) => palm(g, x, .02, H, '#0d1521', 70 + i));
        // the building: flat, modern, pale slabs, and one door full of light
        box(g, CX - .52, -.66, 1.04, .7, down(g, -.66, 0, [[0, '#3a4a60'], [1, '#61748b']])); box(g, CX - .55, -.69, 1.1, .035, '#8c9eb3'); box(g, CX - .55, -.655, 1.1, .008, '#1c2736'); for (let i = 0; i < 14; i++) { const x = CX - .5 + i * .075; if (Math.abs(x + .012 - CX) < .13) continue; box(g, x, -.62, .024, .6, across(g, x, x + .024, [[0, '#94a7bc'], [1, '#43546a']])); box(g, x + .026, -.6, .045, .56, '#18222f'); if (r() > .55) box(g, x + .03, -.56 + r() * .2, .036, .06, 'rgba(255,204,120,.35)'); }
        box(g, CX - .13, -.62, .26, .42, '#202c3c'); box(g, CX - .15, -.505, .3, .02, '#a5b6c8'); box(g, CX - .092, -.478, .184, .27, down(g, -.478, -.208, [[0, '#fff3d2'], [.6, '#ffe0a0'], [1, '#f6bf6c']])); [-.046, 0, .046].forEach((q) => line(g, [[CX + q, -.478], [CX + q, -.21]], .0025, 'rgba(150,104,52,.5)')); lum(g, WARM, CX, -.34, .42, .75);
        box(g, -B, -.03, B * 2, .7, down(g, -.03, .5, [[0, '#2b394c'], [1, '#101722']]));
        for (let i = 0; i < STEP; i++) { // the steps, wider and deeper towards us; a dark carpet up the middle
          const f0 = i / STEP, f1 = (i + 1) / STEP, y0 = SYF(f0), y1 = SYF(f1), a = EDGE(f0), b = EDGE(f1), m = mix(y0, y1, .58), am = mix(a, b, .58), l = 1 - f0 * .55, tone = (c) => rgba(mixc([14, 20, 30], c, l));
          [[1, [176, 184, 190], [84, 98, 116]], [.56, [104, 52, 58], [56, 28, 38]]].forEach(([q, tread, riser]) => { fill(g, [[CX - a * q, y0], [CX + a * q, y0], [CX + am * q, m], [CX - am * q, m]], tone(tread)); fill(g, [[CX - am * q, m], [CX + am * q, m], [CX + b * q, y1], [CX - b * q, y1]], tone(riser)); });
          line(g, [[CX - am, m], [CX + am, m]], .0015, tone([214, 218, 218])); }
        g.save(); g.globalCompositeOperation = 'lighter'; fill(g, [[CX - .09, SY], [CX + .09, SY], [CX + .3, .3], [CX - .3, .3]], down(g, SY, .3, [[0, 'rgba(255,206,120,.42)'], [1, 'rgba(255,190,100,0)']])); g.restore();
        // guests and photographers on both sides
        [-1, 1].forEach((s) => { for (let q = 0; q < 34; q++) { const f = .04 + q / 34 * .8, y = SYF(f) + .025, H = .1 + f * .15, x = CX + s * (EDGE(f) + .03 + r() * .16 + f * .06); person(g, x, y, H, { dir: -s, coat: r() > .6 ? .32 : .16, col: rgba(mixc([38, 50, 66], [10, 14, 21], f)), rim: 'rgba(255,214,150,.42)', hand: r() > .6 ? [.14, -.86] : null }); } for (let q = 0; q < 7; q++) { const f = .05 + q * .12, x = CX + s * (EDGE(f) + .012), y = SYF(f); line(g, [[x, y], [x, y - .04 - f * .05]], .003 + f * .002, '#b59a64'); } });
      }]],
    live(c, k, t, p) {
      // the boy: small in the door, his shadow all the way down the steps towards us
      const H = .135, up = smooth(seg(k, .35, .6)), y = SY + .012; c.save(); c.globalAlpha = .55; fill(c, [[CX - .012, y], [CX + .012, y], [CX + .055, .24], [CX - .055, .24]], down(c, y, .24, [[0, 'rgba(16,10,14,.95)'], [1, 'rgba(16,10,14,0)']])); c.restore();
      person(c, CX, y, H, { age: .6, coat: .05, col: '#120d10', rim: 'rgba(255,236,196,.9)', hand: [mix(.08, .03, up), mix(-.42, -.63, up)] }); c.save(); c.translate(CX + H * mix(.08, .02, up), y + H * mix(-.42, -.64, up)); c.rotate(-.25); box(c, -.014, -.004, .028, .008, '#fff6dc'); box(c, -.002, -.0045, .004, .009, '#a8433c'); c.restore(); lum(c, WARM, CX, y - H * .62, .035, .5 * up);
      flashes(c, t, p, PRESS, .13);
    },
  };

  // ---------- 9. Sainte-Geneviève-des-Bois ----------
  // An Orthodox cross: a short bar over the long one, and a slanted one below. Snow lies on every bar.
  const cross3 = (g, x, y, H, c, sn) => { const w = H * .075, b = (yy, l, q = 0) => { line(g, [[x - l, y - H * yy - q], [x + l, y - H * yy + q]], w, c); line(g, [[x - l, y - H * yy - q - w * .62], [x + l, y - H * yy + q - w * .62]], w * .42, sn); }; line(g, [[x, y], [x, y - H]], w, c); b(.9, H * .1); b(.7, H * .24); b(.36, H * .14, H * .05); box(g, x - w * .6, y - H - w * .35, w * 1.2, w * .4, sn); };
  const GR = (() => { const r = rng(83), a = []; [[-.03, .075, .095], [.015, .11, .13], [.085, .165, .19], [.2, .25, .3]].forEach(([y, H, st], j) => { for (let x = -1.3 + r() * .1; x < 1.4; x += st * (.8 + r() * .4)) if (Math.abs(x - mix(.18, -.02, j / 3)) > .04 + j * .035 && (j < 3 || Math.abs(x) > .32)) a.push({ x, y: y + r() * .015, H: H * (.8 + r() * .4), stone: r() < .22, lamp: r() < .24, j }); }); return a; })();
  const CH = [.2, -.05]; // the church: the middle of its front wall, on the ground
  const grave = {
    desk: [[0, -.08], [1, .06]], tele: [[0, -.12], [1, .16]],
    layers: [[.4, (g, B) => { const r = rng(91); box(g, -B, -TOP, B * 2, TOP + BOT, down(g, -TOP, -.05, [[0, '#17212f'], [.5, '#35475d'], [1, '#8395a9']])); clouds(g, B, -.95, -.35, .24, 44, 10); for (let i = 0; i < 26; i++) birch(g, mix(-B, B, (i + r()) / 26), -.03, .4 + r() * .28, 200 + i, .12); box(g, -B, -.36, B * 2, .4, down(g, -.36, 0, [[0, 'rgba(148,166,186,0)'], [1, 'rgba(148,166,186,.6)']])); }],
      [1, (g, B) => {
        const r = rng(88), [x, y] = CH; box(g, -B, -.05, B * 2, .8, down(g, -.05, .4, [[0, '#a7b8ca'], [.3, '#8699b0'], [1, '#3a4b61']]));
        [[-.72, .62, 301], [-.5, .56, 305], [.62, .6, 309], [.74, .54, 312]].forEach(([q, H, s]) => birch(g, q, -.02, H, s, .5));
        // the church: white walls after the old ones of Novgorod and Pskov, one drum, one blue onion dome
        const w = .15, H = .25; oval(g, x + .04, y + .004, .27, .012, 'rgba(38,54,74,.4)');
        fill(g, [[x + w, y], [x + w, y - H], [x + w + .1, y - H + .02], [x + w + .1, y - .008]], '#6f8297'); box(g, x + w + .1, y - .15, .05, .148, '#7d90a5'); fill(g, [[x + w + .1, y - .15], [x + w + .15, y - .15], [x + w + .13, y - .19], [x + w + .1, y - .19]], '#c9d6e3');
        fill(g, [[x - w, y], [x - w, y - H], [x, y - H - .085], [x + w, y - H], [x + w, y]], across(g, x - w, x + w, [[0, '#e6ecf1'], [.6, '#cfd9e3'], [1, '#aebdcc']]));
        fill(g, [[x + w, y - H], [x, y - H - .085], [x + .09, y - H - .075], [x + w + .11, y - H + .014]], '#b9c8d7'); line(g, [[x - w - .012, y - H + .004], [x, y - H - .09], [x + w + .012, y - H + .004]], .012, '#f0f5f9'); line(g, [[x - w - .006, y - H + .012], [x, y - H - .08], [x + w + .006, y - H + .012]], .003, '#66798e');
        [-1, -.36, .36, 1].forEach((q) => { const e = Math.abs(q) < 1 ? .045 : 0; box(g, x + q * (w - .008) - .007, y - H - e, .014, H + e, 'rgba(248,251,253,.8)'); }); [-.68, 0, .68].forEach((q) => { g.strokeStyle = 'rgba(112,130,150,.7)'; g.lineWidth = .003; g.beginPath(); g.arc(x + q * w, y - H + (q ? .02 : -.02), .034, Math.PI, 0); g.stroke(); });
        const dy = y - H - .055, dg = across(g, x - .04, x + .04, [[0, '#edf2f6'], [.6, '#c3cfdb'], [1, '#8b9db0']]); box(g, x - .038, dy - .1, .076, .11, dg); [-.02, 0, .02].forEach((q) => box(g, x + q - .003, dy - .075, .006, .042, '#33455a')); for (let i = 0; i < 9; i++) oval(g, x - .034 + i * .0085, dy - .09, .003, .0045, '#75889c'); box(g, x - .043, dy - .106, .086, .008, '#f1f6fa');
        g.fillStyle = across(g, x - .062, x + .062, [[0, '#5b8ac6'], [.35, '#3f6daf'], [1, '#1c3a6c']]); g.beginPath(); g.moveTo(x - .036, dy - .105); g.bezierCurveTo(x - .085, dy - .145, x - .058, dy - .185, x - .022, dy - .205); g.quadraticCurveTo(x - .004, dy - .22, x, dy - .245); g.quadraticCurveTo(x + .004, dy - .22, x + .022, dy - .205); g.bezierCurveTo(x + .058, dy - .185, x + .085, dy - .145, x + .036, dy - .105); g.fill(); g.strokeStyle = 'rgba(214,230,246,.6)'; g.lineWidth = .006; g.beginPath(); g.moveTo(x - .05, dy - .16); g.quadraticCurveTo(x - .036, dy - .192, x - .012, dy - .208); g.stroke(); // snow on the shoulder of the dome
        cross3(g, x, dy - .238, .075, '#d8b45e', 'rgba(255,240,200,.5)');
        box(g, x - .026, y - .1, .052, .1, '#3a2a20'); oval(g, x, y - .1, .026, .02, '#3a2a20'); g.strokeStyle = '#f3f7fa'; g.lineWidth = .006; g.beginPath(); g.moveTo(x - .032, y); g.lineTo(x - .032, y - .1); g.arc(x, y - .1, .032, Math.PI, 0); g.lineTo(x + .032, y); g.stroke();
        // the belfry: a wall with three arches, a bell in each
        const b = x - .33; box(g, b, y - .24, .13, .24, across(g, b, b + .13, [[0, '#dde5ec'], [1, '#a5b5c6']])); fill(g, [[b - .01, y - .24], [b + .065, y - .29], [b + .14, y - .24]], '#eef3f7'); [0, 1, 2].forEach((i) => { const q = b + .014 + i * .037; box(g, q, y - .19, .026, .06, '#4d6179'); oval(g, q + .013, y - .19, .013, .013, '#4d6179'); fill(g, [[q + .006, y - .15], [q + .01, y - .178], [q + .016, y - .178], [q + .02, y - .15]], '#4a3b28'); }); box(g, b + .048, y - .085, .034, .085, '#52667e'); oval(g, b + .065, y - .085, .017, .015, '#52667e');
        fill(g, [[x - .025, y + .003], [x + .025, y + .003], [.12, .55], [-.24, .55]], down(g, y, .5, [[0, 'rgba(214,226,238,.6)'], [1, 'rgba(120,140,164,.25)']])); for (let i = 0; i < 44; i++) { const f = (i / 44) ** 1.6; oval(g, mix(x, -.06, f) + (i % 2 ? 1 : -1) * mix(.006, .035, f) + (r() - .5) * .04 * f, y + .02 + f * .5, .003 + f * .013, .0012 + f * .005, 'rgba(52,70,92,.55)'); }
        lumps(g, B, 0, .45, 60, 89, 'rgba(206,220,234,.17)', 'rgba(38,54,74,.16)');
        GR.forEach((q) => { const c = rgba(mixc([92, 108, 126], [20, 27, 37], q.j / 3)), s = q.H; oval(g, q.x + s * .12, q.y + s * .03, s * .42, s * .06, 'rgba(34,48,68,.35)'); g.fillStyle = '#b9c9d9'; g.beginPath(); g.moveTo(q.x - s * .32, q.y + s * .05); g.quadraticCurveTo(q.x, q.y - s * .15, q.x + s * .34, q.y + s * .05); g.fill(); if (q.stone) { box(g, q.x - s * .17, q.y - s * .5, s * .34, s * .5, c); oval(g, q.x, q.y - s * .5, s * .17, s * .1, c); oval(g, q.x, q.y - s * .56, s * .17, s * .07, '#d5e0ea'); cross3(g, q.x, q.y - s * .56, s * .4, c, '#d5e0ea'); } else cross3(g, q.x, q.y, s, c, '#d5e0ea'); });
      }]],
    live(c, k, t) {
      const [x, y] = CH; [-.68, .68].forEach((q) => { const wx = x + q * .15; box(c, wx - .012, y - .175, .024, .075, '#ffd38a'); oval(c, wx, y - .175, .012, .012, '#ffd38a'); line(c, [[wx, y - .187], [wx, y - .1]], .002, '#7a4f24'); line(c, [[wx - .012, y - .14], [wx + .012, y - .14]], .002, '#7a4f24'); lum(c, WARM, wx, y - .14, .13, .55 + .05 * Math.sin(t * 1.3 + q * 4)); lum(c, WARM, wx, y + .02, .08, .4, .02); });
      GR.forEach((q, i) => { if (!q.lamp || q.j > 2) return; const a = .6 + .4 * noise1(t * 2.6 + i * 9); box(c, q.x + q.H * .16, q.y - q.H * .02, q.H * .055, q.H * .07, '#e79a4a'); lum(c, WARM, q.x + q.H * .19, q.y, q.H * .4, .6 * a); });
      // four people on the path, standing still; the boy beside one of them
      [[.03, .06, .15, 1, .28], [.065, .064, .137, .62, .16], [-.035, .072, .15, 1, .3], [.125, .05, .14, 1, .24]].forEach(([q, yy, H, age, coat], i) => { oval(c, q + .02, yy + .002, H * .32, .005, 'rgba(24,36,52,.5)'); person(c, q, yy, H, { age, coat, bow: i === 1 ? .9 : .5, col: '#0a0e15', rim: 'rgba(206,220,236,.55)' }); });
    },
    front: [1.5, (g) => { birch(g, -.95, .5, 1.55, 402, 1); birch(g, .92, .46, 1.5, 407, 1); birch(g, 1.12, .5, 1.6, 411, 1); }],
    snow: 1.3,
  };

  const PLACES = [moscow, italy, milan, cinema, berlin, shore, paris, cannes, grave];

  // ---------- the camera and the joins ----------
  // Everything still in a place, painted once per screen size.
  const bake = (st, i, n) => {
    const id = `${i}|${n}`; if (st.L[id]) return st.L[id];
    const P = PLACES[i], paint = (n === 'f' ? P.front : P.layers[n])[1], { U, B, up, dn } = st.v, s = Math.min(st.dpr, 1.3), c = make(B * 2 * U * s, (up + dn) * U * s), g = c.getContext('2d');
    g.scale(U * s, U * s); g.translate(B, up); paint(g, B); return (st.L[id] = c);
  };
  const draw = (ctx, st, i, k, t, p) => {
    const P = PLACES[i], { w, h, U, B, up, dn, hw, gy } = st.v, cam = keyv(hw < .6 ? P.tele : P.desk, k, true)[0];
    P.hw = hw; P.B = B;
    const live = (name, f = 1) => { if (!P[name]) return; ctx.save(); ctx.translate(w / 2 - cam * f * U, gy); ctx.scale(U, U); P[name](ctx, k, t, p); ctx.restore(); };
    const put = (n, f) => ctx.drawImage(bake(st, i, n), w / 2 - (cam * f + B) * U, gy - up * U, B * 2 * U, (up + dn) * U);
    P.layers.forEach(([f, , under], n) => { if (under) live('under'); put(n, f); });
    live('live'); if (P.front) { put('f', P.front[0]); live('over', P.front[0]); }
    if (P.snow) { const n = Math.round(P.snow * (hw < .6 ? 60 : 110)); [[1.6, .05, 3], [2.6, .08, 7], [3.4, .13, 11]].forEach(([size, fall, seed], j) => flecks(ctx, w, h, { n: n >> j, seed: seed + i, size, fall, drift: -.018 - j * .012, t, color: '#e4edf6', alpha: .75 })); }
  };
  const wallEdge = (g, w, h) => { g.fillStyle = across(g, 0, w, [[0, '#0b0e13'], [.06, '#1f2833'], [.12, '#131922'], [.5, '#0d1117'], [.88, '#131922'], [.94, '#222c38'], [1, '#0b0e13']]); g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 260; i++) { g.fillStyle = r() > .5 ? 'rgba(120,140,165,.05)' : 'rgba(0,0,0,.16)'; g.fillRect(r() * w, r() * h, 2 + r() * 30, 1 + r() * 3); } };
  // a flat veil hides the change of place, and lighter and darker cloud drifting over it keeps the join a picture
  const mist = (ctx, w, h, t, a, col) => { if (a <= 0) return; ctx.save(); ctx.fillStyle = rgba(col, smooth(c01(a * 1.15))); ctx.fillRect(0, 0, w, h); const s = Math.max(w, h) * 1.2; for (let i = 0; i < 6; i++) { ctx.globalAlpha = a * .62; ctx.drawImage(cloud(), (hash(i + 2) - .5) * w * 1.1 - s * .1 + Math.sin(t * .06 + i) * 24, (i / 6 - .16) * h * 1.05 - (a - 1) * h * .25, s, s * .36); } ctx.restore(); };
  // no date is known for the house or for the cinema, so those two read as the span around them
  const DATE = [[0, '7 March 1982'], [.071, 'September 1982'], [.14, '1982 to 1984'], [.25, '10 July 1984'], [.375, 'After July 1984'], [.485, '1985'], [.625, '13 December 1985'], [.665, '19 January 1986'], [.795, 'May 1986'], [.885, '29 December 1986']];

  SCENES.exile = {
    len: 900,
    rest: .955,
    init(el, st) {
      st.L = {};
      st.k = kit(el, {
        label: 'Moscow in the snow at night, a boy at a lit window and an aeroplane leaving; an Italian hill village and a ruined stone house; a press conference in a palace in Milan; a cinema with an empty sign and empty poster frames, a man carrying the last blank board down a ladder; the Berlin Wall in winter; a pale northern shore; a snowy Paris street where a boy with a suitcase and an older woman walk to a door below one lit window, which first holds one figure and then two; a boy alone at the top of a wide flight of steps; and a small white church with a blue dome among snow-covered crosses.',
        kicker: 'Exile · one take · 1982 to 1986',
        readout: ['Date'],
        beats: [
          [.006, .066, '7 March 1982. He flies from Moscow to Rome to make one film. His son, eleven, stays behind with his grandmother.'],
          [.071, .128, 'His wife joins him in September. The boy and his grandmother are refused permission to leave.'],
          [.155, .24, 'In the hill village of San Gregorio da Sassola, near Rome, he buys a ruined house. It is never rebuilt.'],
          [.266, .364, '10 July 1984, Milan. At a press conference in the Palazzo Serbelloni he says he will not go back to the Soviet Union.'],
          [.391, .474, 'At home his films are taken off the screens, and the press may not print his name.'],
          [.5, .57, '1985. A winter in West Berlin on a fellowship…'],
          [.59, .655, '…then Sweden, to film The Sacrifice. On 13 December doctors find lung cancer.'],
          [.682, .784, '19 January 1986, Paris. His son arrives. They have not seen each other for nearly four years.'],
          [.81, .874, 'In May the boy, fifteen, collects his father’s prize at Cannes.'],
          [.9, .995, 'He dies on 29 December 1986, and is buried among the Russian graves at Sainte-Geneviève-des-Bois, near Paris.'],
        ],
      });
    },
    frame(p, t, el, st) {
      const { w, h, dpr } = st.k.size(), { ctx } = st.k, key = `${w}|${h}|${dpr}`;
      if (st.key !== key) {
        const U = Math.min(h, w * 1.35), gy = h * (w > h ? .7 : .62), hw = w / 2 / U;
        st.key = key; st.dpr = dpr; st.L = {}; st.v = { w, h, U, gy, hw, B: hw + (hw < .6 ? .66 : .47), up: gy / U + .01, dn: (h - gy) / U + .01 };
      }
      const q = Math.min(.99999, Math.max(0, p)), at = (i) => c01((q - G[i][0]) / (G[i][1] - G[i][0])), U = st.v.U;
      const j = JOIN.findIndex((_, i) => Math.abs(q - G[i][1]) < HALF);
      if (j < 0) {
        const i = G.findIndex(([, b]) => q < b); draw(ctx, st, i, at(i), t, p);
        // paint the next place ahead of time, one layer a frame, so that no join has to wait for it
        const N = PLACES[i + 1]; if (N && at(i) > .25) { const n = [...N.layers.keys(), ...(N.front ? ['f'] : [])].find((m) => !st.L[`${i + 1}|${m}`]); if (n !== undefined) bake(st, i + 1, n); }
      } else {
        const u = (q - G[j][1] + HALF) / (HALF * 2);
        if (JOIN[j] === 'side') { // the camera tracks on: this place leaves, a dark wall goes by, the next one comes in
          const W = WALL * U, x = -smooth(u) * (w + W);
          const slip = (i, dx) => { if (dx >= w || dx <= -w) return; ctx.save(); ctx.beginPath(); ctx.rect(Math.max(0, dx), 0, w - Math.abs(dx), h); ctx.clip(); ctx.translate(dx * .72, 0); draw(ctx, st, i, at(i), t, p); ctx.restore(); };
          slip(j, x); slip(j + 1, x + w + W);
          st.L.wall ||= (() => { const c = make(W, h); wallEdge(c.getContext('2d'), W, h); return c; })(); ctx.drawImage(st.L.wall, x + w - 1, 0, W + 2, h);
        } else { // cloud or mist closes, and clears on the next place; 'up' also grows the picture down from its top edge, as if the camera rose into the cloud
          const rise = JOIN[j] === 'up', i = u < .5 ? j : j + 1, a = smooth(1 - Math.abs(u - .5) * 2);
          ctx.fillStyle = rise ? '#0f1621' : '#7c8a96'; ctx.fillRect(0, 0, w, h); ctx.save(); if (rise) { const z = 1 + a * .4; ctx.translate(w / 2 * (1 - z), 0); ctx.scale(z, z); } draw(ctx, st, i, at(i), t, p); ctx.restore(); mist(ctx, w, h, t, a, rise ? [58, 72, 92] : [128, 140, 150]);
        }
      }
      st.L.lens ||= (() => { const c = make(w / 3, h / 3), g = c.getContext('2d'), W = c.width, H = c.height, l = g.createRadialGradient(W / 2, H * .5, Math.min(W, H) * .42, W / 2, H * .5, Math.hypot(W, H) * .56); l.addColorStop(0, 'rgba(8,11,16,0)'); l.addColorStop(1, 'rgba(8,11,16,.62)'); g.fillStyle = l; g.fillRect(0, 0, W, H); return c; })();
      ctx.drawImage(st.L.lens, 0, 0, w, h);
      const end = seg(p, .988, 1.01) * .7; if (end > 0) { ctx.fillStyle = `rgba(13,15,18,${end.toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
      // evaluated on every frame, so that cross() always knows where the scroll was
      FLASH.forEach((f, m) => { if (cross(st, `f${m}`, p, f)) Sound.tick(); });
      let d = DATE[0][1]; DATE.forEach(([a, s]) => { if (p >= a) d = s; }); st.k.read(0, d);
      st.k.beat(p);
    },
  };

  // A quiet winter night: low wind that rises and falls slowly, and a little air above it.
  Sound.beds.exile = function () {
    return this.bed(1, (k) => {
      const [, f, v] = k.noise('lowpass', 240, .4, .07);
      k.lfo(f.frequency, .05, 80); k.lfo(v.gain, .037, .025);
      const [, , air] = k.noise('bandpass', 900, .6, .006); k.lfo(air.gain, .06, .004);
    });
  };
}
