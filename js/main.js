(() => {
  const $ = id => document.getElementById(id);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: VW, height: 720, backgroundColor: '#1c1236',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: {} },
    scene: [Boot, World]
  });
  window.game = game;
  let ready = false;
  addEventListener('tale-ready', () => ready = true);
  // клавиши не должны перехватываться, пока вводят пароль
  const keys = on => { game.input.keyboard.enabled = on; game.input.keyboard.preventDefault = on; };
  addEventListener('tale-ready', () => keys(false));

  const saved = Save.load();
  if (saved?.world > 0) $('resume').hidden = false;
  // точки в дате ставятся сами
  $('pass').addEventListener('input', e => {
    const d = e.target.value.replace(/\D/g, '').slice(0, 8);
    let v = [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('.');
    if ((d.length === 2 || d.length === 4) && !e.inputType?.startsWith('delete')) v += '.';
    e.target.value = v;
  });
  const unlocked = () => {
    const v = $('pass').value.replace(/\D/g, '');
    if (v === CONFIG.password.replace(/\D/g, '')) return true;
    $('err').textContent = 'Замочек не поддался. Подсказка: это особенная дата.';
    return false;
  };
  const start = index => {
    $('gate').hidden = true; $('story').hidden = true;
    keys(true);
    $('touch').hidden = !TOUCH;
    game.scene.stop('boot'); game.scene.start('world', { index });
    dispatchEvent(new Event('tale-play'));
  };
  const pages = [
    'Жила-была девушка по имени Ника. И не было на свете сказки, которая подходила бы ей по размеру...',
    'Тогда в новогоднюю ночь для неё написали новую. С замками, облаками, снегом и тайным конвертом.',
    'Переверни страницу, Ника. Дальше всё зависит от тебя.'
  ];
  let page = 0;
  const show = () => {
    const p = $('storyText'); p.textContent = pages[page];
    p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
  };
  $('gateForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!ready || !unlocked()) return;
    Save.data = { world: 0, hearts: [] };
    $('gate').hidden = true; $('story').hidden = false; page = 0; show(); $('storyNext').focus();
  });
  $('storyNext').onclick = () => ++page < pages.length ? show() : start(0);
  $('resume').onclick = () => { if (ready && unlocked()) { Save.data = saved; start(saved.world); } };

  // в вертикальном положении игра ждёт
  const portrait = matchMedia('(orientation: portrait) and (pointer: coarse)');
  const turn = () => { if (!$('gate').hidden || !$('story').hidden) return; portrait.matches ? game.loop.sleep() : game.loop.wake(); };
  portrait.addEventListener('change', turn);
  addEventListener('tale-play', turn);
  document.addEventListener('gesturestart', e => e.preventDefault());

  // поворот или панели Safari меняют размер экрана: подгоняем игру
  let timer;
  const refit = () => {
    if (innerHeight > innerWidth && TOUCH) return;
    const w = fitWidth();
    if (w !== VW) { VW = w; game.scale.setGameSize(VW, 720); game.events.emit('refit'); }
    game.scale.refresh();
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(refit, 250); };
  addEventListener('resize', later);
  addEventListener('orientationchange', later);
  addEventListener('tale-play', later);
  window.visualViewport?.addEventListener('resize', later);

  // финал: конверт -> секретное слово -> расшифровка -> видео
  const vid = $('vid');
  let locked = null, videoUrl = null, visit = 0, timers = [];
  const busy = on => { $('spin').hidden = !on; $('openGift').disabled = on; };
  const forget = () => {
    visit++; timers.forEach(clearTimeout); busy(false);
    vid.pause(); vid.removeAttribute('src'); vid.load();
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    videoUrl = null;
  };
  addEventListener('tale-gift', () => {
    forget();
    keys(false);
    $('touch').hidden = true; $('gift').hidden = false; $('env').hidden = false; $('unlock').hidden = true; $('card').hidden = true;
    $('env').classList.remove('open'); $('secretMsg').textContent = ''; $('secret').value = '';
    $('letter').textContent = CONFIG.letter;
    $('hearts').textContent = `Найдено золотых сердечек: ${Save.data.hearts.length} из ${WORLDS.length}`;
    timers = [
      setTimeout(() => $('env').classList.add('open'), 900),
      setTimeout(() => { $('env').hidden = true; $('unlock').hidden = false; }, 3600)
    ];
  });
  $('unlock').addEventListener('submit', async e => {
    e.preventDefault();
    const phrase = $('secret').value, mine = visit, say = t => $('secretMsg').textContent = t;
    if (!Secret.normalize(phrase)) return say('Напиши секретное слово.');
    busy(true); say('Открываю...');
    try {
      if (!locked) {
        const r = await fetch(CONFIG.video, { cache: 'no-cache' });
        if (r.status === 404) return say('Видео ещё не положили в конверт.');
        if (!r.ok) throw new Error();
        locked = await r.arrayBuffer();
      }
      const blob = await Secret.decrypt(locked, phrase);
      if (mine !== visit) return;
      videoUrl = URL.createObjectURL(blob); vid.src = videoUrl;
      $('secret').blur(); $('unlock').hidden = true; $('card').hidden = false;
    } catch (err) {
      say(err.name === 'OperationError' ? 'Это не то слово. Попробуй ещё раз.' : 'Не получилось загрузить подарок. Проверь интернет и нажми ещё раз.');
    } finally { if (mine === visit) busy(false); }
  });
  const toCastle = () => { forget(); $('gift').hidden = true; $('touch').hidden = !TOUCH; keys(true); game.scene.getScene('world').input.keyboard.resetKeys(); game.scene.resume('world'); };
  $('back').onclick = $('leave').onclick = toCastle;
  $('again').onclick = () => { forget(); $('gift').hidden = true; Save.data = { world: 0, hearts: [] }; Save.write(); start(0); };

  document.querySelectorAll('#touch button').forEach(el => {
    const k = el.dataset.k;
    el.onpointerdown = e => { e.preventDefault(); Input[k] = true; };
    el.onpointerup = el.onpointercancel = el.onpointerleave = () => { if (k === 'left' || k === 'right') Input[k] = false; };
  });
})();
