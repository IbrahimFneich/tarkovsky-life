// Ivan's Childhood: an original black-and-white landscape in tribute to the film. It does not restage its story.
//
// One camera tracks slowly to the right along a wide river valley in the east during the war. Eight stretches of it
// go by, and they alternate: four dark, wet and low (the war), four bright and overexposed (summer).
//   0–.14   night     the river has flooded the fields: a line of drowned telegraph poles, a roof, a first flare
//   .14–.26 SUMMER    a birch wood in the sun
//   .26–.4  dusk      a burnt plain in driving rain, a ruined windmill, puddles
//   .4–.5   SUMMER    a meadow with an old sweep well, wind in the grass
//   .5–.68  night     the drowned wood: trunks in black water, a heron on a fallen trunk, three flares
//   .68–.78 SUMMER    horses standing at the river
//   .78–.87 night     rain on the flood, a landing stage, an empty boat tied to it
//   .87–1   SUMMER    a wide shore, nets drying, the same boat pulled up on the sand
// A skein of geese flies the whole way with us; it is the thread that ties the stretches together.
//
// The world: 1 unit = the height of the picture. Everything stands on a flat ground and has a place (x, d), where d
// is its scale: 1 is near, 0 is the horizon. It lands at screen x = middle + (x - cam)·d and y = horizon + eye·d, so
// parallax and size follow from d alone. Each stretch has x = 0 at the point the camera passes halfway through it,
// which keeps its subject in the frame on a wide screen and on an upright phone.
// Every colour goes through g(v, a): one grey value, so nothing can pick up a tint.
{
  const g = (v, a = 1) => { v = Math.max(0, Math.min(255, v)) | 0; return `rgba(${v},${v},${v},${a})`; };
  const EYE = .3;
  const LIGHT = sprite([[0, g(255, 1)], [.1, g(255, .62)], [.35, g(255, .17)], [1, g(255, 0)]]);
  const SMOKE = sprite([[0, g(18, .75)], [.45, g(24, .4)], [1, g(30, 0)]]);
  const MIST = sprite([[0, g(255, .4)], [.5, g(255, .13)], [1, g(255, 0)]]);
  const many = (n, seed, f) => { const r = rng(seed); return Array.from({ length: n }, (_, i) => f(r, i)); };
  const byDepth = (a, b) => a.d - b.d;
  const line = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };

  // ---------- where things stand ----------
  const BIRCHES = many(150, 31, (r) => { const d = .13 + 1.25 * Math.pow(r(), 2.3); return { d, x: (r() - .5) * (3.4 / d + 1.4), v: r() * 5 | 0, s: .85 + r() * .3 }; })
    .filter((b) => !(b.d > .45 && Math.abs(b.x - .1) < .2)).sort(byDepth); // a gap in the near trees, so one can see in
  const DROWNED = many(74, 8, (r) => { const d = .15 + 1.0 * Math.pow(r(), 1.7); return { d, x: (r() - .5) * (3 / d + 1.6), v: r() * 6 | 0, s: .8 + r() * .4 }; })
    .filter((b) => !(b.d > .32 && b.d < 1.05 && Math.abs(b.x - .12) < .34)).sort(byDepth);
  const SPARSE = many(24, 77, (r) => { const d = .14 + .5 * r() * r(); return { d, x: (r() - .5) * (3 / d), v: r() * 6 | 0, s: .5 + r() * .4 }; }).sort(byDepth);
  const BLADES = many(1100, 5, (r) => ({ x: r(), d: .16 + 1.5 * Math.pow(r(), 1.25), l: .5 + r(), k: r() })).sort(byDepth);
  const BITS = many(340, 15, (r) => ({ x: r(), d: .1 + 1.5 * Math.pow(r(), 1.3), l: .4 + r(), k: r() }));
  const POOLS = [[-1.1, .3, .3], [.9, .34, .26], [-.35, .46, .2], [1.35, .55, .24], [.24, .7, .24], [-.95, .8, .26], [.75, 1.05, .22], [2.3, .42, .3]].map(([x, d, r], i) => ({ x, d, r, n: i * 2.7 }));
  const PUFFS = many(8, 11, (r) => ({ x: r(), y: r(), s: .5 + r(), v: .4 + r() }));

  // (Helpers here are const, not function declarations: those would leak out of this block and could clash.)

  // ---------- things painted once ----------
  // tex(w, h, draw) paints into a canvas w × h units, with (0, 0) at the middle of its bottom edge.
  const build = function (h, dpr) {
    const tex = (w, ht, draw, q = 1) => {
      const c = document.createElement('canvas'), u = h * dpr * q;
      c.width = Math.ceil(w * u); c.height = Math.ceil(ht * u);
      const x = c.getContext('2d');
      x.setTransform(u, 0, 0, u, c.width / 2, c.height); x.lineCap = 'round'; x.lineJoin = 'round';
      draw(x);
      return { c, w, h: ht };
    };
    const T = {};

    // clouds: noise at a small size; stretching it is what makes it soft
    const clouds = (seed, lo, hi) => {
      const c = document.createElement('canvas'); c.width = 420; c.height = 150;
      const x = c.getContext('2d'), im = x.createImageData(420, 150);
      for (let j = 0; j < 150; j++) for (let i = 0; i < 420; i++) {
        const u = i / 44 + seed, v = j / 17;
        const n = noise2(u, v) * .52 + noise2(u * 2.1 + 5, v * 2.1) * .27 + noise2(u * 4.3, v * 4.3 + 7) * .14 + noise2(u * 9, v * 9) * .07;
        const o = (j * 420 + i) * 4, a = smooth(seg(n, lo, hi));
        im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = a * 255;
      }
      x.putImageData(im, 0, 0);
      return c;
    };
    T.storm = clouds(3, .3, .72); T.summer = clouds(40, .5, .68);

    const G = document.createElement('canvas'); G.width = G.height = 200;
    { const x = G.getContext('2d'), im = x.createImageData(200, 200), r = rng(2); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = r() > .5 ? 255 : 0; im.data[i + 3] = r() * 26; } x.putImageData(im, 0, 0); }
    T.grain = G;

    // a far bank of trees
    const bank = (seed, tone) => tex(3.4, .13, (x) => {
      const r = rng(seed); x.fillStyle = g(tone); x.fillRect(-1.7, -.012, 3.4, .012);
      for (let i = 0; i < 1500; i++) {
        const px = -1.7 + r() * 3.4, ht = .008 + .085 * (noise1(px * 3 + seed) * .7 + noise1(px * 11) * .3) * (.35 + r() * .65);
        if (r() > .8) { poly(x, [[px - ht * .2, 0], [px, -ht * 1.25], [px + ht * .2, 0]]); x.fill(); } else { x.beginPath(); x.ellipse(px, -ht * .55, ht * .2 + .003, ht * .55, 0, 0, TAU); x.fill(); }
      }
    }, .5);
    T.bankDark = bank(4, 12); T.bankPale = bank(9, 176);

    // drowned alders: straight, snapped off, a few stubs of branches
    T.dead = many(6, 90, (r) => tex(.36, 1.3, (x) => {
      const H = .85 + r() * .42, W = .017 + r() * .016, lean = (r() - .5) * .07;
      x.fillStyle = x.strokeStyle = g(7);
      poly(x, [[-W * 1.7, 0], [-W, -.08], [lean - W * .5, -H], [lean, -H - .035 * r()], [lean + W * .2, -H + .03], [lean + W * .55, -H - .015], [W, -.08], [W * 1.7, 0]]); x.fill();
      for (let i = 0; i < 7; i++) {
        const y = -H * (.35 + r() * .6), s = r() > .5 ? 1 : -1, l = .03 + r() * .1, bx = lean * (-y / H);
        x.lineWidth = .007; line(x, [[bx, y], [bx + s * l * .6, y - l * .3]]);
        x.lineWidth = .0035; line(x, [[bx + s * l * .6, y - l * .3], [bx + s * l, y - l * (.4 + r() * .5)]]); line(x, [[bx + s * l * .5, y - l * .25], [bx + s * l * .75, y + l * .1]]);
      }
      x.lineWidth = .0016; // bark, catching a little light on one side
      for (let i = 0; i < 46; i++) { const y = -r() * H * .95, px = lean * (-y / H) + W * (.1 + r() * .6); x.strokeStyle = g(40 + r() * 34, .7); line(x, [[px, y], [px + .001, y - .01 - r() * .03]]); }
    }, .7));

    // birches, at three distances: the far ones are paler and need fewer pixels
    T.birch = [.25, .5, .8].map((q, lv) => many(5, 200 + lv, (r) => tex(.2, 1.5, (x) => {
      const W = .024 + r() * .012, bend = (r() - .5) * .05, haze = [.62, .32, 0][lv], v = (a) => g(mix(a, 226, haze));
      const at = (y) => bend * Math.sin(-y * 2.1);
      for (let y = 0; y > -1.5; y -= .012) {
        const ww = W * (1 + y * .28) * (y > -.05 ? 1 + (y + .05) * 9 : 1), cx = at(y);
        [[-1, .5, 128], [-.55, .5, 188], [-.1, .7, 238], [.35, .65, 255]].forEach(([a, l, tone]) => { x.fillStyle = v(tone); x.fillRect(cx + a * ww, y - .013, l * ww, .0145); });
      }
      const mark = (y, a, l, th) => { const cx = at(y); x.fillStyle = v(22); x.beginPath(); x.ellipse(cx + a * W, y, l * W, th, 0, 0, TAU); x.fill(); };
      for (let i = 0; i < 64; i++) { const a = -.8 + r() * 1.3; mark(-r() * 1.5, a, Math.min(.12 + r() * .42, .85 - Math.abs(a) * .5), .0012 + r() * .0028); }
      for (let i = 0; i < 6; i++) { const y = -.12 - r() * 1.3; x.fillStyle = v(16); poly(x, [[at(y) - W * .6, y], [at(y), y - .035], [at(y) + W * .55, y + .003], [at(y), y - .008]]); x.fill(); }
      for (let i = 0; i < 18; i++) mark(-r() * .09, (r() - .5) * 1.7, .2 + r() * .5, .002 + r() * .006);
    }, q)));
    // hanging birch twigs with small leaves
    T.leaves = many(3, 300, (r) => tex(.8, .5, (x) => {
      for (let i = 0; i < 26; i++) {
        let px = (r() - .5) * .66, y = -.5; const l = .12 + r() * .3, dx = (r() - .5) * .1;
        x.strokeStyle = g(70, .8); x.lineWidth = .0016; x.beginPath(); x.moveTo(px, y); x.quadraticCurveTo(px + dx, y + l * .3, px + dx, y + l); x.stroke();
        for (let k = 0; k < 24; k++) { const u = r(); x.fillStyle = g([72, 118, 170, 232][r() * 4 | 0], .92); x.beginPath(); x.ellipse(px + dx * Math.min(1, u * 1.6) + (r() - .5) * .04, y + l * u, .0045 + r() * .005, .0035, r() * 3, 0, TAU); x.fill(); }
      }
    }, .7));

    // a wooden post mill, shot through and leaning; the holes are cut out, so the sky shows through them
    T.mill = tex(.8, 1, (x) => {
      const r = rng(17);
      x.fillStyle = x.strokeStyle = g(9);
      x.lineWidth = .03; line(x, [[-.17, 0], [.02, -.24], [.2, 0]]); line(x, [[.02, 0], [.02, -.3]]); x.lineWidth = .018; line(x, [[-.13, -.06], [.17, -.06]]);
      x.save(); x.translate(.02, -.2); x.rotate(.045);
      poly(x, [[-.17, 0], [-.145, -.42], [-.09, -.55], [-.02, -.62], [.0, -.56], [.05, -.585], [.09, -.5], [.15, -.41], [.17, 0]]); x.fill();
      for (let i = 0; i < 17; i++) { const bx = -.16 + i * .02; x.strokeStyle = g(i % 3 ? 27 : 38, .9); x.lineWidth = .0028; line(x, [[bx, -.01], [bx * .9, -.4 - r() * .03]]); }
      x.globalCompositeOperation = 'destination-out';
      [[-.1, -.3, .035, .1], [.07, -.21, .028, .06], [-.045, -.5, .03, .055], [.1, -.42, .03, .03], [-.12, -.1, .02, .05]].forEach(([a, b, c, d]) => { poly(x, [[a - c, b], [a - c * .4, b - d], [a + c * .3, b - d * .7], [a + c, b - d * .2], [a + c * .5, b + d * .3]]); x.fill(); });
      x.globalCompositeOperation = 'source-over'; x.strokeStyle = g(12); x.lineWidth = .007;
      line(x, [[-.14, -.33], [-.06, -.33]]); line(x, [[-.1, -.42], [-.1, -.2]]); line(x, [[-.08, -.5], [0, -.53]]); line(x, [[.07, -.27], [.07, -.16]]);
      x.restore();
      x.fillStyle = g(9); x.lineWidth = .013; x.strokeStyle = g(9); line(x, [[-.13, -.2], [-.34, 0]]); line(x, [[-.11, -.2], [-.31, 0]]);
    });
    // one arm of its sails; full = how much of the lattice is left
    T.sail = [1, .55, .2].map((full, i) => tex(.14, .46, (x) => {
      const r = rng(50 + i); x.strokeStyle = g(9); x.lineWidth = .013; line(x, [[0, 0], [0, -.44 * Math.max(.4, full)]]);
      x.lineWidth = .0045; const top = .44 * full;
      for (let y = .1; y < top; y += .03) if (r() > .16) line(x, [[-.014, -y], [.055 * (r() > .25 ? 1 : .5), -y]]);
      line(x, [[.03, -.1], [.03, -top]]); if (full > .6) line(x, [[.055, -.12], [.054, -top * .9]]);
    }));

    // steel tank obstacles and a burnt stump
    T.hedgehog = tex(.3, .24, (x) => { x.strokeStyle = g(10); x.lineWidth = .02; x.lineCap = 'butt'; line(x, [[-.12, 0], [.1, -.21]]); line(x, [[.12, 0], [-.09, -.2]]); line(x, [[-.03, .0], [.03, -.22]]); x.strokeStyle = g(66); x.lineWidth = .003; line(x, [[-.125, -.008], [.093, -.215]]); });
    T.stump = tex(.3, .5, (x) => { x.fillStyle = x.strokeStyle = g(8); poly(x, [[-.035, 0], [-.018, -.3], [-.004, -.44], [.004, -.36], [.018, -.4], [.02, -.28], [.035, 0]]); x.fill(); x.lineWidth = .008; line(x, [[0, -.27], [.08, -.38]]); line(x, [[0, -.2], [-.07, -.31], [-.075, -.36]]); });
    T.pole = tex(.24, .8, (x) => { x.strokeStyle = g(9); x.lineWidth = .017; line(x, [[0, 0], [0, -.78]]); x.lineWidth = .011; line(x, [[-.09, -.72], [.09, -.72]]); line(x, [[-.07, -.65], [.07, -.65]]); x.lineWidth = .009; [-.085, .085, -.065, .065].forEach((a, i) => line(x, [[a, i < 2 ? -.72 : -.65], [a, i < 2 ? -.75 : -.68]])); });
    // the roof of a farmhouse, all that the flood has left above water
    T.roof = tex(.7, .3, (x) => {
      x.fillStyle = g(10); poly(x, [[-.32, 0], [-.31, -.05], [-.2, -.2], [.17, -.205], [.31, -.05], [.32, 0]]); x.fill(); x.fillRect(.05, -.27, .045, .1);
      const r = rng(6); for (let i = 0; i < 60; i++) { const u = r(), v = r(); x.fillStyle = g(26 + r() * 26); x.fillRect(mix(-.29, .26, u) * (1 - v * .33), -.055 - v * .14, .02, .0022); }
      x.globalCompositeOperation = 'destination-out'; poly(x, [[-.14, -.09], [-.12, -.16], [-.07, -.17], [-.04, -.11], [-.08, -.07]]); x.fill(); x.globalCompositeOperation = 'source-over'; x.strokeStyle = g(10); x.lineWidth = .006; [-.115, -.085, -.06].forEach((a) => line(x, [[a, -.06], [a, -.18]]));
    });

    // the rowing boat, empty, oars shipped: once by night and once in the sun
    const boat = (hull, dark, lit) => tex(.66, .2, (x) => {
      x.fillStyle = g(dark); x.beginPath(); x.ellipse(0, -.103, .285, .021, 0, 0, TAU); x.fill();
      x.strokeStyle = g(lit); x.lineWidth = .009; [-.12, .03, .17].forEach((a) => line(x, [[a, -.115], [a + .018, -.09]]));
      x.fillStyle = g(hull); x.beginPath(); x.moveTo(-.31, -.135); x.bezierCurveTo(-.2, -.075, .16, -.075, .31, -.15); x.bezierCurveTo(.28, -.06, .24, -.01, .17, 0); x.lineTo(-.22, 0); x.bezierCurveTo(-.27, -.03, -.3, -.08, -.31, -.135); x.fill();
      x.strokeStyle = g(dark, .8); x.lineWidth = .0028; [.026, .052].forEach((o) => { x.beginPath(); x.moveTo(-.295 + o * .5, -.13 + o); x.bezierCurveTo(-.2, -.075 + o, .16, -.075 + o, .295 - o * .5, -.145 + o); x.stroke(); });
      x.strokeStyle = g(lit); x.lineWidth = .006; x.beginPath(); x.moveTo(-.31, -.135); x.bezierCurveTo(-.2, -.075, .16, -.075, .31, -.15); x.stroke();
      x.lineWidth = .007; line(x, [[-.25, -.135], [.2, -.112]]); x.lineWidth = .016; line(x, [[-.3, -.139], [-.25, -.135]]);
    });
    T.boatNight = boat(15, 5, 88); T.boatDay = boat(96, 48, 214);
    // a trunk fallen across the shallows, and a heron on it
    T.log = tex(1.1, .3, (x) => {
      const r = rng(12); x.fillStyle = x.strokeStyle = g(8);
      x.beginPath(); x.moveTo(-.4, 0); x.bezierCurveTo(-.42, -.07, -.34, -.075, -.28, -.066); x.bezierCurveTo(-.1, -.05, .1, -.085, .28, -.06); x.bezierCurveTo(.38, -.05, .46, -.04, .53, -.012); x.lineTo(.53, 0); x.fill();
      for (let i = 0; i < 17; i++) { const a = -2.9 + i * .165, l = .07 + r() * .12; x.lineWidth = .005 + r() * .01; x.beginPath(); x.moveTo(-.37, -.035); x.quadraticCurveTo(-.37 + Math.cos(a) * l * .7, -.035 + Math.sin(a) * l * .5, -.37 + Math.cos(a + .3) * l, Math.min(0, -.035 + Math.sin(a + .3) * l)); x.stroke(); }
      x.lineWidth = .012; line(x, [[.24, -.06], [.29, -.17], [.27, -.24]]); x.lineWidth = .006; line(x, [[.29, -.17], [.36, -.22]]); line(x, [[.27, -.21], [.24, -.26]]); line(x, [[.4, -.04], [.46, -.12]]);
      x.strokeStyle = g(96, .8); x.lineWidth = .0024; for (let i = 0; i < 40; i++) { const a = -.33 + r() * .75, y = -.012 - r() * .036; line(x, [[a, y], [a + .02 + r() * .04, y - .001]]); }
    });
    T.heron = tex(.3, .46, (x) => {
      x.strokeStyle = g(12); x.lineWidth = .006; line(x, [[.0, -.07], [.004, -.2]]); line(x, [[.022, -.07], [.016, -.13], [.012, -.2]]);
      x.fillStyle = g(24); x.beginPath(); x.moveTo(.052, -.27); x.bezierCurveTo(.05, -.2, -.02, -.17, -.12, -.135); x.bezierCurveTo(-.09, -.2, -.03, -.275, .03, -.29); x.fill();
      x.strokeStyle = g(24); x.lineWidth = .017; x.beginPath(); x.moveTo(.035, -.265); x.bezierCurveTo(.085, -.3, .0, -.33, .04, -.39); x.stroke();
      x.beginPath(); x.ellipse(.048, -.395, .021, .0125, .1, 0, TAU); x.fill(); poly(x, [[.06, -.404], [.135, -.386], [.06, -.387]]); x.fill();
      x.lineWidth = .0045; line(x, [[.04, -.402], [-.02, -.385]]); // the crest
      x.strokeStyle = g(140); x.lineWidth = .003; x.beginPath(); x.moveTo(.03, -.29); x.bezierCurveTo(-.03, -.275, -.085, -.205, -.115, -.14); x.stroke();
    });
    T.stage = tex(.9, .2, (x) => { x.strokeStyle = g(9); x.fillStyle = g(12); x.fillRect(-.42, -.1, .84, .018); x.lineWidth = .016; [-.38, -.2, -.02, .17, .36].forEach((a, i) => line(x, [[a, 0], [a, -.12 - (i % 2) * .05]])); x.strokeStyle = g(84); x.lineWidth = .003; line(x, [[-.42, -.101], [.42, -.101]]); });

    // the well: a crib of logs and the forked post that carries its sweep
    T.well = tex(.9, .8, (x) => {
      x.strokeStyle = g(74); x.lineWidth = .028; line(x, [[-.27, 0], [-.27, -.56]]); x.lineWidth = .016; line(x, [[-.27, -.52], [-.3, -.62]]); line(x, [[-.27, -.52], [-.24, -.62]]);
      x.strokeStyle = g(150); x.lineWidth = .005; line(x, [[-.262, -.02], [-.262, -.5]]);
      x.fillStyle = g(38); poly(x, [[.02, -.2], [.09, -.232], [.36, -.232], [.31, -.2]]); x.fill();
      poly(x, [[.31, -.2], [.36, -.232], [.36, -.03], [.31, 0]]); x.fillStyle = g(84); x.fill();
      for (let i = 0; i < 5; i++) { const y = -.022 - i * .04; x.strokeStyle = g(112); x.lineWidth = .037; line(x, [[.03, y], [.3, y]]); x.strokeStyle = g(196); x.lineWidth = .009; line(x, [[.025, y - .011], [.305, y - .011]]); x.strokeStyle = g(58); x.lineWidth = .004; line(x, [[.012, y + .018], [.318, y + .018]]); x.fillStyle = g(158); [.022, .308].forEach((a) => { x.beginPath(); x.arc(a, y, .017, 0, TAU); x.fill(); }); }
      x.strokeStyle = g(206); x.lineWidth = .014; line(x, [[.02, -.2], [.31, -.2]]);
    });

    // horses in profile, facing right: head up, or down at the water
    const horseTex = (tone, down) => tex(1.7, 1.4, (x) => {
      const leg = (pts, w) => pts.slice(1).forEach((b, i) => { x.lineWidth = w[i]; line(x, [pts[i], b]); });
      const hoof = (a) => { x.fillStyle = g(tone * .5); poly(x, [[a - .03, 0], [a - .02, -.045], [a + .03, -.045], [a + .05, 0]]); x.fill(); };
      x.strokeStyle = g(tone * .68); leg([[.27, -.52], [.33, -.28], [.31, -.03]], [.085, .05]); hoof(.31); x.strokeStyle = g(tone * .68); leg([[-.36, -.58], [-.33, -.4], [-.42, -.26], [-.38, -.03]], [.13, .07, .048]); hoof(-.38);
      x.fillStyle = x.strokeStyle = g(tone);
      x.beginPath(); x.moveTo(.25, -1); x.bezierCurveTo(.1, -.91, -.12, -.91, -.28, -.985); x.bezierCurveTo(-.45, -1.03, -.57, -.92, -.57, -.76); x.bezierCurveTo(-.57, -.62, -.46, -.52, -.33, -.54); x.bezierCurveTo(-.15, -.44, .1, -.44, .28, -.5); x.bezierCurveTo(.42, -.53, .47, -.66, .44, -.78); x.closePath(); x.fill();
      leg([[.33, -.6], [.36, -.29], [.355, -.03]], [.1, .052]); hoof(.355); x.strokeStyle = g(tone); leg([[-.43, -.66], [-.42, -.42], [-.52, -.27], [-.485, -.03]], [.17, .08, .05]); hoof(-.485);
      x.fillStyle = x.strokeStyle = g(tone);
      const hd = (hx, hy, a) => { x.save(); x.translate(hx, hy); x.rotate(a); x.beginPath(); x.moveTo(-.05, -.07); x.quadraticCurveTo(.1, -.085, .27, -.035); x.quadraticCurveTo(.31, .01, .27, .045); x.quadraticCurveTo(.13, .05, .07, .1); x.quadraticCurveTo(-.03, .12, -.07, .03); x.fill(); poly(x, [[-.05, -.05], [-.075, -.15], [.0, -.07]]); x.fill(); x.restore(); };
      x.beginPath();
      if (down) { x.moveTo(.18, -.99); x.bezierCurveTo(.42, -.95, .62, -.68, .73, -.4); x.lineTo(.63, -.29); x.bezierCurveTo(.56, -.45, .48, -.55, .36, -.56); } else { x.moveTo(.14, -.98); x.bezierCurveTo(.36, -1.06, .47, -1.2, .56, -1.33); x.lineTo(.68, -1.2); x.bezierCurveTo(.62, -1.02, .56, -.82, .42, -.62); }
      x.closePath(); x.fill(); if (down) hd(.68, -.35, 1.12); else hd(.6, -1.25, .55);
      // mane and tail
      x.strokeStyle = g(tone * .45); x.lineWidth = .02; const r = rng(3);
      for (let i = 0; i < 15; i++) { const u = i / 14; const [a, b] = down ? [mix(.22, .71, u), -.98 + .58 * Math.pow(u, 1.5)] : [mix(.2, .56, u), -.99 - .33 * Math.pow(u, 1.25)]; line(x, [[a, b], [a - .03 + (down ? .02 : 0), b + .1 + r() * .05]]); }
      x.lineWidth = .024; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-.55, -.86); x.bezierCurveTo(-.66, -.8, -.64 - i * .012, -.5, -.6 - i * .017, -.24 - r() * .08); x.stroke(); }
      x.strokeStyle = g(tone + 62, .4); x.lineWidth = .03; x.beginPath(); x.moveTo(.18, -.965); x.bezierCurveTo(.05, -.895, -.12, -.895, -.28, -.96); x.stroke(); // sun along the back
    }, .45);
    T.horses = [horseTex(52, true), horseTex(84, false), horseTex(120, true)];
    // nets hung on poles to dry
    T.nets = tex(1.3, .56, (x) => {
      const P = [-.55, -.18, .2, .56]; x.strokeStyle = g(96, .55); x.lineWidth = .0022;
      for (let s = 0; s < 3; s++) for (let i = 0; i <= 18; i++) { const u = i / 18, X = mix(P[s], P[s + 1], u), sag = .09 * Math.sin(u * Math.PI), dir = .05; line(x, [[X, -.45 + sag], [X + dir * (1 - u), -.12 + sag * .4]]); }
      for (let s = 0; s < 3; s++) for (let j = 0; j <= 12; j++) { x.beginPath(); x.moveTo(P[s], -.45 + j * .027); x.quadraticCurveTo((P[s] + P[s + 1]) / 2, -.45 + j * .027 + .18 * (1 - j / 20), P[s + 1], -.45 + j * .027); x.stroke(); }
      x.strokeStyle = g(70); x.lineWidth = .014; P.forEach((a, i) => line(x, [[a, 0], [a + (i % 2 ? .012 : -.01), -.5]]));
    });
    return T;
  };

  // ---------- placing things ----------
  // A view is { w, h, hz (horizon, px), c (camera x), T }.
  const X = (v, x, d) => v.w / 2 + (x - v.c) * d * v.h;
  const Y = (v, d) => v.hz + EYE * d * v.h;
  const put = (ctx, v, tx, x, d, s = d, flip = 1) => {
    const W = tx.w * s * v.h, H = tx.h * s * v.h, sx = X(v, x, d);
    if (sx + W / 2 < 0 || sx - W / 2 > v.w) return;
    if (flip < 0) { ctx.save(); ctx.translate(sx, 0); ctx.scale(-1, 1); ctx.drawImage(tx.c, -W / 2, Y(v, d) - H, W, H); ctx.restore(); } else ctx.drawImage(tx.c, sx - W / 2, Y(v, d) - H, W, H);
  };
  // The same thing upside down in the water, cut into slices that slide about: that is what makes it wet.
  const mirror = (ctx, v, tx, x, d, t, s = d, a = .6, flip = 1) => {
    const W = tx.w * s * v.h, H = tx.h * s * v.h, sx = X(v, x, d), y = Y(v, d);
    if (sx + W / 2 < 0 || sx - W / 2 > v.w) return;
    const n = s > .3 ? 14 : 5, sh = H / n, ch = tx.c.height / n;
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(sx, y); ctx.scale(flip, -1);
    for (let i = 0; i < n; i++) {
      if (y + i * sh > v.h) break;
      ctx.drawImage(tx.c, 0, tx.c.height - (i + 1) * ch, tx.c.width, ch, -W / 2 + Math.sin(i * 1.9 + t * 1.5 + x * 7) * s * v.h * .0022 * (1 + i * .55), -(i + 1) * sh, W, sh + .6);
    }
    ctx.restore();
  };
  // Scattered small things repeat sideways for ever: screen x of a thing at fraction f across a strip just wider than the frame.
  const wrap = (v, f, d) => { const span = v.w / v.h / d + .3; return ((((f * span - v.c) % span) + span) % span - span / 2) * d * v.h + v.w / 2; };
  const cloud = (ctx, v, img, a, slide, y0, y1) => { ctx.globalAlpha = a; const W = Math.max(v.w * 1.15, v.h * 1.7); ctx.drawImage(img, -(W - v.w) * c01(.5 + slide), y0, W, y1 - y0); ctx.globalAlpha = 1; };

  // The geese. go is the scroll through the whole scene, so the skein keeps its place from one stretch to the next.
  const geese = (ctx, v, go, tone, t, y = .2) => {
    const s = v.h * .0125, x0 = v.w * (.62 + .2 * Math.sin(go * 9)), y0 = v.h * (y + .025 * Math.sin(go * 23));
    ctx.strokeStyle = g(tone); ctx.lineWidth = Math.max(1.1, v.h * .0024); ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < 11; i++) {
      const k = Math.ceil(i / 2), side = i % 2 ? 1 : -.62, x = x0 - k * s * 3 - hash(i) * s + Math.sin(t * .5 + i) * s * .2, yy = y0 + side * k * s * 1.15 + Math.sin(t * .7 + i * 2) * s * .12, f = Math.sin(t * 5 + i * .9) * s * .55;
      ctx.moveTo(x - s * .95, yy - f); ctx.quadraticCurveTo(x - s * .4, yy - f * .5 - s * .2, x, yy); ctx.quadraticCurveTo(x + s * .35, yy - f * .5 - s * .2, x + s * .8, yy - f);
      ctx.moveTo(x - s * .25, yy + s * .1); ctx.lineTo(x + s * .75, yy - s * .06);
    }
    ctx.stroke();
  };
  // Rings where raindrops land. Each ring lives about a second, then the next one opens somewhere else.
  const rings = (ctx, v, n, t, col, d0 = .15, d1 = 1.5) => {
    ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const q = t * 1.1 + hash(i), age = q % 1, id = Math.floor(q) * 3.7 + i * 1.31, d = mix(d0, d1, hash(id) ** 1.4), x = wrap(v, hash(id + .5), d), r = age * .035 * d * v.h;
      ctx.moveTo(x + r, Y(v, d)); ctx.ellipse(x, Y(v, d), r, r * .26, 0, 0, TAU);
    }
    ctx.stroke();
  };

  // ---------- flares ----------
  // [fired at, gone at, screen x, highest point]: it climbs fast, bursts, then sinks slowly on its parachute.
  const FLARES = [[.028, .142, .7, .16], [.515, .572, .3, .2], [.566, .634, .66, .13], [.628, .69, .4, .22], [.8, .862, .74, .2]];
  const flareAt = (p, t) => {
    let L = 0; const on = [];
    FLARES.forEach(([a, b, x, y]) => {
      const u = (p - a) / (b - a); if (u <= 0 || u >= 1) return;
      const up = c01(u / .2), fall = c01((u - .2) / .8), power = smooth(seg(u, .13, .34)) * (1 - smooth(seg(u, .55, 1)));
      on.push({ x: x + .05 * u, y: up < 1 ? mix(.5, y, 1 - (1 - up) ** 2) : y + .27 * fall * fall, power, fall, up }); L += power;
    });
    return { L: c01(L) * (.95 + .05 * noise1(t * 7)), on };
  };

  // ---------- the flood, by night: three stretches share it ----------
  const flood = function (ctx, v, p, t, { trees, things = [], rain = 0, before }) {
    const { w, h, hz, T } = v, { L, on } = flareAt(p, t);
    sky(ctx, w, hz + 1, [[0, g(mix(9, 128, L))], [.6, g(mix(30, 206, L))], [1, g(mix(62, 238, L))]], 0, hz);
    cloud(ctx, v, T.storm, mix(.07, .2, L), v.c * .06 + t * .001, 0, hz);
    on.forEach((f) => { // smoke trail, halo, burning point
      const x = f.x * w, y = f.y * h, r = h * mix(.05, .85, f.power);
      ctx.globalAlpha = .3 * (1 - f.fall); ctx.strokeStyle = g(210); ctx.lineWidth = h * .003; ctx.beginPath(); ctx.moveTo(x - w * .02, hz); ctx.quadraticCurveTo(x - w * .02 + Math.sin(t * .4) * 4, (y + hz) / 2, x, y); ctx.stroke();
      ctx.globalAlpha = mix(.5, 1, f.power); ctx.drawImage(LIGHT, x - r, y - r, r * 2, r * 2);
      ctx.globalAlpha = 1; ctx.fillStyle = g(255); ctx.beginPath(); ctx.arc(x, y, h * .0055 * (.6 + f.power), 0, TAU); ctx.fill();
    });
    geese(ctx, v, p, mix(16, 26, L), t, .27);
    const wg = ctx.createLinearGradient(0, hz, 0, h);
    wg.addColorStop(0, g(mix(56, 228, L))); wg.addColorStop(.3, g(mix(24, 184, L))); wg.addColorStop(1, g(mix(5, 48, L)));
    ctx.fillStyle = wg; ctx.fillRect(0, hz, w, h - hz);
    const bw = 3.4 * h, bh = .13 * h, bx = w / 2 - bw / 2 - v.c * h * .08;
    ctx.drawImage(T.bankDark.c, bx, hz - bh, bw, bh);
    ctx.save(); ctx.globalAlpha = .55; ctx.translate(0, hz); ctx.scale(1, -1); ctx.drawImage(T.bankDark.c, bx, -bh, bw, bh); ctx.restore();
    on.forEach((f) => { // the flare again in the water, broken into bars
      const x = f.x * w, y0 = hz + (hz - f.y * h) * .9;
      for (let i = 0; i < 22; i++) { const u = i / 21, y = mix(hz + h * .012, h, u), near = Math.exp(-(((y - y0) / (h * .2)) ** 2)), W = h * (.018 + .1 * near) * (.6 + .4 * Math.sin(i * 2.4 + t * 2.2)); ctx.fillStyle = g(255, (.08 + .5 * near) * f.power); ctx.beginPath(); ctx.ellipse(x + Math.sin(i * 1.7 + t * 1.6) * h * .009, y, Math.max(1, W), h * .0019 * (1 + u), 0, 0, TAU); ctx.fill(); }
    });
    if (before) before(L);
    // far to near, with the lit mist lying between the rows
    const all = [...trees.map((b) => ({ ...b, tx: T.dead[b.v], z: b.d * b.s })), ...things].sort(byDepth), veils = [.24, .42];
    let k = 0;
    const drift = () => {
        ctx.globalAlpha = mix(.16, .5, L); // it moves, slowly
      PUFFS.forEach((f) => { const s = h * (.2 + f.s * .3), x = (((f.x + t * .006 * f.v - v.c * .16) % 1.4 + 1.4) % 1.4 - .2) * w; ctx.drawImage(MIST, x - s, hz - s * .22 + f.y * h * .09, s * 2, s * .42); });
      ctx.globalAlpha = 1;
    };
    const veil = () => { if (k === 1) drift(); fog(ctx, w, hz + h * EYE * veils[k] * .5, h * .13, Array(3).fill(mix(92, 240, L)), [.45, .34][k]); k++; };
    all.forEach((o) => { while (k < 2 && o.d > veils[k]) veil(); const lift = (o.up || 0) * h; // the heron stands on the log, so it is up by that much, and down by it in the water
      ctx.save(); ctx.translate(0, lift); mirror(ctx, v, o.tx, o.x, o.d, t, o.z || o.d, .62); ctx.translate(0, -2 * lift); put(ctx, v, o.tx, o.x, o.d, o.z || o.d); ctx.restore(); });
    while (k < 2) veil();
    // ripples: short level strokes, only where there is light to catch
    ctx.lineCap = 'butt';
    [[0, 1.2, .3], [1, 1.9, .16]].forEach(([m, lw, a]) => { ctx.strokeStyle = g(mix(120, 255, L), a * mix(.55, 1.1, L)); ctx.lineWidth = lw; ctx.beginPath(); BITS.forEach((b, i) => { if (i % 2 !== m) return; const x = wrap(v, b.x, b.d) + Math.sin(t * .8 + b.k * 9) * 4, y = Y(v, b.d), l = h * .034 * b.l * b.d * (.5 + .5 * Math.sin(t * 1.3 + b.k * 30)); ctx.moveTo(x - l, y); ctx.lineTo(x + l, y); }); ctx.stroke(); });
    if (rain) { rings(ctx, v, 90, t, g(mix(130, 245, L), .5)); flecks(ctx, w, h, { n: 230, seed: 4, color: g(mix(150, 240, L), .42), size: 1, fall: 2.3, drift: -.22, len: h * .045, t, alpha: rain }); }
  };

  const wires = (ctx, v, P, tone, t) => { // sagging wire from pole to pole
    ctx.strokeStyle = g(tone); ctx.lineWidth = Math.max(.7, v.h * .0014); ctx.beginPath();
    for (let i = 1; i < P.length; i++) [-.085, .085].forEach((o) => { const a = P[i - 1], b = P[i], f = (q) => [X(v, q[0], q[1]) + o * q[1] * v.h, Y(v, q[1]) - .75 * q[1] * v.h], [x0, y0] = f(a), [x1, y1] = f(b); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + Math.sin(t + i) * 2, (y0 + y1) / 2 + .14 * (a[1] + b[1]) / 2 * v.h, x1, y1); });
    ctx.stroke();
  };
  const POLES = [[-1.5, 1.15], [-.34, .78], [.18, .54], [.62, .38], [1.06, .27], [1.55, .19], [2.1, .135]];

  // ---------- the eight stretches: draw(ctx, view, k through the stretch, t, p) ----------
  const drownedRoad = (ctx, v, k, t, p) => flood(ctx, v, p, t, {
    trees: SPARSE, things: [...POLES.map(([x, d]) => ({ tx: v.T.pole, x, d })), { tx: v.T.roof, x: .34, d: .7, z: .72 }],
    before: () => wires(ctx, v, POLES, 14, t),
  });
  const drownedWood = (ctx, v, k, t, p) => flood(ctx, v, p, t, { trees: DROWNED, things: [{ tx: v.T.log, x: .14, d: .8, z: .8 }, { tx: v.T.heron, x: .1, d: .801, z: .6, up: .008 }] });
  const rainOnFlood = (ctx, v, k, t, p) => flood(ctx, v, p, t, { trees: SPARSE, rain: 1, things: [{ tx: v.T.stage, x: .3, d: .72, z: .72 }, { tx: v.T.boatNight, x: .1 + Math.sin(t * .4) * .004, d: .9, z: .72 }, { tx: v.T.roof, x: -.75, d: .4, z: .42 }, ...[-1.3, -.9, -.5].map((x, i) => ({ tx: v.T.stump, x, d: .95 - i * .1, z: .5 }))] });

  const birches = function (ctx, v, k, t, p) {
    const { w, h, hz, T } = v;
    sky(ctx, w, hz + 1, [[0, g(214)], [.55, g(236)], [1, g(250)]], 0, hz);
    ctx.globalAlpha = .9; ctx.drawImage(LIGHT, w * .62 - h * .5, hz - h * .62, h, h); ctx.globalAlpha = 1;
    geese(ctx, v, p, 120, t, .16);
    const bw = 3.4 * h, bh = .3 * h; ctx.globalAlpha = .55; ctx.drawImage(T.bankPale.c, w / 2 - bw / 2 - v.c * h * .08, hz - bh + 2, bw, bh); ctx.globalAlpha = 1;
    const gr = ctx.createLinearGradient(0, hz, 0, h); gr.addColorStop(0, g(238)); gr.addColorStop(.25, g(222)); gr.addColorStop(1, g(146));
    ctx.fillStyle = gr; ctx.fillRect(0, hz, w, h - hz);
    // the sun is behind the wood, so every shadow runs towards us
    ctx.fillStyle = g(40, .17); ctx.beginPath();
    BIRCHES.forEach((b) => { const x = X(v, b.x, b.d), y = Y(v, b.d), W = .024 * b.d * h, d2 = b.d * 2.1, x2 = X(v, b.x - .12, d2), y2 = Y(v, d2); if (Math.max(x, x2) < -40 || Math.min(x, x2) > w + 40) return; ctx.moveTo(x - W, y); ctx.lineTo(x + W, y); ctx.lineTo(x2 + W * 2, y2); ctx.lineTo(x2 - W * 2, y2); ctx.closePath(); });
    ctx.fill();
    grass(ctx, v, t, [176, 70, 232], .055, .3);
    ctx.fillStyle = g(255, .34); ctx.beginPath(); // patches of sun that shift as the leaves move
    BITS.forEach((b, i) => { if (i % 4) return; const x = wrap(v, b.x, b.d) + Math.sin(t * .5 + i) * 5, y = Y(v, b.d), r = .05 * b.l * b.d * h * (.75 + .25 * Math.sin(t * .9 + i * 2)); ctx.moveTo(x + r, y); ctx.ellipse(x, y, r, r * .24, 0, 0, TAU); });
    ctx.fill();
    BIRCHES.forEach((b) => put(ctx, v, T.birch[b.d < .3 ? 0 : b.d < .62 ? 1 : 2][b.v], b.x, b.d, b.d * b.s, b.v % 2 ? 1 : -1));
    for (let i = 0; i < 7; i++) { // leaves hanging into the top of the frame
      const x = ((((i * .27 - v.c * .55) % 1.89) + 1.89) % 1.89 - .4) * h, W = h * (.62 + .1 * (i % 3)), sw = Math.sin(t * .8 + i * 1.4) * .02;
      if (x - W > w) continue;
      ctx.save(); ctx.translate(x, -h * .06); ctx.rotate(sw); ctx.drawImage(T.leaves[i % 3].c, -W / 2, 0, W, W * .625 * (.7 + .3 * (i % 2))); ctx.restore();
    }
    ctx.fillStyle = g(255, .1); // shafts of sun
    [.42, .56, .74].forEach((a, i) => { const s = w * (a + .012 * Math.sin(t * .3 + i)) - v.c * h * .15; poly(ctx, [[s, 0], [s + h * .07, 0], [s - h * .12, h], [s - h * .34, h]]); ctx.fill(); });
    flecks(ctx, w, h, { n: 46, seed: 12, color: g(255), size: 2.6, fall: .035, drift: .03, t, alpha: .95 }); // seeds in the air
  };

  // Grass on the ground plane. tones = [far, near, tip in a gust]; len in units; a gust crosses the picture on its own.
  const grass = function (ctx, v, t, tones, len, thin = 1) {
    const N = 6, step = Math.ceil(BLADES.length / N); ctx.lineCap = 'round';
    for (let b = 0; b < N; b++) for (let hot = 0; hot < 2; hot++) {
      const base = mix(tones[0], tones[1], b / (N - 1));
      ctx.strokeStyle = g(hot ? mix(base, tones[2], .75) : base, .9); ctx.lineWidth = .7 + b * .38; ctx.beginPath();
      for (let i = b * step; i < Math.min(BLADES.length, (b + 1) * step); i++) {
        const q = BLADES[i]; if (q.k > thin) continue;
        const x = wrap(v, q.x, q.d), gust = .5 + .5 * Math.sin(x / v.h * 4 - t * 1.5 + q.d * 3);
        if ((gust * .7 + q.l * .25 > .72) !== !!hot) continue;
        const y = Y(v, q.d), l = len * q.l * q.d * v.h, bend = .15 + gust * .6 + .08 * Math.sin(t * 3 + q.l * 40);
        ctx.moveTo(x, y); ctx.quadraticCurveTo(x + bend * l * .3, y - l * .65, x + bend * l, y - l * (1 - bend * .3));
      }
      ctx.stroke();
    }
  };

  const plain = function (ctx, v, k, t, p) {
    const { w, h, hz, T } = v;
    sky(ctx, w, hz + 1, [[0, g(22)], [.5, g(58)], [.86, g(134)], [1, g(172)]], 0, hz);
    cloud(ctx, v, T.storm, .26, v.c * .1 + t * .003, 0, hz * .95);
    [[-.9, .08], [.75, .1], [1.5, .07]].forEach(([x, d], i) => { // smoke far off
      const sx = X(v, x / d * .4, d);
      for (let j = 0; j < 16; j++) { const u = (j / 16 + t * .012) % 1, r = h * (.018 + u * .1); ctx.globalAlpha = Math.min(1, u * 9) * (1 - u); ctx.drawImage(SMOKE, sx + u * u * h * .3 + Math.sin(j * 2.3) * r * .2 - r, hz - u * h * (.27 + i * .04) - r * .8, r * 2.2, r * 1.6); }
    });
    ctx.globalAlpha = 1;
    geese(ctx, v, p, 26, t, .3);
    const bw = 3.4 * h; ctx.drawImage(T.bankDark.c, w / 2 - bw / 2 - v.c * h * .08, hz - h * .035, bw, h * .036);
    const gr = ctx.createLinearGradient(0, hz, 0, h); gr.addColorStop(0, g(74)); gr.addColorStop(.18, g(42)); gr.addColorStop(1, g(12));
    ctx.fillStyle = gr; ctx.fillRect(0, hz, w, h - hz);
    // old furrows, all running to the horizon
    ctx.strokeStyle = g(9, .6); ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = -34; i < 35; i++) { ctx.moveTo(X(v, i * .3 + 1.2, .06), Y(v, .06)); ctx.lineTo(X(v, i * .3 - .1, 1.8), Y(v, 1.8)); } ctx.stroke();
    ctx.strokeStyle = g(112, .35); ctx.lineWidth = 1.2; ctx.beginPath(); BITS.forEach((b) => { const x = wrap(v, b.x, b.d), y = Y(v, b.d), l = .025 * b.l * b.d * h; ctx.moveTo(x, y); ctx.lineTo(x + l, y - l * .16); }); ctx.stroke();
    POOLS.forEach((o) => { // puddles hold the light of the sky
      const x = X(v, o.x, o.d), y = Y(v, o.d), r = o.r * o.d * h; if (x + r * 1.4 < 0 || x - r * 1.4 > w) return;
      const pg = ctx.createLinearGradient(0, y - r * .22, 0, y + r * .22); pg.addColorStop(0, g(176)); pg.addColorStop(1, g(66)); ctx.fillStyle = pg; ctx.beginPath();
      for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, q = r * (.72 + .5 * noise1(o.n + 3 + 2.4 * Math.cos(a)) * (1 + .2 * Math.sin(a * 2))); ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * .2); } ctx.fill();
    });
    const P = [[-1.7, .8], [-.98, .56], [-.72, .38], [-.55, .27], [-.4, .19]];
    wires(ctx, v, P, 16, t); P.slice().reverse().forEach(([x, d]) => put(ctx, v, T.pole, x, d));
    const MX = .2, MD = .6, mh = .68, x = X(v, MX, MD), y = Y(v, MD); // the mill and its dark on the wet ground
    ctx.save(); ctx.globalAlpha = .4; mirror(ctx, v, T.mill, MX, MD, t, mh, .7); ctx.restore();
    put(ctx, v, T.mill, MX, MD, mh);
    ctx.save(); ctx.translate(x - .03 * mh * h, y - .64 * mh * h); ctx.rotate(.5 + Math.sin(t * .35) * .014);
    [[0, 0], [1, TAU * .25], [2, TAU * .5], [1, TAU * .75]].forEach(([i, a]) => { ctx.save(); ctx.rotate(a); const s = T.sail[i], W = s.w * mh * h, H = s.h * mh * h; ctx.drawImage(s.c, -W / 2, -H, W, H); ctx.restore(); });
    ctx.restore();
    [[-.42, .5], [1.5, .4], [-1.35, .62]].forEach(([a, d]) => put(ctx, v, T.stump, a, d));
    [[.86, .72], [1.18, .6], [-.62, .96], [1.5, .9]].forEach(([a, d]) => put(ctx, v, T.hedgehog, a, d, d * .8));
    rings(ctx, v, 50, t, g(190, .32), .2, 1.5);
    fog(ctx, w, hz + h * .01, h * .07, [150, 150, 150], .28);
    flecks(ctx, w, h, { n: 170, seed: 8, color: g(170, .3), size: 1, fall: 1.9, drift: -.6, len: h * .04, t });
    flecks(ctx, w, h, { n: 90, seed: 9, color: g(225, .36), size: 1.5, fall: 2.7, drift: -.85, len: h * .075, t });
  };

  const meadow = function (ctx, v, k, t, p) {
    const { w, h, hz, T } = v;
    sky(ctx, w, hz + 1, [[0, g(184)], [.6, g(228)], [1, g(252)]], 0, hz);
    cloud(ctx, v, T.summer, .95, v.c * .1 + t * .002, -h * .05, hz * .98);
    geese(ctx, v, p, 76, t, .2);
    const bw = 3.4 * h; ctx.drawImage(T.bankPale.c, w / 2 - bw / 2 - v.c * h * .08, hz - h * .1, bw, h * .102);
    const gr = ctx.createLinearGradient(0, hz, 0, h); gr.addColorStop(0, g(236)); gr.addColorStop(.3, g(204)); gr.addColorStop(1, g(128));
    ctx.fillStyle = gr; ctx.fillRect(0, hz, w, h - hz);
    ctx.strokeStyle = g(120); // a rail fence running away
    const F = [[1.0, .95], [1.15, .62], [1.3, .44], [1.5, .32], [1.75, .24], [2.1, .18]].map(([x, d]) => [X(v, x, d), Y(v, d), d * h]);
    F.forEach(([x, y, s], i) => { ctx.lineWidth = s * .018; line(ctx, [[x, y], [x, y - s * .2]]); if (i) { const q = F[i - 1]; ctx.lineWidth = s * .01; [.08, .16].forEach((o) => line(ctx, [[q[0], q[1] - q[2] * o], [x, y - s * o]])); } });
    // the shadow of the well, then the well, then its long pole with the bucket on a rod
    const WX = .12, WD = .74, x = X(v, WX, WD), y = Y(v, WD), u = WD * h;
    ctx.fillStyle = g(50, .3); poly(ctx, [[x + .02 * u, y], [x + .33 * u, y], [x + .1 * u, y + .1 * u], [x - .24 * u, y + .1 * u]]); ctx.fill();
    put(ctx, v, T.well, WX, WD);
    const sw = Math.sin(t * .5) * .012, px = x - .27 * u, py = y - .6 * u, a = -.42 + sw, tip = [px + Math.cos(a) * .5 * u, py + Math.sin(a) * .5 * u], low = [px - Math.cos(a) * .42 * u, py - Math.sin(a) * .42 * u];
    ctx.strokeStyle = g(62); ctx.lineCap = 'round'; ctx.lineWidth = u * .017; line(ctx, [low, tip]); ctx.lineWidth = u * .04; line(ctx, [low, [mix(low[0], px, .16), mix(low[1], py, .16)]]);
    const bx = tip[0] + Math.sin(t * .9) * .008 * u, by = y - .31 * u; ctx.lineWidth = Math.max(1, u * .006); line(ctx, [tip, [bx, by - .06 * u]]);
    ctx.lineWidth = Math.max(1, u * .005); ctx.beginPath(); ctx.arc(bx, by, .036 * u, Math.PI, TAU); ctx.stroke();
    ctx.fillStyle = g(88); poly(ctx, [[bx - .037 * u, by], [bx + .037 * u, by], [bx + .028 * u, by + .068 * u], [bx - .028 * u, by + .068 * u]]); ctx.fill(); ctx.fillStyle = g(210); ctx.fillRect(bx + .008 * u, by + .004 * u, .012 * u, .06 * u);
    for (let i = 0; i < 4; i++) { const q = t * .45 + i * .25, f = q % 1; ctx.fillStyle = g(255, .9 * (1 - f)); ctx.fillRect(bx, by + .07 * u + f * f * .1 * u, 2, h * .006); } // it drips
    grass(ctx, v, t, [186, 66, 252], .105);
    BITS.forEach((b, i) => { if (i % 3 || b.d < .35) return; const fx = wrap(v, b.x, b.d) + Math.sin(t * 1.4 + i) * 3 * b.d, fy = Y(v, b.d) - .07 * b.l * b.d * h, r = .0085 * b.d * h; ctx.fillStyle = g(255); ctx.beginPath(); ctx.ellipse(fx, fy, r, r * .6, .2, 0, TAU); ctx.fill(); ctx.fillStyle = g(96); ctx.fillRect(fx - r * .25, fy - r * .25, r * .5, r * .4); });
  };

  // Bright water and sand; the water's edge runs level across the picture at depth e.
  const shore = function (ctx, v, t, p, e, glare, inWater) {
    const { w, h, hz, T } = v, ey = Y(v, e);
    sky(ctx, w, hz + 1, [[0, g(206)], [.6, g(240)], [1, g(255)]], 0, hz);
    cloud(ctx, v, T.summer, .85, v.c * .1 + t * .0015, 0, hz * .9);
    ctx.globalAlpha = glare; ctx.drawImage(LIGHT, w * .6 - h * .55, hz - h * .62, h * 1.1, h * 1.1); ctx.globalAlpha = 1;
    geese(ctx, v, p, 70, t, .17);
    const bw = 3.4 * h, bx = w / 2 - bw / 2 - v.c * h * .08, bh = h * .06;
    ctx.drawImage(T.bankPale.c, bx, hz - bh, bw, bh);
    const wg = ctx.createLinearGradient(0, hz, 0, ey); wg.addColorStop(0, g(250)); wg.addColorStop(.35, g(206)); wg.addColorStop(1, g(228)); ctx.fillStyle = wg; ctx.fillRect(0, hz, w, ey - hz + 2);
    ctx.save(); ctx.globalAlpha = .5; ctx.translate(0, hz); ctx.scale(1, -1); ctx.drawImage(T.bankPale.c, bx, -bh, bw, bh); ctx.restore();
    ctx.lineCap = 'butt';
    [[132, .5, 0], [255, .95, 1]].forEach(([tone, a, m]) => { // dark ripples and bright glitter
      ctx.strokeStyle = g(tone, a); ctx.lineWidth = m ? 2 : 1.3; ctx.beginPath();
      BITS.forEach((b, i) => { if (i % 2 !== m) return; const d = .04 + (b.d - .1) / 1.5 * (e - .05), y = Y(v, d); let x = wrap(v, b.x, d) + Math.sin(t * .7 + b.k * 9) * 5; if (m) x = mix(x, w * .6, .55 * glare); const l = h * .045 * b.l * d * (.5 + .5 * Math.sin(t * (m ? 2.6 : 1.1) + b.k * 40)); ctx.moveTo(x - l, y); ctx.lineTo(x + l, y); }); ctx.stroke();
    });
    if (inWater) inWater(); // before the sand, so that reflections stop at the water's edge
    const edge = (o, amp) => { ctx.beginPath(); for (let x = 0; x <= w + 12; x += 12) { const wx = (x - w / 2) / h / e + v.c; ctx.lineTo(x, ey + o * h + amp * h * ((noise1(wx * 1.6 + 50) - .5) * 1.6 + .25 * Math.sin(wx * 5 + t * .8) + .3 * Math.sin(t * .6))); } };
    const sand = ctx.createLinearGradient(0, ey, 0, h); sand.addColorStop(0, g(208)); sand.addColorStop(.18, g(240)); sand.addColorStop(1, g(202));
    edge(0, .022); ctx.lineTo(w + 12, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fillStyle = sand; ctx.fill();
    edge(.012, .022); ctx.strokeStyle = g(150, .4); ctx.lineWidth = h * .012; ctx.stroke(); edge(0, .022); ctx.strokeStyle = g(255); ctx.lineWidth = Math.max(2, h * .0045); ctx.stroke(); // wet sand, then foam
    ctx.strokeStyle = g(128, .42); ctx.lineWidth = 1.4; ctx.beginPath(); // wind ripples in the sand
    BITS.forEach((b) => { const d = e + .1 + b.d * .85, x = wrap(v, b.x, d), y = Y(v, d), l = .06 * b.l * d * h; ctx.moveTo(x - l, y); ctx.quadraticCurveTo(x, y - l * .14, x + l, y + l * .04); }); ctx.stroke();
  };

  const horses = function (ctx, v, k, t, p) {
    const { w, h, T } = v;
    shore(ctx, v, t, p, 1.08, .55, () => [[-1.0, .44, 2, 1], [.74, .52, 1, -1], [2.02, .36, 2, -1], [-.02, .7, 0, 1]].forEach(([x, d, i, f]) => { // they stand in the shallows
      const s = d * .43, X0 = X(v, x, d), Y0 = Y(v, d);
      mirror(ctx, v, T.horses[i], x, d, t, s, .5, f); put(ctx, v, T.horses[i], x, d, s, f);
      ctx.strokeStyle = g(255, .9); ctx.lineWidth = 1.5; ctx.beginPath(); // water moving round their legs
      [-.44, .33].forEach((o, j) => { const q = (t * .35 + j * .5 + x) % 1, r = s * h * (.05 + .13 * Math.abs(q)); ctx.moveTo(X0 + f * o * s * h + r, Y0); ctx.ellipse(X0 + f * o * s * h, Y0, r, r * .22, 0, 0, TAU); }); ctx.stroke();
    }));
    ctx.lineCap = 'round'; // reeds close to us
    for (let i = 0; i < 46; i++) { const cl = i % 2 ? 1.05 : -.75, x = X(v, cl + (hash(i) - .5) * .42, 1.45), y = Y(v, 1.45) + hash(i + 9) * h * .1, l = h * (.16 + .2 * hash(i + 4)), b = .1 + .06 * Math.sin(t * 1.1 + i); ctx.strokeStyle = g(66 + 50 * hash(i + 2)); ctx.lineWidth = h * .0036; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x, y - l * .6, x + b * l, y - l); ctx.stroke(); if (i % 5 === 0) { ctx.lineWidth = h * .011; line(ctx, [[x + b * l * .82, y - l * .9], [x + b * l, y - l]]); } }
  };

  const lastShore = function (ctx, v, k, t, p) {
    const { w, h, T } = v;
    shore(ctx, v, t, p, .5, mix(.6, 1, k));
    const sh = (x, y, r, q) => { ctx.fillStyle = g(60, .3); ctx.beginPath(); ctx.ellipse(x, y, r, q, 0, 0, TAU); ctx.fill(); };
    put(ctx, v, T.nets, -.55, .66, .62);
    human(ctx, X(v, 1.04, .58), Y(v, .58), h * .115, { color: g(62), coat: .5 }); sh(X(v, 1.02, .58), Y(v, .58) + 2, h * .035, h * .004); // somebody looking at the river
    const x = X(v, .28, .84), y = Y(v, .84); sh(x - h * .02, y + h * .004, h * .27, h * .02);
    put(ctx, v, T.boatDay, .28, .84, .84);
    ctx.strokeStyle = g(84); ctx.lineWidth = Math.max(1.2, h * .003); ctx.beginPath(); ctx.moveTo(x - .25 * h, y - .105 * h); ctx.quadraticCurveTo(x - .32 * h, y + .02 * h, x - .4 * h, y + .012 * h); ctx.stroke(); ctx.lineWidth = h * .009; line(ctx, [[x - .4 * h, y + .02 * h], [x - .405 * h, y - .035 * h]]);
  };

  // [from, to, draw, bright, horizon, how far the camera travels, x of the subject]
  // An upright phone sees only a narrow slice, so there the camera travels less and stays round the subject.
  const STRETCH = [
    [0, .14, drownedRoad, 0, .5, .62, .3], [.14, .26, birches, 1, .54, .9, 0], [.26, .4, plain, 0, .56, .62, .19], [.4, .5, meadow, 1, .5, .42, .17],
    [.5, .68, drownedWood, 0, .47, .62, .1], [.68, .78, horses, 1, .43, .5, .06], [.78, .87, rainOnFlood, 0, .47, .5, .14], [.87, 1, lastShore, 1, .44, .5, .25],
  ];

  SCENES.ivan = {
    len: 950,
    rest: .6,
    init(el, st) {
      st.k = kit(el, {
        label: "An original black-and-white landscape in tribute to Ivan's Childhood: a flooded river valley at night under flares, and a burnt plain with a ruined windmill in the rain, broken four times by bright summer: a birch wood, a meadow with a well, horses in a river, and a wide shore with a boat.",
        kicker: "Ivan's Childhood · one take · black and white",
        beats: [
          [.008, .132, "Ivan's Childhood is in black and white. It is a war film seen by a twelve-year-old scout."],
          [.158, .252, 'Four times the film leaves the war for a dream of summer.'],
          [.275, .392, 'The waking scenes are dark, wet and low: a swamp, a flooded forest, flares at night.'],
          [.415, .494, 'The dreams are bright: a well, a beach, horses.'],
          [.53, .66, "The dreams were Tarkovsky's idea."],
          [.9, 1.06, 'It shared the Golden Lion in Venice in 1962.'],
        ],
      });
      // Grain and the dark edges are elements over the canvas: the browser lays them on for free, while painting
      // them into a canvas this large costs several milliseconds a frame.
      const over = (css) => { const n = st.k.add('div', ''); n.style.cssText = `position:absolute;z-index:1;pointer-events:none;${css}`; return n; };
      st.vig = over('inset:0;background:linear-gradient(rgba(0,0,0,.35),transparent 30%,transparent 78%,rgba(0,0,0,.45))');
      st.grain = over('inset:0 -200px -200px 0');
    },
    frame(p, t, el, st) {
      const { ctx } = st.k, { w, h, dpr } = st.k.size(), key = `${h}|${dpr}`;
      if (st.key !== key) { st.key = key; st.T = build(h, dpr); st.grain.style.backgroundImage = `url(${st.T.grain.toDataURL()})`; }
      const q = c01(p), s = STRETCH.find((o) => q < o[1]) || STRETCH[STRETCH.length - 1], [a, b, draw, bright, hz, far, focus] = s, k = seg(q, a, b), narrow = w < h * .8;
      ctx.save(); draw(ctx, { w, h, hz: hz * h, c: (k - .5) * far * (narrow ? .5 : 1) + (narrow ? focus : 0), T: st.T }, k, t, q); ctx.restore();
      // Summer arrives as a burst of white that takes a moment to settle; the war comes back as plain dark.
      const cut = a ? 1 - seg(q, a, a + (bright ? .024 : .012)) : 0;
      if (cut > 0) { ctx.fillStyle = g(bright ? 255 : 0, (cut * cut).toFixed(3)); ctx.fillRect(0, 0, w, h); }
      const n = Math.floor(t * 12); // the grain jumps twelve times a second; a still picture (t = 0) has none
      st.grain.style.display = t ? 'block' : 'none';
      st.grain.style.transform = `translate(${-(hash(n) * 200 | 0)}px, ${-(hash(n + .5) * 200 | 0)}px)`;
      st.vig.style.opacity = bright || !t ? 0 : 1;
      st.k.beat(p);

      // cross() must run on every frame, because it remembers where the scroll was
      const cuckoo = cross(st, 'cuckoo', p, .165), far1 = cross(st, 'far', p, .52), drip = cross(st, 'drip', p, .425);
      if (!Sound.live()) return;
      const now = Sound.ctx.currentTime, out = Sound.master;
      if (cuckoo) { Sound.blip(out, 660, 660, .28, .05, 'sine', now); Sound.blip(out, 550, 550, .42, .05, 'sine', now + .36); }
      if (drip) [0, .7, 1.6].forEach((o) => Sound.blip(out, 720, 720, .09, .035, 'sine', now + o));
      if (far1) Sound.thump(48, .14); // a gun, a long way off
    },
  };

  // Water lapping, slowly and unevenly, a little wind, and now and then a drip.
  Sound.beds.ivan = function () {
    return this.bed(1, (k) => {
      const [, , lap] = k.noise('lowpass', 420, .5, .05); k.lfo(lap.gain, .23, .022); k.lfo(lap.gain, .37, .014);
      const [, wind] = k.noise('bandpass', 300, .5, .035); k.lfo(wind.frequency, .06, 80);
      k.every(4300, () => { if (Math.random() < .6) this.blip(k.out, 640, 640, .08, .02); });
    });
  };
}
