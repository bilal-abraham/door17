// Shared by every page: the speckled black background and the favicon.
// Variants can be picked with ?bg=… and ?fav=… (see lab.html).
(() => {
  const q = new URLSearchParams(location.search);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- favicon ---------- */
  // Bodoni-style 17, drawn by hand on a 32 grid so it stays crisp at 16px.
  const BODONI =
    "M12.8 7V24H9.6V9.5L6.9 10.7 6.6 10.1 11.7 7Z" + // 1: stem + flag
    "M7 24H15.4V25.1H7Z" +                            // 1: foot
    "M17.2 7H26.4V8.3Q21.9 15.2 21.7 25.1H18.7Q19.4 16.4 24.6 8.3H18.2V10H17.2Z"; // 7
  const tile = (bg, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${bg}"/>${body}</svg>`;
  // scale a glyph group up around its own centre so it fills ~70% of the tile
  const big = (body, k, cx, cy) => `<g transform="matrix(${k} 0 0 ${k} ${(16 - k * cx).toFixed(2)} ${(16 - k * cy).toFixed(2)})">${body}</g>`;
  const FAV = {
    bodoni: tile("#0a0a0a", big(`<path d="${BODONI}" fill="#f2f2f2"/>`, 1.18, 16.5, 16.05)),
    sans: tile("#0a0a0a", big(`<path d="M8.2 10.4 12.7 7.2V25M16.6 8.4H25.6L19.4 25" fill="none" stroke="#f2f2f2" stroke-width="2.4" stroke-linejoin="miter"/>`, 1.16, 16.9, 16.1)),
    mono: tile("#0a0a0a", big(`<path d="M6.6 10.2 11 7.4V24M6.8 24.4H15M17.4 8.4H26L20.6 24.6" fill="none" stroke="#f2f2f2" stroke-width="2"/>`, 1.16, 16.3, 16)),
    arch: tile("#0a0a0a", `<path d="M6.5 29V14.5A9.5 9.5 0 0 1 25.5 14.5V29" fill="none" stroke="#f2f2f2" stroke-width="1.6"/><path d="M11.4 17.6 13.9 16V26M17.2 16.6H21.6L18.4 26" fill="none" stroke="#f2f2f2" stroke-width="1.6"/>`),
    bare: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><style>path{fill:#0a0a0a}@media(prefers-color-scheme:dark){path{fill:#f2f2f2}}</style>${big(`<path d="${BODONI}"/>`, 1.36, 16.5, 16.05)}</svg>`,
    inverse: tile("#f2f2f2", big(`<path d="${BODONI}" fill="#0a0a0a"/>`, 1.18, 16.5, 16.05)),
  };
  window.DOOR_FAVICONS = FAV;
  const fav = q.get("fav");
  if (fav && FAV[fav]) {
    let l = document.querySelector('link[rel="icon"]');
    if (!l) { l = document.createElement("link"); l.rel = "icon"; document.head.append(l); }
    l.type = "image/svg+xml";
    l.href = "data:image/svg+xml," + encodeURIComponent(FAV[fav]);
  }

  /* ---------- background ---------- */
  if (document.documentElement.dataset.bg === "none") return;
  // Flat black, no gradient. Every pixel gets a little random grey; a few get a lot.
  const BG = {
    //        base  grain  grainMax  specks/1e4px  speckMax  glints/1e5px  moving grain
    dust:    { base: 7, grain: .6,  gmax: 34, specks: 10, smax: 150, glints: 0,  film: false },
    twinkle: { base: 7, grain: .6,  gmax: 34, specks: 10, smax: 150, glints: 9,  film: false },
    film:    { base: 7, grain: .7,  gmax: 30, specks: 3,  smax: 90,  glints: 0,  film: true  },
    night:   { base: 4, grain: .25, gmax: 16, specks: 2.5, smax: 170, glints: 4, film: false },
  };
  const key = BG[q.get("bg")] ? q.get("bg") : (document.documentElement.dataset.bg || "dust");
  const o = BG[key];
  document.documentElement.dataset.bg = key;

  const mk = z => {
    const c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = `position:fixed;inset:0;width:100%;height:100%;z-index:${z};pointer-events:none`;
    document.body.prepend(c);
    return c;
  };
  const glintC = o.glints || o.film ? mk(-1) : null;
  const baseC = mk(-2);
  const bx = baseC.getContext("2d", { alpha: false });
  const gx = glintC && glintC.getContext("2d");

  let W, H, DPR, glints = [], filmTiles = [];
  const grey = v => `rgb(${v},${v},${v})`;

  function grainData(w, h, grain, gmax, specks, smax) {
    const img = new ImageData(w, h), d = img.data, n = w * h;
    const pS = specks / 1e4;
    for (let i = 0; i < n; i++) {
      let v = o.base;
      const r = Math.random();
      if (r < pS) v += smax * (0.35 + 0.65 * Math.random() ** 2);
      else if (r < grain) v += gmax * Math.random() ** 2;
      const j = i * 4;
      d[j] = d[j + 1] = d[j + 2] = v; d[j + 3] = 255;
    }
    return img;
  }

  function draw() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = Math.ceil(innerWidth * DPR); H = Math.ceil(innerHeight * DPR);
    baseC.width = W; baseC.height = H;
    if (o.film) {
      bx.fillStyle = grey(o.base); bx.fillRect(0, 0, W, H);
    } else {
      bx.putImageData(grainData(W, H, o.grain, o.gmax, o.specks, o.smax), 0, 0);
    }
    if (glintC) { glintC.width = W; glintC.height = H; }
    if (o.film && !filmTiles.length) {
      for (let k = 0; k < 4; k++) {
        const t = document.createElement("canvas"); t.width = t.height = 256;
        const tx = t.getContext("2d");
        const img = grainData(256, 256, o.grain, o.gmax, o.specks, o.smax), d = img.data;
        for (let j = 0; j < d.length; j += 4) d[j + 3] = Math.min(255, (d[j] - o.base) * 9); // grain only, transparent between
        tx.putImageData(img, 0, 0);
        filmTiles.push(tx.createPattern(t, "repeat"));
      }
    }
    const n = Math.round((innerWidth * innerHeight / 1e5) * o.glints);
    glints = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      p: Math.random() * Math.PI * 2, s: .25 + Math.random() * .9,
      r: (.5 + Math.random() * .7) * DPR, m: .35 + Math.random() * .65,
    }));
    if (still) frame(0);
  }

  let last = 0, fi = 0;
  function frame(t) {
    if (!gx) return;
    if (o.film) {
      if (t - last > 80) {
        last = t; fi = (fi + 1) % filmTiles.length;
        gx.setTransform(1, 0, 0, 1, 0, 0); gx.clearRect(0, 0, W, H);
        gx.setTransform(1, 0, 0, 1, -Math.random() * 256, -Math.random() * 256);
        gx.fillStyle = filmTiles[fi]; gx.fillRect(0, 0, W + 256, H + 256);
        gx.setTransform(1, 0, 0, 1, 0, 0);
      }
    } else {
      gx.clearRect(0, 0, W, H);
      for (const g of glints) {
        // mostly dark, a short soft flare now and then
        const a = Math.max(0, Math.sin(t / 1000 * g.s + g.p)) ** 14 * g.m;
        if (a < .02) continue;
        gx.globalAlpha = a; gx.fillStyle = "#d8d8d8";
        gx.beginPath(); gx.arc(g.x, g.y, g.r, 0, 7); gx.fill();
        gx.globalAlpha = a * .18;
        gx.beginPath(); gx.arc(g.x, g.y, g.r * 3.2, 0, 7); gx.fill();
      }
      gx.globalAlpha = 1;
    }
    if (!still) requestAnimationFrame(frame);
  }

  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(draw, 120); });
  draw();
  if (!still) requestAnimationFrame(frame);
})();
