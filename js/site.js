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
    // An engagement ring in the same ink as the page drawings: the band circles the pointer, the stone sits on top.
    cur.innerHTML = '<svg viewBox="0 0 100 124"><path class="gem" d="M33 7L67 6L81 21L51 44L20 22Z"/><path fill-rule="evenodd" d="M61.5 114.1Q58.6 114.5 57.1 114.2Q55.7 114 54.3 114Q53 113.9 51.6 113.7Q50.3 113.4 49 112.9Q47.7 112.3 46.4 112.1Q45.1 112 43.8 112.1Q42.4 112.1 41.2 111.5Q40 110.8 38.7 110.4Q37.4 110.1 36.2 109.4Q35 108.8 33.6 108.5Q32.1 108.2 30.9 107.5Q29.7 106.9 28.8 105.8Q27.8 104.8 26.6 104Q25.5 103.2 24.3 102.4Q23.1 101.6 22.6 100.2Q22 98.8 21 97.8Q20 96.8 19.2 95.7Q18.3 94.6 17.8 93.3Q17.3 91.9 17.2 90.5Q17.2 89 16.5 87.8Q15.9 86.5 16 85.1Q16.2 83.6 16.1 82.3Q16 81 16.1 79.7Q16.2 78.4 16.8 77.1Q17.4 75.8 17.3 74.5Q17.2 73.2 16.9 71.7Q16.6 70.3 16.7 68.9Q16.7 67.4 17 66Q17.2 64.5 18.2 63.5Q19.2 62.4 19.8 61.2Q20.4 59.9 21.7 59.2Q23 58.4 23.9 57.3Q24.7 56.2 25.8 55.4Q26.9 54.6 28.2 54Q29.5 53.5 30.5 52.6Q31.5 51.7 32.7 51.1Q33.8 50.4 35 49.7Q36.2 49 37.3 48.2Q38.5 47.3 39.7 46.7Q41 46 42.4 46Q43.8 45.9 45.2 45.8Q46.6 45.6 48 46.1Q49.4 46.6 50.7 46.2Q52.1 45.8 53.4 46.2Q54.8 46.5 56.1 46.5Q57.5 46.5 58.9 46.3Q60.4 46 61.8 46.2Q63.2 46.4 64.5 47.1Q65.7 47.7 67.1 48.1Q68.5 48.4 69.6 49.4Q70.7 50.3 71.8 51.2Q72.9 52 73.7 53.3Q74.4 54.6 75.6 55.3Q76.7 56.1 77.1 57.6Q77.4 59.2 78.3 60.2Q79.1 61.2 79.8 62.4Q80.4 63.6 80.9 64.8Q81.4 66.1 81.6 67.4Q81.8 68.8 82.2 70Q82.6 71.3 83 72.6Q83.3 73.9 83.5 75.2Q83.7 76.5 84.3 77.8Q85 79.2 85.2 80.6Q85.4 82 85.4 83.4Q85.3 84.9 84.8 86.2Q84.2 87.5 84 88.9Q83.8 90.3 83.1 91.5Q82.3 92.7 81.6 94Q81 95.2 80 96.2Q79 97.2 78.4 98.4Q77.7 99.5 77.3 100.9Q76.8 102.3 76.1 103.5Q75.3 104.7 74.3 105.7Q73.3 106.7 72.1 107.4Q70.8 108.1 69.7 108.9Q68.5 109.7 67.3 110.4Q66.1 111.1 65.1 112.2Q64 113.2 62.7 114Q61.5 114.8 60.2 115.6Q58.9 116.4 57.4 116.7Q55.9 116.9 54.4 117.2Q53 117.5 51.4 117.1Q49.9 116.7 50 117.9Q50.1 119.1 51.6 119.1Q53.2 119.1 54.7 118.8Q56.2 118.6 57.7 118.2Q59.2 117.8 60.8 117.6Q62.3 117.4 63.8 116.8Q65.2 116.3 66.6 115.4Q67.9 114.6 69.3 113.8Q70.6 113.1 72 112.4Q73.4 111.7 75 111.1Q76.5 110.5 77.6 109.2Q78.6 107.9 79.9 106.9Q81.2 106 82.5 104.9Q83.9 103.9 84.8 102.6Q85.8 101.2 86.9 99.9Q87.9 98.6 88.8 97.1Q89.6 95.6 89.7 93.9Q89.9 92.2 89.9 90.5Q90 88.8 90.1 87.2Q90.2 85.6 90.5 84Q90.9 82.4 90.9 80.8Q90.9 79.2 91.6 77.5Q92.3 75.9 92.4 74.1Q92.4 72.4 91.9 70.8Q91.4 69.2 91 67.5Q90.7 65.9 89.8 64.4Q88.9 63 88 61.5Q87.2 60.1 86.4 58.6Q85.6 57.2 84.4 55.9Q83.3 54.7 82.3 53.4Q81.3 52.1 80.2 50.9Q79.2 49.6 77.8 48.6Q76.5 47.6 74.8 47.1Q73.2 46.6 71.9 45.7Q70.7 44.7 69.3 43.7Q68 42.8 66.6 41.8Q65.2 40.8 63.7 40.2Q62.1 39.6 60.6 39.1Q59 38.5 57.3 38.5Q55.6 38.4 54 38.3Q52.3 38.3 50.7 38.2Q49 38 47.4 38.2Q45.7 38.3 44.1 38.7Q42.5 39.2 40.9 39.3Q39.2 39.4 37.6 39.9Q36.1 40.5 34.5 41Q32.9 41.6 31.5 42.4Q30 43.2 28.8 44.4Q27.6 45.5 26.2 46.4Q24.9 47.3 23.6 48.3Q22.2 49.3 21 50.3Q19.7 51.4 18.8 52.8Q17.9 54.2 17.2 55.6Q16.4 57.1 15.1 58.2Q13.7 59.3 12.9 60.7Q12 62.1 11.1 63.6Q10.3 65 9.5 66.5Q8.7 68.1 8.5 69.7Q8.2 71.4 7.7 73.1Q7.2 74.7 7.5 76.4Q7.8 78.2 7.7 79.9Q7.6 81.6 8.6 83.2Q9.5 84.7 9.8 86.3Q10.2 87.9 11.2 89.3Q12.3 90.6 12.3 92.4Q12.2 94.1 13.1 95.5Q14 96.8 14.3 98.5Q14.6 100.2 15.2 101.8Q15.8 103.4 16.8 104.8Q17.8 106.1 19 107.2Q20.3 108.3 21.6 109.4Q22.9 110.4 23.9 111.8Q24.9 113.2 26.2 114.3Q27.5 115.4 29.1 115.9Q30.8 116.5 32.1 117.6Q33.4 118.8 35 119.1Q36.7 119.5 38.4 119.8Q40.1 120.1 41.7 120.2Q43.4 120.4 45.1 120.4Q46.7 120.4 48.4 120.3Q50 120.3 51.6 120Q53.2 119.8 54.9 120Q56.5 120.2 58 119.4Q59.5 118.6 61 118.2z"/><path fill-rule="evenodd" d="M33.1 8.9Q36.1 9.5 37.6 9.6Q39.2 9.7 40.7 9.7Q42.2 9.7 43.7 9.7Q45.3 9.8 46.8 9.6Q48.3 9.4 49.8 9.6Q51.3 9.8 52.9 9.6Q54.4 9.4 55.9 9.1Q57.4 8.7 58.9 8.6Q60.4 8.5 61.9 8.5Q63.5 8.4 64.6 8.4Q65.7 8.3 66.6 8.7Q67.4 9.2 68.4 10.3Q69.3 11.4 70.4 12.5Q71.5 13.5 72.5 14.7Q73.4 15.9 74.6 16.9Q75.8 17.9 76.9 18.8Q78.1 19.8 78.6 20.3Q79.2 20.9 78.2 21.2Q77.2 21.4 75.9 22.3Q74.6 23.1 73.4 24Q72.1 24.9 71 25.9Q69.8 26.9 68.5 27.6Q67.2 28.4 65.8 29.1Q64.4 29.7 63.3 30.9Q62.3 32 61.2 33.1Q60.2 34.2 59 35.3Q57.9 36.3 56.7 37.3Q55.6 38.2 54.4 39.2Q53.1 40.1 52.1 40.5Q51 41 51 41Q50.9 41 50.2 40.4Q49.5 39.7 48.2 38.9Q47 38 45.7 37.2Q44.4 36.3 43.1 35.5Q41.8 34.7 40.8 33.6Q39.7 32.5 38.2 31.9Q36.7 31.4 35.4 30.6Q34.1 29.9 32.9 28.9Q31.7 27.9 30.4 27.2Q29 26.4 27.8 25.6Q26.5 24.7 25.2 24Q23.8 23.3 23 22.6Q22.2 21.8 22.6 21.6Q23 21.4 23.9 20.3Q24.8 19.2 25.7 18Q26.6 16.8 27.5 15.5Q28.4 14.2 29.2 12.9Q30 11.6 31.1 10.5Q32.1 9.4 33.1 8.2Q34.1 7.1 33.9 6.9Q33.7 6.7 32.7 7.8Q31.6 9 30.3 9.8Q28.9 10.6 27.8 11.6Q26.6 12.6 25.4 13.6Q24.2 14.5 23.2 15.6Q22.1 16.7 20.9 17.9Q19.6 19 19.2 21.1Q18.8 23.2 20.3 24.5Q21.9 25.9 23 26.9Q24.1 27.9 25.5 28.6Q26.9 29.3 28.1 30.2Q29.3 31.2 30.6 32Q31.8 32.9 32.9 34Q33.9 35.2 35.2 36Q36.5 36.8 37.5 37.9Q38.6 39 39.7 40.2Q40.7 41.3 42 42.1Q43.3 42.9 44.7 43.6Q46 44.4 47.5 45.6Q49.1 46.9 51.4 47Q53.7 47 55.2 45.7Q56.6 44.4 57.8 43.5Q59 42.5 60.3 41.7Q61.6 40.9 62.5 39.6Q63.5 38.4 64.6 37.4Q65.8 36.4 66.9 35.4Q68.1 34.4 69.3 33.5Q70.5 32.6 71.5 31.4Q72.6 30.3 73.8 29.4Q75 28.5 76.3 27.6Q77.5 26.7 78.5 25.6Q79.6 24.4 81.3 22.9Q83.1 21.5 81.9 19.5Q80.7 17.5 79.6 16.4Q78.5 15.3 77.5 14.2Q76.4 13.1 75.3 12.1Q74.2 11 73.2 9.8Q72.2 8.7 71.1 7.6Q70 6.4 68.5 5.3Q67 4.2 65.2 4.4Q63.4 4.5 61.8 4.3Q60.3 4.1 58.8 4.1Q57.3 4.2 55.7 4.1Q54.2 4.1 52.7 3.8Q51.2 3.6 49.6 3.4Q48.1 3.2 46.6 3.3Q45.1 3.4 43.6 3.8Q42 4.2 40.5 4.2Q39 4.2 37.5 4.7Q36 5.2 34.5 5.2z"/><path fill-rule="evenodd" d="M21 23Q24.1 23.7 25.7 23.8Q27.2 23.8 28.8 23.9Q30.4 24 31.9 23.7Q33.4 23.4 35 23.6Q36.6 23.8 38.1 23.7Q39.7 23.7 41.2 23.6Q42.8 23.4 44.3 23.5Q45.9 23.6 47.4 23.6Q49 23.6 50.5 23.6Q52.1 23.6 53.6 23.7Q55.2 23.8 56.8 23.8Q58.3 23.7 59.9 23.5Q61.4 23.4 63 23.7Q64.5 23.9 66.1 23.6Q67.6 23.3 69.2 23.3Q70.7 23.2 72.3 22.7Q73.8 22.1 75.4 21.8Q76.9 21.4 78.4 21.1Q80 20.7 80 20.7Q80 20.6 78.4 20.3Q76.9 19.9 75.3 19.8Q73.8 19.6 72.2 19.3Q70.6 19.1 69.1 19Q67.5 18.8 66 18.8Q64.4 18.7 62.9 18.8Q61.3 18.8 59.8 19Q58.2 19.2 56.7 19.2Q55.1 19.2 53.6 19.1Q52 19 50.5 19.2Q48.9 19.4 47.4 19.5Q45.8 19.5 44.3 19.6Q42.7 19.6 41.1 19.5Q39.6 19.4 38 19.5Q36.5 19.7 34.9 19.7Q33.4 19.8 31.8 19.9Q30.3 19.9 28.7 19.8Q27.2 19.6 25.6 20Q24.1 20.3 22.5 20.7z"/><path fill-rule="evenodd" d="M38 22.5Q38.9 25.5 39.6 26.8Q40.4 28.2 41.1 29.5Q41.8 30.8 42.6 32.2Q43.3 33.5 44 34.9Q44.7 36.2 45.5 37.5Q46.3 38.8 46.9 40.4Q47.4 41.9 49.2 42.9Q50.9 43.9 52.2 42.3Q53.5 40.7 54.2 39.3Q54.9 38 55.7 36.7Q56.5 35.4 57.3 34.1Q58 32.7 58.6 31.3Q59.1 29.8 59.6 28.4Q60.1 26.9 60.8 25.5Q61.5 24.2 62 22.7Q62.5 21.3 62.1 21Q61.6 20.8 60.8 22.1Q60 23.4 59 24.6Q58 25.8 57 27Q56 28.1 55.1 29.4Q54.3 30.7 53.6 32Q53 33.4 52.1 34.7Q51.3 36 50.7 37.4Q50.1 38.8 49.8 39.6Q49.5 40.4 50 40.2Q50.4 39.9 49.7 38.6Q49 37.4 48.4 36Q47.8 34.6 47 33.3Q46.1 32 45.4 30.7Q44.6 29.4 44.1 27.9Q43.6 26.5 43 25.1Q42.3 23.7 41.1 22.6z"/></svg><span></span>';
    const say = cur.lastChild; document.body.append(cur, dot);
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
  const strip = $('.strip');
  if (strip) {
    const items = $$('button', strip), mark = $('.track i'), box = $('.box'), pic = $('img', box), cap = $('p', box);
    let at = 0, moved = 0;
    const shown = () => items.filter(b => !b.hidden);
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
