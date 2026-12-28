// Stalker (1979): one take from a brown country into a green one. An original picture, built from the film's form (brown
// outside, colour inside), the real place (the power stations on the Jägala river) and how it was made (shot twice).
// It does not redraw the film's shots.
//
//   0    – .11   brown   a railway in the mud: a goods wagon, a hut with a lit window, a water tower, telegraph poles
//   .11  – .37   turn    through a barbed-wire fence with a gap in it; the colour comes up from the right, slowly
//   .25  – .44   green   rails sinking in the weeds, a turbine wheel and an excavator left where they stopped
//   .44  – .56   green   the river, the weir, the concrete power station; a film crew waits in the rain (1977)
//   .56  – .62   ruin    the picture itself spoils, as that year's footage did
//   .62  – .72   again   the same place under snow, then green again, and a crew is there once more (1978)
//   .72  – .81   the camera goes in through the tall doorway, without a cut
//   .81  – 1     indoors a flooded hall with a hole in its roof: it rains inside, then stops; things lie under the water
//
// THE WORLD is measured in metres and there is one camera for all of it (CAM: x, height, z, tilt). x runs along the
// track, y is up, z runs away from us. A thing at distance d is drawn at U / d pixels per metre, so the sideways
// parallax and the walk through the door come from the same sum. U is the height of the screen, or less on a narrow
// phone. Fence at x = 13, river x 26–39, station front at z = 36 with its door at x = 48, the hall behind it to z = 58.
//
// The world is painted in colour everywhere. The brown is one fill over it that replaces hue and keeps light and shade.
'use strict'; // keeps the helper functions inside the block; without it their names leak and clash with app.js
{
  const CAM = [[0, 0, 2.6, 0, 0], [.1, 3.4, 2.6, 0, 0], [.2, 9.5, 2.6, 0, 0], [.3, 18, 2.6, 0, 0], [.4, 29, 2.6, 0, 0], [.48, 38.4, 2.6, 0, 0], [.54, 41.4, 2.6, 0, 0], [.7, 42.6, 2.6, .6, 0], [.735, 43.3, 2.6, 7, 0], [.77, 46, 2.5, 20, 0], [.8, 47.8, 2.4, 31.5, 0], [.83, 48, 2.3, 38, .02], [.87, 48, 1.7, 41.6, .13], [.91, 48.1, 1.15, 43.3, .29], [.95, 48.8, 1.05, 43.6, .32], [1, 49.7, 1.02, 43.7, .33]];
  const MIST = [190, 201, 187];
  const HALL = { x0: 40, x1: 56, z0: 36, z1: 58, top: 12 };
  const HOLE = [[44.2, 45.2], [46.2, 43.4], [48.6, 44.1], [50.9, 43.2], [52.4, 46], [51.6, 48.4], [52.6, 50.6], [50.2, 52.6], [47.4, 51.7], [45.4, 52.4], [44.8, 49.2], [43.6, 47.6]];
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const PUFF = sprite([[0, 'rgba(206,214,202,.5)'], [.5, 'rgba(206,214,202,.17)'], [1, 'rgba(206,214,202,0)']]);
  const line = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const layer = (st, name, w, h, draw) => { // paint once per canvas size
    if (!st.L[name]) { const s = Math.min(st.dpr, 1.2), c = canvas(w * s, h * s), g = c.getContext('2d'); g.scale(s, s); draw(g); st.L[name] = c; }
    return st.L[name];
  };
  const GRAIN = [5, 12].map((seed) => {
    const c = canvas(256, 256), g = c.getContext('2d'), d = g.createImageData(256, 256), r = rng(seed);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = r() > .5 ? 255 : 0; d.data[i + 3] = r() * r() * 80; }
    g.putImageData(d, 0, 0); return c;
  });
  function grain(ctx, w, h, t, a) {
    const n = Math.floor(t * 12), ox = hash(n) * 256, oy = hash(n + 7) * 256;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(-ox, -oy); ctx.fillStyle = ctx.createPattern(GRAIN[n & 1], 'repeat'); ctx.fillRect(ox, oy, w, h); ctx.restore();
  }

  // ---------- grass ----------
  // Five clumps, each in six steps of haze, on one sheet; a second sheet holds the same clumps under snow.
  const GS = 256;
  const sheet = (snow) => {
    const c = canvas(GS * 5, GS * 6), g = c.getContext('2d');
    for (let f = 0; f < 6; f++) for (let v = 0; v < 5; v++) {
      const r = rng(200 + v), k = f / 5 * .72, tone = (a) => rgba(mixc(a, MIST, k));
      g.save(); g.beginPath(); g.rect(v * GS, f * GS, GS, GS); g.clip(); g.translate(v * GS, f * GS); g.lineCap = 'round';
      const cols = snow ? [[196, 204, 206], [226, 231, 230], [240, 242, 240], [164, 156, 138]] : [[34, 50, 26], [58, 80, 38], [88, 110, 52], [134, 144, 80]];
      for (let i = 0; i < 74; i++) {
        const q = i / 74, x0 = 128 + (r() - .5) * 170, lean = (r() - .5) * 90 + (x0 - 128) * .22, top = 26 + r() * 120 + Math.abs(x0 - 128) * .5;
        g.strokeStyle = tone(cols[Math.min(3, Math.floor(q * 3 + r() * 1.3))]); g.lineWidth = 2 + r() * 3.4;
        const x1 = Math.min(250, Math.max(6, x0 + lean));
        g.beginPath(); g.moveTo(x0, 262); g.quadraticCurveTo(x0 + lean * .1, 150, x1, top); g.stroke();
        if (r() > .84) { g.lineWidth = 1.6; g.strokeStyle = g.fillStyle = tone(snow ? cols[3] : [172, 160, 108]); g.beginPath(); g.moveTo(x0, 256); g.quadraticCurveTo(x0, 130, x1, top - 18); g.stroke(); for (let j = 0; j < 7; j++) g.fillRect(x1 - 4 + r() * 8, top - 22 + j * 4, 3, 5); }
      }
      if (!snow && v === 4) for (let i = 0; i < 4; i++) { // cow parsley: flat white heads on thin stalks
        const x = 60 + r() * 136, y = 16 + r() * 44; g.strokeStyle = tone([84, 104, 50]); g.lineWidth = 2; g.beginPath(); g.moveTo(128, 256); g.quadraticCurveTo(x, 150, x, y + 8); g.stroke();
        for (let j = 0; j < 20; j++) { g.fillStyle = tone(r() > .4 ? [222, 226, 206] : [180, 190, 158]); g.beginPath(); g.arc(x + (r() - .5) * 42, y + (r() - .5) * 9, 1.6 + r() * 2.4, 0, TAU); g.fill(); }
      }
      g.globalCompositeOperation = 'source-atop'; // the feet of the grass stand in shade: it sets one row off from the next
      const sh = g.createLinearGradient(0, 90, 0, GS), sc = snow ? [170, 182, 188] : [14, 26, 12]; sh.addColorStop(0, rgba(sc, 0)); sh.addColorStop(1, rgba(mixc(sc, MIST, k * .8), snow ? .6 : .8)); g.fillStyle = sh; g.fillRect(0, 0, GS, GS);
      g.globalCompositeOperation = 'destination-out'; const ft = g.createLinearGradient(0, GS - 60, 0, GS); ft.addColorStop(0, 'rgba(0,0,0,0)'); ft.addColorStop(1, '#000'); g.fillStyle = ft; g.fillRect(0, GS - 60, GS, 60); // no hard edge at the foot
      g.restore();
    }
    return c;
  };
  let GRASS, SNOW;
  const wob = (z, s) => (noise1(z * .45 + s) - .5) * 2;
  const bankL = (z) => (z > 20 ? 26 : 26 - (20 - z) * 2.1) + wob(z, 3) * .8, bankR = (z) => 39.4 - (37 - z) * .09 + wob(z, 17) * .7;
  const inRiver = (x, z) => z > 15.6 && z < 37 && x > bankL(z) - .2 && x < bankR(z) + .2;
  // three trails trodden through the wet grass, side by side: somebody has gone in before us
  const trail = (x, i) => 7.2 + i * .85 + Math.sin(x * .32 + i * .5) * .4 + (x > 18 ? (x - 18) * .08 : 0);
  const onTrail = (x, z) => x > 11 && x < 40 && [0, 1, 2].some((i) => Math.abs(z - trail(x, i)) < .36);
  // how tall the grass stands at a place; 0 means none
  function tall(x, z, r) {
    if (inRiver(x, z)) return 0;
    let v = mix(.24, .8, smooth(seg(x, 10.5, 21))) * (.75 + r * .5);
    if (x < 12 && z > 4.6 && z < 10.4) return r > .84 ? .16 : 0; // the mud road
    if (z > 12.3 && z < 15.6) { const wild = smooth(seg(x, 12.5, 24)); if (r > .12 + wild * 1.2) return 0; v *= .3 + .6 * wild; }
    if (onTrail(x, z)) v *= .28;
    if (z < 6 && x > 43.2 && x < 45.9) v *= .32; // the slate has to be seen
    if (z > 10 && z < 15 && x > 43.5 && x < 51) v *= .5; // trampled by the crew
    if (z >= 15 && Math.abs(x - 47.6 + (36 - z) * .06) < 1.5) return 0; // the way to the door
    return v;
  }
  const ROWS = [];
  for (let z = 3.7; z < 62; z *= 1.18) ROWS.push({ z, cw: Math.max(1.35, z * .15), far: z > 35 });
  for (let z = 12; z < 35.4; z += 1.45) ROWS.push({ z, cw: 1.5, late: true }); // more rows, for when the camera walks among them
  function grassRow(C, R) {
    const { ctx, cx, cz, U, w, t, snow } = C, d = R.z - cz;
    let a0 = seg(d, 1.3, 2.8); if (R.late) a0 *= seg(cz, .5, 5); if (a0 <= 0) return;
    const k = U / d, M = C.M, step = R.cw * .62, half = w / 2 / k + R.cw, i1 = Math.ceil(Math.min(cx + half, R.far ? 25 : 1e9) / step), y = C.hz + C.cy * k;
    const lev = Math.min(5, Math.max(0, Math.round(d / 7.5 - .3))), S = M.a;
    if (y - k > C.h) return;
    for (let i = Math.floor((cx - half) / step); i <= i1; i++) {
      const q = i * 1.37 + R.z * 7.1, r1 = hash(q), X = (i + (r1 - .5) * .8) * step, ht = tall(X, R.z, hash(q + 3.3)); if (!ht) continue;
      const gust = Math.max(0, Math.sin(X * .22 - t * .55 + R.z * .1)) ** 3, sway = .05 + .05 * Math.sin(t * 1.3 + r1 * 9 + X) + gust * .3;
      const W = R.cw * k * S * (1 + r1 * .35), H = ht * k * S * 1.3, x = w / 2 + (X - cx) * k, v = noise2(X * .23 + 40, R.z * .3 + 9) > .62 && r1 > .3 ? 4 : (hash(q + 8.7) * 4) | 0; // cow parsley grows in patches
      ctx.setTransform(W, 0, -sway * H, H * (1 - gust * .08), M.e + x * S, M.f + (y + .05 * k) * S);
      if (snow < 1) { ctx.globalAlpha = a0; ctx.drawImage(GRASS, v * GS, lev * GS, GS, GS, -.5, -1, 1, 1); }
      if (snow > 0) { ctx.globalAlpha = a0 * snow; ctx.drawImage(SNOW, v * GS, lev * GS, GS, GS, -.5, -.72, 1, .72); }
    }
    ctx.setTransform(M); ctx.globalAlpha = 1;
  }

  // ---------- painted things: every painter works in metres, with 0, 0 on the ground under the middle ----------
  const RUST = [[92, 52, 30], [124, 70, 38], [150, 90, 48], [70, 44, 32], [106, 82, 56]];
  function dabs(g, r, n, x, y, w, h, cols, s, a = 1) { for (let i = 0; i < n; i++) { g.fillStyle = rgba(cols[r() * cols.length | 0], a); g.beginPath(); g.ellipse(x + (r() - .5) * w, y + (r() - .5) * h, s * (.5 + r()), s * (.3 + r() * .6), r() * 3, 0, TAU); g.fill(); } }
  const LEAVES = [[70, 96, 40], [96, 122, 52], [124, 146, 66], [52, 74, 34], [150, 164, 88]];
  function birch(H, seed, k = 0, cols = LEAVES) {
    return (g) => {
      const r = rng(seed), lean = (r() - .5) * H * .12, at = (f) => [lean * f * f, -H * f], C = (c) => mixc(c, MIST, k);
      const twigs = [];
      for (let i = 0; i < 34; i++) {
        const f = .3 + r() * .68, [x, y] = at(f), s = r() < .5 ? -1 : 1, L = H * (.24 * (1.1 - f) + .04) * (.6 + r() * .7), ex = x + s * L, ey = y - L * .75;
        twigs.push([x, y, ex, ey, s]);
      }
      const hang = ([, , ex, ey, s], n, tone) => { for (let j = 0; j < n; j++) { const u = r(), px = mix(0, ex, .35 + u * .65) + (r() - .5) * H * .05 + s * u * H * .02, py = ey + r() * r() * H * .2 + (1 - u) * H * .02; dabs(g, r, 1, px, py, .1, .1, tone, H * .0105, .95); } };
      twigs.slice(0, 17).forEach((q) => hang(q, 44, [C(cols[3]), C(cols[0])]));
      g.lineCap = 'round'; g.strokeStyle = rgba(C([60, 54, 46])); twigs.forEach(([x, y, ex, ey]) => { g.lineWidth = H * .0045; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mix(x, ex, .6), y - H * .02, ex, ey); g.stroke(); });
      for (let i = 0; i < 40; i++) { const f = i / 40, [x, y] = at(f), [x2, y2] = at(f + .03); g.lineCap = 'butt'; g.lineWidth = H * .024 * (1 - f * .85); g.strokeStyle = rgba(C([206, 206, 194])); line(g, [[x, y], [x2, y2]]); g.lineWidth *= .3; g.strokeStyle = rgba(C([140, 142, 132])); line(g, [[x + H * .008 * (1 - f), y], [x2 + H * .008 * (1 - f), y2]]); if (r() > .35) { g.fillStyle = rgba(C([34, 32, 28])); g.fillRect(x - H * .012 * (1 - f * .8) * (r() > .5 ? 1 : .2), y, H * .016 * (1 - f * .8), H * .004 + r() * H * .008); } }
      twigs.slice(17).forEach((q) => hang(q, 48, cols.map(C)));
    };
  }
  function forest(W, H, seed, k) { // a far belt of mixed trees, already standing in the haze
    return (g) => {
      const r = rng(seed);
      for (let x = -W / 2; x < W / 2; x += H * .11 * (.6 + r())) {
        const th = H * (.42 + noise1(x * .06 + seed) * .4) * (.8 + r() * .3), c = mixc([44 + r() * 26, 66 + r() * 26, 34 + r() * 14], MIST, k);
        if (r() > .62) { g.fillStyle = rgba(c); for (let j = 0; j < 9; j++) { const f = j / 9, hw = th * (.03 + f * .15); poly(g, [[x, -th * (1.05 - f * .9)], [x + hw, -th * (.86 - f * .86)], [x - hw, -th * (.86 - f * .86)]]); g.fill(); } } else {
          g.strokeStyle = rgba(mixc([150, 154, 140], MIST, k)); g.lineWidth = th * .018; line(g, [[x, 0], [x + th * .02, -th * .8]]);
          for (let j = 0; j < 34; j++) { const a = r() * TAU, q = Math.sqrt(r()); g.fillStyle = rgba(mixc(c, r() > .5 ? [120, 140, 78] : [30, 44, 26], r() * .5 * (1 - k))); g.beginPath(); g.ellipse(x + Math.cos(a) * q * th * .17, -th * .66 + Math.sin(a) * q * th * .32, th * .05, th * .04, 0, 0, TAU); g.fill(); }
        }
      }
      g.fillStyle = rgba(mixc([40, 56, 30], MIST, k)); g.beginPath(); g.moveTo(-W / 2, .4); for (let x = -W / 2; x <= W / 2; x += 1) g.lineTo(x, -H * (.1 + .1 * noise1(x * .4 + seed))); g.lineTo(W / 2, .4); g.fill();
    };
  }
  function wagon(g) { // an open goods wagon with planked sides, loaded with timber
    const r = rng(8);
    for (let i = 0; i < 15; i++) { g.fillStyle = rgba(mixc([150, 118, 80], [84, 62, 44], r())); g.beginPath(); g.arc(-3.3 + (i % 8) * .92 + (i > 7 ? .46 : 0), -2.75 - (i > 7 ? .4 : 0), .3, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,26,16,.7)'; g.lineWidth = .04; g.beginPath(); g.arc(-3.3 + (i % 8) * .92 + (i > 7 ? .46 : 0), -2.75 - (i > 7 ? .4 : 0), .16, 0, TAU); g.stroke(); }
    for (let i = 0; i < 7; i++) { g.fillStyle = rgba(mixc([98, 70, 48], [66, 48, 36], r())); g.fillRect(-4, -2.75 + i * .24, 8, .225); g.fillStyle = 'rgba(210,186,150,.16)'; g.fillRect(-4, -2.75 + i * .24, 8, .03); }
    g.fillStyle = '#2a211a'; for (let i = 0; i < 9; i++) g.fillRect(-4 + i * .975, -2.8, .1, 1.8); g.fillRect(-4.2, -1.08, 8.4, .24); g.fillRect(-4.5, -1, .5, .12); g.fillRect(4, -1, .5, .12);
    [-2.9, -1.9, 1.9, 2.9].forEach((x) => { g.fillStyle = '#1c1713'; g.beginPath(); g.arc(x, -.5, .46, 0, TAU); g.fill(); g.strokeStyle = '#6b5746'; g.lineWidth = .06; g.beginPath(); g.arc(x, -.5, .33, 0, TAU); g.stroke(); });
    dabs(g, r, 60, 0, -1.9, 8, 1.6, [[30, 22, 16], [130, 100, 70]], .08, .3);
  }
  function hut(g) { // a crossing keeper's hut, one window lit
    const r = rng(4); g.fillStyle = '#5b4a39'; g.fillRect(-1.9, -2.7, 3.8, 2.8);
    for (let i = 0; i < 15; i++) { g.fillStyle = `rgba(${r() > .5 ? '30,22,16' : '150,126,98'},.25)`; g.fillRect(-1.9 + i * .254, -2.7, .06 + r() * .1, 2.7); }
    g.fillStyle = '#2b241d'; poly(g, [[-2.25, -2.6], [-1.7, -3.7], [1.7, -3.7], [2.25, -2.6]]); g.fill(); g.fillRect(.9, -4.5, .22, .95);
    g.fillStyle = '#2a211a'; g.fillRect(.6, -2.05, .85, 2.05); g.fillStyle = '#f3cf86'; g.fillRect(-1.3, -1.95, 1.1, .85); g.fillStyle = '#33291f'; g.fillRect(-.79, -1.95, .07, .85); g.fillRect(-1.3, -1.56, 1.1, .06);
  }
  function tower(g) { // a brick water tower
    const r = rng(6); g.fillStyle = '#6d5b4a'; poly(g, [[-1.9, 0], [-1.5, -8], [1.5, -8], [1.9, 0]]); g.fill(); g.fillStyle = '#54463a'; g.fillRect(-2.5, -12, 5, 4); g.fillStyle = '#3c332b'; poly(g, [[-2.8, -12], [0, -14], [2.8, -12]]); g.fill();
    g.fillStyle = 'rgba(30,24,20,.35)'; poly(g, [[.4, 0], [.3, -8], [1.5, -8], [1.9, 0]]); g.fill(); g.fillRect(.7, -12, 1.8, 4); for (let i = 0; i < 80; i++) g.fillRect(-1.6 + r() * 3, -r() * 8, .3, .05); g.fillStyle = '#221c18'; [-2.3, -5].forEach((y) => g.fillRect(-.35, y, .6, 1)); for (let i = 0; i < 10; i++) g.fillRect(-2.5 + i * .5, -12, .05, 4);
  }
  function runner(g) { // the wheel of a water turbine, dumped on its side and half sunk
    const r = rng(12); g.save(); g.translate(0, -.75); g.rotate(-.2);
    g.fillStyle = '#3a271c'; g.beginPath(); g.ellipse(.1, .12, 1.72, 1.2, 0, 0, TAU); g.fill();
    g.fillStyle = '#6f4429'; g.beginPath(); g.ellipse(0, 0, 1.7, 1.16, 0, 0, TAU); g.fill(); g.fillStyle = '#241a14'; g.beginPath(); g.ellipse(0, 0, 1.48, .97, 0, 0, TAU); g.fill();
    for (let i = 0; i < 15; i++) { // curved blades from the rim to the hub
      const a = i / 15 * TAU, c = Math.cos, s = Math.sin, lit = .5 - .5 * s(a - .6);
      g.fillStyle = rgba(mixc([66, 40, 26], [178, 112, 62], lit)); g.beginPath(); g.moveTo(c(a) * 1.5, s(a) * 1); g.quadraticCurveTo(c(a + .32) * 1.12, s(a + .32) * .74, c(a + .62) * .5, s(a + .62) * .33 - .1); g.lineTo(c(a + .86) * .5, s(a + .86) * .33 - .1); g.quadraticCurveTo(c(a + .5) * 1.1, s(a + .5) * .72, c(a + .2) * 1.5, s(a + .2) * 1); g.fill();
      g.strokeStyle = 'rgba(226,166,104,.45)'; g.lineWidth = .025; g.beginPath(); g.moveTo(c(a) * 1.5, s(a) * 1); g.quadraticCurveTo(c(a + .32) * 1.12, s(a + .32) * .74, c(a + .62) * .5, s(a + .62) * .33 - .1); g.stroke();
    }
    g.strokeStyle = '#a06a3e'; g.lineWidth = .07; g.beginPath(); g.ellipse(0, -.03, 1.62, 1.09, 0, 2.9, 6.1); g.stroke();
    g.fillStyle = '#7b4d2e'; g.beginPath(); g.ellipse(0, -.12, .54, .36, 0, 0, TAU); g.fill(); g.fillStyle = '#1d1511'; g.beginPath(); g.ellipse(0, -.17, .26, .17, 0, 0, TAU); g.fill(); g.fillStyle = '#b57c48'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.arc(Math.cos(a) * .4, -.13 + Math.sin(a) * .26, .035, 0, TAU); g.fill(); }
    dabs(g, r, 120, -.3, .55, 2.6, .8, [[72, 92, 40], [96, 112, 52], [54, 70, 32]], .07, .85); g.restore();
  }
  function digger(g) { // a cable excavator, sunk to its tracks
    const r = rng(15); g.lineCap = 'round';
    g.fillStyle = '#2b1f18'; g.beginPath(); g.roundRect(-3.6, -1.15, 4.6, 1.3, .55); g.fill(); g.fillStyle = '#5d3b26'; for (let i = 0; i < 11; i++) g.fillRect(-3.5 + i * .41, -1.2, .26, .14); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-3 + i * .85, -.5, .3, 0, TAU); g.fill(); }
    g.save(); g.translate(-1.2, -1.2); g.rotate(-.045);
    g.fillStyle = '#7e4c2b'; poly(g, [[-2.6, 0], [-2.6, -2.5], [.5, -2.7], [2, -2.7], [2, 0]]); g.fill(); g.fillStyle = '#4c2f1f'; poly(g, [[-2.8, -2.45], [-2.3, -2.95], [2.2, -3], [2.2, -2.65]]); g.fill();
    g.strokeStyle = 'rgba(40,24,16,.6)'; g.lineWidth = .05; for (let i = 0; i < 9; i++) line(g, [[-2.4 + i * .3, -.1], [-2.4 + i * .3, -2.4]]);
    g.fillStyle = '#191512'; g.fillRect(.65, -2.3, 1.15, 1.05); g.fillStyle = 'rgba(180,196,180,.4)'; poly(g, [[.65, -2.3], [1.1, -2.3], [.65, -1.7]]); g.fill(); g.strokeStyle = '#8d5a34'; g.lineWidth = .07; g.strokeRect(.65, -2.3, 1.15, 1.05);
    dabs(g, r, 260, -.3, -1.3, 4.4, 2.4, RUST, .13, .45); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(36,22,16,.3)'; g.fillRect(-2.5 + r() * 4.4, -2.6, .05, .5 + r() * 1.6); }
    dabs(g, r, 130, -.4, -2.9, 5, .35, [[74, 96, 42], [100, 118, 54]], .11, .95); g.restore();
    // the lattice boom, its cables, and the bucket where it was last put down
    const a = [.6, -1.7], b = [5.4, -6.4], n = [.32, .33]; g.strokeStyle = '#6b4129'; g.lineWidth = .12; line(g, [a, b]); line(g, [[a[0] - n[0], a[1] - n[1]], b]);
    g.lineWidth = .06; g.beginPath(); for (let i = 0; i < 13; i++) { const f = i / 13, f2 = (i + .5) / 13; g.moveTo(mix(a[0], b[0], f), mix(a[1], b[1], f)); g.lineTo(mix(a[0] - n[0], b[0], f2), mix(a[1] - n[1], b[1], f2)); g.lineTo(mix(a[0], b[0], f2 + .04), mix(a[1], b[1], f2 + .04)); } g.stroke();
    g.strokeStyle = '#2d2620'; g.lineWidth = .06; line(g, [[-2.6, -4.05], b]); line(g, [b, [5.3, -1.2]]); line(g, [b, [4.7, -1.2]]);
    g.fillStyle = '#573521'; poly(g, [[4.1, -1], [5.3, -1.25], [5.9, -.5], [5.6, .1], [4.4, .1]]); g.fill(); g.fillStyle = '#3a261a'; poly(g, [[4.1, -1], [5.3, -1.25], [5.1, -.95], [4.3, -.75]]); g.fill(); g.fillStyle = '#8b5632'; for (let i = 0; i < 4; i++) { poly(g, [[4.05 + i * .32, -1 - i * .066], [4.25 + i * .32, -1.04 - i * .066], [4.05 + i * .32, -1.3 - i * .066]]); g.fill(); } dabs(g, r, 40, 5, -.4, 1.2, 1, RUST, .1, .5);
    g.strokeStyle = 'rgba(80,104,46,.95)'; for (let i = 0; i < 26; i++) { const f = r(), x = mix(a[0], b[0], f * .75), y = mix(a[1], b[1], f * .75); g.lineWidth = .035; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + .1, y + .5, x + (r() - .5) * .4, y + .5 + r() * 1.1); g.stroke(); } dabs(g, r, 150, 2, -2.7, 2.6, 2.6, [[84, 110, 48], [62, 84, 36]], .06, .9);
  }
  function flatcar(g) { const r = rng(18); g.fillStyle = '#58382a'; g.fillRect(-3.3, -1.25, 6.6, .3); g.fillStyle = '#2c201a'; g.fillRect(-3.3, -.97, 6.6, .14); [-2.3, -1.5, 1.5, 2.3].forEach((x) => { g.fillStyle = '#3a271d'; g.beginPath(); g.arc(x, -.45, .43, 0, TAU); g.fill(); g.strokeStyle = '#7a4c30'; g.lineWidth = .07; g.stroke(); }); dabs(g, r, 90, 0, -1.1, 6.4, .3, RUST, .1, .6); dabs(g, r, 160, .4, -1.3, 5, .2, [[78, 102, 44], [104, 122, 56]], .1); }
  function weir(g) { // piers, a sill and a bent handrail; the falling water is drawn live between the piers
    const r = rng(30); g.fillStyle = '#4c5148'; g.fillRect(-7, -5.6, 14, 5.8);
    [-7, -2.75, 1.45, 5.7].forEach((x) => { g.fillStyle = '#8b8f82'; g.fillRect(x, -7, 1.3, 7.2); g.fillStyle = 'rgba(28,34,28,.4)'; g.fillRect(x + .85, -7, .45, 7.2); dabs(g, r, 60, x + .65, -1.5, 1.2, 3, [[60, 78, 40], [84, 98, 54]], .14, .7); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(40,44,36,.3)'; g.fillRect(x + r() * 1.2, -7, .07, 1 + r() * 4); } });
    g.fillStyle = '#9b9e90'; g.fillRect(-7.2, -7.3, 14.4, .4); g.strokeStyle = '#5a4030'; g.lineWidth = .07; for (let i = 0; i < 12; i++) line(g, [[-7 + i * 1.27, -7.3], [-7 + i * 1.27 + (i === 5 ? .5 : 0), -8.2]]); line(g, [[-7, -8.2], [-1.2, -8.2], [0, -7.8], [1.2, -8.15], [7, -8.2]]);
  }
  const PANES = (g, x, y, w, h, nx, ny, r) => { // a broken window: some panes left, some gone
    g.fillStyle = '#161a17'; g.fillRect(x, y, w, h);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = r(), px = x + i * w / nx, py = y + j * h / ny, pw = w / nx, ph = h / ny; if (q > .52) { g.fillStyle = q > .8 ? 'rgba(164,180,170,.75)' : 'rgba(96,114,106,.8)'; g.fillRect(px, py, pw, ph); } else if (q > .3) { g.fillStyle = 'rgba(140,158,148,.7)'; poly(g, [[px, py + ph], [px, py + ph * .3 * r()], [px + pw * .4, py + ph * .7], [px + pw, py + ph]]); g.fill(); } }
    g.strokeStyle = '#4a3426'; g.lineWidth = .07; g.beginPath(); for (let i = 0; i <= nx; i++) { g.moveTo(x + i * w / nx, y); g.lineTo(x + i * w / nx, y + h); } for (let j = 0; j <= ny; j++) { g.moveTo(x, y + j * h / ny); g.lineTo(x + w, y + j * h / ny); } g.stroke();
  };
  function station(g) { // 18 m of board-marked concrete; the doorway is left open, 3.6 × 7 m
    const r = rng(44), top = -14.4;
    const cg = g.createLinearGradient(-9, 0, 9, 0); cg.addColorStop(0, '#9a9d90'); cg.addColorStop(.6, '#868a7e'); cg.addColorStop(1, '#6f7469'); g.fillStyle = cg;
    poly(g, [[-9, .3], [-9, top + .7], [-7.6, top + .2], [-7, top], [3.8, top], [4.3, top + .7], [5.1, top + .5], [5.8, top + 1.5], [7, top + 1.2], [9, top + 1.9], [9, .3]]); g.fill(); g.save(); g.clip();
    for (let y = top; y < 0; y += .3) { g.fillStyle = `rgba(${r() > .5 ? '40,44,36' : '196,198,184'},${.05 + r() * .09})`; g.fillRect(-9, y, 18, .3); g.fillStyle = 'rgba(40,44,38,.2)'; g.fillRect(-9, y, 18, .03); }
    for (let i = 0; i < 130; i++) { const x = (r() - .5) * 18, y = top + r() * r() * 9, l = 1 + r() * 6, sg = g.createLinearGradient(0, y, 0, y + l); sg.addColorStop(0, 'rgba(30,34,28,.32)'); sg.addColorStop(1, 'rgba(30,34,28,0)'); g.fillStyle = sg; g.fillRect(x, y, .08 + r() * .5, l); }
    [-9, -3.4, 2.5, 8.1].forEach((x) => { g.fillStyle = 'rgba(190,192,178,.5)'; g.fillRect(x, top, .9, 15); g.fillStyle = 'rgba(24,28,22,.45)'; g.fillRect(x + .9, top, .22, 15); }); // pilasters
    g.fillStyle = 'rgba(30,34,28,.5)'; g.fillRect(-9, -9.25, 18, .2); g.fillStyle = '#a3a698'; g.fillRect(-9, -9.7, 18, .45);
    [[-7.4, 1.5], [-5.4, 1.5], [4.1, 1.5], [6.1, 1.5]].forEach(([x, w]) => { g.fillStyle = 'rgba(24,28,22,.5)'; g.fillRect(x - .12, -8.4, w + .24, 5.9); PANES(g, x, -8.2, w, 5.4, 3, 9, r); g.fillStyle = '#a8ab9c'; g.fillRect(x - .2, -2.8, w + .4, .22); });
    [-7.4, -5.4, -2.1, -.1, 4.1, 6.1].forEach((x) => PANES(g, x, -12.6, 1.5, 2, 3, 3, r));
    for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(26,28,24,.55)'; g.lineWidth = .05; let x = (r() - .5) * 17, y = top + r() * 11; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (r() - .5) * .7; y += r() * .7; g.lineTo(x, y); } g.stroke(); }
    dabs(g, r, 900, 0, -.4, 18, 1.8, [[58, 78, 38], [82, 100, 48], [46, 60, 32]], .16, .5);
    for (let i = 0; i < 1500; i++) { const f = r(), x = -9 + r() * (3.4 - f * 2.2) + Math.sin(f * 9) * .3; dabs(g, r, 1, x, -f * 11.5, .3, .3, LEAVES, .17, .95); } // ivy on the river side
    g.restore();
    g.clearRect(-1.8, -7, 3.6, 7.5); g.fillStyle = '#5f6459'; g.fillRect(-2.15, -7.35, .38, 7.6); g.fillRect(1.78, -7.35, .38, 7.6); g.fillStyle = '#b0b2a4'; g.fillRect(-2.6, -7.55, 5.2, .5); g.fillStyle = 'rgba(20,24,20,.5)'; g.fillRect(-2.2, -7.05, 4.4, .16);
    g.strokeStyle = '#5a3a28'; g.lineWidth = .05; [-1.4, -.5, .2, 1.3].forEach((x) => line(g, [[x, -7.05], [x + .1, -6.6 + r() * .3], [x - .05, -6.3]]));
    g.fillStyle = 'rgba(88,58,40,1)'; poly(g, [[1.8, -6.9], [1.05, -6.6], [.95, .1], [1.8, .1]]); g.fill(); g.strokeStyle = '#2d1e16'; g.lineWidth = .06; for (let i = 1; i < 6; i++) line(g, [[1.8, -i * 1.15], [1, -i * 1.1]]); // one leaf of the steel door, stuck open
  }
  function generator(g) { // what is left of a generator: a round housing, a shaft, a ladder
    const r = rng(52); const cg = g.createLinearGradient(-2.6, 0, 2.6, 0); cg.addColorStop(0, '#4c4a3e'); cg.addColorStop(.35, '#8a7f66'); cg.addColorStop(1, '#2a2822'); g.fillStyle = cg; g.fillRect(-2.6, -2.6, 5.2, 2.8); g.fillStyle = '#6f6a57'; g.beginPath(); g.ellipse(0, -2.6, 2.6, .42, 0, 0, TAU); g.fill(); g.fillStyle = cg; g.fillRect(-1.2, -4, 2.4, 1.45); g.fillStyle = '#827a63'; g.beginPath(); g.ellipse(0, -4, 1.2, .2, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(20,20,16,.5)'; for (let i = 0; i < 9; i++) g.fillRect(-2.3 + i * .52, -2.1, .26, 1.3); dabs(g, r, 220, 0, -1.4, 5, 2.6, RUST, .12, .35); g.strokeStyle = '#3a2a20'; g.lineWidth = .06; line(g, [[1.7, 0], [1.7, -3.4]]); line(g, [[2.1, 0], [2.1, -3.4]]); for (let i = 0; i < 10; i++) line(g, [[1.7, -i * .34], [2.1, -i * .34]]);
  }

  // ---------- the film crew ----------
  function raincoat(ctx, x, y, H, col, { dir = 1, hood = true, bend = 0, arm = null } = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * H, H); const dark = mixc(col, [14, 20, 18], .5);
    ctx.fillStyle = '#171b19'; ctx.fillRect(-.1, -.26, .075, .27); ctx.fillRect(.03, -.26, .075, .27);
    ctx.translate(0, -.3); ctx.rotate(bend); ctx.translate(0, .3);
    ctx.fillStyle = rgba(col); ctx.beginPath(); ctx.moveTo(-.1, -.83); ctx.quadraticCurveTo(-.155, -.7, -.175, -.2); ctx.quadraticCurveTo(0, -.165, .17, -.2); ctx.quadraticCurveTo(.15, -.7, .1, -.83); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba(dark, .75); ctx.beginPath(); ctx.moveTo(-.1, -.83); ctx.quadraticCurveTo(-.155, -.7, -.175, -.2); ctx.lineTo(-.06, -.18); ctx.quadraticCurveTo(-.07, -.6, -.03, -.82); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(dark, .8); ctx.lineWidth = .012; line(ctx, [[.03, -.78], [.05, -.2]]); line(ctx, [[.09, -.5], [.11, -.22]]);
    ctx.fillStyle = rgba(hood ? col : [44, 36, 30]); ctx.beginPath(); ctx.ellipse(0, -.91, hood ? .088 : .07, hood ? .1 : .085, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = hood ? 'rgba(40,34,30,.9)' : 'rgba(150,124,104,1)'; ctx.beginPath(); ctx.ellipse(.045, -.9, .035, .055, 0, 0, TAU); ctx.fill();
    ctx.lineCap = 'round'; ctx.lineWidth = .068; ctx.strokeStyle = rgba(mixc(col, dark, .35)); if (arm) line(ctx, [[.05, -.76], [mix(.05, arm[0], .5), mix(-.76, arm[1], .5) + .05], arm]); else line(ctx, [[.06, -.76], [.1, -.58], [.07, -.44]]);
    ctx.restore();
  }
  function camera(ctx, x, y, m, dir) { // m: pixels per metre
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * m, m); ctx.strokeStyle = '#4d3b26'; ctx.lineWidth = .045; ctx.lineCap = 'round'; line(ctx, [[0, -1.3], [-.5, .02]]); line(ctx, [[0, -1.3], [.46, .02]]); line(ctx, [[0, -1.3], [.05, .06]]);
    ctx.fillStyle = '#1a1c1c'; ctx.fillRect(-.12, -1.38, .24, .1); ctx.fillRect(-.28, -1.66, .52, .29); ctx.beginPath(); ctx.arc(-.17, -1.77, .16, 0, TAU); ctx.arc(.12, -1.8, .16, 0, TAU); ctx.fill(); ctx.fillStyle = '#2c3030'; ctx.fillRect(.24, -1.6, .17, .16); poly(ctx, [[.4, -1.64], [.56, -1.7], [.56, -1.34], [.4, -1.4]]); ctx.fill(); ctx.strokeStyle = 'rgba(190,200,194,.5)'; ctx.lineWidth = .015; line(ctx, [[-.28, -1.65], [.24, -1.65]]); ctx.restore();
  }
  function umbrella(ctx, x, y, m, col) { ctx.save(); ctx.translate(x, y); ctx.scale(m, m); ctx.strokeStyle = '#201d1a'; ctx.lineWidth = .03; line(ctx, [[0, -1.1], [.04, -2.35]]); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-.72, -2.02); ctx.quadraticCurveTo(-.45, -2.42, .04, -2.45); ctx.quadraticCurveTo(.55, -2.42, .8, -2.02); ctx.quadraticCurveTo(.6, -2.1, .42, -2.01); ctx.quadraticCurveTo(.24, -2.1, .04, -2.01); ctx.quadraticCurveTo(-.16, -2.1, -.34, -2.01); ctx.quadraticCurveTo(-.54, -2.1, -.72, -2.02); ctx.fill(); ctx.strokeStyle = 'rgba(210,218,208,.3)'; ctx.lineWidth = .015; ctx.beginPath(); ctx.moveTo(.04, -2.45); ctx.quadraticCurveTo(-.2, -2.35, -.34, -2.03); ctx.moveTo(.04, -2.45); ctx.quadraticCurveTo(.3, -2.35, .42, -2.03); ctx.stroke(); ctx.restore(); }
  function box(ctx, x, y, m, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x - w * m / 2, y - h * m, w * m, h * m); ctx.fillStyle = 'rgba(214,220,206,.3)'; ctx.fillRect(x - w * m / 2, y - h * m, w * m, m * .03); ctx.fillStyle = 'rgba(10,12,10,.4)'; ctx.fillRect(x - w * m / 2, y - h * m * .62, w * m, m * .02); }
  // the same stretch of bank both years; who stands where has changed, and what the camera looks at
  function crew(C, year) {
    const a = year === 77 ? C.c77 : C.c78; if (a <= 0) return;
    const { ctx } = C, br = (i) => Math.sin(C.t * .7 + i * 2) * .006, k0 = C.w < C.h ? .72 : 1; // stand closer together on a phone
    const at = (x, z) => { const d = z - C.cz, k = C.U / Math.max(.1, d); return d < 1 ? null : { x: C.w / 2 + (45.4 + (x - 45.4) * k0 - C.cx) * k, y: C.hz + C.cy * k, k, f: seg(d, 1, 2.4) }; };
    const man = (x, z, H, col, o = {}) => { const q = at(x, z); if (!q) return; ctx.globalAlpha = a * q.f; ctx.fillStyle = 'rgba(12,20,10,.35)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.k * .4, q.k * .07, 0, 0, TAU); ctx.fill(); raincoat(ctx, q.x, q.y, H * q.k, col, { ...o, bend: (o.bend || 0) + br(x) }); };
    const put = (x, z, fn) => { const q = at(x, z); if (q) { ctx.globalAlpha = a * q.f; fn(q); } };
    if (year === 77) {
      put(48.2, 13.4, (q) => { box(ctx, q.x, q.y, q.k, .9, .5, '#4f4a38'); box(ctx, q.x + .1 * q.k, q.y - .5 * q.k, q.k, .7, .35, '#6b6248'); });
      man(48.9, 13.2, 1.76, [150, 146, 118], { dir: -1 }); man(47.5, 13, 1.7, [122, 132, 130], { dir: 1 });
      put(45.7, 12.3, (q) => camera(ctx, q.x, q.y, q.k, -1)); man(46.25, 12.3, 1.74, [186, 188, 172], { dir: -1, bend: .16, arm: [.24, -.74] });
      man(46.75, 12.2, 1.8, [96, 104, 88], { dir: -1, arm: [.2, -.72] }); put(46.45, 12.15, (q) => umbrella(ctx, q.x, q.y, q.k, '#23282a'));
      man(44.55, 11.6, 1.72, [168, 152, 104], { dir: -1, hood: false });
    } else {
      put(45, 13.2, (q) => { box(ctx, q.x, q.y, q.k, 1, .45, '#5b5440'); });
      man(44.6, 13.2, 1.74, [112, 124, 132], { dir: 1 }); man(49.2, 13.4, 1.7, [170, 164, 140], { dir: -1, hood: false });
      put(47.4, 12.4, (q) => camera(ctx, q.x, q.y, q.k, -1)); man(47.95, 12.4, 1.82, [84, 100, 84], { dir: -1, bend: .14, arm: [.24, -.74], hood: false });
      man(48.55, 12.2, 1.68, [190, 186, 164], { dir: -1 }); man(45.7, 11.7, 1.72, [168, 152, 104], { dir: 1, hood: false });
    }
    ctx.globalAlpha = 1;
  }
  // near us, on a camera case, the slate with the year chalked on it
  function slate(C, year) {
    const a = year === 77 ? C.c77 : C.c78, { ctx } = C; if (a <= 0) return;
    const z = 6, q = { k: C.U / Math.max(.1, z - C.cz) }; q.x = C.w / 2 + C.w * (C.w < C.h ? .14 : .25) * (z / Math.max(.1, z - C.cz)) - (C.cx - (C.w < C.h ? 43.6 : 42)) * q.k; q.y = C.hz + C.cy * q.k;
    if (z - C.cz > .9 && C.cx > 30) {
      ctx.globalAlpha = a * seg(z - C.cz, .9, 2); const m = q.k; box(ctx, q.x, q.y, m, 1, .52, '#4a4636'); ctx.fillStyle = '#8e907f'; [-.5, .44].forEach((v) => { ctx.fillRect(q.x + v * m, q.y - .52 * m, .06 * m, .08 * m); ctx.fillRect(q.x + v * m, q.y - .08 * m, .06 * m, .08 * m); });
      ctx.save(); ctx.translate(q.x, q.y - .52 * m); ctx.rotate(-.04); ctx.fillStyle = '#1b2020'; ctx.fillRect(-.33 * m, -.46 * m, .66 * m, .46 * m); ctx.fillStyle = '#d8d9cc'; ctx.fillRect(-.33 * m, -.56 * m, .66 * m, .09 * m); ctx.fillStyle = '#1b2020'; for (let i = 0; i < 5; i++) { poly(ctx, [[(-.33 + i * .135) * m, -.47 * m], [(-.27 + i * .135) * m, -.47 * m], [(-.21 + i * .135) * m, -.56 * m], [(-.27 + i * .135) * m, -.56 * m]]); ctx.fill(); }
      ctx.strokeStyle = 'rgba(216,217,204,.5)'; ctx.lineWidth = Math.max(1, .008 * m); line(ctx, [[-.33 * m, -.12 * m], [.33 * m, -.12 * m]]); ctx.fillStyle = '#e8e8dc'; ctx.textAlign = 'center'; ctx.font = `600 ${.3 * m}px 'Cormorant Garamond', serif`; ctx.fillText(year === 77 ? '1977' : '1978', 0, -.18 * m); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // ---------- outdoors ----------
  // Where the painted things stand: name, x, z, box (metres wide, high, below the ground), how close they are ever seen
  // from (sets how finely they are painted), painter, sway.
  const PROPS = [
    ['wood1', 26, 130, 330, 24, 1, 100, forest(330, 24, 3, .72)], ['wood2', 24, 78, 190, 15, 1, 60, forest(190, 15, 21, .5)],
    ['tower', -21, 44, 7, 15, .5, 44, tower], ['hut', 6.2, 23, 5, 5, .3, 23, hut], ['wagon', .4, 14, 9.4, 4, .3, 14, wagon],
    ['b1', 16.5, 27, 7, 11, .3, 27, birch(10, 71, .16), .012], ['b2', 23.6, 31, 7, 12, .3, 30, birch(11, 72, .22), .012], ['b3', 12.2, 40, 7, 12, .3, 40, birch(11, 74, .34), .01],
    ['digger', 21, 22.5, 13, 8, .4, 22, digger], ['flat', 20.6, 14, 7, 2, .3, 14, flatcar], ['b4', 21.4, 13.9, 4.6, 6.2, .1, 14, birch(5.8, 75), .02],
    ['runner', 25.2, 9.4, 4.4, 3, .8, 9.4, runner], ['b5', 32.6, 11.4, 5.4, 8.4, .1, 11.4, birch(8, 79), .02],
    ['weir', 32.6, 36.6, 15, 8.6, .4, 26, weir], ['b6', 31, 41, 7, 12, 0, 40, birch(10, 81, .25), .01], ['b7', 36.4, 42, 7, 12, 0, 40, birch(11, 82, .25), .01],
    ['station', 48, 36, 18.4, 14.8, .4, 7, station], ['b8', 41.4, 33.6, 5, 7.4, .1, 16, birch(7, 83, .05), .02], ['b9', 54.6, 31, 7, 11, .1, 20, birch(10, 84, .05), .015], ['b10', 57.6, 24, 7, 11, .1, 22, birch(10.5, 85), .015],
  ];
  const prop = (st, U, [name, , , W, H, B, near, paint]) => { // the finished picture of one thing, painted on first use
    if (!st.L[name]) { const s = Math.min(U / near * Math.min(st.dpr, 1.35), 2600 / W), c = canvas(W * s, (H + B) * s), g = c.getContext('2d'); g.scale(s, s); g.translate(W / 2, H); paint(g); st.L[name] = c; }
    return st.L[name];
  };
  function drawProp(C, P) {
    const [, X, Z, W, H, B, , , sway = 0] = P, d = Z - C.cz; if (d < 1) return;
    const { ctx, w } = C, k = C.U / d, x = w / 2 + (X - C.cx) * k; if (x + W * k / 2 < -20 || x - W * k / 2 > w + 20) return;
    const c = prop(C.st, C.U, P); ctx.save(); ctx.globalAlpha = seg(d, 1, 2.4); ctx.translate(x, C.hz + C.cy * k); if (sway) ctx.transform(1, 0, -(sway * (.6 + Math.sin(C.t * .8 + X) + .4 * Math.sin(C.t * 1.9 + X * 3))), 1, 0, 0); ctx.drawImage(c, -W * k / 2, -H * k, W * k, (H + B) * k); ctx.restore();
  }
  const quad = (C, pts, fill) => { C.ctx.fillStyle = fill; poly(C.ctx, pts.map(([X, Y, Z]) => { const k = C.U / Math.max(.4, Z - C.cz); return [C.w / 2 + (X - C.cx) * k, C.hz - (Y - C.cy) * k]; })); C.ctx.fill(); };
  const PONDS = [[-3.5, 8.8, 2.4, .5], [2.4, 6.6, 2.2, .55], [8, 8.4, 2.6, .6], [5.4, 5.3, 1.3, .25], [21.6, 6.6, 1.9, .5], [29.4, 7.2, 2.6, .6], [36.5, 12.6, 2.4, .7], [41.2, 9, 1.9, .55], [46.6, 18.5, 1, .8], [47.1, 25, .8, 1.2], [47.4, 31.5, 1.1, 1.3]];
  function ground(C) {
    const { ctx, w, h, hz, U, cx, cy, cz, t } = C, X = (x, z) => w / 2 + (x - cx) * U / Math.max(.4, z - cz), Y = (z) => hz + cy * U / Math.max(.4, z - cz);
    const g = ctx.createLinearGradient(0, hz, 0, h); g.addColorStop(0, '#a4b096'); g.addColorStop(.08, '#7d8f62'); g.addColorStop(.3, '#4c6434'); g.addColorStop(1, '#1b2a13'); ctx.fillStyle = g; ctx.fillRect(0, hz, w, h - hz);
    if (C.snow > 0) { ctx.globalAlpha = C.snow; const s = ctx.createLinearGradient(0, hz, 0, h); s.addColorStop(0, '#d3dad6'); s.addColorStop(1, '#aab6ba'); ctx.fillStyle = s; ctx.fillRect(0, hz, w, h - hz); ctx.globalAlpha = 1; }
    if (cx < 34) { // mud, wheel ruts, the railway
      const road = [[-40, 4.3]]; for (let i = 0; i <= 8; i++) road.push([12 + hash(i) * 2.2 - Math.abs(i - 4) * .5, 4.3 + i * .78]); road.push([-40, 10.6]);
      const rg = ctx.createLinearGradient(0, Y(10.6), 0, Y(4.3)); rg.addColorStop(0, '#8d8570'); rg.addColorStop(1, '#3c372c'); quad(C, road.map(([x, z]) => [x, 0, z]), rg);
      ctx.strokeStyle = 'rgba(28,24,18,.5)'; for (let i = 0; i < 9; i++) { const z = 5 + i * .62; ctx.lineWidth = (3 + hash(i) * 5) * 6 / z; ctx.beginPath(); for (let x = cx - 14; x < 12.5; x += .8) { const q = [X(x, z + wob(x * .7, i * 9) * .14), Y(z + wob(x * .7, i * 9) * .14)]; ctx.lineTo(q[0], q[1]); } ctx.stroke(); }
      ctx.fillStyle = 'rgba(210,204,184,.22)'; for (let i = 0; i < 90; i++) { const z = 4.6 + hash(i) * 5.6, x = cx - 9 + ((hash(i + 40) * 18 - cx) % 18 + 18) % 18; if (x < 12) ctx.fillRect(X(x, z), Y(z), U / z * .1, U / z * .018); }
      ctx.fillStyle = 'rgba(20,17,12,.7)'; [0, 1, 2].forEach((i) => { for (let x = 3; x < 13; x += .72) { const z = trail(11, i) + (x - 11) * .02 + ((x / .72 | 0) % 2 ? .11 : -.11), k = U / z; ctx.beginPath(); ctx.ellipse(X(x, z), Y(z), k * .15, k * .025, 0, 0, TAU); ctx.fill(); } }); // three sets of footprints
      const bg = ctx.createLinearGradient(0, Y(15.8), 0, Y(12.2)); bg.addColorStop(0, '#8b8877'); bg.addColorStop(1, '#5a5548'); quad(C, [[-60, 0, 12.2], [17, 0, 12.2], [21, 0, 14], [17, 0, 15.8], [-60, 0, 15.8]], bg);
      ctx.strokeStyle = '#2f2920'; ctx.lineWidth = U / 14 * .2; ctx.beginPath(); for (let i = Math.floor((cx - 13) / .7); i * .7 < Math.min(26, cx + 13); i++) { const x = i * .7; ctx.moveTo(X(x, 13), Y(13)); ctx.lineTo(X(x, 15.1), Y(15.1)); } ctx.stroke();
    }
    if (cx > 38) { const e = (z, s) => [47.6 - (36 - z) * .06 + s * (1.25 + wob(z, 5) * .3), 0, z], a = []; for (let z = Math.max(15, cz + .6); z <= 36; z += .7) a.push(e(z, -1)); for (let z = 36; z >= Math.max(15, cz + .6); z -= .7) a.push(e(z, 1)); const pg = ctx.createLinearGradient(0, Y(36), 0, Math.min(h, Y(15))); pg.addColorStop(0, C.snow > .5 ? '#cdd4d2' : '#7b7a60'); pg.addColorStop(1, C.snow > .5 ? '#bcc5c6' : '#4a4731'); if (a.length > 3) quad(C, a, pg); }
    // the trails go on through the grass
    if (cx < 42) [0, 1, 2].forEach((i) => { ctx.strokeStyle = 'rgba(146,160,96,.5)'; ctx.lineWidth = U / 8 * .13; ctx.beginPath(); for (let x = Math.max(12, cx - 9); x < Math.min(40, cx + 9); x += .5) { const z = trail(x, i); ctx.lineTo(X(x, z), Y(z)); } ctx.stroke(); });
    river(C, X, Y);
    PONDS.forEach(([x, z, a, b], i) => {
      const d = z - cz; if (d < 1.2) return; const k = U / d, px = X(x, z), py = Y(z), rx = a * k, y0 = Y(z + b), y1 = Y(Math.max(cz + .6, z - b)); if (px + rx < 0 || px - rx > w) return;
      const blob = (e) => { ctx.beginPath(); for (let j = 0; j < 30; j++) { const an = j / 30 * TAU, q = (.78 + .3 * noise1(i * 9 + 5 + 1.7 * Math.cos(an) + 1.1 * Math.sin(an))) * e, s = Math.sin(an); ctx.lineTo(px + Math.cos(an) * rx * q, py + (s > 0 ? y1 - py : py - y0) * s * q); } ctx.closePath(); };
      blob(1.1); ctx.fillStyle = 'rgba(22,24,16,.5)'; ctx.fill(); blob(1); const pg = ctx.createLinearGradient(0, y0, 0, y1); pg.addColorStop(0, '#6d7b66'); pg.addColorStop(.35, '#b3beb0'); pg.addColorStop(1, '#8d9a90'); ctx.fillStyle = pg; ctx.fill();
      if (C.rain > 0) rings(ctx, C.rain, t, i, 7, px, py, rx * .7, (y1 - y0) * .32, k * .28);
    });
  }
  function rings(ctx, a, t, seed, n, x, y, rx, ry, s) {
    ctx.lineWidth = 1; for (let j = 0; j < n; j++) { const c = t * 1.2 + hash(seed * 7 + j), f = c % 1, e = Math.floor(c) + j * 13 + seed; ctx.strokeStyle = `rgba(232,238,230,${(.7 * (1 - f) * a).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(x + (hash(e) - .5) * 2 * rx, y + (hash(e + .5) - .5) * 2 * ry, f * s, f * s * .24, 0, 0, TAU); ctx.stroke(); }
  }
  // falling water: a strip of white streaks that is slid downwards, twice, at two speeds
  const FALL = (() => { const c = canvas(256, 256), g = c.getContext('2d'), r = rng(63); for (let i = 0; i < 520; i++) { const x = r() * 256, y = r() * 256, l = 30 + r() * 110; g.fillStyle = r() > .3 ? `rgba(244,248,242,${.1 + r() * .35})` : 'rgba(92,112,100,.22)'; const s = 1 + r() * 3; g.fillRect(x, y, s, l); g.fillRect(x, y - 256, s, l); } return c; })();
  function river(C, X, Y) {
    const { ctx, t, U, cz } = C; if (cz > 14.5 || X(39, 16) < 0) return;
    ctx.save(); ctx.beginPath(); for (let z = 37; z > 15.5; z -= .6) ctx.lineTo(X(bankR(z), z), Y(z)); for (let z = 15.6; z < 37.2; z += .6) ctx.lineTo(X(bankL(z), z), Y(z)); ctx.closePath();
    ctx.strokeStyle = 'rgba(26,28,18,.65)'; ctx.lineWidth = 7; ctx.stroke(); const g = ctx.createLinearGradient(0, Y(37), 0, Y(15.6)); g.addColorStop(0, '#8fa08f'); g.addColorStop(.25, '#4c6053'); g.addColorStop(.6, '#5f7566'); g.addColorStop(1, '#a3b2a4'); ctx.fillStyle = g; ctx.fill(); ctx.clip();
    const x0 = X(26, 36), x1 = X(39.4, 36), y0 = Y(36.4), y1 = Y(17); // the weir lies white in the water below it
    ctx.globalAlpha = .55; for (let i = 0; i < 3; i++) { const a = mix(x0, x1, .1 + i * .3), ww = (x1 - x0) * .22; for (let j = 0; j < 16; j++) { const f = j / 16; ctx.fillStyle = `rgba(232,240,232,${(.8 * (1 - f) ** 1.6).toFixed(3)})`; ctx.fillRect(a - ww * .1 * f + Math.sin(t * 1.3 + j * 1.7 + i) * 4 * (1 + f), mix(y0, y1, f), ww * (1 + f * .3), (y1 - y0) / 22); } }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 110; i++) { const f = (hash(i) + t * .035 * (1 + hash(i + 9))) % 1, z = mix(36.5, 15.8, Math.sqrt(f)), k = U / (z - cz), x = bankL(z) + hash(i + 30) * (bankR(z) - bankL(z)); ctx.fillStyle = hash(i + 3) > .45 ? `rgba(236,242,234,${(.55 * Math.sin(f * 3.1)).toFixed(3)})` : 'rgba(24,40,32,.3)'; ctx.fillRect(X(x, z), Y(z), k * (.4 + hash(i + 5) * 1.3), Math.max(1, k * .035)); }
    ctx.restore(); if (C.rain > 0) rings(ctx, C.rain, t, 77, 16, X(32.5, 22), Y(23), U * .22, U * .025, 8);
  }
  function falls(C) { // live water in the three bays of the weir, and the spray at its foot
    const { ctx, U, cx, cy, cz, hz, w, t } = C, d = 36.5 - cz; if (d < 3) return; const k = U / d, x = w / 2 + (32.6 - cx) * k, y = hz + cy * k; if (x + 8 * k < 0) return;
    [-5.7, -1.45, 2.75].forEach((v, i) => {
      const X = x + v * k, W = 2.95 * k, H = 5.5 * k, Y = y - H; ctx.save(); ctx.beginPath(); ctx.rect(X, Y, W, H); ctx.clip(); const g = ctx.createLinearGradient(0, Y, 0, y); g.addColorStop(0, '#77897c'); g.addColorStop(.12, '#c3cfc3'); g.addColorStop(1, '#eef2ec'); ctx.fillStyle = g; ctx.fillRect(X, Y, W, H);
      [[.9, 1], [1.35, .8]].forEach(([v2, a], j) => { const o = ((t * v2 + i * .3) % 1) * H; ctx.globalAlpha = a; ctx.drawImage(FALL, j * 90, 0, 150, 256, X, Y + o, W, H + 1); ctx.drawImage(FALL, j * 90, 0, 150, 256, X, Y + o - H, W, H + 1); }); ctx.restore();
    });
    for (let i = 0; i < 12; i++) { const s = k * (2.4 + hash(i) * 2.4) * (1 + .08 * Math.sin(t * 1.4 + i * 2)); ctx.globalAlpha = .75; ctx.drawImage(PUFF, x + (-6 + i) * k - s / 2, y - s * .5 + Math.sin(t + i) * 2, s, s * .7); } ctx.globalAlpha = 1;
  }
  function rails(C) {
    const { ctx, w, hz, U, cx, cy, cz } = C; if (cx > 42) return;
    [14.75, 13.3].forEach((z, n) => {
      const k = U / (z - cz), pt = (x) => [w / 2 + (x - cx) * k, hz + (cy - .16 - wob(x * .5, n * 5) * .12 * seg(x, 13, 24)) * k], end = 28;
      const stroke = (a, b, col, lw, dy = 0) => { if (b <= a) return; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); for (let x = a; x < b + .49; x += .5) { const q = pt(Math.min(x, b)); ctx.lineTo(q[0], q[1] + dy); } ctx.stroke(); };
      const a = Math.floor(cx - w / 2 / k - 1); ctx.lineCap = 'butt'; stroke(a, 13, '#2c2822', k * .14, k * .05); stroke(a, 13, '#d9d3c0', k * .05); stroke(Math.max(13, a), end, '#3c2418', k * .14, k * .05); stroke(Math.max(13, a), end, '#96592f', k * .05);
    });
  }
  const POLES = [[-13, 0], [-5, .02], [3, -.02], [11, .03], [19, .2], [27.4, -.26], [35.4, .34]], PZ = 18.2;
  function poles(C) { // telegraph poles, upright outside, leaning inside; past the fence most of the wires are down
    const { ctx, w, hz, U, cx, cy, cz, t } = C; if (cx > 46) return; const k = U / (PZ - cz), H = 7.4, top = [];
    POLES.forEach(([x, a], n) => {
      const bx = w / 2 + (x - cx) * k, by = hz + cy * k, P = (u, v) => [bx + (u * Math.cos(a) + v * Math.sin(a)) * k, by - (v * Math.cos(a) - u * Math.sin(a)) * k]; top.push(P); if (bx < -300 || bx > w + 300) return;
      ctx.lineCap = 'butt'; ctx.strokeStyle = n > 3 ? '#4a4334' : '#4a3d2e'; ctx.lineWidth = k * .24; line(ctx, [P(0, -.2), P(0, H)]); ctx.strokeStyle = 'rgba(196,190,164,.35)'; ctx.lineWidth = k * .05; line(ctx, [P(-.07, 0), P(-.07, H)]);
      ctx.strokeStyle = '#3d3427'; ctx.lineWidth = k * .13; line(ctx, [P(-.8, H - .5), P(.8, H - .5)]); line(ctx, [P(-.65, H - 1.2), P(.65, H - 1.2)]); ctx.fillStyle = '#c9cec0'; [[-.7, .5], [.7, .5], [-.55, 1.2], [.55, 1.2]].forEach(([u, v]) => { const q = P(u, H - v + .16); ctx.fillRect(q[0] - k * .05, q[1] - k * .09, k * .1, k * .18); });
    });
    ctx.strokeStyle = 'rgba(30,28,22,.75)'; ctx.lineWidth = Math.max(.8, k * .02); ctx.beginPath();
    for (let n = 0; n < POLES.length - 1; n++) [[-.7, .3], [.7, .3], [-.55, 1], [.55, 1]].forEach(([u, v], j) => {
      const A = top[n](u, H - v), B = top[n + 1](u, H - v); if (n < 3 || (n === 3 && j < 3) || (n === 4 && j === 1)) { ctx.moveTo(...A); ctx.quadraticCurveTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + k * (n < 3 ? 1 : 2.4 + j) + Math.sin(t * .7 + n) * 2, ...B); } else { ctx.moveTo(...A); ctx.bezierCurveTo(A[0] + k * .3, A[1] + k * 2, A[0] + k * (.2 + j * .3) + Math.sin(t * .9 + j + n) * 4, A[1] + k * 4, A[0] + k * (.9 + j * .5), hz + cy * k); }
    }); ctx.stroke();
  }
  // The fence runs straight away from us at x = 13, so passing it swings it across the whole picture. Its posts are
  // concrete with an arm for the top strands; between 6.4 and 11 m the wire is cut.
  const FENCE = [3.4, 4.8, 6.4, 8.7, 11, 16.4, 19.2, 22.4, 26.4, 31, 37, 45, 56].map((z, i) => ({ z, lean: i === 3 ? .5 : (hash(i) - .5) * .07 }));
  function fencePost(C, i) {
    const { ctx, w, hz, U, cx, cy, cz, t } = C; if (cx > 34) return; const F = FENCE[i], P = (z, u, v, l) => { const k = U / (z - cz); return [w / 2 + (13 + u * Math.cos(l) + v * Math.sin(l) - cx) * k, hz + (cy - v * Math.cos(l) + u * Math.sin(l)) * k]; };
    const k = U / (F.z - cz), nx = FENCE[i + 1], cut = i === 2 || i === 3 || i === 4, hs = [.35, .8, 1.25, 1.7, 2.15];
    ctx.strokeStyle = '#35302a'; ctx.lineWidth = Math.max(.8, 6 / F.z * 1.5);
    if (nx && !cut) { ctx.beginPath(); hs.concat(2.75).forEach((v, j) => { const u = j === 5 ? .5 : 0, A = P(F.z, u, v, F.lean), B = P(nx.z, u, v, nx.lean); ctx.moveTo(...A); ctx.quadraticCurveTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + k * .08, ...B); for (let b = 1; b < 8; b++) { const f = b / 8, q = [mix(A[0], B[0], f), mix(A[1], B[1], f) + k * .08 * 2 * f * (1 - f)], s = U / mix(F.z, nx.z, f) * .045; ctx.moveTo(q[0] - s, q[1] - s); ctx.lineTo(q[0] + s, q[1] + s); ctx.moveTo(q[0] + s, q[1] - s); ctx.lineTo(q[0] - s, q[1] + s); } }); ctx.stroke(); }
    if (cut) { ctx.beginPath(); hs.forEach((v, j) => { const A = P(F.z, 0, v, F.lean), s = j % 2 ? 1 : -1; ctx.moveTo(...A); ctx.bezierCurveTo(A[0] + s * k * .3, A[1] - k * .1, A[0] + s * k * (.5 + j * .06) + Math.sin(t + j) * 2, A[1] + k * .3, A[0] + s * k * .24, A[1] + k * (.35 + j * .1)); }); ctx.stroke(); }
    const post = [P(F.z, -.09, -.1, F.lean), P(F.z, -.07, 2.3, F.lean), P(F.z, .46, 2.86, F.lean), P(F.z, .54, 2.76, F.lean), P(F.z, .09, 2.2, F.lean), P(F.z, .1, -.1, F.lean)], f = Math.min(.6, F.z / 60);
    ctx.fillStyle = rgba(mixc([132, 130, 116], MIST, f)); poly(ctx, post); ctx.fill(); ctx.fillStyle = rgba(mixc([66, 64, 54], MIST, f)); poly(ctx, [P(F.z, .03, -.1, F.lean), P(F.z, .03, 2.22, F.lean), P(F.z, .09, 2.2, F.lean), P(F.z, .1, -.1, F.lean)]); ctx.fill();
    if (i === 5) { ctx.fillStyle = '#8b5b3a'; poly(ctx, [P(F.z, -.55, 1.9, .06), P(F.z, .5, 1.9, .06), P(F.z, .5, 1.25, .06), P(F.z, -.55, 1.25, .06)]); ctx.fill(); ctx.strokeStyle = '#4a2f20'; ctx.lineWidth = 2; ctx.stroke(); } // a warning plate, rusted blank
  }
  const smoke = (C) => { const { ctx } = C, k = C.U / (23 - C.cz), x = C.w / 2 + (7.2 - C.cx) * k, y = C.hz - (4.6 - C.cy) * k; if (x < -300) return; for (let i = 0; i < 8; i++) { const f = (C.t * .05 + i / 8) % 1, s = k * (.6 + f * 3); ctx.globalAlpha = .6 * Math.sin(Math.min(1, f * 1.3 + .1) * Math.PI); ctx.drawImage(PUFF, x - f * k * 3.4 - s / 2 + Math.sin(i * 5 + C.t * .3) * 4, y - f * k * 2.4 - s / 2, s, s); } ctx.globalAlpha = 1; };
  const keeper = (C) => { const k = C.U / (22 - C.cz), x = C.w / 2 + (9.4 - C.cx) * k, y = C.hz + C.cy * k; if (x < -60) return; human(C.ctx, x, y, 1.75 * k, { color: '#221d18', coat: .8, dir: 1 }); glow(C.ctx, x + k * .2, y - k * .7, k * .9, [255, 214, 140], .6); };
  function side(C) { // the river side of the station, seen on the way there
    if (C.cx > 39 || C.cz > 34) return; quad(C, [[39, -.6, 36], [39, 13.7, 36], [39, 13.7, 56], [39, -2.2, 56]], '#5d6458');
    for (let i = 0; i < 4; i++) { const z = 38 + i * 4.4; quad(C, [[39, 2.8, z], [39, 8.2, z], [39, 8.2, z + 2], [39, 2.8, z + 2]], '#23291f'); quad(C, [[39, 10.4, z], [39, 12.4, z], [39, 12.4, z + 2], [39, 10.4, z + 2]], '#2c3329'); }
  }
  function door(C) { // what shows through the open doorway
    const { ctx } = C, k = C.U / (36 - C.cz), x = C.w / 2 + (48 - C.cx) * k, y = C.hz + C.cy * k; ctx.save(); ctx.beginPath(); ctx.rect(x - 1.85 * k, y - 7.1 * k, 3.7 * k, 7.2 * k); ctx.clip(); ctx.fillStyle = '#10140f'; ctx.fillRect(0, 0, C.w, C.h);
    const a = seg(C.cz, 3, 16); if (a > 0) { hall(C); ctx.fillStyle = `rgba(8,11,8,${(1 - a * mix(.55, 1, seg(C.cz, 14, 33))).toFixed(3)})`; ctx.fillRect(x - 1.85 * k, y - 7.1 * k, 3.7 * k, 7.2 * k); } ctx.restore();
  }
  function snowcaps(C) { if (C.snow <= 0) return; const { ctx } = C, k = C.U / (36 - C.cz), x = C.w / 2 + (48 - C.cx) * k, y = C.hz + C.cy * k; ctx.globalAlpha = C.snow; ctx.fillStyle = '#e9edeb'; [[-7.2, 11, 14.65, .4], [-9, 18, 9.9, .28], [-2.7, 5.4, 7.75, .3], [-22.6, 14.4, 7.55, .3]].forEach(([a, b, v, c]) => ctx.fillRect(x + a * k, y - v * k, b * k, c * k)); ctx.globalAlpha = 1; }
  const mist = (z, a, drift) => (C) => { // a bank of mist lying at one distance
    const { ctx, w, U, t } = C, k = U / Math.max(2, z - C.cz), y = C.hz + C.cy * k, m = a * C.mist; if (m <= 0) return; fog(ctx, w, y - k * .5, k * 2.2, MIST, Math.min(.9, m * .6));
    for (let i = 0; i < 4; i++) { const s = k * (5 + hash(i + z) * 4), span = w + s * 2, x = (((hash(i * 3 + z) * span + t * drift * k - C.cx * k * .9) % span) + span) % span - s; ctx.globalAlpha = Math.min(1, m); ctx.drawImage(PUFF, x - s, y - s * .42, s * 2, s * .55); } ctx.globalAlpha = 1;
  };
  let ITEMS;
  const items = () => {
    const L = ROWS.map((R) => [R.z, (C) => grassRow(C, R)]);
    PROPS.forEach((P) => L.push([P[2], P[0] === 'station' ? (C) => { side(C); door(C); drawProp(C, P); snowcaps(C); } : P[0] === 'weir' ? (C) => { drawProp(C, P); falls(C); } : (C) => drawProp(C, P)]));
    FENCE.forEach((F, i) => L.push([F.z, (C) => fencePost(C, i)]));
    L.push([15.65, rails], [PZ, poles], [22.9, smoke], [22, keeper], [12.1, (C) => { crew(C, 77); crew(C, 78); }], [6.02, (C) => { slate(C, 77); slate(C, 78); }], [70, mist(70, .9, .5)], [46, mist(46, .55, .4)], [25, mist(25, .5, .3)]);
    return L.sort((a, b) => b[0] - a[0]);
  };
  function outside(C) {
    const { ctx, w, h, hz, t } = C;
    sky(ctx, w, hz + 2, [[0, '#8f9d98'], [.45, '#b9c3b8'], [1, '#d8dccb']], 0, hz);
    for (let i = 0; i < 5; i++) { const s = h * (.4 + hash(i) * .4), x = ((hash(i + 20) + t * .0016 * (1 + hash(i)) - C.cx * .0025) % 1.5 + 1.5) % 1.5 * w * 1.1 - s; ctx.globalAlpha = .55; ctx.drawImage(PUFF, x, hz * (hash(i + 31) * .7), s * 2, s * .32); } ctx.globalAlpha = 1;
    ground(C); C.items.forEach(([z, f]) => { if (z > C.cz + .8) f(C); });
  }
  // the brown: hue from one colour, light and shade from the picture; it drains away from the right-hand side first
  function brown(C) {
    const l = 1 - smooth(seg(C.p, .19, .37)), r = 1 - smooth(seg(C.p, .125, .29)); if (l <= 0) return; const { ctx, w, h } = C, g = ctx.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, `rgba(114,88,60,${mix(l, r, smooth(i / 4)).toFixed(3)})`); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(74,50,26,${(.2 * l).toFixed(3)})`; ctx.fillRect(0, 0, w, h);
  }
  // the ruined footage: stains, tide marks and cracks in the emulsion, between the perforated edges of the film
  function ruin(C, a) {
    if (a <= 0) return; const { ctx, w, h, st } = C, e = Math.min(w, h) * .085;
    ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${(.75 * a).toFixed(3)})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(58,66,44,${(.4 * a).toFixed(3)})`; ctx.fillRect(0, 0, w, h);
    const stain = (name, seed, n) => layer(st, name, w, h, (g) => {
      const r = rng(seed), R = Math.max(w, h);
      for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = R * (.05 + r() * .16), pts = Array.from({ length: 40 }, (_, j) => { const an = j / 40 * TAU, q = s * (.55 + .7 * noise1(i * 11 + 20 + 1.8 * Math.cos(an)) * (.6 + .8 * noise1(i * 7 + 60 + 1.8 * Math.sin(an)))); return [x + Math.cos(an) * q, y + Math.sin(an) * q * 1.3]; }), dk = r() > .42; g.fillStyle = dk ? `rgba(24,30,18,${.16 + r() * .24})` : `rgba(196,196,150,${.1 + r() * .16})`; poly(g, pts); g.fill(); g.strokeStyle = dk ? 'rgba(206,204,160,.35)' : 'rgba(40,40,24,.4)'; g.lineWidth = 1 + r() * 2; g.stroke(); }
      for (let i = 0; i < n * 2; i++) { const x = r() * w, l = h * (.2 + r() * .7), y = r() * h * .5, sg = g.createLinearGradient(0, y, 0, y + l); sg.addColorStop(0, 'rgba(30,34,20,.5)'); sg.addColorStop(1, 'rgba(30,34,20,0)'); g.fillStyle = sg; g.fillRect(x, y, 1 + r() * 14, l); }
      g.strokeStyle = 'rgba(214,212,176,.3)'; g.lineWidth = 1; for (let i = 0; i < n * 5; i++) { let x = r() * w, y = r() * h, an = r() * TAU; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 12; j++) { an += (r() - .5) * 1.4; x += Math.cos(an) * R * .012; y += Math.sin(an) * R * .012; g.lineTo(x, y); } g.stroke(); }
    });
    ctx.globalAlpha = seg(a, 0, .5); ctx.drawImage(stain('stain1', 91, 16), 0, 0, w, h); ctx.globalAlpha = seg(a, .4, 1); ctx.drawImage(stain('stain2', 95, 15), 0, 0, w, h);
    ctx.globalAlpha = smooth(seg(a, .1, .6)); ctx.fillStyle = '#0b0b09'; ctx.fillRect(0, 0, e, h); ctx.fillRect(w - e, 0, e, h); ctx.fillStyle = '#c9c7ae'; const n = 9, sp = h / n, sl = (C.p * 40 % 1) * sp; for (let i = -1; i <= n; i++) [e * .28, w - e * .72].forEach((x) => { ctx.beginPath(); ctx.roundRect(x, i * sp + sl + sp * .25, e * .44, sp * .42, e * .08); ctx.fill(); }); ctx.globalAlpha = 1;
  }

  // ---------- indoors ----------
  // Every wall is a real polygon in metres, cut at the lens and projected, so the camera can walk and tilt. m = -1
  // builds the same hall upside down: that is what lies in the water.
  function lens(C, ctx, m, s = 1) {
    const { cx, cy, cz, pitch, U, w, hz } = C, co = Math.cos(pitch), si = Math.sin(pitch), N = .25;
    const V = (X, Y, Z) => { const dy = Y * m - cy, dz = Z - cz; return [X - cx, dy * co + dz * si, dz * co - dy * si]; };
    const S = (v) => [(w / 2 + v[0] * U / v[2]) * s, (hz - v[1] * U / v[2]) * s];
    const L = { V, S, P: (X, Y, Z) => { const v = V(X, Y, Z); return v[2] < N ? null : [...S(v), U / v[2] * s]; } };
    L.trace = (pts) => { // one polygon, clipped at the near plane
      const a = pts.map((p) => V(...p)), o = []; a.forEach((p, i) => { const q = a[(i + 1) % a.length]; if (p[2] >= N) o.push(p); if ((p[2] >= N) !== (q[2] >= N)) { const k = (N - p[2]) / (q[2] - p[2]); o.push([mix(p[0], q[0], k), mix(p[1], q[1], k), N]); } });
      o.forEach((v, i) => { const [x, y] = S(v); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); if (o.length) ctx.closePath();
    };
    L.fill = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); L.trace(pts); ctx.fill(); };
    L.seg = (a, b) => { const p = V(...a), q = V(...b); if (p[2] < N && q[2] < N) return; const cut = (u, v) => { const k = (N - u[2]) / (v[2] - u[2]); return [mix(u[0], v[0], k), mix(u[1], v[1], k), N]; }; ctx.moveTo(...S(p[2] < N ? cut(p, q) : p)); ctx.lineTo(...S(q[2] < N ? cut(q, p) : q)); };
    L.bill = (c, X, Z, W, H, B, y0 = 0) => { const a = L.P(X, y0 - B, Z), b = L.P(X, y0 + H, Z); if (!a || !b) return; ctx.save(); ctx.translate(a[0], a[1]); ctx.scale(a[2], (a[1] - b[1]) / (H + B)); ctx.drawImage(c, -W / 2, -(H + B), W, H + B); ctx.restore(); };
    return L;
  }
  const GEN = ['gen', 0, 0, 5.6, 4.4, .3, 9, generator], OUT = ['outb', 0, 0, 7, 9, .2, 16, birch(8.6, 88, .3)], SAP = ['sap', 0, 0, 2.6, 3.4, .1, 7, birch(3.2, 89)];
  const STAINS = (() => { const r = rng(58); return Array.from({ length: 64 }, () => ({ s: r() < .5 ? 0 : 1, z: 36.5 + r() * 21, w: .1 + r() * .7, y: 12 - r() * 2, l: 3 + r() * 8, wet: r() > .5, v: .4 + r() })); })();
  function shell(C, ctx, m, s) {
    const L = lens(C, ctx, m, s), { x0, x1, z0, z1, top } = HALL, { t } = C;
    ctx.fillStyle = '#12160f'; ctx.fillRect(0, 0, C.w * s, C.h * s);
    // far wall, with a tall window that has lost its glass; birches stand right outside it
    const far = L.P(48, 0, z1), up = L.P(48, top, z1), fg = ctx.createLinearGradient(0, up ? up[1] : 0, 0, far ? far[1] : 1); fg.addColorStop(0, '#353a30'); fg.addColorStop(.6, '#62695a'); fg.addColorStop(1, '#3e4a36'); L.fill([[x0, 0, z1], [x1, 0, z1], [x1, top, z1], [x0, top, z1]], fg);
    [[45.2, 50.8, 2, 9.6]].forEach(([a, b, c, d]) => {
      ctx.save(); ctx.beginPath(); L.trace([[a, c, z1], [b, c, z1], [b, d, z1], [a, d, z1]]); ctx.clip(); L.fill([[a, c, z1], [b, c, z1], [b, d, z1], [a, d, z1]], '#dbe3d2'); L.bill(prop(C.st, C.U, OUT), 46.4, 61, 7, 9, .2); L.bill(prop(C.st, C.U, OUT), 50.2, 63, 8, 10, .2); L.fill([[a, c, z1], [b, c, z1], [b, c + 1.6, z1], [a, c + 1.6, z1]], 'rgba(92,118,58,.6)'); ctx.restore();
      ctx.strokeStyle = '#2a261d'; ctx.lineWidth = (far ? far[2] : 1) * .1; ctx.beginPath(); for (let i = 0; i <= 5; i++) if (i !== 2) L.seg([mix(a, b, i / 5), c, z1], [mix(a, b, i / 5), i === 3 ? 6.5 : d, z1]); for (let j = 0; j <= 6; j++) L.seg([a, mix(c, d, j / 6), z1], [j === 2 || j === 3 ? 47.6 : b, mix(c, d, j / 6), z1]); ctx.stroke();
    });
    // side walls: the left has windows, the right takes their light
    const wall = (x, near, farC) => { const a = L.P(x, 4, Math.max(z0, C.cz + 5)), b = L.P(x, 4, z1); if (!a || !b) return near; const g = ctx.createLinearGradient(a[0], 0, b[0], 0); g.addColorStop(0, near); g.addColorStop(1, farC); return g; };
    L.fill([[x0, 0, z0], [x0, 0, z1], [x0, top, z1], [x0, top, z0]], wall(x0, '#23281f', '#4d5446')); L.fill([[x1, 0, z0], [x1, 0, z1], [x1, top, z1], [x1, top, z0]], wall(x1, '#2f352a', '#6a7160'));
    ctx.strokeStyle = 'rgba(14,18,12,.3)'; ctx.lineWidth = 1; ctx.beginPath(); for (let y = 1; y < top; y += .8) { L.seg([x0, y, z0], [x0, y, z1]); L.seg([x1, y, z0], [x1, y, z1]); L.seg([x0, y, z1], [45.2, y, z1]); L.seg([50.8, y, z1], [x1, y, z1]); } ctx.stroke(); // board marks
    STAINS.forEach((q) => { const x = q.s ? x1 : x0; L.fill([[x, q.y, q.z], [x, q.y, q.z + q.w], [x, q.y - q.l, q.z + q.w * .6], [x, q.y - q.l * .9, q.z + q.w * .3]], q.wet ? 'rgba(12,18,10,.32)' : 'rgba(86,108,54,.26)'); });
    for (let i = 0; i < 4; i++) { const z = 38.6 + i * 5;
      L.fill([[x0, 3, z], [x0, 9, z], [x0, 9, z + 2.6], [x0, 3, z + 2.6]], '#c3cfbe'); L.fill([[x0, 3, z], [x0, 4.6, z], [x0, 5.4, z + 1.3], [x0, 4.4, z + 2.6], [x0, 3, z + 2.6]], '#7f9460'); ctx.strokeStyle = '#25261c'; ctx.lineWidth = 2 * s; ctx.beginPath(); for (let j = 0; j <= 3; j++) L.seg([x0, 3, z + j * .867], [x0, 9, z + j * .867]); for (let j = 0; j <= 6; j++) L.seg([x0, 3 + j, z], [x0, 3 + j, z + 2.6]); ctx.stroke();
      L.fill([[x1, .6, z + .8], [x1, 6.4, z + .4], [x1, 6.4, z + 2.8], [x1, .6, z + 3.4]], 'rgba(196,206,176,.13)');
      [[x0, .5], [x1, -.5]].forEach(([x, e]) => { L.fill([[x, 0, z - 1.7], [x + e, 0, z - 1.7], [x + e, top, z - 1.7], [x, top, z - 1.7]], '#4a5143'); L.fill([[x + e, 0, z - 1.7], [x + e, 0, z - .8], [x + e, top, z - .8], [x + e, top, z - 1.7]], '#2d3328'); }); }
    // water running down the walls: bright beads sliding along fixed lines
    ctx.lineWidth = Math.max(1, 1.6 * s); ctx.strokeStyle = `rgba(206,220,206,${(.2 + .4 * C.rain).toFixed(3)})`; ctx.beginPath(); STAINS.forEach((q, i) => { if (!q.wet) return; const x = (q.s ? x1 : x0) + (q.s ? -.03 : .03); for (let j = 0; j < 3; j++) { const f = (t * .13 * q.v + hash(i + j * 40)) % 1, y = 11.8 * (1 - f); L.seg([x, y, q.z + q.w * .4 + Math.sin(y * 2 + i) * .05], [x, Math.max(0, y - .9), q.z + q.w * .4 + Math.sin(y * 2 - 1.8 + i) * .05]); } }); ctx.stroke();
    // roof: slab, the hole, the sky in it, beams across
    L.fill([[x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1]], '#262b22'); L.fill(HOLE.map(([x, z]) => [48 + (x - 48) * 1.1, top, 48 + (z - 48) * 1.1]), '#59604f'); L.fill(HOLE.map(([x, z]) => [x, top, z]), '#d5ddcf');
    [40.4, 44.4, 48.2, 52, 55.8].forEach((z, i) => { const parts = i === 2 ? [[x0, 45.4], [51.2, x1]] : [[x0, x1]]; parts.forEach(([a, b]) => { L.fill([[a, top - .9, z], [b, top - .9, z], [b, top - .9, z + .55], [a, top - .9, z + .55]], '#1d2119'); L.fill([[a, top - .9, z], [b, top - .9, z], [b, top, z], [a, top, z]], '#4b5244'); }); });
    ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = Math.max(1, 1.6 * s); ctx.beginPath(); HOLE.forEach(([x, z], i) => { const e = 48 - x; for (let j = 0; j < 2; j++) { const xx = x + (hash(i + j * 9) - .5), b = .4 + hash(i * 3 + j) * 1.1; L.seg([xx, top, z], [xx + Math.sign(e) * .3, top - b * .6, z]); L.seg([xx + Math.sign(e) * .3, top - b * .6, z], [xx + Math.sign(e) * .2, top - b * 1.4, z]); } }); L.seg([45.4, 11.5, 48.4], [46.6, 10.7, 48.4]); L.seg([51.2, 11.4, 48.4], [50.2, 10.4, 48.4]); ctx.stroke();
    // on the floor: the generator, the slab that came down, and a birch growing where it fell
    L.bill(prop(C.st, C.U, GEN), 43.8, 54, 5.6, 4.4, .3);
    L.fill([[50.6, -.1, 50.6], [54.4, 1.7, 51.6], [54.6, 1.45, 51.4], [51, -.1, 50.2]], '#30362a'); L.fill([[50.6, -.1, 50.6], [54.4, 1.7, 51.6], [53.4, 1.9, 54], [50, -.1, 53]], '#6d7462'); L.bill(prop(C.st, C.U, SAP), 52.6, 50.4, 2.6, 3.4, .1);
    return L;
  }
  // Ordinary things, painted from above, in metres; they lie on the tiles under a hand's depth of water.
  const THINGS = [
    ['spanner', 47.5, 45.5, .5, .5, (g) => { g.rotate(.5); g.strokeStyle = '#6f6a5c'; g.lineWidth = .05; line(g, [[-.14, 0], [.14, 0]]); g.fillStyle = '#7d7767'; [-.17, .17].forEach((x) => { g.beginPath(); g.arc(x, 0, .055, 0, TAU); g.fill(); }); g.fillStyle = '#28302a'; g.fillRect(-.24, -.022, .07, .044); g.fillRect(.17, -.022, .07, .044); g.strokeStyle = 'rgba(220,216,190,.5)'; g.lineWidth = .01; line(g, [[-.13, -.014], [.13, -.014]]); }],
    ['mug', 48.3, 45.35, .4, -.3, (g) => { g.strokeStyle = '#d8d8c8'; g.lineWidth = .022; g.beginPath(); g.ellipse(.0, .085, .045, .05, 0, 0, TAU); g.stroke(); g.fillStyle = '#d5d7c9'; g.beginPath(); g.roundRect(-.08, -.07, .17, .14, .02); g.fill(); g.fillStyle = 'rgba(40,50,44,.35)'; g.fillRect(-.08, .02, .17, .05); g.fillStyle = '#26302c'; g.beginPath(); g.ellipse(-.08, 0, .026, .07, 0, 0, TAU); g.fill(); g.strokeStyle = '#2f4a66'; g.lineWidth = .012; g.stroke(); g.fillStyle = '#4a3626'; g.beginPath(); g.arc(.04, -.03, .014, 0, TAU); g.arc(.06, .04, .009, 0, TAU); g.fill(); }],
    ['wheel', 49.35, 46.75, .66, .2, (g) => { g.strokeStyle = '#8a4530'; g.lineWidth = .045; g.beginPath(); g.arc(0, 0, .24, 0, TAU); g.stroke(); g.lineWidth = .035; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; line(g, [[0, 0], [Math.cos(a) * .24, Math.sin(a) * .24]]); } g.fillStyle = '#5b3324'; g.beginPath(); g.arc(0, 0, .055, 0, TAU); g.fill(); g.strokeStyle = 'rgba(236,190,150,.45)'; g.lineWidth = .01; g.beginPath(); g.arc(0, 0, .25, 3, 5); g.stroke(); }],
    ['glasses', 49.05, 45.1, .34, .35, (g) => { g.strokeStyle = '#2a211a'; g.lineWidth = .011; [-.042, .042].forEach((x) => { g.fillStyle = 'rgba(216,230,222,.4)'; g.beginPath(); g.ellipse(x, 0, .032, .027, 0, 0, TAU); g.fill(); g.stroke(); }); line(g, [[-.012, -.006], [.012, -.006]]); g.beginPath(); g.moveTo(.074, -.01); g.quadraticCurveTo(.1, .07, .05, .11); g.moveTo(-.074, -.01); g.quadraticCurveTo(-.11, .05, -.09, .12); g.stroke(); }],
    ['bulb', 49.62, 45.45, .3, 1.1, (g) => { g.fillStyle = 'rgba(214,226,214,.55)'; g.beginPath(); g.arc(-.03, 0, .046, 0, TAU); g.fill(); poly(g, [[0, -.035], [.05, -.018], [.05, .018], [0, .035]]); g.fill(); g.strokeStyle = 'rgba(244,248,240,.9)'; g.lineWidth = .006; g.beginPath(); g.arc(-.03, 0, .046, 0, TAU); g.stroke(); g.beginPath(); g.arc(-.035, -.005, .03, 3.4, 4.6); g.stroke(); g.fillStyle = '#8d7c50'; g.fillRect(.045, -.02, .045, .04); g.strokeStyle = '#3a3424'; line(g, [[.03, -.008], [-.02, -.014], [-.02, .014], [.03, .008]]); }],
    ['gauge', 50.2, 45.25, .4, -.4, (g) => { g.fillStyle = '#7d6a3e'; g.fillRect(-.03, .1, .06, .07); g.beginPath(); g.arc(0, 0, .12, 0, TAU); g.fill(); g.fillStyle = '#dcdcc8'; g.beginPath(); g.arc(0, 0, .1, 0, TAU); g.fill(); g.strokeStyle = '#2a2a22'; g.lineWidth = .006; for (let i = 0; i < 13; i++) { const a = 2.4 + i / 12 * 4.6; line(g, [[Math.cos(a) * .078, Math.sin(a) * .078], [Math.cos(a) * .094, Math.sin(a) * .094]]); } g.lineWidth = .01; line(g, [[.02, -.015], [-.062, .045]]); }],
    ['tin', 51.0, 46.2, .8, .1, (g) => { g.strokeStyle = '#3b2f22'; g.lineWidth = .035; g.beginPath(); g.moveTo(.1, .1); g.bezierCurveTo(.36, .2, .38, -.1, .22, -.22); g.bezierCurveTo(.05, -.36, -.24, -.3, -.3, -.12); g.stroke(); g.strokeStyle = 'rgba(206,196,160,.75)'; g.lineWidth = .006; g.setLineDash([.008, .012]); g.stroke(); g.setLineDash([]); g.fillStyle = '#74786c'; g.beginPath(); g.arc(-.02, .04, .17, 0, TAU); g.fill(); g.strokeStyle = '#a9ad9e'; g.lineWidth = .012; g.stroke(); g.beginPath(); g.arc(-.02, .04, .13, 0, TAU); g.stroke(); g.fillStyle = 'rgba(120,70,40,.4)'; g.beginPath(); g.ellipse(.05, .09, .07, .04, .5, 0, TAU); g.fill(); }], // a film tin, with a loop of film
    ['boot', 47.1, 46.4, .6, .8, (g) => { g.fillStyle = '#2b241d'; g.beginPath(); g.moveTo(-.2, -.07); g.lineTo(.02, -.07); g.quadraticCurveTo(.2, -.05, .2, .05); g.quadraticCurveTo(.16, .1, 0, .08); g.lineTo(-.2, .09); g.closePath(); g.fill(); g.fillStyle = '#12100d'; g.beginPath(); g.ellipse(-.2, .01, .03, .08, 0, 0, TAU); g.fill(); g.strokeStyle = '#8b8068'; g.lineWidth = .01; for (let i = 0; i < 4; i++) line(g, [[-.06 + i * .04, -.05], [-.03 + i * .04, .03]]); }],
    ['insul', 50.9, 45.15, .4, .6, (g) => { [.1, .085, .06].forEach((q, i) => { g.fillStyle = i % 2 ? '#a9b1a4' : '#dde0d4'; g.beginPath(); g.ellipse(-.06 + i * .055, 0, .03, q, 0, 0, TAU); g.fill(); }); g.strokeStyle = '#5a4030'; g.lineWidth = .025; line(g, [[.08, 0], [.17, 0], [.17, .06]]); }],
    ['key', 49.75, 44.95, .3, 2.2, (g) => { g.strokeStyle = '#a08a4e'; g.lineWidth = .013; g.beginPath(); g.arc(-.06, 0, .026, 0, TAU); g.stroke(); line(g, [[-.034, 0], [.07, 0]]); g.lineWidth = .02; line(g, [[.05, 0], [.05, .025]]); line(g, [[.066, 0], [.066, .02]]); }],
    ['book', 48.3, 46.4, .66, -.2, (g) => { g.fillStyle = '#4b3a2a'; g.fillRect(-.25, -.17, .5, .34); g.fillStyle = '#c4bd9f'; g.beginPath(); g.moveTo(0, -.15); g.quadraticCurveTo(-.12, -.19, -.23, -.15); g.lineTo(-.23, .15); g.quadraticCurveTo(-.12, .11, 0, .15); g.quadraticCurveTo(.12, .11, .23, .15); g.lineTo(.23, -.15); g.quadraticCurveTo(.12, -.19, 0, -.15); g.fill(); g.strokeStyle = 'rgba(70,60,44,.5)'; g.lineWidth = .006; for (let i = 0; i < 9; i++) { line(g, [[-.2, -.12 + i * .028], [-.03, -.12 + i * .028]]); line(g, [[.03, -.12 + i * .028], [.2, -.12 + i * .028]]); } g.lineWidth = .01; line(g, [[0, -.15], [0, .15]]); }],
  ];
  const LEAF = Array.from({ length: 46 }, (_, i) => ({ x: 44 + hash(i) * 9.5, z: 44.4 + hash(i + 50) * 5, a: hash(i + 9) * 6, s: .03 + hash(i + 4) * .035, c: ['#8f8a3e', '#6f7a34', '#8a5e30', '#a39a55'][i & 3] }));
  function water(C) {
    const { ctx, w, h, t, U, st } = C, L = lens(C, ctx, 1), D = -.13, { x0, x1, z0, z1 } = HALL;
    const hor = L.P(48, 0, z1); if (!hor) return; const yT = hor[1];
    ctx.save(); ctx.beginPath(); L.trace([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]]); ctx.clip();
    const g = ctx.createLinearGradient(0, yT, 0, h); g.addColorStop(0, '#39452f'); g.addColorStop(.4, '#4f5c41'); g.addColorStop(1, '#6d7756'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // tiles: each near one its own shade, a few of them gone
    const near = C.cy < 2.2, T = .4, zn = C.cz + .5; ctx.globalAlpha = near ? seg(2.3 - C.cy, .1, .7) : 0;
    if (near) for (let z = Math.floor(zn / T); z * T < zn + 5.4; z++) { const Z = z * T, hw = (Z - C.cz + 1.2) * w / U * .56; for (let x = Math.floor((C.cx - hw) / T); x * T < C.cx + hw; x++) { const r = hash(x * 3.7 + z * 11.3), r2 = hash(x * 9.1 + z * 2.3), X = x * T; const c = r > .93 ? [44, 42, 30] : mixc([112, 118, 84], (x + z) & 1 ? [196, 192, 150] : [138, 146, 112], .4 + r2 * .6); L.fill([[X, D, Z], [X + T * .97, D, Z], [X + T * .97, D, Z + T * .97], [X, D, Z + T * .97]], rgba(c, .85)); } } ctx.globalAlpha = 1;
    if (!near || C.cy > 1.6) { ctx.strokeStyle = 'rgba(24,32,20,.4)'; ctx.lineWidth = 1; ctx.beginPath(); for (let x = x0; x <= x1; x += .8) L.seg([x, D, Math.max(z0, C.cz + .4)], [x, D, C.cz + 10]); for (let z = 0; z < 12; z++) { const Z = Math.ceil(C.cz / .8) * .8 + z * .8; L.seg([x0, D, Z], [x1, D, Z]); } ctx.stroke(); }
    const flat = (X, Z, rot, fn, size = 1) => { const o = L.P(X, D, Z), a = L.P(X + .1, D, Z), b = L.P(X, D, Z - .1); if (!o || !a || !b || o[0] < -200 || o[0] > w + 200 || o[2] < 60 * U / 900) return; const wv = Math.sin(t * 1.1 + X * 5 + Z * 3) * .008; ctx.save(); ctx.transform((a[0] - o[0]) * 10, (a[1] - o[1]) * 10, (b[0] - o[0]) * 10, (b[1] - o[1]) * 10, o[0], o[1]); ctx.translate(wv, wv * .6); ctx.rotate(rot); ctx.scale(size, size); fn(); ctx.restore(); };
    if (C.cy < 2.2) {
      for (let i = 0; i < 26; i++) flat(44.5 + hash(i + 3) * 9, 44.6 + hash(i + 70) * 4, hash(i) * 6, () => { ctx.globalAlpha = .5; ctx.drawImage(SILT, -.5, -.3, 1 + hash(i), .6 + hash(i + 5) * .5); }); ctx.globalAlpha = 1;
      LEAF.forEach((q) => flat(q.x, q.z, q.a, () => { ctx.fillStyle = 'rgba(16,20,10,.35)'; ctx.beginPath(); ctx.ellipse(.012, .014, q.s, q.s * .6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = q.c; ctx.beginPath(); ctx.moveTo(-q.s, 0); ctx.quadraticCurveTo(0, -q.s * .9, q.s * 1.1, 0); ctx.quadraticCurveTo(0, q.s * .9, -q.s, 0); ctx.fill(); }));
      THINGS.forEach(([name, X, Z, S, rot, paint]) => { const c = (st.L[`t-${name}`] ||= (() => { const q = canvas(300, 300), g2 = q.getContext('2d'); g2.scale(300 / S, 300 / S); g2.translate(S / 2, S / 2); g2.lineCap = 'round'; paint(g2); return q; })()); flat(X, Z, rot, () => { ctx.globalAlpha = .55; ctx.drawImage(SHADE, -S * .4 + .03, -S * .36 + .04, S * .85, S * .8); ctx.globalAlpha = 1; ctx.drawImage(c, -S / 2, -S / 2, S, S); }, 1.55); }); // a little over life size: from this low the eye forgives it, and they read
    }
    const mg = ctx.createLinearGradient(0, yT, 0, h); mg.addColorStop(0, 'rgba(20,30,20,.85)'); mg.addColorStop(.45, 'rgba(26,40,26,.34)'); mg.addColorStop(1, 'rgba(40,58,36,.04)'); ctx.fillStyle = mg; ctx.fillRect(0, yT, w, h - yT);
    // the hall upside down in the surface, laid on in thin strips that slide a little: the water is never still
    const s = .5, rw = Math.ceil(w * s), rh = Math.ceil(h * s); if (!st.L.mir) { st.L.mir = canvas(rw, rh); st.L.mirg = st.L.mir.getContext('2d'); } st.L.mirg.setTransform(1, 0, 0, 1, 0, 0); shell(C, st.L.mirg, -1, s);
    const n = 64, sh = Math.max(1, (h - yT) / n), low = 1 - seg(C.cy, 1, 2.3);
    for (let i = 0; i < n; i++) { const f = i / n, y = yT + i * sh, dx = Math.sin(t * 1.5 + i * .9) * (1 + f * 7) * (.35 + C.rain * .5) + Math.sin(t * .8 - i * .37) * f * 5; ctx.globalAlpha = mix(.86, mix(.6, .1, low), Math.pow(f, .55)); const y0 = Math.round(y * st.dpr) / st.dpr, hh = Math.round((y + sh) * st.dpr) / st.dpr - y0; if (hh > 0 && y0 < h) ctx.drawImage(st.L.mir, 0, y0 * s, rw, hh * s, dx, y0, w, hh); } // edges on whole pixels, or the strips show as lines
    ctx.globalAlpha = 1;
    // slow light on the surface
    ctx.fillStyle = 'rgba(226,236,220,.16)'; for (let i = 0; i < 46; i++) { const X = 42 + hash(i + 200) * 12, Z = C.cz + 1 + hash(i + 300) ** 2 * 11, q = L.P(X + Math.sin(t * .2 + i) * .3, 0, Z); if (q) ctx.fillRect(q[0], q[1], q[2] * (.1 + hash(i) * .35) * (.6 + .4 * Math.sin(t * .9 + i)), Math.max(1, q[2] * .006)); }
    if (C.rain > 0 || C.drip > 0) { // where the drops land; when the rain is over, only a few still fall from the edge
      const N = Math.round(mix(5, 64, C.rain)); ctx.lineWidth = 1.2;
      for (let i = 0; i < N; i++) { const c = t * .8 + hash(i + 400), f = c % 1, e = Math.floor(c) * 7 + i * 3, X = 44 + hash(e) * 8.4, Z = 43.8 + hash(e + .7) * 8.6; [0, .18].forEach((o) => { const g2 = f - o; if (g2 <= 0) return; const q = L.P(X, 0, Z), q2 = L.P(X, 0, Z - .1); if (!q || !q2) return; const rr = g2 * .42 * q[2], fl = Math.min(1, Math.abs(q2[1] - q[1]) * 10 / q[2]); ctx.strokeStyle = `rgba(230,240,228,${(.62 * (1 - f)).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(q[0], q[1], rr, rr * fl, 0, 0, TAU); ctx.stroke(); }); }
    }
    ctx.restore();
  }
  const SILT = sprite([[0, 'rgba(34,40,22,.8)'], [.5, 'rgba(34,40,22,.35)'], [1, 'rgba(34,40,22,0)']]), SHADE = sprite([[0, 'rgba(12,16,8,.9)'], [.55, 'rgba(12,16,8,.5)'], [1, 'rgba(12,16,8,0)']]);
  function hall(C) {
    const { ctx, w, h, t } = C, L = shell(C, ctx, 1, 1); water(C);
    // daylight coming down through the hole, and the rain in it
    ctx.globalCompositeOperation = 'lighter'; const shaft = 1 - C.pitch * 2;
    [[44.4, 52, 44.2, 51.6, .13], [46, 50.6, 45, 50, .1]].forEach(([a, b, a2, b2, o]) => { const T = L.P(48, 12, 48), B = L.P(48, 0, 48); if (!T || !B) return; const g = ctx.createLinearGradient(0, Math.max(-h, T[1]), 0, B[1]); g.addColorStop(0, `rgba(206,222,198,${(o * 1.6 * shaft).toFixed(3)})`); g.addColorStop(1, `rgba(206,222,198,${(o * .25 * shaft).toFixed(3)})`); L.fill([[a, 12, 48], [b, 12, 48], [b2, 0, 48], [a2, 0, 48]], g); });
    ctx.globalCompositeOperation = 'source-over';
    if (C.rain > 0) {
      ctx.strokeStyle = `rgba(226,236,224,${(.62 * C.rain).toFixed(3)})`; ctx.lineWidth = 1.3; ctx.beginPath();
      for (let i = 0; i < 190; i++) { const X = 44.2 + hash(i) * 8, Z = 43.8 + hash(i + 90) * 8.4, y = 12 * (1 - (t * (.75 + hash(i + 7) * .3) + hash(i + 33)) % 1); L.seg([X, y, Z], [X, Math.max(0, y - .55), Z]); } ctx.stroke();
    }
    for (let i = 0; i < 3; i++) { const s = h * (.35 + hash(i) * .3); ctx.globalAlpha = .28 * (1 - C.pitch * 2.4); ctx.drawImage(PUFF, ((hash(i + 6) + t * .004) % 1.3 - .2) * w - s / 2, h * (.2 + hash(i + 2) * .2) - C.pitch * h * .9, s * 1.8, s * .5); } ctx.globalAlpha = 1;
  }

  SCENES.zone = {
    len: 1000,
    rest: .53,
    init(el, st) {
      st.L = {}; GRASS ||= sheet(false); SNOW ||= sheet(true); ITEMS ||= items();
      st.k = kit(el, {
        label: 'A railway through brown mud, then through a gap in a barbed-wire fence into green: rails lost in tall grass, a rusted excavator and turbine wheel, a river with a weir and an abandoned concrete power station. A small film crew waits in the rain; the picture spoils, snow comes and goes, and a crew stands there again. Then the camera enters the flooded hall, where rain falls through the roof onto clear water with ordinary things lying under it.',
        kicker: 'Stalker · one take · brown, then green',
        beats: [
          [.008, .1, 'Stalker begins in brown: one colour, like an old photograph.'],
          [.115, .215, 'A guide leads two men into the Zone, a fenced-off country where something once happened.'],
          [.27, .4, 'Inside the Zone the film turns to colour. Nothing has been touched for years, and the grass has taken it back.'],
          [.43, .525, 'The Zone is a real place: disused power stations on the Jägala river in Estonia, near Tallinn.'],
          [.54, .625, 'The film was shot twice. The first year’s footage came back from the laboratory ruined…'],
          [.65, .72, '…and in 1978 he began again.'],
          [.81, .9, 'Water is everywhere in it: lying over floors, running down walls, falling indoors.'],
          [.915, .995, 'The whole film has 142 shots. Most of them move this slowly.'],
        ],
      });
    },
    frame(p, t, el, st) {
      const { w, h, dpr } = st.k.size(), { ctx } = st.k, key = `${w}|${h}|${dpr}`; if (st.key !== key) { st.key = key; st.dpr = dpr; st.L = {}; }
      const [cx, cy, cz, pitch] = spline(CAM, c01(p)), slim = w < h, U = Math.min(h, w * 1.35);
      const inside = cz > 35.2;
      const C = { ctx, w, h, st, p, t, U, cy, cz, pitch, items: ITEMS, M: ctx.getTransform(), hz: h * (slim ? .42 : .45) };
      C.cx = cx + (slim ? 1.9 * smooth(seg(p, .42, .52)) * (1 - smooth(seg(p, .72, .8))) : 0); // on a phone, stand where river, door and crew all fit
      const ru = smooth(seg(p, .565, .605)) * (1 - smooth(seg(p, .618, .632)));
      C.snow = seg(p, .598, .604) * (1 - smooth(seg(p, .642, .662)));
      C.c77 = 1 - seg(p, .6, .606); C.c78 = smooth(seg(p, .656, .668));
      C.rain = p < .7 ? seg(p, .465, .495) * (1 - seg(p, .598, .606)) : seg(p, .785, .81) * (1 - smooth(seg(p, .925, .955))); C.drip = 1;
      C.mist = .75 + .7 * smooth(seg(p, .17, .24)) * (1 - smooth(seg(p, .3, .38))) + 1.1 * Math.exp(-(((p - .655) / .013) ** 2)) + .25 * seg(p, .4, .5);
      const next = [...PROPS, GEN, OUT, SAP].find((P) => !st.L[P[0]]); if (next) prop(st, U, next); // paint what is still to come, one thing a frame, so nothing stalls when it arrives
      if (inside) hall(C); else {
        outside(C);
        if (C.rain > 0) flecks(ctx, w, h, { n: 240, seed: 31, color: 'rgba(226,234,226,.5)', size: 1, fall: 2.2, drift: -.12, len: h * .04, t, alpha: C.rain });
        if (C.snow > 0) flecks(ctx, w, h, { n: 260, seed: 12, color: '#f6f8f6', size: 3, fall: .09, drift: .03, t, alpha: C.snow });
        if (C.snow > 0) { ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${(.86 * C.snow).toFixed(3)})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(214,222,224,${(.2 * C.snow).toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
        brown(C); ruin(C, ru);
      }
      ctx.drawImage(layer(st, 'edge', w, h, (g) => { const v = g.createRadialGradient(w / 2, h * .46, Math.min(w, h) * .45, w / 2, h * .46, Math.hypot(w, h) * .58); v.addColorStop(0, 'rgba(12,14,10,0)'); v.addColorStop(1, 'rgba(12,14,10,.6)'); g.fillStyle = v; g.fillRect(0, 0, w, h); }), 0, 0, w, h);
      const gr = .3 * (1 - seg(p, .2, .36)) + ru * .3; if (gr > 0) grain(ctx, w, h, t, gr); // grain belongs to the brown and to the ruined film; a full-screen pattern is not cheap
      const end = seg(p, .988, 1) * .6; if (end > 0) { ctx.fillStyle = `rgba(7,9,6,${end})`; ctx.fillRect(0, 0, w, h); }
      if (cross(st, 'r1', p, .475)) shower(); if (cross(st, 'r2', p, .795)) shower();
      st.k.beat(p);
    },
  };

  // ---------- sound ----------
  function shower() { // the rain arriving: soft bursts, thickening
    if (!Sound.live()) return; const t0 = Sound.ctx.currentTime;
    for (let i = 0; i < 26; i++) Sound.burst(Sound.master, 'bandpass', 700 + hash(i) * 700, .7, .12 + hash(i + 4) * .25, .012 + .02 * hash(i + 8), t0 + Math.sqrt(hash(i + 12)) * 4);
  }
  // An empty hall: a low room tone, and single drops with their echo. Each drop holds one pitch, from an open fifth.
  Sound.beds.zone = function (c) {
    return this.bed(1, (k) => {
      const [, , v] = k.noise('lowpass', 190, .4, .08); k.lfo(v.gain, .05, .02); k.noise('bandpass', 900, .5, .005);
      const drop = () => { const f = [440, 660, 880][Math.random() * 3 | 0], g = .02 + Math.random() * .025; [0, .19, .41].forEach((o, i) => this.blip(k.out, f, f, .11, g / (1 + i * 2), 'sine', c.currentTime + .02 + o)); };
      k.every(1300, () => { if (Math.random() > .4) drop(); }); k.every(2900, () => { if (Math.random() > .5) drop(); });
    });
  };
}
