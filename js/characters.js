// Персонажи: кадры анимации рисуются кодом. Чтобы добавить героя, добавьте запись в LOOKS.
const LOOKS = {
  nika:    { hair: ['#7a3f2e', '#4a2320'], dress: ['#ff9fc8', '#d94f93'], trim: '#ffd97a', len: 46, acc: 'tiara', cape: '#8f7bff' },
  zlata:   { hair: ['#ffe27a', '#e8a93a'], dress: ['#c9a6ff', '#8a62d6'], trim: '#ffd0e6', len: 86, acc: 'flowers' },
  snezha:  { hair: ['#f4fbff', '#a9d6f5'], dress: ['#a6e6ff', '#4a8fd6'], trim: '#fff', len: 66, acc: 'tiara', cape: '#d5f4ff' },
  butler:  { hair: ['#e8e4ee', '#aaa0bc'], dress: ['#5a4a9a', '#31285e'], trim: '#ffd97a', len: 8, acc: 'hat' },
  puff:    { beast: 'snow', body: '#ffffff', shade: '#cfe4fa' },
  cloudik: { beast: 'cloud', body: '#ffffff', shade: '#cdd9ff' },
  owl:     { beast: 'owl', body: '#a9785c', shade: '#f0d4ae' },
  fox:     { beast: 'fox', body: '#ff9a52', shade: '#fff1dc' },
  bunny:   { beast: 'bunny', body: '#f7eefc', shade: '#e3c6ee' },
  cat:     { beast: 'cat', body: '#4d3b63', shade: '#f3d9ff' }
};
const Chars = {
  FW: 128, FH: 170, N: 24, // 0-3 покой, 4-11 шаг, 12-19 бег, 20 прыжок, 21 падение
  eyes(c, x, y, gap, closed) {
    for (const ex of [x, x + gap]) {
      if (closed) { c.strokeStyle = '#3a2038'; c.lineWidth = 2; c.beginPath(); c.arc(ex, y - 1, 4, .2, 2.9); c.stroke(); continue; }
      Art.ellipse(c, ex, y, 4.2, 5.8, '#3a2038'); Art.circle(c, ex + 1.4, y - 2.2, 1.9, '#fff'); Art.circle(c, ex - 1.3, y + 2.4, .9, '#fff');
    }
  },
  human(c, L, p) {
    const { swing, bob, lift, lean, closed, air } = p;
    c.translate(64, 160 - bob); c.rotate(lean);
    const wave = Math.sin(p.t) * 4 + swing * 5 + (air ? 10 : 0);
    const limb = (x, y, a, len, w, col, end) => { c.save(); c.translate(x, y); c.rotate(a); Art.rr(c, -w / 2, 0, w, len, w / 2, col); Art.ellipse(c, end.dx, len, end.rx, end.ry, end.col); c.restore(); };
    if (L.cape) { c.fillStyle = L.cape; c.beginPath(); c.moveTo(-6, -82); c.quadraticCurveTo(-42 - wave, -55, -38 - wave * 1.5, -18); c.quadraticCurveTo(-18, -30, 6, -40); c.fill(); }
    c.fillStyle = Art.grad(c, 0, -130, 0, -20, L.hair); c.beginPath(); c.moveTo(14, -125);
    c.bezierCurveTo(-36, -135, -30, -92, -24 - wave * .5, -110 + L.len); c.quadraticCurveTo(-10 - wave, -98 + L.len, 2, -108 + L.len); c.lineTo(10, -90); c.fill();
    limb(-4, -76, .15 + swing * .8 + (air ? 1.6 : 0), 30, 8, L.dress[1], { dx: 0, rx: 4.5, ry: 5, col: '#f2bd9e' });
    const boot = { dx: 3, rx: 9, ry: 6, col: L.trim === '#fff' ? '#5b93d1' : '#7b3b6e' };
    limb(-7, -36, -swing * .65 + (air ? .5 : 0), 34 - lift, 9, '#f2bd9e', boot);
    limb(8, -36, swing * .65 - (air ? .4 : 0), 34 - (air ? 8 : 0), 9, '#ffd2b6', boot);
    c.fillStyle = Art.grad(c, 0, -84, 0, -22, L.dress); c.beginPath(); c.moveTo(-11, -84); c.lineTo(11, -84);
    c.quadraticCurveTo(14, -58, 29 - wave * .6, -28); c.quadraticCurveTo(0, -16, -30 - wave, -29); c.quadraticCurveTo(-14, -58, -11, -84); c.fill();
    c.strokeStyle = L.trim; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-28 - wave, -31); c.quadraticCurveTo(0, -19, 27 - wave * .6, -30); c.stroke();
    Art.rr(c, -12, -66, 24, 6, 3, L.trim);
    for (let i = 0; i < 6; i++) Art.circle(c, -18 + i * 7.5 - wave * .4, -36 - (i % 2) * 9, 1.6, '#ffffffcc');
    limb(6, -77, -.2 - swing * .8 - (air ? 2.2 : 0), 30, 8, L.dress[0], { dx: 0, rx: 4.5, ry: 5, col: '#ffd2b6' });
    Art.ellipse(c, 2, -106, 24, 25, '#ffd9be');
    Chars.eyes(c, 4, -104, 14, closed);
    Art.ellipse(c, -1, -95, 5, 3, '#ff8fa877'); Art.ellipse(c, 21, -95, 4, 3, '#ff8fa877');
    c.strokeStyle = '#b4536a'; c.lineWidth = 2; c.beginPath(); c.arc(12, -95, 5, .5, 2.4); c.stroke();
    c.fillStyle = Art.grad(c, 0, -136, 0, -100, L.hair); c.beginPath(); c.moveTo(-24, -100);
    c.bezierCurveTo(-30, -140, 30, -144, 28, -108); c.quadraticCurveTo(16, -112, 10, -124); c.quadraticCurveTo(2, -106, -12, -106); c.quadraticCurveTo(-14, -92, -22, -84); c.fill();
    c.strokeStyle = '#ffffff55'; c.lineWidth = 3; c.beginPath(); c.arc(0, -108, 22, 3.8, 4.9); c.stroke();
    if (L.acc === 'tiara') { Art.poly(c, [[-10, -129], [-7, -141], [-1, -133], [4, -147], [9, -133], [15, -141], [18, -129]], '#ffd97a'); Art.circle(c, 4, -135, 2.5, '#ff4d9a'); }
    if (L.acc === 'flowers') [[-18, -122], [-6, -132], [10, -133], [-25, -76], [-22, -50]].forEach(f => { Art.circle(c, f[0], f[1], 5, '#ff8fc0'); Art.circle(c, f[0], f[1], 2, '#fff3a0'); });
    if (L.acc === 'hat') { Art.rr(c, -17, -155, 36, 26, 4, '#31285e'); Art.rr(c, -26, -133, 54, 7, 3, '#31285e'); Art.rr(c, -17, -139, 36, 6, 0, '#ffd97a'); }
  },
  beast(c, L, p) {
    const { swing, bob, closed, t } = p, B = L.beast;
    c.translate(64, 160);
    if (B === 'cloud') {
      c.translate(0, -30 + Math.sin(t) * 6);
      Art.glow(c, 0, -30, 60, '#ffffffaa'); Art.cloud(c, 0, -30, .62, L.body);
      Chars.eyes(c, -2, -34, 18, closed); Art.ellipse(c, -10, -24, 5, 3, '#ff9fc0'); Art.ellipse(c, 24, -24, 5, 3, '#ff9fc0');
      return;
    }
    Art.ellipse(c, -11 + swing * 9, -6, 12, 7, L.shade === '#fff1dc' ? '#7b3b3e' : L.shade); Art.ellipse(c, 13 - swing * 9, -6, 12, 7, L.shade === '#fff1dc' ? '#7b3b3e' : L.shade);
    c.translate(0, -bob);
    if (B === 'fox' || B === 'cat') { c.save(); c.translate(-22, -28); c.rotate(-.7 + Math.sin(t) * .25); Art.ellipse(c, -18, 0, 26, 12, L.body); Art.ellipse(c, -37, 0, 9, 8, L.shade); c.restore(); }
    Art.ellipse(c, 0, -34, 27, 31, L.body); Art.ellipse(c, 6, -28, 17, 21, L.shade);
    if (B === 'bunny') for (const [x, a] of [[-6, -.25], [14, .2]]) { Art.ellipse(c, x, -112 + Math.sin(t) * 2, 8, 25, L.body, a); Art.ellipse(c, x, -111 + Math.sin(t) * 2, 3.5, 17, '#ffb3d4', a); }
    if (B === 'fox' || B === 'cat' || B === 'owl') { Art.poly(c, [[-22, -78], [-20, -114], [-2, -94]], L.body); Art.poly(c, [[10, -94], [30, -114], [30, -76]], L.body); }
    Art.circle(c, 4, -72, B === 'snow' ? 28 : 30, L.body);
    if (B === 'owl') { Art.circle(c, -6, -74, 13, L.shade); Art.circle(c, 18, -74, 13, L.shade); Art.ellipse(c, -26 - swing * 4, -40, 9, 22, '#8a5c45', .3 + Math.sin(t) * .15); }
    if (B === 'fox') Art.ellipse(c, 10, -62, 20, 14, L.shade);
    Chars.eyes(c, -4, -76, 20, closed);
    if (B === 'owl') Art.poly(c, [[2, -67], [12, -67], [7, -55]], '#ffb02e');
    else if (B === 'snow') Art.poly(c, [[8, -68], [30, -64], [8, -60]], '#ff9a3c');
    else Art.ellipse(c, 8, -64, 4, 3, '#c9507a');
    Art.ellipse(c, -12, -64, 5, 3, '#ff8fa888'); Art.ellipse(c, 26, -64, 5, 3, '#ff8fa888');
    if (B === 'snow') { Art.rr(c, -22, -51, 50, 11, 5, '#e8546f'); Art.rr(c, -22, -48, 11, 30, 5, '#e8546f'); }
  },
  frame(i) {
    const p = { swing: 0, bob: 0, lift: 0, lean: 0, air: false, closed: i === 3, t: 0 };
    if (i < 4) { p.t = i * Math.PI / 2; p.bob = [0, 1.5, 2.5, 1][i]; }
    else if (i < 20) {
      const run = i >= 12, a = ((i - 4) % 8) / 8 * Math.PI * 2;
      p.t = a; p.swing = Math.sin(a) * (run ? 1.25 : .75); p.bob = Math.abs(Math.cos(a)) * (run ? 7 : 3); p.lift = Math.max(0, Math.cos(a)) * (run ? 10 : 4); p.lean = run ? .13 : .02;
    } else { p.air = true; p.swing = i === 20 ? .5 : -.25; p.t = i; }
    return p;
  },
  build(scene) {
    const { FW, FH } = Chars;
    for (const [name, L] of Object.entries(LOOKS)) {
      const t = scene.textures.createCanvas(name, FW * 8, FH * 3), c = t.getContext();
      for (let i = 0; i < 22; i++) {
        const x = (i % 8) * FW, y = Math.floor(i / 8) * FH;
        c.save(); c.beginPath(); c.rect(x, y, FW, FH); c.clip(); c.translate(x, y);
        (L.beast ? Chars.beast : Chars.human)(c, L, Chars.frame(i)); c.restore();
        t.add(i, 0, x, y, FW, FH);
      }
      t.refresh();
      const anim = (k, frames, frameRate, repeat = -1) => scene.anims.create({ key: `${name}-${k}`, frames: frames.map(f => ({ key: name, frame: f })), frameRate, repeat });
      const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
      anim('idle', [0, 1, 2, 1, 0, 1, 2, 3], 5);
      anim('walk', range(4, 11), 11); anim('run', range(12, 19), 15);
      anim('jump', [20], 1); anim('fall', [21], 1);
    }
  }
};
