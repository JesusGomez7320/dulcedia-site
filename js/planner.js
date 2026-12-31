// Dulce Día Cine: wedding day photo planner. Everything a couple types stays in their own browser.
(() => {
  const root = document.querySelector('#planner');
  if (!root) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) k in n && k !== 'list' ? n[k] = v : n.setAttribute(k, v);
    n.append(...kids.filter(k => k != null && k !== false)); return n;
  };

  /* ---------- saved plan ---------- */
  const KEY = 'dulcedia-plan', fresh = () => ({
    a: '', b: '', date: '', place: '', people: [], edits: {}, hidden: [], custom: [], helpA: '', helpB: '',
    t: { start: '16:00', len: 30, set: '', look: 'yes', hours: 8, d1: 0, d2: 0 }, poses: [], board: '', links: [], feel: '', must: '', skip: ''
  });
  let P = fresh();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.people)) P = { ...fresh(), ...s, t: { ...fresh().t, ...s.t } }; } catch {}
  // The inquiry form reads only this short list: the shots they picked and their board. Family names never go with it.
  const share = () => {
    const shots = $$('[data-pose]').filter(b => P.poses.includes(b.dataset.pose)).map(b => ({ t: b.dataset.label, src: b.dataset.src }));
    try { shots.length || P.board ? localStorage.setItem('dulcedia-picks', JSON.stringify({ shots, board: P.board })) : localStorage.removeItem('dulcedia-picks'); } catch {}
    dispatchEvent(new CustomEvent('picks', { detail: { shots, board: P.board } }));
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch {} share(); };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const first = s => s.trim().split(/\s+/)[0];
  const A = () => first(P.a) || 'Partner one', B = () => first(P.b) || 'Partner two';
  const own = n => n + (/s$/i.test(n) ? '’' : '’s');
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

  /* ---------- family photos: biggest group first, then people leave ---------- */
  // rank = how early someone is free to go. The highest number leaves first.
  const ROLE = {
    parent: ['Parent', 'parents', 0], child: ['Your child', 'children', 0], step: ['Step-parent', 'step-parents', 1], sibling: ['Sibling', 'siblings', 2],
    inlaw: ['Sibling’s partner', 'siblings’ partners', 3], niece: ['Niece or nephew', 'nieces and nephews', 3], grand: ['Grandparent', 'grandparents', 4],
    aunt: ['Aunt or uncle', 'aunts and uncles', 5], cousin: ['Cousin', 'cousins', 5], chosen: ['Chosen family', 'chosen family', 5]
  };
  const mins = n => n >= 15 ? 5 : n >= 7 ? 4 : n >= 3 ? 3 : 2;
  function groups() {
    const on = s => P.people.filter(p => p.s === s || p.s === 'both'), a = on('a'), b = on('b'), out = [];
    const add = (key, title, ids, block) => {
      const e = P.edits[key] || {}, all = new Set(P.people.map(p => p.id));
      const set = [...new Set([...ids.filter(i => !(e.rm || []).includes(i)), ...(e.add || [])])].filter(i => all.has(i));
      if (set.length && !P.hidden.includes(key)) out.push({ key, title, ids: set, block });
    };
    const only = s => P.people.some(p => p.s === s);
    if (only('a') && only('b')) add('all', 'Both families together', P.people.map(p => p.id), 0);
    const chain = (s, ppl, name, block) => {
      let prev = -1;
      for (const top of [5, 4, 3, 2, 1, 0]) {
        const set = ppl.filter(p => ROLE[p.r][2] <= top);
        if (!set.length || set.length === prev) continue;
        prev = set.length;
        const roles = Object.keys(ROLE).filter(r => set.some(p => p.r === r)).map(r => set.filter(p => p.r === r).length === 1 ? ROLE[r][0].toLowerCase().replace('your child', 'child') : ROLE[r][1]);
        const whole = set.length === ppl.length && roles.length > 2;
        const long = roles.length > 3 ? (set.some(p => p.r === 'grand') ? 'close family and grandparents' : 'parents, siblings and their families') : list(roles);
        add(s + top, whole ? `${own(name)} whole family` : `${own(name)} ${long}`, set.map(p => p.id), block);
      }
    };
    const aFirst = a.length >= b.length;
    if (only('a')) chain('a', a, A(), aFirst ? 1 : 2);
    if (only('b')) chain('b', b, B(), aFirst ? 2 : 1);
    if (!only('a') && !only('b') && P.people.length) chain('c', P.people, `${A()} and ${B()}`, 1);
    P.custom.forEach(c => {
      // One family's photo sits with that family. A mixed one goes right after the big group.
      const e = P.edits[c.id] || {}, who = P.people.filter(p => (c.ids.includes(p.id) && !(e.rm || []).includes(p.id)) || (e.add || []).includes(p.id)), sides = new Set(who.map(p => p.s));
      add(c.id, c.t, c.ids, sides.size === 1 && sides.has('a') ? (aFirst ? 1 : 2) : sides.size === 1 && sides.has('b') ? (aFirst ? 2 : 1) : 0);
    });
    out.sort((x, y) => x.block - y.block || y.ids.length - x.ids.length);
    const byId = Object.fromEntries(P.people.map(p => [p.id, p.n]));
    out.forEach((g, i) => {
      const later = id => out.findIndex((h, j) => j > i && h.ids.includes(id));
      g.names = g.ids.map(id => byId[id]); g.min = mins(g.ids.length);
      g.free = g.ids.filter(id => later(id) < 0).map(id => byId[id]);
      const back = {};
      g.ids.forEach(id => { const j = later(id); if (j > i + 1) (back[j + 1] ||= []).push(byId[id]); });
      g.back = Object.entries(back);
    });
    return out;
  }
  const famMin = g => g.length ? Math.ceil((g.reduce((t, x) => t + x.min, 0) + 5) / 5) * 5 : 20;
  const crowd = (names, all) => names.length > 6 && names.length < all ? `${names.length} people: ${list(names)}` : list(names);

  /* ---------- timeline ---------- */
  const toMin = s => { const [h, m] = (s || '').split(':').map(Number); return h * 60 + m; };
  const r5 = m => Math.round(m / 5) * 5;
  const clock = m => { m = ((r5(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
  // Sunset for coastal Southern California, good to within a few minutes.
  function sunset(date) {
    const [y, mo, d] = date.split('-').map(Number); if (!y || y < 2000) return '';
    const rad = Math.PI / 180, n = Math.floor((Date.UTC(y, mo - 1, d) - Date.UTC(y, 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (n - 1 + .75);
    const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
    const de = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
    const la = 33.4 * rad, ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(la) * Math.cos(de)) - Math.tan(la) * Math.tan(de)) / rad;
    const utc = 720 - 4 * (-117.6 - ha) - eq;
    return new Date(Date.UTC(y, mo - 1, d) + utc * 6e4).toLocaleTimeString('en-GB', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit' });
  }
  const drive = d => d ? Math.ceil((d * 1.25 + 10) / 5) * 5 : 0;
  function timeline() {
    const t = P.t, C = toMin(t.start), len = +t.len, fam = famMin(groups()), fl = t.look === 'yes', d1 = drive(+t.d1), d2 = drive(+t.d2);
    const sun = t.set ? toMin(t.set) : null, ev = [], tips = [];
    if (isNaN(C)) return { ev, tips: ['Add your ceremony time to see your timeline.'] };
    const put = (at, title, text, kind = '') => ev.push({ at: r5(at), title, text, kind });
    const tuck = C - 30, party = tuck - 45, look = party - 30, arrive = (fl ? look : tuck) - 15, leave = arrive - d1, dress = leave - 45, detail = dress - 45, open = detail - 15;
    put(open, 'Photo and video arrive', 'We unpack, find the good light and say hi. Have rings, invitations, perfume and anything sentimental in one box.', 'gear');
    put(detail, 'Details and getting ready', 'Dress, rings, letters, and the people you love being themselves.');
    put(dress, 'Getting dressed', 'Hair and makeup done before this. It’s the step that runs late most, so we protect it.');
    if (d1) put(leave, 'Pack up and drive', `${t.d1} minutes on the map, ${d1} on the plan. The extra covers traffic, parking and loading gear.`, 'drive');
    put(arrive, 'Arrive and set up', 'Microphones, cameras and a quick walk of the space.', 'gear');
    if (fl) { put(look, 'First look', 'Just the two of you, then a few portraits while nobody’s waiting.'); put(party, 'Wedding party photos', 'Everyone together, then smaller groups.'); }
    put(tuck, 'Out of sight', 'Guests are arriving. Sit down, have water and a snack, and breathe.', 'rest');
    put(C, 'Ceremony', count(len, 'minute') + '. Phones away, if you’d like. We’ve got it.', 'big');
    let x = C + len;
    put(x, 'Hugs and a quiet minute', 'Ten minutes for the two of you before anyone asks you for anything.', 'rest'); x += 10;
    put(x, 'Family photos', `About ${fam} minutes${groups().length ? ` for ${count(groups().length, 'photo')}` : ''}. Biggest group first, then people head to cocktail hour.`, 'big'); x += fam;
    const famEnd = x;
    if (!fl) { put(x, 'Wedding party photos', 'Everyone together, then smaller groups.'); x += 20; }
    put(x, 'Portraits of you two', fl ? 'A short set, since you already have your first look photos.' : 'Your first real time alone as a married couple.'); x += fl ? 15 : 25;
    const portEnd = x;
    if (d2) { put(x, 'Pack up and drive', `${t.d2} minutes on the map, ${d2} on the plan, with loading and parking.`, 'drive'); x += d2; }
    put(x, 'Reception set-up', 'We light the dance floor, set up audio for speeches, and photograph the room before guests sit down.', 'gear'); x += 20;
    x = Math.max(x, C + len + 60 + d2);
    const dinner = x + 25;
    put(x, 'Grand entrance and first dance', 'Going straight into the first dance keeps everyone’s attention.', 'big');
    put(dinner, 'Dinner', 'You two eat first. Feeding your vendors at the same time means nobody misses a speech.', 'rest');
    put(dinner + 50, 'Speeches', 'Best between courses, with speakers near the light.');
    put(dinner + 80, 'Parent dances and cake', 'A good time for grandparents who may be heading home early.');
    put(dinner + 110, 'Open dancing', 'This is where the joyful, sweaty photos happen.', 'big');
    if (sun != null) {
      const gold = sun - 35;
      if (gold < C + len) tips.push(`The sun sets around ${clock(sun)}, close to your ceremony. ${fl ? 'Your first look gives you portraits in daylight, which helps a lot.' : 'A first look would give you portraits in daylight.'} ${sun <= C + len ? 'Moving the ceremony earlier would help too.' : ''}`.trim());
      else if (gold < portEnd) tips.push(`Golden hour starts around ${clock(gold)}, right as we’re taking photos after the ceremony. Lovely timing.`);
      else put(gold, 'Golden hour, just you two', `Slip out for 15 minutes. The sun sets around ${clock(sun)}.`, 'gold');
      if (famEnd > sun) tips.push('Your family photos would finish after sunset. Taking them before the ceremony, or starting earlier, keeps everyone in good light.');
    }
    const end = open + t.hours * 60, late = ev.filter(e => e.at >= end);
    if (late.length) tips.push(`${t.hours} hours from our arrival ends at ${clock(end)}, before ${late.sort((a, b) => a.at - b.at)[0].title.toLowerCase()}. You could add hours, or have us arrive later while you get ready.`);
    put(end, 'Coverage ends', 'We pack up quietly while the party goes on.', 'gear');
    if (fam > 40) tips.push(`Family photos are at ${fam} minutes. If that feels long, remove a few groups or take one side before the ceremony.`);
    if (+t.d1 + +t.d2 >= 45) tips.push('You have a fair amount of driving. If you can get ready at or near the venue, you’ll win back real time.');
    ev.sort((a, b) => a.at - b.at);
    ev.forEach(e => { e.late = e.at > end; });
    return { ev, tips };
  }

  /* ---------- drawing the page ---------- */
  const say = t => { const s = $('#pl-say'); s.textContent = ''; setTimeout(() => { s.textContent = t; }, 60); };
  function names() {
    $$('[data-name=a]').forEach(n => { n.textContent = own(A()); }); $$('[data-name=b]').forEach(n => { n.textContent = own(B()); });
  }
  const sideOpts = () => [['a', `${own(A())} side`], ['b', `${own(B())} side`], ['both', 'Both of you']];
  const pick = (opts, val, label, fn) => { const s = el('select', { ariaLabel: label }); opts.forEach(([v, t]) => s.append(el('option', { value: v, textContent: t, selected: v === val }))); s.onchange = () => fn(s.value); return s; };
  function drawPeople() {
    const box = $('#pl-people'); box.replaceChildren();
    P.people.forEach(p => {
      const nm = el('input', { value: p.n, ariaLabel: 'Full name' });
      nm.onchange = () => { p.n = nm.value.trim() || p.n; nm.value = p.n; commit(); };
      const x = el('button', { type: 'button', className: 'pl-x', textContent: '×', ariaLabel: `Remove ${p.n}` });
      x.onclick = () => { P.people = P.people.filter(q => q !== p); commit(); drawPeople(); say(`${p.n} removed`); $('#pl-name').focus({ preventScroll: true }); };
      box.append(el('li', {}, nm, pick(sideOpts(), p.s, `Whose family is ${p.n}`, v => { p.s = v; commit(); }), pick(Object.entries(ROLE).map(([k, v]) => [k, v[0]]), p.r, `How ${p.n} is related`, v => { p.r = v; commit(); }), x));
    });
    $('#pl-count').textContent = P.people.length ? count(P.people.length, 'person', 'people') + ' on your list' : '';
    $('#pl-empty').hidden = !!P.people.length;
  }
  let openKey = '';
  function drawGroups() {
    const g = groups(), box = $('#pl-groups'); box.replaceChildren();
    $('#pl-none').hidden = !!g.length; $('#pl-custom').hidden = !P.people.length;
    $('#pl-sum').textContent = g.length ? `${count(g.length, 'photo')}, about ${famMin(g)} minutes` : '';
    g.forEach((x, i) => {
      const d = el('details', { open: x.key === openKey }, el('summary', { textContent: 'Change who’s in this one' }));
      d.ontoggle = () => { if (d.open) openKey = x.key; else if (openKey === x.key) openKey = ''; };
      const chips = el('div', { className: 'pl-chips' });
      P.people.forEach(p => {
        const on = x.ids.includes(p.id), b = el('button', { type: 'button', className: 'chip', textContent: p.n, ariaPressed: String(on) });
        b.onclick = () => {
          if (on && x.ids.length === 1) return say('A photo needs at least one person. Remove the photo instead.');
          const e = P.edits[x.key] ||= { add: [], rm: [] };
          e.add = e.add.filter(q => q !== p.id); e.rm = e.rm.filter(q => q !== p.id); e[on ? 'rm' : 'add'].push(p.id);
          commit(); const again = $$('#pl-groups .pl-chips')[groups().findIndex(h => h.key === x.key)]; again && [...again.children].find(c => c.textContent === p.n)?.focus({ preventScroll: true });
        };
        chips.append(b);
      });
      d.append(chips);
      const rm = el('button', { type: 'button', className: 'link', textContent: 'Remove this photo' });
      rm.onclick = () => { const c = P.custom.findIndex(c => c.id === x.key); c < 0 ? P.hidden.push(x.key) : P.custom.splice(c, 1); commit(); say('Photo removed'); };
      d.append(rm);
      box.append(el('li', {}, el('b', { className: 'pl-n', textContent: i + 1 }), el('div', {},
        el('h4', { textContent: x.title }), el('p', { className: 'pl-meta', textContent: `${count(x.ids.length, 'person', 'people')} plus you two, about ${x.min} min` }),
        el('p', { className: 'pl-who', textContent: list(x.names) }),
        x.free.length ? el('p', { className: 'pl-free' }, el('strong', { textContent: 'Free to go: ' }), crowd(x.free, x.ids.length) === list(x.names) ? 'everyone here' : crowd(x.free, x.ids.length)) : null,
        ...x.back.map(([n, w]) => el('p', { className: 'pl-back' }, el('strong', { textContent: `Take a break until photo ${n}: ` }), crowd(w, x.ids.length))), d)));
    });
    $('#pl-restore').hidden = !P.hidden.length;
  }
  function drawTime() {
    const { ev, tips } = timeline(), ol = $('#pl-times'); ol.replaceChildren();
    ev.forEach(e => ol.append(el('li', { className: `${e.kind}${e.late ? ' late' : ''}` }, el('time', { textContent: clock(e.at) }), el('div', {}, el('h4', { textContent: e.title }), el('p', { textContent: e.text })))));
    const t = $('#pl-tips'); t.replaceChildren(...tips.map(s => el('li', { textContent: s }))); t.hidden = !tips.length;
  }
  const SITES = [[/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/, 'Pinterest'], [/(^|\.)instagram\.com$/, 'Instagram'], [/(^|\.)tiktok\.com$/, 'TikTok'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube']];
  const site = u => { try { const h = new URL(u).hostname; return (SITES.find(([r]) => r.test(h)) || [, h.replace(/^www\./, '')])[1]; } catch { return 'Link'; } };
  function drawLinks() {
    $('#pl-links').replaceChildren(...P.links.map((l, i) => {
      const x = el('button', { type: 'button', className: 'pl-x', textContent: '×', ariaLabel: `Remove ${site(l.u)} link` }); x.onclick = () => { P.links.splice(i, 1); commit(); drawLinks(); };
      return el('li', {}, el('div', {}, el('a', { href: l.u, target: '_blank', rel: 'noopener noreferrer', textContent: site(l.u) }), el('p', { textContent: l.n || l.u })), x);
    }));
  }
  function drawPoses() {
    $$('[data-pose]').forEach(b => b.setAttribute('aria-pressed', P.poses.includes(b.dataset.pose)));
    $('#pl-poses').textContent = P.poses.length ? count(P.poses.length, 'pose') + ' picked' : 'Tap the ones that feel like you.';
  }
  const commit = () => { save(); drawGroups(); drawTime(); $('#pl-count').textContent = P.people.length ? count(P.people.length, 'person', 'people') + ' on your list' : ''; $('#pl-empty').hidden = !!P.people.length; };

  /* ---------- fields ---------- */
  function fill() {
    $$('[data-p]').forEach(f => { f.value = P[f.dataset.p]; });
    $$('[data-t]').forEach(f => { if (f.type === 'radio') f.checked = f.value === String(P.t[f.dataset.t]); else f.value = P.t[f.dataset.t]; });
  }
  $$('[data-p]').forEach(f => f.addEventListener('input', () => {
    const k = f.dataset.p; P[k] = f.value;
    if (k === 'date' && f.value) { const s = sunset(f.value); if (s) { P.t.set = s; $('[data-t=set]').value = s; } }
    if (k === 'a' || k === 'b') { names(); clearTimeout(f.wait); f.wait = setTimeout(drawPeople, 400); }
    commit();
  }));
  $$('[data-t]').forEach(f => f.addEventListener('input', () => { const n = f.dataset.t; P.t[n] = ['len', 'hours', 'd1', 'd2'].includes(n) ? Math.min(600, Math.max(0, +f.value || 0)) : f.value; commit(); }));
  $('#pl-add').addEventListener('submit', e => {
    e.preventDefault();
    const f = $('#pl-name'), n = f.value.trim(); if (!n) return f.focus();
    // Pasting several names at once works too: one per line or separated by commas.
    n.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean).forEach(s => P.people.push({ id: uid(), n: s, s: $('input[name=pl-side]:checked').value, r: $('#pl-role').value }));
    f.value = ''; f.focus({ preventScroll: true }); commit(); drawPeople(); say(`${n} added`);
  });
  $('#pl-demo').addEventListener('click', () => {
    if (!P.a && !P.b) { P.a = 'Ana'; P.b = 'Ben'; }
    P.people = [['Rosa Morales', 'a', 'parent'], ['Luis Morales', 'a', 'parent'], ['Elena Morales', 'a', 'sibling'], ['Marco Diaz', 'a', 'inlaw'], ['Lucia Diaz', 'a', 'niece'], ['Carmen Morales', 'a', 'grand'], ['Teresa Vega', 'a', 'aunt'], ['Hugo Vega', 'a', 'aunt'], ['Diego Vega', 'a', 'cousin'],
      ['Linda Clark', 'b', 'parent'], ['Tom Clark', 'b', 'parent'], ['Will Clark', 'b', 'sibling'], ['June Clark', 'b', 'grand'], ['Pete Clark', 'b', 'aunt']].map(([n, s, r]) => ({ id: uid(), n, s, r }));
    P.edits = {}; P.hidden = []; fill(); names(); drawPeople(); commit(); say('Example family added');
  });
  $('#pl-restore').addEventListener('click', () => { P.hidden = []; commit(); });
  $('#pl-custom').addEventListener('submit', e => {
    e.preventDefault(); const f = $('#pl-ctitle'), t = f.value.trim(); if (!t) return f.focus();
    const c = { id: 'x' + uid(), t, ids: [P.people[0].id] }; P.custom.push(c); f.value = ''; openKey = c.id; commit();
    const i = groups().findIndex(g => g.key === c.id), li = $('#pl-groups').children[i]; li.scrollIntoView({ block: 'center' }); $('.chip', li).focus({ preventScroll: true }); say('Photo added. Choose who’s in it.');
  });
  $('#pl-link').addEventListener('submit', e => {
    e.preventDefault(); const f = $('#pl-url'), n = $('#pl-why'); let u = f.value.trim(); if (!u) return f.focus();
    if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
    let ok = false; try { const v = new URL(u); ok = /^https?:$/.test(v.protocol) && v.hostname.includes('.'); u = v.href; } catch {}
    $('#pl-bad').hidden = ok; if (!ok) return f.focus();
    P.links.push({ u, n: n.value.trim() }); f.value = n.value = ''; commit(); drawLinks(); f.focus({ preventScroll: true });
  });
  $$('[data-pose]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.pose; P.poses = P.poses.includes(k) ? P.poses.filter(q => q !== k) : [...P.poses, k]; save(); drawPoses(); }));
  const bf = $('#pl-board'), be = $('#pl-badboard');
  bf.addEventListener('input', () => { be.hidden = true; const v = window.pinBoard(bf.value); P.board = v.url || ''; save(); });
  bf.addEventListener('change', () => { const v = window.pinBoard(bf.value); be.textContent = v.error || ''; be.hidden = !v.error; if (v.url) bf.value = v.url; });
  $('#pl-send').addEventListener('click', () => {
    const v = window.pinBoard(bf.value); if (v.error) { be.textContent = v.error; be.hidden = false; return bf.focus(); }
    if (!P.poses.length && !P.board) { say('Pick a few poses or add your board first'); $('#pl-poses').textContent = 'Pick a few first, then send them.'; $('[data-pose]').focus(); return; }
    share(); dispatchEvent(new CustomEvent('sendpicks'));
  });
  const reset = $('#pl-reset'); let sure = 0;
  reset.addEventListener('click', () => {
    if (!sure) { reset.textContent = 'Tap again to erase everything'; sure = setTimeout(() => { sure = 0; reset.textContent = 'Start over'; }, 4000); return; }
    clearTimeout(sure); sure = 0; reset.textContent = 'Start over'; P = fresh(); try { localStorage.removeItem(KEY); } catch {}
    fill(); bf.value = ''; be.hidden = true; share(); names(); drawPeople(); drawLinks(); drawPoses(); drawGroups(); drawTime(); say('Your plan was cleared');
  });

  /* ---------- PDF: each page is drawn, so any name in any alphabet prints correctly ---------- */
  const W = 612, H = 792, M = 50, S = 2.5;
  const picture = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  async function pdf(whole) {
    const D = 'Archivo, "Helvetica Neue", Arial, sans-serif', T = 'Newsreader, Georgia, serif';
    if (document.fonts) await Promise.all([`700 20px Archivo`, `600 12px Archivo`, `400 12px Newsreader`].map(f => document.fonts.load(f).catch(() => {})));
    const logo = await picture('/assets/logo-script.png');
    const cv = el('canvas', { width: W * S, height: H * S }), c = cv.getContext('2d'), pages = []; let y, links;
    const start = () => { c.setTransform(S, 0, 0, S, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); if (logo) c.drawImage(logo, W - M - 96, 30, 96, 96 * logo.height / logo.width); y = 46; links = []; };
    const finish = async () => {
      c.font = `400 9px ${T}`; c.fillStyle = '#62554B'; c.fillText(`Page ${pages.length + 1}`, M, H - 28); c.textAlign = 'right'; c.fillText('Made with the planner at dulcediacine.com', W - M, H - 28); c.textAlign = 'left';
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9)); pages.push({ jpg: new Uint8Array(await blob.arrayBuffer()), links });
    };
    const room = async h => { if (y + h > H - 56) { await finish(); start(); y = 76; } };
    const wrap = (s, w) => {
      const out = []; let line = '';
      for (let word of String(s).split(/\s+/)) {
        while (c.measureText(word).width > w) { let n = word.length; while (n > 1 && c.measureText(word.slice(0, n)).width > w) n--; if (line) { out.push(line); line = ''; } out.push(word.slice(0, n)); word = word.slice(n); }
        const next = line ? line + ' ' + word : word; if (c.measureText(next).width > w) { out.push(line); line = word; } else line = next;
      }
      if (line) out.push(line); return out;
    };
    const F = { h: [`700 17px ${D}`, 22, '#1B1411'], b: [`600 11.5px ${D}`, 16, '#1B1411'], p: [`400 11.5px ${T}`, 15.5, '#1B1411'], s: [`400 10.5px ${T}`, 14.5, '#62554B'], r: [`600 10.5px ${D}`, 14.5, '#A9323D'] };
    const lines = (s, f, w) => { c.font = F[f][0]; return wrap(s, w); };
    const draw = (ls, f, x) => { c.font = F[f][0]; c.fillStyle = F[f][2]; ls.forEach(l => { y += F[f][1]; c.fillText(l, x, y); }); };
    // Writes a stack of [text, style] kept together on one page.
    const block = async (rows, x, w, after = 10, side) => {
      const r = rows.filter(q => q && q[0]).map(([s, f]) => [lines(s, f, w), f]); const h = r.reduce((t, [l, f]) => t + l.length * F[f][1], 0);
      if (h < H - 150) await room(h + after); const y0 = y; side && side(y0);
      for (const [l, f] of r) for (const one of l) { if (y + F[f][1] > H - 50) { await finish(); start(); y = 76; } draw([one], f, x); }
      const box = [x, y0, x + w, y]; y += after; return box;
    };
    const title = async t => { await room(90); y += 12; await block([[t, 'h']], M, W - 2 * M, 4); c.strokeStyle = '#DE5D63'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(M, y); c.lineTo(M + 60, y); c.stroke(); y += 10; };

    start(); const who = [P.a, P.b].map(s => s.trim()).filter(Boolean).join(' & ');
    c.fillStyle = '#1B1411'; c.font = `700 25px ${D}`; let fs = 25; const head = who || 'Our wedding day'; while (c.measureText(head).width > W - 2 * M - 115 && fs > 13) c.font = `700 ${--fs}px ${D}`;
    c.fillText(head, M, 60); y = 62;
    const day = P.date && new Date(P.date + 'T12:00');
    await block([[[whole ? 'Wedding day photo plan' : 'Family photo list', day && !isNaN(day) ? day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : ''].filter(Boolean).join(', '), 's']], M, W - 2 * M - 115, 6);

    const g = groups();
    if (g.length || !whole) {
      await title(g.length ? `Family photos: ${count(g.length, 'photo')}, about ${famMin(g)} minutes` : 'Family photos');
      const info = [P.place && `Where: ${P.place}`, P.helpA && `${own(A())} side helper: ${P.helpA}`, P.helpB && `${own(B())} side helper: ${P.helpB}`].filter(Boolean);
      if (info.length) await block(info.map(s => [s, 'p']), M, W - 2 * M, 12);
      if (!g.length) await block([['Add your family on the planner and your photo list will show up here.', 's']], M, W - 2 * M);
      let i = 0; for (const x of g) {
        i++; const n = i;
        await block([[`${n}. ${x.title}`, 'b'], [`${count(x.ids.length, 'person', 'people')} plus the couple, about ${x.min} min`, 's'], [list(x.names), 'p'],
          x.free.length && [`Free to go: ${x.free.length === x.ids.length ? 'everyone here' : list(x.free)}`, 'r'], ...x.back.map(([k, w]) => [`Take a break until photo ${k}: ${list(w)}`, 's'])], M + 24, W - 2 * M - 24, 13,
        y0 => { c.strokeStyle = '#1B1411'; c.lineWidth = 1; c.strokeRect(M, y0 + 5, 12, 12); });
      }
    }
    if (whole) {
      const { ev, tips } = timeline();
      await title('Timeline');
      for (const e of ev) await block([[e.title + (e.late ? ' (after coverage ends)' : ''), 'b'], [e.text, 's']], M + 76, W - 2 * M - 76, 6, y0 => { c.font = `600 11px ${D}`; c.fillStyle = '#A9323D'; c.fillText(clock(e.at), M, y0 + 16); });
      if (tips.length) { y += 6; await block([['Worth a look', 'b'], ...tips.map(s => [s, 'p'])], M, W - 2 * M); }
      if (P.poses.length || P.board || P.links.length || P.feel || P.must || P.skip) {
        await title('The look');
        for (const [q, k] of [['How it should feel', 'feel'], ['Photos you can’t miss', 'must'], ['Please skip', 'skip']]) if (P[k].trim()) await block([[q, 'b'], [P[k].trim(), 'p']], M, W - 2 * M);
        const ps = $$('[data-pose]').filter(b => P.poses.includes(b.dataset.pose)), cw = (W - 2 * M - 36) / 4, ch = cw * 4 / 3;
        for (let i = 0; i < ps.length; i += 4) {
          await room(ch + 26);
          for (const [j, b] of ps.slice(i, i + 4).entries()) {
            const im = await picture(b.dataset.src), px = M + j * (cw + 12);
            if (im) { const k = Math.max(cw / im.width, ch / im.height), sw = cw / k, sh = ch / k; c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, px, y, cw, ch); }
            c.font = `600 9.5px ${D}`; c.fillStyle = '#1B1411'; c.fillText(b.dataset.label, px, y + ch + 14);
          }
          y += ch + 26;
        }
        const all = [...(P.board ? [{ u: P.board, n: 'our board' }] : []), ...P.links];
        if (all.length) { y += 4; await room(50); await block([['Inspiration', 'b']], M, W - 2 * M, 2); for (const l of all) { const box = await block([[site(l.u) + (l.n ? ': ' + l.n : ''), 'p'], [l.u.length > 90 ? l.u.slice(0, 88) + '…' : l.u, 'r']], M, W - 2 * M, 7); if (box[3] > box[1]) links.push([box, l.u]); } }
      }
      await title('On the day');
      await block(['Eat breakfast, and keep water and snacks where you’re getting ready.', 'Put rings, invitations and heirlooms in one box before we arrive.', 'Give this list to one helper on each side of the family.', 'Ask family in the first photo to stay near the front after the ceremony.', 'If something runs late, let us know. We’ll rearrange so you don’t have to.'].map(s => ['•  ' + s, 'p']), M, W - 2 * M);
    }
    await finish(); return build(pages);
  }
  function build(pages) {
    const enc = new TextEncoder(), parts = [], at = []; let size = 0;
    const w = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); size += b.length; };
    const obj = (n, ...d) => { at[n] = size; w(`${n} 0 obj\n`); d.forEach(w); w('\nendobj\n'); };
    let next = 3; const ids = pages.map(p => { const id = { page: next, img: next + 1, body: next + 2, links: p.links.map((_, i) => next + 3 + i) }; next += 3 + p.links.length; return id; });
    w('%PDF-1.4\n'); w(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${ids.map(i => i.page + ' 0 R').join(' ')}]>>`);
    pages.forEach((p, i) => {
      const d = ids[i], body = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
      obj(d.page, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${d.img} 0 R>>>>/Contents ${d.body} 0 R/Annots[${d.links.map(n => n + ' 0 R').join(' ')}]>>`);
      obj(d.img, `<</Type/XObject/Subtype/Image/Width ${W * S}/Height ${H * S}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpg.length}>>\nstream\n`, p.jpg, '\nendstream');
      obj(d.body, `<</Length ${body.length}>>\nstream\n${body}\nendstream`);
      p.links.forEach(([b, u], j) => obj(d.links[j], `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${b[0]} ${(H - b[3]).toFixed(1)} ${b[2]} ${(H - b[1]).toFixed(1)}]/A<</S/URI/URI(${u.replace(/[\\()]/g, '\\$&')})>>>>`));
    });
    const x = size; w(`xref\n0 ${next}\n0000000000 65535 f \n`); for (let n = 1; n < next; n++) w(String(at[n]).padStart(10, '0') + ' 00000 n \n');
    w(`trailer\n<</Size ${next}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  const fileName = whole => `${[P.a, P.b].map(s => first(s)).filter(Boolean).join('-and-') || 'our-wedding'}-${whole ? 'photo-plan' : 'family-photos'}.pdf`.replace(/[\\/:*?"<>|]/g, '');
  $$('[data-pdf]').forEach(b => b.addEventListener('click', async () => {
    const whole = b.dataset.pdf !== 'family', old = b.textContent; b.disabled = true; b.textContent = 'Making your PDF…';
    try {
      const blob = await pdf(whole), name = fileName(whole), file = new File([blob], name, { type: 'application/pdf' });
      if (b.dataset.pdf === 'share') { try { await navigator.share({ files: [file], title: 'Wedding day photo plan' }); } catch (e) { if (e.name !== 'AbortError') throw e; } }
      else { const u = URL.createObjectURL(blob), a = el('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
      b.textContent = old;
    } catch { b.textContent = 'That didn’t work. Try again'; }
    b.disabled = false;
  }));
  try { if (navigator.canShare && matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })) $('[data-pdf=share]').hidden = false; } catch {}
  $('#pl-copy').addEventListener('click', async e => {
    const g = groups(), b = e.currentTarget; if (!g.length) return say('Add your family first');
    const text = [`Family photos${P.place ? `, ${P.place}` : ''}`, ...g.map((x, i) => `${i + 1}. ${x.title}\n${list(x.names)}`)].join('\n\n');
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Couldn’t copy'; }
    setTimeout(() => { b.textContent = 'Copy the list to text'; }, 2200);
  });

  fill(); bf.value = P.board; share(); names(); drawPeople(); drawGroups(); drawTime(); drawLinks(); drawPoses();
})();
