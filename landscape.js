// Decorative ink landscape. Redraw only when the page changes size.
(() => {
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  function paint() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(4200000 / (w * h)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(canvas.width / w, canvas.height / h);

    // A fixed seed keeps the mountain silhouettes in place across reloads.
    let seed = 21983;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const noise = Array.from({ length: 4096 }, () => random() - .5);
    function sample(x) {
      const i = Math.floor(x), t = x - i;
      return noise[i & 4095] * (1 - t) + noise[(i + 1) & 4095] * t;
    }
    function wash(y, end, from, to) {
      const g = ctx.createLinearGradient(0, y, 0, end);
      g.addColorStop(0, from);
      g.addColorStop(1, to);
      return g;
    }

    const ink = Math.min(h, w * 1.36);
    const horizon = h - ink * .145;
    const sunX = w * .735, sunY = horizon - ink * .215;
    const r = ink * .047;
    ctx.fillStyle = wash(0, h, '#fcfaf5', '#f5f2e9');
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = wash(sunY - r, sunY + r, '#d96849', '#edaa7f');
    ctx.beginPath();
    ctx.arc(sunX, sunY, r, 0, 2 * Math.PI);
    ctx.fill();

    // Interpolate control points, then add fine ridges at several scales.
    function ridge(points, base, top, bottom, roughness, grove = 0) {
      const y0 = horizon + base * ink;
      const offset = random() * 3000;
      const heights = [];
      let segment = 1;
      for (let x = 0; x <= w; x++) {
        const t = x / w;
        while (t > points[segment][0]) segment++;
        const [a, left] = points[segment - 1], [b, right] = points[segment];
        const u = (t - a) / (b - a);
        const height = left + (right - left) * (1 - Math.cos(Math.PI * u)) / 2;
        let detail = 0;
        for (let f = 1; f < 128; f *= 2) {
          detail += sample(offset + x * f / (ink * .065)) / Math.pow(f, .72);
        }
        heights.push(y0 - Math.max(0, height + detail * roughness * Math.min(height * 24, 1)) * ink);
      }
      ctx.beginPath();
      ctx.moveTo(0, y0);
      heights.forEach((y, x) => ctx.lineTo(x, y));
      ctx.lineTo(w, y0);
      ctx.closePath();
      const peak = points.reduce((m, p) => Math.max(m, p[1]), 0);
      ctx.fillStyle = wash(y0 - peak * ink, y0, top, bottom);
      ctx.fill();

      if (!grove) return;
      ctx.fillStyle = top;
      for (let x = 0; x < w; x += 1 + Math.floor(random() * 3)) {
        const y = heights[x];
        if (y0 - y < 3) continue;
        const size = Math.min(ink * grove, y0 - y) * (.2 + random() * .9);
        ctx.globalAlpha = .4 + .48 * random();
        ctx.beginPath();
        ctx.moveTo(x, y - size);
        for (const side of [-1, 1]) {
          for (let j = 1; j <= 8; j++) {
            const breadth = side * size * j * (.016 + .014 * random());
            const tip = y - size + j * size * .14;
            ctx.lineTo(x + breadth, tip);
            ctx.lineTo(x + breadth * .35, tip - size * .048);
          }
          ctx.lineTo(x, y + size * .13);
          ctx.lineTo(x, y - size);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ridge([[0,.18],[.2,.097],[.325,.15],[.46,.087],[.571,.135],[.7,.099],[.88,.16],[1,.14]],
      -.024, '#d2d9d6', '#f6f4ec', .037);
    ridge([[0,.187],[.1,.199],[.22,.122],[.28,.13],[.426,.053],[.51,.08],[.59,.054],[.76,.12],[.8,.091],[.955,.214],[1,.15]],
      -.012, '#abc1c2', '#f5f4ec', .046);
    ridge([[0,.26],[.069,.271],[.163,.17],[.212,.162],[.363,.076],[.492,.024],[.601,.016],[.79,.08],[.99,.186],[1,.185]],
      0, '#78999e', '#e5eae6', .05);

    // Broken horizontal strokes on the lake, warmer below the sun.
    ctx.fillStyle = wash(horizon, h, '#e5eae6', '#b5ccca');
    ctx.fillRect(0, horizon - .5, w, h - horizon + 1);
    for (let i = 0; i < w * 1.2; i++) {
      const x = random() * w, t = random();
      ctx.fillStyle = Math.abs(x - sunX) < random() * r * 1.8 ? '#fff1ce' : '#ffffff';
      ctx.globalAlpha = .1 + random() * .4;
      ctx.fillRect(x, horizon + t * (h - horizon), random() * ink * (.009 + t * .07), .3 + t * random());
    }
    ctx.globalAlpha = 1;
    ridge([[0,.156],[.14,.141],[.295,.042],[.475,0],[.559,0],[.71,.041],[.833,.094],[.96,.205],[1,.23]],
      .026, '#527881', '#b4c7c6', .04, .009);
    ridge([[0,.279],[.085,.209],[.11,.208],[.21,.116],[.309,.055],[.34,.052],[.521,0],[.736,0],[.9,.115],[1,.15]],
      .075, '#264853', '#87a6ab', .031, .015);
    ridge([[0,.217],[.127,.134],[.203,.1],[.37,.044],[.49,0],[.538,0],[.675,.079],[.789,.128],[.855,.148],[1,.254]],
      .177, '#173841', '#466c74', .038, .028);

    // Subtle texture, like irregularities in the paper and pigment.
    const grain = document.createElement('canvas');
    grain.width = grain.height = 192;
    const pen = grain.getContext('2d');
    const pixels = pen.createImageData(192, 192);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data.fill(random() < .5 ? 255 : 0, i, i + 3);
      pixels.data[i + 3] = random() * 10;
    }
    pen.putImageData(pixels, 0, 0);
    ctx.resetTransform();
    ctx.fillStyle = ctx.createPattern(grain, 'repeat');
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  paint();
  let frame;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(paint);
  });
})();
