// Mirror (1975): one take about memory out of order. An original picture, built from how the film was made and from
// history; it does not redraw the film's shots.
//
//   0    – .145  colour       a dark wet room; a mirror on the wall holds a bright white field; we go into the glass
//   .145 – .21   black/white  the field drains of colour and turns out to be an old photograph of a log house
//   .21  – .335  colour       the same ground: on the old foundations, carpenters raise the same house again in fresh timber
//   .335 – .43   colour       the field in front of it is sown with buckwheat
//   .43  – .635  colour       a cloud goes over, the light changes, the field is white; the wind crosses it twice
//   .635 – .735  colour → bw  back to the unfinished house: wet dusk, the carpenters' offcuts burn; the colour drains
//   .735 – .875  newsreel     from history: Soviet soldiers wade across Lake Sivash, 1943
//   .875 – 1     colour       the room again, the rain over; we back away from the mirror
//
// The house, the field and the photograph are ONE place seen from ONE spot, drawn by place(). Its state (how much of
// the house is built, soil, growth, flower, dusk…) is read from keys, so time can run in any order. Layout:
// horizon at .48 h, the house stands on the line BASE = .62 h, and everything on the ground is sized by how far below
// the horizon it stands (person()). The house is measured in units of u: its log walls are .8 u high.
// Slow-to-draw things (trees, ground, room) are painted once per canvas size in layer().
{
  const HZ = .48, BASE = .62;
  const PUFF = sprite([[0, 'rgba(200,204,200,.5)'], [.5, 'rgba(200,204,200,.16)'], [1, 'rgba(200,204,200,0)']]);
  const lerpK = (K, p) => keyv(K, p, true)[0];
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // paint once per canvas size, then reuse
  const layer = (st, name, w, h, draw) => {
    if (!st.L[name]) {
      const s = Math.min(st.dpr, 1.3), c = canvas(w * s, h * s), g = c.getContext('2d');
      g.scale(s, s); draw(g); st.L[name] = c;
    }
    return st.L[name];
  };
  const blit = (ctx, c, w, h, a = 1) => { if (a <= 0) return; ctx.globalAlpha = a; ctx.drawImage(c, 0, 0, w, h); ctx.globalAlpha = 1; };
  // take the colour out of everything drawn so far, by k
  const drain = (ctx, w, h, k) => { if (k <= 0) return; ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${k})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; };

  // ---------- film grain: two tiles, swapped twelve times a second ----------
  const GRAIN = [3, 8].map((seed) => {
    const c = canvas(256, 256), g = c.getContext('2d'), d = g.createImageData(256, 256), r = rng(seed);
    for (let i = 0; i < d.data.length; i += 4) { const v = r() > .5 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = r() * r() * 90; }
    g.putImageData(d, 0, 0); return c;
  });
  const grain = (ctx, w, h, t, a) => {
    const n = Math.floor(t * 12), ox = hash(n) * 256, oy = hash(n + 7) * 256;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(-ox, -oy);
    ctx.fillStyle = ctx.createPattern(GRAIN[n % 2], 'repeat'); ctx.fillRect(0, 0, w + 256, h + 256); ctx.restore();
  };

  // ---------- trees ----------
  function fir(g, x, y, H, col, r) {
    g.strokeStyle = g.fillStyle = rgba(col);
    g.lineWidth = Math.max(1, H * .016); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - H); g.stroke();
    const n = Math.max(9, Math.min(34, H / 7 | 0));
    for (let i = 0; i < n; i++) {
      const f = i / n, yy = y - H * (.98 - f * .86), L = H * (.015 + f * .2) * (.75 + r() * .45);
      const c = mixc(col, [col[0] + 16, col[1] + 20, col[2] + 12], r());
      [-1, 1].forEach((s) => {
        const l = L * (.8 + r() * .35), dp = H * .045 * (.6 + f);
        g.fillStyle = rgba(c);
        g.beginPath(); g.moveTo(x, yy - H * .02); g.quadraticCurveTo(x + s * l * .5, yy, x + s * l, yy + dp * .8);
        for (let q = 1; q <= 4; q++) { const xx = x + s * l * (1 - q / 4); g.lineTo(xx + s * l * .1, yy + dp * (1.25 + r() * .5)); g.lineTo(xx, yy + dp * .7); }
        g.fill();
      });
    }
  }
  function forest(g, w, h) {
    const r = rng(42), haze = [122, 138, 126], near = [22, 36, 26];
    [[.56, .13, .4, .026], [.575, .19, .72, .044], [.59, .27, 1, .075]].forEach(([y, H, k, step], row) => {
      for (let x = -.02 * w; x < w * 1.03; x += h * step * (.6 + r() * .7)) {
        // the near firs open up on the left, so that the sky comes down to the field there
        const open = row === 2 ? smooth(seg(x / w, .16, .42)) : 1;
        if (r() > open) continue;
        fir(g, x, h * y, h * H * (.7 + r() * .65), mixc(haze, near, k), r);
      }
      if (row < 2) fog(g, w, h * (y - .01), h * .09, haze, .5);
    });
  }
  const LEAF = sprite([[0, 'rgba(112,124,62,.6)'], [.55, 'rgba(106,118,60,.24)'], [1, 'rgba(106,118,60,0)']]);
  // The two birches on the left are drawn live, because their hanging twigs show the wind.
  const strands = (() => { const r = rng(77); return Array.from({ length: 96 }, () => { const f = r(); return { f, s: r() < .5 ? -1 : 1, o: .25 + r() * .9, l: .16 + r() * .3, ph: r() * 9 }; }); })();
  function birch(ctx, x, y, H, wind, t, leaf) {
    const top = [x + H * .06, y - H];
    for (let i = 0; i < 9; i++) { const q = H * (.2 + hash(i) * .16), f = .4 + i * .065; ctx.globalAlpha = leaf * .8; ctx.drawImage(LEAF, x + H * (.04 + (hash(i + 5) - .5) * .24 * (1.5 - f)) - q / 2 + wind * H * .04, y - H * f - q * .6, q, q * 1.25); }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'round';
    ctx.fillStyle = '#c9c8bd'; poly(ctx, [[x - H * .022, y], [x + H * .022, y], [x + H * .035, y - H * .5], [top[0] + 1, top[1]], [top[0] - 1, top[1]], [x + H * .006, y - H * .5]]); ctx.fill();
    ctx.fillStyle = 'rgba(38,36,32,.75)';
    for (let i = 0; i < 15; i++) { const f = hash(i + H | 0) * .8, bw = H * .022 * (1 - f * .8); ctx.fillRect(x + H * .02 * f * 1.6 - bw * (hash(i + 3) > .5 ? 1 : .1), y - f * H, bw * .95, Math.max(1, H * .007 * (1 + hash(i) * 2))); }
    const twig = (cx) => strands.forEach((s) => {
      const f = .38 + s.f * .6, bx = x + H * .055 * f, by = y - H * f, reach = H * .2 * s.o * (1.12 - s.f * .75);
      const ex = bx + s.s * reach, ey = by - H * .05, push = wind * H * .15 * s.l * 2.4 + Math.sin(t * 1.1 + s.ph) * H * .008;
      cx.moveTo(bx, by); cx.quadraticCurveTo(bx + s.s * reach * .5, by - H * .09, ex, ey);
      cx.quadraticCurveTo(ex + s.s * H * .02 + push * .2, ey + H * s.l * .5, ex + push, ey + H * s.l * (1 - Math.min(.45, Math.abs(wind) * .3)));
    });
    ctx.strokeStyle = 'rgba(46,42,34,.6)'; ctx.lineWidth = Math.max(.6, H * .0032); ctx.beginPath(); twig(ctx); ctx.stroke();
    {
      ctx.lineCap = 'butt';
      [[.013, '84,98,50', 0], [.01, '146,148,82', 7]].forEach(([wd, c, off]) => { ctx.strokeStyle = `rgba(${c},${.85 * leaf})`; ctx.lineWidth = H * wd * .7; ctx.setLineDash([.006, .011, .004, .005, .008, .014, .005, .008].map((q) => q * H)); ctx.lineDashOffset = off; ctx.beginPath(); twig(ctx); ctx.stroke(); });
      ctx.setLineDash([]);
    }
  }

  // ---------- the house ----------
  // Drawn from the ground up, so that b (0…1) can stop it anywhere: log courses, then rafters, then the roof boards,
  // then windows and chimney. age turns fresh yellow timber into old grey wood.
  const N = 11;
  function house(ctx, x, y, u, b, age) {
    const X = (v) => x + v * u, Y = (v) => y - v * u;
    const wood = mixc([212, 166, 98], [92, 80, 66], age), side = mixc(wood, [30, 26, 24], .42), dark = mixc(wood, [24, 18, 14], .72);
    const courses = seg(b, .04, .56) * N, full = Math.floor(courses), ch = .8 / N;
    // foundation stones and the shadow on the ground
    ctx.fillStyle = 'rgba(10,12,8,.4)'; ctx.beginPath(); ctx.ellipse(X(.1), Y(-.01), u * 1.6, u * .1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(mixc([128, 124, 114], [84, 84, 78], age)); for (let i = 0; i < 9; i++) ctx.fillRect(X(-1.24 + i * .245), Y(.035), u * .12, u * .06);
    if (b <= 0) return;
    for (let i = 0; i < N; i++) {
      const k = c01(courses - i); if (k <= 0) break;
      const lift = (1 - smooth(k)) * .34, y0 = i * ch + lift, tint = (hash(i * 3.1 + 2) - .5) * 22, c = [wood[0] + tint, wood[1] + tint, wood[2] + tint];
      const s = [side[0] + tint * .6, side[1] + tint * .6, side[2] + tint * .6];
      // side wall, going back to the right
      ctx.fillStyle = rgba(s); poly(ctx, [[X(.8), Y(y0)], [X(1.4), Y(y0 + .045)], [X(1.4), Y(y0 + .045 + ch * .92)], [X(.8), Y(y0 + ch)]]); ctx.fill();
      ctx.fillStyle = rgba(c); ctx.fillRect(X(-1.3), Y(y0 + ch), u * 2.1, u * ch);
      ctx.fillStyle = rgba(mixc(c, [255, 240, 205], .28)); ctx.fillRect(X(-1.3), Y(y0 + ch * .86), u * 2.1, u * ch * .2);
      ctx.fillStyle = rgba(dark); ctx.fillRect(X(-1.3), Y(y0 + ch * .1), u * 2.1, Math.max(.8, u * ch * .13));
      ctx.beginPath(); ctx.moveTo(X(.8), Y(y0)); ctx.lineTo(X(1.4), Y(y0 + .045)); ctx.lineWidth = Math.max(.7, u * .008); ctx.strokeStyle = rgba(mixc(s, [8, 6, 6], .5)); ctx.stroke();
      // the ends of the logs, crossing at the corners
      [-1.24, .8].forEach((cx) => {
        ctx.fillStyle = rgba(mixc(c, [250, 222, 170], .35 * (1 - age))); ctx.beginPath(); ctx.arc(X(cx), Y(y0 + ch * .5), u * ch * .52, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba(dark, .8); ctx.lineWidth = Math.max(.5, u * .006); ctx.beginPath(); ctx.arc(X(cx), Y(y0 + ch * .5), u * ch * .26, 0, TAU); ctx.stroke();
      });
    }
    if (b > .74) { ctx.globalAlpha = seg(b, .74, .9); const eg = ctx.createLinearGradient(0, Y(.8), 0, Y(.5)); eg.addColorStop(0, 'rgba(16,10,6,.62)'); eg.addColorStop(1, 'rgba(16,10,6,0)'); ctx.fillStyle = eg; ctx.fillRect(X(-1.3), Y(.8), u * 2.1, u * .3); ctx.globalAlpha = 1; }
    // door and windows: gaps in the wall first, frames and glass at the end
    const fit1 = seg(b, .86, .97), wallTop = full * ch;
    [[-.98, .34], [-.4, .34], [.2, .34]].forEach(([wx]) => {
      const top = Math.min(.62, wallTop); if (top <= .26) return;
      ctx.fillStyle = b < .86 ? 'rgba(22,20,16,.9)' : '#1b1d1c'; ctx.fillRect(X(wx), Y(top), u * .26, u * (top - .26));
      if (fit1 <= 0) return;
      ctx.globalAlpha = fit1;
      ctx.fillStyle = 'rgba(150,170,176,.34)'; poly(ctx, [[X(wx), Y(.62)], [X(wx + .2), Y(.62)], [X(wx), Y(.34)]]); ctx.fill();
      ctx.strokeStyle = rgba(mixc([226, 220, 200], [168, 162, 148], age)); ctx.lineWidth = u * .035; ctx.strokeRect(X(wx), Y(.62), u * .26, u * .36);
      ctx.lineWidth = u * .014; ctx.beginPath(); ctx.moveTo(X(wx + .13), Y(.62)); ctx.lineTo(X(wx + .13), Y(.26)); ctx.moveTo(X(wx), Y(.5)); ctx.lineTo(X(wx + .26), Y(.5)); ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle; poly(ctx, [[X(wx - .05), Y(.64)], [X(wx + .13), Y(.72)], [X(wx + .31), Y(.64)]]); ctx.fill();
      ctx.globalAlpha = 1;
    });
    // rafters
    const E = [[-1.42, .77], [.9, .77]], R = [[-1.1, 1.36], [1.12, 1.4]], back = [1.5, .8];
    const raf = seg(b, .56, .72) * 8;
    ctx.lineCap = 'butt';
    for (let i = 0; i < 8; i++) {
      const k = smooth(c01(raf - i)); if (k <= 0) break;
      const f = i / 7, ex = mix(E[0][0], E[1][0], f), rx = mix(R[0][0], R[1][0], f), ry = mix(R[0][1], R[1][1], f);
      const tx = mix(ex, rx, k), ty = mix(.77, ry, k);
      ctx.strokeStyle = rgba(mixc(wood, [40, 30, 22], .5)); ctx.lineWidth = u * .022; ctx.beginPath(); ctx.moveTo(X(tx), Y(ty)); ctx.lineTo(X(tx + .36 * k), Y(ty - .56 * k)); ctx.stroke();
      ctx.strokeStyle = rgba(mixc(wood, [255, 236, 190], .2)); ctx.lineWidth = u * .036; ctx.beginPath(); ctx.moveTo(X(ex), Y(.77)); ctx.lineTo(X(tx), Y(ty)); ctx.stroke();
    }
    if (raf >= 7.9) { ctx.strokeStyle = rgba(wood);  ctx.beginPath(); ctx.moveTo(X(R[0][0]), Y(R[0][1])); ctx.lineTo(X(R[1][0]), Y(R[1][1])); ctx.stroke(); }
    // gable, then roof boards laid from left to right
    const gab = seg(b, .72, .8), roof = seg(b, .74, .92);
    if (gab > 0) {
      ctx.globalAlpha = gab; ctx.fillStyle = rgba(mixc(side, [0, 0, 0], .1)); poly(ctx, [[X(.82), Y(.79)], [X(R[1][0]), Y(R[1][1])], [X(1.42), Y(.83)]]); ctx.fill();
      ctx.strokeStyle = rgba(dark, .8); ctx.lineWidth = Math.max(.6, u * .007); ctx.beginPath(); for (let i = 1; i < 8; i++) { const f = i / 8, gx = mix(.82, 1.42, f); ctx.moveTo(X(gx), Y(mix(.79, .83, f))); ctx.lineTo(X(gx), Y(f < .5 ? mix(.79, 1.4, f * 2) : mix(1.4, .83, f * 2 - 1))); } ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (roof > 0) {
      const M = 34, rc = mixc(mixc(wood, [236, 200, 140], .3), [66, 64, 60], age);
      for (let i = 0; i < M; i++) {
        if (i / M > roof) break;
        const f0 = i / M, f1 = (i + 1.06) / M, tn = (hash(i * 5.3) - .5) * 15;
        ctx.fillStyle = rgba([rc[0] + tn, rc[1] + tn, rc[2] + tn]);
        poly(ctx, [[X(mix(E[0][0], E[1][0], f0)), Y(.74)], [X(mix(R[0][0], R[1][0], f0)), Y(mix(1.38, 1.42, f0))], [X(mix(R[0][0], R[1][0], f1)), Y(mix(1.38, 1.42, f1))], [X(mix(E[0][0], E[1][0], f1)), Y(.74)]]); ctx.fill();
      }
      ctx.strokeStyle = rgba(mixc(rc, [20, 18, 16], .4)); ctx.lineWidth = u * .03;
      if (roof >= 1) { ctx.beginPath(); ctx.moveTo(X(E[0][0]), Y(.735)); ctx.lineTo(X(E[1][0]), Y(.735)); ctx.lineTo(X(R[1][0]), Y(1.42)); ctx.lineTo(X(back[0]), Y(back[1])); ctx.stroke(); }
    }
    const chim = seg(b, .9, 1);
    if (chim > 0) { ctx.fillStyle = rgba(mixc([142, 82, 60], [96, 74, 64], age)); ctx.fillRect(X(-.3), Y(1.36 + .3 * chim), u * .17, u * .32 * chim); ctx.fillStyle = 'rgba(20,14,12,.4)'; ctx.fillRect(X(-.19), Y(1.36 + .3 * chim), u * .06, u * .32 * chim); }
  }
  // scaffold, log pile and trestle: only while the house is being built
  function site(ctx, x, y, u, a) {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#8d7550'; ctx.lineWidth = u * .022; ctx.lineCap = 'round'; ctx.beginPath();
    [-1.5, -.72, .06, .78].forEach((v) => { ctx.moveTo(x + v * u, y + u * .05); ctx.lineTo(x + (v + .02) * u, y - u * 1.02); });
    ctx.moveTo(x - 1.5 * u, y + u * .05); ctx.lineTo(x - .72 * u, y - u * .5); ctx.stroke();
    ctx.lineWidth = u * .04; ctx.strokeStyle = '#b08f5c'; ctx.beginPath(); ctx.moveTo(x - 1.6 * u, y - u * .5); ctx.lineTo(x + .9 * u, y - u * .5); ctx.stroke();
    // peeled logs, waiting
    [[0, 0], [1, 0], [2, 0], [3, 0], [.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, 2]].forEach(([i, j]) => {
      const lx = x + (1.62 + i * .13) * u, ly = y + (.16 - j * .11) * u;
      ctx.fillStyle = '#a57d49'; poly(ctx, [[lx, ly - u * .065], [lx + u * .5, ly - u * .17], [lx + u * .5, ly - u * .05], [lx, ly + u * .065]]); ctx.fill();
      ctx.fillStyle = '#e2bd80'; ctx.beginPath(); ctx.arc(lx, ly, u * .064, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(120,80,40,.7)'; ctx.lineWidth = u * .007; ctx.beginPath(); ctx.arc(lx, ly, u * .034, 0, TAU); ctx.stroke();
    });
    ctx.restore();
  }

  // ---------- buckwheat ----------
  // Six clumps, each as a green plant and as the same plant in flower. place() bends them with a skew.
  const CLUMPS = Array.from({ length: 6 }, (_, n) => [0, 1].map((flower) => {
    const c = canvas(150, 150), g = c.getContext('2d'), r = rng(100 + n);
    g.lineCap = 'round';
    for (let i = 0; i < 11; i++) {
      const x0 = 75 + (r() - .5) * 60, x1 = 75 + (r() - .5) * 128, top = 18 + r() * 46;
      g.strokeStyle = r() > .45 ? '#8a4a36' : '#5f6d36'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x0, 150); g.quadraticCurveTo(x0, 90, x1, top); g.stroke();
      for (let j = 0; j < 6; j++) {
        const f = .2 + j * .13, lx = mix(x0, x1, f * f) + (r() - .5) * 24, ly = mix(150, top, f), s = 7 + r() * 7;
        g.fillStyle = ['#56702f', '#6d8740', '#3f5626', '#7d944c'][r() * 4 | 0];
        g.save(); g.translate(lx, ly); g.rotate((r() - .5) * 2.4); g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s * 1.5, 0, -s * .8, -s, 0, -s * .45); g.bezierCurveTo(s * .8, -s, s * 1.5, 0, 0, s); g.fill(); g.restore();
      }
      const petals = 30 + r() * 16;
      for (let j = 0; j < petals; j++) {
        const a = r() * TAU, d = Math.sqrt(r()) * 14, px = x1 + Math.cos(a) * d * 1.15, py = top + 4 + Math.sin(a) * d * .75, q = r();
        if (!flower) { if (j < 6) { g.fillStyle = '#9aa866'; g.fillRect(px * .4 + x1 * .6, py, 2.4, 2.4); } continue; }
        g.fillStyle = q > .9 ? '#e6bdb4' : q > .55 ? '#fbf8ef' : q > .25 ? '#e9e6da' : '#cfd0c0';
        g.beginPath(); g.arc(px, py, 1.6 + r() * 1.7, 0, TAU); g.fill();
      }
    }
    return c;
  }));
  // where the clumps stand, far rows first; depends only on the shape of the screen
  function plant(w, h, per) {
    const r = rng(9), out = [], hz = h * HZ;
    for (let d = h * (BASE - HZ) * 1.22; d < h * .68; d *= 1.17) {
      const s = d * per * .62, step = s * .57;
      for (let x = -s; x < w + s; x += step * (.7 + r() * .6)) out.push({ x, y: hz + d + (r() - .3) * s * .16, s: s * (.82 + r() * .4), n: r() * 6 | 0, ph: r() * 9, d: d / h });
    }
    return out;
  }
  // How hard the wind pushes at a point of the field. A gust is a front with a ragged edge that comes from the
  // forest on the left and runs diagonally over the field; q is how far it has gone (about -.4 … 1.9).
  const blow = (u, d, q) => { const e = u + d * .9 - q + noise1(d * 13 + 4) * .2 + noise1(u * 5) * .1; return e > 0 ? Math.exp(-e * e * 70) : Math.exp(-e * e * 9); };

  // ---------- fire ----------
  const FLAME = ['#7a1f06', '#c5470d', '#f08a1e', '#ffd36b'].map((c) => {
    const s = canvas(64, 128), g = s.getContext('2d'), gr = g.createRadialGradient(32, 92, 2, 32, 84, 44);
    gr.addColorStop(0, c); gr.addColorStop(.55, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(40, 40, 62, 66, 58, 98); g.bezierCurveTo(54, 128, 10, 128, 6, 98); g.bezierCurveTo(2, 70, 26, 44, 32, 2); g.fill();
    return s;
  });
  const EMBER = sprite([[0, 'rgba(255,170,72,.9)'], [.4, 'rgba(240,104,30,.4)'], [1, 'rgba(200,60,10,0)']]);
  function fire(ctx, x, y, H, t, a) {
    if (a <= 0) return;
    for (let i = 0; i < 9; i++) { // smoke, leaning with the wind
      const f = (t * .09 + i / 9) % 1, s = H * (.35 + f * 1.5);
      ctx.globalAlpha = a * .34 * Math.sin(f * Math.PI); ctx.drawImage(PUFF, x + f * f * H * 1.7 - s / 2 + Math.sin(i * 7) * H * .1, y - H * (.7 + f * 2.1) - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#1a120b'; ctx.lineWidth = H * .055; ctx.lineCap = 'round'; ctx.beginPath(); // the offcuts
    for (let i = 0; i < 12; i++) { const b = (hash(i) - .5) * H * 1.15; ctx.moveTo(x + b, y + hash(i + 2) * H * .06); ctx.lineTo(x + b * .15 + (hash(i + 5) - .5) * H * .5, y - H * (.14 + hash(i + 9) * .22)); } ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    FLAME.forEach((s, k) => {
      for (let i = 0; i < 7; i++) {
        const n = noise1(t * (2 + hash(i + k * 9)) + i * 17 + k * 5), sp = (i - 3) / 3, hh = H * (1.12 - k * .22) * (.45 + n * .75) * (1 - Math.abs(sp) * .55), wd = H * (.36 - k * .05);
        ctx.globalAlpha = a * (.42 + n * .3); ctx.drawImage(s, x + sp * H * (.4 - k * .06) + (noise1(t * 1.6 + i * 3) - .4) * H * .1 - wd / 2, y - hh, wd, hh * 1.06);
      }
    });
    ctx.globalAlpha = a;
    glow(ctx, x, y - H * .35, H * 2.6, [255, 126, 36], .34 + .06 * noise1(t * 6));
    ctx.fillStyle = '#ffb452';
    for (let i = 0; i < 26; i++) { const f = (t * (.16 + hash(i) * .2) + hash(i + 40)) % 1; ctx.globalAlpha = a * (1 - f); ctx.fillRect(x + (hash(i + 8) - .5) * H * .6 + f * f * H * .9 + Math.sin(t * 3 + i) * H * .04, y - H * (.4 + f * 2), H * .014, H * .014); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  // ---------- the one place ----------
  const PUD = [[.4, .705, .1], [.3, .775, .2], [.8, .745, .17], [.66, .87, .27], [.08, .9, .2]];
  function place(ctx, w, h, t, s, st) {
    const hz = h * HZ, by = h * BASE, u = Math.min(w * .215, h * .22), hx = w * .585;
    const per = u * .5 / (by - hz), person = (y) => (y - hz) * per; // a person's height where they stand at y
    // sky, forest and grass, painted once; two thin clouds drift over it
    const gy = h * .565;
    blit(ctx, layer(st, 'back', w, h, (g) => {
      sky(g, w, h, [[0, '#7f929a'], [.5, '#b4bbb2'], [1, '#e0d3ae']], 0, hz * 1.12);
      for (let i = 0; i < 16; i++) { const cs = h * (.26 + hash(i) * .4); g.globalAlpha = .75; g.drawImage(PUFF, hash(i + 20) * w * 1.2 - cs, h * (hash(i + 31) * .3) - cs * .2, cs * 2.4, cs * .42); }
      g.globalAlpha = 1; glow(g, w * .02, hz * .85, h * .75, [255, 226, 160], .5); // the sun is low on the left
      forest(g, w, h);
      const gr = g.createLinearGradient(0, gy, 0, h); gr.addColorStop(0, '#969a68'); gr.addColorStop(.22, '#6c7446'); gr.addColorStop(1, '#262d18'); g.fillStyle = gr; g.fillRect(0, gy, w, h);
      const r = rng(4); for (let i = 0; i < 15000; i++) { const f = (i / 15000) ** 1.5, y = gy + f * (h - gy), l = 3 + f * h * .05; g.strokeStyle = ['rgba(164,166,104,.35)', 'rgba(48,60,28,.45)', 'rgba(118,132,70,.4)'][r() * 3 | 0]; g.lineWidth = .7 + f * 1.4; const x = r() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .3) * l * .6, y - l); g.stroke(); }
      g.fillStyle = 'rgba(16,24,14,.36)'; poly(g, [[hx + u * .7, by + u * .02], [hx + u * 1.4, by - u * .06], [w * 1.02, by + u * .1], [w * 1.02, by + u * .3], [hx + u * 1.3, by + u * .2]]); g.fill(); // the long shadow of the house
    }), w, h);
    for (let i = 0; i < 2; i++) { const cs = h * .5; ctx.globalAlpha = .4 * (1 - s.dusk); ctx.drawImage(PUFF, ((hash(i + 3) + t * .0022) % 1.4 - .3) * w, h * (.03 + i * .13), cs * 2, cs * .32); }
    ctx.globalAlpha = 1;
    if (s.flower > 0) blit(ctx, layer(st, 'bloom', w, h, (g) => { // the far part of the field, too small for single plants
      const r = rng(6); for (let i = 0; i < 5200; i++) { const f = r(), y = h * (.606 + f * .075), q = 1 + f * 2.6; g.fillStyle = ['#f6f3e8', '#dfe0d0', '#a9b283', '#efe4da'][r() * 4 | 0]; g.fillRect(r() * w, y, q * 1.7, q); }
    }), w, h, s.flower);
    if (s.soil > 0) blit(ctx, layer(st, 'soil', w, h, (g) => {
      const y0 = h * .632, gr = g.createLinearGradient(0, y0, 0, h); gr.addColorStop(0, '#6b5440'); gr.addColorStop(.3, '#4b392b'); gr.addColorStop(1, '#241a14');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + noise1(x / 23) * h * .008); g.lineTo(w, h); g.fill();
      const r = rng(8), vx = w * .3; // furrows run to one point on the horizon
      g.save(); g.beginPath(); g.rect(0, y0 + h * .006, w, h); g.clip();
      for (let i = -44; i < 60; i++) { const x1 = vx + i * h * .075; g.strokeStyle = 'rgba(18,12,9,.6)'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(vx + (x1 - vx) * .28, y0); g.lineTo(x1, h); g.stroke(); g.strokeStyle = 'rgba(150,120,92,.32)'; g.lineWidth = 2; g.beginPath(); g.moveTo(vx + (x1 - vx) * .28 + 2, y0); g.lineTo(x1 + 9, h); g.stroke(); }
      for (let i = 0; i < 3600; i++) { const f = r() ** 1.5, q = 1 + f * 6; g.fillStyle = r() > .5 ? 'rgba(20,13,10,.5)' : 'rgba(140,110,84,.35)'; g.beginPath(); g.ellipse(r() * w, y0 + h * .01 + f * (h - y0), q * 1.3, q * .6, r(), 0, TAU); g.fill(); }
      g.restore();
    }), w, h, s.soil);

    const windAt = (x, y) => Math.max(blow(x / w, (y - hz) / h, s.g1), blow(x / w, (y - hz) / h, s.g2));
    const air = windAt(w * .12, by);
    const bh = Math.min(h, w * 1.35);
    birch(ctx, w * .1, h * .625, bh * .5, air + .1, t, 1 - s.dusk * .3);
    birch(ctx, w * .205, h * .612, bh * .4, windAt(w * .2, by) + .08, t + 4, 1 - s.dusk * .3);

    // the house: the old one can fade off its ground while the new one goes up
    if (s.old > 0) { ctx.globalAlpha = 1; if (s.old < 1) { const o = layer(st, 'oldHouse', w, h, (g) => house(g, hx, by, u, 1, 1)); blit(ctx, o, w, h, s.old); } else house(ctx, hx, by, u, 1, 1); }
    if (s.old < 1) {
      house(ctx, hx, by, u, s.built, s.age);
      site(ctx, hx, by, u, s.work);
    }
    // the people in the photograph: a family lined up by the wall, too small to be anyone
    if (s.old > 0) { ctx.globalAlpha = s.old; [[-.52, .5, .8], [-.32, .46, 1], [-.18, .3, .5], [-.07, .23, .6]].forEach(([v, q, c]) => human(ctx, hx + v * u, by + u * .08, u * q, { color: c > .7 ? '#1d1c1a' : '#d8d4c8', coat: c })); ctx.globalAlpha = 1; }
    // the carpenters: two on the scaffold, one swinging an axe at a log, two carrying one
    if (s.work > 0) {
      ctx.globalAlpha = s.work; const m = u * .47, col = '#2a241d';
      human(ctx, hx - 1.05 * u, by - u * .52, m, { color: '#3a332a' }); human(ctx, hx + .42 * u, by - u * .52, m, { color: col, dir: -1 });
      const cy = by + u * .2, cxx = hx + mix(1.5, .2, s.carry) * u, ph = s.carry * 9; // walking is scroll, not time
      human(ctx, cxx, cy, m * 1.12, { color: col, walk: ph, dir: -1 }); human(ctx, cxx + u * .85, cy, m * 1.12, { color: '#40382c', walk: ph + .4, dir: -1 });
      ctx.strokeStyle = '#d3a562'; ctx.lineWidth = u * .085; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cxx - u * .22, cy - m * .99); ctx.lineTo(cxx + u * 1.1, cy - m * .97); ctx.stroke();
      const ax = hx - 1.82 * u, ay = by + u * .2, sw = Math.max(0, Math.sin(t * 2.1)) ** .6;
      ctx.strokeStyle = '#c0935a'; ctx.lineWidth = u * .11; ctx.beginPath(); ctx.moveTo(ax + u * .16, ay - u * .1); ctx.lineTo(ax + u * .78, ay - u * .12); ctx.stroke();
      human(ctx, ax, ay, m * 1.12, { color: col });
      const a = mix(.35, -1.9, sw), sx = ax + u * .04, sy = ay - m * .86, ex = sx + Math.cos(a) * m * .55, ey = sy + Math.sin(a) * m * .55;
      ctx.strokeStyle = col; ctx.lineWidth = m * .07; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(mix(sx, ex, .6), mix(sy, ey, .6)); ctx.stroke();
      ctx.strokeStyle = '#a88756'; ctx.lineWidth = m * .035; ctx.beginPath(); ctx.moveTo(mix(sx, ex, .5), mix(sy, ey, .5)); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.fillStyle = '#c9ced0'; ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillRect(-m * .05, -m * .02, m * .1, m * .14); ctx.restore();
      ctx.globalAlpha = 1;
    }
    // sowing: a man casts seed from a sack; behind him a horse draws the harrow
    if (s.sow > 0 && s.sow < 1) {
      const a = Math.min(seg(s.sow, 0, .12), 1 - seg(s.sow, .88, 1)), y = h * .715, m = person(y), x = w * mix(.12, .66, s.sow), ph = s.sow * 11;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(10,7,5,.4)'; ctx.beginPath(); ctx.ellipse(x + m * .5, y + m * .015, m * .55, m * .035, 0, 0, TAU); ctx.fill();
      human(ctx, x, y, m, { color: '#3b332a', walk: ph });
      ctx.fillStyle = '#b9aa88'; ctx.beginPath(); ctx.ellipse(x - m * .06, y - m * .52, m * .11, m * .14, .2, 0, TAU); ctx.fill();
      const sw = Math.sin(ph * TAU * .5), an = -.35 + sw * .7, hxx = x + Math.cos(an) * m * .36, hy = y - m * .72 + Math.sin(an) * m * .36;
      ctx.strokeStyle = '#3b332a'; ctx.lineWidth = m * .06; ctx.beginPath(); ctx.moveTo(x + m * .04, y - m * .78); ctx.lineTo(hxx, hy); ctx.stroke();
      ctx.fillStyle = '#e3cf9d'; for (let i = 0; i < 70; i++) { const f = (hash(i) + t * .9 + ph) % 1, v = .5 + hash(i + 50) * .9; ctx.globalAlpha = a * (1 - f * .5); ctx.fillRect(hxx + f * v * m * .95, hy - Math.sin(f * 2.2) * m * .16 * v + f * f * m * (.6 + hash(i + 9) * .3), 2, 2); }
      ctx.globalAlpha = a;
      const y2 = h * .668, m2 = person(y2), x2 = w * mix(-.06, .5, s.sow);
      horse(ctx, x2, y2, m2 * .92, { color: '#2e2118', walk: ph * .8, graze: .12 });
      ctx.strokeStyle = '#2b2018'; ctx.lineWidth = Math.max(1, m2 * .03); ctx.beginPath(); ctx.moveTo(x2 + m2 * .2, y2 - m2 * .6); ctx.lineTo(x2 - m2 * .95, y2 - m2 * .05); ctx.moveTo(x2 - m2 * 1.5, y2 - m2 * .03); ctx.lineTo(x2 - m2 * .9, y2 - m2 * .03); ctx.stroke();
      human(ctx, x2 - m2 * 1.75, y2, m2 * .95, { color: '#2f2820', walk: ph });
      ctx.globalAlpha = 1;
    }
    // the plants, far to near
    if (s.grow > 0) {
      const M = ctx.getTransform(), cl = (st.L.plants ||= plant(w, h, per)), light = s.mini ? 2 : 1, y1 = h * (s.mini ? 1.06 : 1.2);
      for (let i = 0; i < cl.length; i += light) {
        const c = cl[i]; if (c.y > y1) continue;
        const g = windAt(c.x, c.y), b = .06 + .07 * Math.sin(t * 1.2 + c.ph + c.x * .01) + g * (1.05 + .16 * Math.sin(t * 7 + c.ph)), k = c.s * (light > 1 ? 1.35 : 1) * M.a, v = k * s.grow * (1 - g * .3);
        ctx.setTransform(k, 0, -b * v, v, M.e + c.x * M.a, M.f + (c.y + c.s * .1) * M.a);
        const im = CLUMPS[c.n];
        if (s.flower < 1) { ctx.globalAlpha = Math.min(1, s.grow * 3); ctx.drawImage(im[0], -.5, -1, 1, 1); }
        if (s.flower > 0) { ctx.globalAlpha = s.flower; ctx.drawImage(im[1], -.5, -1, 1, 1); }
        if (g > .12 && s.flower > .5) { ctx.globalAlpha = g * .5; ctx.drawImage(im[0], -.5, -1, 1, 1); } // bent over, a plant shows its green
      }
      ctx.setTransform(M); ctx.globalAlpha = 1;
      const sh = ctx.createLinearGradient(0, h * .66, 0, h); sh.addColorStop(0, 'rgba(26,34,24,0)'); sh.addColorStop(1, `rgba(26,34,24,${.5 * s.grow})`); ctx.fillStyle = sh; ctx.fillRect(0, h * .66, w, h * .34); // the near plants stand in shade
      if (s.flower > .5) { // petals torn off by the gust
        ctx.fillStyle = '#fffdf4';
        for (let i = 0; i < 90; i++) { const x = ((hash(i) + t * (.05 + hash(i + 4) * .09)) % 1) * w, y = h * (.56 + hash(i + 60) * .4), g = windAt(x, y + h * .06); if (g < .1) continue; ctx.globalAlpha = g; const q = 1.4 + (y / h - .5) * 5; ctx.fillRect(x, y - g * h * .06 * hash(i + 2) + Math.sin(t * 4 + i) * 5, q * 1.4, q); }
        ctx.globalAlpha = 1;
      }
    }
    // the change of light: the shadow of one cloud over the whole field
    if (s.cloud > 0) { ctx.fillStyle = `rgba(24,34,40,${(.6 * s.cloud).toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
    // wet dusk: darken, then puddles, then the fire that lights them
    if (s.dusk > 0) {
      const dg = ctx.createLinearGradient(0, 0, 0, h); dg.addColorStop(0, rgba([12, 20, 26], .84 * s.dusk)); dg.addColorStop(.6, rgba([12, 20, 22], .68 * s.dusk)); dg.addColorStop(1, rgba([6, 10, 12], .74 * s.dusk)); ctx.fillStyle = dg; ctx.fillRect(0, 0, w, h);
      const fx = w * .33, fy = h * .672, fh = u * .72, f = s.fire;
      PUD.forEach(([px, py, pw], i) => {
        const x = px * w, y = py * h, a = pw * w * (w < h ? 1.5 : 1), b = a * .13;
        ctx.save(); ctx.globalAlpha = s.dusk; ctx.beginPath(); for (let j = 0; j < 40; j++) { const an = j / 40 * TAU, q = .7 + .2 * noise1(i * 9 + 4 + 1.6 * Math.cos(an)) + .2 * noise1(i * 5 + 40 + 1.6 * Math.sin(an)); ctx.lineTo(x + Math.cos(an) * a * q * 1.15, y + Math.sin(an) * b * q); } ctx.closePath();
        ctx.strokeStyle = 'rgba(12,10,8,.45)'; ctx.lineWidth = b * .3; ctx.stroke(); const pg = ctx.createLinearGradient(0, y - b, 0, y + b); pg.addColorStop(0, '#222c30'); pg.addColorStop(1, '#46555a'); ctx.fillStyle = pg; ctx.fill(); ctx.clip();
        if (f > 0) { ctx.globalCompositeOperation = 'lighter'; const near = Math.exp(-(((x - fx) / (w * .24)) ** 2)); for (let j = 0; j < 14; j++) { const q = b * .15, ww = fh * (.9 + .7 * noise1(t * 2.4 + j * 5 + i)) * (1 - j * .02); ctx.globalAlpha = near * f * .75; ctx.drawImage(EMBER, fx - ww / 2 + Math.sin(t * 2 + j * 1.9) * a * .03, y - b + j * q - q, ww, q * 2.1); } }
        ctx.globalCompositeOperation = 'source-over';
        if (s.rain > 0) { ctx.lineWidth = 1; for (let j = 0; j < 7; j++) { const q = (t * 1.3 + hash(j + i * 9)) % 1; ctx.strokeStyle = `rgba(206,218,214,${(.6 * (1 - q) * s.rain).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(x + (hash(j * 3 + i + Math.floor(t * 1.3 + hash(j + i * 9))) - .4) * a * 1.6, y + (hash(j + i * 5) - .5) * b * 1.6, q * a * .16, q * a * .04, 0, 0, TAU); ctx.stroke(); } }
        ctx.restore();
      });
      if (f > 0) {
        const m = person(fy) * .95; // two of the carpenters, warming themselves
        fire(ctx, fx, fy, fh, t, f);
        ctx.globalAlpha = f; human(ctx, fx - fh * .95, fy + m * .1, m, { color: '#0d0d0c', coat: .5 }); human(ctx, fx + fh * 1.0, fy + m * .16, m, { color: '#0e0c0a', dir: -1, coat: .3 });
        ctx.strokeStyle = 'rgba(255,150,64,.75)'; ctx.lineWidth = m * .022; ctx.beginPath(); ctx.moveTo(fx - fh * .95 + m * .11, fy - m * .7); ctx.lineTo(fx - fh * .95 + m * .11, fy - m * .2); ctx.moveTo(fx + fh - m * .11, fy - m * .64); ctx.lineTo(fx + fh - m * .1, fy - m * .14); ctx.stroke(); ctx.globalAlpha = 1;
        glow(ctx, hx - u * .9, by - u * .3, u * 1.2, [255, 140, 60], .14 * f * (.8 + .3 * noise1(t * 5))); // light on the new logs
      }
    }
    if (s.rain > 0) flecks(ctx, w, h, { n: 260, seed: 31, color: 'rgba(206,216,214,.42)', size: 1, fall: 2.3, drift: -.18, len: h * .04, t, alpha: s.rain });
    fog(ctx, w, h * .585, h * .05, s.dusk > .5 ? [90, 106, 104] : [214, 218, 206], .2);
  }
  const FLOWER = { old: 0, built: 1, age: .4, soil: 0, cloud: 0, grow: 1, flower: 1, dusk: 0, rain: 0, fire: 0, work: 0, carry: 0, sow: 0, g1: -1, g2: -1 };
  const stateAt = (p) => ({
    old: lerpK([[.146, 0], [.158, 1], [.205, 1], [.226, 0]], p),
    built: p < .158 ? 1 : seg(p, .222, .33) - .3 * smooth(seg(p, .64, .66)),
    age: p < .2 ? .4 : .4 * seg(p, .43, .47) * (1 - seg(p, .64, .66)),
    soil: lerpK([[.33, 0], [.35, 1], [.45, 1], [.475, 0], [.64, 0], [.658, 1]], p),
    cloud: smooth(seg(p, .425, .45)) * (1 - smooth(seg(p, .468, .5))),
    grow: lerpK([[.146, 1], [.158, 0], [.438, 0], [.468, 1], [.638, 1], [.655, 0]], p),
    flower: lerpK([[.146, 1], [.156, 0], [.446, 0], [.472, 1], [.636, 1], [.648, 0]], p),
    dusk: smooth(seg(p, .625, .66)), rain: seg(p, .648, .67), fire: seg(p, .652, .672),
    work: Math.min(seg(p, .212, .226), 1 - seg(p, .325, .338)), carry: seg(p, .225, .33),
    sow: seg(p, .34, .436),
    g1: mix(-.4, 2.5, seg(p, .505, .58)), g2: mix(-.4, 2.5, seg(p, .56, .64)),
  });

  // ---------- the room with the mirror ----------
  // Painted once at full size; the camera only scales it about the glass.
  const glass = (w, h) => { const gh = Math.min(h * .5, w * .86), gw = gh * .78; return { x: w * (w > h ? .57 : .5), y: h * .37, gw, gh }; };
  const arch = (g, x, y, gw, gh) => { const r = gw / 2; g.beginPath(); g.moveTo(x - r, y + gh / 2); g.lineTo(x - r, y - gh / 2 + r * .5); g.bezierCurveTo(x - r, y - gh / 2 + r * .1, x - r * .5, y - gh / 2, x, y - gh / 2); g.bezierCurveTo(x + r * .5, y - gh / 2, x + r, y - gh / 2 + r * .1, x + r, y - gh / 2 + r * .5); g.lineTo(x + r, y + gh / 2); g.closePath(); };
  function paintRoom(g, w, h) {
    const m = glass(w, h), fl = h * .76, r = rng(61), row = h * .076;
    g.fillStyle = '#0c0a08'; g.fillRect(0, 0, w, h);
    for (let y = fl - row, i = 0; y > -row; y -= row, i++) { // log wall, lit from the mirror
      const gr = g.createLinearGradient(0, y, 0, y + row); gr.addColorStop(0, '#241a12'); gr.addColorStop(.35, '#4e3a27'); gr.addColorStop(.8, '#2a1e15'); gr.addColorStop(1, '#0b0806'); g.fillStyle = gr; g.fillRect(0, y, w, row);
      for (let j = 0; j < 26; j++) { const x = r() * w, l = w * (.05 + r() * .2), yy = y + row * (.15 + r() * .7); g.strokeStyle = r() > .5 ? 'rgba(10,7,5,.35)' : 'rgba(132,102,70,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + l / 2, yy + (r() - .5) * 5, x + l, yy + (r() - .5) * 3); g.stroke(); }
      for (let j = 0; j < 2; j++) { const x = r() * w, yy = y + row * (.35 + r() * .3); g.fillStyle = 'rgba(14,9,6,.7)'; g.beginPath(); g.ellipse(x, yy, 7, 4, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,90,60,.25)'; g.beginPath(); g.ellipse(x, yy, 13, 7, 0, 0, TAU); g.stroke(); }
      g.strokeStyle = 'rgba(112,106,84,.35)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < w; x += 7) { g.moveTo(x, y + 1); g.lineTo(x + 5, y + (r() - .5) * 4); } g.stroke(); // moss between the logs
    }
    const fg = g.createLinearGradient(0, fl, 0, h); fg.addColorStop(0, '#1c150f'); fg.addColorStop(1, '#2e241b'); g.fillStyle = fg; g.fillRect(0, fl, w, h - fl);
    for (let i = -16; i < 17; i++) { g.strokeStyle = 'rgba(6,4,3,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(m.x + i * w * .05, fl); g.lineTo(m.x + i * w * .13, h); g.stroke(); }
    // a chest under the mirror, a jar of buckwheat on it, and a chair nobody is sitting on
    const cw = m.gw * 1.5, cy = m.y + m.gh * .62, ch = fl - cy + h * .025;
    g.fillStyle = '#1b120c'; g.fillRect(m.x - cw / 2, cy, cw, ch); g.fillStyle = '#5a4029'; g.fillRect(m.x - cw * .53, cy - h * .014, cw * 1.06, h * .02);
    g.strokeStyle = '#0a0705'; g.lineWidth = 3; g.strokeRect(m.x - cw * .46, cy + ch * .2, cw * .44, ch * .62); g.strokeRect(m.x + cw * .02, cy + ch * .2, cw * .44, ch * .62); g.fillStyle = '#a8864e'; [-.05, .05].forEach((v) => { g.beginPath(); g.arc(m.x + cw * v, cy + ch * .5, 3.5, 0, TAU); g.fill(); });
    const jx = m.x + cw * .42, jh = h * .075;
    for (let i = 0; i < 5; i++) g.drawImage(CLUMPS[i][1], jx - jh * (1.0 + (i % 3) * .1) + i * jh * .12, cy - jh * 2.35 - (i % 2) * jh * .12, jh * 1.7, jh * 1.7);
    g.fillStyle = 'rgba(128,150,142,.42)'; g.fillRect(jx - jh * .3, cy - h * .014 - jh, jh * .6, jh); g.fillStyle = 'rgba(224,236,224,.5)'; g.fillRect(jx - jh * .22, cy - h * .014 - jh * .92, jh * .07, jh * .8);
    const kx = w > h ? w * .25 : w * .12, k = h * (w > h ? .36 : .25), ky = fl + h * .07; g.strokeStyle = '#120c08'; g.lineCap = 'round'; g.lineWidth = k * .045; g.beginPath();
    [[-.2, 0, -.2, -.5], [.2, 0, .18, -.5], [-.3, -.06, -.27, -1.02], [.08, -.08, .07, -1.02], [-.27, -1, .07, -1], [-.28, -.84, .07, -.84], [-.28, -.68, .07, -.68]].forEach(([a, b, c, d]) => { g.moveTo(kx + a * k, ky + b * k); g.lineTo(kx + c * k, ky + d * k); }); g.stroke();
    g.fillStyle = '#1c130c'; poly(g, [[kx - .3 * k, ky - .47 * k], [kx + .1 * k, ky - .5 * k], [kx + .24 * k, ky - .43 * k], [kx - .2 * k, ky - .39 * k]]); g.fill();
    g.fillStyle = '#55514a'; g.beginPath(); g.moveTo(kx - .33 * k, ky - 1.05 * k); g.lineTo(kx + .02 * k, ky - 1.06 * k); g.lineTo(kx + .03 * k, ky - .62 * k); g.quadraticCurveTo(kx - .1 * k, ky - .5 * k, kx - .2 * k, ky - .56 * k); g.lineTo(kx - .31 * k, ky - .46 * k); g.fill(); // a shawl over its back
    g.strokeStyle = 'rgba(20,18,16,.5)'; g.lineWidth = 1.5; g.beginPath(); for (let i = 1; i < 6; i++) { g.moveTo(kx + (-.33 + i * .06) * k, ky - 1.04 * k); g.lineTo(kx + (-.31 + i * .055) * k, ky - .58 * k); } g.stroke();
    // the mirror throws the daylight of the field into the room
    g.globalCompositeOperation = 'lighter'; glow(g, m.x, m.y, m.gh * 1.5, [150, 158, 130], .34); g.globalCompositeOperation = 'source-over';
    const vg = g.createRadialGradient(m.x, m.y + h * .06, m.gh * .5, m.x, m.y + h * .06, Math.max(w, h) * .72); vg.addColorStop(0, 'rgba(4,4,4,0)'); vg.addColorStop(1, 'rgba(4,4,4,.86)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
    const f = m.gh * .055; g.fillStyle = '#6a4a2c'; arch(g, m.x, m.y, m.gw + f * 2.6, m.gh + f * 2.6); g.fill(); g.strokeStyle = '#a87c4a'; g.lineWidth = f * .16; arch(g, m.x, m.y, m.gw + f * 2.1, m.gh + f * 2.1); g.stroke(); g.strokeStyle = '#2a1a0f'; g.lineWidth = f * .5; arch(g, m.x, m.y, m.gw + f * .5, m.gh + f * .5); g.stroke();
  }
  function room(ctx, w, h, t, q, wet, s, st) { // q: 0 the whole room … 1 inside the glass
    const m = glass(w, h), zEnd = Math.max(w / m.gw, h / m.gh) * 1.25, Z = Math.exp(Math.log(zEnd) * q), e = smooth(q);
    const cx = mix(m.x, w / 2, e), cy = mix(m.y, h / 2, e), gw = m.gw * Z, gh = m.gh * Z;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(Z, Z); ctx.translate(-m.x, -m.y); ctx.drawImage(layer(st, 'room', w, h, (g) => paintRoom(g, w, h)), 0, 0, w, h);
    // wet floor: the bright glass lies in it, broken by drips; water creeps down the logs
    const fl = h * .8;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 20; i++) { const y = fl + i * h * .0105, a = .15 * (1 - i / 24), ww = m.gw * (.8 + .16 * Math.sin(i * 1.7 + t * 1.1)); ctx.fillStyle = `rgba(190,200,168,${a.toFixed(3)})`; ctx.fillRect(m.x - ww / 2 + Math.sin(t * .9 + i) * 5, y, ww, h * .005); }
    for (let i = 0; i < 30; i++) { const x = hash(i) * w; if (Math.abs(x - m.x) < m.gw * .62) continue; const f = (t * .035 * (1 + hash(i + 3)) + hash(i + 7)) % 1, y = f * h * .8; ctx.fillStyle = `rgba(186,200,190,${(.05 + .2 * wet).toFixed(3)})`; ctx.fillRect(x, y - h * .09, 1.3, h * .09); ctx.fillRect(x - .8, y, 2.8, 4); }
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) { const c = t * .55 + hash(i + 11), f = c % 1, x = (.04 + hash(i + 70) * .92) * w, y = h * (.82 + hash(i + 22) * .15); ctx.strokeStyle = ctx.fillStyle = `rgba(208,216,200,${((f < .35 ? .7 : .6 * (1 - f)) * wet).toFixed(3)})`; if (f < .35) ctx.fillRect(x, y * (f / .35) ** 2, 1.6, h * .022); else { ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, y, (f - .35) * h * .07, (f - .35) * h * .017, 0, 0, TAU); ctx.stroke(); } }
    ctx.restore();
    // what the glass holds: the same place, at the size that makes it exactly the full picture once we are inside
    const cs = Math.max(Math.min(gw, w) / w, Math.min(gh, h) / h);
    ctx.save(); arch(ctx, cx, cy, gw, gh); ctx.clip(); ctx.save(); ctx.translate(cx - w * cs * (w > h ? mix(.54, .5, e) : .5), cy - h * cs / 2 - (1 - e) * gh * .02); ctx.scale(cs, cs);
    place(ctx, w, h, t, { ...s, mini: cs < .8 }, st); ctx.restore();
    const old = 1 - smooth(seg(q, .55, .95)); // old silvering: dark edges, spots, one streak of light
    if (old > 0) {
      ctx.globalAlpha = old; const eg = ctx.createRadialGradient(cx, cy, gh * .3, cx, cy, gh * .66); eg.addColorStop(0, 'rgba(20,20,14,0)'); eg.addColorStop(1, 'rgba(16,15,10,.75)'); ctx.fillStyle = eg; ctx.fillRect(cx - gw / 2, cy - gh / 2, gw, gh);
      ctx.fillStyle = 'rgba(24,20,14,.55)'; for (let i = 0; i < 34; i++) { const a = hash(i) * TAU, d = .43 + hash(i + 5) * .1; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * gw * d, cy + Math.sin(a) * gh * d, gh * .012 * hash(i + 9), 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,246,.07)'; poly(ctx, [[cx - gw * .5, cy + gh * .1], [cx - gw * .05, cy - gh * .5], [cx + gw * .1, cy - gh * .5], [cx - gw * .5, cy + gh * .3]]); ctx.fill(); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // ---------- the photograph ----------
  function photo(ctx, w, h, t, k, s, st) { // k: how far we stand back from it
    const z = mix(1, w > h ? .74 : .82, k), ox = w * (1 - z) / 2, oy = h * (1 - z) * (w > h ? .36 : .5), b = Math.min(w, h) * .03;
    if (k > 0) {
      sky(ctx, w, h, [[0, '#17140f'], [1, '#2a231a']]);
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 1; i < 7; i++) { ctx.moveTo(0, i * h / 7); ctx.lineTo(w, i * h / 7 + 6); } ctx.stroke();
      ctx.save(); ctx.translate(w / 2, oy + h * z / 2); ctx.rotate(-.012 * k); ctx.translate(-w / 2, -oy - h * z / 2);
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(ox - b + 9, oy - b + 13, w * z + b * 2, h * z + b * 2); ctx.fillStyle = '#ddd6c4'; ctx.fillRect(ox - b, oy - b, w * z + b * 2, h * z + b * 2); ctx.restore();
    }
    ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, w * z, h * z); ctx.clip(); ctx.translate(ox, oy); ctx.scale(z, z); place(ctx, w, h, t, s, st); ctx.restore();
    const bw = Math.min(smooth(seg(s.p, .13, .152)), 1 - smooth(seg(s.p, .205, .228)));
    ctx.save(); ctx.translate(ox, oy); ctx.scale(z, z); drain(ctx, w, h, bw);
    ctx.fillStyle = `rgba(196,176,140,${(.2 * bw).toFixed(3)})`; ctx.fillRect(0, 0, w, h); // faded print
    if (k > 0) {
      const vg = ctx.createRadialGradient(w / 2, h * .48, h * .3, w / 2, h * .48, Math.max(w, h) * .68); vg.addColorStop(0, 'rgba(24,18,10,0)'); vg.addColorStop(1, 'rgba(24,18,10,.62)'); ctx.globalAlpha = k; ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(240,232,212,.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(w * .8, 0); ctx.lineTo(w * .83, h * .17); ctx.lineTo(w, h * .27); ctx.moveTo(0, h * .72); ctx.lineTo(w * .07, h * .76); ctx.lineTo(w * .1, h); ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (bw > 0) grain(ctx, w, h, 0, .3 * bw);
  }

  // ---------- Lake Sivash, 1943 ----------
  // One man, wading to the right. (x, y) is where he meets the water; H is his full height, of which the legs below
  // the knee are under. kind: 0 rifle, 1 box on the shoulder, 2 hauling on a rope.
  function soldier(ctx, x, y, H, ph, kind, col) {
    const s = Math.sin(ph * TAU), bob = Math.abs(s) * H * .014;
    ctx.save(); ctx.translate(x, y + H * .25 - bob); ctx.fillStyle = ctx.strokeStyle = col;
    ctx.lineCap = 'round'; ctx.lineWidth = H * .1; ctx.beginPath(); ctx.moveTo(0, -H * .48); ctx.lineTo(s * H * .11, -H * .2); ctx.moveTo(0, -H * .48); ctx.lineTo(-s * H * .11, -H * .2); ctx.stroke();
    ctx.translate(0, -H * .45); ctx.rotate(kind === 2 ? .52 : kind === 1 ? .16 : .27);
    // greatcoat, its skirt swinging, tucked up out of the water
    ctx.beginPath(); ctx.moveTo(-H * .1, -H * .37); ctx.quadraticCurveTo(0, -H * .41, H * .1, -H * .36); ctx.lineTo(H * .095, -H * .08); ctx.lineTo(H * .13 + s * H * .02, H * .13); ctx.lineTo(-H * .14 + s * H * .02, H * .15); ctx.lineTo(-H * .1, -H * .08); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(H * .03, -H * .46, H * .062, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(H * .028, -H * .475, H * .082, H * .075, .12, Math.PI, TAU); ctx.fill(); ctx.fillRect(-H * .06, -H * .482, H * .175, H * .02); // helmet
    ctx.beginPath(); ctx.ellipse(-H * .13, -H * .24, H * .075, H * .115, .1, 0, TAU); ctx.fill(); // pack
    ctx.strokeStyle = 'rgba(214,210,198,.24)'; ctx.lineWidth = Math.max(.6, H * .012); ctx.beginPath(); ctx.moveTo(-H * .07, -H * .36); ctx.lineTo(H * .09, -H * .06); ctx.moveTo(-H * .1, -H * .06); ctx.lineTo(H * .1, -H * .06); ctx.stroke(); // strap and belt catch the sky
    ctx.strokeStyle = col; ctx.lineWidth = H * .065; ctx.beginPath();
    if (kind === 1) { ctx.moveTo(H * .06, -H * .34); ctx.lineTo(H * .17, -H * .42); ctx.lineTo(H * .1, -H * .55); ctx.stroke(); ctx.save(); ctx.translate(0, -H * .6); ctx.rotate(-.14); ctx.fillRect(-H * .24, -H * .085, H * .46, H * .16); ctx.fillStyle = 'rgba(220,216,204,.2)'; ctx.fillRect(-H * .24, -H * .085, H * .46, H * .018); ctx.restore(); } else if (kind === 2) { ctx.moveTo(H * .05, -H * .33); ctx.lineTo(-H * .02, -H * .14); ctx.lineTo(-H * .16, -H * .2); ctx.stroke(); } else {
      ctx.moveTo(H * .05, -H * .33); ctx.lineTo(H * .13, -H * .17); ctx.lineTo(H * .05, -H * .22); ctx.stroke(); ctx.lineWidth = H * .024; ctx.beginPath(); ctx.moveTo(-H * .06, -H * .02); ctx.lineTo(-H * .24, -H * .66); ctx.stroke(); }
    ctx.restore();
  }
  // Nearly two hundred men are in the picture at once, so each load, stride (8) and haze (5) is painted once and reused.
  // All of them share one sheet per size: hundreds of small pictures from one canvas draw much faster than from many.
  const MEN = {}, haze = (f) => mixc([34, 32, 29], [172, 168, 158], f * .92);
  function man(ctx, x, y, H, ph, kind, f) {
    const s = Math.floor((((ph % 1) + 1) % 1) * 8), q = Math.min(4, Math.round(f * 4)), big = H > 60, size = big ? 300 : 90, rows = big ? 2 : 5;
    let c = MEN[size];
    if (!c) {
      c = MEN[size] = canvas(size * 8, size * 3 * rows); const g = c.getContext('2d');
      for (let a = 0; a < 3 * rows; a++) for (let b = 0; b < 8; b++) soldier(g, (b + .5) * size, (a + .75) * size, size * .7, (b + .5) / 8, a % 3, rgba(haze((a / 3 | 0) / 4)));
    }
    const d = H / .7; ctx.drawImage(c, s * size, (kind + 3 * Math.min(q, rows - 1)) * size, size, size, x - d / 2, y - d * .75, d, d);
  }
  function wheel(ctx, x, y, r, col) { ctx.strokeStyle = col; ctx.lineWidth = r * .14; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.lineWidth = r * .07; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6 + x * .01; ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.stroke(); }
  function load(ctx, x, y, H, gun, col) {
    ctx.fillStyle = ctx.strokeStyle = col;
    if (gun) { // a light field gun, towed trail first
      poly(ctx, [[x - H * .12, y - H * .78], [x + H * .1, y - H * .72], [x + H * .14, y - H * .2], [x - H * .1, y - H * .2]]); ctx.fill();
      ctx.lineCap = 'butt'; ctx.lineWidth = H * .075; ctx.beginPath(); ctx.moveTo(x, y - H * .5); ctx.lineTo(x - H * .95, y - H * .66); ctx.stroke(); ctx.lineWidth = H * .06; ctx.beginPath(); ctx.moveTo(x, y - H * .3); ctx.lineTo(x + H * .8, y - H * .1); ctx.stroke(); wheel(ctx, x, y - H * .12, H * .3, col);
    } else {
      poly(ctx, [[x - H * .72, y - H * .62], [x + H * .6, y - H * .62], [x + H * .5, y - H * .32], [x - H * .62, y - H * .32]]); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - H * .66, y - H * .6); ctx.quadraticCurveTo(x - H * .4, y - H * .98, x, y - H * .92); ctx.quadraticCurveTo(x + H * .42, y - H * .9, x + H * .52, y - H * .6); ctx.fill(); // sacks under canvas
      wheel(ctx, x - H * .38, y - H * .12, H * .27, col); wheel(ctx, x + H * .32, y - H * .12, H * .25, col);
    }
  }
  function sivash(ctx, w, h, k, t, st) {
    const n = Math.floor(t * 12), hz = h * .37, tall = w < h, big = Math.min(h * .27, w * .42);
    ctx.save(); ctx.translate((hash(n + 3) - .5) * 1.4, (hash(n + 5) - .5) * 1.8); // the gate of an old camera is never still
    ctx.drawImage(layer(st, 'lake', w, h, (g) => {
      sky(g, w, h, [[0, '#bdb9ae'], [.7, '#dedad0'], [1, '#e6e2d8']], 0, hz);
      const wg = g.createLinearGradient(0, hz, 0, h); wg.addColorStop(0, '#d6d2c8'); wg.addColorStop(.3, '#aeaaa0'); wg.addColorStop(1, '#5e5b54'); g.fillStyle = wg; g.fillRect(-4, hz, w + 8, h - hz + 4);
      g.fillStyle = 'rgba(120,117,109,.5)'; g.beginPath(); g.moveTo(w * .5, hz + 1); for (let x = .5; x <= 1.02; x += .02) g.lineTo(x * w, hz - noise1(x * 14) * h * .012 * seg(x, .5, .75)); g.lineTo(w * 1.02, hz + 1); g.fill(); // the low far shore
    }), -3, -3, w + 6, h + 6);
    // ripples: short strokes, closer together towards the horizon
    [['rgba(236,233,224,.5)', 0], ['rgba(62,60,54,.32)', 500]].forEach(([c, o]) => {
      ctx.fillStyle = c;
      for (let i = 0; i < 260; i++) { const f = hash(i + o) ** 2.1, y = hz + 3 + f * (h - hz), l = (6 + f * 80) * (.5 + .5 * Math.sin(t * 1.1 + i)), x = ((hash(i + o + 90) + k * .05 * f + t * .003) % 1) * w; ctx.fillRect(x, y, l, .7 + f * 1.4); }
    });
    // The files. A man at distance D (1 is nearest) stands on a straight line that runs to a point on the horizon,
    // and the camera drifts along beside them. They come on for as long as you look: place i passes to place i - 1.
    [{ vx: .62, nx: .9, D0: 4.4, step: tall ? .5 : .24, n: tall ? 40 : 56, y: .32, seed: 40 }, { vx: .06, nx: 1.0, D0: .9, step: tall ? .3 : .15, n: tall ? 70 : 96, y: .335, seed: 0 }].forEach((L) => {
      const go = k * (tall ? 7 : 11) + t * .16, base = Math.floor(go), at = (i) => { const D = L.D0 + (i - go) * L.step, wob = (hash(i + L.seed) - .5) * .05; return { D, x: w * (L.vx + (L.nx + wob) / D - k * .05), y: hz + h * L.y / D, H: big / D }; };
      for (let i = base + L.n; i >= base - 1; i--) {
        const a = at(i); if (a.D < .8) continue;
        const f = 1 - Math.exp(-(a.D - 1) / 9), c = haze(f), col = rgba(c), q = ((i % 14) + 14) % 14, cart = q === 9, H = a.H;
        if (a.x > w * 1.35 || q === 8 || q === 10) continue; // the cart takes up three places
        ctx.fillStyle = rgba(c, .5); // broken reflection
        for (let j = 0; j < (H > 30 ? 9 : H > 12 ? 3 : 1); j++) { const yy = a.y + H * (.03 + j * (H > 30 ? .065 : .16)), ww = H * (cart ? .55 : .11) * (1 - j * .06) * (.7 + .4 * Math.sin(j * 2 + t * 2.2 + i)); ctx.fillRect(a.x - ww, yy, ww * 2, Math.max(.8, H * .025)); }
        if (cart) {
          load(ctx, a.x, a.y, H, (Math.floor(i / 14) & 1) === 0, col);
          ctx.strokeStyle = col; ctx.lineWidth = Math.max(.6, H * .014); [2, 3, 4].forEach((m) => { const b = at(i - m); if (b.D < .8) return; ctx.beginPath(); ctx.moveTo(a.x + H * .5, a.y - H * .3); ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - b.H * .3, b.x, b.y - b.H * .5); ctx.stroke(); });
        } else {
          const kind = q >= 5 && q <= 7 ? 2 : q === 2 || q === 12 ? 1 : 0;
          man(ctx, a.x, a.y, H * (.94 + hash(i + 3) * .12), t * .55 + hash(i) + k * 6, kind, f);
          if (H > 14 && (q % 3 === 0 || q === 13) && q < 5) man(ctx, a.x - H * .42, a.y - H * .07, H * .95, t * .55 + hash(i + 8), 0, f + .15); // some go two abreast
        }
        if (H > 14) { const ww = H * (cart ? .8 : .24); ctx.fillStyle = 'rgba(240,237,228,.7)'; ctx.fillRect(a.x - ww * 1.4, a.y + H * .012, ww * 1.5, Math.max(.8, H * .013)); ctx.fillRect(a.x - ww * .3, a.y - H * .006, ww * 1.4, Math.max(.8, H * .015)); }
      }
    });
    ctx.restore();
    fog(ctx, w, hz, h * .06, [226, 222, 212], .55);
    // the print: warm grey, grain, scratches that hold for a few frames, dirt, a flicker of a few percent
    grain(ctx, w, h, t, .62);
    ctx.fillStyle = `rgba(${hash(n) > .5 ? '255,250,236' : '20,18,14'},${(hash(n + 1) * .07).toFixed(3)})`; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { const e = Math.floor(t * (1.2 + i * .5) + i * 9); if (hash(e + i * 31) < .35) continue; ctx.fillStyle = i % 2 ? 'rgba(30,27,22,.28)' : 'rgba(255,252,240,.4)'; ctx.fillRect(hash(e * 1.7 + i) * w + Math.sin(t * 9 + i) * .8, 0, 1.1, h); }
    ctx.fillStyle = 'rgba(30,26,20,.6)'; for (let i = 0; i < 5; i++) { const q = 1 + hash(n + i * 4) * 3; ctx.fillRect(hash(n * 1.3 + i * 11) * w, hash(n * 2.1 + i * 7) * h, q, q * 1.6); }
    blit(ctx, layer(st, 'print', w, h, (g) => { const vg = g.createRadialGradient(w / 2, h * .46, Math.min(w, h) * .4, w / 2, h * .46, Math.max(w, h) * .68); vg.addColorStop(0, 'rgba(30,24,16,0)'); vg.addColorStop(1, 'rgba(30,24,16,.62)'); g.fillStyle = vg; g.fillRect(0, 0, w, h); }), w, h);
  }

  // ---------- sound: a few quiet one-shots, only when the sound is on ----------
  function gust() { // rises and falls; the kit's swell() stops dead, which wind does not
    if (!Sound.live()) return;
    const c = Sound.ctx, t0 = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain();
    s.buffer = Sound.noise(); s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t0); f.frequency.linearRampToValueAtTime(900, t0 + 2.4); f.frequency.linearRampToValueAtTime(240, t0 + 6);
    v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(.15, t0 + 2.4); v.gain.linearRampToValueAtTime(0, t0 + 6);
    s.connect(f); f.connect(v); v.connect(Sound.master); s.start(t0); s.stop(t0 + 6.1);
  }
  function crackle() {
    if (!Sound.live()) return;
    for (let i = 0; i < 22; i++) Sound.burst(Sound.master, 'bandpass', 700 + hash(i) * 900, 1.2, .03 + hash(i + 4) * .04, .02 + hash(i + 8) * .04, Sound.ctx.currentTime + hash(i + 12) * 5);
  }

  SCENES.mirror = {
    len: 1000,
    rest: .583,
    init(el, st) {
      st.L = {};
      st.k = kit(el, {
        label: 'A dark wet room with a mirror that holds a white field; an old photograph of a log house; carpenters raising the same house in new timber; the field before it sown, then in white flower in the wind; a fire of offcuts in the rain; and grainy newsreel of soldiers wading across a shallow lake.',
        kicker: 'Mirror · one take · memory, out of order',
        beats: [
          [.008, .125, 'Mirror is Tarkovsky’s own childhood: a house in the country in the 1930s, his mother, the war.'],
          [.152, .325, 'For the film, the summer house was built again from family photographs, on the foundations that had survived.'],
          [.345, .475, 'The crew rented the field in front of it and sowed it with buckwheat…'],
          [.495, .63, '…so that it would flower white, as he remembered.'],
          [.655, .73, 'The film keeps changing between colour, black and white, and newsreel.'],
          [.745, .805, 'The newsreel is real. In 1943 Soviet soldiers waded across Lake Sivash, in the Crimea.'],
          [.808, .87, 'Over it his father, the poet Arseny Tarkovsky, reads his own poems.'],
          [.89, .99, 'His mother appears in the film as herself, grown old.'],
        ],
      });
    },
    frame(p, t, el, st) {
      const { w, h, dpr } = st.k.size(), { ctx } = st.k, key = `${w}|${h}|${dpr}`;
      if (st.key !== key) { st.key = key; st.dpr = dpr; st.L = {}; }
      shots(ctx, w, h, p, t, [
        [0, .735, () => {
          if (p < .13) { room(ctx, w, h, t, smooth(seg(p, .03, .128)), 1, FLOWER, st); return; }
          const s = stateAt(p); s.p = p;
          if (p < .23) { photo(ctx, w, h, t, Math.min(smooth(seg(p, .148, .166)), 1 - smooth(seg(p, .196, .216))), s, st); return; }
          // a very slow push towards the house, all through the year, and back out by the fire
          const z = 1 + .1 * smooth(seg(p, .23, .6)) * (1 - smooth(seg(p, .62, .72)));
          ctx.translate(w * .5, h * .6); ctx.scale(z, z); ctx.translate(-w * .5, -h * .6); place(ctx, w, h, t, s, st);
          const bw = smooth(seg(p, .69, .712)); drain(ctx, w, h, bw); if (bw > 0) grain(ctx, w, h, t, .35 * bw);
        }],
        [.735, .875, (c, W, H, k) => sivash(ctx, w, h, k, t, st)],
        [.875, 1, (c, W, H, k) => room(ctx, w, h, t, .42 * (1 - smooth(k)), .25, { ...FLOWER, g1: mix(-.4, 2.5, seg(k, .15, .8)) }, st)],
      ], .008);
      if (p < .735 || p >= .875) { blit(ctx, layer(st, 'lens', w, h, (g) => { const v = g.createRadialGradient(w / 2, h * .5, Math.min(w, h) * .5, w / 2, h * .5, Math.hypot(w, h) * .56); v.addColorStop(0, 'rgba(18,18,12,0)'); v.addColorStop(1, 'rgba(14,14,10,.55)'); g.fillStyle = v; g.fillRect(0, 0, w, h); }), w, h); grain(ctx, w, h, t, .1); }
      const end = seg(p, .985, 1.0) * .7; if (end > 0) { ctx.fillStyle = `rgba(6,5,4,${end})`; ctx.fillRect(0, 0, w, h); }
      // evaluated on every frame, so that cross() always knows where the scroll was
      if (cross(st, 'g1', p, .52)) gust();
      if (cross(st, 'g2', p, .575)) gust();
      if (cross(st, 'fire', p, .66)) crackle();
      st.k.beat(p);
    },
  };

  // Wind in leaves, breathing slowly, and a little rain.
  Sound.beds.mirror = function () {
    return this.bed(1, (k) => {
      const [, f, v] = k.noise('lowpass', 420, .4, .06);
      k.lfo(f.frequency, .06, 160); k.lfo(v.gain, .043, .025);
      const [, , leaf] = k.noise('bandpass', 1500, .5, .009); k.lfo(leaf.gain, .071, .005);
      k.noise('bandpass', 2600, .5, .004);
    });
  };
}
