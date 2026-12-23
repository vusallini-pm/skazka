const Input = { left: false, right: false, jump: false, act: false };

class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  create() {
    Art.items(this); Chars.build(this);
    // живой фон под заставкой
    Art.background(this, 'pink', WORLDS[0]);
    ['sky', 'far', 'near'].forEach(n => this.add.image(0, 0, 'pink-' + n).setOrigin(0).setDisplaySize(VW, 720));
    this.add.particles(0, -10, 'petal', { x: { min: 0, max: VW + 120 }, lifespan: 9000, speedY: { min: 40, max: 90 }, speedX: { min: -50, max: 0 }, rotate: { start: 0, end: 360 }, frequency: 140 });
    window.dispatchEvent(new Event('tale-ready'));
  }
}

class World extends Phaser.Scene {
  constructor() { super('world'); }
  init(d) { this.idx = d.index ?? 0; }
  create() {
    const w = this.w = WORLDS[this.idx], W = w.width;
    Object.assign(this, { count: 0, stage: 0, seq: 0, leaving: false, coyote: 0, buffer: 0, npcs: [], safe: null });
    Save.data.world = this.idx; Save.write();
    this.physics.world.setBounds(0, -200, W, 1200);
    this.cameras.main.setBounds(0, 0, W, 720);

    Art.background(this, w.id, w);
    this.sky = this.add.image(0, 0, w.id + '-sky').setOrigin(0).setDisplaySize(VW, 720).setScrollFactor(0).setDepth(-30);
    if (w.aurora) [0, 1, 2].forEach(i => {
      const a = this.add.image(200 + i * (VW - 420) / 2, 210, 'aurora').setScrollFactor(0).setDepth(-28).setBlendMode('ADD');
      this.tweens.add({ targets: a, x: a.x + 120, scaleY: 1.35, alpha: .35, duration: 4000 + i * 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    this.drift = [];
    if (w.clouds) for (let i = 0; i < 7; i++) this.drift.push(this.add.image(i * 230, 80 + (i * 67) % 220, 'cloudlet').setScrollFactor(0).setDepth(-27).setScale(.5 + (i % 3) * .3).setAlpha(.8));
    this.layers = [['far', .15, -25], ['near', .4, -20]].map(([n, f, d]) => ({ f, t: this.add.tileSprite(0, 0, VW, 720, `${w.id}-${n}`).setOrigin(0).setScrollFactor(0).setDepth(d) }));
    for (const [key, list] of Object.entries(w.decor || {})) list.forEach(([x, y]) => {
      const o = this.add.image(x, y, key).setDepth(-5);
      if (key === 'chandelier') this.tweens.add({ targets: o.setOrigin(.5, 0), angle: { from: -2.5, to: 2.5 }, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    // платформы
    this.solid = this.physics.add.staticGroup();
    this.movers = [];
    const oneWay = b => Object.assign(b.checkCollision, { down: false, left: false, right: false });
    for (const [a, b] of w.ground) {
      this.add.image(a, G - 10, Art.platform(this, w.style, b - a, 110)).setOrigin(0).setDepth(2);
      const z = this.add.zone((a + b) / 2, G + 50, b - a, 100); this.solid.add(z);
    }
    w.plats.forEach(([x, y, pw, mx, my], i) => {
      const big = pw >= 440, style = big ? (w.home || w.style) : (w.bridge && y === 560 ? w.bridge : w.style);
      const key = Art.platform(this, style, pw, big ? 90 : 30);
      if (mx || my) {
        const m = this.physics.add.image(x, y - 10, key).setOrigin(0).setDepth(3);
        m.body.setAllowGravity(false).setImmovable(true).setSize(pw, 24).setOffset(0, 10);
        oneWay(m.body);
        m.cfg = { x, y: y - 10, mx, my, speed: .0007 + (i % 3) * .00008 };
        this.movers.push(m);
      } else {
        this.add.image(x, y - 10, key).setOrigin(0).setDepth(2);
        const z = this.add.zone(x + pw / 2, y + 12, pw, 24); this.solid.add(z); oneWay(z.body);
      }
    });

    this.hero = this.physics.add.sprite(140, 480, 'nika').setDepth(10);
    this.hero.body.setSize(34, 112).setOffset(47, 48);
    this.hero.body.setGravityY(1700).setMaxVelocityY(900);
    this.physics.add.collider(this.hero, this.solid);
    this.physics.add.collider(this.hero, this.movers);
    this.cameras.main.startFollow(this.hero, true, .09, .09, 0, 60);
    this.cameras.main.setDeadzone(80, 100);
    this.trail = this.add.particles(0, 0, 'spark', { speed: 30, lifespan: 600, scale: { start: .8, end: 0 }, alpha: { start: .9, end: 0 }, tint: [0xffd97a, 0xff9fc8], frequency: 90, emitting: false }).setDepth(9);
    this.trail.startFollow(this.hero, 0, 60);

    w.npcs.forEach(d => this.npcs.push(new NPC(this, d)));
    (w.items || []).forEach(p => this.pickup(w.item, p));
    (w.extra || []).forEach(p => this.pickup('star', p, 'bonus'));
    if (!Save.data.hearts.includes(w.id)) this.pickup('heart', w.heart, 'heart');
    (w.bushes || []).length && (this.bushes = w.bushes.map(x => this.add.image(x, G + 6, 'bush').setOrigin(.5, 1).setDepth(12)));

    this.spots = [];
    (w.portals || []).forEach(([a, b]) => {
      [[a, b], [b, a]].forEach(([from, to]) => {
        const o = this.add.image(from[0], from[1], 'portal').setOrigin(.5, .95).setScale(.65).setDepth(4).setTint(0xc9b0ff);
        this.tweens.add({ targets: o, scaleX: .6, duration: 900, yoyo: true, repeat: -1 });
        this.spots.push({ x: from[0], y: from[1], label: 'войти в волшебные врата', use: () => { this.cameras.main.flash(400, 200, 170, 255); this.hero.setPosition(to[0] + 70, to[1] - 90); this.safe = { x: to[0] + 70, y: to[1] - 90 }; } });
      });
    });
    if (w.shrooms) w.shrooms.x.forEach((x, i) => {
      const o = this.add.image(x, G + 4, 'shroom' + [0, 1, 2][i]).setOrigin(.5, 1).setDepth(5);
      this.tweens.add({ targets: o, scaleY: 1.06, duration: 1100 + i * 180, yoyo: true, repeat: -1 });
      this.spots.push({ x, y: G, label: 'разбудить гриб', use: () => this.shroom(i, o) });
    });
    if (w.envelope) {
      const [x, y] = w.envelope;
      const e = this.add.image(x, y, 'envelope').setDepth(7);
      this.tweens.add({ targets: e, y: y - 16, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.add.particles(x, y, 'spark', { speed: 50, lifespan: 1400, scale: { start: 1, end: 0 }, frequency: 90, tint: 0xffd97a, blendMode: 'ADD' }).setDepth(6);
      this.spots.push({ x, y: G, label: 'открыть конверт', use: () => this.finale() });
    } else {
      const x = W - 160, y = w.ground.length ? G : w.plats.at(-1)[1];
      this.portal = this.add.image(x, y + 8, 'portal').setOrigin(.5, .95).setDepth(4).setAlpha(.3).setTint(0x8877aa);
      this.spots.push({ x, y, label: 'шагнуть в портал', use: () => this.leave() });
    }
    // мелкая живность: бабочки порхают и разлетаются
    this.flies = w.indoor || w.aurora ? [] : Array.from({ length: 14 }, (_, i) => {
      const f = this.add.image(250 + i * W / 14, 300 + (i * 83) % 250, 'petal').setDepth(11).setScale(1.3).setTint([0xffffff, 0xffe27a, 0x9fe3ff][i % 3]);
      f.hx = f.x; f.hy = f.y; return f;
    });
    this.ambient(w);
    this.hud();
    this.dialog = new Dialog(this);
    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,A,D,SHIFT');
    // нажатия ловим событиями: короткий тап не теряется даже при низком FPS
    this.tap = { act: false, jump: false, enter: false };
    for (const [key, what] of [['E', 'act'], ['SPACE', 'jump'], ['W', 'jump'], ['UP', 'jump'], ['ENTER', 'enter']])
      this.input.keyboard.on('keydown-' + key, ev => { if (!ev.repeat) this.tap[what] = true; });
    this.input.on('pointerdown', () => this.dialog.open && this.dialog.next());
    const refit = () => {
      this.sky.setDisplaySize(VW, 720);
      this.layers.forEach(l => l.t.setSize(VW, 720));
      this.hudParts.forEach(o => o.destroy());
      this.hud();
    };
    this.game.events.on('refit', refit);
    this.events.once('shutdown', () => this.game.events.off('refit', refit));
    this.cameras.main.fadeIn(900, 255, 240, 250);
    this.banner(w.name, w.intro);
  }

  ambient(w) {
    const base = { x: { min: -100, max: 2120 }, frequency: 120, lifespan: 9000 };
    const cfg = {
      petal: { ...base, speedY: { min: 40, max: 90 }, speedX: { min: -60, max: 10 }, rotate: { start: 0, end: 360 } },
      snow: { ...base, frequency: 45, speedY: { min: 45, max: 110 }, speedX: { min: -30, max: 30 }, scale: { min: .4, max: 1.2 } },
      spark: { ...base, y: { min: 0, max: 720 }, lifespan: 2400, speedY: { min: -20, max: -5 }, alpha: { values: [0, 1, 0] }, scale: { min: .4, max: 1 } },
      firefly: { ...base, y: { min: 250, max: 650 }, frequency: 90, lifespan: 4000, speed: { min: 8, max: 35 }, alpha: { values: [0, 1, .3, 1, 0] }, tint: 0xd8ff7a, scale: 1.2, blendMode: 'ADD' }
    }[w.particles];
    this.add.particles(0, w.particles === 'petal' || w.particles === 'snow' ? -20 : 0, w.particles === 'firefly' ? 'spark' : w.particles, cfg).setScrollFactor(0).setDepth(20);
  }

  pickup(key, [x, y], kind = 'item') {
    const o = this.physics.add.image(x, y, key).setDepth(7);
    o.body.setAllowGravity(false);
    this.tweens.add({ targets: o, y: y - 10, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.physics.add.overlap(this.hero, o, () => {
      const burst = this.add.particles(o.x, o.y, 'spark', { speed: { min: 60, max: 220 }, lifespan: 600, scale: { start: 1.3, end: 0 }, emitting: false }).setDepth(15);
      burst.explode(24); this.time.delayedCall(900, () => burst.destroy());
      o.destroy();
      if (kind === 'heart') { Save.data.hearts.push(this.w.id); Save.write(); this.toast('Секрет найден: золотое сердечко!'); }
      else if (kind === 'bonus') this.toast('Тайная находка: счастливая звёздочка!');
      else { this.count++; this.toast(this.count >= this.w.items.length ? 'Всё собрано! Вернись к тому, кто дал задание, или иди к порталу.' : 'Найдено!'); }
      this.refresh();
    });
  }

  hud() {
    this.hudParts = [];
    const fix = o => { this.hudParts.push(o); return o.setScrollFactor(0).setDepth(40); };
    // отступ от выреза камеры, переведённый в игровые пиксели
    const cs = getComputedStyle(document.documentElement);
    const notch = Math.max(parseFloat(cs.getPropertyValue('--sl')) || 0, parseFloat(cs.getPropertyValue('--sr')) || 0);
    const bars = (innerWidth - this.game.canvas.clientWidth) / 2;
    const pad = 14 + Math.max(0, notch - bars) * this.scale.displayScale.x;
    fix(this.add.graphics()).fillStyle(0x2a1246, .72).fillRoundedRect(pad, 14, 470 * UI, 84 * UI, 18);
    this.title = fix(this.add.text(pad + 16, 24, this.w.name, TXT(22, '#ffd97a')));
    this.task = fix(this.add.text(pad + 16, 24 + 36 * UI, '', TXT(17, '#ffffff', { wordWrap: { width: 440 * UI } })));
    this.heartText = fix(this.add.text(VW - pad - 4, 20, '', TXT(22, '#ffb3d0', { stroke: '#2a1246', strokeThickness: 5 }))).setOrigin(1, 0);
    if (!TOUCH) fix(this.add.text(VW - 18, 52, '← → / A D идти · Shift бежать · Пробел прыжок · E действие', TXT(14, '#ffffff', { stroke: '#2a1246', strokeThickness: 4 }))).setOrigin(1, 0);
    this.prompt = fix(this.add.text(0, 0, '', TXT(18, '#4a2a63', { backgroundColor: '#fff3fa', padding: { x: 14, y: 8 } }))).setScrollFactor(1).setOrigin(.5, 1).setDepth(45).setVisible(false);
    this.note = fix(this.add.text(VW / 2, TOUCH ? 165 : 130, '', TXT(22, '#fff', { stroke: '#7a2a63', strokeThickness: 6, align: 'center', wordWrap: { width: 800 } }))).setOrigin(.5).setAlpha(0);
    this.refresh();
  }
  refresh() {
    const q = this.w.quest;
    let t = 'Найди конверт в дальней комнате';
    if (q) {
      if (this.stage === 0) t = 'Поговори: ' + this.w.npcs.find(n => n.id === q.npc).name;
      else if (this.stage === 2) t = 'Портал открыт — иди направо';
      else if (this.w.shrooms) t = `${q.title}: ${this.seq} из 3 (небо, заря, звезда)`;
      else t = `${q.title}: ${this.count} из ${this.w.items.length}` + (this.count >= this.w.items.length ? ' — вернись к заказчику' : '');
    }
    this.task.setText(t);
    this.heartText.setText(`♥ ${Save.data.hearts.length} / ${WORLDS.length}`);
  }
  toast(msg) {
    this.note.setText(msg).setAlpha(1);
    this.tweens.killTweensOf(this.note);
    this.tweens.add({ targets: this.note, alpha: 0, delay: 2600, duration: 600 });
  }
  banner(name, text) {
    const parts = [
      this.add.text(VW / 2, 220, name, { fontFamily: '"Marck Script", cursive', fontSize: '68px', color: '#fff', stroke: '#8a2f78', strokeThickness: 10 }).setOrigin(.5),
      this.add.text(VW / 2, 310, text, TXT(21, '#fff', { stroke: '#4a2063', strokeThickness: 6, align: 'center', wordWrap: { width: 760 } })).setOrigin(.5)
    ];
    parts.forEach(p => { p.setScrollFactor(0).setDepth(42); this.tweens.add({ targets: p, alpha: 0, delay: 4200, duration: 900, onComplete: () => p.destroy() }); });
  }

  talk(n) {
    const q = this.w.quest, d = n.def;
    if (!q || d.id !== q.npc) return this.dialog.say(n, d.name, d.lines);
    const complete = this.w.shrooms ? this.seq >= 3 : this.count >= this.w.items.length;
    if (this.stage === 2) return this.dialog.say(n, d.name, q.done);
    if (complete) return this.dialog.say(n, d.name, q.done, () => this.openPortal());
    this.dialog.say(n, d.name, this.stage ? q.wait : q.intro, () => { this.stage = 1; n.mark.setText('?'); this.refresh(); });
  }
  shroom(i, o) {
    if (this.stage === 0) return this.toast('Гриб спит. Сначала поговори с совой Агатой.');
    if (this.stage === 2 || this.seq >= 3) return;
    this.tweens.add({ targets: o, scaleX: 1.35, duration: 180, yoyo: true });
    if (this.w.shrooms.order[this.seq] === i) { this.seq++; this.toast(this.seq === 3 ? 'Лес поёт! Расскажи сове.' : 'Гриб тихо запел...'); }
    else { this.seq = 0; this.toast('Грибы сбились. Начни сначала: небо, заря, звезда.'); }
    this.refresh();
  }
  openPortal() {
    this.stage = 2; this.refresh();
    this.portal.clearTint();
    this.tweens.add({ targets: this.portal, alpha: 1, duration: 800 });
    this.tweens.add({ targets: this.portal, scaleX: 1.08, duration: 700, yoyo: true, repeat: -1 });
    this.add.particles(this.portal.x, this.portal.y - 100, 'spark', { speed: 80, lifespan: 1300, scale: { start: 1, end: 0 }, frequency: 60 }).setDepth(5);
    this.toast('Портал открылся!');
  }
  leave() {
    if (this.stage !== 2) return this.toast('Портал ещё спит. Сначала выполни задание.');
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(900, 255, 240, 250);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ index: this.idx + 1 }));
  }
  finale() {
    this.scene.pause();
    window.dispatchEvent(new CustomEvent('tale-gift'));
  }

  update(time, dt) {
    const k = this.keys, h = this.hero, b = h.body, tap = this.tap;
    this.layers.forEach(l => l.t.tilePositionX = this.cameras.main.scrollX * l.f);
    this.drift.forEach((c, i) => { c.x += dt * (.008 + (i % 3) * .006); if (c.x > VW + 140) c.x = -140; });
    this.movers.forEach(m => {
      const c = m.cfg, v = Math.cos(time * c.speed) * c.speed * 1000 / 2;
      // скорость по синусу; поправка возвращает платформу на траекторию
      const tx = c.x + (c.mx || 0) * (Math.sin(time * c.speed) + 1) / 2, ty = c.y + (c.my || 0) * (Math.sin(time * c.speed) + 1) / 2;
      m.body.setVelocity((c.mx || 0) * v + (tx - m.x) * 2, (c.my || 0) * v + (ty - m.y) * 2);
    });
    this.flies.forEach((f, i) => {
      const scared = Math.abs(h.x - f.x) < 110 && Math.abs(h.y - f.y) < 130;
      f.x += (f.hx + Math.sin(time / 900 + i) * 70 - f.x) * .02 + (scared ? Math.sign(f.x - h.x || 1) * 5 : 0);
      f.y += (f.hy + Math.cos(time / 600 + i * 2) * 40 - f.y) * .02 - (scared ? 4 : 0);
      f.scaleY = .3 + Math.abs(Math.sin(time / 70 + i));
    });

    const talking = this.dialog.open;
    const act = tap.act || Input.act, jumpKey = tap.jump || Input.jump;
    Input.act = Input.jump = false;
    const next = talking && (act || tap.enter || jumpKey);
    tap.act = tap.jump = tap.enter = false;
    this.dialog.update(dt);
    if (next) this.dialog.next();

    const frozen = talking || this.leaving;
    const dir = frozen ? 0 : (k.RIGHT.isDown || k.D.isDown || Input.right ? 1 : 0) - (k.LEFT.isDown || k.A.isDown || Input.left ? 1 : 0);
    // на телефоне: удерживай стрелку, и Ника побежит
    this.held = TOUCH && dir ? (this.held || 0) + dt : 0;
    const run = k.SHIFT.isDown || this.held > 500, onFloor = b.blocked.down || b.touching.down;
    const target = dir * (run ? 390 : 240);
    const grip = this.w.slippery && onFloor ? .006 : .02;
    b.velocity.x += (target - b.velocity.x) * Math.min(1, dt * grip);
    if (dir) h.setFlipX(dir < 0);
    this.coyote = onFloor ? 110 : this.coyote - dt;
    this.buffer = !frozen && !next && jumpKey ? 120 : this.buffer - dt;
    if (this.buffer > 0 && this.coyote > 0) { b.velocity.y = -750; this.coyote = this.buffer = 0; }
    const anim = !onFloor ? (b.velocity.y < 0 ? 'jump' : 'fall') : Math.abs(b.velocity.x) < 25 ? 'idle' : Math.abs(b.velocity.x) > 290 ? 'run' : 'walk';
    h.play('nika-' + anim, true);
    this.trail.emitting = anim === 'run' || anim === 'jump';
    h.x = Phaser.Math.Clamp(h.x, 30, this.w.width - 30);

    // точка возврата: твёрдая неподвижная опора вдали от края
    if (b.blocked.down) {
      const g = this.w.ground.find(([a, z]) => h.x > a + 60 && h.x < z - 60);
      const p = this.w.plats.find(([x, y, pw, mx, my]) => !mx && !my && h.x > x + 30 && h.x < x + pw - 30 && Math.abs(b.bottom - y) < 8);
      if (g || p) this.safe = { x: h.x, y: h.y };
    }
    if (h.y > 900) {
      const s = this.safe || { x: 140, y: 420 };
      h.setPosition(s.x, s.y - 20); b.setVelocity(0, 0);
      this.cameras.main.flash(500, 255, 220, 240);
      this.toast('Волшебный ветер подхватил тебя и вернул назад');
    }
    this.bushes?.forEach(o => o.setAlpha(Phaser.Math.Linear(o.alpha, h.x < 390 ? .3 : 1, .1)));

    this.npcs.forEach(n => n.step(dt, h, talking && this.dialog.target === n));
    let best = null, dist = TOUCH ? 125 : 95;
    for (const t of [...this.npcs.map(n => ({ x: n.x, y: n.def.y ?? G, label: 'поговорить: ' + n.def.name, use: () => this.talk(n) })), ...this.spots]) {
      const d = Math.abs(t.x - h.x);
      if (d < dist && Math.abs(t.y - b.bottom) < 60) { best = t; dist = d; }
    }
    if (best && !frozen) {
      this.prompt.setText('E — ' + best.label).setPosition(best.x, best.y - 165).setVisible(true);
      if (act && !next) best.use();
    } else this.prompt.setVisible(false);
  }
}
