// Общие системы: сохранение, диалоги, живые персонажи.
const Save = {
  data: { world: 0, hearts: [] },
  load() { try { return JSON.parse(localStorage.getItem('nika-tale')); } catch { return null; } },
  write() { try { localStorage.setItem('nika-tale', JSON.stringify(this.data)); } catch {} }
};
const TXT = (size, color = '#4a2a63', extra = {}) => ({ fontFamily: 'Nunito, sans-serif', fontStyle: '800', fontSize: Math.round(size * UI) + 'px', color, ...extra });

class Dialog {
  constructor(scene) { this.s = scene; this.box = null; }
  get open() { return !!this.box; }
  say(target, name, lines, onEnd) {
    this.close();
    Object.assign(this, { target, name, lines, onEnd, i: 0 });
    this.page();
  }
  page() {
    const s = this.s, line = this.lines[this.i];
    this.box?.destroy();
    const text = s.add.text(0, 0, line, TXT(21, '#4a2a63', { wordWrap: { width: 380 * UI }, lineSpacing: 4 }));
    const w = Math.max(240, text.width + 48), h = text.height + 40 + 36 * UI;
    const g = s.add.graphics();
    g.fillStyle(0x2a1040, .25).fillRoundedRect(-w / 2 + 4, -h + 7, w, h, 24);
    g.fillStyle(0xfff8fd).fillRoundedRect(-w / 2, -h, w, h, 24).lineStyle(4, 0xff9fc8).strokeRoundedRect(-w / 2, -h, w, h, 24);
    g.fillStyle(0xfff8fd).fillTriangle(-14, -3, 14, -3, 0, 18);
    const title = s.add.text(-w / 2 + 24, -h + 12, this.name, TXT(17, '#d0468a'));
    text.setPosition(-w / 2 + 24, -h + 14 + 26 * UI);
    const hint = s.add.text(w / 2 - 18, -12, 'E ▸', TXT(14, '#9b7bc0')).setOrigin(1, 1);
    this.box = s.add.container(0, 0, [g, title, text, hint]).setDepth(50).setScale(.6);
    this.w = w; this.h = h;
    this.full = line; this.body = text; this.n = 0; text.setText('');
    s.tweens.add({ targets: this.box, scale: 1, duration: 220, ease: 'Back.out' });
    this.follow();
  }
  follow() {
    if (!this.box) return;
    const cam = this.s.cameras.main;
    this.box.x = Phaser.Math.Clamp(this.target.x, cam.scrollX + this.w / 2 + 12, cam.scrollX + VW - this.w / 2 - 12);
    this.box.y = Math.max(this.h + 70, this.target.y - this.target.displayHeight * .92);
  }
  update(dt) {
    if (!this.box) return;
    if (this.n < this.full.length) { this.n = Math.min(this.full.length, this.n + dt * .05); this.body.setText(this.full.slice(0, Math.floor(this.n))); }
    this.follow();
  }
  next() {
    if (this.n < this.full.length) { this.n = this.full.length; this.body.setText(this.full); return; }
    if (++this.i < this.lines.length) return this.page();
    const end = this.onEnd; this.close(); end?.();
  }
  close() { this.box?.destroy(); this.box = null; }
}

class NPC extends Phaser.GameObjects.Sprite {
  constructor(scene, def) {
    super(scene, def.x, def.y ?? G, def.look, 0);
    this.def = def; this.home = def.x; this.goal = def.x; this.wait = Math.random() * 2000;
    this.setOrigin(.5, 160 / 170).setDepth(8); scene.add.existing(this);
    this.mark = scene.add.text(def.x, 0, def.id ? '!' : '✦', TXT(34, '#ffd34d', { stroke: '#7a2a63', strokeThickness: 6 })).setOrigin(.5).setDepth(9);
    this.play(def.look + '-idle');
  }
  step(dt, hero, talking) {
    const near = Math.abs(hero.x - this.x) < 160 && Math.abs(hero.y - this.y) < 140;
    let moving = false;
    if (near || talking) {
      this.setFlipX(hero.x < this.x);
      if (near && !this.wasNear) this.scene.tweens.add({ targets: this, y: (this.def.y ?? G) - 22, duration: 160, yoyo: true });
    } else if ((this.wait -= dt) <= 0) {
      const d = this.goal - this.x;
      if (Math.abs(d) < 3) { this.goal = this.home + Phaser.Math.Between(-this.def.range, this.def.range); this.wait = Phaser.Math.Between(800, 2600); }
      else { this.x += Math.sign(d) * dt * .065; this.setFlipX(d < 0); moving = true; }
    }
    this.wasNear = near;
    this.play(this.def.look + (moving ? '-walk' : '-idle'), true);
    this.mark.setPosition(this.x, this.y - this.height * .9 - 8 + Math.sin(this.scene.time.now / 250) * 4).setVisible(!talking);
  }
}
