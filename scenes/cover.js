// The cover: a field at dusk, a wooden house, a bare tree, and the wind.
// Scroll is a slow push forward across the field. Twice a gust comes out of the far trees and rolls through the
// grass towards the camera; near the end it starts to rain and the picture goes dark. Time moves the grass, the
// mist and the rain. Nothing here is one film: it is the ground most of them stand on.
{
  const MIST = sprite([[0, 'rgba(176,182,170,.42)'], [.5, 'rgba(176,182,170,.13)'], [1, 'rgba(176,182,170,0)']]);
  const WARM = sprite([[0, 'rgba(226,171,78,.5)'], [.35, 'rgba(226,171,78,.14)'], [1, 'rgba(226,171,78,0)']]);
  const puffs = (() => { const r = rng(11); return Array.from({ length: 7 }, () => ({ x: r(), y: r(), s: .5 + r(), v: .4 + r(), ph: r() * 9 })); })();
  // Every blade of grass: where it stands (x across, z 0 far … 1 near), how tall, how stiff.
  const blades = (() => { const r = rng(5); return Array.from({ length: 1500 }, () => ({ x: r(), z: Math.pow(r(), 1.7), l: .6 + r() * .8, k: .6 + r() * .8, c: r() })); })().sort((a, b) => a.z - b.z);

  // The bare tree, grown once from a seed: one list of [x0, y0, x1, y1] per branching depth, in units of its own
  // height. Every branch of one depth has the same width, so each depth is drawn with a single stroke.
  const twigs = [];
  (function grow(x, y, a, len, wd, d, r) {
    const x1 = x + Math.sin(a) * len, y1 = y - Math.cos(a) * len;
    (twigs[d] ||= { wd, list: [] }).list.push([x, y, x1, y1]);
    if (d > 6 || len < .02) return;
    const n = d < 2 ? 2 : 2 + (r() > .6 ? 1 : 0);
    for (let i = 0; i < n; i++) grow(x1, y1, a + (i - (n - 1) / 2) * (.5 + r() * .35) + (r() - .5) * .3, len * (.62 + r() * .16), wd * .62, d + 1, r);
  })(0, 0, -.06, .3, .034, 0, rng(21));

  SCENES.field = {
    len: 380,
    rest: .16,
    init(el, st) { st.cv = el.querySelector('.cv'); st.ctx = st.cv.getContext('2d'); },
    frame(p, t, el, st) {
      const { cv, ctx } = st;
      fit(cv);
      const dpr = cv.width / Math.max(1, cv.clientWidth), w = cv.clientWidth, h = cv.clientHeight;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const k = c01(p), z = smooth(seg(k, .02, .96)); // z: how far the camera has pushed in
      const hz = h * mix(.56, .5, z);
      const night = seg(k, .55, .95);

      // dusk: a cold sky with one warm band low down, cooling as the scroll goes on
      sky(ctx, w, h, [[0, rgba(mixc([20, 24, 28], [8, 9, 10], night))], [.55, rgba(mixc([62, 66, 62], [20, 22, 22], night))], [.86, rgba(mixc([150, 128, 92], [44, 42, 38], night))], [1, rgba(mixc([176, 150, 104], [52, 48, 42], night))]], 0, hz);
      const gr = h * .7;
      ctx.globalAlpha = 1 - night * .8; ctx.drawImage(WARM, w * .68 - gr, hz - gr * .5, gr * 2, gr); ctx.globalAlpha = 1;

      // far forest, two lines of it, sliding apart a little as we move
      ridge(ctx, w, hz + 2, hz, h * .06, 7, 3, rgba(mixc([44, 50, 44], [14, 16, 15], night)), z * .03);
      ridge(ctx, w, hz + 2, hz + h * .012, h * .09, 4, 9, rgba(mixc([26, 31, 27], [9, 11, 10], night)), z * .07);

      // the field itself, lighter far away where the mist lies
      const fg = ctx.createLinearGradient(0, hz, 0, h);
      fg.addColorStop(0, rgba(mixc([92, 96, 70], [26, 28, 22], night))); fg.addColorStop(.3, rgba(mixc([58, 64, 42], [17, 19, 14], night))); fg.addColorStop(1, rgba(mixc([18, 21, 13], [6, 7, 5], night)));
      ctx.fillStyle = fg; ctx.fillRect(0, hz, w, h - hz);

      // mist lying on the far edge of the field, behind the house and the tree so that they stand out of it
      fog(ctx, w, hz + h * .015, h * .06, [170, 176, 160], .3 * (1 - night * .6));

      // the house, far left, one lit window; and the tree, right of centre. Both grow as we come closer.
      const sc = mix(1, 1.9, z);
      const hx = w * mix(.2, .06, z), hy = hz + h * .035 * sc, hs = h * .085 * sc;
      ctx.fillStyle = rgba(mixc([22, 22, 19], [8, 8, 7], night));
      ctx.fillRect(hx - hs * .9, hy - hs * .62, hs * 1.8, hs * .62);
      poly(ctx, [[hx - hs * 1.02, hy - hs * .6], [hx, hy - hs * 1.12], [hx + hs * 1.02, hy - hs * .6]]); ctx.fill();
      ctx.fillRect(hx + hs * .42, hy - hs * 1.2, hs * .13, hs * .4);
      ctx.fillStyle = `rgba(232,180,88,${(.75 + .2 * Math.sin(t * 1.7) * Math.sin(t * .61)).toFixed(3)})`;
      ctx.fillRect(hx - hs * .34, hy - hs * .4, hs * .22, hs * .22);
      glow(ctx, hx - hs * .23, hy - hs * .29, hs * 1.3, [232, 180, 88], .22);

      const tx = w * mix(.66, .74, z), ty = hz + h * .07 * sc, th = h * .34 * sc;
      ctx.strokeStyle = rgba(mixc([14, 14, 12], [4, 4, 4], night)); ctx.lineCap = 'round';
      twigs.forEach(({ wd, list }, d) => {
        ctx.lineWidth = Math.max(.6, wd * th);
        ctx.beginPath();
        list.forEach(([x0, y0, x1, y1], i) => {
          const sway = Math.sin(t * .8 + i * .37) * .0016 * d * d; // the thin ends move, the trunk does not
          ctx.moveTo(tx + x0 * th, ty + y0 * th); ctx.lineTo(tx + (x1 + sway) * th, ty + y1 * th);
        });
        ctx.stroke();
      });

      // thinner mist drifting in front of them
      ctx.globalAlpha = .5 * (1 - night * .6);
      puffs.forEach((f) => {
        const s = h * (.22 + f.s * .4), x = ((f.x + t * .005 * f.v + z * .2 * (f.x - .5)) % 1.3 - .15) * w, y = hz - s * .3 + (f.y - .4) * h * .12 + Math.sin(t * .1 + f.ph) * 5;
        ctx.drawImage(MIST, x - s, y, s * 2, s * .7);
      });
      ctx.globalAlpha = 1;

      // somebody standing in the field, looking at the house: small, so the field is large
      const px = w * mix(.44, .4, z), py = hz + (h - hz) * mix(.3, .42, z), ph = h * mix(.045, .075, z);
      human(ctx, px, py, ph, { color: rgba(mixc([10, 10, 9], [3, 3, 3], night)), coat: .7 });

      // grass. A gust is a band of bending that travels from the trees (z = 0) to the camera (z = 1);
      // two of them cross the field while the cover is on screen.
      const g1 = seg(k, .08, .46), g2 = seg(k, .5, .9);
      ctx.lineCap = 'round';
      // Drawn in eight bands from far to near, one stroke per band: a stroke per blade costs far too much.
      const BANDS = 8, lit = [];
      for (let bi = 0, i = 0; bi < BANDS; bi++) {
        const zc = (bi + .5) / BANDS;
        ctx.strokeStyle = rgba(mixc(mixc([120, 124, 84], [30, 36, 20], zc), [12, 14, 9], night * .8), .5 + zc * .5);
        ctx.lineWidth = .6 + zc * 2.2;
        ctx.beginPath();
        for (; i < blades.length && blades[i].z < (bi + 1) / BANDS; i++) {
          const b = blades[i];
          const y = hz + (h - hz) * (.06 + b.z * 1.02), len = h * (.012 + b.z * b.z * .15) * b.l;
          if (y - len > h) continue;
          const near = Math.exp(-(((b.z - g1 * 1.3 + .15) / .12) ** 2)) + Math.exp(-(((b.z - g2 * 1.3 + .15) / .12) ** 2));
          const bend = (.12 + .1 * Math.sin(t * 1.3 * b.k + b.x * 40 + b.z * 9)) + near * 1.15;
          const x = (b.x * 1.3 - .15 + (b.x - .5) * z * b.z * .5) * w;
          const cx = x + bend * len * .35, cy = y - len * .6, ex = x + bend * len, ey = y - len * (1 - bend * .28);
          ctx.moveTo(x, y); ctx.quadraticCurveTo(cx, cy, ex, ey);
          if (near > .3) lit.push(x, y, cx, cy, ex, ey, b.z);
        }
        ctx.stroke();
      }
      // the blades inside a gust show their pale undersides
      ctx.strokeStyle = rgba([208, 200, 150], .3 * (1 - night)); ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < lit.length; i += 7) { ctx.moveTo(lit[i], lit[i + 1]); ctx.quadraticCurveTo(lit[i + 2], lit[i + 3], lit[i + 4], lit[i + 5]); }
      ctx.stroke();

      // rain at the end, and the dark
      const rain = seg(k, .62, .82);
      if (rain > 0) flecks(ctx, w, h, { n: 220, seed: 4, color: 'rgba(210,214,206,.5)', size: 1, fall: 2.6, drift: -.25, len: h * .035, t, alpha: rain });
      const dark = seg(k, .88, .99);
      if (dark > 0) { ctx.fillStyle = `rgba(10,9,7,${dark.toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
    },
  };
}
