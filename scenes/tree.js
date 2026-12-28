// The Sacrifice: how the film was made, on the real shore at Närsholmen, and then the old legend it opens with.
// This is our own picture of the shoot, with the crew, the rails and the film camera always in it. It is not a copy
// of the film's shots, and everybody in it is small and anonymous.
//
//   0    – .08   the empty shore: stony grass, wind-bent trees, a thin sea; carpenters bring timber
//   .08  – .24   a timber frame goes up and becomes a plain two-storey house, alone
//   .245 – .31   rails are laid in the grass, the film crew arrives with a camera on a dolly
//   .31  – .47   4 July: the house burns; at JAM the dolly stops and a loop of film hangs out of the camera
//   .47  – .525  the black frame, ash, people standing still
//   .525 – .615  the same frame and the same house again, on burnt ground, while the light goes round
//   .635 – .775  19 July: it burns again and this time the dolly runs the whole track
//   .765 – .82   the smoke comes over the lens, thins to mist, and the mist is on a hillside
//   .79  – 1     the legend: a monk carries water up to a dead tree, day after day, until it is in blossom
//
// The shore is a flat world in metres: X to the right, Y up, Z away from us. The house stands at 0, 0, HZ and the rails
// run along Z = 15. P() projects a point for the camera of this frame, so the sideways track gives real parallax.
// The grass is some thirty upright strips, one behind the other, and people and things stand between them.
// The hill is measured in u (the screen height, or a little over the width on a phone) with the foot of the tree at 0, 0.
// The wind always blows from left to right: trees, grass, smoke, flames and petals agree on it.
{
  const HZ = 30, RAIL = 15, JAM = .39, JOIN = .79;
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const line = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const fbm = (x, y) => noise2(x, y) * .52 + noise2(x * 2.1 + 5, y * 2.1) * .27 + noise2(x * 4.3, y * 4.3 + 8) * .14 + noise2(x * 8.7, y * 8.7) * .07;
  const add = (c, d) => [c[0] + d, c[1] + d, c[2] + d];
  const bump = (p, a, b, c, d) => smooth(seg(p, a, b)) * (1 - smooth(seg(p, c, d)));
  const pixels = (w, h, f) => { const c = make(w, h), g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const v = f(x, y); im.data[i] = v[0]; im.data[i + 1] = v[1]; im.data[i + 2] = v[2]; im.data[i + 3] = v[3]; } g.putImageData(im, 0, 0); return c; };

  // ---------- pictures made once ----------
  // Smoke: a lump of noise lit from the upper left, in three shapes for each tone.
  const puffs = (dark, light) => [3, 19, 41].map((s) => pixels(150, 150, (x, y) => {
    const d = Math.hypot(x - 75, y - 75) / 75, n = fbm(x / 24 + s, y / 24 + s), lit = c01((fbm(x / 24 + s + .16, y / 24 + s + .16) - n) * -5 + .42 - (y - 75) / 330);
    return [...mixc(dark, light, lit), 255 * c01((1 - d) * 2.1) * c01((n - .3) * 3.6 + (.5 - d) * .8)];
  }));
  // A sky of cloud drawn as a ceiling over flat land: the rows close up towards the horizon.
  const ceiling = () => pixels(600, 340, (x, y) => {
    const e = 1.22 - y / 340, U0 = (x - 250) / 130 / e, V0 = 2.1 / e, bend = fbm(U0 * .9 + 40, V0 * 1.2) - .5, U = U0 + bend * .9, V = V0 + bend * .6, n = fbm(U * .9 + 20, V * 1.5), m = fbm(U * 2.1 + 3, V * 3 + 7);
    const k = c01((n - .36) * 3.3 + (m - .5) * .8), far = Math.pow(y / 340, 2.2);
    const c = mixc(mixc([134, 152, 170], [234, 233, 226], smooth(k)), [142, 149, 157], c01((fbm(U * .9 + 20.1, V * 1.5 + .22) - .47) * 4.5) * k * .75);
    return [...mixc(c, [222, 222, 212], far * .8), 255];
  });
  // Grass seen from the side: one strip W metres long and H high, in three grades from near to far.
  const strip = (cw, ch, n, tall, seed, dark, light) => {
    const c = make(cw, ch), g = c.getContext('2d'), r = rng(seed); g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = r() * cw; if (noise1(x / cw * 11 + seed * 3) < .1 + r() * .5) continue; const root = ch * (1 - r() * .55), tuft = noise1(x / cw * 26 + seed) * .55 + noise1(x / cw * 90 + seed) * .45, l = ch * .56 * tall * (.12 + Math.pow(tuft, 2.4) * 1.9) * (.45 + r() * .55), k = l * (.12 + r() * .5), col = rgba(mixc(dark, light, Math.pow(r(), 1.3)), .9);
      g.strokeStyle = col; g.lineWidth = Math.max(.7, ch * .011 * (.5 + r()));
      for (const o of [0, x < cw / 2 ? cw : -cw]) { g.beginPath(); g.moveTo(x + o, root); g.quadraticCurveTo(x + o + k * .2, root - l * .6, x + o + k, root - l); g.stroke(); }
    }
    return c;
  };
  // A low tree of this shore: bare grey stem, pushed over by the wind, with a flat dense top. 5.4 m wide, 4.2 m high.
  const lowTree = (seed) => {
    const c = make(540, 420), g = c.getContext('2d'), r = rng(seed); g.lineCap = 'round';
    const top = 210 - r() * 40, ends = Array.from({ length: 6 }, (_, i) => [150 + i * 58 + r() * 20, top - 30 + Math.abs(i - 2) * 14 + r() * 20]);
    const blob = (n, v0, v1, sq, up) => { for (let i = 0; i < n; i++) { const [ex, ey] = ends[Math.floor(r() * 6)], a = r() * TAU, d = Math.sqrt(r()), x = ex + Math.cos(a) * d * 62, y = ey - up + Math.sin(a) * d * sq, k = c01(.5 - Math.sin(a) * d * .5); g.strokeStyle = rgba(mixc(v0, v1, k * (.5 + r() * .5))); g.lineWidth = 2 + r() * 3.4; line(g, [[x, y], [x + 5 + r() * 9, y - 3 - r() * 6]]); } };
    blob(1100, [44, 50, 44], [78, 86, 70], 36, 6);
    ends.forEach(([x, y], i) => { [[17, [92, 88, 82]], [8, [150, 146, 136]]].forEach(([wd, col], j) => { g.strokeStyle = rgba(col); g.lineWidth = wd * (i === 2 ? 1 : .55); g.beginPath(); g.moveTo(176 - j * 3, 418); g.bezierCurveTo(166 - j * 3, 350, 214 - j * 3, 320, 208 - j * 2, 282); g.quadraticCurveTo(212, 250, x, y); g.stroke(); }); });
    blob(2300, [56, 63, 52], [126, 132, 108], 34, 16); blob(420, [104, 112, 90], [156, 158, 132], 20, 34);
    return c;
  };
  const hazed = (src, a) => { const c = make(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(196,200,196,${a})`; g.fillRect(0, 0, c.width, c.height); return c; };

  let T = null;
  const textures = () => {
    if (T) return T;
    const trees = [4, 11, 27].map(lowTree), r = rng(77);
    T = {
      sky: ceiling(), trees, far: trees.map((c) => hazed(c, .5)),
      black: puffs([10, 10, 11], [66, 64, 62]), grey: puffs([58, 58, 60], [148, 147, 143]), mist: puffs([176, 178, 176], [232, 231, 225]),
      grass: [strip(1100, 150, 5200, .95, 5, [96, 90, 70], [206, 194, 154]), strip(1300, 60, 4600, .95, 9, [122, 116, 94], [200, 190, 156]), strip(1300, 20, 2600, 1, 13, [146, 142, 120], [198, 192, 166])],
      grain: pixels(256, 256, () => { const v = r() * 255; return [v, v, v, 255]; }),
      warm: sprite([[0, 'rgba(255,176,84,.85)'], [.35, 'rgba(246,124,40,.34)'], [1, 'rgba(220,80,20,0)']]),
      bloom: [1, 2, 3].map((s) => { const c = make(40, 40), g = c.getContext('2d'), q = rng(s * 31); g.translate(20, 20); for (let f = 0; f < 3; f++) { const x = (q() - .5) * 18, y = (q() - .5) * 18, a = q() * 6; for (let i = 0; i < 5; i++) { const b = a + i * TAU / 5; g.fillStyle = rgba(mixc([255, 252, 246], [238, 206, 204], q() * .8), .96); g.beginPath(); g.ellipse(x + Math.cos(b) * 4.6, y + Math.sin(b) * 4.6, 4.7, 3.2, b, 0, TAU); g.fill(); } g.fillStyle = 'rgba(176,110,96,.9)'; g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); } return c; }),
      // noise that repeats every 128 steps both ways, for the flames
      n: (() => { const a = new Float32Array(128 * 128), at = (x, y, m, s) => hash(((x % m) + m) % m * 57 + ((y % m) + m) % m * 131 + s); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { let v = 0; [[8, .5], [16, .28], [32, .15], [64, .07]].forEach(([m, w], j) => { const X = x / 128 * m, Y = y / 128 * m, ix = Math.floor(X), iy = Math.floor(Y), fx = smooth(X - ix), fy = smooth(Y - iy); v += w * mix(mix(at(ix, iy, m, j), at(ix + 1, iy, m, j), fx), mix(at(ix, iy + 1, m, j), at(ix + 1, iy + 1, m, j), fx), fy); }); a[y * 128 + x] = v; } return a; })(),
    };
    return T;
  };

  // ---------- the camera on the shore ----------
  const cam = { x: 0, y: 3, z: 0, f: 1, w: 1, hz: 0, up: 1 }; // up = -1 draws the reflection in still water
  const P = (X, Y, Z) => { const s = cam.f / (Z - cam.z); return [cam.w / 2 + (X - cam.x) * s, cam.hz + (cam.y - Y * cam.up) * s]; };
  const sc = (Z) => cam.f / (Z - cam.z);

  // ---------- the house ----------
  // Its own coordinates: x along the front (-6…6), y up, z from the front wall (-4) to the back (4); turned a little.
  const YAW = .4, CY = Math.cos(YAW), SY = Math.sin(YAW);
  const W3 = (x, z) => [x * CY - z * SY, HZ + x * SY + z * CY];
  const L = (x, y, z) => { const [X, Z] = W3(x, z); return P(X, y, Z); };
  const EAVE = 6, TOP = 9.3;
  // The moment a piece catches: the fire starts low at the left end and climbs to the right.
  const catches = (x, y, n) => .1 + .25 * (x + 6) / 12 + .013 * y + .17 * noise2(x * .55 + 9, y * .5 + 4) + .05 * hash(n);
  const PANELS = (() => {
    const out = []; let n = 1;
    const put = (face, a, b, c, d, build, kind) => { const x = (a[0] + c[0]) / 2, y = (a[1] + c[1]) / 2; out.push({ face, q: [a, b, c, d], b: build, c: catches(x, y, n) - kind * .05, v: (hash(n + 400) - .5) * 15, kind }); n++; };
    for (let r = 0; r < 20; r++) for (let c = 0; c < 8; c++) { const x0 = -6 + c * 1.5, y0 = r * .3; put(0, [x0, y0, -4], [x0 + 1.5, y0, -4], [x0 + 1.5, y0 + .3, -4], [x0, y0 + .3, -4], r / 20 * .66 + c * .008, 0); }
    [-1, 1].forEach((s) => { for (let r = 0; r < 31; r++) { const y0 = r * .3, half = (y) => (y <= EAVE ? 4 : 4 * (TOP - y) / (TOP - EAVE)), h0 = half(y0), h1 = half(Math.min(TOP, y0 + .3)); for (let c = 0; c < 5; c++) { const z = (k, h) => -h + 2 * h * k / 5; put(s, [s * 6, y0, z(c, h0)], [s * 6, y0, z(c + 1, h0)], [s * 6, y0 + .3, z(c + 1, h1)], [s * 6, y0 + .3, z(c, h1)], r / 31 * .8 + c * .008, 0); } } });
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { const x = (k) => -6.5 + 13 * k / 9, at = (k) => [mix(EAVE - .3, TOP + .06, k / 9), mix(-4.5, 0, k / 9)], [y0, z0] = at(r), [y1, z1] = at(r + 1); put(2, [x(c), y0, z0], [x(c + 1), y0, z0], [x(c + 1), y1, z1], [x(c), y1, z1], .6 + r / 9 * .36 + c * .004, 1); }
    return out;
  })();
  const BEAMS = (() => {
    const out = []; let n = 1;
    const b = (a, c, w, o, falls) => { out.push({ a, b: c, w, o, c: catches((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, n + 90), falls: hash(n * 3.3) < falls ? .57 + .3 * hash(n + 7) : 9, n }); n++; };
    [4, -4].forEach((z) => { for (let x = -6; x <= 6; x += 3) b([x, 0, z], [x, EAVE, z], .22, .02 + (x + 6) * .012, .12); [0.1, 3, EAVE].forEach((y, i) => { b([-6, y, z], [0, y, z], .2, .06 + i * .22, i === 2 ? .7 : .3); b([0, y, z], [6, y, z], .2, .08 + i * .22, i === 2 ? .8 : .2); }); for (let x = -5; x <= 5; x++) if (x % 3) { b([x, 0, z], [x, 3, z], .11, .22 + (x + 6) * .008, .45); b([x, 3, z], [x, EAVE, z], .11, .44 + (x + 6) * .008, .8); } b([-6, 0, z], [-3, 3, z], .13, .3, .3); b([6, 3, z], [3, EAVE, z], .13, .52, .5); });
    [-6, 6].forEach((x) => { b([x, 0, 0], [x, TOP, 0], .2, .3, .25); [.1, 3, EAVE].forEach((y, i) => b([x, y, -4], [x, y, 4], .2, .1 + i * .2, .25)); [-2, 2].forEach((z) => { b([x, 0, z], [x, 3, z], .11, .3, .4); b([x, 3, z], [x, EAVE + 1.6, z], .11, .52, .6); }); });
    [-3, 0, 3].forEach((x) => b([x, 3, -4], [x, 3, 4], .18, .36, .5));
    b([-6.4, TOP, 0], [6.4, TOP, 0], .2, .7, .8);
    for (let i = 0; i <= 8; i++) { const x = -6 + i * 1.5; [4, -4].forEach((z) => b([x, EAVE, z], [x, TOP, 0], .13, .74 + i * .026, i === 0 ? .3 : .86)); }
    return out;
  })();
  // Four windows above, three and a door below: [face, along, y, width, height]
  const HOLES = [...[-4.5, -1.5, 1.5, 4.5].map((x) => [0, x, 3.9, 1.05, 1.35]), ...[-4.5, 1.5, 4.5].map((x) => [0, x, .95, 1.05, 1.4]), [0, -1.5, .1, 1.1, 2.15], ...[-1, 1].flatMap((s) => [[s, -1.7, .95, 1, 1.4], [s, 1.7, .95, 1, 1.4], [s, 0, 3.9, 1, 1.35], [s, 0, 6.7, .7, .8]])];
  const RUBBLE = Array.from({ length: 46 }, (_, i) => { const x = (hash(i) - .5) * 11.5, z = (hash(i + 60) - .5) * 7.5, a = hash(i + 90) * 3, l = .5 + hash(i + 20) * 1.6; return [[x - Math.cos(a) * l, .05 + hash(i + 5) * .3, z - Math.sin(a) * l], [x + Math.cos(a) * l, .1 + hash(i + 8) * 1.1, z + Math.sin(a) * l]]; });

  const quad = (ctx, a, b, c, d) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fill(); };
  // frame and clad 0…1 build it, burn 0…1 takes it down, fresh 1 is new timber and 0 weathered, dim darkens it.
  const house = (ctx, { frame, clad, burn, fresh, dim }) => {
    const S = sc(HZ), seen = (s) => { const [X, Z] = W3(s * 6, 0); return (cam.x - X) * s * CY + (cam.z - Z) * s * SY > 0; }, side = seen(-1) ? -1 : seen(1) ? 1 : 0;
    const soot = [20, 18, 17], tone = (c) => mixc(c, [54, 58, 64], dim);
    ctx.lineCap = 'butt';
    // the chimney goes up with the frame and is what the fire leaves
    const ch = seg(frame, .4, 1) * 10.6;
    if (ch > 0) { const c = mixc(tone([146, 126, 114]), soot, seg(burn, .15, .5) * .72), x = 1.6, z = 1, r = .5; ctx.fillStyle = rgba(c); quad(ctx, L(x - r, 0, z - r), L(x + r, 0, z - r), L(x + r, ch, z - r), L(x - r, ch, z - r)); ctx.fillStyle = rgba(add(c, -24)); if (side) quad(ctx, L(x + side * r, 0, z - r), L(x + side * r, 0, z + r), L(x + side * r, ch, z + r), L(x + side * r, ch, z - r)); ctx.strokeStyle = rgba(add(c, -30), .6); ctx.lineWidth = Math.max(.5, S * .03); ctx.beginPath(); for (let y = .5; y < ch; y += .5) { const a = L(x - r, y, z - r), b = L(x + r, y, z - r); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } ctx.stroke(); }
    if (burn > .5) { ctx.strokeStyle = rgba([16, 15, 15], seg(burn, .5, .75)); ctx.lineWidth = Math.max(1, S * .15); RUBBLE.forEach(([a, b]) => line(ctx, [L(...a), L(...b)])); }
    if (clad < 1 || burn > .08) BEAMS.forEach((b) => {
      const k = seg(frame, b.o, b.o + .06); if (k <= 0) return;
      const hot = seg(burn, b.c - .05, b.c + .1), glow = hot * (1 - seg(burn, .72, .98)), f = smooth(seg(burn, b.falls, b.falls + .1)), dn = f * (1 - .03 * b.n % 1);
      const at = (q, s) => L(q[0] + f * (hash(b.n + s) - .3) * 1.6, mix(q[1], .15 + hash(b.n + s + 4) * .5, dn), q[2] + f * (hash(b.n + s + 9) - .5) * 1.4), a = at(b.a, 1), e = at(b.b, 2), end = [mix(a[0], e[0], k), mix(a[1], e[1], k)];
      ctx.strokeStyle = rgba(mixc(tone(mixc([158, 146, 122], [214, 194, 152], fresh)), soot, hot)); ctx.lineWidth = Math.max(1, b.w * S); line(ctx, [a, end]);
      if (glow > .05) { ctx.strokeStyle = rgba([255, 122, 40], glow * .5 * hash(b.n + 2)); ctx.lineWidth = Math.max(.7, b.w * S * .3); line(ctx, [a, end]); }
    });
    if (clad <= 0) return;
    const faces = [side, 0, 2], shade = { '-1': -14, 0: 6, 1: -34, 2: 0 };
    const seam = S * .02;
    faces.forEach((face, fi) => {
      if (fi === 0 && !side) return;
      ctx.beginPath(); const edges = [];
      PANELS.forEach((q) => {
        if (q.face !== face || clad < q.b || burn > q.c + .15) return;
        const base = q.kind ? [112, 110, 108] : mixc([186, 183, 172], [212, 196, 160], fresh), hot = seg(burn, q.c - .1, q.c + .05), rim = seg(burn, q.c + .03, q.c + .12);
        ctx.fillStyle = rgba(mixc(mixc(tone(add(base, shade[face] + q.v)), soot, hot), [236, 104, 34], rim * .8));
        const [a, b, c, d] = q.q.map((v) => L(...v)); a[1] += seam; b[1] += seam; b[0] += seam; c[0] += seam; quad(ctx, a, b, c, d); edges.push(a, b);
      });
      ctx.beginPath(); for (let i = 0; i < edges.length; i += 2) { ctx.moveTo(edges[i][0], edges[i][1]); ctx.lineTo(edges[i + 1][0], edges[i + 1][1]); }
      ctx.strokeStyle = face === 2 ? 'rgba(40,40,42,.5)' : 'rgba(62,58,50,.38)'; ctx.lineWidth = Math.max(.5, S * .028); ctx.stroke();
      if (face === 2) return;
      // the shadow of the eaves
      if (face === 0 && clad > .6 && burn < .12) { ctx.fillStyle = 'rgba(40,42,46,.26)'; quad(ctx, L(-6, 5.45, -4), L(6, 5.45, -4), L(6, EAVE, -4), L(-6, EAVE, -4)); }
      HOLES.forEach(([f, o, y, wd, hh], i) => {
        const cx = f ? 0 : o, when = catches(f ? f * 6 : cx, y, i + 800); if (f !== face || clad < (y + hh) / 9.3 * .8 + .06 || burn > when + .15) return;
        const at = (k, yy) => (f ? L(f * 6, yy, o + k) : L(o + k, yy, -4)), q = wd / 2, lit = seg(burn, .015, when - .02), m = .1;
        ctx.fillStyle = rgba(mixc(tone([226, 224, 214]), soot, seg(burn, when - .08, when + .05))); quad(ctx, at(-q - m, y - m), at(q + m, y - m), at(q + m, y + hh + m), at(-q - m, y + hh + m));
        ctx.fillStyle = rgba(mixc(tone(y < .5 ? [92, 90, 84] : [70, 78, 86]), [255, 150, 54], lit)); quad(ctx, at(-q, y), at(q, y), at(q, y + hh), at(-q, y + hh));
        if (y > .5) { ctx.strokeStyle = rgba(mixc(tone([226, 224, 214]), [60, 26, 14], lit)); ctx.lineWidth = Math.max(.7, S * .06); line(ctx, [at(0, y), at(0, y + hh)]); line(ctx, [at(-q, y + hh * .62), at(q, y + hh * .62)]); }
      });
    });
  };

  // ---------- fire ----------
  // Flames are computed on a small grid each frame and drawn large: noise that climbs, cut by a height that falls off
  // above the house. They are painted in solid orange (not added light), or they would wash out on this pale sky.
  const FW = 190, FH = 170, BOX = { x: -10, w: 28, h: 25 }; // the grid covers this much of the world, in metres
  const HEAT = [[0, 0], [.06, .1], [.2, .42], [.36, .95], [.5, 1], [.64, .86], [.78, .4], [.92, .1], [1, 0]];
  const heat = (burn) => (burn <= 0 || burn >= 1 ? 0 : keyv(HEAT, burn)[0]);
  const RAMP = (() => { const out = []; for (let i = 0; i < 256; i++) { const k = i / 255; out.push(...keyv([[0, 120, 26, 8, 0], [.14, 176, 44, 12, 120], [.3, 226, 84, 20, 225], [.55, 246, 134, 36, 250], [.8, 255, 190, 84, 255], [1, 255, 232, 164, 255]], k)); } return new Uint8ClampedArray(out); })();
  const flames = (st, burn, t) => {
    if (!st.fc) { st.fc = make(FW, FH); st.fg = st.fc.getContext('2d'); st.fi = st.fg.createImageData(FW, FH); }
    const d = st.fi.data, a = heat(burn), N = T.n, high = mix(2.6, 14.5, a), right = mix(-5.2, 7.4, smooth(seg(burn, .02, .4))), s1 = t * 74, s2 = t * 47;
    for (let j = 0, i = 0; j < FH; j++) {
      const Y = (1 - j / FH) * BOX.h - .4, lean = Y > 0 ? .1 * Y + .017 * Y * Y : 0, v = Y / high, y1 = (j * 1.05 + s1) & 127, y2 = (j * 1.9 + s2 + 40) & 127;
      for (let x = 0; x < FW; x++, i += 4) {
        const X = BOX.x + x / FW * BOX.w - lean, wide = Math.min(X + 6.9, right - X); let k = -1;
        if (wide > -1.5 && Y > -.3 && v < 1.6) { const n = N[y1 * 128 + ((x * 1.7) & 127)] * .62 + N[y2 * 128 + ((x * 3.1 + 17) & 127)] * .38; k = (1.12 - v) * .82 + (n - .5) * (1.5 + v * 1.05) - .27 + Math.min(0, wide * .42 - .25) - (1 - a) * .2; }
        const c = k <= 0 ? 0 : (k >= 1 ? 255 : k * 255 | 0) * 4; d[i] = RAMP[c]; d[i + 1] = RAMP[c + 1]; d[i + 2] = RAMP[c + 2]; d[i + 3] = RAMP[c + 3];
      }
    }
    st.fg.putImageData(st.fi, 0, 0);
  };
  const drawFlames = (ctx, st, alpha) => { const [x0, y0] = P(BOX.x, BOX.h - .4, HZ), [x1, y1] = P(BOX.x + BOX.w, -.4, HZ); ctx.globalAlpha = alpha; ctx.save(); ctx.translate(x0, y0); ctx.scale((x1 - x0) / FW, (y1 - y0) / FH); ctx.drawImage(st.fc, 0, 0); ctx.restore(); ctx.globalAlpha = 1; };
  // Black smoke, leaning with the wind; far along it thins to grey. a is how much there is.
  const smoke = (ctx, a, t, hot, seed = 0, from = 0, to = 1) => {
    const S = sc(HZ), n = 46;
    for (let i = n - 1; i >= 0; i--) {
      const k = (i + (t * 1.5) % 1) / n; if (k < from || k > to || (from && i % 2)) continue; const id = i - Math.floor(t * 1.5) + 90000 + seed, s = (2.7 + k * 13) * (.75 + hash(id) * .5) * S * (.55 + a * .45), [x, y] = P(-1 + (hash(id + 3) - .5) * 8 * (1 - k * .4) + 32 * Math.pow(k, 1.35), 5.4 * (.3 + .7 * a) + 30 * Math.pow(k, .82) + (hash(id + 8) - .5) * 4, HZ);
      ctx.globalAlpha = a * Math.min(1, k * 14) * (1 - k * .55) * .82; ctx.drawImage((k < .5 + hash(id + 5) * .3 ? T.black : T.grey)[id % 3], x - s, y - s, s * 2, s * 2);
      if (hot > .1 && k < .2) { ctx.globalAlpha = hot * (.2 - k) * 2.2; ctx.drawImage(T.warm, x - s, y - s * .4, s * 2, s * 1.6); }
    }
    ctx.globalAlpha = 1;
  };

  // ---------- people ----------
  // One person, feet at x, y, h pixels tall. f is the phase of the stride or of the work.
  const man = (ctx, x, y, h, { pose = 'stand', f = 0, dir = 1, coat = [70, 74, 78], leg = [52, 52, 54], hat = 0, lit = 0, long = 0 }) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * h, h); ctx.lineCap = ctx.lineJoin = 'round';
    const s = Math.sin(f * TAU), c = Math.cos(f * TAU), walk = pose === 'walk' || pose === 'carry' || pose === 'push', lean = pose === 'push' ? .32 : pose === 'look' ? .42 : pose === 'saw' ? .5 : pose === 'walk' ? .05 : 0;
    const hip = [pose === 'push' ? -.1 : 0, -.48], neck = [hip[0] + Math.sin(lean) * .35, hip[1] - Math.cos(lean) * .35], sh = [neck[0], neck[1] + .05];
    const limb = (a, b, e, wd) => { ctx.lineWidth = wd; line(ctx, [a, b, e]); };
    ctx.strokeStyle = rgba(leg);
    if (walk) [s, -s].forEach((k, i) => limb([hip[0] + (i ? -.02 : .02), hip[1]], [hip[0] + k * .09 + .04, -.25], [hip[0] + k * .17, -Math.max(0, i ? -c : c) * .06], .082));
    else { limb([-.035, -.48], [-.045, -.25], [-.06, -.01], .085); limb([.035, -.48], [.055, -.25], [.055, -.01], .085); }
    ctx.lineWidth = .05; if (!walk) line(ctx, [[.05, -.012], [.1, -.012]]);
    const hand = { carry: [.08, -.92], push: [.3, -.62], look: [.3, -.58], saw: [.3 + s * .07, -.44], hammer: [.24, -.74 + s * .14], point: [.36, -.8] }[pose] || [.05 + (walk ? s * .13 : .03), -.44], back = pose === 'cross' ? [.1, -.68] : ['push', 'look', 'saw', 'carry'].includes(pose) ? hand : [-.06 - (walk ? s * .13 : .02), -.44];
    ctx.strokeStyle = rgba(add(coat, -16)); limb([sh[0] - .06, sh[1]], [(sh[0] + back[0]) / 2 - .05, (sh[1] + back[1]) / 2 + .03], back, .066);
    const nx = Math.cos(lean), ny = Math.sin(lean), hem = [hip[0] - Math.sin(lean) * .06, hip[1] + .06 + long * .17];
    ctx.fillStyle = rgba(coat); poly(ctx, [[neck[0] - nx * .085, neck[1] - ny * .085], [neck[0] + nx * .085, neck[1] + ny * .085], [neck[0] + nx * .115, neck[1] + .06], [hem[0] + .095, hem[1]], [hem[0] - .095, hem[1]], [neck[0] - nx * .115, neck[1] + .05]]); ctx.fill();
    ctx.strokeStyle = rgba(add(coat, 10)); if (pose === 'cross') limb([sh[0] + .06, sh[1] + .02], [.1, -.66], [-.05, -.64], .066); else limb([sh[0] + .05, sh[1]], [(sh[0] + hand[0]) / 2 + .04, (sh[1] + hand[1]) / 2 + .05], hand, .066);
    const hx = neck[0] + Math.sin(lean) * .1, hy = neck[1] - .095;
    ctx.fillStyle = 'rgb(150,124,106)'; ctx.beginPath(); ctx.ellipse(hx + .008, hy, .052, .066, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = hat ? rgba(add(coat, 22)) : 'rgb(62,54,48)'; ctx.beginPath(); ctx.ellipse(hx - .008, hy - .026, .06, .05, 0, 0, TAU); ctx.fill(); if (hat) ctx.fillRect(hx, hy - .042, .1, .02);
    if (pose === 'hammer') { ctx.strokeStyle = 'rgb(80,72,62)'; ctx.lineWidth = .024; line(ctx, [hand, [hand[0] + .11, hand[1] - .09 - s * .04]]); ctx.lineWidth = .05; line(ctx, [[hand[0] + .09, hand[1] - .13 - s * .04], [hand[0] + .13, hand[1] - .06 - s * .04]]); }
    // the fire stands behind them: it burns a thin line round the edge of the body
    if (lit > .02) { ctx.strokeStyle = `rgba(255,150,70,${lit * .75})`; ctx.lineWidth = .02; line(ctx, [[neck[0] + .1, neck[1] + .02], [hem[0] + .1, hem[1]], [.09, -.05]]); ctx.beginPath(); ctx.arc(hx, hy - .015, .068, -1.9, .7); ctx.stroke(); }
    ctx.restore();
  };

  // Who is on the shore. K is where a person is at a given progress: [p, X, Z]; between keys they walk.
  // Carpenters live on building time: the second build plays the first one again, faster (see `bt` in shore()).
  const CARP = [
    { K: [[-.05, -17, 21], [.075, -9, 22], [.1, -9, 22], [.13, -4, 22.6], [.235, -4, 22.6], [.27, -30, 20]], pose: 'saw', coat: [104, 104, 98] },
    { K: [[-.05, -20.4, 20], [.08, -7.4, 21], [.235, -7.4, 21], [.27, -32, 20]], pose: 'saw', dir: -1, coat: [84, 92, 100], hat: 1 },
    { K: [[-.05, -14.5, 19.5], [.06, -2.5, 20], [.16, 2.2, 21], [.235, 2.2, 21], [.27, -24, 19]], pose: 'point', coat: [122, 112, 94], hat: 1 },
    { K: [[-.05, -24, 23], [.09, 5.5, 25], [.235, 5.5, 25], [.275, -24, 22]], pose: 'hammer', dir: -1, coat: [72, 78, 84] },
    { K: [[-.05, -27, 22], [.1, -8.6, 24.8], [.235, -8.6, 24.8], [.27, -30, 22]], pose: 'hammer', coat: [116, 108, 96] },
    { K: [[.02, -30, 18], [.13, 9, 18.4], [.2, 9, 18.4], [.25, -26, 18]], pose: 'stand', coat: [90, 88, 82], load: 1 },
    { K: [[.05, -34, 19], [.17, 6.4, 19], [.2, 6.4, 19], [.255, -26, 19]], pose: 'cross', coat: [98, 104, 106], load: 1 },
  ];
  const UP = [[-4.4, 3, -4, .11, 0], [1.1, 3, -4, .115, 1], [4.6, EAVE, -4, .128, 0], [-2.6, EAVE, -4, .133, 1], [.4, TOP - 1.2, -1.3, .155, 1]]; // at work on the frame: x, y, z, from, facing
  const CREW = [
    { K: [[.24, 26, 17], [.275, 7.4, 17.4], [.53, 7.4, 17.4], [.56, 26, 17], [.6, 24, 17], [.625, 8.2, 17.8], [.8, 8.2, 17.8]], pose: 'cross', coat: [66, 70, 76] },
    { K: [[.24, 28, 17], [.28, 8.7, 17.1], [.53, 8.7, 17.1], [.56, 28, 17], [.6, 27, 17], [.63, 9.3, 17.4], [.8, 9.3, 17.4]], pose: 'stand', coat: [108, 100, 84], long: 1, dir: -1 },
    { K: [[.24, 24, 13], [.27, 5.6, 16.8], [.395, 5.6, 16.8], [.41, 4.3, 15.9], [.53, 4.3, 15.9], [.56, 24, 14], [.6, 22, 16.6], [.62, 3.4, 17], [.8, 3.4, 17]], pose: 'stand', coat: [84, 88, 86], hat: 1, dir: -1, bend: 1 },
    { K: [[.24, 30, 18], [.285, -3.6, 18], [.53, -3.6, 18], [.56, 26, 18], [.6, 28, 18], [.635, -4.6, 18], [.8, -4.6, 18]], pose: 'stand', coat: [54, 58, 64], long: 1 },
    { K: [[.24, 31, 18.6], [.29, -5, 18.6], [.53, -5, 18.6], [.565, 26, 18], [.6, 30, 18], [.64, -5.9, 18.4], [.8, -5.9, 18.4]], pose: 'cross', coat: [122, 116, 104] },
    { K: [[.24, 27, 18.4], [.285, 1.2, 19], [.53, 1.2, 19], [.56, 27, 19], [.6, 28, 19], [.635, .4, 19], [.8, .4, 19]], pose: 'stand', coat: [76, 70, 66], hat: 1, dir: -1 },
    { K: [[.24, 32, 14], [.29, 9.9, 16.6], [.53, 9.9, 16.6], [.56, 30, 15], [.6, 31, 15], [.64, 10.6, 16.8], [.8, 10.6, 16.8]], pose: 'stand', coat: [96, 100, 104], long: 1, dir: -1 },
  ];
  // Where a person is now and whether they are on their way; the stride comes from the ground covered.
  const where = (K, p) => { const [X, Z] = keyv(K, p), [X2] = keyv(K, p + .001); return { X, Z, go: Math.abs(X2 - X) > 1e-6 ? Math.sign(X2 - X) : 0 }; };
  const DOLLY = [[.285, -9.5], [.325, -9.5], [JAM, 2.6], [.535, 2.6], [.605, 9.5], [.645, 9.5], [.772, -9.5]];

  // ---------- the shore ----------
  const TREES = [[-16.5, 19.5, 0, 5.2], [18.5, 25, 1, 5], [-27, 46, 2, 5], [-41, 62, 0, 5], [24, 58, 2, 5.4], [36, 74, 1, 5], [-14, 84, 1, 5], [8, 96, 0, 5], [-58, 92, 2, 6], [52, 88, 0, 6], [66, 108, 1, 6], [-30, 112, 0, 6], [-74, 118, 1, 6], [30, 116, 2, 5], [-4, 118, 2, 5], [84, 118, 0, 6], [-48, 119, 1, 5]];
  const STONES = Array.from({ length: 170 }, (_, i) => ({ X: (hash(i) - .5) * 70, Z: 6 + Math.pow(hash(i + 200), 1.5) * 60, s: .14 + Math.pow(hash(i + 300), 3) * .5, v: hash(i + 50) * 40 }));
  const PATCH = Array.from({ length: 90 }, (_, i) => ({ X: (hash(i + 500) - .5) * 120, Z: 5 + Math.pow(hash(i + 600), 1.6) * 90, s: .8 + hash(i + 700) * 3.6, d: hash(i + 800) }));
  const POOLS = [[-5.5, 21.5, 3.6, 1], [3.2, 23, 3, .75], [10.5, 20.8, 2.6, .8], [-12.5, 24.5, 2.6, .7], [-1.5, 12, 1.5, .5]]; // rainwater lying on the flat rock
  const ROWS = Array.from({ length: 39 }, (_, i) => 3 * Math.pow(1.1, i) - 2.6).filter((Z) => Z < 12.8 || Z > 16); // the crew has trodden the grass flat along the rails
  const CAMW = [[-.05, -13, 2.7, -1], [.06, -10, 2.8, 0], [.16, -5, 3, 1], [.245, -4.5, 3, -1], [.3, -2, 3.1, 0], [.37, .3, 3.1, 2], [.44, 1.6, 3.2, 3], [.5, .6, 3, 4.6], [.56, .5, 3, 1], [.62, 5.6, 2.7, 0], [.66, 5.2, 2.6, 1], [.78, -5.4, 2.7, 3.4]];
  const blob = (ctx, x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };

  const dolly = (ctx, X, p, lit) => {
    const S = sc(RAIL), [x, y] = P(X, 0, RAIL), jam = seg(p, JAM, .41) * (1 - seg(p, .53, .54)), turn = Math.max(-1, Math.min(1, -X / 7)), k = Math.abs(turn), d = turn < 0 ? -1 : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(S, S); ctx.lineCap = 'round';
    const rect = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(a, b, w, h); };
    [-.75, .75].forEach((o) => { ctx.fillStyle = '#1c1d1f'; blob(ctx, o, -.13, .13, .13); ctx.strokeStyle = '#6c6d6c'; ctx.lineWidth = .03; for (let i = 0; i < 2; i++) { const a = X / .13 + i * 1.57; line(ctx, [[o - Math.cos(a) * .09, -.13 - Math.sin(a) * .09], [o + Math.cos(a) * .09, -.13 + Math.sin(a) * .09]]); } });
    rect('#3a3c3e', -1, -.36, 2, .13); rect('#77797a', -1, -.37, 2, .03); rect('#2b2d2f', -.09, -1.12, .18, .78);
    ctx.strokeStyle = '#4b4e50'; ctx.lineWidth = .045; line(ctx, [[-.93, -.3], [-.98, -1.1], [-.8, -1.1]]);
    // body, two round magazines, lens hood; it narrows as it turns to face straight away from us
    ctx.translate(.05 * d, -1.32); const w = .2 + .14 * k; rect('#17181a', -w, -.17, w * 2, .36); rect('#4d5052', -w, -.17, w * 2, .03);
    ctx.fillStyle = '#202224'; [-.55, .6].forEach((o) => blob(ctx, o * w * d, -.35, .07 + .13 * k, .2)); ctx.fillStyle = '#5c5f61'; [-.55, .6].forEach((o) => blob(ctx, o * w * d, -.35, .02 + .03 * k, .05));
    ctx.fillStyle = '#0f1011'; poly(ctx, [[d * w, -.07], [d * (w + .3 * k), -.13], [d * (w + .3 * k), .15], [d * w, .1]]); ctx.fill();
    if (jam > 0) { // the magazine door hangs open and the film has come out in loops
      const s = (q) => mix(0, q, jam); ctx.lineWidth = .06;
      [['#6b4e36', 0], ['#17110d', .02]].forEach(([c, o]) => { ctx.strokeStyle = c; ctx.lineWidth = .055 - o; ctx.beginPath(); ctx.moveTo(-.1, -.3); ctx.bezierCurveTo(s(-.75), -.55, s(-.7), s(.35), s(-.28), s(.42)); ctx.bezierCurveTo(s(.1), s(.5), s(-.02), s(.02), s(-.42), s(.18)); ctx.bezierCurveTo(s(-.95), s(.45), s(-.75), s(.95), s(-.35), s(1)); ctx.bezierCurveTo(s(.05), s(1.08), s(.05), s(1.3), s(-.62), s(1.27)); ctx.stroke(); });
    }
    if (lit > .02) { ctx.strokeStyle = `rgba(255,150,70,${lit * .7})`; ctx.lineWidth = .025; line(ctx, [[-w, -.18], [w, -.18]]); }
    ctx.restore();
    // the operator stands on the platform at the eyepiece; the grip pushes, until there is nothing to push
    const rolling = where(DOLLY, p).go, r = rolling || 1;
    man(ctx, x - S * .42 * d, y - S * .36, S * 1.72, { pose: 'look', dir: d, coat: jam > .5 ? [58, 62, 68] : [62, 66, 72], lit });
    man(ctx, x - r * S * 1.55, y, S * 1.78, { pose: rolling ? 'push' : 'stand', f: X * .62, dir: r, coat: [112, 106, 92], lit });
  };

  const shore = (ctx, w, h, u, p, t, st) => {
    const phone = w < h, [cx, cy, cz] = spline(CAMW, p);
    cam.x = cx + (phone ? keyv([[.24, 3], [.3, 1.4], [.62, 0]], p)[0] : 0) + Math.sin(t * .23) * .03; cam.y = cy; cam.z = cz - (phone ? 2.5 : 0); cam.f = u * 1.08; cam.w = w; cam.hz = h * (phone ? .52 : .57); cam.up = 1;
    const hz = cam.hz;
    const bt = p < .5 ? p : mix(.07, .245, seg(p, .53, .612)), again = p > .5 && p < .63, burn = p < .5 ? seg(p, .315, .48) : seg(p, .635, .79), a = heat(burn);
    const H = { frame: seg(bt, .085, .165), clad: seg(bt, .16, .225), burn: p < .53 || p > .62 ? burn : 0, fresh: 1 - .8 * (p < .5 ? seg(p, .235, .31) : seg(p, .61, .64)), dim: p > .6 ? .34 * seg(p, .61, .65) : 0 };
    const fl = 1 + .07 * Math.sin(t * 9.1) * Math.sin(t * 5.7), lit = a * fl, soot = p < .5 ? seg(burn, .15, .6) : .75, smoky = Math.max(a, p < .5 ? .34 * bump(p, .34, .4, .46, .535) : 0) * Math.min(1, burn * 9), wind = 1 + .5 * noise1(t * .35);
    // sky: a high ceiling of cloud that hardly moves; the second fire has a later, lower light
    const cw = Math.max(w * 1.35, hz * 2.4); ctx.drawImage(T.sky, -cw * .12 - cam.x * u * .006 - (t * .7) % (cw * .08), -hz * .02, cw, hz * 1.03);
    const late = seg(p, .6, .65), round = again ? .5 - .5 * Math.cos(seg(p, .53, .612) * TAU * 3) : 0, dusk = Math.max(late * .42, round * .34);
    if (dusk > 0) sky(ctx, w, hz + 2, [[0, `rgba(56,68,86,${dusk})`], [.75, `rgba(92,98,108,${dusk})`], [1, `rgba(196,180,156,${dusk * .7})`]], 0, hz);
    // the sea, a thin line, with the light on it
    const sea = P(0, 0, 122)[1], g = ctx.createLinearGradient(0, hz, 0, h); g.addColorStop(0, '#a9a48f'); g.addColorStop(.16, '#9d967d'); g.addColorStop(.5, '#857d64'); g.addColorStop(1, '#565040');
    ctx.fillStyle = g; ctx.fillRect(0, hz, w, h - hz); ctx.fillStyle = '#8f9ea9'; ctx.fillRect(0, hz - 1, w, sea - hz + 1); ctx.fillStyle = 'rgba(228,232,230,.75)'; ctx.fillRect(0, hz - 1, w, Math.max(1, u * .0022));
    ctx.fillStyle = 'rgba(240,242,238,.5)'; for (let i = 0; i < 46; i++) { const l = u * (.008 + hash(i) * .03); ctx.globalAlpha = .4 + .4 * Math.sin(t * 1.4 + i * 2.1); ctx.fillRect(((hash(i + 5) * 1.2 * w - cam.x * u * .009) % (w * 1.2) + w * 1.2) % (w * 1.2) - w * .1, hz + (sea - hz) * (.25 + hash(i + 9) * .6), l, Math.max(.6, u * .0011)); } ctx.globalAlpha = 1;
    fog(ctx, w, hz, u * .05, [226, 224, 214], .5 * (1 - dusk));
    // bare rock and trodden ground between the grass
    PATCH.forEach((q) => { if (q.Z < cam.z + (q.d > .5 ? 5 : 16)) return; const S = sc(q.Z), [x, y] = P(q.X, 0, q.Z), r = q.s * S; if (x < -r || x > w + r) return; ctx.fillStyle = q.d > .5 ? `rgba(202,197,180,${.16 + q.d * .26})` : 'rgba(74,68,52,.13)'; blob(ctx, x, y, r, r * cam.y / (q.Z - cam.z) * .9); });
    const things = []; // everything that stands on the ground, sorted from far to near
    const put = (Z, draw) => { if (Z - cam.z > 2.5) things.push([Z, draw]); };
    ROWS.forEach((Z, i) => put(Z, () => {
      const q = Z - cam.z < 12 ? 0 : Z - cam.z < 34 ? 1 : 2, im = T.grass[q], long = [5.5, 17, 62][q], tall = [.46, .46, .62][q], S = sc(Z), y = P(0, 0, Z)[1], step = long * S; if (y > h + tall * S) return;
      let x = P(Math.floor((cam.x - w / 2 / S) / long) * long + hash(i) * long - long, 0, Z)[0]; ctx.save(); ctx.transform(1, 0, -.1 * wind * Math.sin(t * 1.9 - i * .8) - .08, 1, .1 * y * (wind * Math.sin(t * 1.9 - i * .8)) + .08 * y, 0);
      for (; x < w + step; x += step) if (x > -step * 1.2) ctx.drawImage(im, x, y - tall * S, step + 1, tall * S * 1.04); ctx.restore();
    }));
    TREES.forEach(([X, Z, k, s]) => put(Z, () => { const S = sc(Z) * s / 540, [x, y] = P(X, 0, Z); if (x < -540 * S || x > w + 300 * S) return; ctx.fillStyle = 'rgba(48,46,38,.3)'; blob(ctx, x + 70 * S, y, 190 * S, 190 * S * cam.y / (Z - cam.z)); ctx.save(); ctx.translate(x, y); ctx.transform(1, 0, -.016 * wind * Math.sin(t * 1.3 + X), 1, 0, 0); ctx.drawImage((Z > 40 ? T.far : T.trees)[k], -180 * S, -416 * S, 540 * S, 420 * S); ctx.restore(); }));
    STONES.forEach((q) => put(q.Z, () => { const S = sc(q.Z), [x, y] = P(q.X, 0, q.Z), r = q.s * S; if (x < -r || x > w + r) return; const edge = (k, dy) => { ctx.beginPath(); for (let i = 0; i <= 9; i++) { const a = Math.PI * (1 + i / 9), e = .72 + hash(q.X * 9 + i) * .4; ctx.lineTo(x + Math.cos(a) * r * k * e - r * dy, y + Math.sin(a) * r * .42 * k * e - r * dy); } ctx.closePath(); ctx.fill(); }; ctx.fillStyle = 'rgba(50,46,36,.35)'; blob(ctx, x + r * .1, y, r * 1.1, r * .12); ctx.fillStyle = rgba([92 + q.v, 91 + q.v, 86 + q.v]); edge(1, 0); ctx.fillStyle = rgba([150 + q.v, 149 + q.v, 142 + q.v], .8); edge(.72, .1); }));
    if (lit > 0) flames(st, burn, t);

    // scorched ground and ash, then the house with its smoke and fire
    put(HZ + 7.4, () => {
      const [x, y] = P(1, 0, HZ), S = sc(HZ);
      ctx.fillStyle = 'rgba(50,50,48,.3)'; if (H.clad > .4 && H.burn < .3) blob(ctx, x + S * 3, y, S * 9.5, S * 1);
      if (soot > 0) { ctx.fillStyle = `rgba(26,25,25,${soot * .8})`; blob(ctx, x, y, S * 10.5, S * 1.15); ctx.fillStyle = `rgba(150,148,144,${soot * .4 * (1 - a)})`; for (let i = 0; i < 40; i++) blob(ctx, x + (hash(i) - .5) * S * 17, y + (hash(i + 30) - .5) * S * 1.5, S * (.2 + hash(i + 60) * .8), S * .05); }
      if (lit > 0) { ctx.globalAlpha = lit * .5; ctx.drawImage(T.warm, x - S * 22, y - S * 4, S * 44, S * 12); ctx.globalAlpha = 1; }
    });
    put(HZ + 5, () => { if (smoky > 0) smoke(ctx, smoky, t, lit); if (lit > 0) { const [x, y] = P(1.5, 6, HZ), r = sc(HZ) * 17 * fl; ctx.globalAlpha = lit * .34; ctx.drawImage(T.warm, x - r, y - r, r * 2, r * 2); drawFlames(ctx, st, 1); } });
    put(HZ - 5.3, () => {
      // where the rebuild starts, the burnt frame is taken down board by board as the new one rises
      if (p > .5 && p < .56) { ctx.globalAlpha = 1 - seg(p, .528, .55); if (ctx.globalAlpha > 0) house(ctx, { frame: 1, clad: 1, burn: 1, fresh: 0, dim: 0 }); ctx.globalAlpha = 1; }
      if (H.frame > 0 && !(p > .5 && p < .53)) house(ctx, H);
      if (lit > 0) { drawFlames(ctx, st, .5); smoke(ctx, smoky * .8, t + 7, 0, 300, .1, .42); // sparks go up and over with the wind
        ctx.fillStyle = 'rgb(255,190,96)'; const S = sc(HZ); for (let i = 0; i < 90; i++) { const k = (hash(i) + t * (.12 + hash(i + 40) * .16)) % 1, [x, y] = P((hash(i + 9) - .5) * 11 + 15 * k * k + Math.sin(t * 2 + i) * .5, 3 + k * (12 + hash(i + 70) * 10), HZ - 4), s = S * .09 * (1.2 - k); ctx.globalAlpha = lit * (1 - k); ctx.fillRect(x, y, s, s); } ctx.globalAlpha = 1; }
      const work = bump(bt, .08, .1, .186, .196); if (work > 0 && p < .62) { // ladder and the men on the frame
        ctx.globalAlpha = work; const S = sc(HZ - 5), A = L(3, 0, -5.6), B = L(3, EAVE + .5, -4.1); ctx.strokeStyle = 'rgb(108,98,80)'; ctx.lineWidth = Math.max(1, S * .07); [-.24, .24].forEach((o) => line(ctx, [[A[0] + o * S, A[1]], [B[0] + o * S, B[1]]])); for (let i = 1; i < 16; i++) { const k = i / 16; line(ctx, [[mix(A[0], B[0], k) - .24 * S, mix(A[1], B[1], k)], [mix(A[0], B[0], k) + .24 * S, mix(A[1], B[1], k)]]); }
        UP.forEach(([x, y, z, from, d], i) => { if (bt < from) return; const [X, Y] = L(x, y + .1, z - .1); man(ctx, X, Y, S * 1.75, { pose: 'hammer', f: t * 1.1 + i * .3, dir: d ? 1 : -1, coat: [[92, 96, 98], [128, 118, 98], [76, 80, 86]][i % 3], hat: i % 2 }); }); ctx.globalAlpha = 1;
      }
    });
    // pools on the flat rock: they hold the sky, and the house upside down in it
    POOLS.forEach(([X, Z, r, q], i) => put(Z + .8, () => {
      const S = sc(Z), [x, y] = P(X, 0, Z), rx = r * S, ry = Math.max(2, q * r * .42 * S * cam.y / (Z - cam.z) * 1.9); if (x < -rx || x > w + rx) return;
      ctx.save(); ctx.beginPath(); for (let k = 0; k <= 30; k++) { const th = k / 30 * TAU, e = .78 + noise1((k % 30) * .55 + i * 9) * .34; ctx.lineTo(x + Math.cos(th) * rx * e, y + Math.sin(th) * ry * e); } ctx.closePath(); ctx.strokeStyle = 'rgba(66,60,46,.7)'; ctx.lineWidth = S * .1; ctx.stroke(); ctx.fillStyle = rgba(mixc([196, 201, 202], [120, 130, 142], dusk * 1.5)); ctx.fill();
      ctx.clip(); if (i < 2 && H.frame > 0 && !(p > .5 && p < .53)) { cam.up = -1; ctx.globalAlpha = .75; house(ctx, H); ctx.globalAlpha = 1; cam.up = 1; }
      if (lit > 0) { const base = P(0, 0, HZ)[1]; ctx.save(); ctx.translate(0, base * 2); ctx.scale(1, -1); drawFlames(ctx, st, .85); ctx.restore(); ctx.globalAlpha = lit * .5; ctx.drawImage(T.warm, x - rx * 1.3, y - ry * 2.2, rx * 2.6, ry * 4.4); ctx.globalAlpha = 1; }
      ctx.strokeStyle = 'rgba(240,240,234,.5)'; ctx.lineWidth = Math.max(.6, S * .018); ctx.beginPath(); for (let k = 0; k < 14; k++) { const yy = y + (hash(k + i) - .5) * 1.7 * ry, l = rx * (.08 + hash(k + 4) * .2), xx = x + (hash(k + 20 + i) - .5) * 1.7 * rx + Math.sin(t * .9 + k) * S * .12; ctx.moveTo(xx - l, yy); ctx.lineTo(xx + l, yy); } ctx.stroke(); ctx.restore();
    }));
    // timber waiting on the grass while they build
    const pile = bump(bt, .04, .07, .2, .235); if (pile > 0 && p < .62) put(23.4, () => { const S = sc(23.4); ctx.globalAlpha = pile; for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) { const [x, y] = P(-13.4 + i * .1 + j * .2, j * .2, 23.4 - i * .12); ctx.fillStyle = rgba(add([196, 178, 140], -i * 9 + hash(i + j * 7) * 20)); ctx.fillRect(x, y - S * .2, S * (5 + hash(i * 3 + j)), S * .17); ctx.fillStyle = 'rgba(80,68,48,.6)'; ctx.fillRect(x, y - S * .04, S * 5, S * .03); } ctx.globalAlpha = 1; });
    // people; behind each of them the fire throws a long shadow towards us
    const person = (m, q, f, extra = 0) => { const { X, Z, go } = where(m.K, q); put(Z, () => { const S = sc(Z), [x, y] = P(X, 0, Z); if (x < -S * 5 || x > w + S * 5) return;
      if (lit > .05) { const [fx] = P(0, 0, HZ), dx = (x - fx) * .5; ctx.fillStyle = `rgba(24,20,16,${lit * .34})`; poly(ctx, [[x - S * .2, y], [x + S * .2, y], [x + dx + S * .5, y + S * 2.2], [x + dx - S * .4, y + S * 2.2]]); ctx.fill(); } else { ctx.fillStyle = 'rgba(40,38,30,.28)'; blob(ctx, x + S * .15, y, S * .5, S * .09); }
      const bend = m.bend && p > .41 && p < .53; man(ctx, x, y, S * 1.76, { ...m, pose: go ? (m.load && go > 0 ? 'carry' : 'walk') : bend ? 'look' : m.pose, f: go ? X * .62 : f, dir: go || m.dir || 1, lit });
      if (m.load && go > 0) { ctx.fillStyle = 'rgb(202,184,146)'; ctx.fillRect(x - S * 1.9, y - S * 1.72, S * 4, S * .14); ctx.fillStyle = 'rgba(90,76,52,.6)'; ctx.fillRect(x - S * 1.9, y - S * 1.61, S * 4, S * .03); } }, extra); };
    if (bt < .28 && p < .62) CARP.forEach((m, i) => person(m, bt, t * .9 + i * .3));
    if (p > .24) CREW.forEach((m) => person(m, p, 0));
    // the first two carpenters bring one long beam between them
    if (p < .075) put(20.5, () => { const A = where(CARP[1].K, p), B = where(CARP[0].K, p), a0 = P(A.X - .6, 1.62, A.Z), b0 = P(B.X + .6, 1.62, B.Z); ctx.strokeStyle = 'rgb(208,190,150)'; ctx.lineWidth = sc(20.5) * .2; line(ctx, [a0, b0]); ctx.strokeStyle = 'rgba(90,76,52,.6)'; ctx.lineWidth = sc(20.5) * .04; line(ctx, [[a0[0], a0[1] + sc(20.5) * .08], [b0[0], b0[1] + sc(20.5) * .08]]); });
    // the rails and the film camera
    const laid = seg(p, .245, .285) * 27; if (laid > 0) put(RAIL + .6, () => {
      const S = sc(RAIL); ctx.fillStyle = 'rgb(98,88,70)'; for (let X = -13; X < -13 + laid; X += .9) { const a0 = P(X, .04, RAIL - .55), b0 = P(X, .04, RAIL + .6); poly(ctx, [[a0[0] - S * .09, a0[1]], [a0[0] + S * .09, a0[1]], [b0[0] + S * .08, b0[1]], [b0[0] - S * .08, b0[1]]]); ctx.fill(); }
      [RAIL + .45, RAIL - .4].forEach((Z) => { const a0 = P(-13.2, .1, Z), b0 = P(-13.2 + laid, .1, Z); [['rgb(58,60,62)', .1, 0], ['rgb(198,202,202)', .035, -.04]].forEach(([c, wd, o]) => { ctx.strokeStyle = c; ctx.lineWidth = sc(Z) * wd; line(ctx, [[a0[0], a0[1] + o * S], [b0[0], b0[1] + o * S]]); }); });
      if (lit > .05) { ctx.strokeStyle = `rgba(255,160,84,${lit * .6})`; ctx.lineWidth = S * .03; const a0 = P(-9, .14, RAIL + .45), b0 = P(9, .14, RAIL + .45); line(ctx, [a0, b0]); }
    });
    if (p > .283) put(RAIL - .05, () => dolly(ctx, p < .285 ? -9.5 : keyv(DOLLY, p)[0], p, lit));
    things.sort((a0, b0) => b0[0] - a0[0]).forEach(([, draw]) => draw());
    if (dusk > 0) { ctx.fillStyle = `rgba(44,54,70,${dusk * .42})`; ctx.fillRect(0, hz, w, h - hz); if (lit > 0) { ctx.globalAlpha = lit * .3; const [x, y] = P(0, 0, HZ), r = u * .8; ctx.drawImage(T.warm, x - r, y - r * .3, r * 2, r * .9); ctx.globalAlpha = 1; } }
    // ash comes down after the fire
    const ash = p < .5 ? bump(p, .42, .46, .52, .54) : bump(p, .7, .74, .78, .8); if (ash > 0 || (p >= .5 && p < .54)) flecks(ctx, w, h, { n: 90, seed: 6, color: 'rgb(70,70,70)', size: 1.9, fall: .04, drift: .06, t, alpha: .6 * Math.max(ash, 1 - seg(p, .52, .54)) });
  };

  // ---------- the legend ----------
  // How the ground lies: the tree stands on the brow, the slope falls to the right, where the water is.
  const HILL = (x) => (x > 0 ? .3 * (1 - Math.exp(-x * x * 1.9)) : .1 * (1 - Math.exp(-x * x * 5))) + .012 * (noise1(x * 5 + 9) - noise1(9));
  // The path from the water to the tree, as seen on the face of the hill: x, y, and how tall a person is there.
  const PATH = [[0, .98, .335, .125], [.3, .66, .33, .122], [.5, .4, .275, .11], [.62, .44, .21, .1], [.77, .3, .135, .09], [.92, .13, .06, .083], [1, .075, .036, .082]];
  // f runs through one day: up with full buckets, water poured, down again, night.
  const DAY = [[JOIN, .13], [.846, 1], [.87, 2], [.891, 3], [.91, 4], [.928, 5.03], [.968, 5.44], [1, 5.45]];
  // The tree: a stem bent by the wind, branches worked out once. Each branch is [x0, y0, x1, y1, width, depth].
  const WOOD = (() => {
    const out = [], tips = [], r = rng(907);
    const grow = (x, y, a, l, wd, d) => {
      let px = x, py = y, q = a; const n = d < 2 ? 5 : 3;
      for (let i = 0; i < n; i++) { q += (r() - .5) * .42 + (d ? (0.32 - Math.sin(q) * .1) * .06 : -.02); const nx = px + Math.sin(q) * l / n, ny = py - Math.cos(q) * l / n, w0 = wd * mix(1, .66, i / n); out.push([px, py, nx, ny, w0, d]); px = nx; py = ny; if (d >= 2) tips.push([px, py]); if (d > 1 && d < 6 && r() > .5) grow(px, py, q + (r() > .5 ? .8 : -.8), l * .5, wd * .4, d + 2); }
      if (d >= 6 || l < .012) return;
      const kids = d === 0 ? 3 : 2; for (let i = 0; i < kids; i++) grow(px, py, q + (d === 0 ? [-.78, .06, .8][i] : (i ? .46 : -.44) + (r() - .5) * .3), l * (d === 0 ? .82 : .74 + r() * .12), wd * (d === 0 ? .62 : .66), d + 1);
    };
    grow(0, .012, .1, .125, .025, 0); return { out, tips };
  })();
  const TW = .74, TH = .56; // the size of the tree's picture, in u; its foot is at the middle of the lower edge
  const treePic = () => {
    const c = make(1184, 896), g = c.getContext('2d'); g.scale(1600, 1600); g.translate(TW / 2, TH - .014); g.lineCap = 'round';
    [[-.024, .012], [.03, .014], [.012, .02]].forEach(([x, y]) => { g.strokeStyle = 'rgb(58,52,47)'; g.lineWidth = .009; g.beginPath(); g.moveTo(0, -.012); g.quadraticCurveTo(x * .6, -.002, x, y); g.stroke(); });
    WOOD.out.forEach(([x0, y0, x1, y1, wd, d]) => { g.strokeStyle = rgba(mixc([50, 45, 41], [88, 80, 72], d / 7)); g.lineWidth = Math.max(.0011, wd); line(g, [[x0, y0], [x1, y1]]); });
    WOOD.out.forEach(([x0, y0, x1, y1, wd, d]) => { if (d > 3) return; g.strokeStyle = 'rgba(172,162,146,.6)'; g.lineWidth = wd * .24; line(g, [[x0 - wd * .24, y0], [x1 - wd * .22, y1]]); });
    const r = rng(5); g.strokeStyle = 'rgba(24,21,19,.6)'; for (let i = 0; i < 60; i++) { const b = WOOD.out[Math.floor(r() * 9)], k = r(); g.lineWidth = .0012; const x = mix(b[0], b[2], k) + (r() - .5) * b[4] * .7, y = mix(b[1], b[3], k); line(g, [[x, y], [x + (r() - .5) * .004, y - .01]]); }
    return c;
  };
  const SETS = 6; // the blossom opens in this many sets, each a picture of its own
  const bloomPic = (n) => () => { const c = make(1184, 896), g = c.getContext('2d'); g.scale(1600, 1600); g.translate(TW / 2, TH - .014); const r = rng(60 + n); WOOD.tips.forEach(([x, y], i) => { if (i % SETS !== n) return; if (r() < .3) return; const s = .0055 + r() * .0085; g.drawImage(T.bloom[i % 3], x - s + (r() - .5) * .014, y - s + (r() - .5) * .014, s * 2, s * 2); }); g.globalCompositeOperation = 'source-atop'; const lg = g.createLinearGradient(-.2, -.45, .16, -.12); lg.addColorStop(0, 'rgba(255,250,236,.45)'); lg.addColorStop(.45, 'rgba(240,226,220,.1)'); lg.addColorStop(1, 'rgba(150,132,140,.42)'); g.fillStyle = lg; g.fillRect(-TW, -TH, TW * 2, TH * 2); return c; };
  // The hillside, painted once: 3.4 u wide, enough for a very wide window, with the foot of the tree at 1, .1. q squeezes the slope for a phone.
  const hillside = (snow, q) => (g, W) => {
    g.scale(W / 3.4, W / 3.4); g.translate(1, .1); const r = rng(33), H = (x) => HILL(x / q);
    g.beginPath(); g.moveTo(-1.1, 1.6); for (let x = -1.1; x <= 2.41; x += .01) g.lineTo(x, H(x)); g.lineTo(2.4, 1.6); g.closePath();
    const lg = g.createLinearGradient(0, 0, 0, .95); (snow ? [[0, 'rgb(226,229,231)'], [.5, 'rgb(196,202,208)'], [1, 'rgb(140,148,156)']] : [[0, 'rgb(164,152,120)'], [.35, 'rgb(130,118,90)'], [1, 'rgb(62,56,44)']]).forEach(([o, c]) => lg.addColorStop(o, c)); g.fillStyle = lg; g.fill(); g.save(); g.clip();
    for (let i = 0; i < 150; i++) { const x = -1.1 + r() * 3.5, y = H(x) + r() * .7, s = .06 + r() * .2; g.fillStyle = snow ? 'rgba(120,130,142,.04)' : r() > .5 ? 'rgba(66,58,42,.05)' : 'rgba(210,198,160,.05)'; g.beginPath(); g.ellipse(x, y, s, s * .22, .25, 0, TAU); g.fill(); }
    g.restore();
    g.lineCap = 'round'; for (let i = 0; i < 13000; i++) { const z = Math.pow(r(), 1.45), x = -1.1 + r() * 3.5, y = H(x) + z * .95, l = (.007 + z * .034) * (.4 + r()); g.strokeStyle = snow ? rgba(mixc([206, 212, 216], [104, 98, 84], Math.pow(r(), 5)), .5) : rgba(mixc(mixc([116, 104, 76], [204, 190, 150], Math.pow(r(), 1.4)), [50, 45, 35], z * .7), .62); g.lineWidth = .0009 + z * .0018; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * .1, y - l * .7, x + l * .5, y - l); g.stroke(); }
    for (let i = 0; i < 90; i++) { const z = r(), x = -1.1 + r() * 3.5, y = H(x) + .02 + z * .8, s = (.004 + z * .014) * (.5 + r()); g.fillStyle = 'rgb(92,88,80)'; g.beginPath(); g.ellipse(x, y, s, s * .6, 0, Math.PI, 0); g.fill(); g.fillStyle = snow ? 'rgb(236,238,240)' : 'rgba(186,180,164,.7)'; g.beginPath(); g.ellipse(x - s * .1, y - s * .2, s * .75, s * .36, 0, Math.PI, 0); g.fill(); }
  };
  // A stone cell with a small dome at the foot of the hill, one unit high.
  const cell = (g) => {
    const r = rng(12), wall = g.createLinearGradient(-.5, 0, .5, 0); wall.addColorStop(0, 'rgb(196,188,168)'); wall.addColorStop(1, 'rgb(128,122,108)');
    g.fillStyle = wall; g.fillRect(-.5, -.52, 1, .53); for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { g.fillStyle = `rgba(${r() > .5 ? '222,214,194' : '82,76,64'},${r() * .22})`; g.fillRect(-.5 + (x + (y % 2) * .4) / 9.5, -.52 + y * .066, .1, .058); }
    g.fillStyle = 'rgb(104,92,78)'; poly(g, [[-.58, -.5], [-.3, -.72], [.3, -.72], [.58, -.5]]); g.fill(); g.fillStyle = 'rgb(170,162,144)'; g.fillRect(-.14, -.84, .28, .14); g.fillStyle = 'rgb(92,88,82)'; g.beginPath(); g.arc(0, -.83, .16, Math.PI, 0); g.fill();
    g.strokeStyle = 'rgb(66,60,54)'; g.lineWidth = .02; line(g, [[0, -.98], [0, -1.14]]); line(g, [[-.05, -1.09], [.05, -1.09]]); g.fillStyle = 'rgb(38,34,30)'; g.beginPath(); g.arc(-.1, -.26, .09, Math.PI, 0); g.lineTo(-.01, 0); g.lineTo(-.19, 0); g.fill(); g.fillRect(.22, -.34, .06, .1);
  };
  // A monk in a long robe and hood, a bucket in his hand. pour 0…1 tips it out; h is his height in pixels.
  const monk = (ctx, x, y, h, { f = 0, go = 0, dir = 1, pour = 0, bucket = 1, old = 0, down = 0 }) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * h, h); ctx.lineCap = ctx.lineJoin = 'round';
    const s = go ? Math.sin(f * TAU) : 0, b = go ? .09 : pour * .2 + old * .1, robe = old ? [92, 86, 78] : [48, 43, 40];
    ctx.fillStyle = 'rgba(30,26,20,.3)'; blob(ctx, .1, 0, .3, .035);
    ctx.fillStyle = rgba([34, 28, 24]); blob(ctx, .05 + s * .1, -.015, .07, .025); blob(ctx, -.04 - s * .1, -.015, .07, .025);
    ctx.fillStyle = rgba(robe); ctx.beginPath(); ctx.moveTo(-.1 + b, -.8); ctx.bezierCurveTo(-.2 + b * .6, -.5, -.17, -.25, -.19 - s * .035, -.03); ctx.quadraticCurveTo(0, .012, .17 + s * .045, -.03); ctx.bezierCurveTo(.12, -.3, .17 + b * .5, -.52, .1 + b, -.8); ctx.fill();
    ctx.fillStyle = rgba(add(robe, 12)); ctx.beginPath(); ctx.moveTo(-.11 + b, -.76); ctx.bezierCurveTo(-.15 + b, -1, .0 + b, -1.02, .06 + b * 1.2, -.98); ctx.bezierCurveTo(.13 + b * 1.2, -.94, .1 + b, -.82, .1 + b, -.76); ctx.fill(); ctx.fillStyle = 'rgb(158,130,108)'; blob(ctx, .075 + b * 1.2, -.895, .032, .045); if (old) { ctx.fillStyle = 'rgb(214,210,200)'; blob(ctx, .08 + b, -.82, .035, .075); }
    ctx.strokeStyle = rgba(add(robe, 34), .8); ctx.lineWidth = .014; line(ctx, [[-.08 + b, -.7], [-.13, -.35], [-.13 - s * .03, -.06]]); line(ctx, [[.03 + b, -.66], [.03, -.3], [.06 + s * .03, -.06]]); ctx.strokeStyle = 'rgb(122,104,78)'; ctx.lineWidth = .02; line(ctx, [[-.13 + b * .5, -.5], [.13 + b * .5, -.5]]);
    const hand = pour ? [.36, -.56 - pour * .06] : [.19 + s * .03, -.42]; ctx.strokeStyle = rgba(add(robe, 8)); ctx.lineWidth = .07; line(ctx, [[.03 + b, -.7], [.14 + b * .5, -.58], hand]);
    if (old) { ctx.strokeStyle = 'rgb(84,68,50)'; ctx.lineWidth = .022; line(ctx, [[.2, 0], [.19, -.94]]); }
    if (bucket) { ctx.save(); if (down) ctx.translate(.36, -.17); else ctx.translate(hand[0], hand[1] + .02); ctx.rotate(pour * 1.75); ctx.strokeStyle = 'rgb(56,48,40)'; ctx.lineWidth = .014; ctx.beginPath(); ctx.arc(0, .07, .075, Math.PI, 0); ctx.stroke(); ctx.fillStyle = 'rgb(138,110,76)'; poly(ctx, [[-.085, .06], [.085, .06], [.065, .2], [-.065, .2]]); ctx.fill(); ctx.strokeStyle = 'rgb(66,58,50)'; ctx.lineWidth = .012; line(ctx, [[-.08, .09], [.08, .09]]); line(ctx, [[-.07, .165], [.07, .165]]); ctx.fillStyle = 'rgb(206,214,216)'; blob(ctx, 0, .06, .078, .016); ctx.restore(); }
    ctx.restore();
  };

  const legend = (ctx, w, h, u, p, t, st) => {
    const phone = w < h, q = phone ? .5 : .82, D = keyv(DAY, p)[0], n = Math.floor(D), f = D - n, end = seg(p, .925, .97);
    const night = c01(1 - smooth(seg(f, .02, .15)) + smooth(seg(f, .78, .96))), low = Math.max(bump(f, .02, .12, .16, .34), bump(f, .56, .72, .78, .92)); // low = the sun near the edge of the land
    const snow = bump(D, 2.86, 3.02, 3.84, 4.02), rain = bump(D, 1.08, 1.2, 1.6, 1.75), z = mix(1, phone ? 1.1 : 1.07, smooth(seg(p, .9, 1))), U = u * z, ox = w * (phone ? .32 : .345), oy = h * (phone ? .5 : .57);
    // sky and sun
    const top = mixc(mixc(mixc([164, 176, 186], [146, 152, 156], rain), [26, 32, 46], night), [170, 182, 190], end * .8), lowc = mixc(mixc(mixc([224, 219, 204], [226, 190, 148], low), [60, 66, 82], night), [240, 220, 190], end * .8);
    const sc1 = st.sprite('sky', () => make(4, 256)); // painted small and drawn large: a gradient over the whole screen costs half a frame
    sky(sc1.getContext('2d'), 4, 256, [[0, rgba(top)], [.37, rgba(mixc(top, lowc, .7))], [.6, rgba(lowc)], [1, rgba(lowc)]]); ctx.drawImage(sc1, 0, 0, w, h);
    ctx.globalAlpha = .34 * (1 - night * .8); ctx.drawImage(T.sky, -w * .1 - D * w * .02 - (t * 1.2) % 40, -h * .1, Math.max(w * 1.4, h * 1.3), oy + h * .1 + u * .22); ctx.globalAlpha = 1;
    const sa = f * 1.25 - .12, sx = w * sa, sy = oy + u * .1 - Math.sin(c01(sa) * Math.PI) * u * .52; if (sa > -.1 && sa < 1.1) { const v = (1 - night) * (1 - rain * .8); glow(ctx, sx, sy, u * .3, mixc([255, 246, 222], [255, 206, 146], low), .75 * v); ctx.fillStyle = rgba([255, 250, 236], v * .9); blob(ctx, sx, sy, u * .021, u * .021); }
    // land beyond the hill: three folds, a river, mist lying between them
    const haze = mixc(lowc, top, .25); [[.13, .05, 3, .3], [.2, .07, 12, .5], [.29, .06, 25, .7]].forEach(([y, am, s, k], i) => { ridge(ctx, w, Math.min(h, oy + u * .42), oy + u * y, u * am, 2.4 + i, s, rgba(mixc(haze, mixc([112, 112, 98], [30, 34, 44], night), k))); if (i === 1) { ctx.fillStyle = rgba(mixc(lowc, [255, 255, 255], .3), .8); ctx.beginPath(); ctx.moveTo(w, oy + u * .218); ctx.bezierCurveTo(w * .85, oy + u * .222, w * .84, oy + u * .25, w * .7, oy + u * .25); ctx.bezierCurveTo(w * .88, oy + u * .262, w * .9, oy + u * .232, w, oy + u * .232); ctx.fill(); } if (i < 2) fog(ctx, w, oy + u * (y + .045), u * .06, haze, .6); });
    ctx.save(); ctx.translate(ox, oy); ctx.scale(U, U);
    // the hill; its snow and its path are laid over it
    const res = u * 3.4, at = (k) => { const v = spline(PATH, k); return [v[0] * q, v[1], v[2]]; };
    if (snow < 1) ctx.drawImage(st.layer('hill', res, u * 1.15, hillside(false, q)), -1, -.1, 3.4, 1.15);
    if (snow > 0) { ctx.globalAlpha = snow; ctx.drawImage(st.layer('snow', res, u * 1.15, hillside(true, q)), -1, -.1, 3.4, 1.15); ctx.globalAlpha = 1; }
    if (end > 0) { ctx.globalAlpha = end * .16; ctx.fillStyle = 'rgb(108,128,66)'; ctx.beginPath(); ctx.moveTo(-1.1, 1.1); for (let x = -1.1; x <= 2.4; x += .04) ctx.lineTo(x, HILL(x / q)); ctx.lineTo(2.4, 1.1); ctx.fill(); ctx.globalAlpha = 1; }
    // every day wears the path a little deeper
    const worn = mix(.12, .85, c01(D / 5)), left = [], right = []; for (let i = 0; i <= 40; i++) { const [x, y, s] = at(i / 40), k = s * (.07 + worn * .13) * (.8 + noise1(i * .9) * .4); left.push([x - k * 1.1, y - k * .28]); right.unshift([x + k * 1.1, y + k * .28]); }
    ctx.fillStyle = rgba(mixc([198, 184, 148], [150, 146, 138], snow), worn * .8); poly(ctx, [...left, ...right]); ctx.fill(); ctx.strokeStyle = `rgba(70,60,42,${worn * .5})`; ctx.lineWidth = .0022; line(ctx, right);
    // the cell and the water at the foot of the hill
    const [px, py] = PATH[0].slice(1), fx = px * q, cs = phone ? .12 : .15; ctx.save(); ctx.translate(fx + (phone ? 0 : .13), py - (phone ? .055 : .03)); ctx.scale(cs, cs); cell(ctx); if (night > .1) { ctx.globalAlpha = night; ctx.fillStyle = 'rgb(255,196,110)'; ctx.fillRect(.22, -.34, .06, .1); } ctx.restore();
    ctx.fillStyle = 'rgba(56,50,38,.8)'; blob(ctx, fx + .07 * q, py + .028, .115 * q, .02); ctx.fillStyle = rgba(add(mixc(lowc, top, .7), -34)); blob(ctx, fx + .07 * q, py + .029, .107 * q, .016); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = .0014; for (let i = 0; i < 4; i++) { const k = (t * .16 + i / 4) % 1; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(fx + .05 * q, py + .029, .1 * q * k + .01, .017 * k + .002, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
    // the shadow of the tree goes round with the sun
    const shade = (1 - night) * (1 - rain * .7) * .34; if (shade > .01) { ctx.save(); ctx.beginPath(); ctx.moveTo(-1.1, 1.1); for (let x = -1.1; x <= 2.4; x += .05) ctx.lineTo(x, HILL(x / q)); ctx.lineTo(2.4, 1.1); ctx.clip(); ctx.globalAlpha = shade; ctx.transform(1, 0, mix(-1.5, 1.5, c01(sa)) * 1.4, -.34, 0, .012); ctx.drawImage(st.sprite('tree', treePic), -TW / 2, -TH + .014, TW, TH); ctx.restore(); }
    // the tree itself, moving a little in the wind
    ctx.save(); ctx.transform(1, 0, -.012 * Math.sin(t * .9) * (.6 + noise1(t * .4)), 1, 0, 0); ctx.drawImage(st.sprite('tree', treePic), -TW / 2, -TH + .014, TW, TH);
    if (end >= 1) ctx.drawImage(st.sprite('full', () => { const c = make(1184, 896), g = c.getContext('2d'); for (let i = 0; i < SETS; i++) g.drawImage(st.sprite(`bloom${i}`, bloomPic(i)), 0, 0); return c; }), -TW / 2, -TH + .014, TW, TH); // one picture instead of six
    else if (end > 0) for (let i = 0; i < SETS; i++) { const k = smooth(seg(end, i / SETS * .72, i / SETS * .72 + .28)); if (k > 0) { ctx.globalAlpha = k; ctx.drawImage(st.sprite(`bloom${i}`, bloomPic(i)), -TW / 2, -TH + .014, TW, TH); } }
    ctx.restore(); ctx.globalAlpha = 1;
    // the monk: up, water, down; on the last morning he stops short of the tree and puts the bucket down
    const last = n >= 5, up = smooth(seg(f, .08, .42)), dn = smooth(seg(f, .56, .86)), k = last ? up * .93 : up * (1 - dn), [mx, my, ms] = at(k), going = last ? (up > .01 && up < .995) : (up > .01 && up < .995) || (dn > .01 && dn < .99), ahead = at(Math.min(1, k + .012))[0], dir = (ahead < mx ? -1 : 1) * (dn > 0 && !last ? -1 : 1);
    const pour = last ? 0 : bump(f, .42, .455, .52, .56);
    if (n === 0) monk(ctx, -.105, HILL(-.105 / q) + .012, .084, { dir: 1, old: 1, bucket: 0 });
    monk(ctx, mx, my, ms, { f: k * 13 / Math.max(.6, q), go: going ? 1 : 0, dir: pour > 0 || (last && !going) ? -1 : dir, pour, down: last && !going });
    if (pour > .4) { ctx.strokeStyle = 'rgba(214,226,232,.85)'; ctx.lineWidth = .003; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(mx - ms * .42 - i * .0016, my - ms * .5); ctx.quadraticCurveTo(mx - ms * .58, my - ms * .4, mx - ms * (.58 + i * .025) + Math.sin(t * 14 + i) * .001, my - ms * .04); ctx.stroke(); } }
    if (last) { ctx.fillStyle = 'rgb(255,250,244)'; for (let i = 0; i < 46; i++) { const k2 = (hash(i) + t * (.05 + hash(i + 3) * .05)) % 1, x = (hash(i + 6) - .5) * .46 + k2 * .5 + Math.sin(t * 1.4 + i) * .012, y = mix(-.38 + hash(i + 9) * .2, .12 + hash(i + 2) * .2, k2); ctx.globalAlpha = seg(end, .6, 1) * Math.min(1, (1 - k2) * 5); ctx.beginPath(); ctx.ellipse(x, y, .0034, .002, t * 2 + i, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.restore();
    // night, rain and snow over everything
    if (night > 0) { ctx.fillStyle = `rgba(16,22,36,${night * .52})`; ctx.fillRect(0, 0, w, h); flecks(ctx, w, oy - u * .02, { n: 150, seed: 8, color: '#eef1f5', size: 1.6, alpha: night * .8 * (1 - end) }); }
        if (rain > 0) flecks(ctx, w, h, { n: 170, seed: 4, color: 'rgb(232,236,238)', size: 1, fall: 2.1, drift: .3, len: h * .04, t, alpha: rain * .5 });
    if (snow > 0) flecks(ctx, w, h, { n: 170, seed: 14, color: '#fff', size: 2.6, fall: .09, drift: .07, t, alpha: snow });
  };

  let roar = 0; // how hard the fire burns now: frame() writes it and the bed follows it
  SCENES.tree = {
    len: 1000,
    rest: .715,
    init(el, st) {
      st.k = kit(el, {
        label: 'One long take on a flat, empty Baltic shore: carpenters build a plain two-storey house, a film crew lays rails, and the house burns to a black frame while the camera stands jammed. The house is built again and burns again, and this time the camera runs the whole track. Smoke turns to mist on a hillside, where a small robed monk carries water up to a bare tree day after day, until it stands in blossom.',
        kicker: 'The Sacrifice · one take · Gotland, summer 1985',
        beats: [
          [.008, .092, 'The Sacrifice was filmed on Gotland, in the Baltic, in the summer of 1985. It was his last film.'],
          [.11, .235, 'The house was built for the film, on an empty shore at Närsholmen.'],
          [.262, .345, 'At the end of the film it burns down in a single take.'],
          [.36, .51, 'On 4 July it burned, and the camera jammed.'],
          [.532, .622, 'The crew built the house again in two weeks.'],
          [.645, .768, 'On 19 July it burned a second time. The shot in the film runs a full six minutes.'],
          [.815, .932, 'The film opens with a legend: a monk waters a dead tree every day, for years, until it blossoms.'],
          [.955, 1.1, 'He dedicated the film to his son, with hope and confidence.'],
        ],
      });
      textures();
      const layers = {}, sprites = {}; // a layer is repainted when the screen changes, a sprite is made once
      st.layer = (key, w, h, paint) => { const id = `${w | 0}x${h | 0}x${st.dpr}`; if (!layers[key] || layers[key].id !== id) { const c = make(w * st.dpr, h * st.dpr), g = c.getContext('2d'); g.scale(st.dpr, st.dpr); paint(g, w, h); c.id = id; layers[key] = c; } return layers[key]; };
      st.sprite = (key, build) => (sprites[key] ||= build());
    },
    frame(p, t, el, st) {
      const { w, h, dpr } = st.k.size(), { ctx } = st.k, u = Math.min(h, w * 1.15); st.dpr = dpr;
      ctx.save(); if (p < .7855 || p > .7945) (p < JOIN ? shore : legend)(ctx, w, h, u, p, t, st); ctx.restore(); // in between, the smoke hides all of it
      // the join: smoke comes over the lens from the left, and what is left when it thins is mist
      const veil = smooth(seg(p, .757, .785)) * (1 - smooth(seg(p, .795, .828)));
      if (veil > 0) {
        const pale = seg(p, .765, .792), S = Math.max(w, h) * .42;
        for (let i = 0; i < 7; i++) { const x = w * (hash(i) * 1.3 - .15) + (p - JOIN) * w * 7 * (.6 + hash(i + 2)) + Math.sin(t * .2 + i) * 12, y = h * (hash(i + 5) * 1.1), s = S * (.7 + hash(i + 8) * .6); [[T.grey, 1 - pale], [T.mist, pale]].forEach(([im, k]) => { if (k <= 0) return; ctx.globalAlpha = veil * k * .8; ctx.drawImage(im[i % 3], x - s, y - s, s * 2, s * 2); }); }
        ctx.globalAlpha = Math.pow(veil, 2.2); ctx.fillStyle = rgba(mixc([110, 110, 110], [208, 208, 202], pale)); ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
      }
      st.pat ||= ctx.createPattern(T.grain, 'repeat'); const n = Math.floor(t * 12);
      ctx.save(); ctx.globalAlpha = .035; ctx.fillStyle = st.pat; ctx.translate(-hash(n) * 256, -hash(n + 9) * 256); ctx.fillRect(0, 0, w + 256, h + 256); ctx.restore();
      roar = p < .5 ? heat(seg(p, .315, .48)) : p < JOIN ? heat(seg(p, .635, .79)) : 0;
      st.k.beat(p);
    },
  };

  // Sea wind over open ground. While a house burns, a low soft roar rises under it, with small dry cracks.
  Sound.beds.tree = function () {
    return this.bed(1, (k, c) => {
      const [, wind, level] = k.noise('lowpass', 320, .4, .075); k.lfo(wind.frequency, .06, 100); k.lfo(level.gain, .041, .025);
      const [, , fire] = k.noise('lowpass', 150, .5, 0);
      k.every(140, () => { fire.gain.setTargetAtTime(roar * .2, c.currentTime, .4); if (Math.random() < roar * .55) this.burst(k.out, 'bandpass', 420 + Math.random() * 600, 1.1, .05, .012 + Math.random() * .025); });
    });
  };
}
