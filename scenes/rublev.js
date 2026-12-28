// Andrei Rublev: one take through the world the real painter lived in, in black and white until the pigments.
// This is our own journey through that history (the plain, the cathedrals, 1408, the craft of bell-founding, the icon),
// not the film's story: everybody in it is small and anonymous.
//
//   0    – .14   a river plain in rain: a wooden church, a muddy road, a file of travellers with a cart
//   .14  – .29   inside a white stone cathedral: scaffolding, painters, walls still bare
//   .29  – .43   1408: riders along a ridge, a walled city far off under smoke, people leaving
//   .43  – .82   the bell, on a hill above a river: the pit dug in rain, the mould, two furnaces tapped at night,
//                the raising by day, and the first stroke at STRIKE, which sends the birds up
//   .82  – 1     the camera sinks to the embers in the mud; the embers take on colour, become bowls of pigment,
//                then gold leaf, then a painted panel, close, and at last whole
//
// The world: u is the measure of everything (the screen height, or a little over the width on a phone), so subjects fit
// both shapes. The take moves sideways; between places a wall passes close to the camera and hides the join (WALLS),
// and only the last join is a move downwards. Up to the embers every colour goes through G(), which can only make greys.
{
  const STRIKE = .782;
  const G = (v, a = 1) => { const c = Math.max(0, Math.min(255, v)) | 0; return a >= 1 ? `rgb(${c},${c},${c})` : `rgba(${c},${c},${c},${a.toFixed(3)})`; };
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const line = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const fbm = (x, y) => noise2(x, y) * .5 + noise2(x * 2.1 + 5, y * 2.1) * .27 + noise2(x * 4.3, y * 4.3 + 8) * .15 + noise2(x * 9, y * 9) * .08;

  // ---------- textures made once ----------
  const pixels = (w, h, f) => { const c = make(w, h), g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const [v, a] = f(x, y); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = a; } g.putImageData(im, 0, 0); return c; };
  const puffs = (v) => [3, 17, 40].map((s) => pixels(96, 96, (x, y) => { const d = Math.hypot(x - 48, y - 48) / 48, n = fbm(x / 17 + s, y / 17 + s); return [v * n, 255 * c01((1 - d) * 1.7) * c01((n - .28) * 2.2)]; }));
  let TEX = null;
  const textures = () => (TEX ||= {
    cloud: pixels(420, 200, (x, y) => { const k = c01((fbm(x / 62, y / 24) - .28) * 2.1); return [mix(74, 208, k * mix(.75, 1, y / 200)), 255]; }),
    smoke: puffs(255), soot: puffs(70),
    grain: (() => { const r = rng(77); return pixels(256, 256, () => [r() * 255, 255]); })(),
    spark: sprite([[0, 'rgba(255,255,255,1)'], [.1, 'rgba(255,255,255,.6)'], [.28, 'rgba(255,255,255,.22)'], [.6, 'rgba(255,255,255,.05)'], [1, 'rgba(255,255,255,0)']]),
    warm: sprite([[0, 'rgba(255,214,140,.8)'], [.4, 'rgba(255,170,80,.24)'], [1, 'rgba(255,140,50,0)']]),
  });

  // ---------- small people and riders, drawn once per pose and tone and then stamped by the hundred ----------
  const LIMB = (g, a, b, c) => line(g, [a, b, c]);
  // A figure one unit tall, feet at 0, facing right; f is the phase of the movement, v the grey.
  function man(g, pose, f, v) {
    const s = Math.sin(f * TAU), c = Math.cos(f * TAU);
    g.lineCap = g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = G(v);
    if (pose === 'monk') {
      g.beginPath(); g.moveTo(-.09, -.8); g.quadraticCurveTo(-.2, -.4, -.2 - s * .03, -.01); g.lineTo(.17 + s * .05, -.01); g.quadraticCurveTo(.14, -.45, .1, -.8); g.fill();
      g.beginPath(); g.moveTo(-.11, -.76); g.quadraticCurveTo(-.12, -1, .03, -1); g.quadraticCurveTo(.14, -.95, .1, -.78); g.fill();
      g.lineWidth = .05; LIMB(g, [.05, -.72], [.12, -.55], [.24, -.6]); g.lineWidth = .022; line(g, [[.26 + s * .04, 0], [.24, -.92]]);
      g.strokeStyle = G(v + 44); g.lineWidth = .018; line(g, [[-.1, -.76], [-.17, -.4], [-.18, -.06]]);
      return;
    }
    const lean = { pull: -.52 - s * .06, dig: .55 + s * .28, carry: .3, rush: .26, paint: -.08 }[pose] || 0;
    const hip = [pose === 'pull' ? -.12 : 0, -.47], neck = [hip[0] + Math.sin(lean) * .36, hip[1] - Math.cos(lean) * .36];
    g.lineWidth = .075;
    const st = pose === 'walk' || pose === 'carry' ? .15 : pose === 'rush' ? .24 : 0;
    if (st) [s, -s].forEach((k, i) => LIMB(g, hip, [k * st * .7 + .04, -.24], [k * st, -Math.max(0, i ? -c : c) * .07]));
    else if (pose === 'pull') { LIMB(g, hip, [.08, -.27], [.2 + s * .03, 0]); LIMB(g, hip, [-.05, -.24], [-.02 - s * .05, 0]); }
    else { LIMB(g, hip, [.08, -.24], [.09, 0]); LIMB(g, hip, [-.05, -.24], [-.09, 0]); }
    const nx = Math.cos(lean), ny = Math.sin(lean), hem = [hip[0] - Math.sin(lean) * .13, hip[1] + .15];
    poly(g, [[neck[0] - nx * .1, neck[1] - ny * .1], [neck[0] + nx * .1, neck[1] + ny * .1], [hem[0] + .13, hem[1]], [hem[0] - .12, hem[1]]]); g.fill();
    const sh = [neck[0], neck[1] + .05], hand = { pull: [.3, -.62], dig: [.26, -.42 + s * .1], paint: [.24 + s * .03, -1.0 + c * .03], carry: [.16, -.6], rush: [.2 + s * .1, -.52] }[pose] || [.1 + s * st, -.44];
    g.lineWidth = .058; LIMB(g, sh, [(sh[0] + hand[0]) / 2 + .02, (sh[1] + hand[1]) / 2 + .07], hand);
    if (pose !== 'paint') LIMB(g, sh, [(sh[0] + hand[0]) / 2 - .05, (sh[1] + hand[1]) / 2 + .1], pose === 'walk' || pose === 'stand' ? [-hand[0], hand[1]] : hand);
    if (pose === 'carry') { g.beginPath(); g.ellipse(neck[0] - .1, neck[1], .17, .12, .5, 0, TAU); g.fill(); }
    if (pose === 'dig') { g.lineWidth = .03; line(g, [[.02, -.56 + s * .1], [.44, -.1 + s * .12]]); g.beginPath(); g.ellipse(.48, -.06 + s * .12, .09, .045, .8, 0, TAU); g.fill(); }
    if (pose === 'paint') { g.lineWidth = .02; line(g, [hand, [hand[0] + .08, hand[1] - .06]]); }
    g.beginPath(); g.arc(neck[0] + Math.sin(lean) * .09 + .01, neck[1] - .085, .068, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(neck[0] + Math.sin(lean) * .09, neck[1] - .125, .075, .045, lean, Math.PI, TAU); g.fill();
    g.strokeStyle = G(v + 50); g.lineWidth = .022; line(g, [[neck[0] - nx * .09, neck[1] + .02], [hem[0] - .1, hem[1] - .02]]);
    g.strokeStyle = G(v - 22); g.lineWidth = .025; line(g, [[hip[0] - .1, hip[1] + .01], [hip[0] + .1, hip[1]]]);
  }
  // A horse one unit high at the back, with or without a rider; f is the phase of the gallop (or a slow walk).
  function mount(g, pose, f, v) {
    const gallop = pose !== 'cart', amp = gallop ? .75 : .32;
    g.lineCap = g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = G(v);
    [[.4, 0], [.33, .16], [-.46, .5], [-.4, .66]].forEach(([x, o], i) => {
      const a = Math.sin((f + o) * TAU) * amp, b = Math.max(0, Math.cos((f + o) * TAU)) * (gallop ? 1.15 : .5), y = -.6;
      const kx = x + Math.sin(a) * .3, ky = y + Math.cos(a) * .3, a2 = a - b;
      g.strokeStyle = G(v - (i % 2 ? 16 : 0)); g.lineWidth = .105; line(g, [[x, y], [kx, ky]]); g.lineWidth = .06; line(g, [[kx, ky], [kx + Math.sin(a2) * .3, ky + Math.cos(a2) * .3]]);
    });
    g.beginPath(); g.moveTo(-.62, -.86); g.bezierCurveTo(-.5, -1.03, -.25, -.96, 0, -.93); g.bezierCurveTo(.2, -.93, .3, -1, .42, -1.16); g.bezierCurveTo(.55, -1.36, .64, -1.45, .73, -1.49); g.lineTo(.78, -1.59); g.lineTo(.82, -1.47);
    g.bezierCurveTo(.92, -1.4, 1.02, -1.22, 1.07, -1.13); g.bezierCurveTo(1.05, -1.04, .97, -1.05, .93, -1.08); g.bezierCurveTo(.86, -1.2, .8, -1.22, .75, -1.2); g.bezierCurveTo(.67, -1.05, .62, -.85, .54, -.66);
    g.bezierCurveTo(.4, -.52, .2, -.5, 0, -.5); g.bezierCurveTo(-.25, -.5, -.35, -.56, -.45, -.52); g.bezierCurveTo(-.66, -.55, -.7, -.72, -.62, -.86); g.fill();
    const wave = Math.sin(f * TAU) * .06;
    g.strokeStyle = G(v - 14); g.lineWidth = .075; g.beginPath(); g.moveTo(-.6, -.86); g.quadraticCurveTo(-.86, -.86 + wave, gallop ? -1.02 : -.76, gallop ? -.62 + wave : -.36); g.stroke();
    g.lineWidth = .06; g.beginPath(); g.moveTo(.7, -1.46); g.quadraticCurveTo(.44, -1.3 + wave * .5, .34, -1.02); g.stroke();
    g.strokeStyle = G(v + 46); g.lineWidth = .024; g.beginPath(); g.moveTo(-.52, -.94); g.bezierCurveTo(-.3, -.96, -.1, -.92, .1, -.92); g.stroke();
    if (pose === 'cart') return;
    g.fillStyle = g.strokeStyle = G(v - 8);
    poly(g, [[-.16, -.86], [.17, -.88], [.15, -1.42], [-.07, -1.44]]); g.fill();
    g.lineWidth = .1; line(g, [[.03, -.92], [.18, -.68], [.1, -.44]]); g.lineWidth = .07; line(g, [[.05, -1.36], [.22, -1.14], [.42, -1.16]]);
    g.beginPath(); g.arc(.06, -1.54, .085, 0, TAU); g.fill(); poly(g, [[-.05, -1.56], [.06, -1.8], [.17, -1.56]]); g.fill();
    if (pose === 'lance') { g.lineWidth = .025; line(g, [[.0, -.8], [.42, -2.35]]); poly(g, [[.4, -2.3], [.45, -2.46], [.46, -2.28]]); g.fill(); g.beginPath(); g.ellipse(-.14, -1.2, .12, .18, .1, 0, TAU); g.fill(); }
  }
  const stamps = new Map();
  const RIDE = { ride: 1, lance: 1, cart: 1 };
  // x, y is the ground under the figure, h its height (for a horse: the height of its back), dir 1 right or -1 left.
  function put(ctx, pose, f, v, x, y, h, dir = 1) {
    const fr = ((Math.floor(f * 10) % 10) + 10) % 10, q = Math.round(v / 14) * 14, key = `${pose}${fr}_${q}_${dir}`, ride = RIDE[pose];
    let s = stamps.get(key);
    if (!s) {
      const U = ride ? 74 : 112;
      s = make(ride ? 210 : 150, ride ? 200 : 136); s.u = U; s.ox = s.width / 2; s.oy = s.height - 8;
      const g = s.getContext('2d'); g.translate(s.ox, s.oy); g.scale(U * dir, U); (ride ? mount : man)(g, pose, fr / 10, q);
      stamps.set(key, s);
    }
    const k = h / s.u;
    ctx.drawImage(s, x - s.ox * k, y - s.oy * k, s.width * k, s.height * k);
  }

  // ---------- buildings ----------
  function onion(g, x, y, r, v) { // an onion dome on its drum, y is the foot of the drum
    g.fillStyle = G(v + 34); g.fillRect(x - r * .6, y - r * 1.1, r * 1.2, r * 1.1);
    g.fillStyle = G(v + 6); g.fillRect(x, y - r * 1.1, r * .6, r * 1.1);
    g.fillStyle = G(v - 34); g.beginPath(); g.moveTo(x - r * .62, y - r); g.bezierCurveTo(x - r * 1.35, y - r * 1.9, x - r * .5, y - r * 2.35, x, y - r * 3.2); g.bezierCurveTo(x + r * .5, y - r * 2.35, x + r * 1.35, y - r * 1.9, x + r * .62, y - r); g.fill();
    g.strokeStyle = G(v + 30); g.lineWidth = r * .09; g.beginPath(); g.moveTo(x - r * .62, y - r * 1.25); g.bezierCurveTo(x - r, y - r * 1.8, x - r * .4, y - r * 2.2, x - r * .1, y - r * 2.8); g.stroke();
    g.strokeStyle = G(v - 30); g.lineWidth = r * .1; line(g, [[x, y - r * 3.1], [x, y - r * 4]]); line(g, [[x - r * .24, y - r * 3.7], [x + r * .24, y - r * 3.7]]);
  }
  // The wooden church: log walls, a gabled porch, an eight-sided tent roof; one unit tall, foot at 0.
  function woodChurch(g) {
    const r = rng(8);
    const logs = (x, y, w, h, v, n) => { for (let i = 0; i < n; i++) { const yy = y + h * i / n, hh = h / n; g.fillStyle = G(v + (r() - .5) * 16); g.fillRect(x, yy, w, hh); g.fillStyle = G(v + 30, .5); g.fillRect(x, yy, w, hh * .22); g.fillStyle = G(v - 36, .9); g.fillRect(x, yy + hh * .8, w, hh * .2); g.fillStyle = G(v + 10); g.beginPath(); g.arc(x, yy + hh / 2, hh * .46, 0, TAU); g.arc(x + w, yy + hh / 2, hh * .46, 0, TAU); g.fill(); } };
    const roof = (pts, v, n) => { g.save(); poly(g, pts); g.fillStyle = G(v); g.fill(); g.clip(); const ys = pts.map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys); for (let i = 0; i < n; i++) { const yy = mix(y0, y1, i / n); g.strokeStyle = G(v + (i % 2 ? 26 : -20), .7); g.lineWidth = .004; line(g, [[-.6, yy], [.6, yy + (r() - .5) * .004]]); } g.restore(); };
    logs(-.15, -.3, .3, .3, 74, 13); logs(.15, -.2, .2, .2, 60, 9); logs(-.33, -.17, .18, .17, 82, 8);
    roof([[.13, -.2], [.25, -.33], [.38, -.19]], 48, 12); roof([[-.36, -.16], [-.24, -.28], [-.12, -.16]], 60, 11);
    roof([[-.18, -.29], [-.13, -.36], [.13, -.36], [.18, -.29]], 52, 7); logs(-.11, -.44, .22, .09, 80, 4);
    roof([[-.15, -.43], [0, -.83], [.15, -.43]], 58, 32); g.fillStyle = G(20, .34); poly(g, [[.02, -.8], [.15, -.43], [.04, -.43]]); g.fill();
    onion(g, 0, -.8, .036, 74); onion(g, .25, -.32, .022, 70);
    g.fillStyle = G(12); g.fillRect(-.04, -.15, .07, .15); g.fillRect(-.02, -.24, .025, .04); g.fillRect(-.27, -.12, .06, .12); g.fillRect(.23, -.13, .022, .035);
    g.fillStyle = G(112); g.fillRect(-.36, -.008, .16, .008);
  }
  // A white stone cathedral seen from outside, one unit tall, foot at 0.
  function stoneChurch(g, v = 206) {
    const lg = g.createLinearGradient(-.34, 0, .34, 0); lg.addColorStop(0, G(v)); lg.addColorStop(.62, G(v - 26)); lg.addColorStop(1, G(v - 86));
    g.fillStyle = lg; g.beginPath(); g.moveTo(-.32, 0); g.lineTo(-.32, -.44);
    for (let i = 0; i < 4; i++) g.arc(-.24 + i * .16, -.44, .08, Math.PI, 0);
    g.lineTo(.32, 0); g.fill();
    g.strokeStyle = G(v - 78); g.lineWidth = .006;
    for (let i = 0; i < 4; i++) { const x = -.24 + i * .16; g.beginPath(); g.arc(x, -.44, .066, Math.PI, 0); g.stroke(); line(g, [[x - .08, 0], [x - .08, -.44]]); g.fillStyle = G(34); g.fillRect(x - .009, -.4, .018, .12); }
    g.fillStyle = G(v - 92, .6); g.fillRect(-.32, -.23, .64, .008); for (let i = 0; i < 32; i++) g.fillRect(-.315 + i * .02, -.225, .004, .045);
    [[-.2, .042], [.2, .042], [0, .062]].forEach(([x, r]) => onion(g, x, -.5, r, v - 44));
    [-.24, .08].forEach((x) => { g.fillStyle = G(26); g.beginPath(); g.moveTo(x - .026, 0); g.lineTo(x - .026, -.1); g.arc(x, -.1, .026, Math.PI, 0); g.lineTo(x + .026, 0); g.fill(); });
  }

  // ---------- static layers, repainted only when the size changes ----------
  // Wet ground seen low: strokes that get longer and darker towards the camera, tufts, and puddles that hold the sky.
  function mud(g, w, y0, y1, seed, far, near, pud) {
    const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, G(far)); gr.addColorStop(1, G(near)); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0);
    const r = rng(seed), H = y1 - y0;
    for (let i = 0; i < 3600; i++) { const z = Math.pow(r(), 1.6), y = y0 + z * H, l = H * (.012 + z * .1) * (.3 + r()), base = mix(far, near, z); g.fillStyle = G(base + (r() - .52) * 52, .35); g.fillRect(r() * w - l / 2, y, l, H * (.002 + z * .007)); }
    for (let i = 0; i < pud; i++) {
      const z = Math.pow((i + .6) / pud, 1.3), y = y0 + H * (.04 + z * .9), rx = H * (.06 + z * .36) * (.5 + r() * .8), ry = rx * (.05 + z * .06), x = r() * w;
      g.fillStyle = G(near - 14, .8); g.beginPath(); g.ellipse(x, y + ry * .16, rx * 1.05, ry * 1.2, 0, 0, TAU); g.fill();
      const pg = g.createLinearGradient(0, y - ry, 0, y + ry); pg.addColorStop(0, G(far + 26)); pg.addColorStop(1, G(far + 76)); g.fillStyle = pg;
      g.beginPath(); for (let a = 0; a < 26; a++) { const th = a / 26 * TAU, k = .74 + noise1(a * .7 + i * 9) * .4; g.lineTo(x + Math.cos(th) * rx * k, y + Math.sin(th) * ry * k); } g.fill();
    }
    for (let i = 0; i < 900; i++) { const z = Math.pow(r(), 1.5), y = y0 + z * H, x = r() * w, l = H * (.008 + z * .06) * (.5 + r()); g.strokeStyle = G(mix(far - 34, 14, z) + r() * 30, .7); g.lineWidth = .5 + z * 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * .1, y - l * .6, x + l * (.2 + r() * .5), y - l); g.stroke(); }
  }
  function blocks(g, w, h, size, v, seed) { // courses of cut limestone
    const r = rng(seed);
    for (let y = 0, row = 0; y < h; y += size, row++) for (let x = -(row % 2) * size * .8; x < w;) { const bw = size * (1.1 + r() * .9); g.fillStyle = G(v + (r() - .5) * 26); g.fillRect(x, y, bw, size); g.fillStyle = G(v - 58, .75); g.fillRect(x, y + size * .95, bw, size * .05); g.fillRect(x + bw - size * .045, y, size * .045, size); g.fillStyle = G(v + 28, .5); g.fillRect(x, y, bw, size * .05); x += bw; }
    for (let i = 0; i < 500; i++) { g.fillStyle = G(v - 60 + r() * 90, .13); const s = size * r() * .7; g.fillRect(r() * w, r() * h, s, s * (.2 + r())); }
  }
  const shade = (g, w, h, stops, across = true) => { const l = across ? g.createLinearGradient(0, 0, w, 0) : g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => l.addColorStop(o, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); };

  // The inside of the cathedral: great bays, blank plaster, the first circles scratched for haloes.
  function nave(g, W, h, u, fy) {
    const pitch = u * .82, r = rng(31), top = fy - u * .92;
    blocks(g, W, h, u * .05, 168, 12);
    g.fillStyle = G(196, .86); g.fillRect(0, 0, W, fy - u * .33);
    for (let i = 0; i < 1500; i++) { const s = u * .06 * r(); g.fillStyle = G(150 + r() * 90, .1); g.fillRect(r() * W, r() * (fy - u * .33), s * 2, s); }
    for (let b = -1; b * pitch < W + pitch; b++) {
      const x = b * pitch + pitch * .5, R = u * .25;
      // the arch into the dark aisle, with a far window glimmering in it
      g.fillStyle = G(222); g.beginPath(); g.arc(x, fy - u * .3, R * 1.13, Math.PI, 0); g.lineTo(x + R * 1.13, fy); g.lineTo(x - R * 1.13, fy); g.fill();
      const ag = g.createLinearGradient(x - R, 0, x + R, 0); ag.addColorStop(0, G(18)); ag.addColorStop(1, G(72)); g.fillStyle = ag; g.beginPath(); g.arc(x, fy - u * .3, R, Math.PI, 0); g.lineTo(x + R, fy); g.lineTo(x - R, fy); g.fill();
      g.strokeStyle = G(104); g.lineWidth = u * .004; for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + i / 8); line(g, [[x + Math.cos(a) * R, fy - u * .3 + Math.sin(a) * R], [x + Math.cos(a) * R * 1.13, fy - u * .3 + Math.sin(a) * R * 1.13]]); }
      g.fillStyle = G(214); g.beginPath(); g.arc(x + R * .3, fy - u * .28, u * .02, Math.PI, 0); g.lineTo(x + R * .3 + u * .02, fy - u * .12); g.lineTo(x + R * .3 - u * .02, fy - u * .12); g.fill();
      // the tall window above
      const wy = fy - u * .74;
      [[.055, .13, 150], [.034, .12, 252]].forEach(([q, d, v]) => { g.fillStyle = G(v); g.beginPath(); g.arc(x, wy, u * q, Math.PI, 0); g.lineTo(x + u * q, wy + u * d); g.lineTo(x - u * q, wy + u * d); g.fill(); });
      // scratched into the plaster on both sides: the first lines of figures that are not painted yet
      [-.27, .27].forEach((o, i) => { const fx = x + o * u, hy = fy - u * (.72 - i * .02), q = u * .045; g.strokeStyle = G(92, .55); g.lineWidth = Math.max(.7, u * .0022); g.beginPath(); g.arc(fx, hy, q, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(fx, hy + q * .1, q * .42, q * .58, 0, 0, TAU); g.stroke();
        g.beginPath(); g.moveTo(fx - q * .4, hy + q * .75); g.bezierCurveTo(fx - q * 1.9, hy + q * 1.4, fx - q * 1.5, hy + q * 4, fx - q * 1.6, hy + q * 6.2); g.moveTo(fx + q * .4, hy + q * .75); g.bezierCurveTo(fx + q * 1.8, hy + q * 1.5, fx + q * 1.3, hy + q * 4, fx + q * 1.5, hy + q * 6.2); g.moveTo(fx - q, hy + q * 2); g.quadraticCurveTo(fx, hy + q * 4, fx + q * 1.2, hy + q * 2.6); g.moveTo(fx - q * .4, hy + q * 3.4); g.lineTo(fx - q * .8, hy + q * 6.2); g.stroke(); });
      // the pier between two bays, lit from the left, carrying a rib up into the vault
      const px = b * pitch, pw = u * .1, pg = g.createLinearGradient(px - pw, 0, px + pw, 0); pg.addColorStop(0, G(232)); pg.addColorStop(.45, G(192)); pg.addColorStop(1, G(96));
      g.fillStyle = pg; g.fillRect(px - pw * .62, 0, pw * 1.24, fy); g.fillStyle = G(226); g.fillRect(px - pw, fy - u * .335, pw * 2, u * .02); g.fillStyle = G(80); g.fillRect(px - pw, fy - u * .315, pw * 2, u * .008); g.fillStyle = pg; g.fillRect(px - pw, fy - u * .035, pw * 2, u * .035);
      g.strokeStyle = G(116); g.lineWidth = u * .03; g.beginPath(); g.arc(x, top + u * .04, pitch * .46, Math.PI, 0); g.stroke(); g.strokeStyle = G(222); g.lineWidth = u * .012; g.beginPath(); g.arc(x, top + u * .034, pitch * .475, Math.PI, 0); g.stroke();
    }
    shade(g, W, h, [[0, G(8, .92)], [c01(Math.max(.02, (top + u * .02) / h)), G(10, .5)], [Math.min(.9, (fy - u * .5) / h), G(20, .04)], [1, G(10, .2)]], false);
    // the floor: wide slabs going away, damp, with the arches lying in them
    const fg = g.createLinearGradient(0, fy, 0, h); fg.addColorStop(0, G(146)); fg.addColorStop(1, G(40)); g.fillStyle = fg; g.fillRect(0, fy, W, h - fy);
    for (let b = -1; b * pitch < W + pitch; b++) { g.fillStyle = G(26, .5); g.fillRect(b * pitch + pitch * .22, fy, pitch * .56, (h - fy) * .6); }
    g.strokeStyle = G(30, .6); g.lineWidth = u * .003; for (let i = 0; i < 6; i++) { const y = fy + (h - fy) * Math.pow(i / 6, 1.7); line(g, [[0, y], [W, y]]); } for (let x = -W; x < W * 2; x += u * .16) line(g, [[x, fy], [(x - W / 2) * 1.9 + W / 2, h]]);
  }
  const LEVELS = [.2, .4, .6]; // heights of the working floors, in u
  function scaffold(g, W, u, fy) {
    const r = rng(14), sp = u * .205, n = Math.ceil(W / sp);
    const pole = (x0, y0, x1, y1, wd, v) => { g.lineCap = 'round'; g.strokeStyle = G(v); g.lineWidth = wd; line(g, [[x0, y0], [x1, y1]]); g.strokeStyle = G(v + 58, .8); g.lineWidth = wd * .3; line(g, [[x0 - wd * .28, y0], [x1 - wd * .28, y1]]); };
    for (let i = 0; i < n; i++) if (i % 7 !== 5) { const x = i * sp; pole(x + r() * u * .012, fy, x + (r() - .5) * u * .02, fy - u * (.72 + r() * .1), u * .011, 44); if (i % 7 !== 4) { const l = i % 3; pole(x, fy - u * (l ? LEVELS[l - 1] : 0), x + sp, fy - u * LEVELS[l], u * .006, 60); } }
    LEVELS.forEach((l, k) => { for (let i = 0; i < n; i++) if (i % 7 !== 5 && i % 7 !== 4 && !(k === 2 && i % 7 === 0)) { const x = i * sp, y = fy - u * l; g.fillStyle = G(92 + r() * 40); g.fillRect(x - u * .012, y, sp + u * .024, u * .009); g.fillStyle = G(24); g.fillRect(x - u * .012, y + u * .009, sp + u * .024, u * .006); g.strokeStyle = G(50); g.lineWidth = u * .004; line(g, [[x, y - u * .045], [x + sp, y - u * .043]]); } });
    for (let i = 1; i < n; i += 7) [[0, .2], [.2, .4], [.4, .6]].forEach(([a, b], k) => { const x = (i + (k % 2) + .3) * sp, d = u * .028; pole(x, fy - u * a, x + u * .05, fy - u * (b + .03), u * .005, 50); pole(x + d, fy - u * a, x + d + u * .05, fy - u * (b + .03), u * .005, 50); g.strokeStyle = G(66); g.lineWidth = u * .0035; for (let s = 0; s < 10; s++) { const q = s / 10, yy = fy - u * mix(a, b + .03, q); line(g, [[x + u * .05 * q, yy], [x + d + u * .05 * q, yy]]); } });
  }

  // The walled city far off: a white cathedral, small churches, a timber wall with towers. One unit wide.
  function city(g) {
    const r = rng(19);
    g.fillStyle = G(46); g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 40; i++) g.lineTo(i / 40, -.1 * Math.pow(Math.sin(i / 40 * Math.PI), .55)); g.lineTo(1, 0); g.fill();
    for (let i = 0; i < 46; i++) { const x = .07 + r() * .84, y = -.06 - Math.sin(x * Math.PI) * .045, s = .014 + r() * .016; g.fillStyle = G(40 + r() * 34); g.fillRect(x - s, y - s, s * 2, s); poly(g, [[x - s * 1.25, y - s], [x, y - s * 2.1], [x + s * 1.25, y - s]]); g.fillStyle = G(26 + r() * 26); g.fill(); }
    [[.52, .3, 178], [.29, .15, 150], [.75, .17, 142]].forEach(([x, s, v]) => { g.save(); g.translate(x, -.085); g.scale(s, s); stoneChurch(g, v); g.restore(); });
    for (let i = 0; i < 130; i++) { const x = .03 + i / 130 * .94, y = -.02 - Math.sin(x * Math.PI) * .035; g.fillStyle = G(28 + r() * 24); g.fillRect(x, y - .036 - r() * .004, .0066, .04); }
    [.05, .2, .38, .64, .82, .95].forEach((x) => { const y = -.018 - Math.sin(x * Math.PI) * .035; g.fillStyle = G(34); g.fillRect(x - .017, y - .068, .034, .07); poly(g, [[x - .024, y - .066], [x, y - .108], [x + .024, y - .066]]); g.fillStyle = G(20); g.fill(); });
  }

  // ---------- the bell ----------
  function bellShape(g, w, h, y0 = 0) { // from the lip (y0) up to the shoulder, centred on x = 0
    g.beginPath(); g.moveTo(-w * .5, y0); g.bezierCurveTo(-w * .4, y0 - h * .2, -w * .33, y0 - h * .35, -w * .3, y0 - h * .72); g.bezierCurveTo(-w * .29, y0 - h * .92, -w * .16, y0 - h, 0, y0 - h);
    g.bezierCurveTo(w * .16, y0 - h, w * .29, y0 - h * .92, w * .3, y0 - h * .72); g.bezierCurveTo(w * .33, y0 - h * .35, w * .4, y0 - h * .2, w * .5, y0); g.quadraticCurveTo(0, y0 + h * .1, -w * .5, y0);
  }
  function bellSprite() {
    const c = make(560, 640), g = c.getContext('2d'); g.translate(280, 560);
    const W = 500, H = 420, lg = g.createLinearGradient(-W / 2, 0, W / 2, 0);
    [[0, 26], [.17, 92], [.3, 150], [.42, 76], [.68, 34], [.88, 20], [1, 62]].forEach(([o, v]) => lg.addColorStop(o, G(v)));
    g.strokeStyle = G(48); g.lineWidth = 17; [-46, 0, 46].forEach((x) => { g.beginPath(); g.ellipse(x * .7, -H - 24, 24, 38, 0, 0, TAU); g.stroke(); }); g.strokeStyle = G(116); g.lineWidth = 4; [-46, 0, 46].forEach((x) => { g.beginPath(); g.ellipse(x * .7 - 5, -H - 24, 24, 38, 0, 2.4, 4.4); g.stroke(); });
    bellShape(g, W, H); g.fillStyle = lg; g.fill(); g.save(); g.clip();
    const r = rng(6); for (let i = 0; i < 1500; i++) { g.fillStyle = G(r() * 190, .08); g.fillRect((r() - .5) * W, -r() * H, 2 + r() * 12, 1 + r() * 3); }
    [[-40, 5, 130], [-52, 4, 10], [-66, 3, 120], [-128, 4, 118], [-136, 4, 8], [-304, 4, 130], [-312, 4, 10], [-364, 3, 120], [-371, 3, 8]].forEach(([y, wd, v]) => { g.strokeStyle = G(v, .7); g.lineWidth = wd; g.beginPath(); g.ellipse(0, y - 14, W * .5, 26, 0, 0, Math.PI); g.stroke(); });
    for (let i = 0; i < 25; i++) { const a = (i / 24 - .5) * 2.7, x = Math.sin(a) * W * .31, y = -330 + Math.cos(a) * 24; g.strokeStyle = G(134, .62); g.lineWidth = 3; g.beginPath(); g.arc(x, y - 2, 9 * Math.cos(a) + 1, 0, Math.PI); g.stroke(); }
    // clay still sticking from the mould
    for (let i = 0; i < 60; i++) { g.fillStyle = G(120 + r() * 50, .3); g.beginPath(); g.ellipse((r() - .5) * W, -r() * H * .8, 4 + r() * 14, 2 + r() * 9, r() * 3, 0, TAU); g.fill(); }
    g.restore(); return c;
  }
  function mouldSprite() { // the clay mould, bound with ropes and staves
    const c = make(560, 600), g = c.getContext('2d'); g.translate(280, 540); const r = rng(9), W = 520, H = 470;
    const lg = g.createLinearGradient(-W / 2, 0, W / 2, 0); [[0, 60], [.28, 158], [.55, 106], [1, 36]].forEach(([o, v]) => lg.addColorStop(o, G(v)));
    bellShape(g, W, H); g.fillStyle = lg; g.fill(); g.save(); g.clip();
    for (let i = 0; i < 1300; i++) { g.fillStyle = G(30 + r() * 170, .13); g.beginPath(); g.ellipse((r() - .5) * W, -r() * H, 3 + r() * 16, 2 + r() * 7, r() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 2.8, x = Math.sin(a); g.strokeStyle = G(66 + 50 * Math.cos(a + .6)); g.lineWidth = 5 + 11 * Math.cos(a); line(g, [[x * W * .5, 10], [x * W * .34, -H * .4], [x * W * .3, -H * .78]]); }
    for (let i = 0; i < 9; i++) { const y = -30 - i * 45; [[0, 20, 11], [-3, 150, 5]].forEach(([o, v, wd]) => { g.strokeStyle = G(v); g.lineWidth = wd; g.beginPath(); g.ellipse(0, y - 12 + o, W * .5, 25, 0, 0, Math.PI); g.stroke(); }); }
    g.restore(); g.fillStyle = G(140); g.fillRect(-34, -H - 32, 68, 40); g.fillStyle = G(20); g.beginPath(); g.ellipse(0, -H - 32, 34, 9, 0, 0, TAU); g.fill(); return c;
  }
  function furnaceSprite(dark) { // a brick beehive with a tap hole at the foot, on its bank; dark is the same thing at night
    const c = make(320, 700), g = c.getContext('2d'); g.translate(160, 320); const r = rng(4);
    g.beginPath(); g.moveTo(-130, 0); g.bezierCurveTo(-134, -150, -86, -220, -44, -236); g.lineTo(-38, -292); g.lineTo(38, -292); g.lineTo(44, -236); g.bezierCurveTo(86, -220, 134, -150, 130, 0); g.closePath();
    g.fillStyle = G(74); g.fill(); g.save(); g.clip();
    for (let y = -300, k = 0; y < 0; y += 17, k++) for (let x = -150 - (k % 2) * 17; x < 150; x += 35) { g.fillStyle = G(104 + (r() - .5) * 42 - (x + 100) * .3); g.fillRect(x, y, 32, 14); }
    g.restore(); g.fillStyle = G(8); g.beginPath(); g.moveTo(-36, 0); g.lineTo(-36, -44); g.arc(0, -44, 36, Math.PI, 0); g.lineTo(36, 0); g.fill();
    for (let i = 0; i < 9; i++) { const y = i * 40, x = -140 - i * 1.6; g.fillStyle = G(74 + (r() - .5) * 26); g.fillRect(x, y, -x * 2, 38); g.fillStyle = G(128, .5); g.fillRect(x, y + 3, -x * 2, 7); g.fillStyle = G(14); g.fillRect(x, y + 34, -x * 2, 6); [x + 22, -x - 22].forEach((q) => { g.fillStyle = G(112); g.beginPath(); g.arc(q, y + 18, 17, 0, TAU); g.fill(); g.strokeStyle = G(50); g.lineWidth = 2; g.beginPath(); g.arc(q, y + 18, 9, 0, TAU); g.stroke(); }); }
    if (dark) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = G(2, .78); g.fillRect(-160, -320, 320, 700); }
    return c;
  }

  // The hill, painted by day; night is laid over it. Origin at the middle of the pit, x and y in u.
  const PIT = { rx: .37, ry: .105 };
  const crest = (x) => -.135 - .05 * Math.exp(-x * x * 1.4) - .012 * noise1(x * 7 + 3);
  function hill(g) {
    const r = rng(52);
    g.beginPath(); g.moveTo(-2, 1.6); for (let x = -2; x <= 2.001; x += .03) g.lineTo(x, crest(x) + .02); g.lineTo(2, 1.6); g.closePath();
    const lg = g.createLinearGradient(0, -.2, 0, .6); lg.addColorStop(0, G(134)); lg.addColorStop(.25, G(104)); lg.addColorStop(1, G(34)); g.fillStyle = lg; g.fill(); g.save(); g.clip();
    for (let i = 0; i < 5200; i++) { const z = Math.pow(r(), 1.4), y = -.18 + z, x = (r() - .5) * 4, l = (.012 + z * .09) * (.3 + r()); g.fillStyle = G(mix(130, 40, z) + (r() - .5) * 74, .4); g.fillRect(x, y, l, .0016 + z * .007); }
    for (let i = 0; i < 26; i++) { const z = r(), y = -.08 + z * .62, x = (r() - .5) * 3.4, rx = (.03 + z * .15) * (.5 + r()); if ((x / .62) ** 2 + (y / .2) ** 2 < 1) continue; g.fillStyle = G(20, .5); g.beginPath(); g.ellipse(x, y + .003, rx * 1.05, rx * .13, 0, 0, TAU); g.fill(); g.fillStyle = G(170 - z * 30, .85); g.beginPath(); g.ellipse(x, y, rx, rx * .1, 0, 0, TAU); g.fill(); }
    // trodden paths and wheel ruts leading away from the pit
    for (let i = 0; i < 34; i++) { const a = r() * TAU, c = Math.cos(a), s = Math.sin(a) * .34; g.strokeStyle = G(r() > .5 ? 30 : 150, .2); g.lineWidth = .003 + r() * .008; g.beginPath(); g.moveTo(c * .42, s * .42); g.quadraticCurveTo(c * .8 + r() * .1, s * .9, c * 1.7, s * 1.7 + .12); g.stroke(); }
    g.restore();
    // spoil heaps round the rim
    for (let i = 0; i < 54; i++) { const a = i / 54 * TAU + r() * .1, x = Math.cos(a) * (PIT.rx + .055 + r() * .05), y = Math.sin(a) * (PIT.ry + .02 + r() * .015), s = .028 + r() * .034; if (Math.sin(a) > .35 && Math.abs(Math.cos(a)) < .85) continue; g.fillStyle = G(66 + r() * 26); g.beginPath(); g.ellipse(x, y, s, s * .55, 0, Math.PI, 0); g.fill(); g.fillStyle = G(134, .5); g.beginPath(); g.ellipse(x - s * .25, y - s * .1, s * .55, s * .32, -.3, Math.PI, 0); g.fill(); }
    // the hole: its far wall, cut in layers, and the dark below
    g.save(); g.beginPath(); g.ellipse(0, 0, PIT.rx, PIT.ry, 0, 0, TAU); g.clip(); g.fillStyle = G(12); g.fillRect(-1, -1, 2, 2);
    for (let i = 0; i < 15; i++) { g.strokeStyle = G(108 - i * 6.5 + r() * 16); g.lineWidth = .0135; g.beginPath(); g.ellipse(0, i * .0125, PIT.rx * (1 - i * .006), PIT.ry, 0, Math.PI, TAU); g.stroke(); }
    for (let i = 0; i < 38; i++) { const a = Math.PI * (1 + i / 37), x = Math.cos(a) * PIT.rx * .985, y = Math.sin(a) * PIT.ry; g.strokeStyle = G(26 + r() * 40); g.lineWidth = .006; line(g, [[x, y + .002], [x * .98, y + .17]]); }
    g.restore();
    g.strokeStyle = G(160, .5); g.lineWidth = .004; g.beginPath(); g.ellipse(0, .001, PIT.rx * 1.004, PIT.ry * 1.02, 0, .1, Math.PI - .1); g.stroke();
  }
  const sizeAt = (y) => .064 + y * .2; // how tall a person is on the hill, by how far down the slope they stand

  const FURN = [[-.62, -.2, .19], [.62, -.2, .19]]; // x, y, width of each furnace: on a log bank, so the metal runs down
  const HEAD = [0, -.142]; // the mouth of the mould
  const RUNS = FURN.map(([x, y]) => { const s = Math.sign(x), y0 = y - .012; return [[x, y0], [x - s * .08, y0 + .006], [x * .55, mix(y0, HEAD[1], .4)], [x * .25, mix(y0, HEAD[1], .76)], HEAD]; });
  // The first part of a path, k of its length.
  const along = (P, k) => { const L = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])); let left = L.reduce((a, b) => a + b, 0) * k; const out = [P[0]]; for (let i = 0; i < L.length; i++) { if (left >= L[i]) { out.push(P[i + 1]); left -= L[i]; } else { const q = left / L[i]; out.push([mix(P[i][0], P[i + 1][0], q), mix(P[i][1], P[i + 1][1], q)]); break; } } return out; };

  // Who is on the hill. Diggers and carriers first, then the founders at night, then the town on its ropes.
  const CREW = (() => {
    const r = rng(61), byY = (a, b) => a.y - b.y;
    const dig = Array.from({ length: 52 }, (_, i) => { const a = r() * TAU, k = 1 + r() * .45, x = Math.cos(a) * (PIT.rx + .05) * k, y = Math.sin(a) * (PIT.ry + .025) * k; return { x, y, pose: i % 3 === 2 ? 'stand' : 'dig', d: x > 0 ? -1 : 1, f: r(), v: 10 + r() * 34 }; });
    const carry = Array.from({ length: 44 }, (_, i) => ({ s: i % 2 ? 1 : -1, o: r(), y: -.09 + r() * .4, f: r(), v: 20 + r() * 40 }));
    const night = Array.from({ length: 60 }, (_, i) => { const F = FURN[i % 2], sp = r(); return { F, x: F[0] + (r() - .5) * .5, y: .015 + r() * .15 * (1 + sp), run: sp > .45, f: r(), v: 10 + r() * 20 }; }).filter((m) => (m.x / (PIT.rx + .03)) ** 2 + (m.y / (PIT.ry + .03)) ** 2 > 1);
    const ropes = [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, j) => ({ s, y: .0 + j * .044 + j * j * .003, x0: .47 + j * .012, men: Array.from({ length: 24 }, (__, i) => ({ o: i * .042 * (1 + j * .1) + r() * .012, f: r(), v: 16 + r() * 52 })) })));
    const town = Array.from({ length: 260 }, () => { const x = (r() - .5) * 3; return { x, y: crest(x) + .024 + r() * .02, v: 30 + r() * 64, h: .8 + r() * .35 }; });
    const near = Array.from({ length: 26 }, () => ({ x: (r() - .5) * 2.4, y: .41 + r() * .1, v: 8 + r() * 14, h: .9 + r() * .2 })).filter((m) => Math.abs(m.x) > .3);
    return { dig, carry, night: night.sort(byY), ropes, town, near: near.sort(byY) };
  })();

  // ---------- the panel ----------
  // Our own painting on an old subject: three winged guests at a table with a cup. 800 × 1000 units.
  // Flat colour, a gold ground, light drawn as thin lines, then centuries of cracks and wear.
  function panel() {
    const c = make(1440, 1800), g = c.getContext('2d'); g.scale(1.8, 1.8); g.lineCap = g.lineJoin = 'round';
    const r = rng(1411), css = (a, k = 0, o = 1) => rgba(a.map((v) => Math.max(0, Math.min(255, v + k))), o);
    const GOLD = [200, 152, 66], RED = [176, 52, 34], BLUE = [44, 84, 132], OLIVE = [104, 116, 62], OCHRE = [196, 138, 62], ROSE = [170, 104, 96], SKIN = [176, 120, 70];
    const shape = (f, col) => { g.beginPath(); f(); g.closePath(); g.fillStyle = col; g.fill(); };
    const strokes = (col, wd, L) => { g.strokeStyle = col; g.lineWidth = wd; L.forEach((q) => { g.beginPath(); g.moveTo(q[0], q[1]); if (q.length === 4) g.lineTo(q[2], q[3]); else g.quadraticCurveTo(q[2], q[3], q[4], q[5]); g.stroke(); }); };
    // gold leaf over the whole field, square by square, no two quite the same
    g.fillStyle = css([150, 100, 44]); g.fillRect(0, 0, 800, 1000);
    for (let y = 0; y < 1000; y += 62) for (let x = 0; x < 800; x += 62) { g.fillStyle = css(GOLD, (r() - .5) * 26, .92); g.fillRect(x + r() * 3, y + r() * 3, 62, 62); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = css(GOLD, (r() - .4) * 100, .13); g.fillRect(r() * 800, r() * 1000, 3 + r() * 42, .8 + r() * 1.6); }
    // a hill at the right and a small tree, no bigger than signs for a hill and a tree
    shape(() => { g.moveTo(764, 420); g.lineTo(764, 150); g.bezierCurveTo(720, 128, 690, 166, 706, 196); g.bezierCurveTo(660, 188, 640, 236, 668, 262); g.lineTo(640, 330); g.lineTo(660, 430); }, css([150, 118, 74]));
    strokes(css([222, 190, 130], 0, .8), 3, [[752, 160, 716, 160, 712, 192], [748, 200, 690, 204, 676, 254], [750, 240, 700, 250, 684, 300], [752, 282, 712, 290, 700, 334]]); strokes(css([92, 62, 38], 0, .7), 2.4, [[706, 196, 730, 200, 742, 222], [668, 262, 700, 264, 716, 286]]);
    strokes(css([84, 54, 32]), 9, [[566, 250, 578, 180, 562, 128]]); strokes(css([84, 54, 32]), 5, [[570, 184, 594, 160, 604, 132], [566, 160, 544, 140, 538, 116]]);
    for (let i = 0; i < 90; i++) { const a = r() * TAU, d = Math.sqrt(r()); g.fillStyle = css(OLIVE, -30 + r() * 62); g.beginPath(); g.ellipse(570 + Math.cos(a) * d * 62, 108 + Math.sin(a) * d * 36, 10, 5, a, 0, TAU); g.fill(); }
    // the ground they sit on
    shape(() => { g.moveTo(0, 842); g.quadraticCurveTo(400, 800, 800, 842); g.lineTo(800, 1000); g.lineTo(0, 1000); }, css([112, 112, 66])); strokes(css([168, 164, 104], 0, .5), 3, [[40, 866, 200, 846, 330, 862], [470, 872, 620, 850, 760, 868], [60, 912, 180, 896, 300, 916], [500, 920, 640, 902, 750, 918]]);

    function wing(side, len, col, x) { // hangs from the shoulder at 0, 0, rises to a round top x away, falls to a point
      g.save(); g.scale(side, 1);
      const p = () => { g.moveTo(0, 34); g.bezierCurveTo(14, -58, x * .72, -112, x, -44); g.bezierCurveTo(x * 1.22, 40, x * 1.1, len * .6, x * .82, len); g.bezierCurveTo(x * .66, len * .62, x * .3, len * .42, 0, 96); };
      shape(p, css(col)); g.save(); g.beginPath(); p(); g.clip();
      for (let i = 0; i < 12; i++) { const q = i / 11, b = i % 3 === 1; strokes(css(b ? BLUE : [84, 46, 26], b ? 24 : 0, .85), b ? 6 : 2.4, [[x * (.12 + q * .82), 10 + 20 * q, x * (.4 + q * .74), len * (.2 + q * .2), x * (.52 + q * .42), len * (.5 + q * .55)]]); strokes(css([244, 206, 130], 0, .8), 1.5, [[x * (.15 + q * .82), 6 + 20 * q, x * (.43 + q * .74), len * (.2 + q * .2), x * (.55 + q * .42), len * (.5 + q * .55)]]); }
      for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { g.strokeStyle = css([98, 54, 28], 0, .8); g.lineWidth = 1.8; g.beginPath(); g.arc(x * (.1 + i * .135), -70 + j * 22 + Math.abs(i - 5) * 7, 10, .1, Math.PI - .1); g.stroke(); }
      g.restore(); g.beginPath(); p(); g.closePath(); g.strokeStyle = css([82, 40, 24]); g.lineWidth = 3; g.stroke(); g.restore();
    }
    function head(tilt, look) { // centred on 0, 0
      g.fillStyle = css(GOLD, 34); g.beginPath(); g.arc(0, 0, 74, 0, TAU); g.fill(); g.strokeStyle = css(RED, -16); g.lineWidth = 2.6; g.stroke(); g.strokeStyle = css([250, 222, 150], 0, .8); g.lineWidth = 1.3; g.beginPath(); g.arc(0, 0, 69, 0, TAU); g.stroke();
      for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; g.strokeStyle = css([250, 226, 160], 0, .28); g.lineWidth = 1; line(g, [[Math.cos(a) * 48, Math.sin(a) * 48], [Math.cos(a) * 66, Math.sin(a) * 66]]); }
      g.save(); g.rotate(tilt); g.scale(look, 1);
      shape(() => { g.moveTo(-15, 20); g.lineTo(-20, 66); g.lineTo(20, 66); g.lineTo(13, 24); }, css(SKIN, -30));
      shape(() => { g.moveTo(-12, 34); g.bezierCurveTo(-46, 32, -48, -14, -32, -34); g.bezierCurveTo(-14, -56, 24, -52, 33, -26); g.bezierCurveTo(38, -8, 28, -12, 20, -18); g.lineTo(-10, -10); }, css([84, 48, 28]));
      shape(() => { g.moveTo(-15, -14); g.bezierCurveTo(-6, -34, 24, -32, 28, -12); g.bezierCurveTo(31, 8, 25, 26, 12, 36); g.bezierCurveTo(-2, 38, -17, 20, -15, -14); }, css(SKIN));
      g.fillStyle = css([232, 184, 122], 0, .75); [[9, -17, 13, 7, .05], [-2, 9, 7.5, 8, .3], [22, 8, 4, 7, -.2], [12, 29, 6, 4, 0]].forEach((e) => { g.beginPath(); g.ellipse(...e, 0, TAU); g.fill(); });
      const D = css([62, 32, 20]); strokes(D, 1.9, [[-8, -6, -1, -12, 7, -7], [14, -7, 20, -12, 26, -6]]); strokes(D, 1.6, [[-7, 0, 0, -5, 6, 0], [15, 0, 20, -5, 25, 0], [-5, 2, 0, 4, 5, 1], [16, 1, 20, 4, 24, 1]]); g.fillStyle = D; [[1, 2.3], [20.5, 2.2]].forEach(([x, q]) => { g.beginPath(); g.arc(x, -.6, q, 0, TAU); g.fill(); });
      strokes(D, 1.5, [[13, -6, 15, 6, 16, 13], [16, 13, 14, 17, 9, 14]]); strokes(css([250, 220, 164]), 1.5, [[11, -5, 12, 6, 12.5, 11]]); strokes(css([158, 52, 38]), 2.7, [[8, 22, 13, 20.5, 18, 22]]); strokes(D, 1, [[6, 22, 13, 24, 19.5, 21.5]]);
      strokes(css([150, 98, 54]), 1.7, [[-32, -28, -8, -48, 22, -40], [-38, -12, -18, -40, 14, -34], [-40, 4, -34, -18, -18, -24], [-36, 18, -34, 2, -22, -8]]); strokes(css(BLUE, 40), 3.2, [[-36, -22, -52, -16, -60, -4], [-37, -18, -50, -6, -52, 10]]);
      g.restore();
    }
    function hand(x, y, a) { g.save(); g.translate(x, y); g.rotate(a); shape(() => { g.moveTo(-14, -8); g.bezierCurveTo(0, -13, 14, -10, 22, -5); g.lineTo(48, -3); g.lineTo(48, 2); g.lineTo(24, 4); g.lineTo(42, 9); g.lineTo(40, 13); g.lineTo(16, 12); g.bezierCurveTo(0, 14, -10, 10, -14, 8); }, css(SKIN, 10)); strokes(css([82, 44, 26]), 1.4, [[20, 0, 47, 0], [18, 6, 40, 11], [2, -10, 14, -18, 24, -14], [-10, 9, 2, 13, 16, 12]]); strokes(css([244, 202, 144], 0, .8), 1.6, [[4, -6, 24, -5, 44, -1.5]]); g.restore(); }
    function side(x, y, look, under, over) { // a guest seated at the side, turned to the table
      g.save(); g.translate(x, y);
      g.save(); g.translate(-20 * look, 86); wing(-look, 330, OCHRE, 86); g.restore();
      g.save(); g.scale(look, 1);
      shape(() => { g.moveTo(-104, 312); g.lineTo(34, 296); g.lineTo(34, 480); g.lineTo(-104, 498); }, css(OCHRE, -26)); strokes(css([240, 200, 120]), 2.4, [[-104, 324, 34, 308], [-92, 340, -92, 482], [-60, 336, -60, 478], [-26, 332, -26, 474]]); strokes(css([84, 46, 26]), 2.4, [[-104, 312, -104, 498], [-104, 498, 34, 480]]);
      shape(() => { g.moveTo(-14, 512); g.lineTo(126, 496); g.lineTo(134, 520); g.lineTo(-10, 538); }, css(OCHRE, -8));
      shape(() => { g.moveTo(-22, 56); g.bezierCurveTo(-78, 78, -96, 170, -88, 312); g.bezierCurveTo(-60, 352, 6, 350, 30, 356); g.lineTo(18, 506); g.lineTo(108, 498); g.bezierCurveTo(132, 430, 142, 350, 116, 306); g.bezierCurveTo(84, 284, 48, 270, 40, 214); g.bezierCurveTo(52, 140, 42, 78, 22, 56); }, css(under));
      strokes(css(under, 66, .9), 2.6, [[36, 364, 34, 430, 30, 498], [58, 362, 64, 430, 56, 498], [84, 354, 98, 420, 82, 496], [106, 340, 122, 400, 102, 480], [-8, 74, 12, 120, 14, 190]]); strokes(css(under, -60, .9), 2.6, [[46, 362, 48, 430, 42, 500], [71, 358, 82, 430, 70, 498], [96, 346, 112, 410, 92, 490], [2, 74, 24, 120, 24, 196]]);
      shape(() => { g.moveTo(-24, 58); g.bezierCurveTo(-82, 82, -102, 180, -92, 320); g.bezierCurveTo(-50, 372, 60, 364, 122, 318); g.bezierCurveTo(104, 288, 48, 282, 10, 240); g.bezierCurveTo(-20, 190, -2, 120, 8, 62); }, css(over));
      strokes(css(over, 74, .92), 2.8, [[-40, 86, -78, 180, -72, 300], [-24, 92, -58, 190, -46, 262], [-66, 306, 0, 338, 88, 316], [-50, 286, 10, 318, 72, 302], [-34, 254, 4, 292, 44, 290]]); strokes(css(over, -46, .9), 3, [[-32, 88, -68, 186, -60, 290], [-14, 92, -46, 180, -34, 240], [-76, 318, -10, 356, 100, 324], [-56, 296, 6, 328, 78, 308]]);
      shape(() => { g.moveTo(-6, 84); g.bezierCurveTo(34, 96, 44, 150, 44, 176); g.lineTo(96, 196); g.lineTo(90, 224); g.bezierCurveTo(50, 222, 8, 206, 2, 180); }, css(under, 12)); strokes(css(under, 84, .9), 2.2, [[8, 104, 32, 150, 34, 184], [34, 184, 60, 204, 90, 204]]); strokes(css(under, -60, .9), 2.2, [[2, 180, 30, 214, 88, 222]]);
      hand(106, 211, .2); g.restore();
      strokes(css(RED, -40), 3.4, [[62 * look, 40, 92 * look, 300]]); head(.2 * look, look); g.restore();
    }
    // the guest in the middle, behind the table
    g.save(); g.translate(392, 262);
    [-1, 1].forEach((s) => { g.save(); g.translate(18 * s, 84); wing(s, 300, OCHRE, 118); g.restore(); });
    shape(() => { g.moveTo(-24, 54); g.bezierCurveTo(-88, 76, -112, 180, -112, 390); g.lineTo(112, 390); g.bezierCurveTo(112, 180, 88, 76, 24, 54); }, css(RED));
    strokes(css(RED, 72, .85), 2.8, [[-10, 72, -36, 170, -22, 360], [14, 72, -4, 190, 10, 360], [-62, 100, -90, 220, -84, 370]]); strokes(css(RED, -56, .9), 3, [[0, 70, -22, 180, -8, 360], [-48, 96, -76, 220, -66, 370], [-28, 90, -56, 220, -42, 370]]);
    shape(() => { g.moveTo(26, 56); g.bezierCurveTo(94, 82, 118, 190, 114, 390); g.lineTo(-74, 390); g.bezierCurveTo(-6, 330, 28, 230, 6, 64); }, css(BLUE));
    strokes(css([150, 192, 226], 0, .9), 2.8, [[40, 82, 84, 190, 78, 370], [24, 90, 54, 230, 18, 370], [16, 150, 26, 260, -34, 376], [62, 96, 104, 220, 98, 360]]); strokes(css(BLUE, -36), 3.2, [[32, 84, 70, 200, 48, 376], [18, 120, 38, 260, -10, 376], [52, 90, 96, 210, 88, 370]]);
    head(-.17, -1); g.restore();
    side(176, 360, 1, ROSE, OLIVE); side(624, 360, -1, BLUE, [176, 92, 48]);
    // the table, with a white cloth, a cup and nothing else
    shape(() => { g.moveTo(262, 652); g.bezierCurveTo(300, 612, 500, 612, 538, 652); g.lineTo(520, 800); g.quadraticCurveTo(400, 832, 280, 800); }, css([150, 98, 48])); strokes(css([78, 42, 24]), 2.4, [[280, 800, 400, 832, 520, 800], [330, 712, 332, 812], [470, 712, 468, 812]]);
    shape(() => { g.moveTo(256, 646); g.bezierCurveTo(296, 600, 504, 600, 544, 646); g.bezierCurveTo(548, 672, 540, 690, 536, 716); g.quadraticCurveTo(400, 752, 264, 716); g.bezierCurveTo(260, 690, 252, 672, 256, 646); }, css([226, 212, 178]));
    shape(() => { g.moveTo(256, 646); g.bezierCurveTo(296, 600, 504, 600, 544, 646); g.bezierCurveTo(500, 686, 300, 686, 256, 646); }, css([240, 228, 198])); strokes(css([138, 116, 88], 0, .8), 2, [[256, 646, 400, 704, 544, 646], [300, 676, 304, 726], [350, 684, 352, 734], [400, 688, 400, 736], [450, 684, 448, 734], [500, 676, 496, 726]]); strokes(css(RED), 3, [[266, 706, 400, 742, 534, 706]]);
    shape(() => { g.moveTo(368, 610); g.bezierCurveTo(370, 648, 388, 652, 393, 656); g.lineTo(391, 668); g.lineTo(374, 676); g.lineTo(426, 676); g.lineTo(409, 668); g.lineTo(407, 656); g.bezierCurveTo(412, 652, 430, 648, 432, 610); }, css(GOLD, 16)); g.fillStyle = css(RED, -46); g.strokeStyle = css([96, 54, 26]); g.lineWidth = 2.2; g.beginPath(); g.ellipse(400, 610, 32, 9, 0, 0, TAU); g.fill(); g.stroke(); strokes(css([255, 232, 170]), 2.4, [[374, 616, 376, 642, 392, 650]]);

    // the raised edge of the board
    g.fillStyle = css([164, 112, 54]); [[0, 0, 800, 38], [0, 962, 800, 38], [0, 0, 38, 1000], [762, 0, 38, 1000]].forEach((q) => g.fillRect(...q)); for (let i = 0; i < 900; i++) { const e = i % 4, a = r(), b = r() * 38; g.fillStyle = css([164, 112, 54], (r() - .5) * 70, .25); if (e < 2) g.fillRect(a * 800, e ? 962 + b : b, 30, 1.4); else g.fillRect(e === 2 ? b : 762 + b, a * 1000, 1.4, 30); }
    g.strokeStyle = css(RED, -20); g.lineWidth = 5; g.strokeRect(38, 38, 724, 924); g.strokeStyle = css([60, 32, 18], 0, .6); g.lineWidth = 3; g.strokeRect(43, 43, 716, 916);
    // wear: paint gone down to the white ground and, at the edges, to the wood; never over a face
    for (let i = 0; i < 74; i++) { const edge = i < 48, x = edge ? (r() > .5 ? r() * 70 : 800 - r() * 70) : r() * 800, y = edge && r() > .5 ? (r() > .5 ? 1000 - r() * 70 : r() * 60) : r() * 1000, s = 4 + r() * (edge ? 27 : 13); if (y > 120 && y < 470 && x > 62) continue; g.beginPath(); for (let a = 0; a < 15; a++) { const th = a / 15 * TAU, k = s * (.45 + r() * .8); g.lineTo(x + Math.cos(th) * k, y + Math.sin(th) * k * 1.3); } g.closePath(); g.fillStyle = css(i % 3 ? [206, 186, 148] : [86, 56, 34], 0, .82); g.fill(); g.strokeStyle = css([56, 32, 20], 0, .6); g.lineWidth = 1; g.stroke(); }
    // cracks: long ones with the grain, short ones across, every second one with a lit lip
    for (let i = 0; i < 620; i++) { let x = r() * 800, y = r() * 1000; const down = r() > .38, n = down ? 7 + r() * 16 : 3 + r() * 7, P = [[x, y]]; for (let k = 0; k < n; k++) { x += down ? (r() - .5) * 7 : 5 + r() * 7; y += down ? 6 + r() * 9 : (r() - .5) * 7; P.push([x, y]); } g.strokeStyle = css([44, 24, 14], 0, .32 + r() * .3); g.lineWidth = .5 + r() * .7; line(g, P); if (i % 2) { g.strokeStyle = css([255, 232, 180], 0, .16); g.lineWidth = .8; line(g, P.map(([a, b]) => [a + 1.1, b + .7])); } }
    [214, 566].forEach((x0) => { g.strokeStyle = css([34, 18, 10], 0, .55); g.lineWidth = 2; g.beginPath(); for (let y = 0; y <= 1000; y += 20) g.lineTo(x0 + noise1(y / 60 + x0) * 9, y); g.stroke(); });
    // old varnish, browner to the corners
    const v = g.createRadialGradient(400, 460, 200, 400, 500, 720); v.addColorStop(0, 'rgba(70,36,10,.03)'); v.addColorStop(1, 'rgba(48,24,8,.5)'); g.fillStyle = v; g.fillRect(0, 0, 800, 1000);
    return c;
  }

  // ---------- pigments ----------
  // x, y, radius in u around the camera's first look; when is the moment its colour comes; col the pigment.
  const BOWLS = [
    { x: 0, y: 0, r: .165, col: [196, 44, 26], when: .872 }, { x: .4, y: -.17, r: .13, col: [32, 84, 164], when: .888 }, { x: -.36, y: -.2, r: .12, col: [214, 154, 52], when: .88 },
    { x: .37, y: .2, r: .12, col: [92, 122, 66], when: .893 }, { x: -.33, y: .19, r: .115, col: [232, 222, 198], when: .898 },
  ];
  const lum = (v) => v[0] * .32 + v[1] * .54 + v[2] * .14;
  const tint = (grey) => (a, d = 0, o = 1) => { const v = a.map((n) => Math.max(0, Math.min(255, n + d))); return grey ? G(lum(v), o) : rgba(v, o); };
  function bowlSprite(col, grey, seed) {
    const c = make(420, 420), g = c.getContext('2d'), k = tint(grey), CLAY = [122, 86, 62]; g.translate(210, 210); const r = rng(seed);
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(16, 22, 178, 172, 0, 0, TAU); g.fill();
    [[172, 150, 62, -58], [152, 130, -78, 12]].forEach(([R, q, a, b]) => { const lg = g.createLinearGradient(-q, -q, q, q); lg.addColorStop(0, k(CLAY, a)); lg.addColorStop(1, k(CLAY, b)); g.fillStyle = lg; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); });
    g.fillStyle = k(col, -26); g.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, q = 120 + noise1(i * .6 + seed) * 22; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill();
    for (let i = 0; i < 2200; i++) { const a = r() * TAU, d = Math.pow(r(), .6) * 134, x = Math.cos(a) * d, y = Math.sin(a) * d, lit = -(x + y) / 260; g.fillStyle = k(col, lit * 84 + (r() - .5) * 70 + 12, .6); const s = 1 + r() * 4; g.fillRect(x, y, s, s); }
    for (let i = 0; i < 7; i++) { g.strokeStyle = k(col, i % 2 ? 52 : -56, .42); g.lineWidth = 5; g.beginPath(); g.arc(4, 4, 28 + i * 13, .4 + i * .3, 3.6 + i * .3); g.stroke(); }
    for (let i = 0; i < 50; i++) { const a = r() * TAU, d = 150 + r() * 46; g.fillStyle = k(col, 0, .5); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r() * 3, 0, TAU); g.fill(); }
    g.strokeStyle = k(CLAY, 100, .7); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 168, 3.2, 4.8); g.stroke(); return c;
  }
  function boards(g, W, H, grey) { // the work table: old planks, seen from above
    const r = rng(88), k = tint(grey), B = [84, 60, 42], ph = H / 5;
    for (let j = 0; j < 5; j++) { g.fillStyle = k(B, (r() - .5) * 22); g.fillRect(0, j * ph, W, ph); for (let i = 0; i < 150; i++) { const y = (j + r()) * ph, x = r() * W, l = W * (.05 + r() * .25); g.strokeStyle = k(B, (r() - .55) * 70, .3); g.lineWidth = .6 + r() * 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (r() - .5) * 8, x + l, y); g.stroke(); } g.fillStyle = k(B, -70); g.fillRect(0, j * ph, W, 3); }
  }
  const COALS = (() => { const r = rng(23); return Array.from({ length: 150 }, () => { const a = r() * TAU, d = Math.pow(r(), .75); return { x: Math.cos(a) * d * .34, y: Math.sin(a) * d * .2, s: .012 + r() * .032, d, f: r() * 9, n: 5 + Math.floor(r() * 3), q: r() }; }).sort((a, b) => a.y - b.y); })();
  function coals(g, u, grey) { // a hot bed seen between dark lumps, each lump lit along the side that faces the heat
    const r = rng(29), k = tint(grey), HOT = [255, 128, 40], bed = g.createRadialGradient(0, 0, 0, 0, 0, u * .34);
    [[0, [255, 196, 96], 1], [.4, HOT, .95], [.75, [206, 52, 16], .7], [1, [90, 14, 6], 0]].forEach(([o, c, a]) => bed.addColorStop(o, k(c, grey ? 20 : 0, a * .999)));
    g.save(); g.scale(1, .6); g.fillStyle = bed; g.fillRect(-u * .4, -u * .4, u * .8, u * .8); g.restore();
    COALS.forEach((c) => {
      const heat = c01(1.1 - c.d), P = Array.from({ length: c.n }, (_, i) => { const a = i / c.n * TAU + c.f, q = c.s * (.62 + r() * .5) * u; return [c.x * u + Math.cos(a) * q, c.y * u + Math.sin(a) * q * .7]; });
      poly(g, P); g.fillStyle = G(12 + r() * 20); g.fill(); g.save(); g.clip();
      const ex = c.x * u - c.x * u * .06, ey = c.y * u + c.s * u * .5, e = g.createRadialGradient(ex, ey, 0, ex, ey, c.s * u); e.addColorStop(0, k(HOT, 0, .9 * heat + .05)); e.addColorStop(1, k([150, 30, 10], 0, 0)); g.fillStyle = e; g.fill();
      for (let i = 0; i < 3; i++) { g.strokeStyle = k([255, 170, 80], 0, heat * .6 * r()); g.lineWidth = u * .0016; line(g, [[c.x * u + (r() - .5) * c.s * u * 1.6, c.y * u + (r() - .5) * c.s * u], [c.x * u + (r() - .5) * c.s * u * 1.6, c.y * u + (r() - .5) * c.s * u]]); }
      g.fillStyle = G(150, .16); for (let i = 0; i < 6; i++) g.fillRect(c.x * u + (r() - .5) * c.s * u * 1.4, c.y * u - r() * c.s * u * .5, 1 + r() * 4, 1 + r() * 2);
      g.restore();
    });
  }

  // ---------- the places ----------
  // Every place gets (ctx, w, h, u, p, t, st) and draws the whole picture; frame() clips two of them at a join.
  function clouds(ctx, w, h, hz, shift, dark) { const q = Math.max(w * 1.5, hz * 2.1); ctx.drawImage(TEX.cloud, -((shift % 1) * .2 + .05) * q, -hz * .05, q, hz * 1.12); if (dark > 0) { ctx.fillStyle = G(6, dark); ctx.fillRect(0, 0, w, h); } }
  function rain(ctx, w, h, t, a) { if (a <= 0) return; const s = w < 700; flecks(ctx, w, h, { n: s ? 90 : 170, seed: 4, color: G(214), size: .8, fall: 2.1, drift: -.16, len: h * .035, t, alpha: a * .5 }); flecks(ctx, w, h, { n: s ? 26 : 60, seed: 9, color: G(236), size: 1.4, fall: 3, drift: -.26, len: h * .075, t, alpha: a * .42 }); }
  function smoke(ctx, x, y, rise, drift, size, n, t, a, seed, tex = TEX.smoke) { for (let i = 0; i < n; i++) { const k = (i / n + t * .022 + hash(i + seed)) % 1, s = size * (.35 + k * 1.5); ctx.globalAlpha = a * Math.min(1, k * 6) * (1 - k); ctx.drawImage(tex[i % 3], x + drift * Math.pow(k, 1.5) + Math.sin(i * 2.4 + t * .2) * size * .12 - s, y - rise * k - s, s * 2, s * 2); } ctx.globalAlpha = 1; }
  function cow(ctx, x, y, s, v, f) { ctx.fillStyle = ctx.strokeStyle = G(v); ctx.lineWidth = s * .11; ctx.lineCap = 'round'; const q = Math.sin(f * TAU) * s * .1; ctx.beginPath(); [[-.5, q], [-.38, -q], [.36, -q], [.48, q]].forEach(([o, d]) => { ctx.moveTo(x + o * s, y - s * .5); ctx.lineTo(x + o * s + d, y); }); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y - s * .68, s * .64, s * .27, 0, 0, TAU); ctx.ellipse(x + s * .78, y - s * .74, s * .2, s * .13, .5, 0, TAU); ctx.fill(); ctx.lineWidth = s * .05; ctx.beginPath(); ctx.arc(x + s * .74, y - s * .96, s * .13, .2, 2.6); ctx.stroke(); }
  function cart(ctx, x, y, s, f) {
    put(ctx, 'cart', f, 36, x + s * 1.9, y, s * .92); ctx.strokeStyle = G(22); ctx.lineWidth = s * .05; line(ctx, [[x + s * .7, y - s * .5], [x + s * 2.2, y - s * .62]]);
    ctx.fillStyle = G(46); poly(ctx, [[x - s, y - s * .5], [x + s * .85, y - s * .5], [x + s, y - s * .86], [x - s * 1.1, y - s * .86]]); ctx.fill(); ctx.fillStyle = G(96); ctx.beginPath(); ctx.ellipse(x - s * .05, y - s * .86, s * .92, s * .4, 0, Math.PI, 0); ctx.fill();
    [-.5, .45].forEach((o) => { const wx = x + o * s, wy = y - s * .33; ctx.lineWidth = s * .075; ctx.strokeStyle = G(14); ctx.beginPath(); ctx.arc(wx, wy, s * .33, 0, TAU); ctx.stroke(); ctx.lineWidth = s * .035; ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = f * 1.6 + i * Math.PI / 4; ctx.moveTo(wx - Math.cos(a) * s * .33, wy - Math.sin(a) * s * .33); ctx.lineTo(wx + Math.cos(a) * s * .33, wy + Math.sin(a) * s * .33); } ctx.stroke(); });
  }

  function plain(ctx, w, h, u, p, t, st) {
    const k = seg(p, 0, .17), hz = h * .47, cam = k * u * .85;
    clouds(ctx, w, h, hz, .1 + k * .3 + t * .001, .06);
    ridge(ctx, w, hz + 3, hz + 2, u * .055, 5, 3, G(136), cam / w * .06); ridge(ctx, w, hz + 3, hz + 3, u * .04, 9, 14, G(108), cam / w * .12);
    // the white cathedral the take is going to, far off on the right
    ctx.drawImage(st.sprite('far', () => { const c = make(500, 500), g = c.getContext('2d'); g.translate(250, 500); g.scale(470, 470); stoneChurch(g, 216); return c; }), w * .5 + u * .62 - cam * .5, hz + u * .012 - u * .27, u * .27, u * .27);
    fog(ctx, w, hz, u * .07, [206, 206, 206], .55);
    ctx.drawImage(st.layer('mud1', w + u * .9, h - hz, (g, W, H) => mud(g, W, 0, H, 5, 150, 40, 9)), -cam, hz, w + u * .9, h - hz);
    // the river: comes from the far left, bends under the church and leaves towards us
    const bank = [[-.9, .02], [-.35, .028], [.05, .045], [.34, .075], [.3, .12], [-.1, .17], [-.7, .235]], back = [[-1.6, .335], [-.2, .26], [.42, .19], [.66, .12], [.62, .075], [.3, .04], [-.1, .022], [-.9, .012]];
    const X = (x, y) => w * .54 + (x + .2) * u - cam * (.62 + y * 1.4), Y = (y) => hz + y * u;
    const rg = ctx.createLinearGradient(0, hz, 0, hz + u * .33); rg.addColorStop(0, G(226)); rg.addColorStop(1, G(146)); ctx.fillStyle = rg;
    ctx.beginPath(); ctx.moveTo(X(...bank[0]), Y(bank[0][1])); [bank, back].forEach((L) => L.forEach((a, i) => { const b = L[Math.min(L.length - 1, i + 1)]; ctx.quadraticCurveTo(X(...a), Y(a[1]), X((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), Y((a[1] + b[1]) / 2)); })); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip();
    const cx = X(.16, .03), cy = Y(.052), cs = u * .43, ch = st.sprite('wood', () => { const c = make(700, 700), g = c.getContext('2d'); g.translate(350, 690); g.scale(690, 690); woodChurch(g); return c; });
    ctx.globalAlpha = .42; ctx.save(); ctx.translate(cx, cy + u * .012); ctx.scale(1, -.62); ctx.drawImage(ch, -cs / 2, -cs, cs, cs); ctx.restore(); ctx.globalAlpha = 1;
    ctx.strokeStyle = G(250, .4); ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < 80; i++) { const y = Math.pow(hash(i), 1.2) * .32, x = ((hash(i + 40) * 2.4 + t * .012) % 2.4) - 1.4, l = (.02 + y * .2) * (1 + .4 * Math.sin(t * 1.3 + i)); ctx.moveTo(X(x, y), Y(y)); ctx.lineTo(X(x + l, y), Y(y)); } ctx.stroke(); ctx.restore();
    // the rise the church stands on
    ctx.fillStyle = G(92); ctx.beginPath(); ctx.moveTo(cx - u * .42, cy + u * .012); ctx.quadraticCurveTo(cx - u * .1, cy - u * .022, cx + u * .05, cy - u * .016); ctx.quadraticCurveTo(cx + u * .25, cy - u * .016, cx + u * .5, cy + u * .016); ctx.quadraticCurveTo(cx, cy + u * .03, cx - u * .42, cy + u * .012); ctx.fill();
    ctx.drawImage(ch, cx - cs / 2, cy - u * .012 - cs * .985, cs, cs);
    for (let i = 0; i < 9; i++) put(ctx, i % 4 ? 'stand' : 'monk', 0, 34, cx - u * (.2 - i * .043) + hash(i) * u * .02, cy + u * .002, u * .036, i % 2 ? 1 : -1);
    // the road: people, a cart, a few cattle, all going the way the camera goes
    const ry = Y(.255), road = (o) => w * .5 + o * u - cam * .72 + k * u * .16;
    for (let i = 0; i < 5; i++) cow(ctx, road(-1.05 + i * .11 + hash(i) * .04), ry - u * .03 + (i % 2) * u * .014, u * .05, 40 + i * 7, t * .5 + i * .3 + k * 5);
    const ph = t * .75 + k * 9;
    [-.52, -.44, -.39, -.31, -.02, .05, .1, .3, .37, .55, .62, .67, .86, .93].forEach((o, i) => put(ctx, ['monk', 'walk', 'carry', 'walk'][i % 4], ph + i * .37, 14 + (i * 13) % 40, road(o), ry + (hash(i) - .5) * u * .024, u * (.098 + hash(i + 7) * .014)));
    cart(ctx, road(-.2), ry + u * .01, u * .092, ph);
    // a wet foreground, a fence going by faster than the rest
    ctx.strokeStyle = G(18); ctx.lineCap = 'round'; const fy = h * .97;
    for (let i = 0; i < 9; i++) { const x = (i * .36 - .1) * u - cam * 1.75 + w * .1, y = fy + hash(i) * u * .02; ctx.lineWidth = u * .015; line(ctx, [[x, y + u * .08], [x + (hash(i + 3) - .5) * u * .05, y - u * .13]]); ctx.lineWidth = u * .008; line(ctx, [[x, y - u * .08], [x + u * .36, y - u * (.07 + hash(i + 5) * .03)]]); }
    rain(ctx, w, h, t, .5 + .5 * smooth(seg(p, 0, .05)));
  }

  function inside(ctx, w, h, u, p, t, st) {
    const k = seg(p, .125, .32), fy = h * (w < h ? .68 : .8), pan = u, cam = k * pan, W = w + pan;
    ctx.drawImage(st.layer('nave', W, h, (g, a, b) => nave(g, a, b, u, fy)), -cam, 0, W, h);
    // shafts of light from the high windows, moving with the clouds outside
    ctx.globalCompositeOperation = 'lighter';
    for (let b = -1; b < 5; b++) { const x = (b + .5) * u * .82 - cam, a = .13 + .035 * Math.sin(t * .3 + b); if (x < -u || x > w + u * .3) continue; const g = ctx.createLinearGradient(x, fy - u * .75, x + u * .42, fy); g.addColorStop(0, G(255, a * 1.7)); g.addColorStop(1, G(255, 0)); ctx.fillStyle = g; poly(ctx, [[x - u * .03, fy - u * .77], [x + u * .03, fy - u * .77], [x + u * .62, fy + u * .04], [x + u * .36, fy + u * .04]]); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
    const c2 = cam * 1.14, W2 = W + pan * .14; ctx.drawImage(st.layer('scaf', W2, h, (g, a) => scaffold(g, a, u, fy)), -c2, 0, W2, h);
    // painters and plasterers on the boards; buckets going up; a few people below
    for (let i = 0; i < 40; i++) { const col = i % 20; if (col % 7 === 5 || col % 7 === 4 || hash(i) < .3) continue; const l = Math.floor(hash(i + 9) * 3); if (l === 2 && col % 7 === 0) continue; const x = (col + .2 + hash(i + 5) * .55) * u * .205 - c2; if (x < -u * .1 || x > w + u * .1) continue; put(ctx, i % 5 === 2 ? 'stand' : 'paint', t * .28 + hash(i), 20 + hash(i + 2) * 34, x, fy - u * LEVELS[l], u * .098, hash(i + 3) > .5 ? 1 : -1); }
    ctx.strokeStyle = G(30); ctx.lineWidth = Math.max(1, u * .003); [1.12, 2.55].forEach((o, i) => { const x = o * u - c2, y = fy - u * (.12 + .5 * (.5 + .5 * Math.sin(t * .12 + i * 2 + k * 6))); line(ctx, [[x, fy - u * .78], [x, y]]); ctx.fillStyle = G(38); poly(ctx, [[x - u * .017, y], [x + u * .017, y], [x + u * .013, y + u * .032], [x - u * .013, y + u * .032]]); ctx.fill(); });
    [[.5, 'carry'], [.86, 'stand'], [.93, 'stand'], [1.34, 'walk'], [1.62, 'dig'], [1.98, 'monk'], [2.2, 'carry'], [2.5, 'walk']].forEach(([o, q], i) => { const moves = q === 'walk' || q === 'carry' || q === 'monk', x = o * u - c2 + (moves ? k * u * .2 : 0), y = fy + u * (.02 + hash(i) * .045); ctx.fillStyle = G(10, .3); ctx.beginPath(); ctx.ellipse(x + u * .03, y, u * .05, u * .006, 0, 0, TAU); ctx.fill(); put(ctx, q, t * (moves ? .6 : .3) + i * .3 + k * 5, 18 + i * 4, x, y, u * .118, i % 3 === 1 ? -1 : 1); });
    flecks(ctx, w, h, { n: 70, seed: 15, color: G(255), size: 1.6, fall: .012, drift: .014, t, alpha: .5 });
    // a pier close to the camera
    const px = w * .5 + u * 1.15 - cam * 2.3, pw = u * .17; if (px > -pw && px < w) { const g = ctx.createLinearGradient(px, 0, px + pw, 0); g.addColorStop(0, G(96)); g.addColorStop(.3, G(40)); g.addColorStop(1, G(12)); ctx.fillStyle = g; ctx.fillRect(px, 0, pw, h); }
  }

  function war(ctx, w, h, u, p, t, st) {
    const k = seg(p, .28, .46), hz = h * .46, cam = k * u * .7;
    clouds(ctx, w, h, hz, .5 + k * .25 + t * .0015, .42);
    ridge(ctx, w, hz + 3, hz, u * .05, 6, 40, G(78), cam / w * .06);
    const S0 = u * .95, cx = w * .52 - S0 * .36 - cam * .3, cy = hz + u * .035;
    [[.24, .3, 5], [.5, .52, 2], [.7, .36, 11], [.88, .24, 7]].forEach(([o, r, s], i) => smoke(ctx, cx + S0 * o, cy - u * .05, u * (.35 + r) * mix(.5, 1, seg(p, .27, .36)), u * .5, u * .13, 16, t + i * 3, mix(.6, 1, seg(p, .28, .36)), s, i % 2 ? TEX.smoke : TEX.soot));
    ctx.drawImage(st.sprite('city', () => { const c = make(1500, 640), g = c.getContext('2d'); g.translate(0, 600); g.scale(1500, 1500); city(g); return c; }), cx, cy - S0 * .4, S0, S0 * .4267);
    ctx.globalCompositeOperation = 'lighter'; [[.24, .045], [.5, .05], [.7, .06], [.86, .035]].forEach(([o, r], i) => { ctx.globalAlpha = .5 + .28 * Math.sin(t * 7 + i * 2) * Math.sin(t * 3.1 + i); const q = u * r * 1.4; ctx.drawImage(TEX.spark, cx + S0 * o - q, cy - u * .075 - q, q * 2, q * 2); }); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // pale ground and a frozen river under the city
    ctx.drawImage(st.layer('mud3', w + u * .8, h - hz, (g, W, H) => mud(g, W, 0, H, 21, 118, 26, 8)), -cam, hz + u * .03, w + u * .8, h - hz);
    const rg = ctx.createLinearGradient(0, hz + u * .05, 0, hz + u * .12); rg.addColorStop(0, G(190)); rg.addColorStop(1, G(120)); ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(0, hz + u * .07); for (let i = 0; i <= 24; i++) ctx.lineTo(w * i / 24, hz + u * (.062 + .012 * noise1(i * .5 + cam / u))); for (let i = 24; i >= 0; i--) ctx.lineTo(w * i / 24, hz + u * (.092 + .016 * noise1(i * .4 + 8 + cam / u))); ctx.fill();
    // people leaving, against the riders
    for (let i = 0; i < 26; i++) put(ctx, i % 3 ? 'carry' : 'rush', t * .9 + hash(i + 3) + k * 9, 16 + hash(i + 8) * 26, w * .5 + (hash(i) * 2 - .5) * u - cam * .8 - k * u * .18, hz + u * (.13 + hash(i + 11) * .03), u * .052, -1);
    // the ridge in front, with the riders on it: a long column, always more of them
    const top = (x) => hz + u * (.285 - .075 * noise1((x + cam * 1.1) / u * 1.7 + 4) - .02 * noise1((x + cam * 1.1) / u * 6));
    const run = u * (-1.75 + k * 2.5);
    for (let i = 0; i < 64; i++) { const x = w * .3 + run + (31 - i) * u * .078 + hash(i) * u * .05; if (x < -u * .15 || x > w + u * .15) continue; put(ctx, i % 3 ? 'lance' : 'ride', t * 1.5 + hash(i + 5) + k * 14, 8 + hash(i + 2) * 20, x, top(x) + u * (.008 + hash(i + 9) * .012), u * .068); }
    ctx.fillStyle = G(17); ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, top(x) + u * .006); ctx.lineTo(w, h); ctx.fill();
    ctx.strokeStyle = G(62, .8); ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < 420; i++) { const wx = ((hash(i) * (w + u) - cam * 1.1) % (w + u) + w + u) % (w + u), y = top(wx) + Math.pow(hash(i + 50), 1.4) * h * .4, l = u * (.012 + (y - hz) / h * .07); ctx.moveTo(wx, y); ctx.lineTo(wx + l * (.35 + .12 * Math.sin(t * 1.6 + i)), y - l); } ctx.stroke();
    // a few of them close, going past the camera
    [[-.85, .27], [-1.25, .24], [-1.5, .29]].forEach(([o, s], i) => put(ctx, i === 1 ? 'ride' : 'lance', t * 1.3 + i * .33 + k * 11, 0, w * .5 + o * u + seg(p, .3, .44) * u * 3.2, h * .74 + u * (.1 - i * .012), u * s * .8));
    flecks(ctx, w, h, { n: 130, seed: 6, color: G(216), size: 2, fall: .05, drift: .05, t, alpha: .8 }); // ash
  }

  function bell(ctx, w, h, u, p, t, st) {
    const phone = w < h, day1 = 1 - smooth(seg(p, .52, .575)), day2 = smooth(seg(p, .662, .7)), day = Math.max(day1, day2), night = 1 - day;
    const [z, ox, oy] = keyv(phone ? [[.4, .9, .5, .5], [.5, 1, .5, .5], [.6, .66, .5, .5], [.655, .72, .5, .5], [.71, .5, .5, .5], [.755, .56, .5, .51], [.83, .84, .5, .53]] : [[.4, 1, .72, .56], [.5, 1.08, .57, .55], [.6, 1.06, .53, .56], [.655, 1.16, .53, .57], [.71, .78, .53, .55], [.75, .84, .53, .57], [.782, 1.08, .55, .64], [.83, 1.14, .55, .65]], p, true);
    const U = u * z;
    // the stroke: a very small shake that dies as the scroll goes on
    const hit = p >= STRIKE ? Math.exp(-(p - STRIKE) * 130) : 0, sx = Math.sin((p - STRIKE) * 2600) * hit * u * .004;
    const PX = w * ox + sx, PY = h * oy + sx * .6, hz = PY - U * .2;
    clouds(ctx, w, h, Math.max(hz + U * .05, 20), .25 + seg(p, .42, .84) * .5 + t * .0012, .12 * day1);
    // the plain and the river below the hill
    const pg = ctx.createLinearGradient(0, hz, 0, hz + U * .14); pg.addColorStop(0, G(168)); pg.addColorStop(1, G(112)); ctx.fillStyle = pg; ctx.fillRect(0, hz, w, h - hz);
    ridge(ctx, w, hz + 2, hz + 1, U * .03, 7, 22, G(128));
    ctx.fillStyle = G(224); ctx.beginPath(); ctx.moveTo(0, hz + U * .022); ctx.bezierCurveTo(w * .3, hz + U * .004, w * .5, hz + U * .06, w, hz + U * .018); ctx.lineTo(w, hz + U * .042); ctx.bezierCurveTo(w * .55, hz + U * .1, w * .28, hz + U * .028, 0, hz + U * .07); ctx.fill();
    fog(ctx, w, hz, U * .06, [214, 214, 214], .5 * day);
    if (PY + U * .9 < h) { ctx.fillStyle = G(38); ctx.fillRect(0, PY + U * .9, w, h); } // on a phone the picture is taller than the painted hill
    if (night > .01) { ctx.fillStyle = G(3, night * .93); ctx.fillRect(0, 0, w, h); }
    ctx.save(); ctx.translate(PX, PY); ctx.scale(U, U);
    ctx.drawImage(st.layer('hill', u * 3.2, u * 1.15, (g, W) => { g.scale(W / 3.2, W / 3.2); g.translate(1.6, .22); hill(g); }), -1.6, -.22, 3.2, 1.15);
    if (night > .01) { ctx.fillStyle = G(2, night * .9); ctx.beginPath(); ctx.moveTo(-2, 1.2); for (let x = -2; x <= 2; x += .05) ctx.lineTo(x, crest(x) + .02); ctx.lineTo(2, 1.2); ctx.fill(); }
    const fr = [.56, .578].map((a) => smooth(seg(p, a, a + .036))), hot = seg(p, .552, .6) * (1 - seg(p, .662, .69)), fl = 1 + .06 * Math.sin(t * 9) * Math.sin(t * 5.3);
    if (hot > 0) { // light lying on the wet ground
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hot * .7 * fl; ctx.drawImage(TEX.spark, -1.3, -.28, 2.6, .8); FURN.forEach(([x, y, s], i) => { ctx.globalAlpha = hot * (.35 + fr[i] * .5) * fl; ctx.drawImage(TEX.spark, x - s * 3, -.12, s * 6, .42); }); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    // the town along the crest: it only comes for the raising
    const tw = seg(p, .685, .71); if (tw > 0) { ctx.globalAlpha = tw; CREW.town.forEach((m, i) => put(ctx, i % 9 === 4 ? 'monk' : 'stand', 0, m.v, m.x, m.y, .038 * m.h, m.x > 0 ? -1 : 1)); ctx.globalAlpha = 1; }
    // furnaces, built while the pit is dug
    const built = seg(p, .47, .53), HF = 700 / 320;
    FURN.forEach(([x, y, s], i) => { const q = c01(built * 1.3 - i * .3), H = s * HF; if (q <= 0) return; ctx.save(); ctx.beginPath(); ctx.rect(x - .2, .035 - (H + .01) * q, .4, 1); ctx.clip(); [[false, 1], [true, night]].forEach(([dark, a]) => { if (a <= 0) return; ctx.globalAlpha = a; ctx.drawImage(st.sprite(`furnace${dark}`, () => furnaceSprite(dark)), x - s / 2, y - s, s, H); }); ctx.restore(); });
    // the pit's inside: diggers, then the mould, later the bell. Everything in it is cut off by the near rim.
    const rise = smooth(seg(p, .695, .752)), swap = seg(p, .672, .69);
    const inPit = (draw) => { ctx.save(); ctx.beginPath(); ctx.rect(-2, -2, 4, 2); ctx.ellipse(0, 0, PIT.rx, PIT.ry, 0, 0, Math.PI); ctx.clip(); draw(); ctx.restore(); };
    const up = smooth(seg(p, .5, .545)); // the mould is built up from below
    inPit(() => {
      if (night > .02 && swap < 1) { ctx.globalAlpha = night * (1 - swap); ctx.fillStyle = G(0, .8); ctx.beginPath(); ctx.ellipse(0, 0, PIT.rx, PIT.ry, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = G(190, .35 + hot * .4); ctx.lineWidth = .005; ctx.beginPath(); ctx.ellipse(0, .002, PIT.rx, PIT.ry, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      if (up < 1) for (let i = 0; i < 16; i++) { const a = hash(i) * 2 - 1; ctx.globalAlpha = 1 - up; put(ctx, i % 3 ? 'dig' : 'carry', t * .5 + hash(i + 4), 40 + hash(i) * 30, a * .27, .03 + hash(i + 8) * .07, .062, a > 0 ? -1 : 1); }
      ctx.globalAlpha = 1;
      if (up > 0 && swap < 1) { const mw = .34, mh = mw * 600 / 560; ctx.globalAlpha = 1 - swap; ctx.drawImage(st.sprite('mould', mouldSprite), -mw / 2, HEAD[1] + (1 - up) * .3, mw, mh); if (night > .02) { ctx.globalAlpha = night * .55 * (1 - swap); ctx.translate(0, HEAD[1] + mh * .9 + (1 - up) * .3); bellShape(ctx, .315, .285); ctx.fillStyle = G(0); ctx.fill(); } }
    });
    // the pour
    if (p > .52 && swap < 1) {
      ctx.lineCap = ctx.lineJoin = 'round'; ctx.globalAlpha = seg(p, .53, .555) * (1 - swap);
      RUNS.forEach((R) => { ctx.strokeStyle = G(mix(24, 70, day)); ctx.lineWidth = .017; line(ctx, R); ctx.lineWidth = .005; [1, 2, 3].forEach((i) => line(ctx, [R[i], [R[i][0], [.0, 0, .07, .05][i]]])); });
      const cool = 1 - seg(p, .652, .68), fill = smooth(seg(p, .59, .625)) * cool;
      ctx.globalCompositeOperation = 'lighter';
      RUNS.forEach((R, i) => { const [x, y, s] = FURN[i], g = fr[i] * cool, q = s * (.9 + g * 1.1) * fl; ctx.globalAlpha = hot * (.5 + .5 * g); ctx.drawImage(TEX.spark, x - q, y - s * .08 - q, q * 2, q * 2); if (g <= 0) return; const P = along(R, fr[i]); ctx.strokeStyle = G(255); [[.06, .05], [.03, .13], [.015, .4], [.0075, 1]].forEach(([wd, a]) => { ctx.globalAlpha = a * cool; ctx.lineWidth = wd * fl; line(ctx, P); }); });
      if (fill > 0) { ctx.globalAlpha = fill * .95; const q = .42 * fl; ctx.drawImage(TEX.spark, -q, HEAD[1] - q, q * 2, q * 2); ctx.fillStyle = G(255); ctx.beginPath(); ctx.ellipse(0, HEAD[1], .024, .008, 0, 0, TAU); ctx.fill(); }
      // sparks jump where the metal runs
      ctx.fillStyle = G(255); for (let i = 0; i < 150; i++) { const f = i % 3, src = f === 2 ? HEAD : FURN[f], a = f === 2 ? fill : fr[f] * cool; if (a <= 0) continue; const k = (hash(i) + t * (.35 + hash(i + 3) * .4)) % 1, vx = (hash(i + 6) - .5) * .34, s = .0034 * (1.2 - k); ctx.globalAlpha = a * (1 - k); ctx.fillRect(src[0] + vx * k, src[1] - .01 - k * (.1 + hash(i + 9) * .3) + k * k * .2, s, s); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    if (hot > 0) {
      FURN.forEach(([x, y, s], i) => smoke(ctx, x, y - s * .92, .5, .22, .085, 10, t + i * 5, .34 * hot, i * 7));
      // founders, dark against the metal
      ctx.globalAlpha = hot; CREW.night.forEach((m, i) => { const q = p * 90 + i * 2; put(ctx, m.run ? 'rush' : i % 2 ? 'dig' : 'stand', t * (m.run ? 1.1 : .4) + m.f + p * 60, m.v, m.x + (m.run ? Math.sin(q) * .06 : 0), m.y, sizeAt(m.y), m.run ? (Math.cos(q) > 0 ? 1 : -1) : m.x > m.F[0] ? -1 : 1); }); ctx.globalAlpha = 1;
    }
    // diggers, and people carrying the earth away
    const work = 1 - seg(p, .548, .575); if (work > 0) { ctx.globalAlpha = work; CREW.dig.concat(CREW.carry.map((m) => { const q = (m.o + (p - .43) * 2.4 + 1) % 1; return { x: m.s * mix(.46, 1.7, q), y: m.y, pose: m.f > .4 ? 'carry' : 'walk', d: m.s, f: m.f + p * 60, v: m.v }; })).sort((a, b) => a.y - b.y).forEach((m) => put(ctx, m.pose, t * .55 + m.f, m.v, m.x, m.y, sizeAt(m.y), m.d)); ctx.globalAlpha = 1; }

    // the frame over the pit, the ropes, the town on them, and the bell coming up out of the ground
    const frame = seg(p, .675, .698), BEAM = -.475, beamX = .31;
    if (frame > 0) {
      ctx.globalAlpha = frame; ctx.lineCap = 'butt';
      const beam = (a, b, wd, v) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / n * wd * .28, ny = (b[0] - a[0]) / n * wd * .28; ctx.strokeStyle = G(v); ctx.lineWidth = wd; line(ctx, [a, b]); ctx.strokeStyle = G(v + 52, .75); ctx.lineWidth = wd * .24; line(ctx, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]]); };
      [-1, 1].forEach((s) => { beam([s * .4, -.09], [s * beamX, BEAM], .02, 38); beam([s * .47, .1], [s * beamX, BEAM - .01], .027, 48); beam([s * .43, -.03], [s * .345, -.2], .013, 40); beam([s * .345, -.3], [s * .2, BEAM + .005], .014, 40); beam([s * .385, -.16], [s * .335, -.24], .012, 40); });
      beam([-.39, BEAM], [.39, BEAM], .034, 52); beam([-.36, BEAM - .032], [.36, BEAM - .032], .02, 44);
      const lift = mix(.16, -.155, rise), haul = rise * .12, sway = Math.sin(p * 160) * .004 * rise * (1 - seg(p, .755, .775));
      // the clapper starts to swing and touches at STRIKE
      const go = seg(p, .752, STRIKE), swing = p < STRIKE ? Math.sin(go * TAU * 3.25) * go * .5 : .5 * Math.exp(-(p - STRIKE) * 60) * Math.cos((p - STRIKE) * 420);
      ctx.strokeStyle = G(70); ctx.lineWidth = .0042; [-.055, -.02, .02, .055].forEach((x) => line(ctx, [[x, BEAM], [x * .7 + sway, lift - .255]]));
      inPit(() => {
        const bw = .315, k = bw / 560, a = [sway, lift - .19], e = [a[0] + Math.sin(swing) * .225, a[1] + Math.cos(swing) * .225];
        ctx.drawImage(st.sprite('bell', bellSprite), sway - bw / 2, lift - 560 * k, bw, 640 * k);
        if (rise > .7) { ctx.beginPath(); ctx.rect(-1, lift + .003, 2, 1); ctx.clip(); ctx.strokeStyle = G(82); ctx.lineWidth = .011; line(ctx, [a, e]); [[0, .027, 104], [-.008, .009, 200]].forEach(([o, r, v]) => { ctx.fillStyle = G(v); ctx.beginPath(); ctx.arc(e[0] + o, e[1] + o, r, 0, TAU); ctx.fill(); }); }
      });
      ctx.lineCap = 'round';
      const slack = seg(p, .752, .775), half = w / U;
      CREW.ropes.forEach((R, j) => {
        const hy = R.y - sizeAt(R.y) * .62, x0 = R.s * (R.x0 + haul), far = R.s * (R.x0 + haul + 1.02 * (1 + (j % 7) * .1));
        ctx.strokeStyle = G(R.y < .05 ? 84 : 46); ctx.lineWidth = .0024 + Math.max(0, R.y) * .006; ctx.beginPath(); ctx.moveTo(R.s * beamX, BEAM); ctx.quadraticCurveTo(mix(R.s * beamX, x0, .55), mix(BEAM, hy, .5) + .02 + slack * .1, x0, hy + slack * .02); ctx.lineTo(far, hy + slack * .03); ctx.stroke();
      });
      for (let j = 0; j < 7; j++) [0, 7].forEach((o) => { const R = CREW.ropes[j + o]; R.men.forEach((m, i) => { const x = R.s * (R.x0 + haul + .02 + m.o); if (Math.abs(x) > half) return; put(ctx, slack > .5 && i % 3 ? 'stand' : 'pull', t * .4 + m.f * .3 + rise * 9, m.v, x, R.y + (m.f - .5) * .01, sizeAt(R.y) * (.94 + m.f * .12), -R.s); }); });
      for (const m of CREW.near) put(ctx, 'stand', 0, m.v, m.x * 1.1, m.y, .17 * m.h, m.x > 0 ? -1 : 1);
      // the first stroke puts up every bird on the hill
      const fly = seg(p, STRIKE, .83); if (fly > 0) { ctx.strokeStyle = G(24); ctx.lineWidth = .0032; ctx.beginPath(); for (let i = 0; i < 70; i++) { const k = c01(fly * 1.5 - hash(i + 2) * .3); if (k <= 0) continue; const s = .008 + hash(i + 7) * .008, f = Math.sin(t * 9 + i * 1.7) * s * .7, x = (hash(i) - .5) * 1.5 + k * (hash(i + 4) * .7 - .1), y = -.16 - k * (.12 + hash(i + 5) * .5); ctx.moveTo(x - s, y - f); ctx.quadraticCurveTo(x - s * .4, y - s * .3, x, y); ctx.quadraticCurveTo(x + s * .4, y - s * .3, x + s, y - f); } ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // morning mist, which also covers the change from mould to bell
    const mist = Math.max(0, 1 - Math.abs(p - .681) / .026); if (mist > 0) for (let i = 0; i < 9; i++) { ctx.globalAlpha = mist * .6; const s = u * (.35 + hash(i) * .3); ctx.drawImage(TEX.smoke[i % 3], w * hash(i + 4) - s + Math.sin(t * .15 + i) * 12, PY - s * .9 + (hash(i + 2) - .5) * u * .3, s * 2, s * 1.2); } ctx.globalAlpha = 1;
    rain(ctx, w, h, t, day1 * .95 + day2 * .35 * (1 - seg(p, .74, .78)));
  }

  // The table: starts as embers in wet earth, in grey, and ends on the finished panel, in full colour.
  function colour(ctx, w, h, u, p, t, st) {
    const phone = w < h, cx = w * (phone ? .5 : .57), cy = h * (phone ? .4 : .47);
    const turn = smooth(seg(p, .85, .883)), wood = smooth(seg(p, .868, .893)), PH = phone ? w * 1.14 : h * .87, PW = PH * .8, px = u * (phone ? 1.55 : 1.22); // px: the panel's middle, right of the embers
    const O = [px - PW / 2, -PH / 2], at = (fx, fy) => [O[0] + PW * fx, O[1] + PH * fy];
    const [camx, camy, z] = keyv([[.8, 0, 0, 1.25], [.86, 0, 0, 1.12], [.905, u * .05, 0, .98], [.93, ...at(.2, .15), 2.3], [.945, ...at(.27, .3), 2.3], [.958, ...at(.45, .52), 2.35], [.968, ...at(.62, .45), 2.1], [.988, px, 0, 1], [1.05, px, 0, 1.02]], p, true);
    ctx.fillStyle = '#070707'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-camx, -camy);
    // wet ground and coals, grey first; the colour version of the same coals is laid over them
    if (wood < 1) {
      const S1 = u * 1.7, E = (grey) => st.layer(grey ? 'emG' : 'emC', S1, S1, (g, W) => { g.translate(W / 2, W / 2); if (grey) { const r = rng(3); for (let i = 0; i < 2600; i++) { const a = r() * TAU, d = Math.sqrt(r()) * W * .5; g.fillStyle = G(20 + r() * 40, Math.max(0, .5 * (1 - d / W * 1.9))); g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 2 + r() * 11, 1 + r() * 5, r(), 0, TAU); g.fill(); } } coals(g, u, grey); });
      ctx.globalAlpha = 1 - wood; ctx.drawImage(E(true), -S1 / 2, -S1 / 2, S1, S1); ctx.globalAlpha = turn * (1 - wood); ctx.drawImage(E(false), -S1 / 2, -S1 / 2, S1, S1);
      ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const c = COALS[i * 6], a = (.3 + .3 * Math.sin(t * (1.1 + c.q) + c.f)) * (1 - c.d * .6) * (1 - wood), s = u * .13; [[TEX.spark, (1 - turn) * .42], [TEX.warm, turn]].forEach(([im, k]) => { if (k <= 0) return; ctx.globalAlpha = a * k; ctx.drawImage(im, c.x * u - s, c.y * u - s * .7, s * 2, s * 1.4); }); } ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    if (wood > 0) {
      const TW = u * 4.4, TH = Math.max(h, u) * 1.3, warm = smooth(seg(p, .885, .925)), T = (grey) => st.layer(grey ? 'tabG' : 'tabC', TW, TH, (g, a, b) => boards(g, a, b, grey), .6);
      ctx.globalAlpha = wood; if (warm < 1) ctx.drawImage(T(true), -u * 1.2, -TH / 2, TW, TH); ctx.globalAlpha = wood * warm; if (warm > 0) ctx.drawImage(T(false), -u * 1.2, -TH / 2, TW, TH);
      {
        BOWLS.forEach((b, i) => { const s = b.r * 1.22 * u, k = smooth(seg(p, b.when, b.when + .017)); [[true, 1], [false, k]].forEach(([grey, a]) => { if (a <= 0) return; ctx.globalAlpha = wood * a; ctx.drawImage(st.sprite(`bowl${i}${grey}`, () => bowlSprite(b.col, grey, i + 3)), b.x * u - s, b.y * u - s, s * 2, s * 2); }); });
        ctx.globalAlpha = wood; // the grinding stone goes round in the red
        const a = p * 170 + t * .5, mx = Math.cos(a) * u * .055, my = Math.sin(a) * u * .055, R = u * .046; ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(mx + R * .4, my + R * .5, R * 1.1, 0, TAU); ctx.fill(); const sg = ctx.createRadialGradient(mx - R * .4, my - R * .4, R * .1, mx, my, R * 1.1); sg.addColorStop(0, G(206)); sg.addColorStop(1, G(72)); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(mx, my, R, 0, TAU); ctx.fill();
        // two brushes laid between the bowls
        ctx.lineCap = 'round'; [[.16, -.33, .22, -.2], [-.13, .3, .14, .33]].forEach(([x0, y0, x1, y1]) => { const e = (k, d = 0) => [mix(x1, x0, k) * u + d, mix(y1, y0, k) * u + d]; [['rgba(0,0,0,.4)', .012, 0, 1, 5], [G(142), .01, 0, 1, 0], [G(34), .015, .06, -.13, 0]].forEach(([c, wd, a0, a1, d]) => { ctx.strokeStyle = c; ctx.lineWidth = u * wd; line(ctx, [e(a0, d), e(a1, d)]); }); });
      }
      if (p > .895) {
        ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.fillRect(O[0] + u * .012, O[1] + u * .016, PW + u * .012, PH + u * .014);
        ctx.drawImage(st.sprite('panel', panel), O[0], O[1], PW, PH);
        // gilding: red clay where the leaf has not been laid yet, then one square after another
        const lay = seg(p, .912, .945) * 16, s = PW * .075;
        if (lay < 16) for (let i = 0; i < 16; i++) {
          const X = O[0] + PW * .055 + (i % 4) * s, Y = O[1] + PH * .044 + Math.floor(i / 4) * s, k = c01(lay - i); if (k >= 1) continue;
          ctx.globalAlpha = 1; ctx.fillStyle = (i + (i >> 2)) % 2 ? '#7c3222' : '#84382a'; ctx.fillRect(X, Y, s + .4, s + .4); if (k <= 0) continue;
          const lift = (1 - smooth(k)) * s * 1.1, q = Math.sin(t * 5) * s * .05 * (1 - k); ctx.globalAlpha = Math.min(1, k * 4); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(X + lift * .3, Y + lift * .4, s, s); const lg = ctx.createLinearGradient(X, Y - lift, X + s, Y + s - lift); lg.addColorStop(0, '#e6bd62'); lg.addColorStop(.45, '#fff0b4'); lg.addColorStop(1, '#bd8836'); ctx.fillStyle = lg; poly(ctx, [[X + q, Y - lift], [X + s + q, Y - lift + q], [X + s - q, Y + s - lift], [X, Y + s - lift + q]]); ctx.fill();
        }
        // a lamp moving slowly over the gold
        const lx = px + PW * (.1 + .3 * Math.sin(t * .16 + p * 40)), q = PH * .5; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .2 + .025 * Math.sin(t * 2.1) * Math.sin(t * 1.3); ctx.save(); ctx.beginPath(); ctx.rect(O[0], O[1], PW, PH); ctx.clip(); ctx.drawImage(TEX.warm, lx - q, -PH * .22 - q, q * 2, q * 2); ctx.restore(); ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.restore(); ctx.globalAlpha = 1;
    const v = ctx.createRadialGradient(cx, cy, Math.min(w, h) * .4, cx, cy, Math.max(w, h) * .78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.8)'); ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
  }

  // ---------- the joins ----------
  // Two walls of the cathedral, then the burnt timber wall of a town. [from, to, painter]
  const WALLS = [
    [.122, .168, (g, W, h, u) => { blocks(g, W, h, u * .07, 198, 3); for (let i = 0; i < 6; i++) { const x = W * (i + .5) / 6, r = W / 14, y = h * .42; [[0, 92, .02], [-3, 238, .011]].forEach(([o, v, wd]) => { g.strokeStyle = G(v); g.lineWidth = u * wd; g.beginPath(); g.moveTo(x - r + o, y + u * .2); g.lineTo(x - r + o, y); g.arc(x + o, y, r, Math.PI, 0); g.lineTo(x + r + o, y + u * .2); g.stroke(); }); } shade(g, W, h, [[0, G(255, .12)], [.6, G(40, .1)], [.93, G(10, .62)], [1, G(0, .94)]]); }],
    [.272, .318, (g, W, h, u) => { blocks(g, W, h, u * .07, 104, 7); shade(g, W, h, [[0, G(0, .92)], [.1, G(0, .72)], [.75, G(0, .5)], [.95, G(0, .1)], [1, G(255, .2)]]); }],
    [.417, .463, (g, W, h, u) => {
      const r = rng(44), n = Math.ceil(W / (u * .085)), lw = W / n; g.fillStyle = G(3); g.fillRect(0, 0, W, h);
      for (let i = 0; i < n; i++) {
        const x = i * lw, e = (y, o) => (noise1(y / u * 5 + i * 7 + o) - .5) * lw * .28, l = g.createLinearGradient(x, 0, x + lw, 0); l.addColorStop(0, G(74)); l.addColorStop(.22, G(52)); l.addColorStop(1, G(9)); g.fillStyle = l;
        g.beginPath(); for (let y = 0; y <= h + 20; y += 20) g.lineTo(x + lw * .05 + e(y, 0), y); for (let y = h + 20; y >= 0; y -= 20) g.lineTo(x + lw * .95 + e(y, 3), y); g.fill();
        for (let k = 0; k < 130; k++) { const y = r() * h, q = x + lw * (.1 + r() * .75), d = h * (.01 + r() * .07); g.strokeStyle = G(r() * 104, .34); g.lineWidth = .6 + r() * 2; g.beginPath(); g.moveTo(q, y); g.quadraticCurveTo(q + (r() - .5) * lw * .16, y + d / 2, q + (r() - .5) * lw * .08, y + d); g.stroke(); }
        for (let k = 0; k < 3; k++) { const y = r() * h, q = x + lw * (.3 + r() * .4); [[.15, 8], [.1, 60], [.05, 10]].forEach(([m, v]) => { g.fillStyle = G(v); g.beginPath(); g.ellipse(q, y, lw * m, lw * m * 1.7, 0, 0, TAU); g.fill(); }); }
      }
      [.22, .74].forEach((q) => { g.fillStyle = G(34); g.fillRect(0, h * q, W, u * .05); g.fillStyle = G(88, .6); g.fillRect(0, h * q, W, u * .007); g.fillStyle = G(0, .7); g.fillRect(0, h * q + u * .05, W, u * .02); });
    }],
  ];
  const PLACES = [plain, inside, war, bell];

  SCENES.rublev = {
    len: 1000,
    rest: .616,
    init(el, st) {
      st.k = kit(el, {
        label: 'One long take in black and white: travellers on a river plain in the rain, painters on scaffolding in a white cathedral, riders and a burning city, then a town casting and raising a great bell. At the end embers turn to colour, become bowls of pigment and gold leaf, and the picture rests on an old painted panel of three winged figures at a table.',
        kicker: 'Andrei Rublev · one take · black and white, then colour',
        beats: [
          [.008, .118, 'Russia, 1400. The film follows a monk who paints icons across twenty-three years. It is in black and white.'],
          [.158, .272, 'Andrei Rublev was a real painter. He worked in the cathedrals of Moscow and Vladimir. Little else about his life is known.'],
          [.306, .416, '1408. In the film, horsemen sack the city of Vladimir. After it the painter stops painting, and stops speaking.'],
          [.456, .552, '1423. The last chapter is the casting of a bell. A town digs the pit.'],
          [.565, .66, 'It opens the furnaces at night.'],
          [.69, .764, 'It hauls the bell up.'],
          [STRIKE, .82, 'It rings.'],
          [.862, .945, 'Then the film turns to colour, to show what he painted.'],
          [.972, 1.1, 'The camera comes to rest on the Trinity.'],
        ],
      });
      textures();
      // Cached pictures: a layer belongs to a screen size and is repainted when that changes; a sprite is made once.
      const layers = {}, sprites = {};
      st.layer = (key, w, h, paint, res = 1) => { const id = `${w | 0}x${h | 0}x${st.dpr}`; if (!layers[key] || layers[key].id !== id) { const d = st.dpr * res, c = make(w * d, h * d), g = c.getContext('2d'); g.scale(d, d); paint(g, w, h); c.id = id; layers[key] = c; } return layers[key]; };
      st.sprite = (key, build) => (sprites[key] ||= build());
    },
    frame(p, t, el, st) {
      const { w, h, dpr } = st.k.size(), { ctx } = st.k, u = Math.min(h, w * 1.15);
      st.dpr = dpr;
      const run = (fn) => { ctx.save(); fn(ctx, w, h, u, p, t, st); ctx.restore(); };
      const wall = WALLS.findIndex(([a, b]) => p >= a && p < b);
      if (wall >= 0) {
        const [a, b, paint] = WALLS[wall], ww = Math.max(w * .55, u * .6), x = mix(w, -ww, seg(p, a, b));
        [[wall, 0, x], [wall + 1, x + ww, w]].forEach(([i, x0, x1]) => { if (x1 <= x0) return; ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, x1 - x0, h); ctx.clip(); run(PLACES[i]); ctx.restore(); });
        ctx.drawImage(st.layer(`wall${wall}`, ww, h, (g, W, H) => paint(g, W, H, u)), x, 0, ww, h);
      } else if (p < .815) run(PLACES[WALLS.filter(([, b]) => p >= b).length]);
      else {
        // the last join: down from the bell, through the mud, to the embers
        const D = h * 1.25, d = smooth(seg(p, .815, .855)) * D, y = D - d;
        if (d < D) { ctx.save(); ctx.translate(0, -d); run(bell); const g = ctx.createLinearGradient(0, h * .72, 0, h); g.addColorStop(0, G(7, 0)); g.addColorStop(1, G(7)); ctx.fillStyle = g; ctx.globalAlpha = smooth(seg(p, .815, .83)); ctx.fillRect(0, h * .72, w, h * .28); ctx.globalAlpha = 1; ctx.fillStyle = G(7); ctx.fillRect(0, h, w, h * .25 + 1); ctx.restore(); }
        if (y < h) { ctx.save(); ctx.beginPath(); ctx.rect(0, y, w, h); ctx.clip(); ctx.translate(0, y); run(colour); ctx.restore(); }
      }
      // film grain, a new patch twelve times a second
      st.pat ||= ctx.createPattern(TEX.grain, 'repeat'); const n = Math.floor(t * 12);
      ctx.save(); ctx.globalAlpha = .055; ctx.fillStyle = st.pat; ctx.translate(-hash(n) * 256, -hash(n + 9) * 256); ctx.fillRect(0, 0, w + 256, h + 256); ctx.restore();

      const crackle = () => { if (Sound.live()) for (let i = 0; i < 12; i++) Sound.burst(Sound.master, 'bandpass', 500 + 700 * Math.random(), 1.2, .05, .02 + Math.random() * .03, Sound.ctx.currentTime + i * .16 + Math.random() * .12); };
      if (cross(st, 'pour', p, .575)) crackle();
      if (cross(st, 'ember', p, .85)) crackle();
      if (cross(st, 'bell', p, STRIKE) && Sound.live()) [[98, 7, .2], [49, 5, .07], [196, 4, .06], [294, 2.6, .025]].forEach(([f, d, g]) => Sound.blip(Sound.master, f, f, d, g));
      st.k.beat(p);
    },
  };

  // Wind over a wide plain, and steady rain further off.
  Sound.beds.rublev = function () {
    return this.bed(1, (k) => {
      const [, wind, level] = k.noise('lowpass', 300, .4, .085);
      k.lfo(wind.frequency, .06, 100); k.lfo(level.gain, .043, .03);
      k.noise('bandpass', 1500, .5, .011);
    });
  };
}
