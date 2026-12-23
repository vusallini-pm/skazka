// Процедурная графика: все фоны, платформы и предметы рисуются на canvas.
const Art = {
  W: 1024, H: 720,
  make(scene, key, w, h, draw) {
    if (scene.textures.exists(key)) return key;
    const t = scene.textures.createCanvas(key, w, h);
    draw(t.getContext(), w, h);
    t.refresh();
    return key;
  },
  rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; },
  grad(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  },
  circle(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); },
  ellipse(c, x, y, rx, ry, f, a = 0) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); },
  rr(c, x, y, w, h, r, f) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); },
  poly(c, pts, f) { c.fillStyle = f; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); },
  glow(c, x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00');
    Art.circle(c, x, y, r, g);
  },
  cloud(c, x, y, s, col) {
    [[-60, 8, 30], [-28, -8, 42], [18, -16, 48], [58, 4, 34], [0, 14, 40]].forEach(p => Art.circle(c, x + p[0] * s, y + p[1] * s, p[2] * s, col));
  },
  tower(c, x, base, w, h, wall, roof, lit) {
    Art.rr(c, x - w / 2, base - h, w, h, 4, Art.grad(c, x - w / 2, 0, x + w / 2, 0, [wall[0], wall[1]]));
    Art.poly(c, [[x - w * .68, base - h + 4], [x, base - h - w * 1.5], [x + w * .68, base - h + 4]], roof);
    Art.poly(c, [[x, base - h - w * 1.5 - 22], [x + 18, base - h - w * 1.5 - 16], [x, base - h - w * 1.5 - 10]], '#ffd97a');
    c.fillStyle = '#ffd97a'; c.fillRect(x - 1, base - h - w * 1.5 - 22, 2, 22);
    for (let y = base - h + 18; y < base - 25; y += 42) Art.rr(c, x - w * .12, y, w * .24, 18, [9, 9, 2, 2], lit);
  },
  castle(c, x, base, s, wall, roof, lit) {
    c.save(); c.translate(x, base); c.scale(s, s);
    Art.tower(c, -130, 0, 50, 170, wall, roof, lit); Art.tower(c, 130, 0, 50, 170, wall, roof, lit);
    Art.tower(c, -70, 0, 56, 230, wall, roof, lit); Art.tower(c, 70, 0, 56, 230, wall, roof, lit);
    Art.tower(c, 0, 0, 84, 280, wall, roof, lit);
    Art.rr(c, -140, -100, 280, 100, 4, wall[1]);
    for (let i = -140; i < 140; i += 28) Art.rr(c, i, -114, 16, 18, 2, wall[1]);
    Art.rr(c, -30, -72, 60, 72, [30, 30, 0, 0], roof);
    [-100, -65, 65, 100].forEach(wx => Art.rr(c, wx - 8, -70, 16, 28, [8, 8, 2, 2], lit));
    c.restore();
  },
  // Бесшовный слой: каждый элемент повторяется слева и справа.
  wrap(fn) { [-Art.W, 0, Art.W].forEach(fn); },
  background(scene, id, t) {
    const { W, H } = Art;
    Art.make(scene, id + '-sky', 1280, H, c => {
      c.fillStyle = Art.grad(c, 0, 0, 0, H, t.sky); c.fillRect(0, 0, 1280, H);
      const r = Art.rng(7);
      for (let i = 0; i < t.stars; i++) Art.circle(c, r() * 1280, r() * 380, r() * 1.8 + .4, '#ffffffcc');
      if (t.sun) { Art.glow(c, t.sun[0], t.sun[1], 180, t.sun[2] + 'aa'); Art.circle(c, t.sun[0], t.sun[1], 48, t.sun[2]); }
    });
    for (const [n, layer, seed] of [['far', t.far, 11], ['near', t.near, 29]]) {
      Art.make(scene, id + '-' + n, W, H, c => {
        const r = Art.rng(seed), far = n === 'far';
        const kind = layer.kind;
        if (kind === 'hills' || kind === 'peaks' || kind === 'forest') {
          Art.wrap(dx => {
            const rr = Art.rng(seed);
            for (let i = 0; i < 5; i++) {
              const x = i * W / 5 + dx + rr() * 60, h = (far ? 190 : 100) + rr() * 120;
              if (kind === 'peaks') {
                Art.poly(c, [[x - 170, H], [x, H - h - 140], [x + 170, H]], layer.col);
                Art.poly(c, [[x - 52, H - h - 55], [x, H - h - 140], [x + 52, H - h - 55], [x + 20, H - h - 70], [x, H - h - 45], [x - 22, H - h - 72]], '#ffffffcc');
              } else Art.ellipse(c, x, H, 210, h + 40, layer.col);
            }
          });
        }
        if (kind === 'clouds') Art.wrap(dx => { const rr = Art.rng(seed); for (let i = 0; i < 9; i++) Art.cloud(c, dx + rr() * W, (far ? 420 : 640) + rr() * 100, .9 + rr(), layer.col); });
        if (kind === 'hall') {
          for (let x = 0; x < W; x += 256) {
            Art.rr(c, x + 30, 120, 196, 600, [98, 98, 0, 0], layer.col);
            Art.rr(c, x + 52, 150, 152, 420, [76, 76, 8, 8], Art.grad(c, 0, 150, 0, 570, layer.glass));
            c.fillStyle = layer.col; c.fillRect(x + 125, 150, 6, 420); c.fillRect(x + 52, 330, 152, 6);
            Art.rr(c, x - 16, 60, 32, 660, 8, layer.pillar); Art.rr(c, x + 240, 60, 32, 660, 8, layer.pillar);
            Art.rr(c, x - 24, 60, 48, 24, 6, '#ffd97a'); Art.rr(c, x + 232, 60, 48, 24, 6, '#ffd97a');
          }
        }
        if (layer.castle) Art.wrap(dx => Art.castle(c, dx + 520, H - 120, layer.castle, layer.wall, layer.roof, '#fff1b8'));
        if (layer.trees) Art.wrap(dx => {
          const rr = Art.rng(seed + 5);
          for (let i = 0; i < layer.n; i++) {
            const x = dx + rr() * W, h = 90 + rr() * 110, y = H - 60;
            if (layer.trees === 'pine') for (let k = 0; k < 3; k++) {
              const yy = y - k * h * .34;
              Art.poly(c, [[x - 58 + k * 12, yy], [x, yy - h * .62], [x + 58 - k * 12, yy]], layer.leaf[0]);
              Art.poly(c, [[x - 20, yy - h * .4], [x, yy - h * .62], [x + 20, yy - h * .4]], layer.leaf[1]);
            } else {
              Art.rr(c, x - 8, y - h, 16, h + 60, 6, layer.trunk);
              for (let k = 0; k < 7; k++) Art.circle(c, x + (rr() - .5) * 100, y - h - (rr() - .3) * 70, 28 + rr() * 22, layer.leaf[k % 2]);
              for (let k = 0; k < 12; k++) Art.circle(c, x + (rr() - .5) * 110, y - h - (rr() - .4) * 90, 3, '#fff3f8cc');
            }
          }
        });
      });
    }
  },
  platform(scene, style, w, h) {
    const key = `pf-${style}-${w}-${h}`;
    return Art.make(scene, key, w, h + 26, c => {
      const S = {
        grass: [['#b9779f', '#6d3f70'], '#a8e6a1', '#d7f7b8'], cloud: [['#ffffff', '#cdd9ff'], '#ffffff', '#ffffff'],
        isle: [['#a98bc4', '#5d4a86'], '#9fe0c0', '#d5f7dd'], ice: [['#bfefff', '#5b93d1'], '#f4fdff', '#ffffff'],
        wood: [['#7b5640', '#3f2a2c'], '#4fae7c', '#8fe0a0'], gold: [['#fbe3a1', '#b9813a'], '#fff3c4', '#c9436b'],
        stone: [['#8d3a55', '#4a1730'], '#e0b463', '#ffe2a0'], bridge: [['#d99a78', '#8b5565'], '#f4c49c', '#ffd97a']
      }[style];
      const g = Art.grad(c, 0, 10, 0, h + 26, S[0]);
      if (style === 'cloud') {
        for (let x = 30; x < w - 20; x += 34) Art.circle(c, x, 30, 26 + (x % 3) * 3, g);
        Art.rr(c, 0, 14, w, Math.min(h, 40), 20, g);
        return;
      }
      Art.rr(c, 0, 10, w, h + 16, style === 'bridge' || style === 'gold' ? 8 : [16, 16, 30, 30], g);
      const r = Art.rng(w + h);
      for (let i = 0; i < w * h / 1800; i++) Art.ellipse(c, 10 + r() * (w - 20), 34 + r() * Math.max(4, h - 26), 9, 5, '#ffffff22');
      Art.rr(c, 0, 8, w, 18, 9, S[1]);
      if (style === 'gold') { c.fillStyle = S[2]; c.fillRect(8, 4, w - 16, 8); }
      else if (style === 'bridge') for (let x = 12; x < w; x += 28) { c.fillStyle = '#6d3f5055'; c.fillRect(x, 10, 3, h); }
      else for (let x = 8; x < w - 8; x += 12) Art.circle(c, x, 11 + r() * 4, 5 + r() * 4, S[1]);
      if (style === 'grass' || style === 'isle' || style === 'wood') for (let x = 20; x < w - 20; x += 46) {
        const fx = x + r() * 16;
        for (let p = 0; p < 5; p++) Art.circle(c, fx + Math.cos(p * 1.26) * 4, 8 + Math.sin(p * 1.26) * 4, 3, ['#ff9fc8', '#fff', '#c9a6ff'][x % 3]);
        Art.circle(c, fx, 8, 2, '#ffd34d');
      }
      if (style === 'ice') for (let x = 20; x < w - 10; x += 37) Art.poly(c, [[x, h], [x + 6, h + 24], [x + 12, h]], '#bfefffcc');
    });
  },
  items(scene) {
    const m = Art.make.bind(Art, scene);
    const star = (c, x, y, R, r, n, f) => Art.poly(c, Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, d = i % 2 ? r : R; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }), f);
    const item = (key, draw) => m(key, 56, 56, c => { Art.glow(c, 28, 28, 28, '#fff6b0cc'); draw(c); });
    item('flower', c => { for (let p = 0; p < 6; p++) Art.ellipse(c, 28 + Math.cos(p * 1.047) * 10, 28 + Math.sin(p * 1.047) * 10, 9, 7, '#ff78b4', p * 1.047); Art.circle(c, 28, 28, 7, '#ffd34d'); });
    item('star', c => star(c, 28, 28, 19, 8, 5, '#ffd34d'));
    item('crystal', c => { Art.poly(c, [[28, 8], [41, 24], [28, 48], [15, 24]], '#63cdf5'); Art.poly(c, [[28, 8], [28, 48], [15, 24]], '#b9f0ff'); });
    item('key', c => { c.strokeStyle = '#e59a12'; c.lineWidth = 6; c.beginPath(); c.arc(19, 25, 9, 0, 7); c.moveTo(28, 25); c.lineTo(46, 25); c.lineTo(46, 36); c.moveTo(38, 25); c.lineTo(38, 33); c.stroke(); });
    item('heart', c => { c.fillStyle = '#ff4d7d'; c.beginPath(); c.moveTo(28, 44); c.bezierCurveTo(2, 26, 14, 6, 28, 20); c.bezierCurveTo(42, 6, 54, 26, 28, 44); c.fill(); Art.ellipse(c, 20, 21, 4, 3, '#ffffffaa'); });
    m('spark', 16, 16, c => { Art.glow(c, 8, 8, 8, '#ffffffff'); });
    m('petal', 14, 10, c => Art.ellipse(c, 7, 5, 6, 3.5, '#ffb3d4'));
    m('snow', 12, 12, c => Art.glow(c, 6, 6, 6, '#ffffffff'));
    m('aurora', 600, 260, c => { for (let x = 0; x < 600; x += 4) { const y = 60 + Math.sin(x / 70) * 30; c.fillStyle = Art.grad(c, 0, y, 0, y + 170, ['#7dffc600', '#7dffc6', '#8f8bff00']); c.globalAlpha = .55 * Math.sin(Math.PI * x / 600) * (.6 + .4 * Math.sin(x / 17)); c.fillRect(x, y, 4, 170); } });
    m('cloudlet', 220, 110, c => Art.cloud(c, 105, 62, 1, '#ffffffdd'));
    m('portal', 160, 220, c => {
      Art.glow(c, 80, 110, 80, '#fff2b0dd');
      Art.ellipse(c, 80, 112, 56, 92, Art.grad(c, 30, 20, 130, 200, ['#ffd97a', '#ff8fc0', '#8f7bff']));
      Art.ellipse(c, 80, 112, 43, 78, Art.grad(c, 0, 30, 0, 190, ['#fff6ff', '#b9a0ff']));
      for (let i = 0; i < 24; i++) Art.circle(c, 80 + Math.cos(i * 2.4) * i * 1.7, 112 + Math.sin(i * 2.4) * i * 3, 2.5, '#fff');
    });
    ['#ff6f91', '#5ec8ff', '#ffd34d'].forEach((col, i) => m('shroom' + i, 90, 100, c => {
      Art.glow(c, 45, 40, 45, col + '99');
      Art.rr(c, 33, 45, 24, 52, 12, '#f7ecd9');
      c.fillStyle = col; c.beginPath(); c.ellipse(45, 50, 40, 34, 0, Math.PI, 0); c.fill();
      [[28, 38], [48, 24], [64, 40]].forEach(p => Art.circle(c, p[0], p[1], 5, '#ffffffdd'));
    }));
    m('envelope', 120, 90, c => { Art.glow(c, 60, 45, 60, '#ffe9a0dd'); Art.rr(c, 24, 22, 72, 48, 5, '#f6d29b'); Art.poly(c, [[24, 22], [96, 22], [60, 50]], '#e6b676'); Art.circle(c, 60, 48, 9, '#a5183f'); });
    m('chandelier', 200, 130, c => {
      c.fillStyle = '#e9b64c'; c.fillRect(98, 0, 4, 60); c.strokeStyle = '#e9b64c'; c.lineWidth = 6;
      c.beginPath(); c.ellipse(100, 60, 80, 24, 0, 0, Math.PI); c.stroke();
      for (let x = 20; x <= 180; x += 32) { const y = 60 + 24 * Math.sqrt(1 - ((x - 100) / 80) ** 2); Art.glow(c, x, y - 20, 18, '#fff2b0ee'); c.fillStyle = '#fff'; c.fillRect(x - 3, y - 16, 6, 16); Art.circle(c, x, y + 10, 4, '#d9f4ff'); }
    });
    m('painting', 130, 160, c => { Art.rr(c, 0, 0, 130, 160, 10, '#e9b64c'); Art.rr(c, 10, 10, 110, 140, 4, Art.grad(c, 0, 0, 0, 160, ['#9fc7ff', '#ffd0e2'])); Art.ellipse(c, 65, 150, 80, 40, '#7fbf8f'); Art.castle(c, 65, 125, .28, ['#fff', '#e8d8f0'], '#c9436b', '#ffd97a'); });
    m('arch', 300, 360, c => {
      Art.glow(c, 150, 210, 140, '#ffcf7a55');
      c.strokeStyle = '#e0b463'; c.lineWidth = 16; c.beginPath(); c.moveTo(28, 360); c.lineTo(28, 140); c.arc(150, 140, 122, Math.PI, 0); c.lineTo(272, 360); c.stroke();
      for (const s of [1, -1]) { c.save(); c.translate(150, 0); c.scale(s, 1); c.fillStyle = Art.grad(c, -115, 0, -40, 0, ['#8d1f45', '#c23a62']); c.beginPath(); c.moveTo(-116, 120); c.quadraticCurveTo(-70, 20, 0, 24); c.quadraticCurveTo(-60, 90, -90, 220); c.quadraticCurveTo(-70, 300, -60, 360); c.lineTo(-116, 360); c.fill(); Art.circle(c, -92, 222, 10, '#ffd97a'); c.restore(); }
    });
    m('bush', 190, 170, c => { const r = Art.rng(3); for (let i = 0; i < 55; i++) Art.circle(c, 35 + r() * 120, 45 + r() * 105, 24 + r() * 12, ['#245c58', '#2f7562', '#3c8c6c'][i % 3]); for (let i = 0; i < 18; i++) Art.circle(c, 25 + r() * 140, 30 + r() * 120, 3, '#d8a6ff'); });
  }
};
