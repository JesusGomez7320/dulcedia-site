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
    a: '', b: '', date: '', place: '', people: [], auto: false, edits: {}, hidden: [], custom: [], order: null, tweak: {}, helpA: '', helpB: '',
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
    aunt: ['Aunt or uncle', 'aunts and uncles', 5], cousin: ['Cousin', 'cousins', 5], chosen: ['Chosen family', 'chosen family', 5], party: ['Wedding party', 'wedding party', 9]
  };
  const WHEN = { before: 'Before the ceremony', after: 'Right after the ceremony', later: 'Later, at the reception' };
  const mins = n => n >= 60 ? 10 : n >= 30 ? 7 : n >= 15 ? 5 : n >= 7 ? 4 : n >= 3 ? 3 : 2;
  // Suggested groups, from how everyone is related: each family, then the same family with people taken away.
  function suggested() {
    const fam = P.people.filter(p => p.r !== 'party'), crew = P.people.filter(p => p.r === 'party'), on = (s, of = fam) => of.filter(p => p.s === s || p.s === 'both'), only = (s, of = fam) => of.some(p => p.s === s), out = [];
    if (!P.auto) return out;
    const add = (key, title, ids) => {
      const e = P.edits[key] || { add: [], rm: [] };
      const has = new Set(ids), rm = new Set(e.rm), more = new Set(e.add); ids = P.people.map(p => p.id).filter(i => (has.has(i) && !rm.has(i)) || more.has(i));
      if (ids.length && !P.hidden.includes(key)) out.push({ key, title, ids });
    };
    if (only('a') && only('b')) add('all', 'Both families together', fam.map(p => p.id));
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
    if (!only('a') && !only('b') && fam.length) chain('c', fam, `${A()} and ${B()}`);
    if (crew.length) add('wall', 'The whole wedding party', crew.map(p => p.id));
    if (only('a', crew) && only('b', crew)) { add('wa', `${own(A())} side of the wedding party`, on('a', crew).map(p => p.id)); add('wb', `${own(B())} side of the wedding party`, on('b', crew).map(p => p.id)); }
    return out;
  }

  /* The order. The biggest photo always goes first. After that, every photo's people are compared with every other's,
     looking for the order where the fewest people have to come back, sizes keep shrinking, and nobody waits around for long. */
  const COST = { back: 10, rise: 24, grow: 1, wait: .5 }; // rise: a photo bigger than the one before it
  function price(sets, ord, m, w, sz) {
    const last = new Int32Array(m).fill(-1); let back = 0, rise = 0, grow = 0, wait = 0;
    const size = g => sz ? sz[g] : sets[g].length;
    ord.forEach((g, i) => {
      for (const p of sets[g]) { const k = w ? w[p] : 1; if (last[p] >= 0 && last[p] < i - 1) { back += k; wait += k * (i - 1 - last[p]); } last[p] = i; }
      const up = i ? size(g) - size(ord[i - 1]) : 0; if (up > 0) { rise++; grow += up; }
    });
    return { cost: back * COST.back + rise * COST.rise + grow * COST.grow + wait * COST.wait, back };
  }
  function bestOrder(full, count) {
    // People who are in exactly the same photos move together, so they're counted as one. That keeps hundreds of guests quick.
    const n = full.length, sz = full.map(s => s.length), sigs = Array.from({ length: count }, () => []); full.forEach((s, g) => s.forEach(p => sigs[p].push(g)));
    const kinds = new Map(), w = [], sets = full.map(() => []);
    sigs.forEach(s => { if (!s.length) return; const k = s.join(); if (!kinds.has(k)) { kinds.set(k, w.length); s.forEach(g => sets[g].push(w.length)); w.push(0); } w[kinds.get(k)]++; });
    const m = w.length, size = i => sz[i], all = [...Array(n).keys()].sort((a, b) => size(b) - size(a) || a - b);
    if (n < 3) return all;
    const has = sets.map(s => new Set(s)), over = (a, b) => sets[a].reduce((t, p) => t + (has[b].has(p) ? w[p] : 0), 0);
    const step = sets.reduce((t, s) => t + s.length, 0) + 4 * n + m; let win = null, low = Infinity, left = 3e7; // stop looking after a fraction of a second
    const cost = o => { left -= step; return price(sets, o, m, w, sz).cost; };
    for (const head of all.filter(i => size(i) === size(all[0])).slice(0, 3)) {
      const rest = all.filter(i => i !== head), near = [head], todo = new Set(rest);
      while (todo.size) { const at = near.at(-1), next = [...todo].sort((a, b) => over(b, at) - over(a, at) || size(b) - size(a))[0]; near.push(next); todo.delete(next); }
      const starts = [near, [head, ...rest], [head, ...near.slice(1).reverse()], ...rest.slice(0, 6).map(k => [head, k, ...near.slice(1).filter(i => i !== k)])];
      for (let ord of starts) {
        if (win && left < 0) return win;
        let c = cost(ord), better = true;
        while (better && left > 0) { // move any run of one to four photos anywhere else, and keep whatever helps
          better = false; let bo = ord, bc = c;
          for (let len = 1; len <= Math.min(4, n - 2); len++) for (let i = 1; i + len <= n && left > 0; i++) {
            const run = ord.slice(i, i + len), rem = [...ord.slice(0, i), ...ord.slice(i + len)];
            for (let k = 1; k <= rem.length; k++) { if (k === i) continue; const t = [...rem.slice(0, k), ...run, ...rem.slice(k)], v = cost(t); if (v < bc - 1e-9) { bc = v; bo = t; } }
          }
          if (bo !== ord) { ord = bo; c = bc; better = true; }
        }
        if (c < low - 1e-9) { low = c; win = ord; }
      }
    }
    return win;
  }
  const crewPhoto = k => k[0] === 'w';
  const whenOf = k => P.tweak[k]?.when || (crewPhoto(k) && P.t.look === 'yes' ? 'before' : 'after');
  let memo = { k: '' }; const known = new Map();
  function groups() {
    const k = JSON.stringify([P.a, P.b, P.people, P.auto, P.edits, P.hidden, P.custom, P.order, P.tweak, P.t.look]); if (memo.k === k) return memo.out;
    const pos = Object.fromEntries(P.people.map((p, i) => [p.id, i])), sig = ids => [...ids].sort().join(), nm = id => P.people[pos[id]].n;
    const mine = P.custom.map(c => ({ key: c.id, title: c.t, ids: c.ids.filter(i => i in pos) })).filter(g => g.ids.length), taken = new Set(mine.map(g => sig(g.ids)));
    const gs = [...mine, ...suggested().filter(g => !taken.has(sig(g.ids)))], nums = g => g.ids.map(i => pos[i]), out = []; let back = 0;
    gs.forEach(g => { const t = P.tweak[g.key] || {}; g.when = whenOf(g.key); g.title = t.t || g.title; g.note = t.note || ''; });
    for (const part of Object.keys(WHEN)) { // each part of the day gets its own smoothest order
      const here = gs.filter(g => g.when === part), sets = here.map(nums); let ord;
      if (P.order) { // they set the order themselves: keep it, and slip any new photo in where it causes the least back and forth
        const at = here.map(g => P.order.indexOf(g.key)); ord = here.map((_, i) => i).filter(i => at[i] >= 0).sort((a, b) => at[a] - at[b]);
        here.forEach((_, i) => { if (at[i] >= 0) return; let bo, bc = Infinity; for (let q = 0; q <= ord.length; q++) { const t = [...ord.slice(0, q), i, ...ord.slice(q)], c = price(sets, t, P.people.length).cost; if (c < bc) { bc = c; bo = t; } } ord = bo; });
      } else { const s = JSON.stringify(sets); if (!known.has(s)) { if (known.size > 40) known.clear(); known.set(s, bestOrder(sets, P.people.length)); } ord = known.get(s); }
      back += price(sets, ord, P.people.length).back; out.push(...ord.map(i => here[i]));
    }
    const on = {}; out.forEach((g, i) => { g.set = new Set(g.ids); g.ids.forEach(id => (on[id] ||= []).push(i)); });
    out.forEach((g, i) => {
      const next = out[i + 1], flow = next && next.when === g.when, later = id => on[id].find(q => q > i) ?? -1, aside = {};
      g.names = g.ids.map(nm); g.min = P.tweak[g.key]?.min || mins(g.ids.length); g.last = !next;
      g.done = g.ids.filter(id => later(id) < 0).map(nm);
      g.ids.forEach(id => { const q = later(id); if (q > i + 1 || (q === i + 1 && !flow)) (aside[q] ||= []).push(nm(id)); });
      g.aside = Object.entries(aside).map(([q, w]) => [out[q].when === g.when ? `Step aside until photo ${+q + 1}` : `Free for now, back for photo ${+q + 1} (${WHEN[out[q].when].toLowerCase()})`, w]);
      g.stay = flow ? g.ids.filter(id => next.set.has(id)).map(nm) : [];
      g.call = flow ? next.ids.filter(id => !g.set.has(id)).map(nm) : [];
    });
    out.back = back; out.parts = new Set(out.map(g => g.when)).size;
    memo = { k, out }; return out;
  }
  // What the person gathering says once a photo is taken. In a big crowd, only the people who move get named.
  const after = (g, say = list) => {
    if (g.last) return [['done', 'All done', 'Everyone can go enjoy the party.']];
    const crowd = g.stay.length > 9 && g.stay.length < g.ids.length, stay = g.stay.length && ['stay', 'Stay', g.stay.length === g.ids.length ? 'Everyone' : crowd ? 'Everyone else' : say(g.stay)];
    return [!crowd && stay, g.done.length && ['done', 'Done, go enjoy', g.done.length === g.ids.length ? 'Everyone in this photo' : say(g.done)],
      ...g.aside.map(([t, w]) => ['aside', t, w.length === g.ids.length ? 'Everyone in this photo' : say(w)]), crowd && stay, g.call.length && ['call', 'Call over', say(g.call)]].filter(Boolean);
  };
  const short = a => a.length > 16 ? `${a.slice(0, 12).join(', ')} and ${a.length - 12} more` : list(a);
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
    const t = P.t, C = toMin(t.start), len = +t.len, fl = t.look === 'yes', gs = groups(), pre = gs.filter(g => g.when === 'before'), aft = gs.filter(g => g.when === 'after' && (fl || !crewPhoto(g.key))), post = gs.filter(g => g.when === 'later'), crewAft = fl ? [] : gs.filter(g => g.when === 'after' && crewPhoto(g.key)), add = a => a.reduce((n, g) => n + g.min, 0), fam = aft.length || !gs.length ? famMin(aft) : 0, d1 = drive(+t.d1), d2 = drive(+t.d2);
    const sun = t.set ? toMin(t.set) : null, ev = [], tips = [];
    if (isNaN(C)) return { ev, tips: ['Add your ceremony time to see your timeline.'] };
    const put = (at, title, text, kind = '') => ev.push({ at: r5(at), title, text, kind });
    const tuck = C - 30, party = tuck - Math.max(fl ? 45 : 0, pre.length ? Math.ceil((add(pre) + 10) / 5) * 5 : 0), look = party - 30, arrive = (fl ? look : party) - 15, leave = arrive - d1, dress = leave - 45, detail = dress - 45, open = detail - 15;
    put(open, 'Photo and video arrive', 'We unpack, find the good light and say hi. Have rings, invitations, perfume and anything sentimental in one box.', 'gear');
    put(detail, 'Details and getting ready', 'Dress, rings, letters, and the people you love being themselves.');
    put(dress, 'Getting dressed', 'Hair and makeup done before this. It’s the step that runs late most, so we protect it.');
    if (d1) put(leave, 'Pack up and drive', `${t.d1} minutes on the map, ${d1} on the plan. The extra covers traffic, parking and loading gear.`, 'drive');
    put(arrive, 'Arrive and set up', 'Microphones, cameras and a quick walk of the space.', 'gear');
    if (fl) { put(look, 'First look', 'Just the two of you, then a few portraits while nobody’s waiting.'); }
    if (fl || pre.length) put(party, pre.every(g => crewPhoto(g.key)) ? 'Wedding party photos' : 'Photos before the ceremony', pre.length ? `${count(pre.length, 'photo')} from your list, about ${add(pre)} minutes.` : 'Everyone together, then smaller groups.');
    put(tuck, 'Out of sight', 'Guests are arriving. Sit down, have water and a snack, and breathe.', 'rest');
    put(C, 'Ceremony', count(len, 'minute') + '. Phones away, if you’d like. We’ve got it.', 'big');
    let x = C + len;
    put(x, 'Hugs and a quiet minute', 'Ten minutes for the two of you before anyone asks you for anything.', 'rest'); x += 10;
    if (fam) put(x, 'Family photos', `About ${fam} minutes${aft.length ? ` for ${count(aft.length, 'photo')}` : ''}. Biggest group first, then people leave as they’re done.`, 'big'); x += fam;
    const famEnd = x;
    if (!fl && (crewAft.length || !gs.some(g => crewPhoto(g.key)))) { put(x, 'Wedding party photos', 'Everyone together, then smaller groups.'); x += Math.max(20, Math.ceil(add(crewAft) / 5) * 5); }
    put(x, 'Portraits of you two', fl ? 'A short set, since you already have your first look photos.' : 'Your first real time alone as a married couple.'); x += fl ? 15 : 25;
    const portEnd = x;
    if (d2) { put(x, 'Pack up and drive', `${t.d2} minutes on the map, ${d2} on the plan, with loading and parking.`, 'drive'); x += d2; }
    put(x, 'Reception set-up', 'We light the dance floor, set up audio for speeches, and photograph the room before guests sit down.', 'gear'); x += 20;
    x = Math.max(x, C + len + 60 + d2);
    const dinner = x + 25;
    put(x, 'Grand entrance and first dance', 'Going straight into the first dance keeps everyone’s attention.', 'big');
    put(dinner, 'Dinner', 'You two eat first. Feeding your vendors at the same time means nobody misses a speech.', 'rest');
    put(dinner + 50, 'Speeches', 'Best between courses, with speakers near the light.');
    if (post.length) put(dinner + 70, 'Last group photos', `${count(post.length, 'photo')} from your list, about ${add(post)} minutes.`);
    put(dinner + 80 + (post.length ? Math.ceil(add(post) / 5) * 5 : 0), 'Parent dances and cake', 'A good time for grandparents who may be heading home early.');
    put(dinner + 110 + (post.length ? Math.ceil(add(post) / 5) * 5 : 0), 'Open dancing', 'This is where the joyful, sweaty photos happen.', 'big');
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
    if (fam > 40) tips.push(`Family photos are at ${fam} minutes. If that feels long, remove a few groups or move some to before the ceremony.`);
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
  // Finding one person in a long list. Accents don't matter.
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const sift = f => { const q = plain(f.value.trim()), box = $(f.dataset.for); let n = 0; [...box.children].forEach(c => { const off = !!q && !c.dataset.n.includes(q); c.hidden = off; n += !off; }); f.setAttribute('aria-label', q ? `Find someone, ${count(n, 'match', 'matches')}` : 'Find someone'); };
  const counts = () => { $('#pl-count').textContent = P.people.length ? count(P.people.length, 'person', 'people') + ' on your list' : ''; $('#pl-empty').hidden = !!P.people.length; $$('.pl-find').forEach(f => { f.hidden = P.people.length < 13; if (f.hidden) f.value = ''; }); };
  // One step back, for anything that removes or replaces something.
  let past = null;
  const mark = label => { past = { label, p: JSON.stringify(P) }; $$('.pl-undo').forEach(b => { b.hidden = false; b.textContent = label; }); };
  const undo = () => { if (!past) return; const t = P.t; P = { ...fresh(), ...JSON.parse(past.p) }; past = null; $$('.pl-undo').forEach(b => { b.hidden = true; }); fill(); names(); drawPeople(); commit(); say('Undone'); };
  function drawPeople() {
    const box = $('#pl-people'); box.replaceChildren();
    P.people.forEach(p => {
      const nm = el('input', { value: p.n, ariaLabel: 'Full name' });
      nm.onchange = () => { p.n = nm.value.trim() || p.n; nm.value = p.n; commit(); };
      const x = el('button', { type: 'button', className: 'pl-x', textContent: '×', ariaLabel: `Remove ${p.n}` });
      x.onclick = () => { mark(`Undo removing ${p.n}`); P.people = P.people.filter(q => q !== p); P.custom.forEach(c => { c.ids = c.ids.filter(i => i !== p.id); }); P.custom = P.custom.filter(c => c.ids.length); commit(); drawPeople(); say(`${p.n} removed`); $('#pl-name').focus({ preventScroll: true }); };
      box.append(el('li', { 'data-n': plain(p.n) }, nm, pick(sideOpts(), p.s, `Whose family is ${p.n}`, v => { p.s = v; commit(); }), pick(Object.entries(ROLE).map(([k, v]) => [k, v[0]]), p.r, `How ${p.n} is related`, v => { p.r = v; commit(); }), x));
    });
    counts(); sift($('#pl-find'));
  }
  let openKey = '', openFind = '', picked = new Set();
  const chip = (p, on, fn) => { const b = el('button', { type: 'button', className: 'chip', textContent: p.n, ariaPressed: String(on), 'data-n': plain(p.n) }); b.onclick = fn; return b; };
  function drawMaker() {
    picked = new Set([...picked].filter(i => P.people.some(p => p.id === i)));
    $('#pl-maker').hidden = !P.people.length; $('#pl-wait').hidden = !!P.people.length;
    $('#pl-who').replaceChildren(...P.people.map(p => chip(p, picked.has(p.id), e => { picked.has(p.id) ? picked.delete(p.id) : picked.add(p.id); e.currentTarget.setAttribute('aria-pressed', picked.has(p.id)); tally(); })));
    $('#pl-suggest').hidden = P.auto && !P.hidden.length; $('#pl-suggest').textContent = P.auto ? 'Bring back the suggested groups you removed' : 'Suggest groups for us';
    $('[data-pickset=party]').hidden = !P.people.some(p => p.r === 'party'); sift($('#pl-find2')); tally();
  }
  const tally = () => { $('#pl-tally').textContent = picked.size ? `${count(picked.size, 'person', 'people')} plus you two` : 'Tap everyone who’s in this photo.'; };
  const metaOf = x => `${count(x.ids.length, 'person', 'people')} plus you two, about ${x.min} min`;
  function drawSum() {
    const g = groups();
    $('#pl-sum').textContent = g.length ? `${count(g.length, 'photo')}, about ${famMin(g)} minutes. ${g.back ? `${count(g.back, 'time')} someone steps back in.` : 'Nobody has to come back.'}` : '';
    $('#pl-tools').hidden = !g.length; $('#pl-best').hidden = !P.order; $('#pl-lock').hidden = !!P.order;
  }
  function drawGroups() {
    const g = groups(), box = $('#pl-groups'), act = (t, fn, cls = 'link', props = {}) => { const b = el('button', { type: 'button', className: cls, textContent: t, ...props }); b.onclick = fn; return b; };
    box.replaceChildren(); $('#pl-none').hidden = !!g.length; drawSum();
    const used = new Set(g.flatMap(x => x.ids)), lost = P.people.filter(p => !used.has(p.id)), lb = $('#pl-lost');
    lb.hidden = !g.length || !lost.length; lb.textContent = lost.length ? `Not in a photo yet: ${short(lost.map(p => p.n))}` : '';
    // Redraw after a change, but keep the photo they're working on where it was on the screen.
    const hold = (key, fn) => { const top = () => $(`[data-g="${key}"]`)?.getBoundingClientRect().top, was = top(), sc = $(`[data-g="${key}"] .pl-chips`)?.scrollTop; fn(); const now = top(); if (was != null && now != null) scrollBy({ top: now - was, behavior: 'instant' }); const c = $(`[data-g="${key}"] .pl-chips`); if (c && sc) c.scrollTop = sc; };
    g.forEach((x, i) => {
      const mine = P.custom.find(c => c.id === x.key), tw = (k, v) => { const t = P.tweak[x.key] ||= {}; if (v) t[k] = v; else delete t[k]; };
      const peers = g.filter(h => h.when === x.when), spot = peers.indexOf(x), base = g.indexOf(peers[0]);
      const goTo = (to, focus) => { const k = peers.map(h => h.key); k.splice(spot, 1); k.splice(to, 0, x.key); P.order = [...g.slice(0, base).map(h => h.key), ...k, ...g.slice(base + k.length).map(h => h.key)]; hold(x.key, commit); $(`[data-g="${x.key}"] ${focus}`)?.focus({ preventScroll: true }); say(`${x.title} is now photo ${base + to + 1}`); };
      const h4 = el('h4', { textContent: x.title }), meta = el('p', { className: 'pl-meta', textContent: metaOf(x) }), note = el('p', { className: 'pl-note', textContent: x.note, hidden: !x.note });
      const d = el('details', {}, el('summary', { textContent: 'Adjust this photo' }));
      const panel = () => {
        if (d.children.length > 1) return;
        const box = (label, f) => el('label', {}, el('span', { textContent: label }), f);
        const nameF = el('input', { value: x.title }); nameF.onchange = () => { const v = nameF.value.trim(); if (!v) { nameF.value = x.title; return; } mine ? mine.t = v : tw('t', v); x.title = h4.textContent = v; save(); };
        const minF = el('input', { type: 'number', min: 1, max: 60, value: x.min, inputMode: 'numeric' }); minF.onchange = () => { const v = Math.min(60, Math.max(0, Math.round(+minF.value || 0))); tw('min', v); save(); const now = groups().find(h => h.key === x.key); minF.value = now.min; meta.textContent = metaOf(now); drawSum(); drawTime(); };
        const noteF = el('input', { value: x.note, placeholder: 'Uncle Pete arrives at 5, meet by the fountain' }); noteF.onchange = () => { const v = noteF.value.trim(); tw('note', v); note.textContent = v; note.hidden = !v; save(); };
        const whenF = pick(Object.entries(WHEN), x.when, 'When to take this photo', v => { tw('when', v); hold(x.key, commit); $(`[data-g="${x.key}"] .pl-when select`)?.focus({ preventScroll: true }); say(`${x.title} moved to ${WHEN[v].toLowerCase()}`); });
        const spotF = pick(peers.map((_, q) => [String(q), `Photo ${base + q + 1}`]), String(spot), 'Photo number', v => goTo(+v, '.pl-spot select'));
        const find = el('input', { className: 'pl-find', type: 'search', placeholder: 'Find someone', value: openFind, hidden: P.people.length < 13 }), chips = el('div', { className: 'pl-chips' }, ...P.people.map(p => { const on = x.set.has(p.id); return chip(p, on, () => {
          if (on && x.ids.length === 1) return say('A photo needs at least one person. Remove the photo instead.');
          if (mine) mine.ids = on ? mine.ids.filter(q => q !== p.id) : [...mine.ids, p.id];
          else { const e = P.edits[x.key] ||= { add: [], rm: [] }; e.add = e.add.filter(q => q !== p.id); e.rm = e.rm.filter(q => q !== p.id); e[on ? 'rm' : 'add'].push(p.id); }
          openKey = x.key; hold(x.key, commit); const li = $(`[data-g="${x.key}"]`), q = P.people.indexOf(p); li && $$('.chip', li)[q]?.focus({ preventScroll: true });
        }); }));
        const look = () => { const q = plain(find.value.trim()); [...chips.children].forEach(c => { c.hidden = !!q && !c.dataset.n.includes(q); }); }; find.oninput = () => { openFind = find.value; look(); }; look();
        d.append(el('div', { className: 'pl-tune' }, el('div', { className: 'wide' }, box('Name', nameF)), el('div', { className: 'pl-when' }, box('When', whenF)), el('div', { className: 'pl-spot' }, box('Place in line', spotF)), el('div', {}, box('Minutes', minF)), el('div', { className: 'wide' }, box('Note for the day (optional)', noteF))),
          el('p', { className: 'pl-lab', textContent: 'Who’s in it? Tap to add or remove.' }), find, chips, el('div', { className: 'pl-acts' },
          act('Make a smaller group from this one', () => { picked = new Set(x.ids); drawMaker(); const f = $('#pl-gname'); f.value = ''; $('#pl-maker').scrollIntoView({ block: 'start' }); f.focus({ preventScroll: true }); say('Name the new group, then tap the people who leave.'); }),
          act('Remove this photo', () => { mark(`Undo removing “${x.title}”`); if (mine) { P.custom.splice(P.custom.indexOf(mine), 1); delete P.tweak[x.key]; } else P.hidden.push(x.key); commit(); say('Photo removed. You can undo it.'); $('.pl-order .pl-undo').focus({ preventScroll: true }); })));
      };
      if (x.key === openKey) { panel(); d.open = true; }
      d.ontoggle = () => { if (d.open) { if (openKey !== x.key) openFind = ''; openKey = x.key; panel(); } else if (openKey === x.key) openKey = ''; };
      if (g.parts > 1 && !spot) box.append(el('li', { className: 'pl-part', textContent: WHEN[x.when] }));
      box.append(el('li', { 'data-g': x.key }, el('div', { className: 'pl-side' }, el('b', { className: 'pl-n', textContent: i + 1 }),
        el('div', { className: 'pl-mv' }, act('↑', () => goTo(spot - 1, '.pl-mv button:first-child'), '', { ariaLabel: `Move ${x.title} earlier`, disabled: !spot }), act('↓', () => goTo(spot + 1, '.pl-mv button:last-child'), '', { ariaLabel: `Move ${x.title} later`, disabled: spot === peers.length - 1 }))),
        el('div', {}, h4, meta, el('p', { textContent: short(x.names) }), note, d),
        el('dl', { className: 'pl-next' }, ...after(x, short).flatMap(([k, t, w]) => [el('dt', { className: k, textContent: t }), el('dd', { textContent: w })]))));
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
  const commit = () => { save(); drawMaker(); drawGroups(); drawTime(); counts(); };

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
    // Pasting a whole list works too: one per line, separated by commas, or copied from a spreadsheet.
    const add = n.split(/[\n,;]+/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean); if (!add.length) return f.focus();
    if (add.length > 1) mark(`Undo adding ${add.length} people`);
    add.forEach(s => P.people.push({ id: uid(), n: s, s: $('input[name=pl-side]:checked').value, r: $('#pl-role').value }));
    f.value = ''; $('#pl-find').value = ''; f.focus({ preventScroll: true }); commit(); drawPeople(); $('#pl-people').scrollTop = 1e7; say(add.length > 1 ? `${add.length} people added` : `${add[0]} added`);
  });
  $('#pl-name').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#pl-add').requestSubmit(); } });
  $$('.pl-find').forEach(f => f.addEventListener('input', () => sift(f)));
  $$('.pl-undo').forEach(b => b.addEventListener('click', undo));
  $('#pl-lock').addEventListener('click', () => { P.order = groups().map(g => g.key); commit(); say('Order saved. It won’t change unless you move something.'); $('#pl-best').focus({ preventScroll: true }); });
  $('#pl-demo').addEventListener('click', () => {
    if (!P.a && !P.b) { P.a = 'Ana'; P.b = 'Ben'; }
    P.people = [['Rosa Morales', 'a', 'parent'], ['Luis Morales', 'a', 'parent'], ['Elena Morales', 'a', 'sibling'], ['Marco Diaz', 'a', 'inlaw'], ['Lucia Diaz', 'a', 'niece'], ['Carmen Morales', 'a', 'grand'], ['Teresa Vega', 'a', 'aunt'], ['Hugo Vega', 'a', 'aunt'], ['Diego Vega', 'a', 'cousin'],
      ['Linda Clark', 'b', 'parent'], ['Tom Clark', 'b', 'parent'], ['Will Clark', 'b', 'sibling'], ['June Clark', 'b', 'grand'], ['Pete Clark', 'b', 'aunt']].map(([n, s, r]) => ({ id: uid(), n, s, r }));
    P.auto = true; P.edits = {}; P.hidden = []; P.custom = []; P.order = null; P.tweak = {}; fill(); names(); drawPeople(); commit(); say('Example family added');
  });
  $('#pl-suggest').addEventListener('click', () => { P.auto = true; P.hidden = []; commit(); say(`${count(groups().length, 'photo')} on your list`); });
  $('#pl-best').addEventListener('click', () => { mark('Undo, go back to our order'); P.order = null; commit(); say('Back in the smoothest order'); });
  $$('[data-pickset]').forEach(b => b.addEventListener('click', () => { const s = b.dataset.pickset; picked = new Set(s === 'none' ? [] : P.people.filter(p => s === 'all' || s === p.r || p.s === s || p.s === 'both').map(p => p.id)); drawMaker(); }));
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
    clearTimeout(sure); sure = 0; reset.textContent = 'Start over'; P = fresh(); past = null; $$('.pl-undo').forEach(b => { b.hidden = true; }); try { localStorage.removeItem(KEY); } catch {}
    picked = new Set(); fill(); bf.value = ''; be.hidden = true; share(); names(); drawPeople(); drawLinks(); drawPoses(); drawMaker(); drawGroups(); drawTime(); say('Your plan was cleared');
  });

  /* ---------- PDF: each page is drawn, so any name in any alphabet prints correctly ---------- */
  const DAY = ['Eat breakfast, and keep water and snacks where you’re getting ready.', 'Put rings, invitations and heirlooms in one box before we arrive.', 'Give this list to one helper on each side of the family.', 'Ask family in the first photo to stay near the front after the ceremony.', 'If something runs late, let us know. We’ll rearrange so you don’t have to.'];
  const LOOK = [['How it should feel', 'feel'], ['Photos you can’t miss', 'must'], ['Please skip', 'skip']];
  const whoWhere = g => P.people.map(p => [p.n, g.flatMap((x, i) => x.set.has(p.id) ? [i + 1] : []).join(', ') || 'none yet']);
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
      const bw = W - 2 * M - 26; let part = '';
      for (const [i, x] of g.entries()) {
        if (g.parts > 1 && x.when !== part) { part = x.when; await room(120); await block([[part && WHEN[part], 'r']], M, W - 2 * M, 6); }
        const f = F.p; c.font = f[0]; const wide = Math.max(...x.names.map(s => c.measureText(s).width)) + 24, cols = Math.max(1, Math.min(3, Math.floor(bw / wide))), cw = bw / cols;
        const say = [...(x.note ? [[`Note: ${x.note}`, 'b']] : []), ...after(x).map(([k, t, w]) => [`${t}: ${w}`, k === 'done' ? 'r' : 's'])], rows = Math.ceil(x.names.length / cols) * 17;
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
        await title('Everyone, and their photo numbers'); const half = (W - 2 * M - 24) / 2, ps = whoWhere(g);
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
        for (const [q, k] of LOOK) if (P[k].trim()) await block([[q, 'b'], [P[k].trim(), 'p']], M, W - 2 * M);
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
      await block(DAY.map(s => ['•  ' + s, 'p']), M, W - 2 * M);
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

  /* ---------- Word: a real .docx with ordinary paragraphs, so couples can change anything in Word, Google Docs or Pages ---------- */
  const xml = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  async function word(whole) {
    const g = groups(), rels = [], media = [];
    const run = (s, pr = '') => String(s).split('\n').map((t, i) => `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${xml(t)}</w:t></w:r>`).join('');
    const p = (inner, style = '', more = '') => `<w:p>${style || more ? `<w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${more}</w:pPr>` : ''}${inner}</w:p>`;
    const B1 = '<w:b/>', RED = '<w:b/><w:color w:val="A9323D"/>', body = [], put = (...a) => body.push(p(...a));
    const who = [P.a, P.b].map(s => s.trim()).filter(Boolean).join(' & '), day = P.date && new Date(P.date + 'T12:00');
    put(run(who || 'Our wedding day'), 'Title');
    put(run([whole ? 'Wedding day photo plan' : 'Family photo list', day && !isNaN(day) ? day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : ''].filter(Boolean).join(', ')), 'Subtitle');
    if (g.length || !whole) {
      put(run(g.length ? `Family photos: ${count(g.length, 'photo')}, about ${famMin(g)} minutes` : 'Family photos'), 'Heading1');
      [P.place && ['Where', P.place], P.helpA && [`${own(A())} side helper`, P.helpA], P.helpB && [`${own(B())} side helper`, P.helpB]].filter(Boolean).forEach(([k, v]) => put(run(k + ': ', B1) + run(v)));
      if (!g.length) put(run('Build your groups on the planner and your photo list will show up here.'));
      let part = '';
      g.forEach(x => {
        if (g.parts > 1 && x.when !== part) put(run(WHEN[part = x.when]), 'Heading2');
        put(run(x.title), 'Heading3', '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>'); put(run(`${count(x.ids.length, 'person', 'people')} plus the couple, about ${x.min} min`), 'Small', '<w:keepNext/>');
        put(x.names.map((n, i) => run(`☐\u00a0${n.replace(/ /g, '\u00a0')}${i < x.names.length - 1 ? '\u00a0\u00a0\u00a0 ' : ''}`)).join(''));
        if (x.note) put(run('Note: ', B1) + run(x.note), 'Cue');
        after(x).forEach(([k, t, w]) => put(run(t + ': ', k === 'done' ? RED : B1) + run(w), 'Cue'));
      });
      if (g.length > 1) { put(run('Everyone, and their photo numbers'), 'Heading1'); whoWhere(g).forEach(([n, k]) => put(run(n + ': ', B1) + run(k), 'Tight')); }
    }
    if (whole) {
      const { ev, tips } = timeline(); put(run('Timeline'), 'Heading1');
      ev.forEach(e => { put(run(clock(e.at) + '   ', RED) + run(e.title + (e.late ? ' (after coverage ends)' : ''), B1), 'Tight', '<w:keepNext/>'); put(run(e.text), 'Small'); });
      if (tips.length) { put(run('Worth a look'), 'Heading2'); tips.forEach(t => put(run('•  ' + t))); }
      const ps = $$('[data-pose]').filter(b => P.poses.includes(b.dataset.pose)), all = [...(P.board ? [{ u: P.board, n: 'our board' }] : []), ...P.links];
      if (ps.length || all.length || P.feel || P.must || P.skip) {
        put(run('The look'), 'Heading1');
        LOOK.forEach(([q, k]) => { if (P[k].trim()) { put(run(q), 'Heading2'); put(run(P[k].trim())); } });
        if (ps.length) {
          put(run('Poses we picked'), 'Heading2'); let row = '';
          for (const b of ps) {
            const im = await picture(b.dataset.src); if (!im) continue;
            const cv = el('canvas', { width: 360, height: 480 }), k = Math.max(360 / im.width, 480 / im.height); cv.getContext('2d').drawImage(im, (360 - im.width * k) / 2, (480 - im.height * k) / 2, im.width * k, im.height * k);
            const n = media.length + 1, id = `pic${n}`, cx = 1371600, cy = 1828800, alt = xml(b.dataset.label); media.push(new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/jpeg', .85))).arrayBuffer()));
            rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${n}.jpg"/>`);
            row += `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="${alt}" descr="${alt}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="${alt}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>${run('  ')}`;
          }
          if (row) put(row); put(run(ps.map(b => b.dataset.label).join(', ')));
        }
        if (all.length) { put(run('Inspiration'), 'Heading2'); all.forEach((l, i) => { rels.push(`<Relationship Id="link${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xml(l.u)}" TargetMode="External"/>`); put(run(`${site(l.u)}${l.n ? ': ' + l.n : ''}  `) + `<w:hyperlink r:id="link${i}">${run(l.u, '<w:color w:val="A9323D"/><w:u w:val="single"/>')}</w:hyperlink>`); }); }
      }
      put(run('On the day'), 'Heading1'); DAY.forEach(t => put(run('•  ' + t)));
    }
    const W0 = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', PK = 'http://schemas.openxmlformats.org/package/2006/', OD = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', AP = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
    const face = f => `<w:rFonts w:ascii="${f}" w:hAnsi="${f}" w:cs="${f}"/>`, style = (id, name, pPr, rPr, next = 'Normal') => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="${next}"/><w:qFormat/><w:pPr>${pPr}</w:pPr><w:rPr>${rPr}</w:rPr></w:style>`;
    const styles = `${head}<w:styles ${W0}><w:docDefaults><w:rPrDefault><w:rPr>${face('Georgia')}<w:color w:val="1B1411"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${[
      style('Title', 'Title', '<w:spacing w:after="40"/>', face('Arial') + '<w:b/><w:sz w:val="52"/>'), style('Subtitle', 'Subtitle', '<w:spacing w:after="200"/>', '<w:color w:val="62554B"/>'),
      style('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/>', face('Arial') + '<w:b/><w:sz w:val="34"/>'), style('Heading2', 'heading 2', '<w:keepNext/><w:spacing w:before="260" w:after="80"/><w:outlineLvl w:val="1"/>', face('Arial') + '<w:b/><w:color w:val="A9323D"/><w:sz w:val="26"/>'),
      style('Heading3', 'heading 3', '<w:keepNext/><w:spacing w:before="260" w:after="20"/><w:outlineLvl w:val="2"/>', face('Arial') + '<w:b/><w:sz w:val="24"/>'),
      style('Small', 'Small', '<w:spacing w:after="80"/>', '<w:color w:val="62554B"/><w:sz w:val="20"/>'), style('Cue', 'Cue', '<w:pBdr><w:left w:val="single" w:sz="12" w:space="8" w:color="DE5D63"/></w:pBdr><w:spacing w:after="0"/><w:ind w:left="240"/>', '<w:sz w:val="20"/>', 'Cue'), style('Tight', 'Tight', '<w:spacing w:after="20"/>', '', 'Tight')].join('')}</w:styles>`;
    const NS = `${W0} xmlns:r="${OD}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"`;
    return zip([
      ['[Content_Types].xml', `${head}<Types xmlns="${PK}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${AP}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${AP}styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${AP}numbering+xml"/></Types>`],
      ['_rels/.rels', `${head}<Relationships xmlns="${PK}relationships"><Relationship Id="r1" Type="${OD}/officeDocument" Target="word/document.xml"/></Relationships>`],
      ['word/document.xml', `${head}<w:document ${NS}><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`],
      ['word/_rels/document.xml.rels', `${head}<Relationships xmlns="${PK}relationships"><Relationship Id="st" Type="${OD}/styles" Target="styles.xml"/><Relationship Id="nu" Type="${OD}/numbering" Target="numbering.xml"/>${rels.join('')}</Relationships>`],
      ['word/styles.xml', styles],
      ['word/numbering.xml', `${head}<w:numbering ${W0}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="500" w:hanging="500"/></w:pPr><w:rPr><w:color w:val="A9323D"/></w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
      ...media.map((d, i) => [`word/media/${i + 1}.jpg`, d])]);
  }
  function zip(files) { // a plain zip with nothing compressed, which is all a .docx needs
    const enc = new TextEncoder(), table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
    const crc = b => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const num = (...f) => { const o = []; f.forEach(([v, n]) => { for (let i = 0; i < n; i++) o.push((v >>> (8 * i)) & 255); }); return new Uint8Array(o); };
    const parts = [], dir = []; let at = 0, dirSize = 0;
    files.forEach(([name, d]) => {
      const n = enc.encode(name), b = typeof d === 'string' ? enc.encode(d) : d, info = [[20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [crc(b), 4], [b.length, 4], [b.length, 4], [n.length, 2], [0, 2]];
      const h = num([0x04034b50, 4], ...info), c = num([0x02014b50, 4], [20, 2], ...info, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]);
      parts.push(h, n, b); dir.push(c, n); at += h.length + n.length + b.length; dirSize += c.length + n.length;
    });
    return new Blob([...parts, ...dir, num([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [dirSize, 4], [at, 4], [0, 2])], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  const fileName = (whole, ext) => `${[P.a, P.b].map(s => first(s)).filter(Boolean).join('-and-') || 'our-wedding'}-${whole ? 'photo-plan' : 'family-photos'}.${ext}`.replace(/[\\/:*?"<>|]/g, '');
  $$('[data-pdf],[data-word]').forEach(b => b.addEventListener('click', async () => {
    const doc = b.dataset.word, kind = doc || b.dataset.pdf, whole = kind !== 'family', old = b.textContent; b.disabled = true; b.textContent = doc ? 'Making your Word file…' : 'Making your PDF…';
    try {
      const blob = await (doc ? word(whole) : pdf(whole)), name = fileName(whole, doc ? 'docx' : 'pdf');
      if (kind === 'share') { try { await navigator.share({ files: [new File([blob], name, { type: blob.type })], title: 'Wedding day photo plan' }); } catch (e) { if (e.name !== 'AbortError') throw e; } }
      else { const u = URL.createObjectURL(blob), a = el('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
      b.textContent = old;
    } catch (e) { console.error(e); b.textContent = 'That didn’t work. Try again'; }
    b.disabled = false;
  }));
  try { if (navigator.canShare && matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })) $('[data-pdf=share]').hidden = false; } catch {}
  $('#pl-copy').addEventListener('click', async e => {
    const g = groups(), b = e.currentTarget; if (!g.length) { say('Build a group first'); b.textContent = 'Build a group first'; setTimeout(() => { b.textContent = 'Copy the list to text'; }, 2200); return; }
    const text = [`Family photos${P.place ? `, ${P.place}` : ''}`, ...g.map((x, i) => `${g.parts > 1 && x.when !== g[i - 1]?.when ? WHEN[x.when].toUpperCase() + '\n\n' : ''}${i + 1}. ${x.title}\n${list(x.names)}${x.note ? `\nNote: ${x.note}` : ''}\n${after(x).map(([, t, w]) => `> ${t}: ${w}`).join('\n')}`)].join('\n\n');
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Couldn’t copy'; }
    setTimeout(() => { b.textContent = 'Copy the list to text'; }, 2200);
  });

  root.plan = { bestOrder, price }; // for testing the order
  fill(); bf.value = P.board; share(); names(); drawPeople(); drawMaker(); drawGroups(); drawTime(); drawLinks(); drawPoses();
})();
