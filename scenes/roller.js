// The Steamroller and the Violin: an original street in Moscow, a summer day around 1960, just after rain. It does
// not restage the film: there are no characters from it here, only its two worlds as objects, its colours and water.
//
//   0    – .15   we look down into a puddle: the houses hang in it upside down, the last rain makes rings
//   .15  – .36   the sun comes out; the camera lifts to the yellow house, its archway, the washing in the yard
//   .36  – .56   along the street to a road roller (teal, a design of its own), standing with its engine running on fresh steaming asphalt
//   .56  – .84   up and in to an open window: a violin, a music stand, light thrown by the water on the ceiling;
//                the panes of the open window break the street into pieces
//   .84  – 1     back out and down: roller and window together, and both again in the largest puddle
//
// The world: 1 unit = the height of the picture at zoom 1. y = 0 is the foot of the house walls, up is negative, and
// the street comes towards us from y = 0 to 1. A camera is [x, y, zoom] at the middle of the picture. The canvas is
// scaled so that everything is drawn directly in these units; a person is .15 tall.
// Reflections: the same upper world is drawn a second time, flipped at y = 0, into a smaller canvas, and that is laid
// into the puddles in thin strips that slide sideways, which is what makes it water.
{
  const X0 = -.7, X1 = 4.5, WX = 2.78, WY = -.305, WW = .19, WH = .17, FLIP = .9; // street ends; the open window; how tall reflections are
  const ROLL = 2.26, ROLLY = .115;
  const PUFF = sprite([[0, 'rgba(255,253,246,.5)'], [.5, 'rgba(255,253,246,.17)'], [1, 'rgba(255,253,246,0)']]);
  const SUN = sprite([[0, 'rgba(255,246,214,.9)'], [.3, 'rgba(255,240,196,.3)'], [1, 'rgba(255,240,196,0)']]);
  const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const line = (g, c, wd, pts) => { g.strokeStyle = c; g.lineWidth = wd; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const oval = (g, c, x, y, rx, ry = rx, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
  const shape = (g, c, pts) => { g.fillStyle = c; poly(g, pts); g.fill(); };
  const grad = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  // A picture of the part x…x+w, y…y+h of the world (or of any other drawing in units), at u pixels per unit.
  const tex = (x, y, w, h, u, draw) => {
    const c = document.createElement('canvas'); c.width = Math.ceil(w * u); c.height = Math.ceil(h * u);
    const g = c.getContext('2d'); g.setTransform(u, 0, 0, u, -x * u, -y * u); g.lineCap = g.lineJoin = 'round'; draw(g);
    return { c, x, y, w, h };
  };
  const put = (g, T, dx = 0, dy = 0) => g.drawImage(T.c, T.x + dx, T.y + dy, T.w, T.h);

  // ---------- puddles: wobbly ovals ----------
  const PUDDLES = [[1.02, .42, .64, .26], [2.72, .43, .66, .245], [1.88, .27, .13, .03], [-.2, .3, .24, .07], [3.8, .3, .26, .06], [1.9, .72, .22, .07], [.12, .62, .17, .05], [3.62, .66, .2, .07]];
  const pool = ([x, y, rx, ry], i, grow = 0) => {
    const q = new Path2D(), n = 26, at = (k) => { const a = (k % n) / n * TAU, r = .74 + .46 * noise2(Math.cos(a) * 1.5 + i * 7 + 20, Math.sin(a) * 1.5 + 20); return [x + Math.cos(a) * (rx * r + grow), y + Math.sin(a) * (ry * r + grow * .6)]; };
    for (let k = 0; k < n; k++) { const [a, b] = at(k), [c, d] = at(k + 1); if (k) q.quadraticCurveTo(a, b, (a + c) / 2, (b + d) / 2); else q.moveTo((a + c) / 2, (b + d) / 2); }
    const [a, b] = at(0), [c, d] = at(1); q.quadraticCurveTo(a, b, (a + c) / 2, (b + d) / 2); q.closePath();
    return q;
  };
  const POOLS = PUDDLES.map((q, i) => pool(q, i)), RIMS = PUDDLES.map((q, i) => pool(q, i, .012));
  const WATER = new Path2D(); POOLS.forEach((q) => WATER.addPath(q));

  // ---------- light thrown up by water: a net of bright lines, painted as a loop of small pictures ----------
  const NET = Array.from({ length: 20 }, (_, f) => {
    const c = document.createElement('canvas'); c.width = 150; c.height = 84;
    const g = c.getContext('2d'), im = g.createImageData(150, 84), a = f / 20 * TAU, ox = Math.cos(a) * .55, oy = Math.sin(a) * .55;
    for (let j = 0; j < 84; j++) for (let i = 0; i < 150; i++) {
      const u = i / 15, v = j / 8, wob = noise2(u * .7 + oy + 9, v * .7 + ox + 4) * 1.6;
      const n = noise2(u + ox + wob + 20, v + oy + 20), m = noise2(u * 1.7 - oy + 50, v * 1.7 + ox + wob + 50);
      const s = Math.pow(1 - Math.abs(2 * n - 1), 7) + .6 * Math.pow(1 - Math.abs(2 * m - 1), 8);
      const edge = c01(1.15 - Math.hypot((i - 75) / 75, (j - 42) / 42) * 1.15), o = (j * 150 + i) * 4; // fades out at its own rim
      im.data[o] = 255; im.data[o + 1] = 244; im.data[o + 2] = 204; im.data[o + 3] = 255 * Math.min(1, s) * smooth(edge);
    }
    g.putImageData(im, 0, 0); return c;
  });
  const ripples = (g, t, a, x, y, w, h) => {
    const f = t * 5, i = Math.floor(f), k = f - i, ga = g.globalAlpha;
    [[i, 1 - k], [i + 1, k]].forEach(([n, o]) => { g.globalAlpha = ga * a * o; g.drawImage(NET[n % 20], x, y, w, h); });
    g.globalAlpha = ga;
  };

  // ---------- the houses ----------
  const pane = (g, x, y, w, h, r) => { // glass: sky in it, with one slanting edge of a cloud or a roof
    box(g, grad(g, x, y, x + w * .4, y + h, [[0, '#a9cfe2'], [.5, '#5f8fae'], [1, '#2f4b5e']]), x, y, w, h);
    const k = h * (.35 + r() * .4); shape(g, r() > .5 ? 'rgba(238,240,232,.5)' : 'rgba(34,48,58,.45)', [[x, y + h], [x, y + k], [x + w, y + k - h * .2 * r()], [x + w, y + h]]);
  };
  const windowAt = (g, x, y, w, h, r, trim) => { // x is its middle, y its sill
    const l = x - w / 2, top = y - h;
    box(g, 'rgba(70,42,16,.28)', l - .004, top - .006, w + .022, h + .016); // its shadow on the wall
    box(g, trim, l - .01, top - .01, w + .02, h + .012); box(g, trim, l - .014, top - .021, w + .028, .009); box(g, 'rgba(80,50,24,.35)', l - .012, top - .012, w + .026, .003);
    pane(g, l, top, w / 2, h, r); pane(g, x, top, w / 2, h, r);
    if (r() > .45) { g.globalAlpha = .75; const s = r() > .5; shape(g, '#efe9da', [[l, top], [l + w * .4, top], [l + w * (s ? .12 : .3), y], [l, y]]); shape(g, '#efe9da', [[l + w, top], [l + w * .62, top], [l + w * .84, y], [l + w, y]]); g.globalAlpha = 1; }
    box(g, 'rgba(20,26,30,.45)', l, top, w, .006); box(g, 'rgba(20,26,30,.3)', l, top, .004, h);
    box(g, '#f6f1e2', x - .0025, top, .005, h); box(g, '#f6f1e2', l, top + h * .3, w, .004);
    box(g, trim, l - .016, y, w + .032, .007); box(g, 'rgba(70,42,16,.35)', l - .013, y + .007, w + .032, .005);
    if (r() > .68) for (let i = 0; i < 9; i++) oval(g, i % 3 ? '#4f7a38' : '#d2402c', l + w * (.2 + r() * .6), y - .006 - r() * .012, .005);
  };
  const pipe = (g, x, top) => { // a zinc drainpipe, bent at the foot, with its shadow to the right
    line(g, 'rgba(80,46,14,.35)', .011, [[x + .011, -top + .02], [x + .011, -.02]]);
    line(g, '#8d979b', .011, [[x, -top + .012], [x, -.026], [x + .014, -.012]]); line(g, '#d3dadb', .003, [[x - .003, -top + .015], [x - .003, -.028]]);
    shape(g, '#7d878b', [[x - .013, -top], [x + .013, -top], [x + .006, -top + .02], [x - .006, -top + .02]]);
    for (let y = -top + .07; y < -.04; y += .1) box(g, '#6d777b', x - .008, y, .016, .005);
  };
  const house = (g, x0, x1, H, col, o) => {
    const w = x1 - x0, r = rng(o.seed), dark = rgba(mixc(col, [96, 52, 18], .55)), trim = o.trim || '#f4ead0';
    // roof: tin, with chimneys
    [.18, .7].forEach((k, i) => { const cx = x0 + w * k; box(g, '#a4533a', cx, -H - .075, .035, .06); box(g, '#7c3b2a', cx + .022, -H - .075, .013, .06); box(g, '#d8cdb8', cx - .003, -H - .078, .041, .007); if (i) line(g, '#59605f', .003, [[cx + .1, -H - .02], [cx + .1, -H - .12]]), line(g, '#59605f', .002, [[cx + .075, -H - .105], [cx + .125, -H - .105]]); });
    shape(g, o.roof, [[x0 - .012, -H], [x0 + .03, -H - .036], [x1 - .03, -H - .036], [x1 + .012, -H]]);
    for (let x = x0 + .04; x < x1 - .03; x += .034) line(g, 'rgba(255,255,255,.18)', .0015, [[x, -H - .002], [x + (x < x0 + w / 2 ? .004 : -.004), -H - .034]]);
    // wall: lit from the upper left, patched, and dark with damp along the foot
    box(g, grad(g, x0, -H, x1, 0, [[0, rgba(mixc(col, [255, 246, 206], .28))], [.6, rgba(col)], [1, rgba(mixc(col, [150, 84, 30], .22))]]), x0, -H, w, H);
    for (let i = 0; i < 46; i++) { const a = r(); oval(g, a > .5 ? 'rgba(255,248,216,.07)' : 'rgba(126,70,22,.055)', x0 + .05 + r() * (w - .1), -r() * H * .92, .02 + r() * .06, .01 + r() * .04); }
    for (let i = 0; i < 800 * w; i++) box(g, r() > .5 ? 'rgba(255,250,224,.25)' : 'rgba(110,62,20,.2)', x0 + r() * w, -r() * H, .0016, .0016);
    for (let i = 0; i < 9; i++) { const x = x0 + r() * (w - .03), y = -H + .02 + r() * .05; box(g, grad(g, 0, y, 0, y + .16, [[0, 'rgba(98,64,30,.16)'], [1, 'rgba(98,64,30,0)']]), x, y, .006 + r() * .016, .16); }
    box(g, grad(g, 0, -.12, 0, 0, [[0, 'rgba(80,46,20,0)'], [1, 'rgba(70,42,24,.42)']]), x0, -.12, w, .12);
    box(g, '#8c8478', x0, -.026, w, .026); box(g, 'rgba(255,255,255,.2)', x0, -.026, w, .003);
    // cornice and belt
    box(g, 'rgba(84,48,16,.34)', x0, -H + .018, w, .012); box(g, trim, x0 - .008, -H - .002, w + .016, .012); box(g, trim, x0, -H + .012, w, .007);
    for (let x = x0 + .01; x < x1 - .01; x += .02) box(g, dark, x, -H + .011, .008, .005);
    if (o.belt) { box(g, 'rgba(84,48,16,.3)', x0, -o.belt + .008, w, .006); box(g, trim, x0, -o.belt, w, .009); }
    (o.rows || []).forEach(([y, wd, ht, xs]) => xs.forEach((x) => windowAt(g, x, y, wd, ht, r, trim)));
    (o.pipes || []).forEach((x) => pipe(g, x, H));
  };
  const facade = (g) => {
    house(g, -.8, .5, .47, [222, 160, 78], { seed: 3, roof: '#7f8f86', belt: .235, pipes: [-.72, .47], rows: [[-.275, .08, .12, [-.6, -.42, -.24, -.06, .12, .3]], [-.075, .08, .115, [-.6, -.42, -.24, .12, .3]]] });
    box(g, '#5b3524', -.105, -.17, .09, .17); box(g, '#74462f', -.1, -.165, .038, .14); box(g, '#74462f', -.058, -.165, .038, .14); box(g, '#f4ead0', -.118, -.182, .116, .012);
    // the yellow house: a cut-out archway leads through it
    house(g, .5, 1.62, .4, [246, 196, 62], { seed: 9, roof: '#b4553c', belt: .218, pipes: [.53, 1.59], rows: [[-.25, .078, .105, [.64, .79, .94, 1.2, 1.35, 1.5]], [-.07, .078, .11, [.64, .79, 1.35, 1.5]]] });
    shape(g, 'rgba(84,48,16,.25)', [[.87, -.4], [1.07, -.478], [1.29, -.4]]); shape(g, '#f4ead0', [[.86, -.402], [1.07, -.475], [1.28, -.402]]); shape(g, '#f0bf44', [[.905, -.41], [1.07, -.464], [1.235, -.41]]); oval(g, '#f4ead0', 1.07, -.427, .017); oval(g, '#4c6d80', 1.07, -.427, .011);
    const arch = (d) => { g.beginPath(); g.moveTo(1.07 - d, 0); g.lineTo(1.07 - d, -.12); g.arc(1.07, -.12, d, Math.PI, 0); g.lineTo(1.07 + d, 0); g.closePath(); };
    g.fillStyle = '#f4ead0'; arch(.1); g.fill(); shape(g, '#e2d3ae', [[1.055, -.226], [1.085, -.226], [1.08, -.198], [1.06, -.198]]);
    g.globalCompositeOperation = 'destination-out'; arch(.082); g.fill(); g.globalCompositeOperation = 'source-over';
    // a gap with a board fence: the tree and the new buildings show above it
    for (let x = 1.625, i = 0; x < 2.03; x += .019, i++) { const y = .13 + hash(i) * .008; box(g, ['#8b7a5a', '#9b8763', '#7e6f54'][i % 3], x, -y, .0175, y); shape(g, '#a8956e', [[x, -y], [x + .009, -y - .008], [x + .0175, -y]]); }
    box(g, 'rgba(40,30,16,.35)', 1.62, -.1, .41, .006); box(g, 'rgba(40,30,16,.35)', 1.62, -.035, .41, .006); box(g, 'rgba(60,36,14,.4)', 1.62, -.135, .05, .135);
    // the house with the open window, and one more
    house(g, 2.03, 3.42, .45, [238, 170, 92], { seed: 14, roof: '#6f8f8c', belt: .195, pipes: [2.06, 3.39], rows: [[-.235, .078, .125, [2.17, 2.32, 2.47, 3.1, 3.25]], [-.055, .078, .105, [2.17, 2.32, 2.47, 2.7, 2.86, 3.1, 3.25]]] });
    box(g, '#f4ead0', WX - WW / 2 - .013, WY - WH / 2 - .013, WW + .026, WH + .018); box(g, '#e6d8b4', WX - WW / 2 - .02, WY - WH / 2 - .024, WW + .04, .011); box(g, 'rgba(84,48,16,.35)', WX - WW / 2 - .018, WY - WH / 2 - .013, WW + .038, .003);
    box(g, 'rgba(84,48,16,.35)', WX - WW / 2 - .018, WY + WH / 2 + .009, WW + .046, .007); box(g, '#f8f0da', WX - WW / 2 - .022, WY + WH / 2, WW + .044, .009);
    house(g, 3.42, 4.7, .36, [240, 206, 110], { seed: 22, roof: '#b4553c', belt: .2, pipes: [3.46], rows: [[-.225, .075, .1, [3.58, 3.74, 3.9, 4.06, 4.22, 4.38]], [-.065, .075, .1, [3.58, 3.74, 3.9, 4.06, 4.22, 4.38]]] });
  };

  // ---------- behind them: sky, new towers under a crane, the yard ----------
  const skyTex = () => {
    const c = document.createElement('canvas'); c.width = 900; c.height = 300;
    const g = c.getContext('2d'), n = g.createImageData(900, 300);
    for (let j = 0; j < 300; j++) for (let i = 0; i < 900; i++) {
      const u = i / 62, v = j / 34, m = noise2(u, v) * .5 + noise2(u * 2.2 + 5, v * 2.2) * .27 + noise2(u * 4.6, v * 4.6 + 7) * .15 + noise2(u * 9.5, v * 9.5) * .08;
      const a = smooth(seg(m, .47, .63)), lit = 1 - .16 * smooth(seg(m, .6, .8)), o = (j * 900 + i) * 4, k = j / 300;
      const col = mixc(mixc([42, 124, 196], [176, 216, 230], Math.pow(k, .8)), [255 * lit, 252 * lit, 244 * lit], a * .94);
      n.data[o] = col[0]; n.data[o + 1] = col[1]; n.data[o + 2] = col[2]; n.data[o + 3] = 255;
    }
    g.putImageData(n, 0, 0); return { c, x: -1.6, y: -1.7, w: 5.4, h: 1.75 };
  };
  const tower = (g, x, w, H, tone, r) => {
    const c = mixc([226, 214, 192], [178, 206, 220], tone);
    box(g, rgba(c), x, -H, w, H); box(g, rgba(mixc(c, [120, 146, 168], .45)), x + w * .7, -H, w * .3, H);
    for (let y = -H + .025; y < -.2; y += .026) for (let q = x + .012; q < x + w - .012; q += .02) box(g, rgba(mixc(c, [92, 126, 152], .45 + r() * .25)), q, y, .01, .014);
    box(g, rgba(mixc(c, [255, 250, 236], .4)), x - .004, -H - .006, w + .008, .009);
  };
  const towers = (g) => {
    const r = rng(6);
    for (let i = 0; i < 26; i++) box(g, 'rgba(168,194,206,1)', i * .16 - .6, -.36 - .1 * r(), .13, .5);
    tower(g, .5, .25, .52, .45, r); tower(g, 1.35, .2, .56, .4, r); tower(g, 1.62, .32, .49, .5, r); tower(g, 2.6, .22, .54, .45, r);
    // one still going up: open floors under a crane
    for (let y = 0; y < 11; y++) box(g, '#c9a78c', .98, -.24 - y * .024, .22, .006); for (let q = 0; q < 6; q++) box(g, '#b8957c', .98 + q * .0425, -.505, .006, .5);
  };
  const crane = (g, t) => { // it swings very slowly, by itself
    const s = Math.cos(t * .05 + .4), y = -.63, c = '#c4573f';
    line(g, c, .006, [[1.26, 0], [1.26, y - .03]]); line(g, c, .005, [[1.26 - .07 * s, y], [1.26 + .3 * s, y]]); line(g, c, .002, [[1.26 - .07 * s, y], [1.26, y - .03], [1.26 + .28 * s, y]]);
    box(g, '#8b8f8f', 1.26 - .07 * s - .012, y, .024, .018); line(g, '#6d7578', .0015, [[1.26 + .2 * s, y], [1.26 + .2 * s, y + .1]]); box(g, '#e9e2d2', 1.26 + .2 * s - .018, y + .1, .036, .016);
  };
  const yard = (g) => { // seen through the archway
    box(g, grad(g, 0, -.22, 0, 0, [[0, '#f3d692'], [.8, '#e2b362'], [.81, '#b9a37a'], [1, '#8d7d62']]), .95, -.24, .24, .26);
    box(g, '#6d93a8', .995, -.17, .03, .045); box(g, '#6d93a8', 1.1, -.17, .03, .045); box(g, '#6d4a34', 1.06, -.1, .032, .06);
    shape(g, 'rgba(96,66,48,.5)', [[.98, -.24], [1.04, -.24], [1.0, 0], [.98, 0]]);
  };
  const tree = (g) => {
    const r = rng(33); line(g, '#5b4a35', .016, [[1.83, 0], [1.835, -.2]]); [[1.79, -.32], [1.88, -.33], [1.835, -.4]].forEach((q) => line(g, '#5b4a35', .007, [[1.835, -.19], q]));
    for (let i = 0; i < 620; i++) { const a = r() * TAU, d = Math.sqrt(r()), x = Math.cos(a) * d, y = Math.sin(a) * d, k = c01(.5 - x * .35 - y * .45 + (r() - .5) * .5); oval(g, rgba(mixc([46, 92, 48], [166, 192, 74], k), .92), 1.835 + x * .115 * (1 + .2 * Math.sin(a * 5)), -.335 + y * .125, .006 + r() * .008, .005 + r() * .004, r() * 3); }
  };
  const washing = (g, t, x0, x1, y, n, s) => {
    line(g, '#6b6250', .0015, [[x0, y], [(x0 + x1) / 2, y + .006], [x1, y]]);
    for (let i = 0; i < n; i++) {
      const w = (x1 - x0) / n * .74, x = x0 + (i + .14) * (x1 - x0) / n, h = s * (.7 + hash(i + s * 90) * .5), b = .006 * Math.sin(t * 1.3 + i * .8) + .004 * Math.sin(t * 2.1 + i);
      g.fillStyle = ['#fffaf0', '#5f9bc4', '#fff6e2', '#d2402c', '#f7f0e0'][(i + n) % 5];
      g.beginPath(); g.moveTo(x, y + .003); g.lineTo(x + w, y + .003); g.quadraticCurveTo(x + w + b * .3, y + h * .5, x + w + b, y + h); g.quadraticCurveTo(x + w / 2 + b, y + h + b * .7, x + b, y + h); g.quadraticCurveTo(x + b * .3, y + h * .5, x, y + .003); g.fill();
      line(g, 'rgba(60,70,90,.16)', .003, [[x + w * .6, y + .008], [x + w * .6 + b * .8, y + h * .92]]);
    }
  };

  // ---------- the street ----------
  const street = (g) => {
    const r = rng(12), W = X1 - X0;
    box(g, '#b9ad98', X0, 0, W, .062); for (let x = X0; x < X1; x += .09) line(g, 'rgba(70,58,44,.4)', .0016, [[x, 0], [x + (x - 2) * .012, .05]]); // pavement
    box(g, 'rgba(66,44,24,.36)', X0, 0, W, .012); box(g, '#d8cdb8', X0, .05, W, .007); box(g, '#7f7669', X0, .057, W, .012);
    box(g, grad(g, 0, .069, 0, 1.1, [[0, '#6f6e6c'], [.3, '#55565a'], [1, '#33353b']]), X0, .069, W, 1.1);
    for (let y = .075, row = 0; y < 1.1; row++) { const s = .012 + y * .035; for (let x = X0 - hash(row) * s * 2; x < 1.72 - (y - .07) * .3; x += s * 1.9) { const v = 84 + r() * 34; oval(g, rgba([v, v * .98, v * .96], .55), x, y + s * .4, s * .86, s * .4); oval(g, 'rgba(214,224,230,.13)', x - s * .15, y + s * .24, s * .5, s * .1); } y += s; } // old setts, wet
    const nx = (y) => 1.74 - (y - .07) * .3; // the edge of the new surface
    shape(g, grad(g, 0, .07, 0, 1.1, [[0, '#33343a'], [.35, '#25262b'], [1, '#17181c']]), [[nx(.069), .069], [X1, .069], [X1, 1.1], [nx(1.1), 1.1]]);
    for (let i = 0; i < 9000; i++) { const y = .07 + Math.pow(r(), 1.2) * 1.02, x = nx(y) + r() * (X1 - nx(y)), v = r() > .55; box(g, v ? 'rgba(190,200,214,.2)' : 'rgba(0,0,0,.3)', x, y, .0018 + y * .003, .0012 + y * .0016); }
    for (let i = 0; i < 1500; i++) { const y = .07 + r() * 1.02, d = r() * r(); oval(g, rgba([30, 31, 36]), nx(y) - d * .045 * (.6 + y) + .006, y, (.0025 + r() * .005) * (.7 + y) * (1.2 - d), (.0015 + r() * .003) * (.7 + y)); }
    g.globalAlpha = .5; [.095, .14, .185].forEach((y) => box(g, grad(g, 1.8, 0, X1, 0, [[0, 'rgba(206,222,236,0)'], [.2, 'rgba(206,222,236,.22)'], [1, 'rgba(206,222,236,.08)']]), 1.76, y, X1 - 1.76, .012)); g.globalAlpha = 1; // smooth bands the drums have pressed
    RIMS.forEach((q) => { g.fillStyle = 'rgba(14,16,20,.5)'; g.fill(q); });
    // a heap of asphalt with a shovel in it, and a striped barrier
    shape(g, '#1a1b1f', [[1.76, .11], [1.79, .074], [1.83, .05], [1.87, .072], [1.915, .11]]); for (let i = 0; i < 170; i++) { const a = r(), b = r(); oval(g, r() > .6 ? '#4b4d55' : '#222329', 1.765 + a * .145, .11 - b * .055 * (1 - Math.abs(a - .5) * 1.8), .0035, .0025); }
    line(g, '#b98d55', .005, [[1.85, .075], [1.9, -.055]]); line(g, '#b98d55', .005, [[1.89, -.057], [1.91, -.05]]);
  };

  // ---------- the roller: a machine of my own design, in its own colour (it is not the film's). 100 = its height ----------
  const roller = (g) => {
    g.scale(.0021, .0021);
    const body = '#1f7f86', deep = '#12545c', hot = '#6cc0bd', cream = '#f4e8c8', iron = '#30353a';
    const drum = (x, r) => { // a solid steel cylinder seen end on: a bright rolled rim, a dished plate, tar at the foot
      oval(g, '#3d4247', x, -r, r); oval(g, '#dfe4e4', x, -r, r * .965);
      oval(g, grad(g, x - r, -r * 2, x + r, 0, [[0, '#c8d0d2'], [.5, '#8b959a'], [1, '#555e65']]), x, -r, r * .88);
      oval(g, grad(g, x - r, -r * 2, x + r, 0, [[0, '#7d878c'], [1, '#aab3b5']]), x, -r, r * .62); oval(g, '#98a2a6', x, -r, r * .57);
      g.strokeStyle = 'rgba(20,20,24,.75)'; g.lineWidth = 2.4; g.beginPath(); g.arc(x, -r, r * .97, Math.PI * .28, Math.PI * .72); g.stroke();
    };
    drum(-50, 27); drum(54, 27);
    // one long beam carries both drums from outside, at the height of their axles
    shape(g, deep, [[-58, -33], [62, -33], [62, -22], [-58, -22]]); box(g, body, -58, -33, 120, 6); box(g, hot, -58, -33, 120, 1.4);
    [-50, 54].forEach((x) => { oval(g, iron, x, -27, 6.5); oval(g, cream, x, -27, 3); });
    [-20, -4, 12, 28].forEach((x) => oval(g, '#0d3d44', x, -25, 1.1));
    // scrapers that keep the drums clean
    line(g, iron, 2.4, [[-20, -33], [-25, -40]]); line(g, iron, 2.4, [[25, -33], [29, -40]]);
    // a square engine housing in the middle, higher than the drums, with a cream band; water tank over the front drum
    g.fillStyle = grad(g, 0, -80, 0, -33, [[0, hot], [.14, body], [1, deep]]); g.beginPath(); g.moveTo(-12, -33); g.lineTo(-12, -76); g.quadraticCurveTo(-12, -80, -8, -80); g.lineTo(20, -80); g.quadraticCurveTo(26, -80, 26, -74); g.lineTo(26, -33); g.closePath(); g.fill();
    box(g, cream, -12, -50, 38, 4); for (let i = 0; i < 6; i++) box(g, '#0d3d44', -6 + i * 4.6, -72, 2.2, 15);
    box(g, deep, 29, -72, 45, 13); box(g, body, 29, -72, 45, 8); box(g, hot, 29, -72, 45, 1.5); box(g, iron, 36, -59, 3, 5); box(g, iron, 64, -59, 3, 5); line(g, body, 4, [[26, -52], [30, -57], [70, -57]]);
    oval(g, '#c9cfd0', 77, -65, 4.4); oval(g, '#fff6d6', 78, -65, 3);
    line(g, iron, 3.4, [[18, -80], [18, -93]]); line(g, iron, 2.8, [[18, -93], [23, -96]]);
    // platform over the rear drum, an empty bench, the wheel, a jacket left over the rail
    box(g, iron, -76, -59, 64, 3.6); line(g, body, 4, [[-44, -57], [-22, -33]]);
    box(g, '#6b4629', -64, -70, 18, 3.4); line(g, iron, 2.6, [[-55, -67], [-55, -58]]); line(g, '#6b4629', 3.6, [[-65, -71], [-67, -84]]);
    line(g, iron, 2.2, [[-14, -60], [-24, -76]]); line(g, '#17181b', 2.6, [[-31, -73], [-17, -80]]);
    line(g, cream, 2.2, [[-76, -58], [-76, -80], [-66, -80]]); shape(g, '#3f5878', [[-79, -81], [-71, -81], [-70, -62], [-80, -63]]);
    // striped awning on two posts
    [-72, -10].forEach((x) => line(g, cream, 2.4, [[x, x < -40 ? -80 : -78], [x, -102]]));
    for (let i = 0; i < 9; i++) shape(g, i % 2 ? cream : '#e2a53a', [[-80 + i * 8.4, -106 + (i ? 0 : 1)], [-71.6 + i * 8.4, -106], [-71.6 + i * 8.4, -99], [-75.8 + i * 8.4, -97], [-80 + i * 8.4, -99]]);
  };

  // ---------- inside the window ----------
  const L = WX - WW / 2, R = WX + WW / 2, TP = WY - WH / 2, SL = WY + WH / 2;
  const room = (g) => {
    box(g, grad(g, L, 0, R, 0, [[0, '#7fa08c'], [.55, '#a9c0a0'], [1, '#c4cfa8']]), L - .03, TP, WW + .06, WH);
    for (let x = L - .03; x < R + .03; x += .0095) box(g, 'rgba(255,255,236,.13)', x, TP, .004, WH); // striped wallpaper
    shape(g, grad(g, 0, TP, 0, TP + .055, [[0, '#e2d6bc'], [1, '#c4b799']]), [[L - .06, TP - .002], [R + .06, TP - .002], [R - .025, TP + .052], [L + .025, TP + .052]]); // ceiling
    shape(g, 'rgba(56,76,66,.5)', [[L - .04, TP], [L - .02, TP], [L + .025, TP + .052], [L + .025, SL], [L - .04, SL]]); shape(g, 'rgba(255,240,190,.28)', [[R + .04, TP], [R + .02, TP], [R - .025, TP + .052], [R - .025, SL], [R + .04, SL]]);
    line(g, '#f2e8cc', .0025, [[L + .025, TP + .052], [R - .025, TP + .052]]);
    // a round mirror on the far wall: our window again, very small
    oval(g, 'rgba(40,40,24,.3)', WX - .013, TP + .092, .026, .027); oval(g, '#8a5a30', WX - .015, TP + .09, .026, .027); oval(g, '#3f5c58', WX - .015, TP + .09, .0225, .0235);
    box(g, '#bfe0ee', WX - .025, TP + .076, .019, .023); box(g, '#f4c64a', WX - .025, TP + .092, .019, .007); box(g, '#54443a', WX - .016, TP + .076, .0012, .023);
    // a shelf of books
    box(g, '#6b4629', WX + .026, TP + .1, .04, .0035); for (let i = 0; i < 9; i++) { const h = .013 + hash(i) * .008; box(g, ['#b5442f', '#34566b', '#d8b45e', '#58704a', '#e6dcc0'][i % 5], WX + .028 + i * .0038, TP + .1 - h, .0033, h); }
  };
  const stand = (g) => { // music stand with two loose pages; the marks on them are only marks
    const x = WX - .045, y = SL - .06, r = rng(2);
    line(g, '#2b2a2a', .0022, [[x, y - .002], [x, SL + .01]]); line(g, '#2b2a2a', .0016, [[x - .032, y + .001], [x + .032, y + .001]]);
    [[-.031, -.05], [.001, .02]].forEach(([dx, a]) => {
      g.save(); g.translate(x + dx, y); g.transform(1, a, 0, 1, 0, 0); box(g, 'rgba(40,40,30,.35)', .001, -.0405, .0305, .0425); box(g, '#fbf5e2', 0, -.042, .03, .042);
      for (let s = 0; s < 5; s++) { for (let k = 0; k < 5; k++) box(g, 'rgba(60,54,46,.55)', .003, -.038 + s * .0077 + k * .0009, .024, .00025); for (let q = .005; q < .026; q += .0023 + r() * .0016) { const n = -.038 + s * .0077 + r() * .0036; oval(g, '#2a2622', q, n, .0007, .0005, -.4); box(g, '#2a2622', q + .0005, n - .0026, .0002, .0026); } }
      g.restore();
    });
  };
  const violin = (g) => { // units: 1 = its length; the foot is at 0,0 and the scroll at 0,-1
    const body = () => { g.beginPath(); g.moveTo(0, 0); [1, -1].forEach((s) => { const P = [[.1, 0, .175, -.03, .175, -.14], [.175, -.21, .115, -.215, .11, -.25], [.095, -.31, .105, -.35, .145, -.365], [.15, -.5, .09, -.575, 0, -.575]]; if (s > 0) P.forEach((q) => g.bezierCurveTo(...q)); else { g.bezierCurveTo(-.09, -.575, -.15, -.5, -.145, -.365); g.bezierCurveTo(-.105, -.35, -.095, -.31, -.11, -.25); g.bezierCurveTo(-.115, -.215, -.175, -.21, -.175, -.14); g.bezierCurveTo(-.175, -.03, -.1, 0, 0, 0); } }); g.closePath(); };
    g.save(); g.translate(.022, .004); body(); g.fillStyle = 'rgba(60,36,14,.35)'; g.fill(); g.restore();
    body(); g.fillStyle = '#5f2812'; g.fill();
    g.save(); g.translate(0, -.012); g.scale(.95, .958); body(); const q = g.createRadialGradient(-.05, -.32, .02, 0, -.28, .36); q.addColorStop(0, '#eda04a'); q.addColorStop(.5, '#c4682a'); q.addColorStop(1, '#8a3c17'); g.fillStyle = q; g.fill(); g.clip();
    for (let x = -.17; x < .18; x += .011) line(g, 'rgba(86,34,10,.16)', .0025, [[x, 0], [x + .004, -.6]]); g.restore();
    [1, -1].forEach((s) => { g.strokeStyle = '#1f100a'; g.lineWidth = .009; g.beginPath(); g.moveTo(s * .055, -.33); g.bezierCurveTo(s * .03, -.32, s * .1, -.23, s * .07, -.215); g.stroke(); oval(g, '#1f100a', s * .053, -.322, .009); oval(g, '#1f100a', s * .074, -.222, .011); });
    shape(g, '#1d1614', [[-.018, -.035], [.018, -.035], [.026, -.19], [-.026, -.19]]); oval(g, '#1d1614', -.085, -.055, .055, .035, -.4); // tailpiece, chin rest
    shape(g, '#7a3a18', [[-.022, -.55], [.022, -.55], [.017, -.86], [-.017, -.86]]); shape(g, '#1d1614', [[-.027, -.33], [.027, -.33], [.018, -.84], [-.018, -.84]]);
    shape(g, '#6d3114', [[-.018, -.86], [.018, -.86], [.013, -.96], [-.013, -.96]]); oval(g, '#7a3a18', 0, -.97, .03); oval(g, '#46200e', 0, -.97, .016);
    [-.89, -.925].forEach((y, i) => { line(g, '#1d1614', .011, [[-.016, y], [-.055, y - .006]]); line(g, '#1d1614', .011, [[.016, y - .012], [.055, y - .018]]); });
    shape(g, '#e2b777', [[-.042, -.268], [.042, -.268], [.034, -.283], [-.034, -.283]]);
    [-.012, -.004, .004, .012].forEach((x) => line(g, 'rgba(244,238,220,.85)', .0025, [[x * 1.2, -.19], [x * 1.9, -.28], [x, -.86]]));
  };
  // What the open panes look out on: sky, a yellow front, the roller's colours. Each pane shows its own piece of it.
  const across = (g) => {
    box(g, grad(g, 0, 0, 0, .6, [[0, '#4d9bd2'], [1, '#c9e4ea']]), 0, 0, 1, .6);
    [[.2, .1, .13], [.3, .08, .1], [.72, .17, .15], [.84, .14, .09]].forEach(([x, y, s]) => oval(g, 'rgba(255,253,244,.85)', x, y, s, s * .4));
    box(g, '#f2bd3c', 0, .3, .46, .3); box(g, '#b4553c', 0, .275, .48, .03); box(g, '#d8923e', .56, .24, .44, .36); box(g, '#6f8f8c', .54, .215, .46, .03);
    for (let i = 0; i < 9; i++) { const x = .05 + i * .11; if (i !== 4) { box(g, '#f8efd6', x - .008, .35, .056, .09); box(g, '#406478', x, .358, .04, .074); } }
    box(g, '#2c2e34', 0, .53, 1, .07); box(g, '#1f7f86', .28, .46, .22, .05); box(g, '#e2a53a', .3, .41, .13, .012); oval(g, '#8e959a', .31, .53, .03); oval(g, '#8e959a', .47, .53, .03);
  };
  const casement = (g, T, s, shift) => { // s = -1 left, 1 right; it opens towards us, so its outer edge is taller
    const W = .084, H = WH - .006;
    g.save(); g.translate(s < 0 ? L : R, TP + .003); g.transform(s, .16, 0, 1, 0, 0);
    box(g, 'rgba(70,40,14,.25)', .004, .012, W, H);
    [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]].forEach(([i, j]) => {
      const x = .006 + i * .037, y = .006 + j * .0525, sx = c01(hash(i * 3 + j + (s > 0 ? 7 : 1)) * .5 + shift), sy = .04 + j * .1 + hash(j + i * 5) * .08;
      g.drawImage(T.c, sx * .66 * T.c.width, sy / .6 * T.c.height, .24 * T.c.width, .5 * T.c.height, x, y, .036, .051);
      shape(g, 'rgba(255,255,255,.2)', [[x, y + .03], [x + .02, y], [x + .03, y], [x, y + .045]]);
    });
    const f = '#fbf6e6'; box(g, f, 0, 0, W, .0065); box(g, f, 0, H - .0065, W, .0065); box(g, f, 0, 0, .0062, H); box(g, f, W - .0062, 0, .0062, H); box(g, f, .0405, 0, .0032, H); [1, 2].forEach((j) => box(g, f, 0, .0035 + j * .0525, W, .003));
    box(g, 'rgba(110,80,50,.3)', W - .0014, 0, .0014, H);
    g.restore();
  };
  const openWindow = (g, T, t, cx) => {
    const par = (cx - WX) * .12; // the room is deeper than the wall, so it slides behind the frame
    g.save(); g.beginPath(); g.rect(L, TP, WW, WH); g.clip();
    put(g, T.room, par);
    g.save(); g.globalCompositeOperation = 'lighter'; ripples(g, t, .62, L - .03, TP - .022, WW + .06, .085); ripples(g, t + 1.7, .24, L - .01, TP + .03, WW * .95, .11); g.restore();
    put(g, T.stand, par * .5);
    // a thin curtain that the air moves
    const b = .012 * Math.sin(t * .9) + .007 * Math.sin(t * 1.7 + 1);
    g.fillStyle = 'rgba(255,253,244,.62)'; g.beginPath(); g.moveTo(L, TP); g.lineTo(L + .042, TP); g.bezierCurveTo(L + .036, TP + .05, L + .02 + b, TP + .1, L + .03 + b, SL); g.lineTo(L, SL); g.fill();
    for (let i = 1; i < 5; i++) { g.strokeStyle = 'rgba(150,160,150,.35)'; g.lineWidth = .0012; g.beginPath(); g.moveTo(L + i * .0085, TP); g.bezierCurveTo(L + i * .007, TP + .05, L + i * (.004 + b * .2), TP + .1, L + i * (.006 + b * .2), SL); g.stroke(); }
    box(g, 'rgba(30,24,14,.32)', L, TP, WW, .004); box(g, 'rgba(30,24,14,.22)', L, TP, .003, WH);
    g.restore();
    box(g, '#fbf4e0', L - .004, SL - .003, WW + .008, .006);
    put(g, T.violin);
    casement(g, T.across, -1, c01(.3 + (cx - WX) * .5)); casement(g, T.across, 1, c01(.2 + (cx - WX) * .5));
  };

  // ---------- small life ----------
  const person = (g, x, y, p) => { // somebody with an umbrella still up, going home along the wall
    const u = 1 / 460; g.save(); g.translate(x, y); g.scale(u, u);
    oval(g, 'rgba(30,24,20,.3)', 14, 0, 26, 3);
    human(g, 0, 0, 60, { walk: p * 26, dir: 1, color: '#2f4a63', coat: .75 });
    line(g, '#2a2522', 1.2, [[7, -36], [9, -78]]); g.fillStyle = '#e9e0cc'; g.beginPath(); g.moveTo(-20, -66); g.quadraticCurveTo(8, -98, 38, -66); g.quadraticCurveTo(28, -71, 18, -66); g.quadraticCurveTo(8, -71, -1, -66); g.quadraticCurveTo(-10, -71, -20, -66); g.fill();
    g.restore();
  };
  const pigeons = (g, p, t) => { // they feed at the edge of the new asphalt and go up as we come near
    for (let i = 0; i < 9; i++) {
      const k = seg(p, .335 + hash(i) * .03, .45 + hash(i) * .03), x = 1.5 + hash(i + 3) * .26 + k * (.5 + hash(i + 8) * .5), y = .1 + hash(i + 5) * .08 - Math.pow(k, .8) * (.68 + hash(i) * .2), c = i % 4 ? '#5c6875' : '#e6e4dc';
      if (k >= 1) continue;
      if (k > 0) { const f = Math.sin(t * 15 + i * 2) * .016 || .01; line(g, c, .005, [[x - .008, y + .002], [x + .009, y - .002]]); shape(g, c, [[x - .005, y], [x + .004, y - .001], [x - .008, y - f]]); shape(g, '#8894a0', [[x - .003, y], [x + .005, y], [x + .004, y - f * .9]]); } else { const d = Math.max(0, Math.sin(t * 2.2 + i * 1.9)) * .004; oval(g, 'rgba(0,0,0,.3)', x + .002, y + .006, .01, .002); oval(g, c, x, y, .009, .005, -.25); oval(g, c, x + .008, y - .006 + d, .003); }
    }
  };

  // Everything that stands above the ground. up = 1 as we see it, up = -1 for the flipped copy in the water.
  const upper = (g, T, cx, p, t, up) => {
    const lift = (y) => (up > 0 ? y : -y / FLIP); // in the flipped copy, things in the street mirror at their own feet
    put(g, T.sky, cx * .75 - 1.2 + t * .002);
    g.save(); g.translate(cx * .5 - .3, 0); put(g, T.towers); crane(g, t); g.restore();
    put(g, T.yard); washing(g, t, .99, 1.15, -.155, 4, .045);
    const sw = Math.sin(t * .7) * .012; g.save(); g.transform(1, 0, -sw, 1, 0, 0); put(g, T.tree); g.restore();
    washing(g, t + 4, 1.64, 2.02, -.185, 7, .055);
    put(g, T.facade); if (up > 0) put(g, T.street);
    if (up > 0) { // the sun comes back off the puddles and moves on the walls
      const a = seg(p, .13, .24); if (a > 0) { g.save(); g.globalCompositeOperation = 'lighter'; ripples(g, t, .3 * a, .5, -.4, 1.12, .4); ripples(g, t + 2, .22 * a, 2.08, -.43, 1.3, .42); g.restore(); }
    }
    openWindow(g, T, t, cx);
    person(g, .72 + p * 1.15, lift(.04), p);
    // wires for the trolleybus
    [.06, 1.68, 3.36].forEach((x) => { line(g, '#5f6b66', .008, [[x, lift(.055)], [x, -.56]]); line(g, '#a9b5ae', .002, [[x - .002, lift(.055)], [x - .002, -.56]]); line(g, '#4f5a56', .003, [[x, -.545], [x + .1, -.53]]); });
    g.strokeStyle = 'rgba(38,46,52,.8)'; g.lineWidth = .0022; g.beginPath(); [0, .014].forEach((o) => { g.moveTo(-1.62, -.53 + o); [[.16], [1.78], [3.46], [5.1]].forEach(([x]) => g.quadraticCurveTo(x - .82, -.505 + o, x, -.53 + o)); }); g.stroke();
    g.save(); g.translate(ROLL, lift(ROLLY)); if (up > 0) oval(g, 'rgba(0,0,0,.5)', .02, 0, .2, .012); put(g, T.roller); g.restore();
  };

  const RINGS = Array.from({ length: 34 }, (_, i) => { const P = PUDDLES[i % 5 < 2 ? 0 : i % 5 < 4 ? 1 : 2 + i % 6], a = hash(i + 60) * TAU, d = Math.sqrt(hash(i + 90)) * .72; return { x: P[0] + Math.cos(a) * d * P[2], y: P[1] + Math.sin(a) * d * P[3], o: hash(i + 20), v: .4 + hash(i + 33) * .25, late: i % 6 === 0 }; });

  // [p, x, y, zoom]: a wide screen, and an upright phone, which sees only a narrow strip of the street
  const WIDE = [[0, .98, .43, 1.75], [.12, 1.04, .38, 1.62], [.25, 1.12, -.07, 1.02], [.36, 1.5, -.12, .95], [.48, 2.16, -.05, 1.28], [.56, 2.32, -.09, 1.4], [.7, 2.765, -.295, 3.5], [.76, 2.78, -.3, 3.8], [.83, 2.782, -.3, 3.9], [.92, 2.62, -.04, 1.2], [1, 2.52, .0, .87]];
  const TALL = [[0, 1.0, .37, 1.35], [.12, 1.05, .34, 1.25], [.25, 1.07, -.02, .86], [.34, 1.5, -.04, .8], [.44, 2.2, .02, 1.02], [.57, 2.28, .0, 1.06], [.7, 2.775, -.24, 1.95], [.76, 2.78, -.25, 2.1], [.83, 2.782, -.25, 2.15], [.92, 2.6, .06, .9], [1, 2.5, .09, .56]];

  SCENES.roller = {
    len: 650,
    rest: .975,
    init(el, st) {
      st.k = kit(el, {
        label: 'An original picture in tribute to The Steamroller and the Violin: a sunny Moscow street around 1960, just after rain. Yellow houses and blue sky hang upside down in puddles, a teal road roller stands on steaming black asphalt, and in an open window a violin leans beside a music stand while light from the water moves on the ceiling.',
        kicker: 'The Steamroller and the Violin · one take · his first colours',
        beats: [
          [.008, .15, 'The Steamroller and the Violin is the film Tarkovsky made to graduate, in 1960. It runs 46 minutes.'],
          [.19, .35, 'It is in colour: black asphalt, yellow walls.'],
          [.39, .56, 'It is about a seven-year-old boy who plays the violin, the driver of a road roller…'],
          [.575, .675, '…and the one day they spend together.'],
          [.7, .85, 'Puddles, mirrors and light thrown by water are already everywhere in it.'],
          [.89, 1.06, 'It won first prize at a student film festival in New York in 1961.'],
        ],
      });
    },
    frame(p, t, el, st) {
      const { w, h, dpr } = st.k.size(), { ctx } = st.k, key = `${w}|${h}|${dpr}`, u = h * dpr;
      if (st.key !== key) {
        st.key = key;
        const near = u * (w < h * .8 ? 2.2 : 3.95) * .85; // the window is painted sharp enough for the closest view
        st.T = {
          sky: st.T ? st.T.sky : skyTex(), towers: tex(-.6, -.62, 4.2, .64, u * .7, towers), yard: tex(.95, -.24, .24, .26, u, yard), tree: tex(1.68, -.5, .31, .5, u, tree),
          facade: tex(X0, -.62, X1 - X0, .62, u * .95, facade), wall: tex(2.55, -.46, .46, .32, near, facade), street: tex(X0, 0, X1 - X0, 1.1, u * .8, street), roller: tex(-.2, -.235, .4, .24, u * 1.3, roller),
          room: tex(L - .03, TP, WW + .06, WH, near, room), stand: tex(L, TP, WW, WH + .01, near, stand), across: tex(0, 0, 1, .6, 700, across),
          violin: tex(WX - .01, SL - .12, .12, .125, near, (g) => { g.translate(WX + .042, SL - .001); g.rotate(.2); g.scale(.09, .09); violin(g); }),
        };
        st.B = document.createElement('canvas'); st.B.width = Math.ceil((w + 80) * dpr * .6); st.B.height = Math.ceil(h * dpr * .6);
      }
      const T = st.T, q = c01(p), [cx, cy, z] = spline(w < h * .8 ? TALL : WIDE, q), s = h * z, sx = (x) => w / 2 + (x - cx) * s, sy = (y) => h / 2 + (y - cy) * s;
      const wet = 1 - seg(q, .06, .16), sun = smooth(seg(q, .09, .22));

      // the world, in its own units
      const g = ctx; g.lineCap = g.lineJoin = 'round';
      const close = z > 2.4;
      g.save(); g.translate(w / 2 - cx * s, h / 2 - cy * s); g.scale(s, s);
      if (close && sy(-.46) < 0 && sy(-.14) > h && sx(2.55) < 0 && sx(3.01) > w) { put(g, T.wall); g.save(); g.globalCompositeOperation = 'lighter'; ripples(g, t + 2, .22, 2.08, -.43, 1.3, .42); g.restore(); openWindow(g, T, t, cx); } else {
        upper(g, T, cx, q, t, 1);
      }
      g.restore();

      if (sy(.1) < h) {
        // the water: draw the flipped world small, then lay it into the puddles strip by strip
        const B = st.B, b = B.getContext('2d'), k = dpr * .6;
        b.setTransform(k * s, 0, 0, -k * s * FLIP, k * (w / 2 + 40 - cx * s), k * sy(0)); b.lineCap = b.lineJoin = 'round';
        upper(b, T, cx, q, t, -1);
        g.save(); g.translate(w / 2 - cx * s, h / 2 - cy * s); g.scale(s, s); g.clip(WATER); g.scale(1 / s, 1 / s); g.translate(-(w / 2 - cx * s), -(h / 2 - cy * s));
        const y0 = Math.max(0, Math.floor(sy(.15))), step = 3;
        for (let y = y0; y < h; y += step) {
          const v = (y - sy(0)) / s, a = s * (.0012 + v * .0036) * (1 + wet * .8), dx = a * (Math.sin(v * 95 + t * 1.6) + .6 * Math.sin(v * 210 - t * 2.3));
          g.drawImage(B, 0, y * k, B.width, step * k, dx - 40, y, w + 80, step + .6);
        }
        g.fillStyle = grad(g, 0, sy(.15), 0, sy(.75), [[0, 'rgba(24,34,48,.34)'], [.5, 'rgba(24,40,64,.12)'], [1, 'rgba(20,50,90,.05)']]); g.fillRect(0, y0, w, h - y0);
        // the sun lying in the water
        g.globalCompositeOperation = 'lighter'; [[1.36, .56, .3], [2.96, .57, .34]].forEach(([x, y, r]) => { g.globalAlpha = sun * .7; g.drawImage(SUN, sx(x) - r * s, sy(y) - r * s * .5, r * 2 * s, r * s); });
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        // rings: many while it rains, afterwards only a few drips
        RINGS.forEach((o) => {
          const a = o.late ? 1 : wet; if (a <= 0) return;
          const f = (t * o.v * (o.late ? .55 : 1) + o.o) % 1;
          [0, .28].forEach((d) => {
            const e = f - d; if (e <= 0) return;
            const r = s * e * (o.late ? .13 : .075), al = a * (1 - e) * (1 - e);
            g.lineWidth = Math.max(.8, s * .0022); g.strokeStyle = `rgba(255,255,255,${(.75 * al).toFixed(3)})`; g.beginPath(); g.ellipse(sx(o.x), sy(o.y), r, r * .36, 0, 0, TAU); g.stroke();
            g.strokeStyle = `rgba(16,28,44,${(.4 * al).toFixed(3)})`; g.beginPath(); g.ellipse(sx(o.x), sy(o.y) + s * .002, r * .93, r * .33, 0, 0, TAU); g.stroke();
          });
        });
        g.restore();
        g.save(); g.translate(w / 2 - cx * s, h / 2 - cy * s); g.scale(s, s); g.strokeStyle = 'rgba(232,240,244,.42)'; g.lineWidth = .0022; g.stroke(WATER); g.restore(); // the bright skin at the water's edge
      }
      g.save(); g.translate(w / 2 - cx * s, h / 2 - cy * s); g.scale(s, s);
      if (z < 3) {
        pigeons(g, q, t);
        // steam off the hot asphalt, and the engine's breath
        for (let i = 0; i < 20; i++) { const f = (t * (.05 + hash(i) * .05) + hash(i + 7)) % 1, r = .035 + f * .11, x = 1.86 + hash(i + 2) * .85 + f * .07, y = .13 + hash(i + 4) * .04 - f * .2; g.globalAlpha = Math.sin(f * Math.PI) * .62; g.drawImage(PUFF, x - r, y - r * .8, r * 2, r * 1.6); }
        for (let i = 0; i < 5; i++) { const f = (t * .4 + i / 5) % 1, r = .008 + f * .03; g.globalAlpha = (1 - f) * .6; g.drawImage(PUFF, ROLL + .05 + f * .05 - r, ROLLY - .205 - f * .09 - r, r * 2, r * 2); }
        g.globalAlpha = 1;
      }
      g.restore();

      // before the sun: a grey lid on everything, and rain
      if (sun < 1) { g.globalCompositeOperation = 'multiply'; g.fillStyle = rgba(mixc([136, 150, 172], [255, 255, 255], sun)); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
      if (wet > 0) flecks(g, w, h, { n: 130, seed: 4, color: 'rgba(236,244,250,.6)', size: 1.1, fall: 2.2, drift: -.12, len: h * .035, t, alpha: wet * .8 });
      st.k.beat(p);

      const d1 = cross(st, 'd1', p, .17), d2 = cross(st, 'd2', p, .9), fifth = cross(st, 'fifth', p, .71);
      if (!Sound.live()) return;
      const now = Sound.ctx.currentTime, out = Sound.master;
      if (d1 || d2) [0, .55, 1.4].forEach((o, i) => Sound.blip(out, 700 - i * 60, 700 - i * 60, .09, .03, 'sine', now + o));
      if (fifth) { Sound.pluck(out, 196, .07, now); Sound.pluck(out, 293.7, .06, now + .5); } // two open strings, once
    },
  };

  // A yard in summer, far off: a low hum, a little air, and now and then a drip from a gutter.
  Sound.beds.roller = function () {
    return this.bed(1, (k) => {
      k.noise('lowpass', 170, .4, .06);
      const [, air, v] = k.noise('bandpass', 520, .4, .014); k.lfo(air.frequency, .05, 110); k.lfo(v.gain, .08, .005);
      k.every(3900, () => { if (Math.random() < .55) this.blip(k.out, 620, 620, .08, .018); });
    });
  };
}
