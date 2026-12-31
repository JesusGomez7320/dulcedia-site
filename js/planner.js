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
    a: '', b: '', date: '', place: '', people: [], auto: false, edits: {}, hidden: [], custom: [], order: null, helpA: '', helpB: '',
    t: { start: '16:00', len: 30, set: '', look: 'yes', hours: 8, d1: 0, d2: 0 }, poses: [], board: '', links: [], feel: '', must: '', skip: ''
  });
  let P = fresh();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.people)) {
    P = { ...fresh(), ...s, t: { ...fresh().t, ...s.t } };
    if (!('auto' in s)) { // plans saved before groups could be built by hand
      P.auto = P.people.length > 0;
      P.custom.forEach(c => { const e = P.edits[c.id]; if (e) { c.ids = [...new Set([...c.ids.filter(i => !e.rm.includes(i)), ...e.add])]; delete P.edits[c.id]; } });
    }
  } } catch {}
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
  // Suggested groups, from how everyone is related: each family, then the same family with people taken away.
  function suggested() {
    const on = s => P.people.filter(p => p.s === s || p.s === 'both'), only = s => P.people.some(p => p.s === s), out = [];
    if (!P.auto) return out;
    const add = (key, title, ids) => {
      const e = P.edits[key] || { add: [], rm: [] };
      ids = P.people.map(p => p.id).filter(i => (ids.includes(i) && !e.rm.includes(i)) || e.add.includes(i));
      if (ids.length && !P.hidden.includes(key)) out.push({ key, title, ids });
    };
    if (only('a') && only('b')) add('all', 'Both families together', P.people.map(p => p.id));
    const chain = (s, ppl, name) => {
      let prev = -1;
      for (const top of [5, 4, 3, 2, 1, 0]) {
        const set = ppl.filter(p => ROLE[p.r][2] <= top);
        if (!set.length || set.length === prev) continue;
        prev = set.length;
        const roles = Object.keys(ROLE).filter(r => set.some(p => p.r === r)).map(r => set.filter(p => p.r === r).length === 1 ? ROLE[r][0].toLowerCase().replace('your child', 'child') : ROLE[r][1]);
        const long = roles.length > 3 ? (set.some(p => p.r === 'grand') ? 'close family and grandparents' : 'parents, siblings and their families') : list(roles);
        add(s + top, set.length === ppl.length && roles.length > 2 ? `${own(name)} whole family` : `${own(name)} ${long}`, set.map(p => p.id));
      }
    };
    if (only('a')) chain('a', on('a'), A());
    if (only('b')) chain('b', on('b'), B());
    if (!only('a') && !only('b') && P.people.length) chain('c', P.people, `${A()} and ${B()}`);
    return out;
  }

  /* The order. The biggest photo always goes first. After that, every photo's people are compared with every other's,
     looking for the order where the fewest people have to come back, sizes keep shrinking, and nobody waits around for long. */
  const COST = { back: 10, rise: 24, grow: 1, wait: .5 }; // rise: a photo bigger than the one before it
  function price(sets, ord, m) {
    const last = new Int16Array(m).fill(-1), first = new Int16Array(m).fill(-1); let back = 0, rise = 0, grow = 0, wait = 0;
    ord.forEach((g, i) => { for (const p of sets[g]) { if (first[p] < 0) first[p] = i; else if (last[p] < i - 1) { back++; wait += i - 1 - last[p]; } last[p] = i; } const up = i ? sets[g].length - sets[ord[i - 1]].length : 0; if (up > 0) { rise++; grow += up; } });
    return { cost: back * COST.back + rise * COST.rise + grow * COST.grow + wait * COST.wait, back };
  }
  function bestOrder(sets, m) {
    const n = sets.length, size = i => sets[i].length, all = [...Array(n).keys()].sort((a, b) => size(b) - size(a) || a - b);
    if (n < 3) return all;
    const has = sets.map(s => new Set(s)), over = (a, b) => sets[a].reduce((t, p) => t + has[b].has(p), 0);
    let win = null, low = Infinity;
    for (const head of all.filter(i => size(i) === size(all[0])).slice(0, 3)) {
      const rest = all.filter(i => i !== head), near = [head], left = new Set(rest);
      while (left.size) { const at = near.at(-1), next = [...left].sort((a, b) => over(b, at) - over(a, at) || size(b) - size(a))[0]; near.push(next); left.delete(next); }
      const starts = [[head, ...rest], near, [head, ...near.slice(1).reverse()], ...rest.slice(0, 6).map(k => [head, k, ...near.slice(1).filter(i => i !== k)])];
      for (let ord of starts) {
        let c = price(sets, ord, m).cost, better = true;
        while (better) { // move any run of one to four photos anywhere else, and keep whatever helps
          better = false; let bo = ord, bc = c;
          for (let len = 1; len <= Math.min(4, n - 2); len++) for (let i = 1; i + len <= n; i++) {
            const run = ord.slice(i, i + len), rem = [...ord.slice(0, i), ...ord.slice(i + len)];
            for (let k = 1; k <= rem.length; k++) { if (k === i) continue; const t = [...rem.slice(0, k), ...run, ...rem.slice(k)], v = price(sets, t, m).cost; if (v < bc - 1e-9) { bc = v; bo = t; } }
          }
          if (bo !== ord) { ord = bo; c = bc; better = true; }
        }
        if (c < low - 1e-9) { low = c; win = ord; }
      }
    }
    return win;
  }
  let memo = { k: '' };
  function groups() {
    const k = JSON.stringify([P.a, P.b, P.people, P.auto, P.edits, P.hidden, P.custom, P.order]); if (memo.k === k) return memo.out;
    const pos = Object.fromEntries(P.people.map((p, i) => [p.id, i])), sig = ids => [...ids].sort().join();
    const mine = P.custom.map(c => ({ key: c.id, title: c.t, ids: c.ids.filter(i => i in pos) })).filter(g => g.ids.length), taken = new Set(mine.map(g => sig(g.ids)));
    const gs = [...mine, ...suggested().filter(g => !taken.has(sig(g.ids)))], sets = gs.map(g => g.ids.map(i => pos[i]));
    const at = g => { const i = P.order.indexOf(g.key); return i < 0 ? 1e6 - g.ids.length : i; };
    const out = P.order ? [...gs].sort((a, b) => at(a) - at(b)) : bestOrder(sets, P.people.length).map(i => gs[i]), nm = id => P.people[pos[id]].n;
    out.forEach((g, i) => {
      const next = out[i + 1], later = id => out.findIndex((h, q) => q > i && h.ids.includes(id)), seen = id => out.findIndex(h => h.ids.includes(id)) <= i, aside = {};
      g.names = g.ids.map(nm); g.min = mins(g.ids.length);
      g.done = g.ids.filter(id => later(id) < 0).map(nm);
      g.ids.forEach(id => { const q = later(id); if (q > i + 1) (aside[q + 1] ||= []).push(nm(id)); });
      g.aside = Object.entries(aside);
      g.stay = next ? g.ids.filter(id => next.ids.includes(id)).map(nm) : [];
      g.call = next ? next.ids.filter(id => !g.ids.includes(id)).map(id => [nm(id), seen(id)]) : [];
    });
    out.back = price(out.map(g => g.ids.map(i => pos[i])), out.map((_, i) => i), P.people.length).back;
    memo = { k, out }; return out;
  }
  // What the person gathering says once a photo is taken.
  const after = (g, last) => last ? [['done', 'All done', 'Everyone can go enjoy the party.']] : [
    g.stay.length && ['stay', 'Stay', g.stay.length === g.ids.length ? 'Everyone' : list(g.stay)],
    g.done.length && ['done', 'Done, go enjoy', g.done.length === g.ids.length ? 'Everyone in this photo' : list(g.done)],
    ...g.aside.map(([n, w]) => ['aside', `Step aside until photo ${n}`, list(w)]),
    g.call.length && ['call', 'Call over', list(g.call.map(c => c[0]))]].filter(Boolean);
  const famMin = g => g.length ? Math.ceil((g.reduce((t, x) => t + x.min, 0) + 5) / 5) * 5 : 20;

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
    put(x, 'Family photos', `About ${fam} minutes${groups().length ? ` for ${count(groups().length, 'photo')}` : ''}. Biggest group first, then people leave as they’re done.`, 'big'); x += fam;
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
      x.onclick = () => { P.people = P.people.filter(q => q !== p); P.custom.forEach(c => { c.ids = c.ids.filter(i => i !== p.id); }); P.custom = P.custom.filter(c => c.ids.length); commit(); drawPeople(); say(`${p.n} removed`); $('#pl-name').focus({ preventScroll: true }); };
      box.append(el('li', {}, nm, pick(sideOpts(), p.s, `Whose family is ${p.n}`, v => { p.s = v; commit(); }), pick(Object.entries(ROLE).map(([k, v]) => [k, v[0]]), p.r, `How ${p.n} is related`, v => { p.r = v; commit(); }), x));
    });
    $('#pl-count').textContent = P.people.length ? count(P.people.length, 'person', 'people') + ' on your list' : '';
    $('#pl-empty').hidden = !!P.people.length;
  }
  let openKey = '', picked = new Set();
  const chip = (p, on, fn) => { const b = el('button', { type: 'button', className: 'chip', textContent: p.n, ariaPressed: String(on) }); b.onclick = fn; return b; };
  function drawMaker() {
    picked = new Set([...picked].filter(i => P.people.some(p => p.id === i)));
    $('#pl-maker').hidden = !P.people.length; $('#pl-wait').hidden = !!P.people.length;
    $('#pl-who').replaceChildren(...P.people.map(p => chip(p, picked.has(p.id), e => { picked.has(p.id) ? picked.delete(p.id) : picked.add(p.id); e.currentTarget.setAttribute('aria-pressed', picked.has(p.id)); tally(); })));
    $('#pl-suggest').hidden = P.auto && !P.hidden.length; $('#pl-suggest').textContent = P.auto ? 'Bring back the suggested groups you removed' : 'Suggest groups for us';
    tally();
  }
  const tally = () => { $('#pl-tally').textContent = picked.size ? `${count(picked.size, 'person', 'people')} plus you two` : 'Tap everyone who’s in this photo.'; };
  function drawGroups() {
    const g = groups(), box = $('#pl-groups'); box.replaceChildren();
    $('#pl-none').hidden = !!g.length; $('#pl-best').hidden = !P.order;
    $('#pl-sum').textContent = g.length ? `${count(g.length, 'photo')}, about ${famMin(g)} minutes. ${g.back ? `${count(g.back, 'time')} someone steps back in.` : 'Nobody has to come back.'}` : '';
    const used = new Set(g.flatMap(x => x.ids)), lost = P.people.filter(p => !used.has(p.id)), lb = $('#pl-lost');
    lb.hidden = !g.length || !lost.length; lb.textContent = lost.length ? `Not in a photo yet: ${list(lost.map(p => p.n))}` : '';
    g.forEach((x, i) => {
      const mine = P.custom.find(c => c.id === x.key), act = (t, fn, cls = 'link', props = {}) => { const b = el('button', { type: 'button', className: cls, textContent: t, ...props }); b.onclick = fn; return b; };
      const d = el('details', { open: x.key === openKey }, el('summary', { textContent: 'Change this group' }));
      d.ontoggle = () => { if (d.open) openKey = x.key; else if (openKey === x.key) openKey = ''; };
      if (mine) { const t = el('input', { value: mine.t, ariaLabel: 'Group name' }); t.onchange = () => { mine.t = t.value.trim() || mine.t; commit(); }; d.append(t); }
      d.append(el('div', { className: 'pl-chips' }, ...P.people.map(p => { const on = x.ids.includes(p.id); return chip(p, on, () => {
        if (on && x.ids.length === 1) return say('A photo needs at least one person. Remove the photo instead.');
        if (mine) mine.ids = on ? mine.ids.filter(q => q !== p.id) : [...mine.ids, p.id];
        else { const e = P.edits[x.key] ||= { add: [], rm: [] }; e.add = e.add.filter(q => q !== p.id); e.rm = e.rm.filter(q => q !== p.id); e[on ? 'rm' : 'add'].push(p.id); }
        openKey = x.key; commit(); const li = $(`[data-g="${x.key}"]`); li && $$('.chip', li).find(c => c.textContent === p.n)?.focus({ preventScroll: true });
      }); })), el('div', { className: 'pl-acts' },
        act('Make a smaller group from this one', () => { picked = new Set(x.ids); drawMaker(); const f = $('#pl-gname'); f.value = ''; $('#pl-maker').scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); say('Name the new group, then tap the people who leave.'); }),
        act('Remove this photo', () => { mine ? P.custom.splice(P.custom.indexOf(mine), 1) : P.hidden.push(x.key); commit(); say('Photo removed'); })));
      const move = by => { const k = g.map(h => h.key); [k[i], k[i + by]] = [k[i + by], k[i]]; P.order = k; commit(); const b = $(`[data-g="${x.key}"] .pl-mv button:${by < 0 ? 'first' : 'last'}-child`); b && b.focus({ preventScroll: true }); say(`${x.title} is now photo ${i + by + 1}`); };
      box.append(el('li', { 'data-g': x.key }, el('div', { className: 'pl-side' }, el('b', { className: 'pl-n', textContent: i + 1 }),
        el('div', { className: 'pl-mv' }, act('↑', () => move(-1), '', { ariaLabel: `Move ${x.title} earlier`, disabled: !i }), act('↓', () => move(1), '', { ariaLabel: `Move ${x.title} later`, disabled: i === g.length - 1 }))),
        el('div', {}, el('h4', { textContent: x.title }), el('p', { className: 'pl-meta', textContent: `${count(x.ids.length, 'person', 'people')} plus you two, about ${x.min} min` }), el('p', { textContent: list(x.names) }), d),
        el('dl', { className: 'pl-next' }, ...after(x, i === g.length - 1).flatMap(([k, t, w]) => [el('dt', { className: k, textContent: t }), el('dd', { textContent: w })]))));
    });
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
  const commit = () => { save(); drawMaker(); drawGroups(); drawTime(); $('#pl-count').textContent = P.people.length ? count(P.people.length, 'person', 'people') + ' on your list' : ''; $('#pl-empty').hidden = !!P.people.length; };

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
    P.auto = true; P.edits = {}; P.hidden = []; P.custom = []; P.order = null; fill(); names(); drawPeople(); commit(); say('Example family added');
  });
  $('#pl-suggest').addEventListener('click', () => { P.auto = true; P.hidden = []; commit(); say(`${count(groups().length, 'photo')} on your list`); });
  $('#pl-best').addEventListener('click', () => { P.order = null; commit(); say('Back in the smoothest order'); });
  $$('[data-pickset]').forEach(b => b.addEventListener('click', () => { const s = b.dataset.pickset; picked = new Set(s === 'none' ? [] : P.people.filter(p => s === 'all' || p.s === s || p.s === 'both').map(p => p.id)); drawMaker(); }));
  $('#pl-maker').addEventListener('submit', e => {
    e.preventDefault(); const f = $('#pl-gname'), t = f.value.trim();
    if (!picked.size) { say('Tap at least one person first'); $('#pl-tally').textContent = 'Tap at least one person first.'; return; }
    const ids = P.people.map(p => p.id).filter(i => picked.has(i)), nm = P.people.filter(p => picked.has(p.id)).map(p => first(p.n));
    const c = { id: 'x' + uid(), t: t || (nm.length > 3 ? `Group of ${nm.length}` : list(nm)), ids }; P.custom.push(c); picked = new Set(); f.value = ''; commit();
    say(`${c.t} added as photo ${groups().findIndex(g => g.key === c.id) + 1}`); f.focus({ preventScroll: true });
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
    picked = new Set(); fill(); bf.value = ''; be.hidden = true; share(); names(); drawPeople(); drawLinks(); drawPoses(); drawMaker(); drawGroups(); drawTime(); say('Your plan was cleared');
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
      if (!g.length) await block([['Build your groups on the planner and your photo list will show up here.', 's']], M, W - 2 * M);
      const bw = W - 2 * M - 26;
      for (const [i, x] of g.entries()) {
        const f = F.p; c.font = f[0]; const wide = Math.max(...x.names.map(s => c.measureText(s).width)) + 24, cols = Math.max(1, Math.min(3, Math.floor(bw / wide))), cw = bw / cols;
        const say = after(x, i === g.length - 1).map(([k, t, w]) => [`${t}: ${w}`, k === 'done' ? 'r' : 's']), rows = Math.ceil(x.names.length / cols) * 17;
        const tall = 46 + rows + say.reduce((t, [s, k]) => t + lines(s, k, bw - 12).length * F[k][1], 0) + 20;
        await room(Math.min(tall, H - 150)); const y0 = y;
        c.font = `700 19px ${D}`; c.fillStyle = '#A9323D'; c.fillText(i + 1, M, y + 19);
        await block([[x.title, 'b'], [`${count(x.ids.length, 'person', 'people')} plus the couple, about ${x.min} min`, 's']], M + 26, bw, 5);
        for (let a = 0; a < x.names.length; a += cols) {
          await room(17); c.strokeStyle = '#1B1411'; c.lineWidth = .9;
          x.names.slice(a, a + cols).forEach((s, k) => { const px = M + 26 + k * cw; c.strokeRect(px, y + 4, 9, 9); c.font = f[0]; let z = 11.5; while (c.measureText(s).width > cw - 16 && z > 6) c.font = f[0].replace('11.5px', `${z -= .5}px`); c.fillStyle = f[2]; c.fillText(s, px + 15, y + 12.5); }); y += 17;
        }
        y += 4; const y1 = y; await block(say, M + 38, bw - 12, 16);
        if (y > y1) { c.strokeStyle = '#DE5D63'; c.lineWidth = 2; c.beginPath(); c.moveTo(M + 29, y1 + 4); c.lineTo(M + 29, y - 14); c.stroke(); }
      }
      if (g.length > 1) {
        await title('Everyone, and their photo numbers'); const half = (W - 2 * M - 24) / 2, ps = P.people.map(p => [p.n, g.flatMap((x, i) => x.ids.includes(p.id) ? [i + 1] : []).join(', ') || 'none yet']);
        for (let a = 0; a < ps.length; a += 2) { const pair = ps.slice(a, a + 2).map(([s, k]) => lines(`${s}: ${k}`, 'p', half)), h = Math.max(...pair.map(l => l.length)) * F.p[1]; await room(h); const y0 = y; pair.forEach((l, k) => { y = y0; draw(l, 'p', M + k * (half + 24)); }); y = y0 + h; }
        y += 10;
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
    const g = groups(), b = e.currentTarget; if (!g.length) { say('Build a group first'); b.textContent = 'Build a group first'; setTimeout(() => { b.textContent = 'Copy the list to text'; }, 2200); return; }
    const text = [`Family photos${P.place ? `, ${P.place}` : ''}`, ...g.map((x, i) => `${i + 1}. ${x.title}\n${list(x.names)}\n${after(x, i === g.length - 1).map(([, t, w]) => `> ${t}: ${w}`).join('\n')}`)].join('\n\n');
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Couldn’t copy'; }
    setTimeout(() => { b.textContent = 'Copy the list to text'; }, 2200);
  });

  root.plan = { bestOrder, price }; // for testing the order
  fill(); bf.value = P.board; share(); names(); drawPeople(); drawMaker(); drawGroups(); drawTime(); drawLinks(); drawPoses();
})();
