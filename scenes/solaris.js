// Solaris: Earth, the ocean, Earth. An original picture about the film, made of real or free things. It does not
// redraw the film's shots: no station, no characters, no plot.
//
//   0–.19    a stream seen from inside it; the eye rises through the surface to a pond, a plank footbridge and a
//            far roof; rain comes and stops; the eye goes under again and the weeds turn into streaks of light
//   .18–.35  the elevated motorways of Tokyo in 1971, at night, from the air: red lights away, white lights towards us
//   .33–.39  the camera climbs; the roads go dark and the same lights become the stars
//   .36–.58  the planet of Lem's novel: from orbit, then low over the thick coloured sea; islands begin to form
//   .56–.77  the fog turns to snow: a winter picture after Bruegel's Hunters in the Snow (1565), detail by detail
//   .75–.87  things lift off the surface of the pond and hang; the snow melts into beads; then weight comes back
//   .86–1    what fell lies under the water; the eye rises to the same pond at evening
//
// Every part has its own world: the pond is laid out in screen heights, the city in metres (x right, y up, z away),
// the sea in texture units, the winter picture in the pixels of one large painted canvas (PW × PH). frame() at the
// bottom decides which parts are drawn; where two overlap, something of the first becomes the second.
'use strict'; // keeps the functions below inside this block; without it they leak into the page and can clash
{
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // A finished layer as a plain bitmap. Left as a canvas, the browser may replay its thousands of strokes every
  // time it is drawn: the evening pond cost 50 ms a frame that way, and 4 ms this way.
  const bake = (c) => { const o = new OffscreenCanvas(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.getImageData(0, 0, 1, 1); return o.transferToImageBitmap(); };
  const many = (n, seed, f) => { const r = rng(seed); return Array.from({ length: n }, (_, i) => f(r, i)); };
  const lin = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };

  // A full-width vertical gradient as thin flat bands, opaque. A real gradient fill over the whole screen costs about
  // 5 ms a frame; this looks the same for a fraction of it. stops = [[0…1, [r, g, b]], …] between y0 and y1.
  const wash = (ctx, w, y0, y1, stops, from = y0, to = y1) => {
    const a = Math.max(0, from), n = Math.max(2, Math.ceil((to - a) / 5)), d = (to - a) / n;
    for (let i = 0; i < n; i++) { ctx.fillStyle = rgba(keyv(stops.map(([o, c]) => [o, ...c]), (a + (i + .5) * d - y0) / (y1 - y0))); ctx.fillRect(0, a + i * d, w, d + 1); }
  };

  const RED = bake(sprite([[0, 'rgba(255,214,190,1)'], [.1, 'rgba(255,78,48,.95)'], [.3, 'rgba(220,30,20,.3)'], [1, 'rgba(180,10,10,0)']]));
  const WHITE = bake(sprite([[0, 'rgba(255,255,246,1)'], [.12, 'rgba(255,244,214,.95)'], [.32, 'rgba(240,214,160,.28)'], [1, 'rgba(230,200,140,0)']]));
  const LAMP = bake(sprite([[0, 'rgba(236,250,226,1)'], [.07, 'rgba(196,226,190,.8)'], [.25, 'rgba(130,180,150,.2)'], [1, 'rgba(110,160,140,0)']]));
  const PUFF = bake(sprite([[0, 'rgba(255,255,255,.5)'], [.45, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']]));
  const FIRE = bake(sprite([[0, 'rgba(255,226,150,1)'], [.2, 'rgba(240,150,60,.7)'], [1, 'rgba(200,80,30,0)']]));

  // A bare tree, grown once from a seed, as segments [x0, y0, x1, y1, width, depth] in units of its own height.
  const bare = (seed, spread = .5) => {
    const out = [], r = rng(seed);
    (function grow(x, y, a, len, wd, d) {
      const x1 = x + Math.sin(a) * len, y1 = y - Math.cos(a) * len;
      out.push([x, y, x1, y1, wd, d]);
      if (d > 7 || len < .012) return;
      if (d < 4) grow(x1, y1, a + (r() - .5) * .16, len * (.7 + r() * .1), wd * .72, d + 1);
      const n = 2;
      for (let i = 0; i < n; i++) grow(x1, y1, a + (i ? 1 : -1) * (spread * (.7 + r() * .6)), len * (.5 + r() * .2), wd * .5, d + 1);
    })(0, 0, (r() - .5) * .06, .27, .03, 0);
    return out;
  };
  const drawTree = (g, segs, x, y, H, col, lean = 0) => {
    g.strokeStyle = col; g.lineCap = 'round';
    segs.forEach(([a, b, c, d, wd]) => { g.lineWidth = Math.max(.7, wd * H); g.beginPath(); g.moveTo(x + (a - b * lean) * H, y + b * H); g.lineTo(x + (c - d * lean) * H, y + d * H); g.stroke(); });
  };

  // ------------------------------------------------------------------ the pond
  // The far bank, painted once by day and once at evening: forest in three depths, a meadow, a roof among the trees.
  // Its horizon is at .42 h, the edge of the water at .52 h. It is also drawn upside down as the reflection.
  function paintBank(w, h, dpr, eve) {
    const H = Math.ceil(h * .54), c = canvas(w * dpr, H * dpr), g = c.getContext('2d');
    g.scale(dpr, dpr);
    const C = (day, ev) => rgba(mixc(day, ev, eve)), hz = h * .42;
    g.fillStyle = lin(g, 0, 0, 0, hz, [[0, C([126, 138, 134], [38, 48, 58])], [.6, C([172, 180, 168], [104, 104, 98])], [1, C([198, 202, 182], [186, 152, 104])]]);
    g.fillRect(0, 0, w, H);
    const r = rng(31), S1 = Math.max(w, h * .9);
    // Leafy trees are heaps of small dabs, lighter on the side of the light (upper left).
    const leafy = (x, y, T, dark, light, a) => {
      g.strokeStyle = rgba(dark, a); g.lineWidth = T * .035; g.beginPath(); g.moveTo(x, y); g.lineTo(x + T * .02, y - T * .6); g.stroke();
      const lobes = Array.from({ length: 9 }, () => [x + (r() - .5) * T * .5, y - T * (.36 + r() * .52), T * (.1 + r() * .12)]);
      lobes.forEach(([lx, ly, lr]) => { for (let i = 0; i < 70; i++) { const q = r() * TAU, d = Math.sqrt(r()) * lr, dx = Math.cos(q) * d, dy = Math.sin(q) * d * .8; g.fillStyle = rgba(mixc(dark, light, c01(.35 - (dx + dy * 1.4) / lr * .45 + (r() - .5) * .3)), a); const s = T * (.012 + r() * .02); g.beginPath(); g.ellipse(lx + dx, ly + dy, s * 1.5, s, r() * 3, 0, TAU); g.fill(); } });
    };
    const mist = [mixc([184, 192, 176], [142, 126, 100], eve), mixc([146, 158, 136], [92, 90, 78], eve), mixc([84, 100, 66], [42, 48, 38], eve)];
    const lit = [mixc([194, 202, 184], [160, 140, 108], eve), mixc([172, 182, 150], [120, 110, 86], eve), mixc([146, 156, 98], [92, 84, 52], eve)];
    ridge(g, w, hz + 4, hz, h * .13, 5, 2, rgba(mist[0]));
    for (let x = -.05 * S1; x < w + 40; x += S1 * .042) leafy(x + r() * 18, hz + 3, h * (.12 + r() * .1), mist[0], lit[0], 1);
    fog(g, w, hz, h * .07, mixc([208, 212, 196], [184, 158, 116], eve), .6);
    for (let x = 0; x < w + 60; x += S1 * .075) { const u = x / w; if (u > .6 && u < .76) continue; leafy(x + r() * 26, hz + h * .014, h * (.15 + r() * .13), mist[1], lit[1], 1); }
    fog(g, w, hz + h * .01, h * .05, mixc([206, 210, 192], [178, 152, 112], eve), .5);
    // the meadow
    g.fillStyle = lin(g, 0, hz, 0, H, [[0, C([150, 160, 112], [98, 90, 62])], [1, C([84, 100, 52], [38, 42, 26])]]);
    g.beginPath(); g.moveTo(0, hz + h * .012); for (let x = 0; x <= w; x += 8) g.lineTo(x, hz + h * (.012 - .014 * noise1(x / S1 * 6))); g.lineTo(w, H); g.lineTo(0, H); g.fill();
    // the house: long and low, boards gone grey, a steep shingled roof, on the rise at right
    const hx = w * .68, hy = hz + h * .03, u = h * .1;
    g.fillStyle = C([74, 66, 52], [34, 30, 26]); g.fillRect(hx - u, hy - u * .5, u * 1.9, u * .52);
    g.strokeStyle = 'rgba(20,18,12,.35)'; g.lineWidth = 1; for (let i = 0; i < 22; i++) { g.beginPath(); g.moveTo(hx - u + i * u * .087, hy - u * .5); g.lineTo(hx - u + i * u * .087, hy); g.stroke(); }
    g.fillStyle = C([88, 80, 68], [44, 40, 36]); poly(g, [[hx - u * 1.12, hy - u * .46], [hx - u * .74, hy - u * 1.04], [hx + u * .7, hy - u * 1.04], [hx + u * 1.04, hy - u * .46]]); g.fill();
    g.strokeStyle = 'rgba(20,20,14,.22)'; for (let i = 1; i < 6; i++) { const q = i / 6; g.beginPath(); g.moveTo(hx - u * mix(.74, 1.12, q), hy - u * mix(1.04, .46, q)); g.lineTo(hx + u * mix(.7, 1.04, q), hy - u * mix(1.04, .46, q)); g.stroke(); }
    g.fillStyle = C([96, 66, 50], [46, 34, 28]); g.fillRect(hx + u * .2, hy - u * 1.26, u * .16, u * .32);
    [-.72, -.3, .42].forEach((q) => { g.fillStyle = eve ? 'rgb(240,186,96)' : 'rgb(44,46,40)'; g.fillRect(hx + q * u, hy - u * .36, u * .18, u * .2); g.strokeStyle = C([170, 164, 140], [70, 56, 38]); g.strokeRect(hx + q * u, hy - u * .36, u * .18, u * .2); });
    if (eve) glow(g, hx - u * .2, hy - u * .26, u * 1.5, [240, 180, 90], .3);
    // a rail fence down to the water, and the big trees that frame the view
    g.strokeStyle = C([70, 66, 50], [30, 28, 22]); g.lineWidth = Math.max(1, h * .002);
    for (let i = 0; i < 14; i++) { const q = i / 13, x = mix(hx - u * 1.3, w * .4, q), y = mix(hy, hz + h * .075, q), s = h * mix(.018, .032, q); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - s); g.stroke(); if (i) { const q0 = (i - 1) / 13, s0 = h * mix(.018, .032, q0); g.beginPath(); g.moveTo(mix(hx - u * 1.3, w * .4, q0), mix(hy, hz + h * .075, q0) - s0 * .75); g.lineTo(x, y - s * .75); g.stroke(); } }
    [[.02, .4], [.13, .33], [.87, .32], [.97, .42], [1.06, .4]].forEach(([q, T]) => leafy(w * q, hz + h * .07, h * T, mist[2], lit[2], 1));
    for (let i = 0; i < 2600; i++) { const y = hz + h * (.02 + r() * .095), d = (y - hz) / h / .115, x = r() * w, l = h * (.004 + d * .017); g.strokeStyle = rgba(mixc(mist[2], lit[2], r()), .55); g.lineWidth = .7 + d; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .4) * l * .6, y - l); g.stroke(); }
    g.fillStyle = C([44, 44, 28], [18, 18, 14]); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= w; x += 7) g.lineTo(x, h * (.5325 - .012 * noise1(x / S1 * 30))); g.lineTo(w, H); g.fill();
    return c;
  }

  const rings = many(54, 71, (r) => ({ x: r(), z: Math.pow(r(), .8), ph: r(), v: .5 + r() * .5 }));
  const reeds = many(150, 72, (r) => ({ x: r(), l: .5 + r() * .8, k: .6 + r(), c: r(), head: r() > .78 })).sort((a, b) => a.l - b.l);

  // The air above the water. hz is where the horizon is on screen, yb the near edge of the water (the line the eye
  // rises through), rain 0…1, eve 0 day … 1 evening.
  function pond(ctx, st, w, h, hz, yb, rain, eve, t, walk) {
    const top = hz - h * .42, bank = eve ? st.bankEve : st.bankDay, open = c01((yb - hz) / (h * .5)), wy = hz + h * .116 * Math.max(.18, open);
    if (yb < -5) return;
    // The flat land folds up as the eye comes down to the surface: only the part under the horizon is squeezed.
    const cut = bank.height * .42 / .54, dpr = bank.width / w;
    if (top > 0) { ctx.fillStyle = eve ? 'rgb(38,48,58)' : 'rgb(126,138,134)'; ctx.fillRect(0, 0, w, top + 1); }
    ctx.drawImage(bank, 0, 0, bank.width, cut, 0, top, w, h * .42);
    // the water: the same bank upside down, broken into strips that slide with the ripples
    const deep = yb - wy;
    if (deep > 0) {
      ctx.fillStyle = eve ? 'rgb(48,50,46)' : 'rgb(112,122,104)'; ctx.fillRect(0, wy, w, deep);
      const n = 46;
      for (let i = 0; i < n; i++) {
        const q0 = (i / n) ** 1.4, q1 = ((i + 1) / n) ** 1.4, y0 = wy + q0 * deep, sh = (q1 - q0) * deep + 1;
        const sy = bank.height * (1 - q1 * .97), s = bank.height * (q1 - q0) * .97, amp = h * (.0015 + q0 * .012) * (1 + rain * 1.4);
        const dx = Math.sin(i * 1.9 + t * 1.1) * amp + Math.sin(i * .73 - t * .7) * amp;
        ctx.save(); ctx.translate(0, y0 + sh); ctx.scale(1, -1); ctx.globalAlpha = .82 - q0 * .34;
        ctx.drawImage(bank, 0, Math.max(0, sy), bank.width, Math.max(1, s), dx - w * .02, 0, w * 1.04, sh); ctx.restore();
      }
      ctx.strokeStyle = eve ? 'rgba(214,176,116,.22)' : 'rgba(226,232,212,.28)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i < 44; i++) { const q = hash(i + 3) ** 1.5, y = wy + q * deep, x = ((hash(i * 7) + t * .006 * (.4 + q)) % 1) * w, l = w * (.02 + q * .07) * (.6 + .4 * Math.sin(t * .8 + i)); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y + 2 * q, x + l, y); }
      ctx.stroke();
    }
    ctx.drawImage(bank, 0, cut, bank.width, bank.height - cut, 0, hz, w, wy - hz + 2);
    // the plank footbridge, crossing at left; somebody small walks over it with the scroll
    const col = eve ? 'rgb(24,23,20)' : 'rgb(46,44,34)', by = wy + deep * .2, X = (q) => w * mix(-.05, .56, q), Y = (q) => by - h * .05 * open * (1 + .35 * Math.sin(q * Math.PI));
    if (open > .1) {
      ctx.strokeStyle = eve ? 'rgba(20,20,18,.5)' : 'rgba(40,42,30,.42)'; ctx.lineWidth = h * .009; ctx.beginPath();
      for (let i = 0; i <= 30; i++) { const q = i / 30, x = X(q) + Math.sin(i * 2 + t * 1.6) * 2, y = 2 * by - Y(q) + h * .012; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = h * .009; ctx.beginPath(); for (let i = 0; i <= 20; i++) ctx.lineTo(X(i / 20), Y(i / 20)); ctx.stroke();
      ctx.lineWidth = h * .0045; for (let i = 0; i < 9; i++) { const q = i / 8.2; ctx.beginPath(); ctx.moveTo(X(q), Y(q) - (i % 2 ? 0 : h * .05)); ctx.lineTo(X(q), by + h * .012); ctx.stroke(); }
      ctx.lineWidth = h * .003; ctx.beginPath(); for (let i = 0; i <= 20; i++) ctx.lineTo(X(i / 20), Y(i / 20) - h * .05); ctx.stroke();
      if (walk !== null) { human(ctx, X(walk), Y(walk) - h * .003, h * .12, { walk: walk * 13, color: eve ? 'rgb(18,18,18)' : 'rgb(38,38,34)', coat: .8 }); }
    }
    // mist on the water
    ctx.globalAlpha = eve ? .16 : .34;
    for (let i = 0; i < 9; i++) { const s = h * (.25 + hash(i) * .3), x = ((hash(i + 20) + t * .004) % 1.2 - .1) * w; ctx.drawImage(PUFF, x - s, wy - s * (.1 + hash(i + 9) * .4), s * 2, s * .5); }
    ctx.globalAlpha = 1;
    if (rain > .01 && deep > 0) {
      ctx.strokeStyle = 'rgba(232,238,224,.5)'; ctx.lineWidth = 1; ctx.beginPath();
      rings.forEach((g) => { const q = (g.ph + t * g.v) % 1, z = g.z ** 1.5, y = wy + z * deep, r = h * (.006 + z * .05) * q; if (hash(g.ph * 99) > rain || q > .85) return; const x = ((g.x + Math.floor(g.ph + t * g.v) * .37) % 1) * w; ctx.moveTo(x + r, y); ctx.ellipse(x, y, r, r * .3, 0, 0, TAU); ctx.moveTo(x, y); ctx.lineTo(x, y - h * .012 * (1 - q) * (.3 + z)); });
      ctx.stroke();
      ctx.fillStyle = `rgba(92,102,100,${.2 * rain})`; ctx.fillRect(0, 0, w, h);
      flecks(ctx, w, h, { n: 260, seed: 8, color: 'rgba(222,228,218,.42)', size: 1, fall: 2.3, drift: -.12, len: h * .045, t, alpha: rain });
    }
    // reeds between us and the water
    const base = yb + h * .02;
    if (open > .5) for (const b of reeds) {
      const side = b.x < .5 ? b.x * .5 : 1 - (1 - b.x) * .56, x = side * w, l = h * .26 * b.l * (1 - Math.abs(Math.min(side, 1 - side)) * 1.8) * open, s = Math.sin(t * .9 * b.k + b.x * 30) * .08 + .12 + rain * .06;
      ctx.strokeStyle = rgba(eve ? mixc([16, 18, 13], [48, 44, 28], b.c) : mixc([40, 50, 24], [116, 122, 62], b.c)); ctx.lineWidth = h * .0035;
      ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + s * l * .3, base - l * .6, x + s * l, base - l); ctx.stroke();
      if (b.head) { ctx.strokeStyle = eve ? 'rgb(34,26,18)' : 'rgb(84,60,34)'; ctx.lineWidth = h * .009; ctx.beginPath(); ctx.moveTo(x + s * l * .84, base - l * .88); ctx.lineTo(x + s * l, base - l); ctx.stroke(); }
    }
  }

  // ------------------------------------------------------------------ under the water
  const weeds = many(64, 41, (r, i) => ({ x: r() * 1.5 - .4, d: r(), l: .5 + r() * .7, ph: r() * 9, c: r(), red: i % 2, up: r() })).sort((a, b) => a.d - b.d);
  const stones = many(90, 42, (r) => ({ x: r(), y: r(), s: .3 + r(), c: r() })).sort((a, b) => a.y - b.y);
  // ys: the surface on screen. lit 0…1: how far the weeds have become streaks of light. eve darkens the water.
  // over 0…1: draw only the streaks, this strong, on top of the city.
  function under(ctx, w, h, ys, lit, eve, t, things, over = 0) {
    if (ys > h) return;
    const dk = Math.max(lit, eve * .45), off = Math.max(0, ys) * .5, bed = h * .86 + off;
    ctx.save(); ctx.beginPath(); ctx.moveTo(0, h + 2);
    for (let i = 0; i <= 40; i++) ctx.lineTo(w * i / 40, ys + Math.sin(i * .7 + t * 1.3) * h * .004 + Math.sin(i * .31 - t * .8) * h * .006);
    ctx.lineTo(w, h + 2); ctx.closePath(); ctx.clip();
    if (!over) wash(ctx, w, ys, h + off, [[0, mixc([152, 166, 118], [8, 10, 14], dk)], [.35, mixc([92, 112, 70], [6, 8, 12], dk)], [1, mixc([32, 44, 26], [3, 4, 7], dk)]], ys - 12, h + 2);
    if (dk < .95) {
      ctx.fillStyle = `rgba(226,234,180,${(.075 * (1 - dk)).toFixed(3)})`; // shafts of light, leaning with the sun
      for (let i = 0; i < 8; i++) { const x = w * (i / 7) + Math.sin(t * .3 + i * 2) * w * .02, a = w * (.02 + hash(i) * .05); poly(ctx, [[x, ys], [x + a, ys], [x + a * 2.4 - h * .22, h], [x - h * .34, h]]); ctx.fill(); }
      ctx.fillStyle = rgba(mixc([92, 84, 54], [8, 8, 8], dk)); ctx.beginPath(); ctx.moveTo(0, h); for (let i = 0; i <= 30; i++) ctx.lineTo(w * i / 30, bed - h * .03 * noise1(i * .6)); ctx.lineTo(w, h + 2); ctx.fill();
      stones.forEach((s) => { const y = bed + s.y * h * .15, r = h * (.008 + s.y * .03) * s.s; if (y - r > h) return; ctx.fillStyle = rgba(mixc(mixc([66, 62, 44], [142, 130, 92], s.c), [8, 8, 9], dk)); ctx.beginPath(); ctx.ellipse(s.x * w, y, r * 1.5, r, 0, 0, TAU); ctx.fill(); ctx.fillStyle = `rgba(220,224,170,${.13 * (1 - dk)})`; ctx.beginPath(); ctx.ellipse(s.x * w - r * .3, y - r * .4, r * .8, r * .35, 0, 0, TAU); ctx.fill(); });
    }
    // Each weed is one tapering blade, rooted in the bed and combed to the right by the current. When the light
    // comes the blades leave the bed, straighten and stretch: these are the rivers of headlights of the next part.
    const N = 14, U = Math.max(w * .62, h * .6);
    if (lit > .02) ctx.globalCompositeOperation = lit > .5 ? 'lighter' : 'source-over';
    let laid = !things;
    for (const s of weeds) {
      if (!laid && s.d > .72) { laid = true; things(bed); }
      const near = .35 + s.d * .75, L = U * s.l * near * (1 + lit * 1.7), wd = h * (.006 + s.d * .013) * mix(1, .35, lit);
      let x = s.x * w, y = mix(bed + s.d * h * .1, h * (.2 + s.up * .75), lit), px = [], py = [], nx = [], ny = [];
      const st0 = L / N;
      for (let i = 0; i <= N; i++) {
        const q = i / N, a = mix(1.35 * (1 - q) ** 2.2 + .12 + Math.sin(t * .9 + s.ph - q * 4.5) * .3 * q + Math.sin(t * .37 + s.ph * 2) * .12, .16 * Math.sin(q * 3 + s.ph * .2) + (.5 - s.up) * .3, lit);
        px.push(x); py.push(y); nx.push(Math.sin(a)); ny.push(Math.cos(a)); x += Math.cos(a) * st0; y -= Math.sin(a) * st0;
      }
      const green = mixc(mixc([112, 132, 84], [58, 82, 26], s.d), [148, 146, 54], s.c * .5), glowc = s.red ? [255, 64, 40] : [255, 236, 196];
      ctx.fillStyle = rgba(mixc(mixc(green, [10, 14, 12], dk * (1 - lit) * .8), glowc, lit), mix(.62 + s.d * .36, .55, lit) * (over || 1));
      ctx.beginPath(); ctx.moveTo(px[0], py[0]);
      const W = (i) => wd * Math.sin(Math.PI * Math.min(1, .16 + i / N * .84)) ** .7;
      for (let i = 1; i <= N; i++) ctx.lineTo(px[i] + nx[i] * W(i), py[i] + ny[i] * W(i));
      for (let i = N; i > 0; i--) ctx.lineTo(px[i] - nx[i] * W(i), py[i] - ny[i] * W(i));
      ctx.fill();
      if (s.d > .5 && lit < .5) { ctx.strokeStyle = `rgba(206,214,130,${.3 * (1 - lit * 2) * (1 - dk)})`; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i <= N; i++) ctx.lineTo(px[i], py[i]); ctx.stroke(); }
    }
    ctx.globalCompositeOperation = 'source-over';
    // specks carried by the current
    if (lit < .9) { ctx.globalAlpha = .5 * (1 - lit); flecks(ctx, w, h, { n: 60, seed: 5, color: 'rgb(226,226,170)', size: 1.8, drift: .035, t }); ctx.globalAlpha = 1; }
    ctx.restore();
    if (ys > -20 && lit < .6) { // the skin of the water
      ctx.strokeStyle = `rgba(236,242,214,${.75 * (1 - eve * .5)})`; ctx.lineWidth = Math.max(1.5, h * .004); ctx.beginPath();
      for (let i = 0; i <= 40; i++) ctx.lineTo(w * i / 40, ys + Math.sin(i * .7 + t * 1.3) * h * .004 + Math.sin(i * .31 - t * .8) * h * .006); ctx.stroke();
      ctx.fillStyle = 'rgba(214,224,180,.16)'; ctx.fillRect(0, ys, w, h * .025);
    }
  }

  // ------------------------------------------------------------------ Tokyo, 1971
  // Roads are lists of points in metres, sampled every 12 m. half = half the width of the deck.
  const road = (half, n, f, o = {}) => ({ half, pts: Array.from({ length: n }, (_, i) => f(i)), ...o });
  const S2 = (z) => 46 * Math.sin(z / 175) + 16 * Math.sin(z / 71);
  const TUN = 900, ROADS = [
    road(9.5, 108, (i) => [S2(i * 12 - 216), 15, i * 12 - 216]),                                                             // the main line, towards the tunnel
    road(7.5, 76, (i) => [(i - 38) * 12, 27 + 3 * Math.sin(i / 9), 330 + 74 * Math.sin(i / 13)]),                // a flyover above it
    road(6.5, 84, (i) => { const q = i / 83; return [mix(150, S2(700) + 13, smooth(c01(q * 1.05))) + 46 * Math.sin(q * 5), mix(6, 15, smooth(q)), 20 + i * 8.3]; }), // a slip road climbing to join
    road(8, 98, (i) => [-118 - 26 * Math.sin(i / 11), 1, i * 13 - 234], { ground: true }),                              // the street below
    road(6.5, 76, (i) => [(i - 38) * 12, 21, 640 - 40 * Math.sin(i / 10)]),
  ];
  ROADS.forEach((R) => { R.nrm = R.pts.map((_, i) => { const a = R.pts[Math.max(0, i - 1)], b = R.pts[Math.min(R.pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); return [dz / l, -dx / l]; }); });
  const CARS = many(250, 51, (r, i) => { const k = [0, 0, 0, 1, 2, 3, 0, 1, 4][i % 9]; return { R: k, s: r(), v: (.009 + r() * .006) * (k ? 1.2 : 1), away: i % 2, lane: r() > .5 ? 1 : 0, w: r() }; }).sort((a, b) => a.away - b.away); // same sprite together: switching costs more than drawing
  const STARS = many(300, 52, (r) => ({ x: r(), y: r(), s: .3 + r() ** 3 * 1.5, warm: r() }));
  const near = (x, z, m) => ROADS.some((R) => R.pts.some(([a, , c], i) => i % 2 === 0 && Math.hypot(a - x, c - z) < R.half + m));
  const BLOCKS = (() => {
    const r = rng(53), out = [];
    for (let z = 40, gx = 29; z < 1250; z += gx * .93, gx = 29 + Math.max(0, z - 300) * .075) for (let x = -540; x <= 540; x += gx) {
      const X = x + (r() - .5) * 10, Z = z + (r() - .5) * 8, bw = (9 + r() * 14) * gx / 29, d = (9 + r() * 12) * gx / 29, ht = 6 + r() ** 2.4 * 27;
      if (near(X, Z, 17) || (Math.abs(X - S2(TUN)) < 130 && Z > TUN - 30 && Z < TUN + 130)) continue;
      const cols = Math.max(2, Math.floor(bw / 3)), rows = Math.max(1, Math.floor(ht / 3.6)), wins = [];
      for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) if (r() > .62) wins.push([(a + .3) / cols, (b + .3) / rows, r()]);
      out.push({ z: Z - d / 2, X, bw, d, ht, tone: r(), wins, sign: r() > .93 ? r() : 0, tank: r() > .7 });
    }
    return out;
  })();
  // city(k): the glide, 0…1. up: 0…1, the climb at the end, when only the lights stay and turn into stars.
  function city(ctx, w, h, k, up, t) {
    const [cx0, cy, cz, tilt] = spline([[0, 34, 62, -70, .3], [.3, -30, 54, 60, .27], [.6, 22, 70, 210, .3], [1, S2(TUN) * .7, 74, 420, .2]], k);
    const cx = w < h ? S2(cz + 190) + 14 : cx0, Y = cy + up * up * 420, a = tilt + up * .32, ca = Math.cos(a), sa = Math.sin(a), f = Math.max(h * .92, w * .5), my = h * .44;
    const P = (x, y, z) => { const dz = z - cz, dy = Y - y, zc = dz * ca + dy * sa; if (zc < 4) return null; const s = f / zc; return [w / 2 + (x - cx) * s, my + (dy * ca - dz * sa) * s, s, zc]; };
    const geo = 1 - seg(up, .1, .6), hz = my - f * Math.tan(a);
    const N0 = [7, 9, 17], cl = seg(up, 0, .45), low = mixc([66, 54, 48], N0, cl);
    wash(ctx, w, 0, Math.max(2, hz), [[0, N0], [.6, mixc([26, 29, 42], N0, cl)], [1, low]]);
    ctx.fillStyle = rgba(low); if (hz < h) ctx.fillRect(0, Math.max(0, hz), w, h);
    if (geo > 0) {
      ctx.globalAlpha = 1; wash(ctx, w, hz, h, [[0, low], [.1, mixc(N0, [40, 37, 41], geo)], [.3, mixc(N0, [17, 18, 24], geo)], [1, mixc(N0, [9, 10, 15], geo)]]); ctx.globalAlpha = geo;
      const items = [], lamps = [];
      BLOCKS.forEach((b) => { if (b.z > cz - 20 && Math.abs(b.X - cx) < (b.z - cz + 60) * w / f * .62 + 40) items.push([b.z, 0, b]); });
      ROADS.forEach((R, j) => { for (let i = 0, n; i < R.pts.length - 1; i += n) { n = i % 2 === 0 && i + 2 < R.pts.length && R.pts[i][2] - cz > 260 ? 2 : 1; const z = Math.max(R.pts[i][2], R.pts[i + n][2]); if (z > cz - 60) items.push([z - 4, 1, R, i, n]); } });
      items.push([TUN - 1, 2]);
      items.sort((p, q) => q[0] - p[0]);
      const quad = (A, B, Cc, D, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(Cc[0], Cc[1]); ctx.lineTo(D[0], D[1]); ctx.fill(); };
      const haze = (c, zc) => rgba(mixc(c, [44, 40, 42], c01((zc - 220) / 900)));
      for (const [, kind, b, i, n] of items) {
        if (kind === 0) {
          const x0 = b.X - b.bw / 2, x1 = b.X + b.bw / 2, z1 = b.z + b.d, A = P(x0, 0, b.z), B = P(x1, 0, b.z), Cc = P(x1, b.ht, b.z), D = P(x0, b.ht, b.z), E = P(x0, b.ht, z1), F = P(x1, b.ht, z1);
          if (!A || !D || !F || Math.max(B[0], F[0]) < -30 || Math.min(A[0], E[0]) > w + 30 || F[1] > h) continue;
          const c = mixc([25, 27, 34], [44, 42, 44], b.tone), zc = A[3];
          const s = b.X > cx ? [A, D, E, P(x0, 0, z1)] : [B, Cc, F, P(x1, 0, z1)];
          if (s[3] && zc < 520) quad(...s, haze(mixc(c, [6, 7, 10], .5), zc));
          quad(D, Cc, F, E, haze(mixc(c, [80, 80, 86], .22), zc)); quad(A, B, Cc, D, haze(c, zc));
          const W = B[0] - A[0], H = A[1] - D[1];
          if (W > 5) [['rgba(236,196,124,.78)', 1], ['rgba(176,204,190,.6)', 0]].forEach(([wc, warm]) => { ctx.fillStyle = wc; ctx.beginPath(); b.wins.forEach(([u, v, q]) => { if ((q > .4) == warm) ctx.rect(A[0] + u * W, D[1] + v * H, W * .09 + .6, H * .24 / Math.max(1, b.ht / 9) + .6); }); ctx.fill(); });
          if (b.tank && W > 16) { ctx.fillStyle = haze([34, 34, 40], zc); ctx.fillRect(D[0] + W * .5, D[1] - W * .2, W * .22, W * .17); }
          if (b.sign) { const q = b.sign > .5 ? [220, 70, 52] : [80, 170, 160]; ctx.fillStyle = rgba(q, .85); ctx.fillRect(D[0] + W * .1, D[1] - W * .22, W * .7, W * .16); if (b.sign <= .5) lamps.push([LAMP, D[0] + W * .45, D[1] - W * .14, W * .9]); }
        } else if (kind === 1) {
          const R = b, p0 = R.pts[i], p1 = R.pts[i + n], n0 = R.nrm[i], n1 = R.nrm[i + n], e = R.half;
          const L0 = P(p0[0] - n0[0] * e, p0[1], p0[2] - n0[1] * e), R0 = P(p0[0] + n0[0] * e, p0[1], p0[2] + n0[1] * e), L1 = P(p1[0] - n1[0] * e, p1[1], p1[2] - n1[1] * e), R1 = P(p1[0] + n1[0] * e, p1[1], p1[2] + n1[1] * e);
          if (!L0 || !R0 || !L1 || !R1 || Math.min(L0[1], L1[1], R0[1], R1[1]) > h + 60) continue;
          const zc = L0[3], s = L0[2];
          if (!R.ground) {
            if (i % 4 === 0 && s > .5) { const f0 = P(p0[0], 0, p0[2]); if (f0) { ctx.fillStyle = haze([30, 31, 36], zc); const m = P(p0[0], p0[1], p0[2]); ctx.fillRect(m[0] - 1.6 * s, m[1], 3.2 * s, f0[1] - m[1]); } }
            const d = 2.4 * s; // the concrete edge of the deck, on the side that faces us
            const lo = (A, B) => quad(A, B, [B[0], B[1] + d], [A[0], A[1] + d], haze([72, 71, 72], zc));
            if (L0[1] + L1[1] > R0[1] + R1[1]) lo(L0, L1); else lo(R0, R1);
            if (Math.abs(p1[2] - p0[2]) > Math.abs(p1[0] - p0[0])) lo(L0, R0);
          }
          quad(L0, R0, R1, L1, haze(R.ground ? [24, 26, 32] : [47, 48, 54], zc));
          ctx.strokeStyle = haze([120, 118, 112], zc); ctx.lineWidth = Math.max(.6, .5 * s); ctx.beginPath(); ctx.moveTo(L0[0], L0[1]); ctx.lineTo(L1[0], L1[1]); ctx.moveTo(R0[0], R0[1]); ctx.lineTo(R1[0], R1[1]); ctx.stroke();
          const M0 = P(p0[0], p0[1], p0[2]), M1 = P(p1[0], p1[1], p1[2]);
          ctx.strokeStyle = haze([150, 146, 130], zc); ctx.lineWidth = Math.max(.5, .3 * s); ctx.beginPath(); ctx.moveTo(M0[0], M0[1]); ctx.lineTo(M1[0], M1[1]); ctx.stroke();
          if (i % 4 === 2 && !R.ground && s > .8) { // lamp posts
            const g = P(p0[0] + n0[0] * e, p0[1] + 9, p0[2] + n0[1] * e); if (!g) continue;
            ctx.strokeStyle = haze([96, 98, 100], zc); ctx.lineWidth = Math.max(.6, .25 * s); ctx.beginPath(); ctx.moveTo(R0[0], R0[1]); ctx.lineTo(g[0], g[1]); ctx.lineTo(g[0] - 2.5 * s, g[1] - .4 * s); ctx.stroke();
            const q = 6.5 * s; if (g[0] > -q && g[0] < w + q) lamps.push([LAMP, g[0] - 2.5 * s, g[1], q]);
          }
        } else { // the wooded rise with the mouth of the tunnel: strip lights running away inside
          const x = S2(TUN), m = P(x, 15, TUN), g0 = P(x, 0, TUN); if (!m) continue; const s = m[2];
          ctx.fillStyle = haze([19, 24, 22], m[3] * .5); ctx.beginPath(); ctx.moveTo(m[0] - 125 * s, g0[1]);
          for (let q = 0; q <= 40; q++) { const u = q / 20 - 1; ctx.lineTo(m[0] + u * 125 * s, g0[1] - (1 - u * u) ** .6 * (44 + 7 * noise1(q * 1.7)) * s); } ctx.fill();
          ctx.fillStyle = haze([84, 82, 80], m[3] * .5); ctx.fillRect(m[0] - 17 * s, m[1] - 13 * s, 34 * s, 15 * s);
          const mw = 12 * s, mh = 9.5 * s, vy = m[1] - mh * .42;
          ctx.save(); ctx.beginPath(); ctx.moveTo(m[0] - mw, m[1]); ctx.lineTo(m[0] - mw, m[1] - mh * .55); ctx.quadraticCurveTo(m[0], m[1] - mh * 1.45, m[0] + mw, m[1] - mh * .55); ctx.lineTo(m[0] + mw, m[1]); ctx.closePath(); ctx.clip();
          ctx.fillStyle = 'rgb(116,104,72)'; ctx.fillRect(m[0] - mw, m[1] - mh * 1.5, mw * 2, mh * 1.6); ctx.fillStyle = 'rgb(58,54,46)'; poly(ctx, [[m[0] - mw, m[1]], [m[0], vy], [m[0] + mw, m[1]]]); ctx.fill();
          ctx.strokeStyle = 'rgb(255,246,206)'; [-.62, .62].forEach((u) => { for (let q = 0; q < 7; q++) { const e0 = 1 / (1 + q * .8), e1 = 1 / (1.42 + q * .8), Q = (e) => [m[0] + u * mw * e, vy - mh * .62 * e]; ctx.lineWidth = Math.max(.6, 1.1 * s * e0); ctx.beginPath(); ctx.moveTo(...Q(e0)); ctx.lineTo(...Q(e1)); ctx.stroke(); } });
          ctx.restore(); glow(ctx, m[0], m[1] - mh * .5, 30 * s, [236, 206, 136], .4);
        }
      }
      lamps.forEach(([im, x, y, q]) => ctx.drawImage(im, x - q, y - q, q * 2, q * 2));
    }
    // The cars. Driving is on the left: red tail lights go away on the left half, headlights come on the right.
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
    const at = (R, s) => { const u = c01(s) * (R.pts.length - 1), i = Math.min(R.pts.length - 2, Math.floor(u)), q = u - i, A = R.pts[i], B = R.pts[i + 1], n = R.nrm[i]; return [mix(A[0], B[0], q), mix(A[1], B[1], q), mix(A[2], B[2], q), n[0], n[1]]; };
    // rivers: one long soft line per carriageway
    if (geo > .02) ROADS.forEach((R) => [[-1, 'rgba(230,40,24,', .55], [1, 'rgba(250,216,160,', .5]].forEach(([sd, c, o]) => {
      let last = null;
      for (let i = 0; i < R.pts.length; i += R.pts[i][2] - cz > 260 ? 2 : 1) { const a = R.pts[i], n = R.nrm[i], q = P(a[0] + n[0] * sd * R.half * .5, a[1] + .7, a[2] + n[1] * sd * R.half * .5); if (q && last && q[0] > -200 && q[0] < w + 200 && q[1] < h + 200) { ctx.strokeStyle = `${c}${(o * geo * (.35 + .4 * c01(q[3] / 500))).toFixed(3)})`; ctx.lineWidth = Math.max(.7, 1.1 * q[2]); ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } last = q; }
    }));
    const fly = smooth(seg(up, .25, 1)), turned = [];
    CARS.forEach((c, i) => {
      const R = ROADS[c.R], s = (((c.s + (c.away ? 1 : -1) * t * c.v) % 1) + 1) % 1, a = at(R, s), sd = (c.away ? -1 : 1) * R.half * (c.lane ? .28 : .7);
      const q = P(a[0] + a[3] * sd, a[1] + .8, a[2] + a[4] * sd), star = STARS[i], spr = c.away ? RED : WHITE;
      if (up <= .25) {
        if (!q || q[0] < -60 || q[0] > w + 60 || q[1] > h + 60) return;
        const r = Math.max(1.8, (c.away ? 2 : 3) * q[2]), gap = .75 * q[2];
        if (gap > 2.2) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgb(12,12,15)'; ctx.beginPath(); ctx.ellipse(q[0], q[1] - gap * .7, gap * 1.35, gap * 1.1, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(spr, q[0] - gap - r, q[1] - r, r * 2, r * 2); ctx.drawImage(spr, q[0] + gap - r, q[1] - r, r * 2, r * 2); } else ctx.drawImage(spr, q[0] - r, q[1] - r, r * 2, r * 2);
        return;
      }
      const A = q || [w / 2, h * 1.1, 1], x = mix(A[0], star.x * w, fly), y = mix(A[1], star.y * h, fly), r = mix(Math.max(6, 3 * A[2]), 1.5 + star.s * 2.6, fly);
      ctx.drawImage(spr, x - r, y - r, r * 2, r * 2); if (c.away) turned.push([x, y, r]);
    });
    ctx.globalAlpha = fly * .8; turned.forEach(([x, y, r]) => ctx.drawImage(WHITE, x - r, y - r, r * 2, r * 2)); ctx.globalAlpha = 1; // red lights whiten into stars
    ctx.globalCompositeOperation = 'source-over';
  }

  // ------------------------------------------------------------------ the ocean
  // Two square textures that repeat: thick bands bent by noise. The second one is only the bright veins, so the two
  // can drift at different speeds and the surface seems to turn over from inside.
  const TX = 512;
  const lattice = many(64 * 64, 61, (r) => r());
  const pn = (x, y, P) => { const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy), m = (v) => ((v % P) + P) % P, at = (a, b) => lattice[m(a) + m(b) * 64]; return mix(mix(at(ix, iy), at(ix + 1, iy), fx), mix(at(ix, iy + 1), at(ix + 1, iy + 1), fx), fy); };
  function paintSea() {
    const A = canvas(TX, TX), B = canvas(TX, TX), ga = A.getContext('2d'), gb = B.getContext('2d'), a = ga.createImageData(TX, TX), b = gb.createImageData(TX, TX);
    const ramp = [[58, 54, 70], [104, 92, 112], [142, 132, 122], [186, 172, 118], [150, 146, 134], [92, 80, 104], [58, 54, 70]];
    for (let y = 0; y < TX; y++) for (let x = 0; x < TX; x++) {
      const u = x / TX * 4, v = y / TX * 4, q = pn(u, v, 4), r = pn(u * 2 + 7, v * 2 + 3, 8), wx = u + q * 2.6 + r * .7, wy = v + r * 1.5 + q * 1.3;
      const n = pn(wx, wy, 4) * .62 + pn(wx * 2, wy * 2, 8) * .27 + pn(wx * 6, wy * 6, 24) * .08 + pn(x / 8, y / 8, 64) * .03;
      const s = ((n * 11) % 6 + 6) % 6, i = Math.floor(s), c = mixc(ramp[i], ramp[i + 1], smooth(s - i)), l = .72 + q * .5, o = (y * TX + x) * 4;
      a.data[o] = c[0] * l; a.data[o + 1] = c[1] * l; a.data[o + 2] = c[2] * l; a.data[o + 3] = 255;
      const vein = Math.max(0, 1 - Math.abs(((n * 9 + r) % 1) - .5) * 9), gl = c01(vein) ** 1.6 * c01(q * 2 - .3);
      b.data[o] = 236; b.data[o + 1] = 222; b.data[o + 2] = 176; b.data[o + 3] = gl * 175;
    }
    ga.putImageData(a, 0, 0); gb.putImageData(b, 0, 0);
    return [A, B];
  }
  // One horizontal strip of a repeating texture: s = screen pixels per texel, (u, v) = the texel under (w/2, y).
  const strip = (ctx, pat, dpr, w, y, dh, s, sv, u, v) => { ctx.setTransform(dpr * s, 0, 0, dpr * sv, dpr * (w / 2 - u * s), dpr * (y - v * sv)); ctx.fillStyle = pat; ctx.fillRect(u - w / 2 / s, v, w / s, dh / sv); };

  // The sea is soft, so its strips are drawn small (SOFT device pixels per screen pixel) and stretched: a quarter of
  // the painting, and no visible difference.
  const SOFT = .7, soft = canvas(1, 1), sg = soft.getContext('2d');
  const small = (w, h) => { const a = Math.ceil(w * SOFT), b = Math.ceil(h * SOFT); if (soft.width !== a || soft.height !== b) { soft.width = a; soft.height = b; } sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalAlpha = 1; };

  const stars = (ctx, w, h, a, t) => { if (a <= 0) return; ctx.globalCompositeOperation = 'lighter'; STARS.forEach((s, i) => { const r = 1.5 + s.s * 2.6; ctx.globalAlpha = a * (.75 + .25 * Math.sin(t * .9 + i)); ctx.drawImage(WHITE, s.x * w - r, s.y * h - r, r * 2, r * 2); }); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };

  function planet(ctx, st, w, h, k, t) { // k 0 far … 1 filling the frame
    const m = Math.min(w, h * 1.1), e = k * k, R = m * mix(.36, 2.6, e), cx = w * mix(.6, .5, k), top = h * mix(1.02, .17, 1 - (1 - c01(k * 2.4)) ** 2), cy = top + R;
    ctx.save(); glow(ctx, cx, cy, R * 1.1, [170, 158, 176], .55);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
    const step = 3, y1 = Math.min(h, cy + R); small(w, h);
    [[st.seaA, 1, .6], [st.seaB, .8, 1.5]].forEach(([pat, al, sp]) => {
      sg.globalAlpha = al;
      for (let y = Math.max(0, top); y < y1; y += step) {
        const d = Math.max(-.999, Math.min(.999, (cy - y - step / 2) / R)), lat = Math.asin(d), half = Math.sqrt(1 - d * d) * R + 2, s = half / 330, sv = R * Math.sqrt(1 - d * d) / 330 + .02;
        strip(sg, pat, SOFT, w * 2, y, step + .6, s, sv, (w - cx) / s + 40 + k * 130 + t * sp, TX * 4 - lat * 330);
      }
    });
    ctx.drawImage(soft, 0, 0, w, h);
    // light from the upper left, night on the lower right, a thin bright edge of air
    const g = ctx.createRadialGradient(cx - R * .42, cy - R * .5, R * .1, cx - R * .2, cy - R * .25, R * 1.35);
    g.addColorStop(0, 'rgba(255,244,206,.2)'); g.addColorStop(.4, 'rgba(30,24,40,.05)'); g.addColorStop(.75, 'rgba(12,10,22,.6)'); g.addColorStop(1, 'rgba(5,6,12,.95)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const l = ctx.createRadialGradient(cx, cy, R * .93, cx, cy, R); l.addColorStop(0, 'rgba(226,212,190,0)'); l.addColorStop(1, 'rgba(236,224,206,.6)'); ctx.fillStyle = l; ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  const ISLES = many(9, 63, (r, i) => ({ x: (r() - .5) * 2.4, z: 1.75 + i * .5 + r() * .3, s: .75 + r() * .8, seed: r() * 90, at: r() * .45 })).sort((a, b) => b.z - a.z);
  function sea(ctx, st, w, h, k, t) { // k 0 … 1: the flight low over it
    const hz = h * mix(.27, .35, smooth(k)), F = h * .5, cam = k * 330 + t * 3; let step = 3; small(w, h);
    wash(ctx, w, 0, hz + 4, [[0, [118, 112, 122]], [.7, [176, 168, 154]], [1, [202, 194, 170]]]);
    [[st.seaA, 1, 0], [st.seaB, .9, 1]].forEach(([pat, al, b]) => {
      sg.globalAlpha = al;
      for (let y = hz + 2; y < h; y += step) {
        step = 2.5 + (y - hz) / h * 8; // finer towards the horizon, where one strip covers more sea
        const swell = Math.sin(y / h * 26 - t * .5) * .035 * ((y - hz) / h), z = F / (y - hz + step / 2 + swell * h) * 74, s = F / z, sv = (y - hz) ** 2 / (F * 74);
        strip(sg, pat, SOFT, w, y, step + .6, Math.max(.05, s), Math.max(.02, sv), 200 + k * 60 + t * (b ? 5 : 1.5) + Math.sin(z * .02 + t * .13) * 9, TX * 9 - (cam + z) % (TX * 4));
      }
    });
    ctx.drawImage(soft, 0, (hz + 2) * SOFT, w * SOFT, (h - hz - 2) * SOFT, 0, hz + 2, w, h - hz - 2);
    // long low swells catching the light
    for (let i = 0; i < 9; i++) { const q = ((i / 9 + t * .006 + k * .5) % 1), y = hz + (h - hz) * q * q * 1.1, a = Math.sin(q * Math.PI) * .22; fog(ctx, w, y, h * (.01 + q * .06), i % 2 ? [242, 228, 180] : [52, 44, 68], a); }
    // islands: they come up slowly out of the thick water, in the haze, wet and dark, with rings pushed out round them
    const wide = Math.max(w, h * .8);
    ISLES.forEach((o) => {
      const up = smooth(seg(k, .12 + o.at * .7, .5 + o.at * .7)); if (up <= 0) return;
      const z = o.z - k * .95, s = 1 / z, y = hz + (h - hz) * .62 * s, x = w * .5 + o.x * wide * .42 * s, W = wide * .2 * o.s * s, H = h * .15 * o.s * s * up;
      if (z < .6) return;
      const c = mixc([54, 48, 50], [176, 166, 148], c01((z - .8) / 5.6));
      for (let q = 1; q < 5; q++) { ctx.strokeStyle = `rgba(240,228,186,${(.32 * up / q).toFixed(3)})`; ctx.lineWidth = Math.max(1, h * .005 * s); ctx.beginPath(); ctx.ellipse(x, y + H * .05, W * (1 + q * .16 + .02 * Math.sin(t * .6 + q)), W * (.1 + q * .024), 0, 0, TAU); ctx.stroke(); }
      const shape = (sg, a) => { ctx.beginPath(); ctx.moveTo(x - W, y); for (let i = 0; i <= 36; i++) { const u = i / 18 - 1; ctx.lineTo(x + u * W, y - sg * H * (1 - u * u) ** .8 * (.35 + noise1(o.seed + i * .33) * .8 + noise1(o.seed + i * .9) * .25)); } ctx.closePath(); ctx.globalAlpha = a; ctx.fill(); ctx.globalAlpha = 1; };
      ctx.fillStyle = rgba(mixc(c, [40, 34, 48], .3)); shape(-.55, .42);
      ctx.fillStyle = lin(ctx, x - W * .4, y - H * 1.2, x + W * .3, y, [[0, rgba(mixc(c, [206, 190, 134], .5))], [.5, rgba(c)], [1, rgba(mixc(c, [26, 22, 30], .4))]]); shape(1, 1);
      ctx.strokeStyle = 'rgba(244,236,204,.6)'; ctx.lineWidth = Math.max(1, h * .003 * s); ctx.beginPath(); ctx.moveTo(x - W, y); ctx.quadraticCurveTo(x, y + W * .05, x + W, y); ctx.stroke();
    });
    fog(ctx, w, hz, h * .13, [206, 198, 176], .95);
    for (let i = 0; i < 12; i++) { const s = h * (.3 + hash(i + 40) * .5), x = ((hash(i + 50) + t * .008 * (.5 + hash(i)) + k * .3) % 1.4 - .2) * w; ctx.globalAlpha = .55; ctx.drawImage(PUFF, x - s, hz + h * (hash(i + 60) * .34 - .12) - s * .2, s * 2, s * .5); }
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ the winter picture
  // After Pieter Bruegel the Elder, The Hunters in the Snow (1565, public domain): three hunters and their dogs come
  // over a hill at left, a row of bare trees goes down with them, and a frozen valley opens under a green-grey sky.
  const PW = 2400, PH = 1700;
  const hill = (x) => 1010 + 250 * (x / 1000) ** 1.25 + 14 * Math.sin(x / 70) + (x > 1150 ? (x - 1150) ** 1.35 * .13 : 0);
  function hunter(g, x, y, H, c, o) {
    const j = Math.sin(o.walk * TAU), leg = (d, dark) => { const kx = d * H * .1 + H * .045, fx = d * H * .19, up = d < 0 ? H * .035 : 0; g.strokeStyle = dark; g.lineWidth = H * .075; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -H * .44); g.lineTo(kx, -H * .24); g.stroke(); g.lineWidth = H * .055; g.beginPath(); g.moveTo(kx, -H * .24); g.lineTo(fx, -H * .03 - up); g.lineTo(fx + H * .07, -H * .015 - up * .4); g.stroke(); };
    g.save(); g.translate(x, y); leg(-.45 - Math.abs(j) * .5, 'rgb(70,58,46)'); leg(.45 + Math.abs(j) * .5, 'rgb(92,76,58)');
    g.fillStyle = c; g.beginPath(); g.moveTo(-H * .06, -H * .83); g.quadraticCurveTo(-H * .17, -H * .7, -H * .12, -H * .5); g.lineTo(-H * .17, -H * .33); g.quadraticCurveTo(0, -H * .28, H * .15, -H * .35); g.lineTo(H * .1, -H * .5); g.quadraticCurveTo(H * .16, -H * .7, H * .1, -H * .82); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(H * .055, -H * .885, H * .062, H * .078, .3, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-H * .04, -H * .8); g.quadraticCurveTo(-H * .06, -H * .95, H * .04, -H * .97); g.lineTo(H * .13, -H * .8); g.fill();
    g.strokeStyle = c; g.lineWidth = H * .06; g.beginPath(); g.moveTo(H * .06, -H * .76); g.lineTo(H * .17, -H * .62); g.lineTo(H * .2, -H * .68); g.stroke(); g.restore();
    g.fillStyle = c; g.strokeStyle = c; g.lineCap = 'round';
    g.beginPath(); g.ellipse(x - H * .1, y - H * .66, H * .12, H * .17, .3, 0, TAU); g.fill();       // the bag on his back
    g.beginPath(); g.ellipse(x + H * .045, y - H * .955, H * .085, H * .034, .1, 0, TAU); g.fill();       // cap
    g.lineWidth = H * .028; g.beginPath(); g.moveTo(x - H * .52, y - H * (.98 + o.pole)); g.lineTo(x + H * .32, y - H * .55); g.stroke(); // the pike over his shoulder
    if (o.fox) { g.strokeStyle = 'rgb(134,78,42)'; g.lineWidth = H * .06; g.beginPath(); g.moveTo(x - H * .4, y - H * .98); g.quadraticCurveTo(x - H * .46, y - H * .74, x - H * .38, y - H * .56); g.stroke(); }
    g.strokeStyle = 'rgba(110,92,70,.9)'; g.lineWidth = H * .03; g.beginPath(); g.moveTo(x - H * .115, y - H * .5); g.lineTo(x + H * .1, y - H * .5); g.stroke();
  }
  function paintWinter() {
    const c = canvas(PW, PH), g = c.getContext('2d'), r = rng(81);
    g.fillStyle = lin(g, 0, 0, 0, 760, [[0, 'rgb(104,124,118)'], [.6, 'rgb(142,158,142)'], [1, 'rgb(172,180,154)']]); g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > .5 ? '190,200,178' : '84,104,102'},.045)`; g.beginPath(); g.ellipse(r() * PW, r() * 640, 60 + r() * 190, 6 + r() * 16, 0, 0, TAU); g.fill(); }
    // the valley floor
    g.fillStyle = lin(g, 0, 560, 0, 1500, [[0, 'rgb(182,190,170)'], [.4, 'rgb(212,216,200)'], [1, 'rgb(226,227,212)']]); g.beginPath(); g.moveTo(0, 660); for (let x = 0; x <= PW; x += 20) g.lineTo(x, 655 - 26 * noise1(x / 260)); g.lineTo(PW, PH); g.lineTo(0, PH); g.fill();
    // crags at right: rock teeth with snow on the lit side
    [[1640, 640, 330, 250], [1880, 660, 420, 400], [2150, 690, 460, 520], [2390, 720, 380, 430]].forEach(([x, y, W, H], n) => {
      const rock = [[x - W * .62, y]], N = 13; for (let i = 0; i <= N; i++) { const u = i / N; rock.push([x - W * .5 + W * u, y - H * Math.sin(Math.PI * u) ** 1.25 * (.72 + r() * .34)]); } rock.push([x + W * .62, y]);
      poly(g, rock); g.fillStyle = lin(g, 0, y - H, 0, y, [[0, 'rgb(108,120,110)'], [1, 'rgb(178,186,168)']]); g.fill();
      g.save(); poly(g, rock); g.clip(); for (let i = 0; i < 260; i++) { const u = r(), a = x - W * .5 + W * u, b = y - H * r() * 1.05, l = 14 + r() * 60; g.strokeStyle = r() > .45 ? `rgba(232,235,220,${.25 + r() * .5})` : 'rgba(74,86,82,.35)'; g.lineWidth = 1.5 + r() * 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(a, b); g.lineTo(a - l * .3, b + l * .4); g.lineTo(a - l * .38, b + l); g.stroke(); } g.restore();
    });
    // hedges, fields and far villages
    for (let i = 0; i < 62; i++) { const y = 665 + r() ** 1.5 * 560, x = 500 + r() * 1900, l = 40 + (y - 640) * (.3 + r() * .7), a = (r() - .5) * .3; for (let j = 0; j < l / 5; j++) { g.fillStyle = `rgba(${74 + r() * 30 | 0},${78 + r() * 26 | 0},66,.7)`; const s = 1.5 + (y - 640) / 120 * r() * 1.6; g.beginPath(); g.arc(x + j * 5, y + j * 5 * a - s + r() * 3, s, 0, TAU); g.fill(); } }
    const house = (x, y, s, d = 1) => { g.fillStyle = 'rgb(112,86,62)'; g.fillRect(x, y - s * .5, s * 1.3, s * .5); g.fillStyle = 'rgb(84,66,50)'; poly(g, [[x, y - s * .5], [x + s * .22 * d, y - s], [x + s * .44, y - s * .5], [x + s * .44, y], [x, y]]); g.fill(); g.fillStyle = 'rgb(238,239,228)'; poly(g, [[x + s * .16, y - s * 1.04], [x + s * 1.2, y - s * 1.02], [x + s * 1.42, y - s * .44], [x + s * .42, y - s * .46]]); g.fill(); g.fillStyle = 'rgb(48,40,34)'; g.fillRect(x + s * .7, y - s * .34, s * .14, s * .2); g.fillStyle = 'rgb(96,66,50)'; g.fillRect(x + s * .82, y - s * 1.2, s * .11, s * .22); };
    [[930, 750, 26], [985, 760, 22], [1420, 742, 24], [1470, 750, 30], [1530, 744, 22], [1230, 842, 44], [1310, 858, 50], [1390, 846, 40], [1960, 880, 48], [2050, 896, 58], [2150, 884, 46], [2230, 1010, 82], [2080, 1060, 74]].forEach(([x, y, s]) => house(x, y, s));
    g.fillStyle = 'rgb(96,88,72)'; g.fillRect(1350, 772, 22, 62); poly(g, [[1346, 774], [1361, 706], [1376, 774]]); g.fillStyle = 'rgb(176,182,168)'; g.fill();
    // ice: two ponds with a causeway between them, darker at the rim
    [[1500, 1040, 300, 70], [1870, 1200, 370, 104]].forEach(([x, y, a, b]) => {
      g.beginPath(); for (let i = 0; i <= 40; i++) { const q = i / 40 * TAU, m = 1 + .12 * Math.sin(q * 3 + x); g.lineTo(x + Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** .6 * a * m, y + Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** .7 * b * m); } g.closePath();
      g.fillStyle = lin(g, 0, y - b, 0, y + b, [[0, 'rgb(136,152,138)'], [1, 'rgb(116,136,126)']]); g.fill(); g.strokeStyle = 'rgb(240,241,230)'; g.lineWidth = 9; g.stroke();
      g.save(); g.clip(); for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(206,216,200,.35)'; g.lineWidth = 1; const u = x + (r() - .5) * 2 * a, v = y + (r() - .5) * 2 * b, l = 20 + r() * 60; g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(u + l / 2, v + 7 * (r() - .5), u + l, v + 6 * (r() - .5)); g.stroke(); } g.restore();
    });
    for (let i = 0; i < 46; i++) { const y = 830 + r() * 480, x = 1080 + r() * 1300; if (Math.hypot((x - 1500) / 350, (y - 1040) / 100) < 1 || Math.hypot((x - 1870) / 430, (y - 1200) / 135) < 1) continue; drawTree(g, bare(200 + i, .42), x, y, 50 + (y - 800) * .22, 'rgba(66,62,54,.85)'); }
    // the near hill, going down from left to right
    g.fillStyle = lin(g, 0, 950, 600, 1700, [[0, 'rgb(228,229,216)'], [1, 'rgb(246,245,234)']]); g.beginPath(); g.moveTo(0, PH); for (let x = 0; x <= PW; x += 12) g.lineTo(x, Math.min(PH + 10, hill(x))); g.lineTo(PW, PH); g.fill();
    for (let i = 0; i < 700; i++) { const x = r() * 1700, y = hill(x) + r() * 640; g.strokeStyle = r() > .5 ? 'rgba(178,188,184,.2)' : 'rgba(255,255,250,.45)'; g.lineWidth = 2 + r() * 7; const l = 30 + r() * 100; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + l * .27); g.stroke(); }
    // an inn at the far left with people round a fire (the fire itself is drawn live)
    g.fillStyle = 'rgb(118,80,56)'; g.fillRect(-20, 700, 262, 340); g.fillStyle = 'rgba(70,44,32,.5)'; for (let i = 0; i < 90; i++) g.fillRect(r() * 236, 705 + r() * 320, 18, 5);
    g.fillStyle = 'rgb(242,242,230)'; poly(g, [[-20, 520], [130, 540], [300, 720], [-20, 712]]); g.fill(); g.fillStyle = 'rgb(46,36,32)'; [[40, 780], [150, 790]].forEach(([x, y]) => g.fillRect(x, y, 44, 62)); g.fillRect(90, 900, 66, 130);
    g.strokeStyle = 'rgb(58,42,32)'; g.lineWidth = 6; g.beginPath(); g.moveTo(240, 760); g.lineTo(330, 760); g.stroke(); g.fillStyle = 'rgb(92,64,42)'; g.fillRect(270, 764, 52, 60);
    [[300, 1066, 92, 1], [352, 1052, 86, -1], [454, 1078, 90, -1], [492, 1088, 66, -1]].forEach(([x, y, H, d], i) => human(g, x, y, H, { dir: d, color: ['rgb(74,52,44)', 'rgb(48,50,56)', 'rgb(96,60,46)', 'rgb(60,54,46)'][i], coat: .5 }));
    // the row of trees that walks down the hill, each with snow along one side of the trunk
    [[330, 1230, 1190, 5, .36], [690, 1290, 1130, 14, .4], [1010, 1370, 1030, 23, .42], [1290, 1440, 860, 37, .42]].forEach(([x, y, H, s, sp]) => {
      const T = bare(s, sp); drawTree(g, T, x, y, H, 'rgb(42,37,32)');
      g.strokeStyle = 'rgba(236,237,226,.75)'; T.filter((q) => q[5] < 4).forEach(([a, b, cc, d, wd]) => { g.lineWidth = Math.max(1, wd * H * .22); g.beginPath(); g.moveTo(x + a * H - wd * H * .36, y + b * H); g.lineTo(x + cc * H - wd * H * .3, y + d * H); g.stroke(); });
      g.fillStyle = 'rgb(240,240,228)'; g.beginPath(); g.ellipse(x, y + 8, H * .045, 12, .2, 0, TAU); g.fill();
    });
    // crows in the branches
    [[560, 420], [642, 356], [905, 540], [1080, 610]].forEach(([x, y]) => { g.fillStyle = 'rgb(26,24,24)'; g.beginPath(); g.ellipse(x, y, 17, 8, -.5, 0, TAU); g.fill(); g.beginPath(); g.arc(x + 14, y - 10, 6, 0, TAU); g.fill(); });
    // footprints, then dogs, then the three men, seen going away down the slope
    g.fillStyle = 'rgba(128,140,142,.55)'; for (let i = 0; i < 70; i++) { const x = r() * 760, y = 1370 + x * .13 + (r() - .5) * 90; g.beginPath(); g.ellipse(x, y, 8, 4, .2, 0, TAU); g.fill(); }
    [[470, 1452, 50], [545, 1420, 44], [600, 1476, 52], [668, 1436, 46], [742, 1492, 48], [812, 1450, 40], [866, 1500, 44], [428, 1510, 46], [330, 1520, 48], [930, 1476, 36]].forEach(([x, y, H], i) => { g.fillStyle = 'rgba(150,162,164,.4)'; g.beginPath(); g.ellipse(x, y + 2, H * .8, 5, 0, 0, TAU); g.fill(); dog(g, x, y, H * (i % 3 ? 1 : 1.12), { color: ['rgb(54,42,34)', 'rgb(104,74,50)', 'rgb(36,32,30)', 'rgb(128,104,78)'][i % 4], walk: i * .29 }); });
    [[205, 1470, 262, .12, .08, 0], [395, 1400, 246, .32, .02, 1], [578, 1385, 226, .7, .1, 0]].forEach(([x, y, H, walk, pole, fox], i) => { g.fillStyle = 'rgba(150,162,164,.45)'; g.beginPath(); g.ellipse(x + 20, y + 3, H * .34, 9, .1, 0, TAU); g.fill(); hunter(g, x, y, H, ['rgb(38,33,30)', 'rgb(52,42,34)', 'rgb(33,32,34)'][i], { walk, pole, fox }); });
    // brambles in the corner, with snow on them
    for (let i = 0; i < 90; i++) { const x = 40 + r() * 1050, y = 1640 + r() * 70, l = 40 + r() * 110, a = (r() - .5) * 1.2; g.strokeStyle = r() > .25 ? 'rgba(70,56,42,.85)' : 'rgba(250,250,242,.9)'; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + a * l * .3, y - l * .7, x + a * l, y - l); g.stroke(); }
    // the grain of an old panel
    for (let i = 0; i < 5200; i++) { g.fillStyle = r() > .5 ? 'rgba(255,250,226,.05)' : 'rgba(40,36,24,.05)'; g.fillRect(r() * PW, r() * PH, 10 + r() * 50, 1.5); }
    return c;
  }
  const SKATERS = many(34, 83, (r, i) => { const B = i % 5 < 2 ? [1500, 1040, 240, 48] : [1870, 1200, 300, 76]; return { x: B[0] + (r() - .5) * 2 * B[2] * .8, y: B[1] + (r() - .5) * 2 * B[3] * .8, a: 20 + r() * 70, v: .12 + r() * .3, ph: r() * 9, H: 24 + r() * 8, c: r() }; }).sort((a, b) => a.y - b.y);
  // The camera's walk over the panel: centre and visible height. A phone sees a narrow strip, so it goes closer to
  // each subject and never tries to show the whole.
  const WALK = [[0, 420, 1370, 660], [.16, 560, 1400, 660], [.34, 800, 700, 760], [.5, 1330, 560, 640], [.68, 1720, 1090, 640], [.8, 1760, 1080, 740], [1, 1200, 850, 1700]];
  const WALKP = [[0, 330, 1330, 640], [.18, 600, 1400, 620], [.34, 760, 760, 800], [.5, 1330, 560, 680], [.66, 1560, 1080, 560], [.8, 1880, 1130, 640], [1, 1330, 850, 1700]];
  function winter(ctx, st, w, h, k, t, al = 1) { // al: the fade it is drawn with
    let [cx, cy, vh] = spline(w < h ? WALKP : WALK, k);
    vh = Math.min(vh, PH, PW * h / w);
    const s = h / vh, vw = w / s; cx = Math.max(vw / 2, Math.min(PW - vw / 2, cx)); cy = Math.max(vh / 2, Math.min(PH - vh / 2, cy));
    ctx.drawImage(st.panel, cx - vw / 2, cy - vh / 2, vw, vh, 0, 0, w, h);
    ctx.save(); ctx.scale(s, s); ctx.translate(vw / 2 - cx, vh / 2 - cy);
    const seen = (x, y, m) => Math.abs(x - cx) < vw / 2 + m && Math.abs(y - cy) < vh / 2 + m;
    SKATERS.forEach((q) => {
      const a = t * q.v + q.ph, x = q.x + Math.sin(a) * q.a, d = Math.cos(a) > 0 ? 1 : -1; if (!seen(x, q.y, 60)) return;
      ctx.fillStyle = 'rgba(60,76,72,.3)'; ctx.fillRect(x - 9, q.y, 20, 2.5);
      ctx.save(); ctx.translate(x, q.y); ctx.rotate(d * .16 * Math.abs(Math.cos(a))); human(ctx, 0, 0, q.H, { dir: d, walk: Math.sin(a * 5) * .2, color: rgba(mixc([38, 36, 38], [112, 58, 44], q.c > .7 ? 1 : q.c * .4)), coat: .3 }); ctx.restore();
    });
    if (seen(400, 1060, 260)) { const fl = 1 + .16 * Math.sin(t * 9) * Math.sin(t * 5.3); ctx.drawImage(FIRE, 400 - 74 * fl, 1010 - 74 * fl, 148 * fl, 148 * fl); ctx.fillStyle = 'rgb(236,150,60)'; for (let i = 0; i < 5; i++) { const x = 378 + i * 11, H = 34 + 20 * Math.sin(t * 7 + i * 2.1); poly(ctx, [[x - 9, 1078], [x + 3 * Math.sin(t * 5 + i), 1078 - H], [x + 9, 1078]]); ctx.fill(); }
      for (let i = 0; i < 6; i++) { const q = ((i / 6 + t * .05) % 1), z = 30 + q * 120; ctx.globalAlpha = (1 - q) * .5 * al; ctx.drawImage(PUFF, 400 + q * 210 - z, 1010 - q * 380 - z, z * 2, z * 2); } ctx.globalAlpha = al; }
    // the bird: it glides across the middle of the picture as the camera passes, and circles a little by itself
    const bx = 1330 + (k - .5) * 900 + Math.sin(t * .22) * 40, by = 560 + Math.sin(k * 9) * 60 + Math.cos(t * .3) * 14, f = Math.sin(t * 2.4) * .5 + .5, B = 62;
    ctx.fillStyle = 'rgb(28,28,30)'; ctx.beginPath(); ctx.ellipse(bx, by, B * .36, B * .1, -.1, 0, TAU); ctx.fill();
    poly(ctx, [[bx - B * .3, by - 3], [bx - B * .95, by + 9], [bx - B * .9, by + 17], [bx - B * .28, by + 7]]); ctx.fill();
    [-1, 1].forEach((d) => { ctx.beginPath(); ctx.moveTo(bx - B * .16, by); ctx.quadraticCurveTo(bx - B * .05, by + d * B * mix(.2, .5, f), bx - B * .36, by + d * B * mix(.45, .95, f)); ctx.quadraticCurveTo(bx + B * .2, by + d * B * .4, bx + B * .22, by); ctx.fill(); });
    ctx.fillStyle = 'rgba(236,236,224,.9)'; ctx.beginPath(); ctx.ellipse(bx + B * .06, by + B * .07, B * .15, B * .045, -.1, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ------------------------------------------------------------------ thirty seconds without weight
  // Household things, each drawn around its own centre in units of its size, lit from the upper left.
  const metal = (g, x0, x1, a, b, c) => lin(g, x0, 0, x1, 0, [[0, a], [.3, b], [1, c]]);
  const DRAW = {
    kettle(g) {
      g.strokeStyle = 'rgb(58,60,58)'; g.lineWidth = .05; g.beginPath(); g.arc(0, -.2, .36, Math.PI * 1.08, -.08 * Math.PI); g.stroke();
      g.fillStyle = metal(g, -.45, .5, 'rgb(98,124,130)', 'rgb(182,202,198)', 'rgb(44,62,70)');
      poly(g, [[.32, .12], [.74, -.26], [.82, -.2], [.4, .3]]); g.fill();
      g.beginPath(); g.moveTo(-.3, -.18); g.quadraticCurveTo(-.52, .05, -.42, .38); g.lineTo(.42, .38); g.quadraticCurveTo(.52, .05, .3, -.18); g.closePath(); g.fill();
      g.beginPath(); g.ellipse(0, -.18, .3, .08, 0, 0, TAU); g.fill(); g.fillStyle = 'rgb(38,46,50)'; g.beginPath(); g.arc(0, -.29, .05, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(30,40,46,.8)'; g.lineWidth = .02; g.beginPath(); g.ellipse(0, -.17, .29, .075, 0, 0, Math.PI); g.stroke();
      g.fillStyle = 'rgba(40,34,30,.8)'; g.beginPath(); g.ellipse(.2, .25, .06, .04, .5, 0, TAU); g.fill();
    },
    apple(g) { const q = g.createRadialGradient(-.16, -.18, .02, 0, 0, .46); q.addColorStop(0, 'rgb(226,190,116)'); q.addColorStop(.4, 'rgb(174,84,48)'); q.addColorStop(1, 'rgb(74,28,24)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -.3); g.bezierCurveTo(.3, -.48, .55, -.1, .34, .24); g.bezierCurveTo(.2, .46, .08, .36, 0, .38); g.bezierCurveTo(-.08, .36, -.2, .46, -.34, .24); g.bezierCurveTo(-.55, -.1, -.3, -.48, 0, -.3); g.fill(); g.strokeStyle = 'rgb(52,38,24)'; g.lineWidth = .045; g.beginPath(); g.moveTo(0, -.28); g.quadraticCurveTo(.02, -.42, .1, -.5); g.stroke(); g.fillStyle = 'rgb(98,112,54)'; g.beginPath(); g.ellipse(.22, -.46, .14, .055, -.3, 0, TAU); g.fill(); },
    cup(g) { g.strokeStyle = 'rgb(176,178,164)'; g.lineWidth = .07; g.beginPath(); g.ellipse(.36, .02, .15, .18, 0, -1.6, 1.7); g.stroke(); g.fillStyle = metal(g, -.35, .35, 'rgb(196,198,184)', 'rgb(240,240,228)', 'rgb(118,124,118)'); g.beginPath(); g.moveTo(-.34, -.3); g.quadraticCurveTo(-.32, .3, -.18, .36); g.lineTo(.18, .36); g.quadraticCurveTo(.32, .3, .34, -.3); g.fill(); g.fillStyle = 'rgb(84,88,80)'; g.beginPath(); g.ellipse(0, -.3, .34, .1, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgb(62,88,110)'; g.lineWidth = .035; g.beginPath(); g.ellipse(0, -.3, .34, .1, 0, 0, TAU); g.stroke(); },
    boot(g) { g.fillStyle = metal(g, -.3, .5, 'rgb(84,66,48)', 'rgb(134,106,76)', 'rgb(44,34,28)'); g.beginPath(); g.moveTo(-.26, -.52); g.lineTo(.1, -.5); g.quadraticCurveTo(.08, -.05, .16, .06); g.quadraticCurveTo(.54, .1, .56, .36); g.lineTo(-.28, .38); g.quadraticCurveTo(-.18, 0, -.26, -.52); g.fill(); g.fillStyle = 'rgb(30,24,20)'; g.fillRect(-.29, .36, .86, .07); g.fillRect(-.29, .4, .24, .08); g.beginPath(); g.ellipse(-.08, -.51, .18, .05, .05, 0, TAU); g.fill(); g.strokeStyle = 'rgb(206,190,152)'; g.lineWidth = .022; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-.02 + i * .02, -.32 + i * .11); g.lineTo(.13 + i * .03, -.29 + i * .1); g.stroke(); } g.beginPath(); g.moveTo(.12, -.3); g.quadraticCurveTo(.4, -.5, .36, -.2); g.stroke(); },
    key(g) { g.strokeStyle = metal(g, -.5, .5, 'rgb(150,120,72)', 'rgb(214,184,122)', 'rgb(82,62,38)'); g.lineWidth = .075; g.beginPath(); g.ellipse(-.34, 0, .15, .12, 0, 0, TAU); g.moveTo(-.19, 0); g.lineTo(.48, 0); g.stroke(); g.fillStyle = 'rgb(120,94,58)'; g.fillRect(.3, 0, .06, .17); g.fillRect(.41, 0, .07, .21); },
    stool(g) { g.lineCap = 'round'; g.strokeStyle = 'rgb(82,62,42)'; g.lineWidth = .075; [[-.28, -.5], [.28, .5], [-.1, -.2], [.12, .22]].forEach(([a, b]) => { g.beginPath(); g.moveTo(a, -.2); g.lineTo(b, .5); g.stroke(); }); g.lineWidth = .04; g.beginPath(); g.moveTo(-.4, .16); g.lineTo(.4, .16); g.stroke(); g.fillStyle = 'rgb(66,48,34)'; g.beginPath(); g.ellipse(0, -.19, .48, .14, 0, 0, TAU); g.fill(); g.fillStyle = metal(g, -.48, .48, 'rgb(152,120,82)', 'rgb(184,150,106)', 'rgb(102,76,52)'); g.beginPath(); g.ellipse(0, -.25, .48, .14, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(70,50,32,.5)'; g.lineWidth = .012; [.32, .2, .09].forEach((q) => { g.beginPath(); g.ellipse(.03, -.25, q, q * .28, 0, 0, TAU); g.stroke(); }); },
  };
  // x across the frame, y where it hangs, size in screen heights, turn in radians over the beat, when it lets go
  const THINGS = [['stool', .24, .36, .25, .9, 0], ['kettle', .54, .27, .22, -.6, .12], ['boot', .76, .47, .2, 1.3, .06], ['cup', .41, .52, .115, -1.7, .2], ['apple', .63, .58, .085, 2.2, .28], ['apple', .33, .16, .08, -2, .3], ['key', .87, .2, .11, 2.6, .24], ['apple', .1, .22, .075, 1.6, .34]];
  const BEADS = many(46, 91, (r) => ({ x: r(), y: r(), s: .004 + r() ** 3 * .024, ph: r() * 9, at: r() * .5 }));
  const thing = (ctx, name, x, y, s, a) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s); DRAW[name](ctx); ctx.restore(); };
  // k 0…1 over the beat; ys is the surface they leave and fall back to.
  function weightless(ctx, w, h, k, ys, t) {
    const wide = w < h;
    THINGS.forEach(([name, x, y, s, turn, at], i) => {
      const lift = smooth(seg(k, .02 + at * .7, .42 + at * .7)), drop = seg(k, .86 + at * .16, 1.0 + at * .1) ** 2, z = s * h * (wide ? .72 : 1), low = ys + z * .75;
      const yy = mix(low, h * y + Math.sin(t * .5 + i * 2) * h * .008, lift) + drop * (h * 1.1 - h * y), xx = w * (wide ? .5 + (x - .5) * .92 : x) + Math.sin(t * .31 + i) * h * .005, a = (lift - .4) * turn + Math.sin(t * .23 + i) * .05;
      if (yy < ys + z * .5) { // its reflection, upside down on the water, fading as it climbs
        const ry = 2 * ys - yy; if (ry - z < h) { ctx.save(); ctx.beginPath(); ctx.rect(0, ys, w, h); ctx.clip(); ctx.globalAlpha = .28; ctx.translate(xx, ry); ctx.scale(1, -1); ctx.rotate(a); ctx.scale(z, z); DRAW[name](ctx); ctx.restore(); }
      }
      if (lift > 0 && lift < 1) { ctx.strokeStyle = `rgba(240,244,230,${(.6 * (1 - lift)).toFixed(3)})`; ctx.lineWidth = 1.4; for (let q = 1; q < 4; q++) { ctx.beginPath(); ctx.ellipse(xx, ys + h * .015, z * (.3 + lift * q * .5), z * (.05 + lift * q * .07), 0, 0, TAU); ctx.stroke(); } }
      ctx.save(); ctx.beginPath(); ctx.rect(0, -h, w, h + ys + 3); ctx.clip(); thing(ctx, name, xx, yy, z, a); ctx.restore();
      // water still running off it hangs under it in beads
      if (lift > .15 && drop === 0) for (let q = 1; q < 4; q++) bead(ctx, xx + Math.sin(q * 2 + i) * z * .2, yy + z * (.55 + q * .2 * lift) + Math.sin(t + q) * 2, z * (.05 - q * .009), t + q);
    });
    BEADS.forEach((b) => { const lift = smooth(seg(k, b.at, b.at + .4)), drop = seg(k, .88, 1.02) ** 2; if (lift <= 0) return; bead(ctx, b.x * w, mix(ys + 10, b.y * h * .74, lift) + Math.sin(t * .4 + b.ph) * 4 + drop * h, b.s * h * lift, t + b.ph); });
  }
  function bead(ctx, x, y, r, t) {
    if (r < .6) return; const q = .07 * Math.sin(t * 1.7);
    ctx.fillStyle = 'rgba(92,112,108,.45)'; ctx.beginPath(); ctx.ellipse(x, y, r * (1 + q), r * (1 - q), 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(38,52,52,.55)'; ctx.lineWidth = Math.max(.6, r * .12); ctx.beginPath(); ctx.ellipse(x, y, r * (1 + q), r * (1 - q), 0, -.3, 2.4); ctx.stroke();
    ctx.fillStyle = 'rgba(252,254,244,.95)'; ctx.beginPath(); ctx.ellipse(x - r * .34, y - r * .4, r * .26, r * .17, -.6, 0, TAU); ctx.fill();
  }

  // ------------------------------------------------------------------ the take
  const white = (ctx, w, h, c, a) => { if (a > 0) { ctx.fillStyle = rgba(c, a.toFixed(3)); ctx.fillRect(0, 0, w, h); } };

  SCENES.solaris = {
    len: 1000,
    rest: .765,
    init(el, st) {
      st.k = kit(el, {
        label: 'One long take: weeds in a clear stream and a pond in the rain, the elevated motorways of Tokyo at night, a planet covered by one coloured ocean, a winter picture after Bruegel with hunters, dogs and skaters, household things floating above water, and the pond again at evening.',
        kicker: 'Solaris · one take · Earth, the ocean, Earth',
        beats: [
          [.02, .15, 'Solaris is a film about space that begins on Earth, with water, grass, rain and a house.'],
          [.2, .335, 'For the city of the future, Tarkovsky filmed the motorways of Tokyo in 1971, as they were.'],
          [.385, .47, 'The planet in Stanisław Lem’s novel is one ocean, and the ocean is alive.'],
          [.475, .57, 'It answers the people studying it by sending them their dead.'],
          [.605, .685, 'On the station hangs Bruegel’s Hunters in the Snow, painted in 1565.'],
          [.69, .765, 'The camera moves over it slowly, detail by detail.'],
          [.785, .87, 'Once, for thirty seconds, nothing on the station has weight.'],
          [.915, 1.1, 'The film ends where it began, beside the pond and the house.'],
        ],
      });
      st.panel = bake(paintWinter());
      [st.seaA, st.seaB] = paintSea().map((c) => st.k.ctx.createPattern(c, 'repeat'));
    },
    frame(p, t, el, st) {
      const { w, h, dpr } = st.k.size(), { ctx } = st.k;
      if (st.key !== `${w}x${h}x${dpr}`) { st.key = `${w}x${h}x${dpr}`; const d = Math.min(1.5, dpr); st.bankDay = bake(paintBank(w, h, d, 0)); st.bankEve = bake(paintBank(w, h, d, 1)); }
      const SNOW = [226, 228, 216];

      // 1. the stream, the pond, the stream again
      if (p <= .182) {
        const [ys] = keyv([[0, -.06], [.03, -.06], [.075, 1.12], [.135, 1.12], [.168, -.08]], p, true), rain = seg(p, .068, .09) * (1 - seg(p, .125, .145)), yb = ys * h;
        pond(ctx, st, w, h, Math.min(h * .4, yb - h * .05), Math.min(yb, h * 1.02), rain, 0, t, mix(.1, .9, seg(p, .055, .16)));
        under(ctx, w, h, yb, smooth(seg(p, .155, .182)), 0, t);
      }
      // 2. the city comes up behind the streaks, then falls away and leaves its lights in the sky
      if (p > .182 && p < .39) {
        const a = seg(p, .182, .212); ctx.globalAlpha = 1;
        city(ctx, w, h, smooth(seg(p, .19, .35)) * .6 + seg(p, .19, .35) * .4, seg(p, .325, .388), t);
        white(ctx, w, h, [5, 6, 10], 1 - smooth(a));
        if (p < .222) under(ctx, w, h, -h * .08, 1, 0, t, null, 1 - smooth(seg(p, .19, .222)) + .001);
      }
      // 3. the planet rises among those lights, and we go down to it
      if (p >= .39 && p < .475) { ctx.fillStyle = 'rgb(7,9,17)'; ctx.fillRect(0, 0, w, h); stars(ctx, w, h, 1 - seg(p, .44, .47), t); }
      if (p > .362 && p < .487) planet(ctx, st, w, h, seg(p, .362, .482), t);
      if (p >= .468 && p < .6) { const a = seg(p, .47, .485); if (p >= .485) sea(ctx, st, w, h, seg(p, .478, .59), t); white(ctx, w, h, [204, 196, 174], p < .485 ? a : 1 - seg(p, .485, .505)); }
      // 4. fog into snow: the last islands stay as shadows in the white, and the hunters are standing where they were
      const fogUp = seg(p, .55, .578);
      if (fogUp > 0 && p < .581) white(ctx, w, h, mixc([206, 198, 176], SNOW, fogUp), smooth(fogUp));
      if (p >= .578 && p <= .775) { winter(ctx, st, w, h, seg(p, .59, .775), t); white(ctx, w, h, SNOW, 1 - smooth(seg(p, .572, .612))); }
      const flakes = seg(p, .565, .6) * (1 - seg(p, .8, .83)), hang = seg(p, .745, .785);
      // 5. the snow slows and stops in the air; the panel pales; the pond is under it, and things lift off the pond
      const ys2 = h * keyv([[.775, 1.1], [.8, .8], [.853, .8], [.878, -.08], [.9, -.08], [.93, 1.12]], p, true)[0];
      if (p > .775 && p < .885 && ys2 > 0) {
        const a = seg(p, .775, .805), top = Math.min(h, ys2);
        wash(ctx, w, 0, h * .8, [[0, [128, 142, 134]], [.55, [182, 190, 172]], [1, [214, 214, 192]]], 0, top);
        if (top < h) wash(ctx, w, top, h, [[0, [176, 184, 164]], [1, [72, 88, 74]]]);
        if (a < 1) { ctx.globalAlpha = 1 - a; winter(ctx, st, w, h, 1, t, 1 - a); ctx.globalAlpha = 1; }
        if (top < h) fog(ctx, w, ys2, h * .06, [226, 228, 212], .7 * a);
        weightless(ctx, w, h, seg(p, .785, .872), ys2, t);
      }
      if (flakes > 0) flecks(ctx, w, h, { n: 230, seed: 14, color: 'rgb(252,252,246)', size: h * .0042, fall: .05 * (1 - hang), drift: .012 * (1 - hang), t: hang >= 1 ? 0 : t, alpha: flakes * .9 });
      // 6. weight again: what fell lies on the bed among the weeds, and the eye comes up once more, at evening
      if (p > .853) {
        const rain = seg(p, .925, .94) * (1 - seg(p, .955, .975));
        if (p > .88) pond(ctx, st, w, h, Math.min(h * .4, ys2 - h * .05), Math.min(ys2, h * 1.02), rain, 1, t, p > .9 ? mix(.95, .3, seg(p, .9, 1)) : null);
        under(ctx, w, h, ys2, 0, smooth(seg(p, .885, .905)), t, (bed) => {
          THINGS.forEach(([name, x, , s, turn, at], i) => { const f = 1 - (1 - seg(p, .862 + at * .02, .89 + at * .015)) ** 2, z = s * h * (w < h ? .72 : 1); thing(ctx, name, w * (w < h ? .5 + (x - .5) * .92 : x) + Math.sin(f * 5 + i) * z * .15, mix(ys2 - z, bed - z * .22 + hash(i) * h * .04, f), z, turn * .6 + f * (hash(i + 5) - .5)); });
        });
      }
      ctx.globalAlpha = 1;

      const wet = () => { if (!Sound.live()) return; const t0 = Sound.ctx.currentTime; for (let i = 0; i < 4; i++) Sound.burst(Sound.master, 'bandpass', 900 + i * 160, .5, .9, .035, t0 + i * .45); };
      if (cross(st, 'rain1', p, .07)) wet();
      if (cross(st, 'rain2', p, .928)) wet();
      st.k.beat(p);
    },
  };

  // The sound of the whole take: one low hum and a far sea.
  Sound.beds.solaris = function () {
    return this.bed(1, (k) => {
      k.osc('sine', 55, .07);
      k.osc('sine', 110, .012);
      const [, f, v] = k.noise('lowpass', 240, .4, .07);
      k.lfo(f.frequency, .06, 90); k.lfo(v.gain, .045, .03);
    });
  };
}
