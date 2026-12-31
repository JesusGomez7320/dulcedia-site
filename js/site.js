// Dulce Día Cine: shared behaviour. Each block runs only if its markup is on the page.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const phone = matchMedia('(max-width: 820px)');
  const money = n => '$' + n.toLocaleString('en-US');
  const seen = (el, fn, opt) => new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting, e)), opt).observe(el);

  /* ---------- header, menu, phone bar ---------- */
  const top = $('.top'), hero = $('.hero'), burger = $('.burger'), bar = $('.bar');
  let last = scrollY;
  const onScroll = () => {
    const y = scrollY, open = document.body.classList.contains('menu');
    top.classList.toggle('solid', !hero || y > hero.offsetHeight - 90);
    if (Math.abs(y - last) > 6) { top.classList.toggle('away', !open && y > last && y > 500); last = y; }
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const menu = on => {
    document.body.classList.toggle('menu', on);
    burger.setAttribute('aria-expanded', on);
    burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
  };
  burger.addEventListener('click', () => menu(!document.body.classList.contains('menu')));
  $('.nav').addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu')) { menu(false); burger.focus(); } });
  const ask = $('#contact') || $('#waitlist');
  if (bar && ask) seen(ask, on => bar.classList.toggle('off', on), { rootMargin: '0px 0px -15% 0px' });

  /* ---------- hero ---------- */
  const h1 = $('.hero h1');
  if (h1 && !calm) {
    const words = h1.textContent.trim().split(/\s+/);
    h1.setAttribute('aria-label', words.join(' '));
    h1.replaceChildren(...words.flatMap((w, i) => {
      const o = document.createElement('span'), s = document.createElement('span');
      o.className = 'w'; o.ariaHidden = 'true'; s.textContent = w; s.style.animationDelay = i * 85 + 'ms'; o.append(s);
      if (w !== h1.dataset.u) return [o, ' '];
      // the underlined word sits in a wrapper, because the word itself is clipped while it rises
      const u = document.createElement('span'); u.className = 'pu'; u.ariaHidden = 'true';
      u.append($('#u').content.cloneNode(true));
      u.prepend(o); setTimeout(() => $('.pen', u).classList.add('in'), 600);
      return [u, ' '];
    }));
  }
  if (hero) setTimeout(() => hero.classList.add('still'), 2600);
  // Videos start only when visible, and phones get the smaller file.
  $$('video[data-src]').forEach(v => {
    const saver = navigator.connection && navigator.connection.saveData;
    if (saver || (calm && !v.hasAttribute('data-keep'))) return;
    v.muted = true;
    v.addEventListener('playing', () => v.classList.add('on'), { once: true });
    seen(v, on => {
      if (on) { if (!v.src) v.src = phone.matches && v.dataset.phone || v.dataset.src; v.play().catch(() => {}); }
      else v.pause();
    }, { rootMargin: '160px' });
  });

  /* ---------- reveals, parallax, cursor ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: .01 });
  $$('.rv').forEach(el => io.observe(el));
  // Pencil and highlighter wait until the words are comfortably on screen.
  const ink = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ink.unobserve(e.target); } }), { rootMargin: '0px 0px -16% 0px' });
  $$('main svg.pen,.hl').forEach(el => { if (!el.closest('h1[data-u]')) ink.observe(el); });
  // A fully clipped element never intersects, so curtains are watched through their parent.
  $$('.cur').forEach(el => seen(el.parentElement, on => on && el.classList.add('in'), { rootMargin: '0px 0px -12% 0px' }));

  const bands = $$('.band>img');
  if (bands.length && !calm) {
    let tick = false;
    const move = () => { tick = false; bands.forEach(i => {
      const r = i.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) i.style.transform = `translate3d(0,${((r.top + r.height / 2) / innerHeight - .5) * -r.height * .1}px,0)`;
    }); };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(move); } }, { passive: true }); move();
  }
  if (fine) {
    const cur = document.createElement('div'), dot = document.createElement('div'), root = document.documentElement;
    cur.className = 'cursor'; dot.className = 'cursor-dot'; cur.ariaHidden = dot.ariaHidden = 'true'; 
    // Wedding-day objects in the same ink as the page drawings. The dot marks the pointer: the middle of a ring, the olive in a martini.
    cur.innerHTML = '<span></span>';
    const say = cur.lastChild; document.body.append(cur, dot);
    // A different one on every page: picked at random, never the same one twice in a row.
    let last; try { last = sessionStorage.getItem('cursor'); } catch {}
    const cuts = ['solitaire', 'oval', 'emerald', 'pear', 'round', 'martini', 'champagne', 'wine', 'beer', 'heel', 'bowtie', 'watch'].filter(c => c !== last), cut = cuts[Math.floor(Math.random() * cuts.length)];
    try { sessionStorage.setItem('cursor', cut); } catch {}
    fetch(`/assets/web/cursors/${cut}.svg`).then(r => r.ok ? r.text() : '').then(s => say.insertAdjacentHTML('beforebegin', s)).catch(() => {});
    const off = () => { cur.classList.remove('on'); dot.classList.remove('on'); };
    let x = 0, y = 0, tx = 0, ty = 0, run = false;
    const go = () => {
      const k = calm ? 1 : .3; x += (tx - x) * k; y += (ty - y) * k; cur.style.transform = `translate3d(${x}px,${y}px,0)`;
      if (Math.abs(tx - x) + Math.abs(ty - y) > .3) requestAnimationFrame(go); else run = false;
    };
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      // An open dialog sits above everything else on the page, so the cursor has to live inside it.
      const home = $('dialog[open]') || document.body; if (cur.parentNode !== home) home.append(cur, dot);
      root.classList.add('own-cursor');
      tx = e.clientX; ty = e.clientY; dot.style.transform = `translate3d(${tx}px,${ty}px,0)`;
      // Typing fields keep the text cursor; embedded players draw their own.
      if (e.target.closest && e.target.closest('input:not([type=radio],[type=range],[type=checkbox]),textarea,select,iframe')) return off();
      dot.classList.add('on');
      if (!cur.classList.contains('on')) { x = tx; y = ty; cur.classList.add('on'); }
      const t = e.target.closest && e.target.closest('[data-cur],a,button,summary,.seg label');
      const txt = t && t.dataset.cur || '';
      cur.classList.toggle('lk', !!t && !txt); cur.classList.toggle('tx', !!txt); dot.classList.toggle('hid', !!txt);
      const bg = e.target.closest && e.target.closest('.coral,.ribbon,.btn,.form'); cur.classList.toggle('ink', !!bg && !txt && !bg.matches('.form,.btn.line'));
      if (say.textContent !== txt) say.textContent = txt;
      if (!run) { run = true; requestAnimationFrame(go); }
    }, { passive: true });
    root.addEventListener('mouseleave', off);
    document.addEventListener('mouseover', e => { if (e.target.tagName === 'IFRAME') off(); });
  }

  /* ---------- film players: nothing loads from YouTube/Vimeo until tapped ---------- */
  $$('.play[data-id]').forEach(b => b.addEventListener('click', () => {
    const { id, on } = b.dataset, f = document.createElement('iframe'), d = document.createElement('div');
    f.src = on === 'youtube'
      ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`
      : `https://player.vimeo.com/video/${id}?autoplay=1&title=0&byline=0&portrait=0&playsinline=1`;
    f.title = b.getAttribute('aria-label'); f.allow = 'autoplay; fullscreen; picture-in-picture'; f.allowFullscreen = true;
    d.className = b.className.replace('cur', ''); d.append(f); b.replaceWith(d); f.focus();
  }));

  /* ---------- portfolio strip + lightbox ---------- */
  const strip = $('.strip'), items = $$('.strip button, .shots button'), shown = () => items.filter(b => !b.hidden);
  let moved = 0;
  if (strip) {
    const mark = $('.track i');
    const prog = () => {
      const span = strip.scrollWidth, w = Math.min(100, strip.clientWidth / span * 100);
      mark.style.width = w + '%'; mark.style.left = strip.scrollLeft / span * 100 + '%';
    };
    strip.addEventListener('scroll', prog, { passive: true }); addEventListener('resize', prog); addEventListener('load', prog); prog();
    const by = d => strip.scrollBy({ left: d * Math.min(strip.clientWidth * .8, 900), behavior: calm ? 'auto' : 'smooth' });
    $('#folioPrev').onclick = () => by(-1); $('#folioNext').onclick = () => by(1);
    $$('[data-filter]').forEach(c => c.onclick = () => {
      $$('[data-filter]').forEach(o => o.setAttribute('aria-pressed', o === c));
      items.forEach(b => b.hidden = c.dataset.filter !== 'all' && b.dataset.k !== c.dataset.filter);
      strip.scrollLeft = 0; prog();
    });
    let down = false, sx, sl;
    strip.addEventListener('pointerdown', e => { moved = 0; if (e.pointerType === 'mouse' && !e.button) { down = true; sx = e.clientX; sl = strip.scrollLeft; } });
    addEventListener('pointermove', e => { if (down) { moved = Math.abs(e.clientX - sx); if (moved > 4) { strip.classList.add('drag'); strip.scrollLeft = sl - (e.clientX - sx); } } });
    addEventListener('pointerup', () => { down = false; strip.classList.remove('drag'); });
    strip.addEventListener('dragstart', e => e.preventDefault());
  }
  if (items.length) {
    const box = $('.box'), pic = $('img', box), cap = $('p', box); let at = 0;
    const show = i => { const l = shown(); at = (i + l.length) % l.length; const s = $('img', l[at]); pic.src = l[at].dataset.full; pic.alt = s.alt; cap.textContent = `${s.alt} · ${at + 1} of ${l.length}`; };
    items.forEach(b => b.addEventListener('click', () => { if (moved > 6) return; show(shown().indexOf(b)); box.showModal(); }));
    $('.p', box).onclick = () => show(at - 1); $('.n', box).onclick = () => show(at + 1); $('.x', box).onclick = () => box.close();
    box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
    box.addEventListener('click', e => { if (e.target === box) box.close(); });
    let tx; box.addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
    box.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 45) show(at + (d < 0 ? 1 : -1)); });
  }

  /* ---------- comparison demos ---------- */
  // The first time a demo scrolls into view the divider sweeps once, to show it can be moved.
  const slider = (box, after) => {
    const r = $('input', box); let touched = false;
    const set = v => {
      r.value = v; box.style.setProperty('--at', v + '%');
      $('.l', box).style.opacity = v < 16 ? 0 : 1; $('.r', box).style.opacity = v > 84 ? 0 : 1;
      if (after) after(+v);
    };
    r.addEventListener('input', () => { touched = true; set(r.value); });
    r.addEventListener('pointerdown', () => { touched = true; });
    if (fine) box.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) { touched = true; const b = box.getBoundingClientRect(); set(Math.max(0, Math.min(100, (e.clientX - b.left) / b.width * 100))); } });
    let done = false;
    seen(box, on => {
      if (!on || done) return; done = true;
      if (calm) return;
      const t0 = performance.now();
      const sweep = t => { if (touched) return; const p = Math.min(1, (t - t0) / 2600); set(50 + Math.sin(p * Math.PI * 2) * 34 * (1 - p * .25)); if (p < 1) requestAnimationFrame(sweep); else set(50); };
      requestAnimationFrame(sweep);
    }, { threshold: .55 });
    return set;
  };

  const edit = $('#editCompare');
  if (edit) {
    const set = slider(edit), [aft, bef] = $$('img', edit), th = $$('.thumbs button'); let i = 0, want = 0;
    const pick = async n => {
      i = (n + th.length) % th.length; const id = th[i].dataset.pair, my = ++want;
      th.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      const row = th[i].parentElement; row.scrollTo({ left: th[i].offsetLeft - row.offsetLeft - row.clientWidth / 2 + 29, behavior: calm ? 'auto' : 'smooth' });
      const [a, b] = ['A', 'B'].map(v => { const im = new Image(); im.src = `/assets/web/edit/${id}_${v}.webp`; return im; });
      await Promise.all([a.decode(), b.decode()]).catch(() => {});
      if (my !== want) return;
      aft.src = a.src; bef.src = b.src; set(50);
    };
    th.forEach((b, k) => b.onclick = () => pick(k));
    $('#editPrev').onclick = () => pick(i - 1); $('#editNext').onclick = () => pick(i + 1);
  }

  // One video file holds RAW and graded side by side, so both halves always stay in sync.
  $$('.vcmp').forEach(box => {
    const cv = $('canvas', box), g = cv.getContext('2d', { alpha: false }), v = document.createElement('video');
    v.muted = v.loop = v.playsInline = true; v.preload = 'none';
    let pos = 50, raf, want = false;
    const btn = $('#' + box.dataset.btn);
    const paint = () => {
      if (v.readyState < 2) return;
      const hw = v.videoWidth / 2, h = v.videoHeight, W = cv.width, H = cv.height, cut = W * pos / 100;
      g.drawImage(v, hw, 0, hw, h, 0, 0, W, H);
      if (cut < W) { g.save(); g.beginPath(); g.rect(cut, 0, W, H); g.clip(); g.drawImage(v, 0, 0, hw, h, 0, 0, W, H); g.restore(); }
      cv.style.visibility = 'visible';
    };
    slider(box, p => { pos = p; paint(); });
    const loop = () => { paint(); if (!v.paused) raf = requestAnimationFrame(loop); };
    const label = () => { btn.textContent = v.paused ? 'Play motion' : 'Pause motion'; };
    v.addEventListener('playing', () => { cancelAnimationFrame(raf); loop(); label(); }); v.addEventListener('pause', label);
    const start = () => { if (!v.src) v.src = box.dataset.v; v.play().catch(() => {}); };
    btn.onclick = () => { want = v.paused; want ? start() : v.pause(); };
    want = !calm;
    seen(box, on => { on && want ? start() : v.pause(); }, { threshold: .25 });
  });

  /* ---------- content page: wide to vertical ---------- */
  const morph = $('.morph');
  if (morph) {
    const tabs = $$('[data-fmt]'); let auto = true;
    const fmt = k => { morph.classList.toggle('tall', k === 'tall'); tabs.forEach(t => t.setAttribute('aria-pressed', t.dataset.fmt === k)); };
    tabs.forEach(t => t.onclick = () => { auto = false; fmt(t.dataset.fmt); });
    seen(morph, on => { if (on && auto) { auto = false; setTimeout(() => fmt('tall'), 1400); } }, { threshold: .6 });
  }

  /* ---------- music: plays with sound, only when tapped ---------- */
  const tunes = $('.tunes');
  if (tunes) {
    const v = $('video', tunes), stage = $('.stage', tunes), tap = $('.tap', tunes), pp = $('.pp', tunes), seek = $('input', tunes), time = $('time', tunes);
    const tabs = $$('[data-tune]', tunes), cols = $$('.bars i', tunes), cap = $('.cap', tunes); let cur = tabs[0], raf, ask = 0, jump = null;
    const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const secs = b => b.dataset.len.split(':').reduce((m, s) => m * 60 + +s, 0);
    const paint = p => { cols.forEach((c, i) => c.classList.toggle('past', p > 0 && i / cols.length < p)); seek.value = p * 1000; const s = p * secs(cur); seek.setAttribute('aria-valuetext', `${clock(s)} of ${cur.dataset.len}`); time.textContent = p ? clock(s) : cur.dataset.len; };
    const tick = () => { if (v.duration && jump === null) paint(v.currentTime / v.duration); if (!v.paused) raf = requestAnimationFrame(tick); };
    const label = () => { const on = !v.paused; tunes.classList.toggle('playing', on); [tap, pp].forEach(b => b.setAttribute('aria-label', on ? 'Pause' : 'Play with sound')); tap.dataset.cur = on ? 'Pause' : 'Listen'; };
    const play = () => { if (!v.getAttribute('src')) v.src = `/assets/web/music/${cur.dataset.tune}.mp4`; v.muted = false; v.play().catch(() => {}); };
    const flip = () => v.paused ? play() : v.pause();
    tap.onclick = pp.onclick = flip;
    v.addEventListener('play', () => { label(); cancelAnimationFrame(raf); tick(); });
    v.addEventListener('pause', label);
    v.addEventListener('ended', () => { v.currentTime = 0; paint(0); });
    v.addEventListener('loadedmetadata', () => { if (jump !== null) { v.currentTime = jump * v.duration; jump = null; } });
    seek.addEventListener('input', () => { const p = seek.value / 1000; if (v.duration) v.currentTime = p * v.duration; else { jump = p; play(); } paint(p); });
    tabs.forEach(b => b.addEventListener('click', () => {
      if (b === cur) return void flip();
      cur = b; jump = null; const my = ++ask; v.pause();
      tabs.forEach(t => { t.setAttribute('aria-pressed', t === b); t.closest('li').classList.toggle('on', t === b); });
      stage.classList.add('swap'); stage.classList.toggle('tall', b.dataset.tall === '1');
      cap.textContent = b.dataset.cap; v.setAttribute('aria-label', b.dataset.alt);
      b.dataset.p.split(',').forEach((h, i) => cols[i].style.height = h + '%');
      v.poster = `/assets/web/music/${b.dataset.tune}.webp`; v.src = `/assets/web/music/${b.dataset.tune}.mp4`; paint(0);
      play();   // started inside the tap, so phones allow the sound
      setTimeout(() => { if (my === ask) stage.classList.remove('swap'); }, calm ? 0 : 380);
      if (phone.matches && stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    }));
    seen(tunes, on => { if (!on) v.pause(); });
    document.addEventListener('click', e => { if (e.target.closest('.play')) v.pause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) v.pause(); });
  }

  /* ---------- photobooth ---------- */
  const go = $('#boothGo');
  if (go) {
    const lens = $('.lens'), flash = $('.flash'), strip = $('.pstrip'), pics = go.dataset.pics.split(',');
    const wait = ms => new Promise(r => setTimeout(r, ms));
    go.onclick = async () => {
      go.disabled = true; strip.classList.remove('go');
      const four = [...pics].sort(() => Math.random() - .5).slice(0, 4);
      four.forEach((p, i) => $$('img', strip)[i].src = p);
      for (const n of [3, 2, 1]) { lens.textContent = n; await wait(calm ? 200 : 700); }
      for (const p of four) {
        const im = new Image(); im.src = p; im.alt = ''; await im.decode().catch(() => {}); lens.replaceChildren(im);
        if (!calm) { flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); }
        await wait(620);
      }
      strip.classList.add('go'); await wait(calm ? 100 : 2700); go.textContent = 'Take another strip'; go.disabled = false;
    };
  }

  /* ---------- packages ---------- */
  $$('[data-tab]').forEach(t => t.onclick = () => {
    $$('[data-tab]').forEach(o => { const on = o === t; o.setAttribute('aria-pressed', on); $('#' + o.dataset.tab).hidden = !on; });
    $('#' + t.dataset.tab).querySelectorAll('.rv').forEach(e => e.classList.add('in'));
  });

  /* ---------- Pinterest: accept a board, not a pin, a profile or a search ---------- */
  window.pinBoard = raw => {
    let u = raw.trim(); if (!u) return {};
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    let l; try { l = new URL(u); } catch { return { error: 'That doesn’t look like a link. Copy it from Pinterest and try again.' }; }
    if (/^(www\.)?pin\.it$/.test(l.hostname) && l.pathname.length > 1) return { url: 'https://pin.it' + l.pathname };
    if (!/(^|\.)pinterest\.(com|ca|co\.uk|com\.au|com\.mx|[a-z]{2})$/.test(l.hostname)) return { error: 'This spot is just for a Pinterest board link.' };
    const p = l.pathname.split('/').filter(Boolean);
    if (p[0] === 'pin') return { error: 'That’s a single pin. Open your board and copy the board’s link.' };
    if (p.length < 2 || /^(search|ideas|today|settings|_.*)$/.test(p[0]) || /^_/.test(p[1])) return { error: 'We need the link to one board. Open your board, tap Share, then Copy link.' };
    return { url: `https://${l.hostname}/${p.join('/')}/` };
  };

  /* ---------- inquiry form ---------- */
  const form = $('form[name=inquire]');
  const attach = (base, extras, total, service) => {
    if (!form) return;
    $('#builder_base').value = base; $('#builder_addons').value = extras; $('#builder_total').value = total;
    const got = $('.got'); got.hidden = !base && !extras;
    $('.got span').textContent = [base, extras].filter(Boolean).join(', ') + (total && !base.includes(total) || extras ? `. Estimate: ${total}` : '');
    if (service) { const r = $$('input[name=service]', form).find(i => i.value === service); if (r) r.checked = true; }
  };
  const toForm = (id = 'name') => { const song = id === 'song'; $(song ? '#song' : '#contact').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: song ? 'center' : 'start' }); setTimeout(() => $('#' + id).focus({ preventScroll: true }), calm ? 0 : 900); };
  if (form) {
    $('.got button').onclick = () => attach('', '', '');
    $$('[data-pick]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); attach(b.dataset.pick, '', b.dataset.total, b.dataset.service); toForm(); }));
    $$('[data-song]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); toForm('song'); }));
    const d = $('.datebar');
    if (d) d.addEventListener('submit', e => { e.preventDefault(); $('#date').value = $('input', d).value; toForm(); });
    const want = new URLSearchParams(location.search).get('service');
    if (want) $$('input[name=service]', form).forEach(i => { if (i.value === want) i.checked = true; });
    // Photo picks from the planner. They're offered here, and go along only if the couple ticks the box.
    const box = $('.sendpicks'), tick = $('#sendpicks'), pin = $('#pinterest'), pinf = $('.pinf'), always = !pinf.hidden; let picks = { shots: [], board: '' }, put = '';
    const sync = () => {
      const { shots, board } = picks, on = tick.checked && !box.hidden;
      $('#shots_they_like').value = on ? shots.map(s => s.t).join(', ') : '';
      $('#shot_photos').value = on ? shots.map(s => new URL(s.src, location.origin).href).join('\n') : '';
      if (on && board && (!pin.value || pin.value === put)) pin.value = put = board;
      else if ((!on || !board) && put && pin.value === put) pin.value = put = '';
      pin.setCustomValidity(''); pinf.hidden = !always && !pin.value;
    };
    const paint = p => {
      picks = { shots: Array.isArray(p.shots) ? p.shots.filter(s => s && typeof s.t === 'string' && /^\/assets\/web\/[\w/-]+\.webp$/.test(s.src)) : [], board: window.pinBoard(String(p.board || '')).url || '' };
      const n = picks.shots.length; box.hidden = !n && !picks.board; if (box.hidden) tick.checked = false;
      $('span', box).textContent = `Include ${[n && `the ${n === 1 ? 'photo' : n + ' photos'} we picked`, picks.board && 'our Pinterest board'].filter(Boolean).join(' and ')}`;
      $('.thumbs', box).replaceChildren(...picks.shots.map(s => { const i = new Image(); i.src = s.src; i.alt = i.title = s.t; return i; })); sync();
    };
    tick.addEventListener('change', sync);
    addEventListener('picks', e => paint(e.detail));
    addEventListener('sendpicks', () => { tick.checked = true; sync(); toForm(); });
    try { const p = JSON.parse(localStorage.getItem('dulcedia-picks')); if (p) paint(p); } catch {}
    pin.addEventListener('input', () => pin.setCustomValidity(''));
    pin.addEventListener('change', () => { const v = window.pinBoard(pin.value); if (v.url) pin.value = v.url; pin.setCustomValidity(v.error || ''); if (v.error) pin.reportValidity(); });
    form.addEventListener('submit', () => { try { sessionStorage.setItem('inquirySent', '1'); } catch (_) {} });
  }
  $$('input[type=date]').forEach(i => { const n = new Date(); i.min = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; });

  /* ---------- build your day: edit prices here ---------- */
  const build = $('.build');
  if (build) {
    const FILM = { 6: [1500, 2300], 8: [1800, 2600], 12: [2300, 3200] };   // [1 videographer, 2 videographers]
    const PHOTO = { 6: [1200, 1800], 8: [1500, 2100], 12: [1900, 2600] };  // [1 photographer, 2 photographers]
    const HOUR = { film: [200, 300], photo: [150, 250] };
    const EXTRAS = [
      { k: 'reels', name: 'Vertical highlight reel', note: 'Short social media edit. One is $550, two are $850.', max: 2, cost: n => [0, 550, 850][n] },
      { k: 'film', name: 'Wedding highlight film', note: 'A cinematic 3–4 minute film. $750.', max: 1, cost: n => n * 750 },
      { k: 'doc', name: 'Documentary edit', note: 'Longer moments, such as the ceremony and speeches. $850.', max: 1, cost: n => n * 850 },
      { k: 'conv', name: 'Vertical conversion', note: 'Your film reframed for phones. $200.', max: 1, cost: n => n * 200 },
      { k: 'drone', name: 'Drone coverage', note: '$350.', max: 1, cost: n => n * 350 },
      { k: 'fh', name: 'Extra film hour', max: 4, on: s => s.fh > 0 && s.fh < 12, cost: (n, s) => n * HOUR.film[s.fc - 1], live: s => `${money(HOUR.film[s.fc - 1])} per hour with ${s.fc} videographer${s.fc > 1 ? 's' : ''}.` },
      { k: 'ph', name: 'Extra photo hour', max: 4, on: s => s.ph > 0 && s.ph < 12, cost: (n, s) => n * HOUR.photo[s.pc - 1], live: s => `${money(HOUR.photo[s.pc - 1])} per hour with ${s.pc} photographer${s.pc > 1 ? 's' : ''}.` },
      { k: 'roll', name: '35mm film photography', note: 'Three rolls of real film. $350.', max: 1, cost: n => n * 350 },
      { k: 'more', name: 'Additional film roll', note: '$65 each.', max: 5, on: (s, q) => q.roll > 0, cost: n => n * 65 }
    ];
    const q = Object.fromEntries(EXTRAS.map(e => [e.k, 0])), list = $('#extras'), bl = $('.bar'); let shownTotal = 0, out = {}, near = false;
    list.innerHTML = EXTRAS.map(e => `<div class="ex" data-k="${e.k}"><div><strong>${e.name}</strong><span class="soft">${e.note || ''}</span></div><div class="step"><button type="button" data-d="-1" aria-label="Remove ${e.name}">−</button><output>0</output><button type="button" data-d="1" aria-label="Add ${e.name}">+</button></div></div>`).join('');
    const val = n => +$(`input[name=${n}]:checked`, build).value;
    const hrs = h => h === 12 ? 'All day (up to 12 hours)' : h + ' hours';
    const barHome = bl ? bl.innerHTML : '';
    const paintBar = () => { if (!bl) return; bl.innerHTML = near && out.total ? `<p>Your estimate<b>${money(out.total)}</b></p><button class="btn" type="button">Send with inquiry</button>` : barHome; const b = $('button', bl); if (b) b.onclick = send; };
    const count = to => {
      const el = $('#total'), from = shownTotal, t0 = performance.now(); shownTotal = to;
      if (calm) return void (el.textContent = money(to));
      const f = t => { if (shownTotal !== to) return; const p = Math.min(1, (t - t0) / 500); el.textContent = money(Math.round(from + (to - from) * (1 - (1 - p) ** 3))); if (p < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    };
    const sync = () => {
      const s = { fh: val('fh'), fc: val('fc'), ph: val('ph'), pc: val('pc') }, base = [], ex = []; let total = 0;
      $('#filmCrew').hidden = !s.fh; $('#photoCrew').hidden = !s.ph;
      if (s.fh) { const c = FILM[s.fh][s.fc - 1]; base.push([`Film: ${hrs(s.fh)}, ${s.fc} videographer${s.fc > 1 ? 's' : ''}`, c]); }
      if (s.ph) { const c = PHOTO[s.ph][s.pc - 1]; base.push([`Photo: ${hrs(s.ph)}, ${s.pc} photographer${s.pc > 1 ? 's' : ''}`, c]); }
      EXTRAS.forEach(e => {
        const row = $(`[data-k=${e.k}]`, list), ok = !e.on || e.on(s, q); if (!ok) q[e.k] = 0; row.hidden = !ok; if (!ok) return;
        if (e.live) $('.soft', row).textContent = e.live(s);
        $('output', row).textContent = q[e.k]; const [a, b] = $$('button', row); a.disabled = !q[e.k]; b.disabled = q[e.k] >= e.max;
        if (q[e.k]) ex.push([e.name + (q[e.k] > 1 ? ` × ${q[e.k]}` : ''), e.cost(q[e.k], s)]);
      });
      [...base, ...ex].forEach(r => total += r[1]);
      $('#sumList').replaceChildren(...[...base, ...ex].map(([a, b]) => { const li = document.createElement('li'), x = document.createElement('span'), y = document.createElement('span'); x.textContent = a; y.textContent = money(b); li.append(x, y); return li; }));
      $('#sumEmpty').hidden = !!total; $('#sendBuild').disabled = !total; count(total);
      const f = l => l.map(r => `${r[0]} (${money(r[1])})`).join(', ');
      out = { base: f(base), ex: f(ex), total, svc: s.fh && s.ph ? 'Photo and film' : s.fh ? 'Film' : s.ph ? 'Photo' : '' }; paintBar();
    };
    function send() { attach(out.base, out.ex, money(out.total), out.svc); toForm(); }
    build.addEventListener('change', sync);
    list.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const k = b.closest('.ex').dataset.k, m = EXTRAS.find(x => x.k === k).max; q[k] = Math.max(0, Math.min(m, q[k] + +b.dataset.d)); sync(); });
    $('#sendBuild').onclick = send;
    $('#clearBuild').onclick = () => { Object.keys(q).forEach(k => q[k] = 0); $$('input', build).forEach(i => i.checked = i.defaultChecked); sync(); };
    seen(build, on => { near = on; paintBar(); });
    sync();
  }
})();
