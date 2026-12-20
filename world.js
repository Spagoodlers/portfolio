// The desk backdrop: a slow, wobbly, Earthbound-style pattern drawn at a small size and scaled up.
// Decorative only. It sits behind everything, takes no input and stops when the tab is hidden or a window is open.
(() => {
  'use strict';
  const cv = document.getElementById('world');
  const ctx = cv && cv.getContext && cv.getContext('2d', { alpha: false });
  if (!ctx) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const PX = 3; // one backdrop pixel is 3 screen pixels
  const TILE = 128; // pattern tile size, a power of two so it wraps cheaply
  const MASK = TILE - 1;
  const TAU = Math.PI * 2;
  const HEX = ['#ffb4d2', '#ffcfa6', '#fff0a8', '#c9f0b4', '#a8ead9', '#a9d3ff', '#c9bbff', '#efb6ff'];
  const BANDS = HEX.length;
  const pal = new Uint32Array(BANDS);
  const SOFT = 0.2; // mix a little white into every colour so the backdrop stays easy on the eyes
  HEX.forEach((h, i) => {
    const n = parseInt(h.slice(1), 16);
    const mix = (c) => Math.round(c + (255 - c) * SOFT);
    pal[i] = ((255 << 24) | (mix(n & 255) << 16) | (mix((n >> 8) & 255) << 8) | mix(n >> 16)) >>> 0; // little-endian ABGR
  });

  // Wavy diagonal bands. Every term repeats across the tile, so it wraps with no seam.
  const tile = new Uint8Array(TILE * TILE);
  for (let v = 0; v < TILE; v++) {
    const wx = 6 * Math.sin(TAU * 2 * v / TILE) + 3 * Math.sin(TAU * 5 * v / TILE + 1);
    for (let u = 0; u < TILE; u++) {
      const wy = 6 * Math.sin(TAU * 2 * u / TILE + 2) + 3 * Math.sin(TAU * 3 * u / TILE);
      tile[v * TILE + u] = (((Math.floor((u + wx + v + wy) / 16)) % BANDS) + BANDS) % BANDS;
    }
  }

  let W = 0, H = 0, img = null, px = null, now = 0;
  function size() {
    W = Math.ceil(innerWidth / PX); H = Math.ceil(innerHeight / PX);
    cv.width = W; cv.height = H;
    img = ctx.createImageData(W, H);
    px = new Uint32Array(img.data.buffer);
  }
  // Each row slides sideways a little differently, which is what gives it the wobble.
  function draw(t) {
    const pan = t * 4;
    let o = 0;
    for (let y = 0; y < H; y++) {
      const sx = Math.floor(pan + 9 * Math.sin(y * 0.052 + t * 0.6) + 4 * Math.sin(y * 0.13 - t * 0.4));
      const sy = Math.floor(pan * 0.6 + y + 6 * Math.sin(y * 0.031 + t * 0.5));
      const row = (sy & MASK) * TILE;
      for (let x = 0; x < W; x++) px[o++] = pal[tile[row + ((x + sx) & MASK)]];
    }
    ctx.putImageData(img, 0, 0);
  }

  const FRAME = 1000 / 24;
  let raf = 0, last = 0;
  const t0 = performance.now();
  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (ts - last < FRAME || document.querySelector('dialog[open]')) return;
    last = ts;
    now = (ts - t0) / 1000;
    draw(now);
  }
  const start = () => { if (!raf && !reduce.matches && !document.hidden) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  size();
  draw(reduce.matches ? 14 : 0);
  start();
  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { size(); draw(reduce.matches ? 14 : now); }, 150);
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  if (reduce.addEventListener) reduce.addEventListener('change', () => { stop(); size(); draw(reduce.matches ? 14 : now); start(); });
})();
