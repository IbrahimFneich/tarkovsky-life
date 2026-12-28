// Nostalghia (1983): one take between Italy, in muted colour, and Russia, in sepia. An original picture, built from
// the real places and from how the film was made; it does not redraw the film's shots.
//
//   0    – .14   colour  Tuscan hills in morning fog, cypresses, a white road, one small figure on it
//   .14  – .28   sepia   the fog closes and opens again on a log house in a wet field in Russia
//   .28  – .42   colour  Bagno Vignoni from under its arcade: the full pool steams, the evening comes
//   .42  – .74   colour  the pool emptied, from a high window: a crew lays the camera track from wall to wall. The view
//                        draws back to a candle on the window sill. Wind puts it out (.612), it is lit again (.662);
//                        while it is out, the rain water on the sill holds the house in Russia
//   .74  – .885  colour  the abbey of San Galgano: sideways in the aisle, through an arch, and up to the open sky
//   .885 – 1     sepia   the sky loses its colour; down from it to the house at dusk, one window lit
//
// There are no cuts: at each change of place a veil of fog is opaque for a moment and the place is swapped behind it.
// Units: M is the size of the picture (the height on a wide screen, less on a phone); things are sized in M. The basin
// and the abbey are measured in metres and projected. Slow-to-draw things are painted once per size in layer().
{
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const layer = (st, name, w, h, draw, s = Math.min(st.dpr, 1.3)) => {
    if (!st.L[name]) { const c = canvas(w * s, h * s), g = c.getContext('2d'); g.scale(s, s); draw(g); st.L[name] = c; }
    return st.L[name];
  };
  const puff = (c, a = .5) => sprite([[0, rgba(c, a)], [.5, rgba(c, a * .34)], [1, rgba(c, 0)]]);
  const MIST = [206, 212, 206], DUST = [222, 203, 166], STEAM = [214, 221, 214];
  const PUFF = { mist: puff(MIST), dust: puff(DUST), steam: puff(STEAM), dark: puff([70, 78, 84], .5), brown: puff([120, 92, 58], .5) };
  const ease = (p, a, b) => smooth(seg(p, a, b));
  const quad = (g, a, b, c, d, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); };
  // drifting banks of fog around the line y
  const banks = (ctx, w, y, size, n, t, a, im, seed, shift = 0) => {
    for (let i = 0; i < n; i++) {
      const s = size * (.7 + hash(i + seed) * .8), x = ((((hash(i * 3 + seed) + t * .006 * (.5 + hash(i + seed + 4)) - shift) % 1) + 1) % 1) * (w + s * 2) - s;
      ctx.globalAlpha = a * (.6 + .4 * Math.sin(t * .2 + i * 2)); ctx.drawImage(im, x - s, y - s * .22 + (hash(i + seed + 8) - .5) * size * .3, s * 2, s * .44);
    }
    ctx.globalAlpha = 1;
  };
  // the fog that covers a change of place: opaque at `at`
  const veil = (ctx, w, h, t, p, at, col, im, half = .021) => {
    const d = Math.abs(p - at) / half; if (d >= 1) return;
    const a = smooth(c01((1 - d) * 1.25));
    banks(ctx, w, h * .5, h * .9, 6, t, a, im, 60, p * 3);
    ctx.fillStyle = rgba(col, a.toFixed(3)); ctx.fillRect(0, 0, w, h);
  };
  const GRAIN = (() => {
    const c = canvas(256, 256), g = c.getContext('2d'), d = g.createImageData(256, 256), r = rng(12);
    for (let i = 0; i < d.data.length; i += 4) { const v = r() > .5 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = r() * r() * 80; }
    g.putImageData(d, 0, 0); return c;
  })();
  const grain = (ctx, w, h, t, a) => {
    const n = Math.floor(t * 12), ox = hash(n) * 256, oy = hash(n + 7) * 256;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(-ox, -oy); ctx.fillStyle = ctx.createPattern(GRAIN, 'repeat'); ctx.fillRect(0, 0, w + 256, h + 256); ctx.restore();
  };
  // a wall of cut or rough stone: courses of blocks of uneven length, each with a lit top edge
  function stones(g, x, y, w, h, ch, base, r, vary = 20, mortar = .55) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = rgba(mixc(base, [20, 20, 18], mortar)); g.fillRect(x, y, w, h);
    for (let yy = y; yy < y + h; yy += ch) for (let xx = x - r() * ch * 2; xx < x + w;) {
      const l = ch * (1.1 + r() * 2), v = (r() - .5) * vary, gap = ch > 3 ? Math.max(.6, ch * .07) : ch * .07; // the abbey is painted in metres, where .6 would be a hole
      g.fillStyle = rgba([base[0] + v, base[1] + v * .95, base[2] + v * .8]); g.fillRect(xx, yy, l - gap, ch - gap);
      g.fillStyle = 'rgba(255,250,230,.1)'; g.fillRect(xx, yy, l - gap, gap);
      if (r() > .7) { g.fillStyle = 'rgba(20,24,18,.16)'; g.fillRect(xx + r() * l * .5, yy + r() * ch * .4, l * .35, ch * .4); }
      xx += l;
    }
    g.restore();
  }

  // ---------- Tuscany ----------
  function cypress(g, x, y, H, col, r) {
    const W = H * .115;
    g.fillStyle = rgba(mixc(col, [30, 24, 18], .4)); g.fillRect(x - H * .012, y - H * .08, H * .024, H * .1);
    g.fillStyle = rgba(col); g.beginPath(); g.moveTo(x, y - H); g.bezierCurveTo(x + W * .7, y - H * .72, x + W * 1.25, y - H * .25, x + W * .5, y - H * .04); g.lineTo(x - W * .5, y - H * .04); g.bezierCurveTo(x - W * 1.25, y - H * .25, x - W * .7, y - H * .72, x, y - H); g.fill();
    if (H < 14) return;
    g.lineWidth = Math.max(.7, H * .009); // upright tufts, lighter on the left where the light is
    for (let i = 0; i < Math.min(190, H * 1.3); i++) {
      const f = r(), ww = W * Math.sin(Math.min(1, (1 - f) * 1.25 + .08) * 1.6) * .98, u = r() * 2 - 1, xx = x + u * ww, yy = y - H * (.05 + f * .87);
      g.strokeStyle = rgba(mixc(col, u < -.1 ? [122, 138, 104] : [10, 18, 14], .12 + r() * .24)); g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + u * W * .16, yy - H * .03, xx + u * W * .1, yy - H * .065); g.stroke();
    }
  }
  function podere(g, x, y, u, k) { // a farmhouse on the crest, k = how much haze is on it
    const hz = [190, 199, 194], wall = mixc([176, 158, 124], hz, k), roof = mixc([128, 88, 68], hz, k), dark = mixc([52, 48, 42], hz, k);
    g.fillStyle = rgba(wall); g.fillRect(x - u, y - u * .8, u * 1.5, u); g.fillStyle = rgba(mixc(wall, [40, 44, 48], .22)); g.fillRect(x + u * .5, y - u * .55, u * .8, u * .8);
    g.fillStyle = rgba(wall); g.fillRect(x - u * .5, y - u * 1.25, u * .55, u * .6);
    g.fillStyle = rgba(roof); poly(g, [[x - u * 1.1, y - u * .78], [x - u * .8, y - u * 1], [x + u * .4, y - u * 1], [x + u * .6, y - u * .78]]); g.fill();
    poly(g, [[x + u * .5, y - u * .54], [x + u * .6, y - u * .72], [x + u * 1.3, y - u * .68], [x + u * 1.4, y - u * .52]]); g.fill();
    poly(g, [[x - u * .58, y - u * 1.23], [x - u * .22, y - u * 1.42], [x + u * .12, y - u * 1.23]]); g.fill();
    g.fillStyle = rgba(dark); [[-.8, .55], [-.35, .55], [.15, .55], [-.3, 1.1], [.8, .35]].forEach(([a, b]) => g.fillRect(x + a * u, y - b * u, u * .11, u * .18));
  }
  const HILLS = [ // crest line, height, waves, seed, travel of the camera across it (all in h or M)
    [.4, .1, 1.5, 3, .07, [178, 190, 190]], [.475, .13, 1.5, 21, .15, [154, 170, 162]], [.55, .13, 1.2, 8.4, .3, [126, 144, 122]], [.675, .15, .8, 14.2, .58, [106, 122, 86]],
  ];
  function road(M, h, w, tr) { // the white road, from the crest (s = 0) down to the bottom edge (s = 1)
    const X0 = w * .6 + tr * .5, y0 = h * .6;
    return (s) => [X0 + Math.sin(s * 6.4 + .4) * M * (.03 + .23 * s) - M * .05 * s, y0 + (h * 1.03 - y0) * s ** 1.45, M * (.005 + .1 * s ** 1.7)];
  }
  function tuscany(ctx, w, h, t, k, st, M) {
    ctx.drawImage(layer(st, 'tSky', w, h, (g) => {
      sky(g, w, h, [[0, '#a3b2b8'], [.55, '#d0d7d2'], [1, '#e5e2d2']], 0, h * .5);
      for (let i = 0; i < 12; i++) { const s = h * (.3 + hash(i) * .4); g.globalAlpha = .5; g.drawImage(i % 3 ? PUFF.mist : PUFF.dark, hash(i + 20) * w - s, h * hash(i + 31) * .25 - s * .2, s * 2.2, s * .36); }
      g.globalAlpha = 1; glow(g, w * .2, h * .33, M * .6, [255, 240, 204], .6); // the sun, low behind the fog
    }), 0, 0, w, h);
    HILLS.forEach(([base, amp, fr, seed, tr, col], n) => {
      const W = w + tr * M;
      ctx.drawImage(layer(st, `t${n}`, W, h, (g) => {
        const r = rng(70 + n), cr = (x) => h * base - M * amp * (noise1(x / M * fr + seed) - .35 + noise1(x / M * fr * 3 + seed) * .16);
        const shape = () => { g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= W + 8; x += 5) g.lineTo(x, cr(x)); g.lineTo(W + 8, h); g.closePath(); };
        const gr = g.createLinearGradient(0, h * (base - amp * .6), 0, h * (base + (n > 2 ? .4 : .2))); gr.addColorStop(0, rgba(col)); gr.addColorStop(1, rgba(n > 2 ? [58, 70, 44] : mixc(col, MIST, .7))); g.fillStyle = gr; shape(); g.fill();
        g.save(); shape(); g.clip();
        for (let i = 0; i < 9 && n; i++) { // fields: green wheat, ploughed clay, stubble, each with its own furrows
          const x0 = r() * W, wd = M * (.18 + r() * .4), d0 = M * (.012 + r() * .14) * (n > 2 ? 1.6 : 1), dh = M * (.03 + r() * .06), c = [[150, 162, 108], [146, 128, 102], [172, 166, 128]][i % 3];
          const edge = (x, d) => cr(x) + d + (x - x0) * .06; g.fillStyle = rgba(mixc(col, c, .55), .75);
          g.beginPath(); for (let x = x0; x <= x0 + wd; x += 8) g.lineTo(x, edge(x, d0)); for (let x = x0 + wd * 1.1; x >= x0 - wd * .1; x -= 8) g.lineTo(x, edge(x, d0 + dh)); g.closePath(); g.fill();
          g.strokeStyle = rgba(mixc(col, [40, 44, 32], .5), .3); g.lineWidth = Math.max(.5, M * .0011); for (let q = 1; q < 8; q++) { g.beginPath(); for (let x = x0 - wd * .1 * q / 8; x <= x0 + wd * (1 + .1 * q / 8); x += 9) g.lineTo(x, edge(x, d0 + dh * q / 8)); g.stroke(); }
        }
        if (n > 2) for (let i = 0; i < 9000; i++) { const f = r() ** .7, y = h * (base - .03) + f * h * .4, x = r() * W, l = M * (.004 + f * .018); if (y < cr(x)) continue; g.strokeStyle = r() > .5 ? 'rgba(158,164,112,.32)' : 'rgba(38,50,30,.36)'; g.lineWidth = .6 + f; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .4) * l * .6, y - l); g.stroke(); }
        g.restore();
        const tree = mixc([34, 50, 40], MIST, [.72, .55, .32, .06][n]);
        if (n < 3) for (let i = 0; i < 5 + n; i++) { // cypresses in short rows along the crest, and round oaks between
          const x0 = W * (i + .2 + r() * .6) / (5 + n), m = 1 + r() * 5 | 0;
          for (let j = 0; j < m; j++) { const x = x0 + j * M * .016 * (n + 1); cypress(g, x, cr(x) + 2, M * (.024 + n * .022) * (.8 + r() * .5), tree, r); }
          const ox = x0 - M * .05 * (n + 1); g.fillStyle = rgba(mixc(tree, MIST, .12)); for (let j = 0; j < 6; j++) { g.beginPath(); g.arc(ox + (r() - .5) * M * .02 * (n + 1), cr(ox) - r() * M * .008 * (n + 1), M * .006 * (n + 1), 0, TAU); g.fill(); }
        }
        if (n === 2) { const x = w * .34 + tr * M * .5, y = cr(x); podere(g, x, y + M * .012, M * .042, .22); [-.075, -.06, .068, .088].forEach((d, i) => cypress(g, x + d * M, y + M * .012, M * (.1 + hash(i) * .04), tree, r)); }
        if (n === 3) {
          const R = road(M, h, w, tr * M), L = [], Q = [];
          for (let i = 0; i <= 90; i++) { const [x, y, q] = R(i / 90); L.push([x - q / 2, y]); Q.unshift([x + q / 2, y]); }
          const pts = [...L, ...Q]; g.strokeStyle = 'rgba(66,70,48,.6)'; g.lineWidth = M * .006; g.lineJoin = 'round'; poly(g, pts); g.stroke();
          const rg = g.createLinearGradient(0, h * .6, 0, h); rg.addColorStop(0, '#d9d8cb'); rg.addColorStop(1, '#b9b3a0'); g.fillStyle = rg; poly(g, pts); g.fill();
          g.save(); poly(g, pts); g.clip(); for (let i = 0; i < 700; i++) { const s = r(), [x, y, q] = R(s), v = (r() - .5) * q; g.fillStyle = r() > .5 ? 'rgba(98,92,76,.4)' : 'rgba(246,243,232,.5)'; g.fillRect(x + v, y, 1 + s * 5, 1 + s * 1.6); }
          [-.24, .24].forEach((o) => { g.strokeStyle = 'rgba(110,102,84,.4)'; for (let i = 0; i < 60; i++) { const a = R(i / 60), b = R((i + 1) / 60); g.lineWidth = a[2] * .12; g.beginPath(); g.moveTo(a[0] + o * a[2], a[1]); g.lineTo(b[0] + o * b[2], b[1]); g.stroke(); } }); g.restore();
          [.06, .14, .22, .31, .41, .52, .66, .8].forEach((s, i) => [-1, 1].forEach((sd) => { // the row on each side of the road, with a gap where the figure walks
            if (i === 4 || (i === 5 && sd < 0) || (i === 6 && sd > 0)) return; const [x, y, q] = R(s), H = M * (.045 + .4 * s ** 1.15) * (.88 + r() * .25), xx = x + sd * (q * .8 + H * .16);
            g.fillStyle = 'rgba(26,34,24,.28)'; g.beginPath(); g.ellipse(xx + H * .24, y + H * .01, H * .32, H * .028, 0, 0, TAU); g.fill(); cypress(g, xx, y, H, mixc(tree, MIST, .28 * (1 - s)), r);
          }));
        }
      }), -tr * M * k, 0, W, h);
      if (n === 3) { // one person on the road, going away from us; the steps belong to the scroll
        const s = .6 - k * .12, [x, y] = road(M, h, w, tr * M)(s), H = M * .088, X = x - tr * M * k;
        ctx.fillStyle = 'rgba(24,28,22,.32)'; ctx.beginPath(); ctx.ellipse(X + H * .3, y, H * .4, H * .035, 0, 0, TAU); ctx.fill();
        human(ctx, X, y, H, { color: '#24272a', coat: .9, walk: k * 7 }); ctx.fillStyle = '#4a3a2a'; ctx.fillRect(X + H * .09, y - H * .42, H * .17, H * .14);
      }
      const fy = h * (base + [.05, .055, .07, .3][n]); fog(ctx, w, fy, M * (.07 + n * .012), MIST, [.6, .62, .55, .12][n]); banks(ctx, w, fy, M * .42, n > 2 ? 3 : 5, t, n > 2 ? .35 : .8, PUFF.mist, n * 11, k * tr);
    });
    grass(ctx, w, h, h * 1.01, M * .13, 110, 5, ['#2c3424', '#4d5738'], t, k * M * 1.1);
  }
  // Tall grass at the bottom edge, close to the lens, bending with time.
  function grass(ctx, w, h, y, H, n, seed, cols, t, shift) {
    const W = w * 1.15; ctx.lineCap = 'round';
    cols.forEach((c, q) => {
      ctx.strokeStyle = c; ctx.lineWidth = Math.max(1, H * .016); ctx.beginPath();
      for (let i = q; i < n; i += cols.length) {
        const x = ((((hash(i + seed) * W - shift) % W) + W) % W) - w * .07, l = H * (.4 + hash(i + seed + 50) * .7), b = (hash(i + 9) - .4) * .5 + .12 * Math.sin(t * .9 + x * .008) + .04 * Math.sin(t * 2.3 + i);
        ctx.moveTo(x, y); ctx.quadraticCurveTo(x + b * l * .2, y - l * .6, x + b * l, y - l);
        if (i % 5 === 0) for (let j = 0; j < 5; j++) { ctx.moveTo(x + b * l * (1 - j * .08), y - l * (1 - j * .06)); ctx.lineTo(x + b * l * (1 - j * .08) + (j % 2 ? 1 : -1) * H * .03, y - l * (1.04 - j * .06)); }
      }
      ctx.stroke();
    });
  }

  // ---------- Russia, painted in sepia from the start ----------
  // The log house, gable towards us. (x, y) is its near left corner on the ground, u the width of the front.
  const WIN = [.13, .415, .7];
  function izba(g, x, y, u) {
    const X = (v) => x + v * u, Y = (v) => y - v * u, r = rng(23), N = 11, ch = .6 / N, wood = [112, 86, 56], pale = '#cbb48a';
    quad(g, [X(1), Y(0)], [X(1.78), Y(.07)], [X(1.78), Y(.6)], [X(1), Y(.6)], '#3a2a1a');
    for (let i = 0; i < N; i++) {
      const v = (r() - .5) * 22, c = [wood[0] + v, wood[1] + v, wood[2] + v], y0 = i * ch, s = mixc(c, [28, 18, 10], .42);
      quad(g, [X(1), Y(y0)], [X(1.78), Y(.07 + y0 * .883)], [X(1.78), Y(.07 + (y0 + ch * .84) * .883)], [X(1), Y(y0 + ch * .84)], rgba(s));
      const lg = g.createLinearGradient(0, Y(y0 + ch), 0, Y(y0)); lg.addColorStop(0, rgba(mixc(c, [236, 208, 160], .3))); lg.addColorStop(.55, rgba(c)); lg.addColorStop(1, rgba(mixc(c, [20, 12, 6], .75))); g.fillStyle = lg; g.fillRect(X(-.05), Y(y0 + ch), u * 1.1, u * ch);
      [-.05, 1.05].forEach((e) => { g.fillStyle = rgba(mixc(c, [220, 190, 140], .22)); g.beginPath(); g.arc(X(e), Y(y0 + ch / 2), u * ch * .5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,26,14,.6)'; g.lineWidth = u * .004; g.beginPath(); g.arc(X(e), Y(y0 + ch / 2), u * ch * .25, 0, TAU); g.stroke(); });
    }
    quad(g, [X(-.08), Y(.6)], [X(1.08), Y(.6)], [X(.5), Y(1.08)], [X(.5), Y(1.08)], '#6d5234'); // the gable, in upright boards
    g.strokeStyle = 'rgba(34,22,12,.6)'; g.lineWidth = u * .006; g.beginPath(); for (let i = 1; i < 17; i++) { const v = -.08 + i * 1.16 / 17; g.moveTo(X(v), Y(.6)); g.lineTo(X(v), Y(.6 + .48 * (1 - Math.abs(v - .5) / .58))); } g.stroke();
    const rf = [X(.5), Y(1.13)], rb = [X(1.32), Y(1.06)], eb = [X(1.9), Y(.57)], ef = [X(1.13), Y(.55)]; // the roof: old boards, patched
    quad(g, rf, rb, eb, ef, '#4c3b28'); for (let i = 0; i < 26; i++) { const a = i / 26, b = (i + .9) / 26, v = r() * 30 - 12, L = (P, Q, f) => [mix(P[0], Q[0], f), mix(P[1], Q[1], f)]; quad(g, L(rf, rb, a), L(rf, rb, b), L(ef, eb, b), L(ef, eb, a), rgba([88 + v, 70 + v, 48 + v])); }
    g.strokeStyle = pale; g.lineWidth = u * .034; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(X(-.13), Y(.55)); g.lineTo(X(.5), Y(1.11)); g.lineTo(X(1.13), Y(.55)); g.stroke();
    g.fillStyle = '#5d4630'; g.fillRect(X(.86), Y(1.28), u * .13, u * .26); g.fillStyle = '#38281a'; g.fillRect(X(.95), Y(1.28), u * .04, u * .26);
    const frame = (wx, wy, ww, wh) => {
      g.fillStyle = pale; g.fillRect(X(wx - .035), Y(wy + wh + .03), u * (ww + .07), u * (wh + .06)); poly(g, [[X(wx - .06), Y(wy + wh + .03)], [X(wx + ww / 2), Y(wy + wh + .1)], [X(wx + ww + .06), Y(wy + wh + .03)]]); g.fill();
      g.fillStyle = '#20170e'; g.fillRect(X(wx), Y(wy + wh), u * ww, u * wh); g.fillStyle = 'rgba(226,204,160,.24)'; poly(g, [[X(wx), Y(wy + wh)], [X(wx + ww * .8), Y(wy + wh)], [X(wx), Y(wy + wh * .3)]]); g.fill();
      g.strokeStyle = pale; g.lineWidth = u * .011; g.beginPath(); g.moveTo(X(wx + ww / 2), Y(wy)); g.lineTo(X(wx + ww / 2), Y(wy + wh)); g.moveTo(X(wx), Y(wy + wh * .64)); g.lineTo(X(wx + ww), Y(wy + wh * .64)); g.stroke();
    };
    WIN.forEach((v) => frame(v, .2, .16, .24)); frame(.44, .72, .12, .13);
    quad(g, [X(1.36), Y(.03)], [X(1.55), Y(.05)], [X(1.55), Y(.42)], [X(1.36), Y(.42)], '#1c130b'); // side door
    g.fillStyle = '#7a5f3e'; g.fillRect(X(.08), Y(.1), u * .46, u * .025); g.fillRect(X(.12), Y(.09), u * .02, u * .1); g.fillRect(X(.48), Y(.09), u * .02, u * .1); // a bench
  }
  // a pool of rain water: an uneven ellipse
  const puddle = (g, x, y, a, b, seed) => { g.beginPath(); for (let j = 0; j < 44; j++) { const q = j / 44 * TAU, m = .72 + .28 * noise1(seed + 2 + 1.7 * Math.cos(q)) + .22 * noise1(seed + 40 + 1.7 * Math.sin(q)); const c = Math.cos(q), s = Math.sin(q); g.lineTo(x + Math.sign(c) * Math.abs(c) ** .75 * a * m, y + Math.sign(s) * Math.abs(s) ** .8 * b * (m + .22 * noise1(seed + q * 2.2) * Math.abs(s))); } g.closePath(); };
  const RPUD = [[.36, .74, .19], [.8, .72, .13], [.12, .7, .1], [.62, .81, .26], [.2, .88, .24], [1.0, .86, .2]];
  // k moves the camera sideways, dusk brings the evening and the rain, z is a slow push towards the house
  function russia(ctx, w, h, t, k, dusk, z, st, M) {
    const hz = h * .5, hy = h * .615, u = M * .27, tr = M * .34, hx = w * .5 + tr * .5 - u * .75, W = w + tr;
    ctx.save(); ctx.translate(w * .5, hy); ctx.scale(z, z); ctx.translate(-w * .5, -hy);
    ctx.drawImage(layer(st, 'rSky', w, h * 1.5, (g) => {
      g.translate(0, h * .5); sky(g, w, h, [[0, '#a48a63'], [.6, '#ccb68c'], [1, '#e6d7b2']], -h * .5, hz); g.fillStyle = '#a48a63'; g.fillRect(0, -h * .5, w, 2);
      const sg = g.createLinearGradient(0, -h * .5, 0, 0); sg.addColorStop(0, '#a48a63'); sg.addColorStop(1, '#bfa77c'); g.fillStyle = sg; g.fillRect(0, -h * .5, w, h * .5);
      for (let i = 0; i < 26; i++) { const s = h * (.25 + hash(i + 2) * .4); g.globalAlpha = .5; g.drawImage(i % 2 ? PUFF.dust : PUFF.brown, hash(i + 22) * w * 1.2 - s, h * (hash(i + 33) * .85 - .5) - s * .15, s * 2.4, s * .32); } g.globalAlpha = 1;
      const r = rng(19), row = (y, H, c, n) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = r() * w, q = H * (.6 + r() * .6), b = q * .2; poly(g, [[x - b, y], [x, y - q], [x + b, y]]); g.fill(); } g.fillRect(0, y - H * .35, w, H * .5); };
      row(hz + 2, M * .05, '#a08762', 170); fog(g, w, hz - M * .01, M * .04, DUST, .6); row(hz + M * .012, M * .036, '#7f6846', 120);
    }), 0, -h * .5, w, h * 1.5);
    ctx.drawImage(layer(st, 'rField', W, h, (g) => {
      const y0 = hz + M * .004, gr = g.createLinearGradient(0, y0, 0, h); gr.addColorStop(0, '#a58c62'); gr.addColorStop(.25, '#7c6441'); gr.addColorStop(1, '#33261a'); g.fillStyle = gr; g.fillRect(0, y0, W, h);
      const r = rng(37); for (let i = 0; i < 15000; i++) { const f = (i / 15000) ** 1.6, y = y0 + f * (h - y0), l = 2 + f * M * .05; g.strokeStyle = ['rgba(196,170,120,.32)', 'rgba(50,36,22,.42)', 'rgba(140,112,72,.4)'][r() * 3 | 0]; g.lineWidth = .6 + f * 1.3; const x = r() * W; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .4) * l * .6, y - l); g.stroke(); }
      const wet = (x, y, a, b, s) => { g.strokeStyle = 'rgba(38,27,17,.55)'; g.lineWidth = b * .28; puddle(g, x, y, a, b, s); g.stroke(); const pg = g.createLinearGradient(0, y - b, 0, y + b); pg.addColorStop(0, '#d9c79d'); pg.addColorStop(1, '#94794f'); g.fillStyle = pg; g.fill(); };
      RPUD.forEach(([px, py, pa], i) => wet(px * W, h * py, pa * M * 1.25, pa * M * .17, i * 7));
      // the flooded ground before the house, with the house in it
      const fx = hx + u * .9, fy = hy + u * .36, fa = u * 1.65, fb = u * .27; wet(fx, fy, fa, fb, 91);
      g.save(); puddle(g, fx, fy, fa, fb, 91); g.clip(); g.globalAlpha = .62; g.translate(0, hy + u * .06); g.scale(1, -.62); izba(g, hx, 0, u); g.restore();
      g.strokeStyle = 'rgba(226,208,164,.35)'; g.lineWidth = 1; for (let i = 0; i < 40; i++) { const x = fx + (r() - .5) * fa * 1.7, y = fy + (r() - .5) * fb * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + u * .2 * r(), y); g.stroke(); }
      for (let i = 0; i < 2600; i++) { const [px, py, pa] = i % 3 ? RPUD[i % 6] : [0, 0, 0], a = i % 3 ? pa * M * 1.25 : fa, q = r() * TAU, m = .82 + r() * .4, x = (i % 3 ? px * W : fx) + Math.cos(q) * a * m, y = (i % 3 ? h * py : fy) + Math.sin(q) * (i % 3 ? pa * M * .17 : fb) * m, l = M * (.006 + r() * .02) * (y / h); g.strokeStyle = r() > .4 ? 'rgba(66,48,29,.75)' : 'rgba(150,122,80,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * l * .7, y - l); g.stroke(); }
      // a well with its long pole, the fence, the house, a bare tree
      g.strokeStyle = '#4b3823'; g.lineCap = 'round'; g.lineWidth = u * .035; g.beginPath(); g.moveTo(hx - u * .75, hy + u * .02); g.lineTo(hx - u * .75, hy - u * .72); g.stroke(); g.lineWidth = u * .022; g.beginPath(); g.moveTo(hx - u * 1.35, hy - u * .3); g.lineTo(hx - u * .3, hy - u * 1.06); g.lineTo(hx - u * .3, hy - u * .14); g.stroke(); g.fillStyle = '#5b452c'; g.fillRect(hx - u * .42, hy - u * .15, u * .25, u * .18);
      const twig = (x, y, a, l, d) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; g.lineWidth = Math.max(.5, u * .0019 * d * d); g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); if (d > 1) for (let i = 0; i < (d > 3 ? 3 : 2); i++) twig(ex, ey, a + (r() - .5) * 1.25, l * (.66 + r() * .16), d - 1); };
      g.strokeStyle = '#46341f'; twig(hx + u * 2.2, hy, -1.62, u * .42, 6);
      izba(g, hx, hy, u);
      g.strokeStyle = '#6b5234'; g.lineWidth = u * .02; g.beginPath(); for (let i = 0; i < 26; i++) { const x = hx + u * (2.0 + i * .11), l = u * (.22 + r() * .05); if (i % 9 === 6) continue; g.moveTo(x, hy + u * .05); g.lineTo(x + (r() - .5) * u * .04, hy + u * .05 - l); } g.moveTo(hx + u * 1.95, hy - u * .07); g.lineTo(hx + u * 4.7, hy - u * .05); g.stroke();
    }), -tr * k, 0, W, h);
    // smoke from the chimney, and the horse, far off, grazing
    const X = hx - tr * k; for (let i = 0; i < 8; i++) { const f = (t * .05 + i / 8) % 1, s = u * (.16 + f * .75); ctx.globalAlpha = .5 * Math.sin(f * Math.PI); ctx.drawImage(PUFF.dust, X + u * (.92 + f * f * 1.3) - s / 2, hy - u * (1.3 + f * .8) - s / 2, s, s); } ctx.globalAlpha = 1;
    if (dusk < .5) horse(ctx, X - u * 1.75, hy - u * .07, u * .34, { color: '#4a3622', graze: .93 + .07 * Math.sin(t * .5), dir: -1 });
    // the telegraph line comes from beside us and runs to the horizon
    const cam = (k - .5) * .6, P = (i) => { const q = 1 + i * .95; return [w * .5 + (-.62 - cam + i * .055) * M / q, hz + M * .37 / q, M * .62 / q]; };
    ctx.strokeStyle = '#33251a'; ctx.lineCap = 'round';
    for (let i = 9; i >= 0; i--) {
      const [x, y, H] = P(i), a = H * .11, c = mixc([44, 32, 21], [176, 154, 114], i / 11); ctx.strokeStyle = rgba(c); ctx.lineWidth = Math.max(.8, H * .022); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + H * .012, y - H); ctx.moveTo(x - a, y - H * .93); ctx.lineTo(x + a, y - H * .94); ctx.stroke();
      ctx.lineWidth = Math.max(.6, H * .0036); ctx.beginPath(); const n = i ? P(i - 1) : [x - M * 1.1, y + M * .5, H * 2.4]; [-1, 0, 1].forEach((s) => { const y1 = y - H * (s ? .96 : 1), y2 = n[1] - n[2] * (s ? .96 : 1); ctx.moveTo(x + s * a, y1); ctx.quadraticCurveTo((x + n[0]) / 2 + s * a, (y1 + y2) / 2 + n[2] * .13, n[0] + s * n[2] * .11, y2); }); ctx.stroke();
    }
    fog(ctx, w, hz + M * .02, M * .05, DUST, .5); banks(ctx, w, hz + M * .045, M * .4, 6, t, .75, PUFF.dust, 31, k * .3);
    ctx.fillStyle = 'rgba(246,232,196,.5)'; for (let i = 0; i < 46; i++) { const [px, py, pa] = RPUD[i % 6], a = pa * M * 1.25; ctx.globalAlpha = .5 + .5 * Math.sin(t * 1.4 + i * 2); ctx.fillRect(px * W - tr * k + (hash(i) - .5) * a * 1.1, h * py + (hash(i + 7) - .5) * a * .14, a * .13 * hash(i + 3), 1); } ctx.globalAlpha = 1;
    if (dusk > 0) {
      const dg = ctx.createLinearGradient(0, 0, 0, h); dg.addColorStop(0, `rgba(38,26,16,${.42 * dusk})`); dg.addColorStop(1, `rgba(20,13,8,${.72 * dusk})`); ctx.fillStyle = dg; ctx.fillRect(-w, -h, w * 3, h * 3);
      const lx = X + u * (WIN[1] + .08), ly = hy - u * .32, f = dusk * (.9 + .1 * noise1(t * 2.5)); // one window is lit, the colour of a flame
      ctx.globalAlpha = f; ctx.fillStyle = '#ffc265'; ctx.fillRect(lx - u * .08, ly - u * .12, u * .16, u * .24); ctx.fillStyle = '#8a5a26'; ctx.fillRect(lx - u * .006, ly - u * .12, u * .012, u * .24); ctx.fillRect(lx - u * .08, ly - u * .035, u * .16, u * .011); ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, lx, ly, u * .85, [255, 168, 78], .5 * f);
      for (let i = 0; i < 12; i++) { const q = u * (.1 + .07 * noise1(t * 1.8 + i * 4)); ctx.fillStyle = `rgba(255,176,86,${(.42 * f * (1 - i / 15)).toFixed(3)})`; ctx.fillRect(lx - q + Math.sin(t * 1.3 + i * 2) * u * .015, hy + u * (.17 + i * .031), q * 2, u * .014); }
      ctx.globalCompositeOperation = 'source-over';
      flecks(ctx, w, h, { n: 230, seed: 8, color: 'rgba(232,212,170,.4)', size: 1, fall: 2, drift: -.12, len: h * .035, t, alpha: dusk });
      ctx.strokeStyle = 'rgba(236,216,172,.5)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < 26; i++) { const n = t * 1.2 + hash(i), f2 = n % 1, e = Math.floor(n), x = X + u * (.9 + (hash(e + i * 3) - .5) * 2.6), y = hy + u * (.36 + (hash(e * 2 + i) - .5) * .34), q = u * .09 * f2; ctx.moveTo(x + q, y); ctx.ellipse(x, y, q, q * .26, 0, 0, TAU); } ctx.globalAlpha = dusk * .7; ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.restore();
    grass(ctx, w, h, h * 1.01, M * .12, 100, 80, ['#2a1e12', '#4c3a24'], t, k * M * .8);
  }

  // ---------- Bagno Vignoni, the pool full ----------
  function tiles(g, x0, x1, y, H, col, r) { // a roof of curved tiles seen from the front, with an uneven ridge
    g.fillStyle = rgba(mixc(col, [30, 26, 22], .4)); poly(g, [[x0 - H * .5, y], [x0 + H * .3, y - H], [x1 - H * .3, y - H], [x1 + H * .5, y]]); g.fill();
    const s = H * .13; for (let j = 0; j < 8; j++) { const yy = y - H * j / 8, a = x0 - H * .5 + H * .8 * j / 8, b = x1 + H * .5 - H * .8 * j / 8; for (let x = a; x < b; x += s) { const v = (r() - .5) * 38; g.fillStyle = rgba([col[0] + v, col[1] + v, col[2] + v]); g.beginPath(); g.ellipse(x + s / 2, yy - H * .02, s * .43, H * .1, 0, Math.PI, TAU); g.fill(); } }
    g.fillStyle = 'rgba(24,22,20,.5)'; g.fillRect(x0 - H * .4, y, x1 - x0 + H * .8, H * .12);
  }
  // Every window of the square: [x, y of its foot, width, height, arched, shutters open]. One list, so that the lamps
  // that come on in the evening sit exactly in the windows painted by day.
  const SQ = (() => { const o = [], a = (...v) => o.push(v); for (let i = 0; i < 6; i++) { a(.1 + i * .125, .265, .034, .062, 1, i % 3 !== 1); a(.1 + i * .125, .145, .032, .062, 0, i % 2); } for (let i = 0; i < 5; i++) a(1.06 + i * .1, .165, .026, .046, 0, i % 2 === 0); a(-.3, .2, .03, .055, 0, 1); a(-.14, .2, .03, .055, 0, 0); a(1.74, .2, .03, .055, 0, 1); a(1.9, .2, .03, .055, 0, 0); return o; })();
  function pool(ctx, w, h, t, k, st, M) {
    const wy = h * .585, tr = M * .3, W = w + tr, x0 = W * .5 - M * .82, dusk = ease(k, .35, .95), X = (v) => x0 + v * M, Y = (v) => wy - v * M;
    const sq = layer(st, 'square', W, h * .6, (g) => {
      const r = rng(5); sky(g, W, h * .6, [[0, '#8fa1a9'], [.6, '#bcc6c3'], [1, '#d6d8cc']]);
      for (let i = 0; i < 14; i++) { const s = h * (.2 + hash(i) * .4); g.globalAlpha = .5; g.drawImage(i % 3 ? PUFF.mist : PUFF.dark, hash(i + 5) * W - s, h * hash(i + 9) * .3 - s * .15, s * 2.4, s * .34); } g.globalAlpha = 1;
      ridge(g, W, h * .6, wy - M * .2, M * .1, 3, 6, '#9fb0a8'); for (let i = 0; i < 9; i++) cypress(g, X(-.6 + i * .33 + hash(i) * .1), wy - M * .2, M * (.12 + hash(i + 3) * .06), [110, 128, 118], r); fog(g, W, wy - M * .16, M * .12, MIST, .5);
      const block = (a, b, H, ch, c, roof) => { stones(g, X(a), Y(H), (b - a) * M, H * M, ch * M, c, r, 24, .4); tiles(g, X(a), X(b), Y(H), roof * M, [128, 112, 98], r); };
      block(-.62, -.03, .27, .012, [164, 152, 126], .04); block(1.58, 2.3, .27, .013, [168, 160, 134], .045);
      stones(g, X(.17), Y(.47), M * .2, M * .12, M * .013, [184, 172, 142], r, 14, .25); tiles(g, X(.17), X(.37), Y(.47), M * .04, [128, 112, 98], r); // the small tower
      block(.02, .86, .37, .0165, [190, 178, 146], .05); block(1.0, 1.52, .235, .011, [154, 142, 118], .045);
      [1.08, 1.17, 1.33, 1.42, .72].forEach((v) => { const b = v < 1 ? .41 : .27; stones(g, X(v), Y(b + .035), M * .026, M * .04, M * .008, [132, 104, 84], r); g.fillStyle = '#6d5c4c'; g.fillRect(X(v) - M * .005, Y(b + .037), M * .036, M * .007); });
      g.fillStyle = 'rgba(120,108,84,.5)'; [.235, .115].forEach((v) => g.fillRect(X(.02), Y(v), M * .84, M * .005));
      SQ.forEach(([a, b, ww, hh, arch, open]) => {
        const x = X(a), y = Y(b), W1 = ww * M, H1 = hh * M; g.strokeStyle = 'rgba(212,202,172,.8)'; g.lineWidth = M * .007; g.fillStyle = '#23292a'; g.beginPath(); g.moveTo(x - W1 / 2, y); g.lineTo(x - W1 / 2, y - H1); if (arch) g.arc(x, y - H1, W1 / 2, Math.PI, 0); else g.lineTo(x + W1 / 2, y - H1); g.lineTo(x + W1 / 2, y); g.closePath(); g.stroke(); g.fill();
        g.fillStyle = '#3c5148'; const sw = open ? W1 * .5 : W1 * .48; [open ? -1 : -.48, open ? .5 : .02].forEach((s) => { g.fillRect(x + s * W1, y - H1, sw, H1); }); g.fillStyle = 'rgba(16,26,22,.45)'; for (let j = 1; j < 9; j++) [open ? -1 : -.48, open ? .5 : .02].forEach((s) => g.fillRect(x + s * W1, y - H1 * j / 9, sw, Math.max(.5, H1 * .03)));
      });
      [.12, .3, .48, .66, .8].forEach((v) => { g.fillStyle = '#2b2a26'; g.beginPath(); g.moveTo(X(v) - M * .022, Y(.02)); g.lineTo(X(v) - M * .022, Y(.075)); g.arc(X(v), Y(.075), M * .022, Math.PI, 0); g.lineTo(X(v) + M * .022, Y(.02)); g.fill(); });
      stones(g, 0, Y(.052), W, M * .046, M * .0105, [150, 144, 124], r, 44, .5); g.fillStyle = '#c0b9a2'; for (let x = 0; x < W; x += M * .05) g.fillRect(x, Y(.056), M * .048, M * .008); // the rubble wall round the water
      g.fillStyle = '#a28e6d'; g.fillRect(0, Y(.008), W, M * .012); g.fillStyle = 'rgba(66,82,58,.6)'; g.fillRect(0, Y(.002), W, M * .004);
    });
    ctx.drawImage(sq, -tr * k, 0, W, h * .6);
    // the water: the square again, upside down, in strips that slide with the ripples and stretch towards us
    ctx.fillStyle = '#6f7f70'; ctx.fillRect(0, wy, w, h - wy);
    const s = sq.height / (h * .6), rows = 84; for (let i = 0; i < rows; i++) { const f = i / rows, dy = f ** 1.25 * (h - wy), d2 = ((i + 1) / rows) ** 1.25 * (h - wy), sy = (wy - dy * 1.02 - (d2 - dy)) * s; if (sy < 0) break; ctx.drawImage(sq, 0, sy, sq.width, Math.max(1, (d2 - dy) * s), -tr * k + Math.sin(i * .9 + t * 1.5) * f * M * .012 + Math.sin(i * .33 - t * .8) * f * M * .01, wy + dy, W, d2 - dy + 1); }
    const wg = ctx.createLinearGradient(0, wy, 0, h); wg.addColorStop(0, 'rgba(112,128,102,.36)'); wg.addColorStop(1, 'rgba(70,92,82,.8)'); ctx.fillStyle = wg; ctx.fillRect(0, wy, w, h - wy);
    ['rgba(222,230,218,.3)', 'rgba(42,58,50,.3)'].forEach((c, q) => { ctx.fillStyle = c; for (let i = 0; i < 130; i++) { const f = hash(i + q * 300) ** 1.7, l = M * (.008 + f * .08) * (.5 + .5 * Math.sin(t * 1.1 + i)); ctx.fillRect(((hash(i + q * 300 + 90) - k * .2 * (1 + f) + 2 + t * .002) % 1) * w, wy + 3 + f * (h - wy), l, .8 + f * 1.8); } });
    for (let i = 0; i < 4; i++) { const cx = w * (.2 + i * .23), cy = wy + (h - wy) * (.2 + hash(i) * .4); ctx.strokeStyle = 'rgba(220,230,216,.35)'; ctx.lineWidth = 1; for (let j = 0; j < 3; j++) { const f = (t * .3 + j / 3 + hash(i + 4)) % 1; ctx.globalAlpha = 1 - f; ctx.beginPath(); ctx.ellipse(cx, cy, M * .07 * f, M * .012 * f, 0, 0, TAU); ctx.stroke(); } } ctx.globalAlpha = 1; // the spring comes up from below
    if (dusk > 0) {
      ctx.fillStyle = `rgba(24,36,50,${(.6 * dusk).toFixed(3)})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
      SQ.forEach(([a, b, ww, hh], i) => {
        if (i % 3 === 1 || i % 7 === 5) return; const l = c01(dusk * 2.4 - hash(i + 2) * 1.3); if (l <= 0) return; const x = X(a) - tr * k, y = Y(b);
        ctx.fillStyle = `rgba(236,164,82,${(l * .85).toFixed(3)})`; ctx.fillRect(x - ww * M * .45, y - hh * M, ww * M * .9, hh * M); glow(ctx, x, y - hh * M * .5, M * .06, [240, 160, 76], .34 * l);
        for (let j = 0; j < 7; j++) { ctx.fillStyle = `rgba(236,160,80,${(l * .2 * (1 - j / 9)).toFixed(3)})`; const q = ww * M * (.6 + j * .13); ctx.fillRect(x - q / 2 + Math.sin(t * 1.4 + j * 1.8 + i) * M * .006, wy + b * M * 1.0 + (j - 2) * M * .02, q, M * .008); }
      }); ctx.globalCompositeOperation = 'source-over';
    }
    // steam: it stands up off the water, leans, and thins
    for (let i = 0; i < 26; i++) { const f = (t * (.035 + hash(i) * .03) + hash(i + 12)) % 1, d = hash(i + 40), q = M * (.16 + d * .2) * (.6 + f), x = ((hash(i + 25) * 1.3 - k * .22 * (1 + d) + 2) % 1.3 - .15) * w + f * M * .08, y = wy + d * M * .16 - f * M * (.2 + d * .12); ctx.globalAlpha = Math.sin(f * Math.PI) * (.55 - .2 * dusk); ctx.drawImage(PUFF.steam, x - q * .6, y - q * .7, q * 1.2, q * 1.4); }
    ctx.globalAlpha = 1; fog(ctx, w, wy + M * .02, M * .05, STEAM, .3 * (1 - dusk * .5));
    // the arcade we stand in, dark against the water: stone posts, a parapet, the beams of its roof
    const gap = M * .98, pw = M * .135, sh = M * 1.05 * k - M * .42, by = h * .9;
    const post = layer(st, 'post', pw * 1.5, h, (g) => {
      const r = rng(66), x = pw * .25; stones(g, x, 0, pw, h, M * .062, [92, 88, 76], r, 20, .6); stones(g, 0, h * .13, pw * 1.5, M * .045, M * .045, [104, 98, 84], r, 14, .5); stones(g, pw * .1, h * .13 + M * .045, pw * 1.3, M * .03, M * .03, [88, 84, 72], r, 14, .5);
      const lg = g.createLinearGradient(0, 0, pw * 1.5, 0); lg.addColorStop(0, 'rgba(210,216,200,.16)'); lg.addColorStop(.3, 'rgba(8,10,10,.25)'); lg.addColorStop(1, 'rgba(6,8,8,.72)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = lg; g.fillRect(0, 0, pw * 1.5, h);
    });
    const roof = layer(st, 'beams', gap, h * .16, (g) => { const r = rng(4); g.fillStyle = '#1b1916'; g.fillRect(0, 0, gap, h * .13); for (let i = 0; i < 8; i++) { g.fillStyle = '#39322a'; g.fillRect(i * gap / 8, h * .05, gap * .045, h * .085); g.fillStyle = 'rgba(180,170,140,.18)'; g.fillRect(i * gap / 8, h * .128, gap * .045, h * .008); } g.fillStyle = '#3f372d'; g.fillRect(0, h * .02, gap, h * .042); for (let i = 0; i < 60; i++) { g.fillStyle = r() > .5 ? 'rgba(10,8,6,.4)' : 'rgba(130,112,86,.16)'; g.fillRect(r() * gap, h * (.02 + r() * .04), gap * .1, 1); } });
    const para = layer(st, 'para', gap, h - by + 2, (g) => { const r = rng(9); stones(g, 0, 0, gap, h - by + 2, M * .04, [76, 76, 66], r, 22, .6); g.fillStyle = '#8b8976'; for (let i = 0; i < 4; i++) g.fillRect(i * gap / 4, 0, gap / 4 - 2, M * .014); const lg = g.createLinearGradient(0, 0, 0, h - by); lg.addColorStop(0, 'rgba(6,8,8,.1)'); lg.addColorStop(1, 'rgba(6,8,8,.75)'); g.fillStyle = lg; g.fillRect(0, M * .014, gap, h); });
    for (let i = -1; i * gap - sh % gap < w + gap; i++) { const x = i * gap - sh % gap; ctx.drawImage(roof, x, 0, gap + 1, h * .16); ctx.drawImage(para, x, by, gap + 1, h - by + 2); }
    for (let i = -1; i * gap - sh < w + gap; i++) ctx.drawImage(post, i * gap - sh + w * .2, 0, pw * 1.5, h);
    if (dusk > 0) { ctx.fillStyle = `rgba(6,10,16,${(.35 * dusk).toFixed(3)})`; ctx.fillRect(0, by, w, h - by); }
  }

  // ---------- the emptied pool, seen from a window above it ----------
  // Metres. X runs along the basin (0…46), Z away from us (0…27), Y up; the paving is at Y = 0, the floor at -1.7.
  const BX = 46, BZ = 27, FL = -1.7, RAIL = 11;
  function view(w, h, M) {
    const cx = 19, cy = 15, cz = -15, ya = .13, pt = .43, f = M * (w < h ? .98 : .86), ox = w * .5, oy = h * (w < h ? .35 : .37), sa = Math.sin(ya), ca = Math.cos(ya), sp = Math.sin(pt), cp = Math.cos(pt);
    return {
      to(X, Y, Z) { const a = X - cx, b = Y - cy, c = Z - cz, x = a * ca - c * sa, z = a * sa + c * ca, y = b * cp + z * sp, d = z * cp - b * sp; return [ox + x * f / d, oy - y * f / d, f / d]; },
      floor(sx, sy) { const x = (sx - ox) / f, y = (oy - sy) / f, dy = y * cp - sp, dz = cp + y * sp; if (dy >= -.02) return null; const q = (FL - cy) / dy, zz = dz * q, xx = x * q; return [cx + xx * ca + zz * sa, cz - xx * sa + zz * ca]; },
    };
  }
  const damp = (x, z) => noise2(x * .22 + 3, z * .3 + 5) * .62 + noise2(x * .7, z * .9 + 20) * .28 + noise2(x * 2.3, z * 2.6) * .1;
  function paintBasin(g, w, h, M) {
    const V = view(w, h, M), P = V.to, r = rng(88);
    sky(g, w, h, [[0, '#b9c4c4'], [1, '#cfd4ca']], 0, h * .2);
    // hills and cypresses behind the village
    ridge(g, w, h, P(20, 0, 62)[1] - M * .015, M * .06, 2.4, 12, '#a3b1a6'); quad(g, [0, P(20, 0, 62)[1] - 2], [w, P(20, 0, 62)[1] - 2], [w, P(20, 0, 44)[1] + M * .02], [0, P(20, 0, 44)[1] + M * .02], '#98a48c');
    for (let i = 0; i < 16; i++) { const [x, y, q] = P(-28 + i * 7, 0, 62); cypress(g, x, y, q * (9 + hash(i) * 5), [104, 122, 112], r); } fog(g, w, P(20, 4, 62)[1], M * .09, MIST, .8);
    // the paving around the basin
    for (let z = 44; z > -13; z -= 1.5) for (let x = -34; x < 84; x += 2) { const v = (r() - .5) * 13; quad(g, P(x, 0, z), P(x + 2.05, 0, z), P(x + 2.05, 0, z + 1.55), P(x, 0, z + 1.55), rgba([134 + v, 131 + v, 117 + v])); }
    // the floor is worked out point by point: pale lime mud, darker where it is damp, sky in the puddles
    const s = .5, W = Math.round(w * s), H = Math.round(h * s), im = g.createImageData(W, H), d = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const q = V.floor(x / s, y / s); if (!q || q[0] < -1 || q[0] > BX + 1 || q[1] < -1 || q[1] > BZ + 1) continue;
      const n = damp(q[0], q[1]), wet = ease(n, .57, .66), dm = ease(n, .4, .6), j = (hash(x * 1.7 + y * 91) - .5) * 9 + (noise2(q[0] * 3, q[1] * 3) - .5) * 20; let c = mixc([158 + j, 151 + j, 126 + j], [98 + j, 100 + j, 82 + j], dm);
      c = mixc(c, mixc([178, 188, 184], [124, 138, 134], c01(q[1] / BZ)), wet * .9); const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    const c = canvas(W, H); c.getContext('2d').putImageData(im, 0, 0); g.save(); poly(g, [P(0, FL, 0), P(BX, FL, 0), P(BX, FL, BZ), P(0, FL, BZ)]); g.clip(); g.drawImage(c, 0, 0, w, h); g.restore();
    // a wall between two points of the plan, in courses of stone
    const wall = (A, B, y0, y1, ch, len, col, vary = 24) => {
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]); quad(g, P(A[0], y0, A[1]), P(B[0], y0, B[1]), P(B[0], y1, B[1]), P(A[0], y1, A[1]), rgba(mixc(col, [30, 30, 26], .45)));
      for (let y = y0; y < y1 - .01; y += ch) for (let q = -r() * len; q < L;) { const l = len * (.6 + r() * .9), a = Math.max(0, q) / L, b = Math.min(L, q + l * .94) / L, v = (r() - .5) * vary, t1 = Math.min(y1, y + ch * .9); q += l; if (b <= a) continue; quad(g, P(mix(A[0], B[0], a), y, mix(A[1], B[1], a)), P(mix(A[0], B[0], b), y, mix(A[1], B[1], b)), P(mix(A[0], B[0], b), t1, mix(A[1], B[1], b)), P(mix(A[0], B[0], a), t1, mix(A[1], B[1], a)), rgba([col[0] + v, col[1] + v, col[2] + v * .8])); }
    };
    const pane = (A, B, a, b, y0, y1, col) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), q = (m, y) => P(mix(A[0], B[0], m / L), y, mix(A[1], B[1], m / L)); quad(g, q(a, y0), q(b, y0), q(b, y1), q(a, y1), col); };
    const roof = (a, b, c1, d1, n) => { quad(g, a, b, c1, d1, '#5d5046'); for (let i = 0; i < n; i++) { const v = (r() - .5) * 26, e = i / n, f = (i + .66) / n, L = (S, T, q) => [mix(S[0], T[0], q), mix(S[1], T[1], q)]; quad(g, L(a, b, e), L(a, b, f), L(d1, c1, f), L(d1, c1, e), rgba([140 + v, 122 + v, 104 + v])); } };
    // the inner faces we can see: far wall, left and right. The old water line is still on them.
    [[[0, BZ], [BX, BZ]], [[0, 0], [0, BZ]], [[BX, BZ], [BX, 0]]].forEach(([A, B], i) => { wall(A, B, FL, .55, .27, .7, i ? [122, 118, 100] : [146, 140, 118], 34); pane(A, B, 0, i ? BZ : BX, FL, -.45, 'rgba(96,98,66,.38)'); pane(A, B, 0, i ? BZ : BX, -.5, -.4, 'rgba(206,196,164,.6)'); });
    [[-.5, BZ, BX + .5, BZ + .5], [-.5, 0, 0, BZ], [BX, 0, BX + .5, BZ]].forEach(([a, b, c1, d1]) => { quad(g, P(a, .55, b), P(c1, .55, b), P(c1, .55, d1), P(a, .55, d1), '#b9b39d'); });
    // houses on the far side, with their windows; then the long tiled roof of the arcade on the right
    const house = (x0, x1, z, H, dp, col, fl) => {
      if (x0 > 19) wall([x0, z + dp], [x0, z], 0, H, .5, 1, mixc(col, [50, 54, 58], .35)); wall([x0, z], [x1, z], 0, H, .42, .95, col); if (x1 < 19) wall([x1, z], [x1, z + dp], 0, H, .5, 1, mixc(col, [50, 54, 58], .35));
      for (let q = 0; q < fl; q++) for (let x = 1.5; x < x1 - x0 - 1.4; x += 2.9) { const y = 1.2 + q * 3.1; pane([x0, z], [x1, z], x - .62, x + .62, y - .1, y + 1.75, 'rgba(208,198,168,.75)'); pane([x0, z], [x1, z], x - .42, x + .42, y, y + 1.6, '#252b2a'); if (r() > .3) { pane([x0, z], [x1, z], x - .95, x - .42, y, y + 1.6, '#41574c'); pane([x0, z], [x1, z], x + .42, x + .95, y, y + 1.6, '#41574c'); } }
      roof(P(x0 - .5, H - .1, z - .6), P(x1 + .5, H - .1, z - .6), P(x1 + .2, H + 2, z + dp / 2), P(x0 - .2, H + 2, z + dp / 2), Math.round((x1 - x0) * 3));
    };
    house(-26, -9, 33, 6.2, 9, [156, 148, 124], 2); house(-6, 17, 32, 9.2, 10, [180, 170, 140], 3); house(21, 37, 32.5, 6.4, 8, [150, 140, 116], 2); house(52, 74, 33, 6, 8, [166, 158, 134], 2);
    for (let z = 26; z >= 0; z -= 5.2) wall([BX + 1.2, z], [BX + 1.2, z + .9], 0, 3, .4, .8, [138, 132, 112]);
    quad(g, P(BX + 1.6, 0, -2), P(BX + 1.6, 0, 27.5), P(BX + 1.6, 3, 27.5), P(BX + 1.6, 3, -2), 'rgba(26,28,28,.72)'); for (let z = 26; z >= 0; z -= 5.2) wall([BX + 1.2, z], [BX + 1.2, z + .9], 0, 3, .4, .8, [146, 140, 118]);
    roof(P(BX + .6, 3, -3), P(BX + .6, 3, 28), P(BX + 5, 5, 28), P(BX + 5, 5, -3), 80);
    // steps down into the basin, and the outlet the water left by
    for (let i = 0; i < 6; i++) { quad(g, P(5, FL + i * .3, BZ - 2.1 + i * .35), P(8, FL + i * .3, BZ - 2.1 + i * .35), P(8, FL + i * .3 + .3, BZ - 2.1 + i * .35), P(5, FL + i * .3 + .3, BZ - 2.1 + i * .35), '#8f8a75'); quad(g, P(5, FL + i * .3 + .3, BZ - 2.1 + i * .35), P(8, FL + i * .3 + .3, BZ - 2.1 + i * .35), P(8, FL + i * .3 + .3, BZ - 1.75 + i * .35), P(5, FL + i * .3 + .3, BZ - 1.75 + i * .35), '#c0b9a1'); }
    pane([0, BZ], [BX, BZ], 30, 30.9, FL, FL + .5, '#2a2d29');
  }
  function basin(ctx, w, h, t, q, st, M) { // q: how much of the track is laid
    ctx.drawImage(layer(st, 'basin', w, h, (g) => paintBasin(g, w, h, M)), 0, 0, w, h);
    const V = st.L.view ||= view(w, h, M), P = V.to, line = (a, b, wd, c) => { const A = P(...a), B = P(...b); ctx.strokeStyle = c; ctx.lineWidth = Math.max(.7, wd * (A[2] + B[2]) / 2); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); };
    // light moving on the puddles
    const gl = st.L.glints ||= (() => { const o = [], r = rng(3); for (let i = 0; i < 1600 && o.length < 90; i++) { const x = r() * BX, z = r() * BZ; if (damp(x, z) > .63) o.push([...P(x, FL, z), r() * 9]); } return o; })();
    ctx.fillStyle = 'rgba(232,240,236,.6)'; gl.forEach(([x, y, s, ph]) => { const a = Math.sin(t * 1.2 + ph); if (a > 0) ctx.fillRect(x, y, s * 1.1 * a, 1); });
    // the track: sleepers and two rails, from the left wall to the right one
    const end = mix(20, BX - 1, q); ctx.lineCap = 'butt';
    for (let x = 1; x < end; x += .95) line([x, FL + .05, RAIL - .75], [x, FL + .05, RAIL + .75], .24, '#5f4c36');
    [-.42, .42].forEach((o) => { line([1, FL + .03, RAIL + o - .1], [end, FL + .03, RAIL + o - .1], .1, 'rgba(30,28,22,.5)'); line([1, FL + .16, RAIL + o], [end, FL + .16, RAIL + o], .09, '#cfd3cf'); });
    const who = (X, Z, o = {}, H = 1.72) => { const [x, y, s] = P(X, FL, Z); ctx.fillStyle = 'rgba(20,22,18,.35)'; ctx.beginPath(); ctx.ellipse(x + s * .35, y, s * .6, s * .15, 0, 0, TAU); ctx.fill(); human(ctx, x, y, H * s, { color: '#2a2f33', ...o }); return [x, y, s]; };
    // lengths of rail still to be laid, two people bringing one; a third kneels at the joint
    for (let i = 0; i < 4; i++) if (q < .9 - i * .2) line([33 + i * .3, FL + .15, 15 + i * .5], [39 + i * .3, FL + .15, 15 + i * .5], .1, '#b9beba');
    const cx = mix(29, 41, q), st1 = q * 8; who(cx, RAIL + 1.5, { walk: st1, coat: .2 }); who(cx + 4, RAIL + 1.5, { walk: st1 + .4, color: '#3d3a30' }); if (q < 1) line([cx - .4, FL + 1.05, RAIL + 1.4], [cx + 4.5, FL + 1.05, RAIL + 1.4], .1, '#d5d9d4'); who(end - .4, RAIL - 1.1, { color: '#33302a', dir: 1 }, 1.15);
    // the camera on its dolly, tried out along the track already down: one looks, one pushes
    const dx = 12 + 4.5 * Math.sin(q * 5), [ax, ay, s] = P(dx, FL + .2, RAIL);
    ctx.fillStyle = '#23262a'; ctx.fillRect(ax - s * .95, ay - s * .34, s * 1.9, s * .22); [-.7, .7].forEach((o) => { ctx.beginPath(); ctx.arc(ax + o * s, ay - s * .06, s * .15, 0, TAU); ctx.fill(); });
    human(ctx, ax - s * .5, ay - s * .3, s * 1.45, { color: '#30363a', dir: 1 }); ctx.strokeStyle = '#1b1d20'; ctx.lineWidth = Math.max(1, s * .08); ctx.beginPath(); [-.2, .08, .36].forEach((o) => { ctx.moveTo(ax + s * .3, ay - s * 1.25); ctx.lineTo(ax + s * (.22 + o), ay - s * .3); }); ctx.stroke();
    ctx.fillStyle = '#15171a'; ctx.fillRect(ax - s * .05, ay - s * 1.62, s * .7, s * .36); ctx.beginPath(); ctx.arc(ax + s * .06, ay - s * 1.72, s * .19, 0, TAU); ctx.arc(ax + s * .42, ay - s * 1.72, s * .19, 0, TAU); ctx.fill(); ctx.fillRect(ax + s * .62, ay - s * 1.53, s * .25, s * .2);
    who(dx - 1.9, RAIL, { walk: q * 9, color: '#3a332c' });
    // the rest of the crew: sweeping the last water out, a bucket, two talking, one with a coil of cable
    const [bx, by, bs] = who(24, 5, { color: '#39424a' }), sw = Math.sin(t * 1.3) * .5; ctx.strokeStyle = '#8b744f'; ctx.lineWidth = Math.max(1, bs * .06); ctx.beginPath(); ctx.moveTo(bx + bs * .1, by - bs * 1.1); ctx.lineTo(bx + bs * (.9 + sw), by); ctx.stroke();
    const [ux, uy, us] = who(30, 21, { walk: t * .5, dir: -1 }); ctx.fillStyle = '#7d8a8c'; ctx.fillRect(ux - us * .4, uy - us * .75, us * .3, us * .32);
    who(8, 18, { coat: .7 }); who(9.3, 18.3, { dir: -1, color: '#4a4036' }); who(37, 6, { color: '#2e3a36' }); const [kx, ky, ks] = P(35.6, FL, 5.6); ctx.strokeStyle = '#1e2020'; ctx.lineWidth = Math.max(.8, ks * .05); [.5, .38, .26].forEach((o) => { ctx.beginPath(); ctx.ellipse(kx, ky, ks * o, ks * o * .4, 0, 0, TAU); ctx.stroke(); });
    [[14, .2], [15.4, .6], [33, .1]].forEach(([x, c]) => { const [a, b, z] = P(x, .55, BZ + 1); human(ctx, a, b, z * 1.5, { color: '#343a3c', coat: c }); }); // people of the village, watching over the wall
    for (let i = 0; i < 9; i++) { const f = (t * .04 + hash(i)) % 1, [x, y, z] = P(4 + hash(i + 3) * 38, FL + f * 4, 4 + hash(i + 6) * 20), m = z * (3 + f * 4); ctx.globalAlpha = .3 * Math.sin(f * Math.PI); ctx.drawImage(PUFF.steam, x - m / 2, y - m / 2, m, m); } ctx.globalAlpha = 1; // the ground is still warm
  }
  // The window: opening [left, right, top, back edge of the sill], and where the candle and the water on the sill are.
  const opening = (w, h, M) => (w < h ? { l: w * .1, r: w * .9, t: h * .1, b: h * .57, cx: w * .66, cy: h * .655, H: M * .17, px: w * .4, py: h * .715, pa: w * .36, pb: h * .04 } : { l: w * .17, r: w * .87, t: h * .07, b: h * .66, cx: w * .7, cy: h * .765, H: M * .2, px: w * .64, py: h * .885, pa: M * .37, pb: M * .072 });
  const archPath = (g, o, e = 0) => { const m = (o.l + o.r) / 2, s = (o.r - o.l) * .1; g.beginPath(); g.moveTo(o.l - e, o.b); g.lineTo(o.l - e, o.t + s); g.quadraticCurveTo(m, o.t - s - e, o.r + e, o.t + s); g.lineTo(o.r + e, o.b); g.closePath(); };
  function paintWindow(g, w, h, M, warm) {
    const o = opening(w, h, M), r = rng(29), T = (c) => (warm ? [c[0] * 1.75, c[1] * 1.22, c[2] * .78] : c), dp = Math.min(M * .11, o.l * .8);
    stones(g, 0, 0, w, h, M * .085, T([74, 78, 78]), r, 18, .55);
    // the thickness of the wall: jambs and lintel turn in towards the opening
    g.save(); archPath(g, o, dp); g.clip(); stones(g, 0, 0, w, h, M * .06, T([94, 98, 96]), r, 16, .45); const lg = g.createLinearGradient(o.l - dp, 0, o.r + dp, 0); lg.addColorStop(0, 'rgba(8,10,12,.65)'); lg.addColorStop(dp / (o.r - o.l + 2 * dp), 'rgba(8,10,12,0)'); lg.addColorStop(1 - dp / (o.r - o.l + 2 * dp), 'rgba(8,10,12,.12)'); lg.addColorStop(1, 'rgba(8,10,12,.7)'); g.fillStyle = lg; g.fillRect(0, 0, w, h); g.restore();
    // the sill: long worn slabs, wet
    const sg = g.createLinearGradient(0, o.b, 0, h); sg.addColorStop(0, rgba(T([128, 134, 132]))); sg.addColorStop(.6, rgba(T([92, 96, 94]))); sg.addColorStop(1, rgba(T([50, 54, 54]))); g.fillStyle = sg; poly(g, [[o.l - dp * .2, o.b], [o.r + dp * .2, o.b], [w * 1.12, h], [-w * .12, h]]); g.fill();
    g.save(); g.clip(); for (let i = 0; i < 5200; i++) { const f = r() ** .8, y = o.b + f * (h - o.b), q = 1 + f * 5; g.fillStyle = r() > .5 ? rgba(T([150, 156, 152]), .16) : 'rgba(16,18,18,.22)'; g.beginPath(); g.ellipse(r() * w, y, q * (1 + r() * 2), q * .4, 0, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(14,16,16,.75)'; g.lineWidth = M * .005; [.24, .52, .83].forEach((v) => { g.beginPath(); g.moveTo(mix(o.l, o.r, v), o.b); g.lineTo(mix(-w * .12, w * 1.12, v), h); g.stroke(); }); g.lineWidth = M * .0016; for (let i = 0; i < 7; i++) { let x = r() * w, y = o.b + r() * (h - o.b); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (r() - .3) * M * .03; y += (r() - .4) * M * .012; g.lineTo(x, y); } g.stroke(); } // joints and cracks
    g.restore(); g.fillStyle = rgba(T([176, 182, 178]), .5); g.fillRect(o.l, o.b, o.r - o.l, M * .004);
    if (warm) { g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(o.cx, o.cy - o.H * 1.1, 0, o.cx, o.cy - o.H * 1.1, M * .78); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(.25, 'rgba(0,0,0,.72)'); m.addColorStop(.6, 'rgba(0,0,0,.22)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; archPath(g, o); g.fill(); g.globalCompositeOperation = 'source-over';
  }
  // A flame standing on (x, y), H high; lean bends it, life takes it from a spark to full.
  function flame(ctx, x, y, H, t, lean, life) {
    const n = noise1(t * 3.1), hh = H * life * (.9 + .16 * n) * (1 - Math.abs(lean) * .4), tx = x + (lean + (noise1(t * 2.2 + 9) - .5) * .12) * H, ty = y - hh, W = H * .15 * (.5 + .5 * life) * (1 + Math.abs(lean) * .3);
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, x + lean * H * .3, y - hh * .5, H * 3.4, [255, 158, 62], .3 * life); glow(ctx, x + lean * H * .3, y - hh * .5, H * 1.2, [255, 190, 104], .5 * life); ctx.globalCompositeOperation = 'source-over';
    [[1, '#e8842a', .85], [.82, '#ffb84e', 1], [.58, '#fff0c0', 1]].forEach(([k, c, a]) => { const X = mix(x, tx, k), Y = mix(y, ty, k), q = W * k; ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(X, Y); ctx.bezierCurveTo(mix(x, X, .55) + q * .7, y - hh * k * .55, x + q * 1.25, y - hh * .12, x, y); ctx.bezierCurveTo(x - q * 1.25, y - hh * .12, mix(x, X, .55) - q * .7, y - hh * k * .55, X, Y); ctx.fill(); });
    ctx.globalAlpha = .6; ctx.fillStyle = '#5f86b8'; ctx.beginPath(); ctx.ellipse(x, y - H * .035, W * .5, H * .04, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
  const lifeAt = (p) => (p < .64 ? 1 - ease(p, .603, .614) : ease(p, .66, .676));
  const gustAt = (p) => Math.min(ease(p, .578, .606), 1 - ease(p, .618, .64)) + .45 * Math.min(ease(p, .688, .7), 1 - ease(p, .705, .72));
  function windowShot(ctx, w, h, t, p, st, M) {
    const o = opening(w, h, M), q = ease(p, .43, .6), back = ease(p, .475, .565), near = ease(p, .575, .735), dusk = ease(p, .5, .6), g = gustAt(p), life = lifeAt(p), lit = life * (.88 + .12 * noise1(t * 4)) * (1 - g * .25);
    const Z = mix(2.7, 1, back) * (1 + near * .28), fx = mix(w * .5, o.cx, near), fy = mix((o.t + o.b) / 2, o.cy, near), tx = mix(fx, w * .6, near * .3);
    ctx.save(); const bz = mix(1.12, 1, back) * (1 + near * .1); ctx.translate(w * .5, h * .4); ctx.scale(bz, bz); ctx.translate(-w * .5 - (1 - back) * M * .03, -h * .4); basin(ctx, w, h, t, q, st, M); ctx.restore();
    if (dusk > 0) { ctx.fillStyle = `rgba(16,26,40,${(.76 * dusk).toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
    if (back <= 0) return;
    ctx.save(); ctx.translate(tx, fy); ctx.scale(Z, Z); ctx.translate(-fx, -fy);
    const dark = layer(st, 'win', w, h, (c) => paintWindow(c, w, h, M, false)), warm = layer(st, 'winLit', w, h, (c) => paintWindow(c, w, h, M, true));
    ctx.drawImage(dark, 0, 0, w, h);
    ctx.fillStyle = `rgba(8,12,20,${(.5 * dusk).toFixed(3)})`; ctx.beginPath(); ctx.rect(-w, -h, w * 3, h * 3); { const m = (o.l + o.r) / 2, s = (o.r - o.l) * .1; ctx.moveTo(o.l, o.b); ctx.lineTo(o.l, o.t + s); ctx.quadraticCurveTo(m, o.t - s, o.r, o.t + s); ctx.lineTo(o.r, o.b); ctx.closePath(); } ctx.fill('evenodd');
    ctx.globalAlpha = c01(lit * (.35 + .65 * dusk)); ctx.drawImage(warm, 0, 0, w, h); ctx.globalAlpha = 1;
    // the water on the sill: evening sky, the flame, and when the flame is gone, the house in Russia
    ctx.save(); puddle(ctx, o.px, o.py, o.pa, o.pb, 17); ctx.strokeStyle = 'rgba(8,10,12,.5)'; ctx.lineWidth = M * .008; ctx.stroke(); ctx.clip();
    const pg = ctx.createLinearGradient(0, o.py - o.pb, 0, o.py + o.pb); pg.addColorStop(0, '#26323c'); pg.addColorStop(1, '#53646c'); ctx.fillStyle = pg; ctx.fillRect(o.px - o.pa * 1.3, o.py - o.pb * 1.3, o.pa * 2.6, o.pb * 2.6);
    const home = Math.min(ease(p, .612, .632), 1 - .8 * ease(p, .664, .69));
    if (home > 0) {
      const iw = o.pa * 2.5, ih = o.pb * 2.5, im = layer(st, 'home', iw, ih, (c) => {
        const u = Math.min(ih * .74, iw * .24); sky(c, iw, ih, [[0, '#bda57a'], [1, '#ead9b0']]); c.fillStyle = '#8a7350'; for (let i = 0; i < 60; i++) { const x = hash(i) * iw, q2 = ih * (.1 + hash(i + 4) * .09); poly(c, [[x - q2 * .25, ih * .8], [x, ih * .8 - q2], [x + q2 * .25, ih * .8]]); c.fill(); } c.fillStyle = '#6e5636'; c.fillRect(0, ih * .8, iw, ih);
        c.strokeStyle = '#3c2c1a'; c.lineWidth = 1.4; [.12, .27, .8].forEach((v) => { c.beginPath(); c.moveTo(iw * v, ih * .86); c.lineTo(iw * v, ih * .12); c.moveTo(iw * v - ih * .07, ih * .18); c.lineTo(iw * v + ih * .07, ih * .18); c.stroke(); }); izba(c, iw * .4, ih * .86, u);
      }, 2), n = 26; ctx.globalAlpha = home;
      for (let i = 0; i < n; i++) ctx.drawImage(im, 0, im.height * (1 - (i + 1) / n), im.width, im.height / n, o.px - iw / 2 + Math.sin(i * .8 + t * 1.6) * M * (.0012 + g * .005), o.py - ih / 2 + i * ih / n, iw, ih / n + 1); // upside down, as water shows it
      ctx.globalAlpha = 1;
    }
    if (lit > 0) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const f = i / 16, ww = M * (.012 + .02 * noise1(t * 2 + i * 3)) * (1 + g); ctx.fillStyle = `rgba(255,178,84,${(.6 * lit * (1 - f * .6)).toFixed(3)})`; ctx.fillRect(o.cx - ww / 2 + Math.sin(t * 1.7 + i * 1.4) * M * .004 * (1 + g * 3), o.py - o.pb + f * o.pb * 2, ww, o.pb * .085); } ctx.globalCompositeOperation = 'source-over'; }
    for (let i = 0; i < 3; i++) { const n = t * .45 + i / 3, f = n % 1, e = Math.floor(n), x = o.px + (hash(e + i * 5) - .5) * o.pa * 1.3, y = o.py + (hash(e * 3 + i) - .5) * o.pb; ctx.strokeStyle = `rgba(226,226,208,${(.4 * (1 - f)).toFixed(3)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, f * M * .07, f * M * .014, 0, 0, TAU); ctx.stroke(); } ctx.restore();
    // the candle: a used stub in its own wax
    const { cx, cy, H } = o, cw = H * .17, top = cy - H * .78, wax = mixc([92, 98, 104], [238, 206, 150], lit * .9 + (1 - dusk) * .5);
    ctx.fillStyle = 'rgba(6,8,10,.45)'; ctx.beginPath(); ctx.ellipse(cx + cw * .25, cy + H * .012, cw * 1.9, H * .055, 0, 0, TAU); ctx.fill(); ctx.fillStyle = rgba(mixc(wax, [40, 40, 44], .3)); puddle(ctx, cx, cy, cw * 1.45, H * .05, 5); ctx.fill();
    const bg = ctx.createLinearGradient(cx - cw, 0, cx + cw, 0); bg.addColorStop(0, rgba(mixc(wax, [30, 32, 38], .5))); bg.addColorStop(.4, rgba(wax)); bg.addColorStop(1, rgba(mixc(wax, [24, 26, 32], .62))); ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(cx - cw * .5, cy); ctx.lineTo(cx - cw * .47, top); ctx.quadraticCurveTo(cx, top + H * .05, cx + cw * .47, top - H * .012); ctx.lineTo(cx + cw * .52, cy); ctx.quadraticCurveTo(cx, cy + H * .04, cx - cw * .5, cy); ctx.fill();
    ctx.lineCap = 'round'; [[-.4, .3, .1], [-.16, .52, .13], [.2, .24, .1], [.42, .62, .12]].forEach(([a, l, d]) => { ctx.strokeStyle = rgba(mixc(wax, a < 0 ? [255, 244, 214] : [60, 54, 50], .2)); ctx.lineWidth = cw * d * 1.5; ctx.beginPath(); ctx.moveTo(cx + a * cw, top + H * .02); ctx.lineTo(cx + a * cw * 1.06, top + H * l); ctx.stroke(); });
    if (lit > 0) { ctx.globalCompositeOperation = 'lighter'; const wg = ctx.createLinearGradient(0, top, 0, top + H * .34); wg.addColorStop(0, `rgba(255,170,76,${(.6 * lit).toFixed(3)})`); wg.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = wg; ctx.fillRect(cx - cw * .47, top + H * .01, cw * .94, H * .33); ctx.globalCompositeOperation = 'source-over'; } // wax lets the light through
    ctx.fillStyle = rgba(mixc(wax, [255, 236, 190], .3)); ctx.beginPath(); ctx.ellipse(cx, top, cw * .47, H * .026, -.04, 0, TAU); ctx.fill(); ctx.strokeStyle = '#17110d'; ctx.lineWidth = H * .013; ctx.beginPath(); ctx.moveTo(cx, top + H * .01); ctx.quadraticCurveTo(cx, top - H * .04, cx + H * .012, top - H * .065); ctx.stroke();
    if (life > .01) flame(ctx, cx + H * .008, top - H * .035, H * .42, t, -g * .95 + g * .25 * Math.sin(t * 9), life);
    else { glow(ctx, cx + H * .012, top - H * .065, H * .04, [255, 90, 30], .9 * (1 - ease(p, .614, .64))); }
    const sm = Math.min(ease(p, .608, .616), 1 - ease(p, .645, .664)); if (sm > 0) { // smoke from the wick
      for (let q2 = 0; q2 < 2; q2++) { ctx.strokeStyle = `rgba(206,212,214,${(.17 * sm).toFixed(3)})`; ctx.lineWidth = H * (.02 + q2 * .035); ctx.beginPath(); for (let i = 0; i <= 26; i++) { const f = i / 26, x = cx - f * H * .4 * g + Math.sin(f * 7 - t * 1.5 + q2 * .4) * H * .13 * f, y = top - H * (.07 + f * 1.5); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); } }
    ctx.restore();
    if (g > 0) flecks(ctx, w, h, { n: 90, seed: 44, color: 'rgba(200,214,220,.5)', size: 1, fall: .22, drift: -1.5, len: M * .008, t, alpha: g }); // fine rain, blown in
  }

  // ---------- San Galgano ----------
  // Metres. The arcades run left to right: the near one at Z = 0, the far one at Z = 9, the outer wall of the far aisle
  // at Z = 14. We start in the near aisle, drift sideways, pass through an arch into the nave and look up.
  const BAY = 5.6, BAYS = 7, TOP = 17, PX = 62, EYE = 1.7;
  const lancet = (g, x, y, W, H) => { g.moveTo(x - W / 2, y); g.lineTo(x - W / 2, y - H * .66); g.quadraticCurveTo(x - W * .46, y - H * .86, x, y - H); g.quadraticCurveTo(x + W * .46, y - H * .86, x + W / 2, y - H * .66); g.lineTo(x + W / 2, y); g.closePath(); };
  function paintNave(g) {
    const W = BAY * BAYS, r = rng(51), Y = (v) => TOP - v, brick = [138, 106, 86], stone = [156, 146, 122];
    stones(g, 0, 0, W, Y(8.7), .16, brick, r, 26, .3); stones(g, 0, Y(8.7), W, 8.7, .36, stone, r, 26, .4);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * 8, q = .5 + r() * 1.2; stones(g, x, y, q * 1.8, q, .16, mixc(brick, stone, r() * .5), r, 26, .3); } // repairs in other stone
    for (let i = 0; i <= BAYS; i++) {
      const x = i * BAY; g.strokeStyle = '#c0b596'; g.lineWidth = .34; g.beginPath(); lancet(g, x + BAY / 2, TOP, 3.7, 7.6); g.stroke(); g.strokeStyle = 'rgba(60,50,40,.6)'; g.lineWidth = .06; g.beginPath(); lancet(g, x + BAY / 2, TOP, 4.15, 7.9); g.stroke();
      g.strokeStyle = '#a99c80'; g.lineWidth = .22; g.beginPath(); lancet(g, x + BAY / 2, Y(10.4), 1.5, 4.3); g.stroke();
      // the shafts that once carried the vault: three round columns side by side, with leaf capitals
      [-.3, 0, .3].forEach((o, j) => { const cg = g.createLinearGradient(x + o - .16, 0, x + o + .16, 0); cg.addColorStop(0, '#8d846c'); cg.addColorStop(.35, '#cbc1a4'); cg.addColorStop(1, '#5e5747'); g.fillStyle = cg; g.fillRect(x + o - .16, Y(j === 1 ? 13 : 9), .32, j === 1 ? 13 : 9); });
      g.fillStyle = 'rgba(50,44,36,.35)'; for (let y = 0; y < 13; y += .55) g.fillRect(x - .46, Y(y), .92, .03);
      [[4.9, .62], [8.8, .55], [13, .4]].forEach(([y, q]) => { g.fillStyle = '#cfc4a6'; poly(g, [[x - q, Y(y + .5)], [x + q, Y(y + .5)], [x + q * .7, Y(y)], [x - q * .7, Y(y)]]); g.fill(); g.fillStyle = 'rgba(70,58,44,.55)'; for (let j = -3; j < 4; j++) { g.beginPath(); g.ellipse(x + j * q * .27, Y(y + .22), .05, .15, j * .15, 0, TAU); g.fill(); } g.fillStyle = '#a89d82'; g.fillRect(x - q * 1.1, Y(y + .62), q * 2.2, .13); });
      g.fillStyle = '#a69b80'; g.fillRect(x - .75, Y(.45), 1.5, .45);
    }
    g.fillStyle = '#c2b799'; g.fillRect(0, Y(9.15), W, .2); g.fillStyle = 'rgba(40,34,28,.5)'; g.fillRect(0, Y(8.95), W, .12);
    for (let i = 0; i < 1300; i++) { g.fillStyle = r() > .6 ? 'rgba(196,204,176,.16)' : 'rgba(34,32,26,.13)'; g.beginPath(); g.ellipse(r() * W, r() * TOP, .03 + r() * .09, .04 + r() * .13, 0, 0, TAU); g.fill(); } // lichen and stains
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); for (let i = 0; i < BAYS; i++) { lancet(g, (i + .5) * BAY, TOP, 3.4, 7.4); lancet(g, (i + .5) * BAY, Y(10.4), 1.3, 4.1); } g.fill();
    g.beginPath(); g.moveTo(0, -1); g.lineTo(W, -1); for (let x = W; x >= 0; x -= .28) g.lineTo(x, .1 + noise1(x * .5) * 1.5 + noise1(x * 3) * .35); g.lineTo(0, 0); g.fill(); g.globalCompositeOperation = 'source-over'; // where the roof was
    g.strokeStyle = '#6f7f4c'; g.lineWidth = .035; for (let i = 0; i < 260; i++) { const x = r() * W, y = .15 + noise1(x * .5) * 1.5 + noise1(x * 3) * .35; g.beginPath(); g.moveTo(x, y + .1); g.lineTo(x + (r() - .5) * .3, y - .1 - r() * .4); g.stroke(); } // grass on top of the wall
  }
  function abbey(ctx, w, h, t, k, st, M) {
    const f = M * .84, camX = keyv([[0, 10.6], [.34, 14], [.5, 14.2], [1, 16.6]], k, true)[0], camZ = mix(-4.6, .5, ease(k, .1, .62)), tilt = ease(k, .5, .97), eye = h * .64 + tilt * M * 1.42, W = BAY * BAYS;
    const nave = layer(st, 'nave', W, TOP, paintNave, PX);
    const tone = (name, c, a) => { if (!st.L[name]) { const q = canvas(nave.width, nave.height), g = q.getContext('2d'); g.drawImage(nave, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(c, a); g.fillRect(0, 0, q.width, q.height); st.L[name] = q; } return st.L[name]; };
    const plane = (im, z, ww, hh, x0 = 0) => { const s = f / (z - camZ); ctx.drawImage(im, w * .5 + (x0 - camX) * s, eye - (hh - EYE) * s, ww * s, hh * s); };
    const sk = layer(st, 'aSky', w, h * 1.7, (g) => { sky(g, w, h * 1.7, [[0, '#8397a3'], [.5, '#b3c0c2'], [1, '#dcdfd6']], 0, h * 1.7); for (let i = 0; i < 34; i++) { const s = M * (.3 + hash(i) * .5); g.globalAlpha = .6; g.drawImage(i % 3 ? PUFF.mist : PUFF.dark, hash(i + 5) * w * 1.3 - s, hash(i + 9) * h * 1.5 - s * .2, s * 2.6, s * .55); } g.globalAlpha = 1; });
    ctx.drawImage(sk, 0, -h * .7 * (1 - tilt), w, h * 1.7);
    if (eye < h * 1.6) { // the outer wall of the far aisle, its windows full of morning
      plane(layer(st, 'aisle', W, 7, (g) => { const r = rng(15); stones(g, 0, 0, W, 7, .3, [96, 92, 80], r, 18, .45); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); for (let i = 0; i < BAYS; i++) lancet(g, (i + .5) * BAY, 4.9, 1, 3.3); g.fill(); g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#a79f88'; g.lineWidth = .12; g.beginPath(); for (let i = 0; i < BAYS; i++) lancet(g, (i + .5) * BAY, 4.9, 1.1, 3.4); g.stroke(); }, 40), 14, W, 7);
      fog(ctx, w, eye - f * .05, M * .3, MIST, .3);
    }
    // the floor: pale gravel with grass coming through, laid in rows from the far wall to our feet
    const y0 = eye + EYE * f / (14 - camZ); if (y0 < h) {
      const fl = layer(st, 'gravel', W, 24, (g) => { const r = rng(35); g.fillStyle = '#8f8d7f'; g.fillRect(0, 0, W, 24); for (let i = 0; i < 30000; i++) { const v = 105 + r() * 90; g.fillStyle = rgba([v, v * .98, v * .88], .5); g.fillRect(r() * W, r() * 24, .05 + r() * .06, .04 + r() * .04); } for (let i = 0; i < 9000; i++) { const x = r() * W, z = r() * 24; if (noise2(x * .5 + 7, z * .7) < .6 && Math.abs(z - 8.6) > .8 && Math.abs(z - 17.6) > .8) continue; g.fillStyle = ['rgba(96,122,64,.55)', 'rgba(70,94,50,.55)', 'rgba(132,150,86,.45)'][r() * 3 | 0]; g.fillRect(x, z, .05, .16); } }, 36), step = 3, q = fl.height / 24;
      for (let y = Math.max(0, y0); y < h; y += step) { const z = EYE * f / (y + step / 2 - eye), s = f / z, v = z + camZ + 9.4; if (v < 0 || v > 23.9) { if (v < 0) { ctx.fillStyle = '#6d6c60'; ctx.fillRect(0, y, w, h - y); break; } continue; } ctx.drawImage(fl, 0, (23.9 - v) * q, fl.width, 1, w * .5 - camX * s, y, W * s, step + 1); }
    }
    plane(tone('naveBack', [44, 44, 42], .62), 9.9, W, TOP); plane(tone('naveMid', [58, 54, 48], .42), 9.45, W, TOP); plane(nave, 9, W, TOP); // three slices give the arches their thickness
    // light falls into the nave from where the roof was
    ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x = w * (.1 + i * .27) - (camX - 14) * M * .06, a = .075 * (.7 + .3 * Math.sin(t * .23 + i * 2)) * (1 - tilt); if (a <= 0) break; const lg = ctx.createLinearGradient(x, 0, x + M * .3, h * .9); lg.addColorStop(0, `rgba(240,236,210,${a})`); lg.addColorStop(1, 'rgba(240,236,210,0)'); ctx.fillStyle = lg; poly(ctx, [[x, 0], [x + M * .16, 0], [x + M * .5, h * .9], [x + M * .16, h * .9]]); ctx.fill(); } ctx.globalCompositeOperation = 'source-over';
    fog(ctx, w, eye + f * .12, M * .1, MIST, .4); banks(ctx, w, eye + f * .13, M * .45, 6, t, .7, PUFF.mist, 71, camX * .04);
    // the near arcade, dark, until we have gone through it
    [[1.0, 'naveIn', .74], [.5, 'naveIn2', .66], [0, 'naveNear', .8]].forEach(([z, n, a]) => { const d = z - camZ; if (d < .35) return; ctx.globalAlpha = seg(d, .35, 1.1); plane(tone(n, [18, 19, 20], a), z, W, TOP); }); ctx.globalAlpha = 1;
    // swifts over the open nave
    ctx.strokeStyle = '#2b3033'; ctx.lineWidth = Math.max(1, M * .0022); ctx.lineCap = 'round'; ctx.beginPath();
    if (tilt > .1) for (let i = 0; i < 15; i++) { const a = t * (.16 + hash(i) * .1) + hash(i + 2) * TAU, x = w * .5 + Math.cos(a) * w * (.16 + hash(i + 5) * .3), y = eye - M * (1.55 + hash(i + 8) * .42) + Math.sin(a * 2) * M * .06, s = M * (.008 + hash(i + 3) * .011), fl = Math.sin(t * 9 + i * 2) * .5 * (Math.sin(t * .7 + i) > 0 ? 1 : .15); ctx.moveTo(x - s, y - s * (.35 + fl)); ctx.quadraticCurveTo(x - s * .3, y - s * .25, x, y); ctx.quadraticCurveTo(x + s * .3, y - s * .25, x + s, y - s * (.35 + fl)); }
    ctx.stroke();
  }

  // wind that rises and falls; the kit's swell() stops dead, which wind does not
  function gust(g = .1) {
    if (!Sound.live()) return;
    const c = Sound.ctx, t0 = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain();
    s.buffer = Sound.noise(); s.loop = true; f.type = 'lowpass'; f.frequency.value = 480;
    v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(g, t0 + 1.4); v.gain.linearRampToValueAtTime(0, t0 + 4);
    s.connect(f); f.connect(v); v.connect(Sound.master); s.start(t0); s.stop(t0 + 4.1);
  }

  SCENES.candle = {
    len: 1000,
    rest: .56,
    init(el, st) {
      st.L = {};
      st.k = kit(el, {
        label: 'Tuscan hills in fog with cypresses and a white road; in sepia, a log house in a wet field in Russia; the steaming stone pool of Bagno Vignoni; the same pool emptied, a film crew laying a camera track across it, seen from a window where one candle burns, goes out and is lit again; the roofless abbey of San Galgano; and the house in Russia at dusk with one window lit.',
        kicker: 'Nostalghia · one take · Tuscany, and a house in Russia',
        beats: [
          [.01, .122, 'Nostalghia was the first film Tarkovsky made outside the Soviet Union. He wrote it with Tonino Guerra and filmed it in Italy.'],
          [.16, .212, 'Its subject is a Russian in Italy who cannot stop thinking of home.'],
          [.214, .264, 'Italy is in colour. Russia is in sepia.'],
          [.3, .402, 'Bagno Vignoni, in Tuscany. The village square is a stone pool of hot spring water.'],
          [.442, .575, 'In the film’s best-known shot, a man carries a lit candle across the emptied pool, in one unbroken take.'],
          [.608, .715, 'When the flame goes out, he walks back and starts again.'],
          [.76, .815, 'San Galgano, an abbey that lost its roof long ago.'],
          [.817, .87, 'The film’s last image is set inside its walls.'],
          [.91, .99, 'The film is dedicated to the memory of his mother.'],
        ],
      });
    },
    frame(p, t, el, st) {
      const { w, h, dpr } = st.k.size(), { ctx } = st.k, key = `${w}|${h}|${dpr}`, M = Math.min(h, w * 1.3);
      if (st.key !== key) { st.key = key; st.dpr = dpr; st.L = {}; }
      if (p < .14) tuscany(ctx, w, h, t, seg(p, -.02, .16), st, M);
      else if (p < .28) russia(ctx, w, h, t, seg(p, .12, .3), 0, 1, st, M);
      else if (p < .42) pool(ctx, w, h, t, seg(p, .26, .44), st, M);
      else if (p < .74) windowShot(ctx, w, h, t, p, st, M);
      else if (p < .885) abbey(ctx, w, h, t, seg(p, .73, .885), st, M);
      else { const up = 1 - ease(p, .88, .93); ctx.save(); ctx.translate(0, up * h * .48); russia(ctx, w, h, t, .5, 1 - up * .3, 1 + .4 * ease(p, .915, 1), st, M); ctx.restore(); }
      veil(ctx, w, h, t, p, .14, mixc(MIST, DUST, ease(p, .13, .15)), PUFF.mist);
      veil(ctx, w, h, t, p, .28, mixc(DUST, STEAM, ease(p, .27, .29)), PUFF.dust);
      veil(ctx, w, h, t, p, .42, STEAM, PUFF.steam);
      veil(ctx, w, h, t, p, .74, mixc([92, 104, 112], MIST, ease(p, .73, .75)), PUFF.steam);
      veil(ctx, w, h, t, p, .885, mixc([188, 197, 196], [150, 126, 90], ease(p, .872, .893)), p < .885 ? PUFF.mist : PUFF.dust);
      ctx.drawImage(layer(st, 'lens', w, h, (g) => { const v = g.createRadialGradient(w / 2, h * .48, Math.min(w, h) * .45, w / 2, h * .48, Math.hypot(w, h) * .58); v.addColorStop(0, 'rgba(14,16,16,0)'); v.addColorStop(1, 'rgba(10,12,12,.55)'); g.fillStyle = v; g.fillRect(0, 0, w, h); }, 1), 0, 0, w, h);
      grain(ctx, w, h, t, .1);
      // asked on every frame, so that cross() always knows where the scroll was
      if (cross(st, 'g1', p, .58)) gust(.12);
      if (cross(st, 'g2', p, .688)) gust(.06);
      st.k.beat(p);
    },
  };

  // Water over stone: a low room, a thin trickle, and single drips at uneven moments, each on one steady pitch.
  Sound.beds.candle = function () {
    return this.bed(1, (k) => {
      k.noise('lowpass', 180, .4, .07);
      const [, , v] = k.noise('bandpass', 900, .8, .012); k.lfo(v.gain, .09, .005);
      let n = 0;
      k.every(430, () => { n++; if (hash(n) > .42) return; const f = 520 + hash(n + 3) * 380; this.blip(k.out, f, f, .09, .03); this.burst(k.out, 'bandpass', f * 1.5, 2, .05, .02); });
    });
  };
}
