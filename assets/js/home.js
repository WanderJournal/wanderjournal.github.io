/* Wander Journal — home page: intro, product film, flip-through, page explorer, prompts and colour picker.
   Plain JavaScript, no dependencies. Shop settings (payment links, sale code) come from assets/js/config.js. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var site = doc.querySelector('.site');
  if (!site) return;
  var calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var config = window.WJ_CONFIG || {};
  var links = config.paymentLinks || {};
  var promo = config.promo || {};
  var $ = function (sel, el) { return (el || doc).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(sel)); };
  var now = function () { return window.performance ? performance.now() : Date.now(); };

  /* ---------- Sale wording, code, prices and end date, from config.js ---------- */
  var code = String(promo.code || '').toUpperCase();
  if (code) $$('[data-code]').forEach(function (el) { el.textContent = code; });
  if (promo.title) $$('[data-sale-title]').forEach(function (el) { el.textContent = promo.title; });
  if (promo.text) $$('[data-sale-text]').forEach(function (el) { el.textContent = promo.text; });
  var pct = parseFloat((String(promo.text || '').match(/(\d+(?:\.\d+)?)\s*%/) || [])[1]);
  if (pct > 0 && pct < 100) {
    $$('[data-sale-pct]').forEach(function (el) { el.textContent = pct + '%'; });
    $$('[data-sale-price]').forEach(function (el) {
      var v = +el.getAttribute('data-sale-price') * (1 - pct / 100);
      el.textContent = '$' + (Math.abs(v - Math.round(v)) < .005 ? String(Math.round(v)) : v.toFixed(2));
    });
  } else {
    // No percentage in the sale text: leave out the worked-out prices and the seals
    $$('.sale, .seal').forEach(function (el) { el.hidden = true; });
    $$('[data-sale-price]').forEach(function (el) { var line = el.closest('.x-only'); if (line && !line.classList.contains('coupon')) line.hidden = true; });
  }
  if (promo.ends) {
    var endDay = new Date(promo.ends + 'T00:00:00');
    if (!isNaN(endDay)) {
      var endText = endDay.toLocaleDateString('en-AU', { day: 'numeric', month: 'long' });
      $$('[data-ends]').forEach(function (el) { el.textContent = endText; });
    }
  }

  /* ---------- Entrance animations ---------- */
  function restart() {
    site.classList.remove('go');
    void site.offsetWidth;
    site.classList.add('go');
  }

  /* ---------- Intro (once per visit; skippable; replay from the footer) ---------- */
  var intro = $('.hm-intro');
  var introParent = intro ? intro.parentNode : null;
  var introNext = intro ? intro.nextSibling : null;
  var introTimer = 0;
  var hT0 = now() + (root.classList.contains('has-intro') ? 1900 : 0);
  function dropIntroLater() {
    clearTimeout(introTimer);
    introTimer = setTimeout(function () { if (intro && intro.parentNode) intro.parentNode.removeChild(intro); }, 3300);
  }
  if (intro) {
    if (root.classList.contains('has-intro')) dropIntroLater();
    else intro.parentNode.removeChild(intro);
  }
  function skipIntro() {
    clearTimeout(introTimer);
    if (intro && intro.parentNode) intro.parentNode.removeChild(intro);
    root.classList.remove('has-intro');
    root.classList.add('no-intro');
    hT0 = now(); hold = 0;
    setShot(0, true);
    restart();
  }
  function replayIntro() {
    try { window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    if (!intro || calm) return;
    root.classList.remove('no-intro');
    root.classList.add('has-intro');
    if (!intro.parentNode) introParent.insertBefore(intro, introNext);
    hT0 = now() + 1900; hold = 0;
    setShot(0, true);
    restart();
    dropIntroLater();
  }

  /* ---------- Product film (three shots with a reel) ---------- */
  var PLAY = 'M8 5v14l11-7z', PAUSE = 'M7 5h3v14H7zM14 5h3v14h-3z';
  var shots = $$('.shot'), segs = $$('.seg'), caps = $$('.subs p'), rbtn = $('.rbtn');
  var shot = 0, hplay = !calm, hold = 0;
  function setShot(i, first) {
    shot = i;
    shots.forEach(function (el, k) { el.classList.toggle('on', k === i); });
    site.classList.remove('s0', 's1', 's2');
    site.classList.add('s' + i);
    site.classList.toggle('warm', !!first);
    segs.forEach(function (b, k) {
      b.classList.toggle('on', k === i);
      b.classList.toggle('done', k < i);
      b.setAttribute('aria-current', k === i ? 'true' : 'false');
    });
    var bar = segs[i] && segs[i].querySelector('b');
    if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
    caps.forEach(function (p, k) { p.style.opacity = k === i ? '1' : '0'; });
  }
  function setPlaying(on) {
    hplay = on;
    site.classList.toggle('paused', !on);
    if (rbtn) {
      rbtn.setAttribute('aria-label', on ? 'Pause the product film' : 'Play the product film');
      var path = rbtn.querySelector('path');
      if (path) path.setAttribute('d', on ? PAUSE : PLAY);
    }
  }
  segs.forEach(function (b, k) { b.addEventListener('click', function () { hold = 0; setShot(k); }); });
  if (rbtn) rbtn.addEventListener('click', function () { setPlaying(!hplay); });
  if (calm) setPlaying(false);

  /* ---------- Pointer light and parallax ---------- */
  function track(el) {
    if (!el) return;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, st = el.style;
      st.setProperty('--mx', x + 'px'); st.setProperty('--my', y + 'px');
      st.setProperty('--tx', (x / r.width - .5).toFixed(3)); st.setProperty('--ty', (y / r.height - .5).toFixed(3));
    });
  }
  var hero = $('.hm-hero'), pick = $('.pick');
  track(hero); track(pick);

  /* ---------- Flip-through ---------- */
  var film = $('.film');
  var leaves = film ? $$('.leaf', film) : [];
  var cam = film ? $('.cam', film) : null;
  var base = film ? $('.base', film) : null;
  var scenes = film ? $$('.cap p', film) : [];
  var dots = film ? $$('.dot', film) : [];
  var ctl = film ? $('.ctl', film) : null;
  var view = film ? $('.view', film) : null;
  var step = calm ? 2 : 0, playing = !calm, held = 0;
  var p = [0, 0, 0, 0], dir = [1, 1, 1, 1], camView = null, ox = 0, oy = 0, fd = null;
  function setStep(i) {
    step = i;
    scenes.forEach(function (el, k) { el.style.opacity = k === i ? '1' : '0'; el.style.transform = k === i ? 'none' : 'translateY(14px)'; });
    dots.forEach(function (b, k) {
      b.setAttribute('aria-current', k === i ? 'true' : 'false');
      var dot = b.querySelector('i'); if (dot) dot.style.background = k === i ? '#f2a9bc' : '#6d5a68';
    });
  }
  function setFilmPlaying(on) { playing = on; if (ctl) ctl.textContent = on ? 'Pause' : 'Play'; }
  dots.forEach(function (b, k) { b.addEventListener('click', function () { held = 0; setStep(k); setFilmPlaying(false); }); });
  if (ctl) ctl.addEventListener('click', function () { held = 0; setFilmPlaying(!playing); });
  if (film) { setStep(step); setFilmPlaying(playing); }
  if (view) {
    view.addEventListener('pointerdown', function (e) { try { view.setPointerCapture(e.pointerId); } catch (er) {} fd = { x: e.clientX, y: e.clientY, ox: ox, oy: oy }; });
    view.addEventListener('pointermove', function (e) {
      if (!fd) return;
      ox = Math.max(-35, Math.min(35, fd.ox + (e.clientX - fd.x) * .15));
      oy = Math.max(-16, Math.min(16, fd.oy - (e.clientY - fd.y) * .08));
    });
    var drop = function () { fd = null; };
    view.addEventListener('pointerup', drop);
    view.addEventListener('pointercancel', drop);
  }
  var ease = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  function filmFrame(t, dt) {
    if (!film) return;
    var r = film.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    if (playing) {
      held += dt;
      if (held > [3, 4.5, 6, 6, 4.5][step]) { held = 0; setStep((step + 1) % 5); }
    }
    leaves.forEach(function (lf, i) {
      var goal = i < step ? 1 : 0, sp = dt / (1.5 + i * .13);
      if (calm) p[i] = goal;
      var before = i ? p[i - 1] : 1, after = i < 3 ? p[i + 1] : 0;
      if (p[i] < goal && (before === 1 || before - p[i] > .2)) { p[i] = Math.min(1, p[i] + sp); dir[i] = 1; }
      else if (p[i] > goal && (after === 0 || p[i] - after > .2)) { p[i] = Math.max(0, p[i] - sp); dir[i] = -1; }
      var e = ease(p[i]), lift = Math.sin(Math.PI * e), c = i ? lift * 8 * dir[i] : 0;
      var a = Math.max(-180, Math.min(0, -180 * e - 1.5 * c));
      lf.style.setProperty('--a', a.toFixed(2) + 'deg');
      lf.style.setProperty('--c', c.toFixed(2) + 'deg');
      lf.style.setProperty('--sh', (lift * .22).toFixed(3));
      lf.style.setProperty('--z', ((4 - i) * 1.6 * (1 - e) + (i + 1) * 1.6 * e).toFixed(2) + 'px');
    });
    if (!fd) { var k2 = Math.pow(.2, dt); ox *= k2; oy *= k2; }
    var w = base ? base.offsetWidth : 300;
    var small = window.innerWidth < 700;
    var targets = [[1.12, 40, -16, -.5, 0], [1.08, 34, 5, 0, 0], small ? [1.35, 22, 2, .5, .1] : [1.5, 24, 5, .42, .06], small ? [1.35, 20, -2, .5, -.1] : [1.32, 22, -5, -.12, .02], [1.1, 42, -7, 0, 0]];
    var go = targets[step];
    if (!camView || calm) camView = go.slice();
    var k = 1 - Math.exp(-dt * 1.5);
    camView = camView.map(function (v, i) { return v + (go[i] - v) * k; });
    var v = camView, d = calm ? 0 : t / 1000;
    if (cam) cam.style.transform = 'scale(' + v[0].toFixed(4) + ') rotateX(' + (v[1] + oy + Math.sin(d * .5) * 2).toFixed(3) + 'deg) rotateY(' + (ox + Math.sin(d * .37) * 4).toFixed(3) + 'deg) rotateZ(' + (v[2] + Math.sin(d * .29) * 1.5).toFixed(3) + 'deg) translate(' + (v[3] * w).toFixed(2) + 'px,' + (v[4] * w * 1.45).toFixed(2) + 'px)';
  }

  /* ---------- Page explorer ---------- */
  var SPOTS = [[25, 27, 36, 34], [74, 29, 40, 33], [44, 51.5, 66, 7], [40, 72, 60, 17], [53.5, 95, 46, 6]];
  var focus = $('.focus'), spot = 0;
  function setSpot(i) {
    if (i === spot) return;
    spot = i;
    $$('[data-act="spot"]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-i') === i ? 'true' : 'false'); });
    if (focus) {
      var s = SPOTS[i];
      focus.style.setProperty('--fx', s[0] + '%'); focus.style.setProperty('--fy', s[1] + '%');
      focus.style.setProperty('--fw', s[2] + '%'); focus.style.setProperty('--fh', s[3] + '%');
    }
  }
  $$('[data-act="spot"]').forEach(function (b) {
    var i = +b.getAttribute('data-i');
    b.addEventListener('click', function () { setSpot(i); });
    b.addEventListener('pointerenter', function () { setSpot(i); });
  });

  /* ---------- Prompt cards ---------- */
  var PROMPTS = [['Ask them', 'If I visited your hometown, what’s the first thing you’d show me?'], ['Ask yourself', 'Where do I imagine this person one year from now?'], ['Ask them', 'How are you growing through this journey?'], ['Ask yourself', 'Did they give me any advice? If not, what would they give?'], ['Ask yourself', 'How has this person inspired me in any way?'], ['Ask yourself', 'Did I learn any new words or phrases from them?']];
  var card3 = $('.card3'), pulls = 0, deckNo = $('[data-deck-no]');
  var pullBtn = $('[data-act="pull"]');
  if (pullBtn && card3) {
    pullBtn.addEventListener('click', function () {
      pulls += 1;
      var i = pulls % PROMPTS.length, face = $(pulls % 2 ? '.cf.back' : '.cf.front', card3);
      $('.kind', face).textContent = PROMPTS[i][0];
      $('p', face).textContent = PROMPTS[i][1];
      card3.style.transform = 'rotateY(' + pulls * 180 + 'deg)';
      if (deckNo) deckNo.textContent = String(i + 1);
    });
  }

  /* ---------- Colour picker and the 3D journal ---------- */
  var COLOURS = { Pink: '#dde5c9', Green: '#f6d6dd', Blue: '#f5e3d3', Grey: '#d5e1f1' };
  var spin = $('.spin'), stage = $('.stage'), turns = 0, swapTimer = 0;
  var pickedName = $('[data-picked]'), pickBuy = $('[data-pick-buy]');
  function payLink(key) {
    var url = String(links[key] || '').trim();
    return /^https:\/\//i.test(url) ? url : '';
  }
  function setPickBuy(name) {
    if (!pickBuy) return;
    var url = payLink('wander-journal-' + name.toLowerCase());
    if (url) { pickBuy.setAttribute('href', url); pickBuy.removeAttribute('aria-disabled'); }
    else { pickBuy.setAttribute('href', 'wander-journal.html?colour=' + name.toLowerCase()); }
  }
  $$('[data-act="colour"]').forEach(function (b) {
    b.addEventListener('click', function () {
      var name = b.getAttribute('data-name');
      $$('[data-act="colour"]').forEach(function (o) {
        var on = o === b;
        o.setAttribute('aria-pressed', on ? 'true' : 'false');
        o.style.boxShadow = on ? '0 0 0 3px ' + COLOURS[o.getAttribute('data-name')] + ', 0 0 0 5px #34262c' : '0 0 0 1px #34262c33';
      });
      turns += 1;
      if (spin) spin.style.transform = 'rotateY(' + turns * 360 + 'deg)';
      if (pick) pick.style.background = COLOURS[name];
      if (pickedName) pickedName.textContent = name;
      setPickBuy(name);
      clearTimeout(swapTimer);
      swapTimer = setTimeout(function () {
        var src = b.getAttribute('data-src');
        $$('.bx img').forEach(function (img, k) { img.src = src; if (!k) img.alt = name + ' linen Wander Journal'; });
      }, calm ? 0 : 260);
    });
  });
  setPickBuy('Pink');
  var dr = 0, sv = 0, sd = null, lastMove = 0;
  if (stage) {
    stage.addEventListener('pointerdown', function (e) { try { stage.setPointerCapture(e.pointerId); } catch (er) {} sd = { x: e.clientX, a: dr }; sv = 0; lastMove = now(); });
    stage.addEventListener('pointermove', function (e) {
      if (!sd) return;
      var a = sd.a + (e.clientX - sd.x) * .7, t = now();
      sv = (a - dr) / Math.max(.008, (t - lastMove) / 1000); lastMove = t; dr = a;
      stage.style.setProperty('--dr', a.toFixed(2) + 'deg');
    });
    var release = function () { sd = null; sv = Math.max(-900, Math.min(900, sv)); };
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
  }

  /* ---------- Copy the sale code ---------- */
  var COPY_ICON = 'M9 9h11v11H9zM5 15V4h11', DONE_ICON = 'M5 12.5l4.5 4.5L19 7.5';
  $$('[data-act="copy"]').forEach(function (b) {
    var label = $('[data-copy-label]', b), icon = $('path', b), timer = 0;
    b.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).catch(function () {});
      if (label) label.textContent = 'Copied';
      if (icon) icon.setAttribute('d', DONE_ICON);
      clearTimeout(timer);
      timer = setTimeout(function () { if (label) label.textContent = 'Copy code'; if (icon) icon.setAttribute('d', COPY_ICON); }, 2400);
    });
  });

  /* ---------- Shop cards tilt towards the pointer ---------- */
  $$('.cut').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height, st = el.style;
      st.setProperty('--ry', ((px - .5) * 14).toFixed(2) + 'deg'); st.setProperty('--rx', ((.5 - py) * 10).toFixed(2) + 'deg');
      st.setProperty('--gx', (px * 100).toFixed(1) + '%'); st.setProperty('--gy', (py * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', function () { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- Buttons ---------- */
  $$('[data-act="skip"]').forEach(function (b) { b.addEventListener('click', skipIntro); });
  $$('[data-act="replay"]').forEach(function (b) { b.addEventListener('click', replayIntro); });

  /* ---------- One loop for the film, the reel, scrolling and the spin ---------- */
  var reveals = $$('.rv'), progress = $('.prog i'), last = now(), lastSp, lastPg;
  function frame(t) {
    var dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t;
    if (hplay && !calm && t > hT0) { hold += dt; if (hold > 6.5) { hold = 0; setShot((shot + 1) % 3); } }
    var ih = window.innerHeight;
    if (hero) {
      var hr = hero.getBoundingClientRect(), sp = calm ? 0 : Math.max(0, Math.min(1, -hr.top / hr.height));
      if (lastSp === undefined || Math.abs(sp - lastSp) > .002) { lastSp = sp; hero.style.setProperty('--sp', sp.toFixed(3)); }
    }
    if (progress) {
      var de = doc.documentElement, pg = Math.max(0, Math.min(1, (window.scrollY || de.scrollTop || 0) / Math.max(1, de.scrollHeight - ih)));
      if (lastPg === undefined || Math.abs(pg - lastPg) > .001) { lastPg = pg; progress.style.setProperty('--pg', pg.toFixed(4)); }
    }
    reveals.forEach(function (el) {
      var top = el.getBoundingClientRect().top;
      var v = calm ? 1 : Math.max(0, Math.min(1, (ih - top - (+el.getAttribute('data-d') || 0) * 50) / (ih * .28)));
      if (el._rv === undefined || Math.abs(v - el._rv) > .004) { el._rv = v; el.style.setProperty('--rv', v.toFixed(3)); }
    });
    if (!sd && Math.abs(sv) > 2 && stage) {
      dr += sv * dt; sv *= Math.pow(.05, dt);
      stage.style.setProperty('--dr', dr.toFixed(2) + 'deg');
    }
    filmFrame(t, dt);
    window.requestAnimationFrame(frame);
  }
  setShot(0, root.classList.contains('has-intro'));
  if (calm) setPlaying(false);
  window.requestAnimationFrame(frame);
})();
