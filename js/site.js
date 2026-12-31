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
    cur.innerHTML = '<svg viewBox="0 0 100 124"><path class="gem" d="M38 6L63 6L76 19L50 43L24 19Z"/><path fill-rule="evenodd" d="M59.7 115.9Q57.3 116 56.1 116.1Q54.9 116.2 53.7 116.3Q52.5 116.3 51.3 116.4Q50.1 116.5 48.9 116.4Q47.7 116.3 46.6 115.7Q45.5 115.1 44.3 115.1Q43.2 115 42.1 114.5Q41 113.9 39.9 113.6Q38.8 113.4 37.6 113Q36.5 112.6 35.5 112Q34.6 111.3 33.5 110.9Q32.4 110.4 31.4 109.7Q30.4 109.1 29.4 108.5Q28.4 107.9 27.6 106.9Q26.9 105.9 26.1 105.1Q25.3 104.2 24.5 103.4Q23.6 102.6 22.8 101.7Q22 100.9 21.1 100.1Q20.3 99.2 19.8 98.1Q19.3 97 18.8 95.9Q18.3 94.9 17.7 93.8Q17 92.8 16.7 91.7Q16.4 90.5 16 89.4Q15.5 88.3 15.4 87.1Q15.3 85.9 15.1 84.8Q14.9 83.6 14.8 82.5Q14.7 81.3 14.5 80.2Q14.2 79.1 14.5 77.9Q14.7 76.7 14.9 75.6Q15 74.4 15.1 73.3Q15.2 72.1 15.2 70.9Q15.1 69.7 15.4 68.5Q15.7 67.3 16 66.2Q16.4 65 17 64Q17.6 63 18.3 62Q18.9 60.9 19.7 60.1Q20.6 59.2 21.3 58.3Q22 57.4 22.9 56.6Q23.8 55.8 24.8 55.1Q25.7 54.4 26.7 53.8Q27.8 53.2 28.6 52.4Q29.5 51.7 30.6 51.2Q31.7 50.7 32.7 50.1Q33.7 49.5 34.7 49Q35.8 48.5 37 48.2Q38.1 47.9 39.1 47.2Q40.1 46.5 41.3 46.2Q42.4 45.9 43.6 45.6Q44.7 45.2 45.9 45.2Q47.2 45.2 48.3 44.9Q49.5 44.7 50.7 44.9Q51.9 45.1 53.1 45.1Q54.3 45.2 55.5 45.6Q56.6 46 57.7 46.3Q58.9 46.6 60.1 46.6Q61.3 46.6 62.3 47.2Q63.4 47.8 64.4 48.2Q65.5 48.7 66.7 48.9Q67.9 49.1 68.9 49.7Q69.9 50.3 70.8 51.1Q71.7 51.8 72.8 52.4Q73.8 52.9 74.5 54Q75.1 55 76 55.8Q76.9 56.5 77.6 57.4Q78.3 58.3 79.1 59.2Q79.9 60.1 80.6 61Q81.2 62 81.9 63Q82.5 64 83 65Q83.5 66.1 83.9 67.2Q84.3 68.3 84.5 69.5Q84.7 70.7 84.8 71.9Q84.8 73 84.8 74.2Q84.9 75.4 85 76.5Q85.2 77.7 85.5 78.8Q85.8 80 85.8 81.2Q85.7 82.4 85.4 83.5Q85.1 84.7 84.8 85.8Q84.4 86.9 84.1 88Q83.7 89.2 83.2 90.2Q82.6 91.2 82.4 92.4Q82.2 93.6 82 94.7Q81.7 95.9 81.5 97.1Q81.2 98.3 80.8 99.4Q80.3 100.6 79.5 101.4Q78.6 102.3 77.8 103.2Q77 104.1 76.5 105.2Q75.9 106.3 74.8 107Q73.7 107.6 73 108.6Q72.2 109.5 71.1 110Q70 110.5 69.1 111.4Q68.2 112.3 67 112.6Q65.9 113 64.9 113.9Q63.9 114.7 62.7 115Q61.5 115.3 60.4 115.9Q59.3 116.5 58.1 116.8Q56.9 117 55.7 117.4Q54.5 117.9 53.3 118Q52 118.2 52 118.5Q52.1 118.8 53.3 118.6Q54.6 118.5 55.9 118.4Q57.1 118.2 58.4 118Q59.7 117.8 60.9 117.4Q62.1 117 63.2 116.3Q64.3 115.6 65.4 115.1Q66.6 114.5 67.8 114.1Q69 113.6 70.2 113.1Q71.4 112.6 72.5 112Q73.6 111.3 74.5 110.4Q75.4 109.5 76.4 108.7Q77.4 107.8 78.4 107Q79.4 106.2 80.1 105.1Q80.8 104 81.6 103Q82.3 101.9 83.2 100.9Q84 99.9 84.8 98.8Q85.5 97.8 86.2 96.6Q86.8 95.5 87.5 94.3Q88.2 93.2 88.5 91.9Q88.8 90.6 89.2 89.3Q89.6 88 89.9 86.7Q90.1 85.4 90.6 84.1Q91 82.8 90.8 81.5Q90.6 80.1 90.5 78.8Q90.3 77.4 89.9 76.2Q89.5 74.9 89.1 73.6Q88.8 72.3 88.4 71.1Q88 69.8 87.9 68.5Q87.7 67.2 87.5 65.9Q87.3 64.6 86.9 63.3Q86.4 62.1 85.9 60.8Q85.5 59.5 84.6 58.5Q83.8 57.4 83 56.4Q82.1 55.4 81.3 54.3Q80.5 53.2 79.5 52.3Q78.6 51.3 77.6 50.5Q76.5 49.6 75.4 48.9Q74.3 48.2 73.3 47.4Q72.2 46.5 71.1 45.8Q69.9 45.2 68.7 44.6Q67.6 43.9 66.3 43.5Q65.1 43 63.8 42.7Q62.5 42.4 61.2 42Q59.9 41.6 58.6 41.6Q57.3 41.5 56 41.3Q54.7 41.1 53.3 41.2Q52 41.3 50.7 41.2Q49.4 41 48.1 41Q46.8 41.1 45.5 41.2Q44.2 41.4 42.9 41.5Q41.6 41.7 40.2 41.9Q38.9 42.1 37.5 42.1Q36.1 42.1 34.9 42.7Q33.7 43.3 32.5 43.9Q31.3 44.5 30.1 45.2Q29 45.9 27.8 46.5Q26.6 47.1 25.5 47.9Q24.4 48.8 23.4 49.6Q22.3 50.4 21.4 51.4Q20.5 52.4 19.7 53.5Q18.8 54.5 18.1 55.7Q17.4 56.8 16.8 58Q16.1 59.1 15.4 60.2Q14.7 61.3 14.2 62.6Q13.6 63.8 12.8 64.9Q12 65.9 11.3 67.2Q10.7 68.4 10.4 69.7Q10 71 9.9 72.3Q9.7 73.7 9.7 75Q9.6 76.4 9.5 77.7Q9.4 79 9.5 80.4Q9.7 81.7 9.5 83.1Q9.3 84.5 9.7 85.8Q10.1 87.1 10.4 88.4Q10.8 89.7 11.4 90.9Q11.9 92.1 12.4 93.4Q12.9 94.6 13.5 95.8Q14.2 96.9 14.8 98.1Q15.5 99.2 16.1 100.4Q16.7 101.6 17.6 102.5Q18.6 103.5 19.3 104.6Q20.1 105.6 21 106.6Q21.9 107.5 22.8 108.5Q23.6 109.5 24.5 110.6Q25.3 111.7 26.5 112.3Q27.6 113 28.6 113.9Q29.6 114.8 30.7 115.7Q31.8 116.5 33.1 116.9Q34.4 117.3 35.7 117.7Q36.9 118.2 38.2 118.7Q39.4 119.1 40.7 119.6Q42 120 43.3 120.1Q44.7 120.1 46 120.4Q47.3 120.7 48.7 120.7Q50 120.7 51.3 120.4Q52.7 120 54 120Q55.3 119.9 56.6 119.5Q57.8 119.1 59.1 118.7z"/><path fill-rule="evenodd" d="M38 6.5Q40.5 6.6 41.8 6.8Q43.1 7 44.3 7.3Q45.6 7.7 46.8 7.8Q48.1 7.9 49.4 8Q50.6 8 51.9 7.8Q53.2 7.6 54.4 7.4Q55.7 7.1 57 7.1Q58.2 7 59.5 7Q60.7 7 61.8 7Q62.8 7 63.6 7.8Q64.5 8.5 65.3 9.5Q66.1 10.5 66.9 11.4Q67.8 12.3 68.6 13.3Q69.4 14.3 70.4 15.1Q71.4 15.9 72.3 16.8Q73.2 17.7 73.8 18.3Q74.3 18.9 73.8 19.1Q73.2 19.3 72.5 20.3Q71.8 21.3 70.8 22.1Q69.8 22.9 68.8 23.6Q67.8 24.4 66.8 25.3Q65.9 26.1 64.8 26.8Q63.8 27.5 62.9 28.4Q62 29.4 61 30.1Q60 30.8 59 31.7Q58.1 32.6 57.3 33.5Q56.4 34.4 55.6 35.4Q54.7 36.4 53.8 37.3Q53 38.2 52 39Q51.1 39.9 50.6 40.5Q50.1 41.2 49.7 40.8Q49.3 40.4 48.4 39.6Q47.6 38.8 46.7 37.9Q45.7 37 44.7 36.2Q43.8 35.4 42.9 34.5Q42 33.6 41 32.8Q40 32 39.3 31Q38.5 30 37.5 29.1Q36.6 28.3 35.6 27.5Q34.6 26.7 33.6 25.9Q32.7 25.1 31.9 24.1Q31 23.1 30 22.4Q29 21.6 28 20.8Q27 20 26.4 19.5Q25.8 19 26.1 18.7Q26.4 18.4 27.3 17.6Q28.3 16.8 29.2 15.9Q30.1 15.1 31.1 14.3Q32.1 13.5 32.9 12.5Q33.7 11.5 34.6 10.6Q35.5 9.7 36.4 8.8Q37.3 7.9 38.3 7.1Q39.2 6.3 39.1 6.1Q38.9 5.9 37.8 6.6Q36.8 7.3 35.7 8Q34.7 8.8 33.8 9.7Q33 10.6 32 11.5Q31.1 12.3 30 13Q29 13.7 27.9 14.4Q26.9 15.2 25.7 15.9Q24.6 16.6 23.7 18.1Q22.7 19.5 23.8 20.9Q24.8 22.4 25.7 23.3Q26.6 24.1 27.7 24.9Q28.8 25.6 29.7 26.4Q30.6 27.3 31.7 28Q32.7 28.7 33.5 29.7Q34.3 30.7 35.3 31.5Q36.3 32.3 37.4 33Q38.4 33.8 39.5 34.5Q40.5 35.2 41.4 36.1Q42.3 37 43.2 37.8Q44.2 38.7 45.1 39.6Q46 40.4 46.9 41.5Q47.7 42.5 49.1 43.2Q50.5 44 51.6 42.9Q52.8 41.8 53.7 40.9Q54.6 40 55.7 39.3Q56.8 38.6 57.7 37.7Q58.5 36.8 59.6 36Q60.6 35.3 61.5 34.4Q62.4 33.5 63.4 32.7Q64.5 32 65.3 31Q66.1 30 67.1 29.2Q68 28.4 68.9 27.5Q69.9 26.7 70.8 25.8Q71.8 25 72.6 24.1Q73.5 23.2 74.5 22.3Q75.6 21.5 76.3 20Q77.1 18.5 75.9 17.3Q74.8 16.1 73.8 15.3Q72.7 14.5 71.9 13.6Q71.1 12.6 70.2 11.7Q69.3 10.8 68.5 9.9Q67.6 8.9 66.7 8Q65.9 7.1 64.9 6Q63.8 4.8 62.3 4.6Q60.8 4.5 59.5 4.5Q58.2 4.6 57 4.5Q55.7 4.3 54.4 4.5Q53.2 4.7 51.9 4.6Q50.6 4.5 49.4 4.7Q48.1 4.9 46.8 4.9Q45.6 4.9 44.3 4.9Q43.1 4.9 41.8 5.3Q40.5 5.6 39.3 5.5z"/><path fill-rule="evenodd" d="M25 19.4Q27.5 19.5 28.8 19.7Q30 19.9 31.2 19.9Q32.5 20 33.8 19.9Q35 19.9 36.2 20.1Q37.5 20.2 38.8 20.2Q40 20.3 41.2 20.2Q42.5 20.2 43.8 20.2Q45 20.2 46.2 20.2Q47.5 20.3 48.8 20.3Q50 20.2 51.2 20.1Q52.5 20 53.8 20.1Q55 20.2 56.2 20.2Q57.5 20.2 58.8 20.2Q60 20.2 61.2 20.1Q62.5 19.9 63.8 19.9Q65 19.9 66.2 19.8Q67.5 19.6 68.8 19.6Q70 19.6 71.2 19.5Q72.5 19.5 73.8 19.2Q75 19 75 19Q75 19 73.8 18.7Q72.5 18.4 71.2 18.4Q70 18.5 68.8 18.3Q67.5 18.1 66.2 17.9Q65 17.6 63.8 17.7Q62.5 17.8 61.2 17.9Q60 17.9 58.8 17.9Q57.5 17.8 56.2 17.7Q55 17.6 53.8 17.8Q52.5 18 51.2 18Q50 18 48.8 18Q47.5 18 46.2 18Q45 18.1 43.8 18.1Q42.5 18.1 41.2 18Q40 17.8 38.8 17.7Q37.5 17.6 36.2 17.7Q35 17.8 33.8 17.8Q32.5 17.8 31.2 18Q30 18.1 28.8 18.1Q27.5 18.1 26.2 18.3z"/><path fill-rule="evenodd" d="M40.5 19.2Q41.2 21.6 41.6 22.8Q42 24 42.5 25.1Q43.1 26.3 43.6 27.4Q44.1 28.5 44.6 29.7Q45.1 30.8 45.5 32Q45.9 33.2 46.4 34.4Q46.9 35.5 47.3 36.7Q47.8 37.9 48.2 39.2Q48.7 40.5 50 40.5Q51.3 40.5 51.8 39.2Q52.4 37.9 52.9 36.8Q53.4 35.6 53.9 34.5Q54.4 33.3 54.9 32.2Q55.4 31 55.8 29.9Q56.2 28.7 56.7 27.5Q57.2 26.4 57.4 25.1Q57.6 23.8 58 22.6Q58.3 21.4 58.7 20.2Q59.1 19 59 19Q58.8 18.9 58.4 20.1Q57.9 21.3 57.2 22.3Q56.5 23.4 55.9 24.5Q55.3 25.6 54.8 26.7Q54.3 27.9 53.7 29Q53.2 30.2 52.8 31.3Q52.3 32.5 51.9 33.7Q51.5 34.9 51.1 36Q50.6 37.2 50.2 38.2Q49.7 39.2 49.9 39.3Q50.1 39.4 49.7 38.3Q49.2 37.3 48.7 36.1Q48.2 35 47.8 33.8Q47.3 32.6 46.9 31.5Q46.4 30.3 45.9 29.1Q45.4 28 45 26.8Q44.6 25.7 44 24.5Q43.5 23.4 43.1 22.2Q42.7 21 42.1 19.9z"/><path fill-rule="evenodd" d="M35.4 35.5Q36 37.5 36.6 38.2Q37.3 39 38 39.6Q38.7 40.3 39.4 41Q40 41.7 40.8 42.4Q41.5 43 42.2 43.7Q43 44.3 43.9 44.7Q44.9 45.1 45.1 44.9Q45.4 44.6 44.9 43.8Q44.4 42.9 43.9 42.1Q43.3 41.2 42.6 40.7Q41.8 40.1 41.2 39.4Q40.6 38.6 40.1 37.8Q39.7 36.9 39.1 36.2Q38.4 35.5 37.5 35z"/><path fill-rule="evenodd" d="M63.4 34.6Q61.7 35.6 61 36.3Q60.4 37 59.8 37.7Q59.3 38.5 58.6 39.2Q57.9 39.8 57.3 40.6Q56.8 41.4 56.1 42Q55.4 42.7 55.1 43.8Q54.8 44.8 55 45Q55.2 45.2 56.2 44.9Q57.3 44.6 58.1 44Q58.9 43.5 59.6 42.8Q60.3 42.1 60.9 41.3Q61.5 40.5 62.1 39.7Q62.7 39 63.2 38.1Q63.7 37.2 64.1 36.3z"/></svg><span></span>';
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
