// Tarkovsky Life: the seven film titles. Each chapter opens on its title, drawn on a canvas with a treatment taken
// from the form of that film: black water for Ivan's Childhood, stone turning to gold for Andrei Rublev, weightless
// letters for Solaris, a title seen first in a mirror, brown turning green for Stalker, one candle for Nostalghia,
// fire and then blossom for The Sacrifice.
// A title is an ordinary scene (see core.js): the story is a pure function of the scroll progress p, and time only
// moves what moves by itself. The real <h2> stays in the page, for screen readers and for reduced motion.
'use strict';
{
  const FACE = "'Cormorant Garamond', 'Cormorant', Georgia, 'Times New Roman', serif";

  // weight: 300 for the airy titles, 500 where a texture (bark, gold, fire) needs strokes wide enough to show it.
  const setup = (el, st, weight = 300) => {
    st.weight = weight;
    document.fonts.load(`${weight} 40px ${FACE}`).catch(() => {}); // a canvas does not ask for a typeface by itself
    st.cv = el.querySelector('.cv'); st.ctx = st.cv.getContext('2d');
    st.words = el.querySelector('.op-title').textContent.trim().toUpperCase().split(/\s+/);
  };
  const begin = (st) => {
    fit(st.cv);
    const dpr = st.cv.width / Math.max(1, st.cv.clientWidth), w = st.cv.clientWidth, h = st.cv.clientHeight;
    st.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    st.ctx.globalAlpha = 1;
    return { ctx: st.ctx, w, h, dpr };
  };
  const font = (g, size, weight) => { g.font = `${weight} ${size}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; };

  // Lays the title out as single letters that fit the screen: one line where it fits, one word per line on a
  // narrow screen. Positions are in CSS pixels: x is a letter's centre, y its baseline. Kept until the screen
  // size changes or the typeface finishes loading.
  const layout = (st, w, h) => {
    const ready = document.fonts.check(`${st.weight} 40px ${FACE}`);
    const key = `${w}|${h}|${ready}`;
    if (st.lay && st.lay.key === key) return st.lay;
    const g = st.ctx, TRACK = .1;
    const lines = w < 700 && st.words.length > 1 ? st.words : [st.words.join(' ')];
    g.font = `${st.weight} 100px ${FACE}`;
    const meas = lines.map((ln) => [...ln].map((ch) => g.measureText(ch).width / 100));
    const widthOf = (m) => m.reduce((a, v) => a + v, 0) + TRACK * (m.length - 1);
    const room = w < 700 ? .78 : .84; // on a phone the page's side label runs down the right edge
    const size = Math.min((w * room) / Math.max(...meas.map(widthOf)), (h * .3) / lines.length, 250);
    const cap = size * .63, lh = size * .98, letters = [];
    lines.forEach((ln, li) => {
      const m = meas[li];
      let x = (w - widthOf(m) * size) / 2;
      const y = h * .5 + cap / 2 + (li - (lines.length - 1) / 2) * lh;
      [...ln].forEach((ch, ci) => { const cw = m[ci] * size; if (ch !== ' ') letters.push({ ch, x: x + cw / 2, y, w: cw }); x += cw + TRACK * size; });
    });
    letters.forEach((L, i) => { L.i = i; });
    const xs = letters.flatMap((L) => [L.x - L.w / 2, L.x + L.w / 2]);
    st.lay = { key, size, cap, letters, left: Math.min(...xs), right: Math.max(...xs), top: letters[0].y - cap, bottom: letters[letters.length - 1].y };
    return st.lay;
  };

  // A picture of the whole title, painted by `paint` and then cut to the shapes of the letters: for bark, stone
  // and gold. Made once per layout and kept.
  const layer = (st, name, lay, w, h, dpr, paint) => {
    st.layers ||= {};
    const have = st.layers[name];
    if (have && have.key === lay.key) return have.cv;
    const cv = (have && have.cv) || document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    font(g, lay.size, st.weight); g.fillStyle = '#fff';
    lay.letters.forEach((L) => g.fillText(L.ch, L.x, L.y));
    g.globalCompositeOperation = 'source-atop';
    paint(g, lay, w, h);
    st.layers[name] = { key: lay.key, cv };
    return cv;
  };

  // A large soft light, stretched from a small ready-made picture: a radial gradient this size, made afresh on
  // every frame, was the most expensive thing in these scenes.
  const lights = {};
  const halo = (ctx, x, y, r, col, a) => {
    const key = col.join(',');
    lights[key] ||= sprite([[0, rgba(col, 1)], [.45, rgba(col, .32)], [1, rgba(col, 0)]]);
    if (a <= 0) return;
    const was = ctx.globalAlpha;
    ctx.globalAlpha = was * Math.min(1, a); ctx.drawImage(lights[key], x - r, y - r, r * 2, r * 2); ctx.globalAlpha = was;
  };

  // Draws a picture made by layer(): only the band that holds the letters, not the whole screen.
  const put = (ctx, im, lay, w, h) => {
    const K = im.width / w, x = Math.max(0, lay.left - lay.size * .3), y = Math.max(0, lay.top - lay.size * .4);
    const bw = Math.min(w - x, lay.right - lay.left + lay.size * .6), bh = Math.min(h - y, lay.bottom - lay.top + lay.size * .8);
    ctx.drawImage(im, x * K, y * K, bw * K, bh * K, x, y, bw, bh);
  };

  // Every title comes out of its ground at the start of the scroll and goes back into it at the end.
  const vis = (p) => Math.min(smooth(seg(p, .02, .18)), 1 - smooth(seg(p, .86, .98)));
  const veil = (ctx, w, h, p, rgb) => { const a = 1 - vis(p); if (a > 0) { ctx.globalAlpha = 1; ctx.fillStyle = `rgba(${rgb},${a.toFixed(3)})`; ctx.fillRect(0, 0, w, h); } };

  // ---------- Ivan's Childhood: black water ----------
  // The film is black and white: dark, wet nights at the front, and bright dreams. The title stands in a flooded
  // wood at night, written in birch bark, and it is only seen while a signal flare hangs over it.
  {
    const trunks = (() => { const r = rng(31); return Array.from({ length: 11 }, () => ({ x: r(), wd: .004 + r() * .007, d: r() })); })();
    const bark = (g, lay, w, h) => {
      g.fillStyle = '#f3f3ef'; g.fillRect(0, 0, w, h);
      const r = rng(8), s = lay.size;
      g.fillStyle = 'rgba(14,14,14,.9)';
      for (let i = 0; i < 700; i++) { // the short dark dashes of birch bark
        const x = lay.left + r() * (lay.right - lay.left), y = lay.top - s * .1 + r() * (lay.bottom - lay.top + s * .2);
        g.fillRect(x, y, s * (.02 + r() * .1), s * (.006 + r() * .014));
      }
    };
    SCENES['t-ivan'] = {
      len: 260, rest: .4, init: (el, st) => setup(el, st, 500),
      frame(p, t, el, st) {
        const { ctx, w, h, dpr } = begin(st), lay = layout(st, w, h), s = lay.size;
        const lit = smooth(seg(p, .08, .36)) * (1 - smooth(seg(p, .58, .9))); // how brightly the flare lights the wood
        const wy = lay.bottom + lay.cap * .22; // the water line
        ctx.fillStyle = '#080808'; ctx.fillRect(0, 0, w, h);
        // the flare climbs, hangs and sinks
        const fx = w * mix(.68, .8, p), fy = mix(wy, h * .13, smooth(seg(p, .04, .36))) + smooth(seg(p, .56, .94)) * (wy - h * .13) * .9;
        halo(ctx, fx, fy, h * .6, [255, 255, 255], .22 * lit);
        // drowned trunks behind the title, and their reflections
        trunks.forEach((k) => {
          const x = k.x * w, wd = Math.max(1.5, k.wd * w), v = Math.round(16 + lit * (30 + k.d * 40));
          ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, 0, wd, wy);
          ctx.fillStyle = `rgba(${v},${v},${v},.35)`;
          for (let y = 0; y < h - wy; y += 10) ctx.fillRect(x + Math.sin(y * .07 + t * 1.4 + k.x * 20) * (1 + y * .03), wy + y, wd, 8);
        });
        fog(ctx, w, wy - s * .1, h * .1, [190, 190, 190], .05 + .1 * lit);
        // the title, in birch bark
        const im = layer(st, 'bark', lay, w, h, dpr, bark), a = .07 + .93 * lit, K = im.height / h;
        ctx.globalAlpha = a; put(ctx, im, lay, w, h);
        // its reflection: the same picture upside down, cut into strips that the ripples push sideways
        const depth = lay.bottom - lay.top + s * .3, rx = Math.max(0, lay.left - s * .3), rw = Math.min(w - rx, lay.right - lay.left + s * .6); // only the strip of picture that holds letters
        for (let y = 0; y < depth; y += 4) {
          const k = y / depth;
          ctx.globalAlpha = a * .6 * (1 - k * .8);
          ctx.drawImage(im, rx * K, Math.max(0, (wy - y - 4) * K), rw * K, 4 * K, rx + Math.sin(y * .1 + t * 1.7) * (1.5 + k * s * .07), wy + y * .85, rw, 4);
        }
        ctx.globalAlpha = 1;
        // the flare itself, and its streak on the water
        glow(ctx, fx, fy, s * .5, [255, 255, 255], .9 * c01(lit * 2 + .1));
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fx, fy, Math.max(1.5, s * .012), 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${(.22 * lit).toFixed(3)})`;
        for (let y = 0; y < h - wy; y += 3) ctx.fillRect(fx + Math.sin(y * .13 + t * 2) * (2 + y * .04) - 1.5, wy + y, 3, 2);
        ctx.fillStyle = `rgba(255,255,255,${(.08 + .22 * lit).toFixed(3)})`; ctx.fillRect(0, wy, w, 1);
        veil(ctx, w, h, p, '8,8,8');
      },
    };
  }

  // ---------- Andrei Rublev: stone, then gold ----------
  // The film is black and white until its last minutes, and then it shows the icons in colour. The title starts
  // as grey stone; gold leaf is laid over it from the left, cracked like an old panel, and a nimbus is drawn.
  {
    const stone = (g, lay, w, h) => {
      g.fillStyle = '#8f8c86'; g.fillRect(0, 0, w, h);
      const r = rng(4);
      for (let i = 0; i < 1100; i++) {
        g.fillStyle = r() > .5 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.14)';
        g.fillRect(lay.left + r() * (lay.right - lay.left), lay.top - 10 + r() * (lay.bottom - lay.top + 20), 2 + r() * 3, 1 + r() * 2);
      }
    };
    const gold = (g, lay, w, h) => {
      const gr = g.createLinearGradient(0, lay.top, 0, lay.bottom);
      gr.addColorStop(0, '#f6e3a1'); gr.addColorStop(.45, '#d8a73f'); gr.addColorStop(1, '#8c5c18');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const r = rng(12), s = lay.size, span = lay.right - lay.left, tall = lay.bottom - lay.top;
      g.strokeStyle = 'rgba(90,55,10,.35)'; g.lineWidth = 1; // the leaf is laid in squares: faint seams
      for (let x = lay.left; x < lay.right; x += s * .42) { g.beginPath(); g.moveTo(x + r() * 4, lay.top - s); g.lineTo(x + r() * 4, lay.bottom + s); g.stroke(); }
      g.strokeStyle = 'rgba(40,22,6,.55)'; g.lineWidth = .8; // cracks
      for (let i = 0; i < 80; i++) {
        let x = lay.left + r() * span, y = lay.top + r() * tall;
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (r() - .5) * s * .12; y += (r() - .3) * s * .1; g.lineTo(x, y); }
        g.stroke();
      }
      for (let i = 0; i < 180; i++) { g.fillStyle = `rgba(255,246,205,${(.2 + r() * .5).toFixed(2)})`; g.fillRect(lay.left + r() * span, lay.top + r() * tall, 1.5, 1.5); }
    };
    SCENES['t-rublev'] = {
      len: 260, rest: .75, init: (el, st) => setup(el, st, 500),
      frame(p, t, el, st) {
        const { ctx, w, h, dpr } = begin(st), lay = layout(st, w, h), s = lay.size;
        ctx.fillStyle = '#0f0d0a'; ctx.fillRect(0, 0, w, h);
        const k = smooth(seg(p, .22, .68)), edge = mix(lay.left - s * .2, lay.right + s * .2, k); // how far the gold has come
        const cy = (lay.top + lay.bottom) / 2, R = Math.min(w * .44, h * .4, (lay.right - lay.left) * .62);
        ctx.lineWidth = Math.max(1, s * .012);
        ctx.strokeStyle = 'rgba(140,136,128,.2)'; ctx.beginPath(); ctx.arc(w / 2, cy, R, 0, TAU); ctx.stroke();
        ctx.strokeStyle = 'rgba(226,171,78,.85)'; ctx.beginPath(); ctx.arc(w / 2, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * smooth(seg(p, .3, .78))); ctx.stroke();
        halo(ctx, w / 2, cy, R * 1.5, [226, 171, 78], .1 * k);
        put(ctx, layer(st, 'stone', lay, w, h, dpr, stone), lay, w, h);
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, edge, h); ctx.clip();
        put(ctx, layer(st, 'gold', lay, w, h, dpr, gold), lay, w, h);
        ctx.restore();
        if (k > 0 && k < 1) glow(ctx, edge, cy, s * .7, [255, 236, 170], .3); // the bright edge where the leaf is going down
        veil(ctx, w, h, p, '15,13,10');
      },
    };
  }

  // ---------- Solaris: nothing has weight ----------
  // The letters arrive adrift, each turning slowly, settle into a line, and drift apart again. The O is the planet.
  {
    const planet = (ctx, r, t) => {
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#f0d58a'); g.addColorStop(.55, '#b9a06a'); g.addColorStop(1, '#5d5a78');
      ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) { // the slow bands of an ocean
        ctx.strokeStyle = i % 2 ? 'rgba(88,74,128,.5)' : 'rgba(250,236,180,.45)'; ctx.lineWidth = r * (.12 + (i % 3) * .05);
        ctx.beginPath();
        for (let k = 0; k <= 12; k++) { const u = k / 12, px = -r + u * r * 2, py = -r + (i + .5) / 6 * r * 2 + Math.sin(u * 5 + i * 1.7 + t * .25) * r * .16; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
        ctx.stroke();
      }
      const sh = ctx.createRadialGradient(-r * .35, -r * .35, r * .2, 0, 0, r * 1.05);
      sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(4,8,14,.7)');
      ctx.fillStyle = sh; ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
      ctx.strokeStyle = 'rgba(226,234,236,.5)'; ctx.lineWidth = Math.max(1, r * .04); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    };
    SCENES['t-solaris'] = {
      len: 260, rest: .6,
      init(el, st) { setup(el, st); const r = rng(17); st.drift = Array.from({ length: 24 }, () => ({ x: (r() - .5) * 1.5, y: (r() - .5) * 2.2, a: (r() - .5) * 2.2, ph: r() * TAU })); },
      frame(p, t, el, st) {
        const { ctx, w, h } = begin(st), lay = layout(st, w, h), s = lay.size;
        sky(ctx, w, h, [[0, '#050b12'], [.7, '#0a1826'], [1, '#12202c']]);
        flecks(ctx, w, h, { n: 90, seed: 3, color: '#cfd8e2', size: 1.1, alpha: .8 });
        const loose = 1 - smooth(seg(p, .06, .46)) + smooth(seg(p, .76, 1)); // 1 adrift, 0 in line
        font(ctx, s, st.weight);
        lay.letters.forEach((L) => {
          const d = st.drift[L.i % st.drift.length];
          const x = L.x + d.x * s * loose + Math.sin(t * .45 + d.ph) * s * .03 * (.4 + loose);
          const y = L.y + d.y * s * loose + Math.cos(t * .37 + d.ph) * s * .04 * (.4 + loose);
          ctx.save(); ctx.translate(x, y - lay.cap / 2); ctx.rotate(d.a * loose + Math.sin(t * .3 + d.ph) * .03);
          if (L.ch === 'O') planet(ctx, lay.cap * .54, t);
          else { ctx.fillStyle = '#e2eaec'; ctx.fillText(L.ch, 0, lay.cap / 2); }
          ctx.restore();
        });
        veil(ctx, w, h, p, '5,11,18');
      },
    };
  }

  // ---------- Mirror: read in the glass first ----------
  // The title is first seen backwards, in a framed glass with breath on it. Then the glass turns, and it reads true.
  SCENES['t-mirror'] = {
    len: 260, rest: .7, init: (el, st) => setup(el, st, 400),
    frame(p, t, el, st) {
      const { ctx, w, h } = begin(st), lay = layout(st, w, h), s = lay.size;
      ctx.fillStyle = '#12160d'; ctx.fillRect(0, 0, w, h);
      const cy = (lay.top + lay.bottom) / 2, gw = Math.min(w * .94, lay.right - lay.left + s * 1.1), gh = lay.bottom - lay.top + s * .95;
      const gx = (w - gw) / 2, gy = cy - gh / 2;
      const glass = () => { ctx.save(); ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip(); };
      const gl = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
      gl.addColorStop(0, 'rgba(200,214,190,.11)'); gl.addColorStop(.5, 'rgba(200,214,190,.03)'); gl.addColorStop(1, 'rgba(200,214,190,.09)');
      ctx.fillStyle = gl; ctx.fillRect(gx, gy, gw, gh);
      // the title: sx is -1 while it is read in the mirror and 1 when it reads true
      const sx = Math.cos(Math.PI * (1 - smooth(seg(p, .22, .58)))), back = c01((1 - sx) / 2);
      glass();
      font(ctx, s, st.weight);
      ctx.translate(w / 2, 0); ctx.scale(Math.abs(sx) < .002 ? .002 : sx, 1); ctx.translate(-w / 2, 0);
      ctx.globalAlpha = mix(1, .72, back);
      ctx.fillStyle = rgba(mixc([236, 232, 214], [150, 170, 146], back));
      lay.letters.forEach((L) => ctx.fillText(L.ch, L.x, L.y));
      ctx.restore(); ctx.globalAlpha = 1;
      // a band of daylight crossing the glass, and breath on it that clears
      glass();
      const bx = gx + gw * mix(-.3, 1.25, seg(p, .1, .9)), bw = gw * .1, lean = gh * .45;
      const band = ctx.createLinearGradient(bx - bw, 0, bx + bw, 0);
      band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(.5, 'rgba(255,255,255,.11)'); band.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = band; poly(ctx, [[bx - bw, gy], [bx + bw, gy], [bx + bw - lean, gy + gh], [bx - bw - lean, gy + gh]]); ctx.fill();
      const mist = 1 - smooth(seg(p, .04, .36));
      if (mist > 0) halo(ctx, w / 2 + Math.sin(t * .3) * s * .1, cy, gw * .55, [225, 232, 222], .55 * mist);
      ctx.restore();
      // the frame
      ctx.strokeStyle = '#7a5a2e'; ctx.lineWidth = Math.max(3, s * .04); ctx.strokeRect(gx, gy, gw, gh);
      ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1; ctx.strokeRect(gx + ctx.lineWidth, gy + 1, gw - 2, gh - 2);
      veil(ctx, w, h, p, '18,22,13');
    },
  };

  // ---------- Stalker: brown, then green, and never straight ----------
  // Outside the Zone the film is one brown; inside it is green. The letters come in crooked and brown, straighten,
  // and then the green arrives from the left and grass grows up through them.
  SCENES['t-stalker'] = {
    len: 260, rest: .8,
    init(el, st) { setup(el, st, 500); const r = rng(23); st.blades = Array.from({ length: 460 }, () => ({ u: r(), l: .5 + r(), k: r(), ph: r() * TAU })); },
    frame(p, t, el, st) {
      const { ctx, w, h } = begin(st), lay = layout(st, w, h), s = lay.size;
      const wave = smooth(seg(p, .24, .7)), front = mix(lay.left - s * 1.6, lay.right + s * 1.6, wave);
      const green = (x) => smooth(c01((front - x) / (s * 1.4))); // 0 still brown, 1 green, at this place
      ctx.fillStyle = rgba(mixc([38, 30, 18], [17, 24, 13], c01(wave * 1.15))); ctx.fillRect(0, 0, w, h);
      const crooked = 1 - smooth(seg(p, .03, .32));
      font(ctx, s, st.weight);
      lay.letters.forEach((L) => {
        ctx.fillStyle = rgba(mixc([198, 170, 122], [158, 184, 104], green(L.x)));
        ctx.fillText(L.ch, L.x + Math.sin(L.i * 1.9) * s * .35 * crooked, L.y + (L.i % 2 ? 1 : -1) * s * .22 * crooked);
      });
      // grass, wherever the green has arrived: two strokes, a dark one and a light one
      const base = lay.bottom + s * .05, x0 = Math.min(lay.left - s, w * .03), x1 = Math.max(lay.right + s, w * .97);
      ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, s * .012);
      [['rgba(74,100,46,.95)', (b) => b.k <= .5], ['rgba(146,174,92,.9)', (b) => b.k > .5]].forEach(([col, pick]) => {
        ctx.strokeStyle = col; ctx.beginPath();
        st.blades.forEach((b) => {
          if (!pick(b)) return;
          const x = x0 + b.u * (x1 - x0), g = green(x);
          if (g <= 0) return;
          const len = s * (.07 + .2 * b.l) * g, bend = .12 + Math.sin(t * 1.1 + b.ph) * .16;
          ctx.moveTo(x, base + s * .02); ctx.quadraticCurveTo(x + bend * len * .3, base - len * .6, x + bend * len, base - len);
        });
        ctx.stroke();
      });
      const rain = seg(p, .56, .7) * (1 - seg(p, .84, .94));
      if (rain > 0) flecks(ctx, w, h, { n: 130, seed: 6, color: 'rgba(200,210,190,.4)', size: 1, fall: 2.4, drift: -.15, len: h * .03, t, alpha: rain });
      veil(ctx, w, h, p, '38,30,18');
    },
  };

  // ---------- Nostalghia: one candle ----------
  // The title is almost dark. A candle is carried under it from left to right and lights the letters it passes.
  // A little past half way the flame goes out, the dark comes back, and the candle starts again from the left.
  // The second time it arrives.
  SCENES['t-candle'] = {
    len: 280, rest: .88, init: (el, st) => setup(el, st, 400),
    frame(p, t, el, st) {
      const { ctx, w, h } = begin(st), lay = layout(st, w, h), s = lay.size;
      ctx.fillStyle = '#0f1518'; ctx.fillRect(0, 0, w, h);
      fog(ctx, w, h * .5 + Math.sin(t * .1) * 10, h * .3, [120, 140, 150], .07);
      const x0 = Math.max(s * .3, lay.left - s * .5), x1 = Math.min(w - s * .3, lay.right + s * .5), mid = mix(x0, x1, .56);
      const fy = lay.bottom + lay.cap * .55, stick = s * .16;
      const out = p >= .46 && p < .54; // the flame is out, and the candle is carried back
      const cx = p < .46 ? mix(x0, mid, smooth(seg(p, .12, .46))) : out ? mix(mid, x0, smooth(seg(p, .46, .54))) : mix(x0, x1, smooth(seg(p, .54, .84)));
      const strength = p < .12 ? seg(p, .06, .12) : p < .46 ? 1 - smooth(seg(p, .425, .46)) : out ? 0 : smooth(seg(p, .54, .57));
      const flick = strength * (.86 + .14 * Math.sin(t * 11) * Math.sin(t * 7.3));
      const keep = (p < .46 ? .4 : .92) * strength; // the light that stays on the letters already passed
      font(ctx, s, st.weight);
      lay.letters.forEach((L) => {
        const near = Math.exp(-(((L.x - cx) / (s * .9)) ** 2)) * flick, passed = smooth(c01((cx - L.x) / (s * .3)));
        ctx.fillStyle = rgba(mixc([44, 54, 61], [246, 222, 168], Math.max(near, passed * keep)));
        ctx.fillText(L.ch, L.x, L.y);
      });
      // the floor it is carried over, and the ledge it is set down on
      ctx.fillStyle = 'rgba(120,140,150,.22)'; ctx.fillRect(x0 - s * .3, fy + stick, x1 - x0 + s * .6, 1);
      ctx.fillStyle = 'rgba(160,176,182,.5)'; ctx.fillRect(x1 - s * .14, fy + stick - 2, s * .28, 2);
      // the candle
      ctx.fillStyle = '#d6cfbd'; ctx.fillRect(cx - Math.max(2, s * .014), fy, Math.max(4, s * .028), stick);
      if (flick > 0) {
        const fh = s * .15 * (.8 + .2 * flick);
        halo(ctx, cx, fy - fh * .5, s * 1.6, [240, 190, 110], .3 * flick);
        halo(ctx, cx, fy + stick + s * .06, s * .9, [240, 190, 110], .1 * flick); // its light on the wet floor
        const lean = Math.sin(t * 3.1) * fh * .12;
        ctx.fillStyle = `rgba(240,150,50,${(.9 * c01(flick * 1.4)).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(cx - fh * .22, fy); ctx.quadraticCurveTo(cx - fh * .3, fy - fh * .5, cx + lean, fy - fh); ctx.quadraticCurveTo(cx + fh * .3, fy - fh * .5, cx + fh * .22, fy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(255,236,170,${(.95 * c01(flick * 1.4)).toFixed(3)})`;
        ctx.beginPath(); ctx.ellipse(cx + lean * .3, fy - fh * .36, fh * .1, fh * .3, 0, 0, TAU); ctx.fill();
      } else { // a thread of smoke where it went out
        const u = seg(p, .46, .54);
        ctx.strokeStyle = `rgba(170,180,186,${(.4 * (1 - u)).toFixed(3)})`; ctx.lineWidth = 1.2; ctx.beginPath();
        for (let k = 0; k <= 10; k++) { const v = k / 10, px = cx + Math.sin(v * 5 + t * 1.5) * s * .04 * v, py = fy - v * s * .5; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
        ctx.stroke();
      }
      veil(ctx, w, h, p, '15,21,24');
    },
  };

  // ---------- The Sacrifice: fire, then blossom ----------
  // On the pale ground of a northern shore the title burns from left to right, letter by letter, and is left as
  // charcoal. Then a bare branch under it comes into blossom, as the dead tree does in the legend the film opens with.
  {
    const SMOKE = sprite([[0, 'rgba(58,54,50,.55)'], [.55, 'rgba(58,54,50,.2)'], [1, 'rgba(58,54,50,0)']]);
    SCENES['t-tree'] = {
      len: 280, rest: .8,
      init(el, st) {
        setup(el, st, 500);
        const r = rng(41);
        st.tongues = Array.from({ length: 120 }, () => ({ u: r() - .5, hgt: .5 + r() * .9, ph: r() * TAU, sp: 5 + r() * 6 }));
        st.buds = Array.from({ length: 64 }, () => ({ u: .02 + r() * .96, up: r(), sz: .7 + r() * .7, side: r() > .25 ? -1 : 1 }));
      },
      frame(p, t, el, st) {
        const { ctx, w, h } = begin(st), lay = layout(st, w, h), s = lay.size, span = lay.right - lay.left;
        ctx.fillStyle = '#e7e5df'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(120,132,140,.2)'; ctx.fillRect(0, lay.bottom + s * .7, w, 1); // the sea, far off
        const front = mix(-.45, 1.95, smooth(seg(p, .14, .6))), WIDE = .42; // the fire front, in title widths
        const burnOf = (L) => (front - (L.x - lay.left) / span) / WIDE; // below 0 untouched, 0 to 1 burning, above 1 burnt
        const heatOf = (b) => (b > 0 && b < 1 ? Math.sin(b * Math.PI) : 0);
        // smoke, behind the letters: it rises and leans with the wind off the sea
        lay.letters.forEach((L) => {
          const b = burnOf(L);
          if (b <= 0 || b > 2) return;
          const a = Math.sin(c01(b / 2) * Math.PI);
          for (let k = 0; k < 5; k++) {
            const u = (t * .1 + k / 5 + L.i * .17) % 1, r = s * (.28 + u * .75);
            ctx.globalAlpha = a * (1 - u) * .8;
            ctx.drawImage(SMOKE, L.x + u * s * 1.1 - r, L.y - lay.cap * .9 - u * s * 1.9 - r, r * 2, r * 2);
          }
        });
        ctx.globalAlpha = 1;
        // the light of the fire on the pale ground
        lay.letters.forEach((L) => { const heat = heatOf(burnOf(L)); if (heat) halo(ctx, L.x, L.y - lay.cap * .5, s * 1.5, [244, 150, 60], .2 * heat); });
        font(ctx, s, st.weight);
        lay.letters.forEach((L) => {
          const b = burnOf(L), heat = heatOf(b);
          ctx.fillStyle = b <= 0 ? '#1b1c1d' : b < 1 ? rgba(mixc([150, 52, 20], [252, 196, 86], heat)) : rgba(mixc([70, 34, 22], [58, 56, 54], c01((b - 1) * 2)));
          ctx.fillText(L.ch, L.x, L.y);
          if (!heat) return;
          for (let k = 0; k < 8; k++) { // tongues of flame standing on the letter
            const f = st.tongues[(L.i * 8 + k) % st.tongues.length];
            const x = L.x + f.u * L.w * 1.1, base = L.y - lay.cap * (.05 + (k % 3) * .25), hg = s * f.hgt * heat * (.72 + .28 * Math.sin(t * f.sp + f.ph)), wd = s * .075, tip = x + Math.sin(t * 3 + f.ph) * wd + hg * .12;
            ctx.fillStyle = 'rgba(232,98,30,.6)';
            ctx.beginPath(); ctx.moveTo(x - wd, base); ctx.quadraticCurveTo(x - wd * .8, base - hg * .5, tip, base - hg); ctx.quadraticCurveTo(x + wd * .8, base - hg * .5, x + wd, base); ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(254,214,112,.75)';
            ctx.beginPath(); ctx.moveTo(x - wd * .5, base); ctx.quadraticCurveTo(x - wd * .35, base - hg * .3, x * .6 + tip * .4, base - hg * .6); ctx.quadraticCurveTo(x + wd * .35, base - hg * .3, x + wd * .5, base); ctx.closePath(); ctx.fill();
          }
          for (let k = 0; k < 5; k++) { // sparks carried up
            const f = st.tongues[(L.i * 5 + k * 7) % st.tongues.length], u = (t * .35 + f.ph) % 1;
            ctx.fillStyle = `rgba(255,190,90,${(heat * (1 - u)).toFixed(3)})`;
            ctx.fillRect(L.x + f.u * L.w + u * s * .5 + Math.sin(u * 9 + f.ph) * s * .05, L.y - lay.cap - u * s * 1.4, 2, 2);
          }
        });
        // the branch under the charred title, and its blossom
        const grown = smooth(seg(p, .56, .72)), bloom = seg(p, .6, .84);
        if (grown > 0) {
          const bx0 = lay.left - s * .2, bw = span + s * .4, by = lay.bottom + s * .46;
          const at = (u) => [bx0 + u * bw, by + Math.sin(u * 7) * s * .03 - u * s * .07];
          ctx.strokeStyle = '#3f352c'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.6, s * .022);
          ctx.beginPath();
          for (let k = 0; k <= 60; k++) { const [x, y] = at(k / 60 * grown); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
          ctx.stroke();
          st.buds.forEach((b) => {
            if (b.u > grown) return;
            const [x, y] = at(b.u), tl = s * (.08 + .17 * b.up) * smooth(c01((grown - b.u) * 5)), tx = x + tl * .5, ty = y + b.side * tl;
            ctx.lineWidth = Math.max(1, s * .011); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + tl * .1, y + b.side * tl * .6, tx, ty); ctx.stroke();
            const r = s * .05 * b.sz * smooth(c01((bloom - b.u * .6) * 3.5));
            if (r <= .4) return;
            ctx.fillStyle = '#f6d3da';
            for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + b.up * 3; ctx.beginPath(); ctx.arc(tx + Math.cos(a) * r * .85, ty + Math.sin(a) * r * .85, r * .72, 0, TAU); ctx.fill(); }
            ctx.fillStyle = '#c4707f'; ctx.beginPath(); ctx.arc(tx, ty, r * .36, 0, TAU); ctx.fill();
          });
        }
        veil(ctx, w, h, p, '231,229,223');
      },
    };
  }
}
