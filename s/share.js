/* ─── Prevoya · the shared passport page (A3) ─────────────────────────
 * Renders EXCLUSIVELY what the sanitizing endpoint sends — this file has
 * no slot for spend, coordinates, times, or the current day (defense by
 * anatomy, ASSET_SURFACES_SPEC §2.2). Anonymous, token-gated, no login. */

import { anonMap, anonToggle } from '../shared/anon-saves.js';

const cfg = window.TRIPOS_SUPABASE || {};
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = (id) => document.getElementById(id);

const MONTH_ABBR = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const AREA_TINT = {
  Canggu: 'var(--area-canggu)', Uluwatu: 'var(--area-uluwatu)', Ubud: 'var(--area-ubud)',
  Seminyak: 'var(--area-seminyak)', Sanur: 'var(--area-sanur)', Denpasar: 'var(--area-denpasar)',
  'East Bali': 'var(--area-eastbali)', 'Nusa Penida': 'var(--area-penida)',
  'Gili Trawangan': 'var(--area-gili)', Lombok: 'var(--area-lombok)'
};
const CAT_CC = {
  beach: 'var(--cat-beach)', food: 'var(--cat-food)', nightlife: 'var(--cat-night)',
  work: 'var(--cat-work)', wellness: 'var(--cat-wellness)', explore: 'var(--cat-explore)', gym: 'var(--cat-gym)',
  cafe: 'var(--cat-work)', 'day-club': 'var(--cat-dayclub)', surf: 'var(--cat-surf)'
};
const PHASE_COLOR = { dawn: '#ffb454', day: '#3dffd0', golden: '#ffb454', dusk: '#a78bfa', night: '#4cc9f0' };

/* the abstract map — same grammar as every Prevoya surface (SVG needs literals) */
const AREA_XY = {
  Canggu: [100, 128], Seminyak: [127, 144], Denpasar: [153, 131], Sanur: [172, 145],
  Ubud: [142, 105], Uluwatu: [156, 180], 'Nusa Penida': [229, 175],
  'East Bali': [252, 122], 'Gili Trawangan': [300, 150], 'Lombok': [306, 182]
};
const AREA_HEX = {
  Canggu: '#3dffd0', Ubud: '#4ade80', Seminyak: '#ffb454', Uluwatu: '#a78bfa',
  'Nusa Penida': '#4cc9f0', Sanur: '#4cc9f0', Denpasar: '#ff6b6b',
  'East Bali': '#fbbf24', 'Gili Trawangan': '#7dd3fc', 'Lombok': '#f472b6'
};

/* REALITY (Guy 2026-09-08): the shared route = where the stamps say the
   trip went, chronological area runs. Day counts are run spans (first→last
   stamp date). A 1-day out-and-back bounce is a stamp cluster, not a route
   change — dropped from the line, its dots still land. */
function liveStops(stamps) {
  const seq = [];
  stamps.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((s) => {
    const reg = String(s.area || '').split('/')[0].trim();
    if (!AREA_XY[reg]) return;
    const last = seq[seq.length - 1];
    if (last && last.area === reg) { last.to = s.date; return; }
    seq.push({ area: reg, from: s.date, to: s.date });
  });
  const out = seq.map((s) => ({ area: s.area, days: Math.round((new Date(s.to) - new Date(s.from)) / 864e5) + 1 }));
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 1; i < out.length - 1; i++) {
      if (out[i].days <= 1 && out[i - 1].area === out[i + 1].area) {
        out[i - 1].days += out[i + 1].days;
        out.splice(i, 2); changed = true; break;
      }
    }
  }
  return out;
}

/* the live dial — Bali's actual light, public information only */
function paintDial() {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Makassar' }));
  const mins = now.getHours() * 60 + now.getMinutes();
  const phase = mins >= 300 && mins < 480 ? 'dawn' : mins >= 480 && mins < 960 ? 'day'
    : mins >= 960 && mins < 1110 ? 'golden' : mins >= 1110 && mins < 1230 ? 'dusk' : 'night';
  const dial = $('shDial');
  dial.dataset.phase = phase;
  dial.style.setProperty('--od-angle', (mins / 4 + 30).toFixed(1) + 'deg');
  const c = PHASE_COLOR[phase];
  const rim = dial.querySelector('.od-rim'), pin = dial.querySelector('.od-pin'), ping = dial.querySelector('.od-ping');
  if (rim) rim.style.stroke = c;
  if (pin) { pin.style.fill = c; pin.style.filter = 'drop-shadow(0 0 4px ' + c + ')'; }
  if (ping) ping.style.stroke = c;
}

function stampSeed(k) { let h = 0; const s = String(k || ''); for (let i = 0; i < s.length; i++) h = ((h * 31) + s.charCodeAt(i)) >>> 0; return h; }
const dateLbl = (iso) => { const [, m, d] = String(iso).split('-'); return MONTH_ABBR[+m - 1] + ' ' + (+d); };

/* ─── THE GIFT (kind=list, Week 3) — a collection given person to person.
   Own photos lead (1h signed URLs minted by the endpoint, consent-gated);
   category photography fills the rest — never a photo we can't vouch for. */
const CAT_FILE = {
  food: 'food', cafe: 'work', work: 'work', gym: 'gym', wellness: 'wellness',
  explore: 'explore', beach: 'beach', nightlife: 'nightlife', 'day-club': 'beach',
  stay: 'explore', health: 'wellness', services: 'explore', rental: 'explore'
};
const catSrc = (c) => '/shared/img/cat-' + (CAT_FILE[c] || 'explore') + '.webp';
const MARK = {
  been: ['✓ been', 'var(--teal)'],
  worth: ['♥ worth it', '#ff6b8a'],
  saved: ['⚑ saved', 'var(--tx)']
};

/* ─── REAL PLACE PHOTOS (Guy, 19 Nov): the gift shows the place as it
   looks — the sender's own photo first (consent-gated by the endpoint),
   else the place's Google photo, resolved DISPLAY-TIME through our
   places-search function (TOS: display, never store), with its required
   author credit. Category art stays the honest floor. ── */
const GUR = new Map(); /* google photo resource name → display uri (this visit) */
async function resolveGPhotos(names) {
  const need = [...new Set(names.filter((n) => n && !GUR.has(n)))].slice(0, 16);
  if (!need.length || !cfg.url || !cfg.anonKey) return;
  try {
    const r = await fetch(cfg.url + '/functions/v1/places-search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.anonKey,
        Authorization: 'Bearer ' + cfg.anonKey
      },
      body: JSON.stringify({ action: 'photos', names: need, maxw: 640 })
    });
    if (!r.ok) return;
    const j = await r.json();
    Object.entries((j && j.uris) || {}).forEach(([n, u]) => { if (u) GUR.set(n, u); });
  } catch (_) {}
}
/* lazy loader for the gift rows — only photos that scroll into view resolve */
function watchRowPhotos() {
  const imgs = document.querySelectorAll('#gChaps img[data-pn]');
  if (!imgs.length) return;
  /* swap only once the real photo has decoded — the category art stays
     up until the very frame it's replaced, never a blank or broken box */
  const swapIn = (img, uri) => {
    const im = new Image();
    im.onload = () => { img.src = uri; };
    im.src = uri;
  };
  const apply = () => {
    document.querySelectorAll('#gChaps img[data-pn]').forEach((img) => {
      const n = img.getAttribute('data-pn');
      if (n && GUR.has(n)) { swapIn(img, GUR.get(n)); img.removeAttribute('data-pn'); }
    });
  };
  /* the first screen never waits for a scroll; the rest trickle in behind
     it (audit 24 Nov: a scrolled list showed a wall of category art) */
  const all = [...imgs].map((i) => i.getAttribute('data-pn')).filter(Boolean);
  const trickle = (i) => {
    if (i >= all.length) return;
    resolveGPhotos(all.slice(i, i + 16)).then(() => {
      apply();
      setTimeout(() => trickle(i + 16), 150);
    });
  };
  resolveGPhotos(all.slice(0, 12)).then(() => { apply(); trickle(12); });
  if (!('IntersectionObserver' in window)) return;
  let pending = new Set();
  let timer = null;
  const flush = () => {
    timer = null;
    const batch = [...pending].slice(0, 16);
    pending = new Set([...pending].filter((n) => batch.indexOf(n) === -1));
    if (!batch.length) return;
    resolveGPhotos(batch).then(() => {
      apply();
      if (pending.size && !timer) timer = setTimeout(flush, 200);
    });
  };
  const io = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const n = en.target.getAttribute('data-pn');
      if (n && GUR.has(n)) { swapIn(en.target, GUR.get(n)); en.target.removeAttribute('data-pn'); return; }
      if (n) pending.add(n);
    });
    if (pending.size && !timer) timer = setTimeout(flush, 150);
  }, { rootMargin: '300px' });
  imgs.forEach((i) => io.observe(i));
}
/* one cascade order for the story: any photo leads (own first, then a
   real place photo), then been > worth > saved */
function storyOrder(places) {
  const rank = { been: 0, worth: 1, saved: 2 };
  const ph = (p) => (p.photo ? 2 : (p.photo_name ? 1 : 0));
  return places.slice().sort((a, b) =>
    (ph(b) - ph(a)) ||
    ((rank[a.mark] != null ? rank[a.mark] : 3) - (rank[b.mark] != null ? rank[b.mark] : 3)));
}

/* ─── ROUND 16 (Guy, 26 Nov): THE GIFT IN DAYLIGHT — his composite of
   the /x/16 examples. A: the sender's header + handwritten note. C: a
   tappable photo story (own photos first, then real place photos,
   display-time + credited). B: a "What's inside" contents card and the
   list divided by area, with the keep bar riding the bottom. The old
   4-beat ceremony retired: the story IS the opening. */
function renderGift(data, token) {
  /* ── R37 (Guy's social audit, note 1): a city door on a multi-destination
     link opens THAT city's own guide — the whole page scopes to the city
     (title, counts, chapters, rail, keep-all), and the other cities wait
     behind one quiet row. One link stays one link. ── */
  const capC = (s) => String(s || '').trim().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());
  const slugC = (s) => String(s).replace(/[^a-z0-9]+/g, '-');
  const ALL_PLACES = data.places || [];
  const DEST_SLUGS = data.destination ? [] :
    [...new Set(ALL_PLACES.map((p) => String(p.destination || '').trim().toLowerCase()).filter(Boolean))];
  let CITY_OTHERS = null;
  if (DEST_SLUGS.length > 1) {
    /* a city hash is a DOOR, not an anchor — crossing one reloads the page
       into that city's view (or back to the whole gift) */
    window.addEventListener('hashchange', () => {
      const w = location.hash.replace(/^#ga-/, '');
      if (!w || DEST_SLUGS.some((d) => slugC(d) === w)) location.reload();
    });
    const want = /^#ga-/.test(location.hash) ? location.hash.slice(4) : '';
    const pick = want ? DEST_SLUGS.find((d) => slugC(d) === want) : null;
    const cps = pick ? ALL_PLACES.filter((p) => String(p.destination || '').toLowerCase() === pick) : [];
    if (cps.length) {
      data = Object.assign({}, data, {
        destination: capC(pick), places: cps,
        counts: {
          places: cps.length,
          areas: new Set(cps.map((p) => p.area)).size,
          withPhotos: cps.filter((p) => p.photo).length
        }
      });
      CITY_OTHERS = DEST_SLUGS.filter((d) => d !== pick).map((d) => ({
        slug: slugC(d), title: capC(d),
        n: ALL_PLACES.filter((p) => String(p.destination || '').toLowerCase() === d).length
      }));
      try { window.pvTrack && window.pvTrack('share_city', { t: token, city: pick }); } catch (_) {}
    }
  }
  const DEST = data.destination || null; /* v15: null = places span destinations */
  const name = data.name || 'a traveler';
  const places = data.places || [];
  const n = (data.counts && data.counts.places) || places.length;
  const been = places.filter((p) => p.mark === 'been').length;
  const withPh = (data.counts && data.counts.withPhotos) || 0;
  const NAME_U = name.toUpperCase();
  const CAT = data.category ? String(data.category).toLowerCase() : null; /* v17: category-scoped links */
  document.title = name + '\u2019s ' + ([DEST, CAT].filter(Boolean).join(' ') || 'places') + ' \u2014 a gift \u00b7 Prevoya';

  /* ── A · the header + the note ── */
  $('gAva').textContent = (name[0] || 'P').toUpperCase();
  $('gTitle').textContent = DEST
    ? name + ' saved you their ' + DEST + (CAT ? ' ' + CAT : '')
    : name + ' saved you ' + n + (CAT ? ' ' + CAT : '') + ' place' + (n === 1 ? '' : 's');
  if (data.note) { $('gNoteTx').textContent = data.note; $('gNoteW').hidden = false; }
  const nAreas = (data.counts && data.counts.areas) || 1;
  $('gCts').innerHTML = '<b>' + n + ' PLACE' + (n === 1 ? '' : 'S') + '</b> \u00b7 ' +
    nAreas + ' AREA' + (nAreas === 1 ? '' : 'S') +
    (been ? ' \u00b7 ' + been + ' BEEN TO' : '') +
    (withPh ? ' \u00b7 ' + withPh + ' WITH ' + esc(NAME_U) + '\u2019S PHOTOS' : '');

  /* ── C · the photo story — own photos lead; top up with real place
     photos (Google, display-time, credited) when there are few ── */
  const ordered = storyOrder(places);
  const ownFr = ordered.filter((p) => p.photo).slice(0, 10);
  const gFr = ownFr.length < 4
    ? ordered.filter((p) => !p.photo && p.photo_name).slice(0, 6 - ownFr.length) : [];
  const buildStory = (frames) => {
    if (!frames.length) return;
    const story = $('gStory');
    $('gSava').textContent = (name[0] || 'P').toUpperCase();
    $('gSline').textContent = name + ' was here';
    $('gSw').textContent = ownFr.length ? NAME_U + '\u2019S CAMERA ROLL' : 'THE PLACES, LIVE';
    $('gFrames').innerHTML = frames.map((f) =>
      '<div class="fr"><img alt="' + esc(f.p.name) + '" src="' + esc(f.src) + '"></div>').join('');
    const ticks = $('gTicks');
    ticks.innerHTML = frames.map(() => '<i></i>').join('');
    const frEls = [].slice.call($('gFrames').children);
    const tkEls = [].slice.call(ticks.children);
    const MARKL = { been: '\u2713 BEEN', worth: '\u2665 WORTH IT', saved: '\u2691 SAVED' };
    let cur = 0, timer = null, autoLaps = 0;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let inView = true;
    const show = (i, auto) => {
      const next = (i + frames.length) % frames.length;
      if (auto && next === 0) autoLaps++; /* one full lap, then rest — taps keep it alive */
      cur = next;
      frEls.forEach((el, j) => el.classList.toggle('on', j === cur));
      tkEls.forEach((el, j) => el.classList.toggle('done', j <= cur));
      const f = frames[cur];
      $('gCapN').textContent = f.p.name;
      $('gCapA').textContent = [String(f.p.category || '').toUpperCase(), String(f.p.area || '').toUpperCase()]
        .filter(Boolean).join(' \u00b7 ');
      $('gCapM').textContent = (MARKL[f.p.mark] || MARKL.saved) + ' \u00b7 ' +
        (f.own ? NAME_U + '\u2019S PHOTO' : '\ud83d\udcf7 ' + (f.p.photo_author || 'Google').toUpperCase() + ' \u00b7 GOOGLE');
      if (timer) clearTimeout(timer);
      if (!reduced && inView && !document.hidden && autoLaps < 1) timer = setTimeout(() => show(cur + 1, true), 4600);
    };
    const wake = () => { autoLaps = 0; };
    story.addEventListener('click', () => { wake(); show(cur + 1); });
    story.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(cur + 1); }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((ents) => {
        inView = ents[0].isIntersecting;
        if (inView) show(cur);
        else if (timer) clearTimeout(timer);
      }, { threshold: 0.25 }).observe(story);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) show(cur); });
    story.hidden = false;
    $('gScap').textContent = ownFr.length
      ? frames.length + ' PLACE' + (frames.length === 1 ? '' : 'S') + ' ' + NAME_U + ' STOOD IN \u2014 TAP THROUGH'
      : 'THE PLACES AS THEY LOOK \u2014 TAP THROUGH';
    $('gScap').hidden = false;
    show(0);
  };
  const ownFrames = ownFr.map((p) => ({ p, src: p.photo, own: true }));
  if (gFr.length) {
    resolveGPhotos(gFr.map((p) => p.photo_name)).then(() => {
      buildStory(ownFrames.concat(
        gFr.filter((p) => GUR.has(p.photo_name))
          .map((p) => ({ p, src: GUR.get(p.photo_name), own: false }))));
    });
  } else buildStory(ownFrames);

  /* ── B · what's inside + the chapters — by area, biggest first; the
     small areas gather into one last chapter so the contents stay short.
     R28 (Guy): a link that spans DESTINATIONS chapters by destination —
     one city, one chapter, never 61 places in one scroll. ── */
  const capD = (s) => String(s || '').trim().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());
  const multiDest = !DEST &&
    new Set(places.map((p) => String(p.destination || '').trim().toLowerCase()).filter(Boolean)).size > 1;
  const byArea = new Map();
  places.forEach((p) => {
    const a = multiDest
      ? (capD(p.destination) || 'More places')
      : (String(p.area || '').trim() || 'More places');
    if (!byArea.has(a)) byArea.set(a, []);
    byArea.get(a).push(p);
  });
  const areas = [...byArea.entries()].sort((a, b) => b[1].length - a[1].length);
  const big = multiDest ? areas.slice(0, 8) : areas.filter(([, ps]) => ps.length >= 3).slice(0, 4);
  const tail = areas.filter(([a]) => !big.some(([b]) => b === a));
  const chapters = big.map(([a, ps]) => ({
    id: 'ga-' + a.toLowerCase().replace(/[^a-z0-9]+/g, '-'), title: a,
    areas: multiDest ? [...new Set(ps.map((p) => String(p.area || '').trim()).filter(Boolean))] : [a], ps
  }));
  if (tail.length) {
    const ps = tail.reduce((s, [, p]) => s.concat(p), []);
    if (ps.length) chapters.push({
      id: 'ga-further', title: chapters.length ? 'Further out' : (DEST || 'The places'),
      areas: tail.map(([a]) => a), ps
    });
  }
  if (chapters.length > 1) {
    /* R36 (Guy's social audit): a multi-destination contents is a CITY
       chooser \u2014 one clean name per row, never seven areas in one line */
    $('gTocRows').innerHTML = chapters.map((c) =>
      '<a href="#' + c.id + '"><span>' + esc(multiDest ? c.title : c.areas.join(' \u00b7 ')) + '</span><span class="dots"></span>' +
      '<span class="n">' + c.ps.length + ' PLACE' + (c.ps.length === 1 ? '' : 'S') + '</span></a>').join('');
    $('gToc').hidden = false;
  }
  const MARKC = { been: ['\u2713 BEEN', ''], worth: ['\u2665 WORTH IT', ' w'], saved: ['\u2691 SAVED', ' s'] };
  /* R45: the rail's active category and the keep bar's repaint hook \u2014
     set below, read by the bar, the rail, the row flags and the sheet */
  let GIFT_CAT = null;
  let GIFT_BAR = null;
  const KEPT0 = anonMap();
  $('gChaps').innerHTML = chapters.map((c) => {
    const cb = c.ps.filter((p) => p.mark === 'been').length;
    return '<section class="g-chap" id="' + c.id + '">' +
      '<h2>' + esc(c.title) + '</h2>' +
      '<p class="cc">' + c.ps.length + ' PLACE' + (c.ps.length === 1 ? '' : 'S') +
        (cb ? ' \u00b7 ' + cb + ' VISITED' : '') +
        /* R36: a city chapter counts its areas instead of listing them \u2014
           each row already names its own area */
        (c.areas.length > 1
          ? ' \u00b7 ' + (multiDest ? c.areas.length + ' AREAS' : esc(c.areas.join(' \u00b7 ').toUpperCase()))
          : '') + '</p>' +
      c.ps.map((p, i) => {
        const [mk, mc] = MARKC[p.mark] || MARKC.saved;
        const pn = (!p.photo && p.photo_name) ? ' data-pn="' + esc(p.photo_name) + '"' : '';
        const cred = (!p.photo && p.photo_name && p.photo_author)
          ? ' title="photo: ' + esc(p.photo_author) + ' \u00b7 Google"' : '';
        /* ROUND 16.1 (Guy): a chapter opens at 3 — the rest wait behind one
           tap; and every row is a door (the chevron says so) */
        const fold = c.ps.length > 4 && i >= 3;
        return '<div class="g-pl" role="button" tabindex="0" data-id="' + esc(String(p.id)) +
          '" data-cat="' + esc(String(p.category || '').toLowerCase()) + '"' + (fold ? ' hidden data-fold="1"' : '') + '>' +
          '<img alt="" loading="lazy"' + pn + cred + ' src="' + esc(p.photo || catSrc(p.category)) + '">' +
          '<span class="n">' + esc(p.name) + (p.verified ? ' <span class="pv">\u2713</span>' : '') +
            '<span class="s">' + esc([p.category, c.areas.length > 1 ? p.area : null]
              .filter(Boolean).join(' \u00b7 ').toUpperCase()) + '</span>' +
            /* Round 26: the sender's own line, in their voice */
            (p.note ? '<span class="gq">\u201c' + esc(p.note) + '\u201d</span>' : '') + '</span>' +
          '<span class="mk' + mc + '">' + mk + '</span>' +
          /* R45: every row keeps itself \u2014 the receiver picks freely */
          '<button type="button" class="gkp' + (KEPT0.has(String(p.id)) ? ' on' : '') +
            '" data-kp="' + esc(String(p.id)) + '" aria-label="keep ' + esc(p.name) + '">\u2691</button>' +
          '<span class="chev">\u203a</span></div>';
      }).join('') +
      (c.ps.length > 4
        ? '<button type="button" class="g-more">Show ' + (c.ps.length - 3) + ' more in ' + esc(c.title) + ' \u2193</button>'
        : '') +
    '</section>';
  }).join('');
  if (places.some((p) => !p.photo && p.photo_name)) {
    $('gChaps').insertAdjacentHTML('beforeend',
      '<p class="g-gcred">PLACE PHOTOS \u00b7 THEIR GOOGLE CONTRIBUTORS</p>');
    watchRowPhotos();
  }

  /* \u2500\u2500 R37: the quiet doors to the rest of a multi-city gift \u2014 plain
     links (a door switch is a page turn, never a re-render) \u2500\u2500 */
  if (CITY_OTHERS && CITY_OTHERS.length) {
    const base = location.pathname + location.search;
    const total = ALL_PLACES.length;
    $('gChaps').insertAdjacentHTML('beforeend',
      '<section class="g-also"><h2>Also in this gift</h2>' +
      CITY_OTHERS.map((o) =>
        '<a class="gal" href="' + base + '#ga-' + esc(o.slug) + '">' +
        '<span class="ic">' + esc((o.title[0] || '\u00b7').toUpperCase()) + '</span>' +
        '<span class="n">' + esc(name) + '\u2019s ' + esc(o.title) +
          '<span class="s">' + o.n + ' PLACE' + (o.n === 1 ? '' : 'S') + '</span></span>' +
        '<span class="chev">\u203a</span></a>').join('') +
      '<a class="gal" href="' + base + '">' +
        '<span class="ic">\u2261</span>' +
        '<span class="n">The whole gift' +
          '<span class="s">' + total + ' PLACES \u00b7 EVERY CITY TOGETHER</span></span>' +
        '<span class="chev">\u203a</span></a>' +
      '</section>');
  }

  /* \u2500\u2500 Round 35 (Guy): the guide rail \u2014 THIS gift's categories as
     sticky chips. One tap filters every chapter and the contents;
     the areas stay the skeleton underneath. Category-scoped links
     are one slice already, so they carry no rail. \u2500\u2500 */
  if (!CAT) {
    const tally = new Map();
    places.forEach((p) => {
      const c = String(p.category || '').trim().toLowerCase();
      if (c) tally.set(c, (tally.get(c) || 0) + 1);
    });
    const cats = [...tally.entries()].filter(([, cn]) => cn >= 2)
      .sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (cats.length >= 2) {
      const rail = $('gCats');
      rail.innerHTML = '<button type="button" class="gcat on" data-cat="">All<i>' + places.length + '</i></button>' +
        cats.map(([c, cn]) => '<button type="button" class="gcat" data-cat="' + esc(c) + '">' +
          esc(c[0].toUpperCase() + c.slice(1)) + '<i>' + cn + '</i></button>').join('');
      rail.hidden = false;
      rail.addEventListener('click', (e) => {
        const b = e.target.closest('.gcat');
        if (!b) return;
        const cat = b.getAttribute('data-cat') || null;
        GIFT_CAT = cat; /* R45: the keep bar follows the lens */
        if (GIFT_BAR) GIFT_BAR();
        rail.querySelectorAll('.gcat').forEach((x) => x.classList.toggle('on', x === b));
        /* rows: a filter overrides the fold; All restores it */
        document.querySelectorAll('#gChaps .g-pl').forEach((row) => {
          row.hidden = cat ? row.getAttribute('data-cat') !== cat : row.hasAttribute('data-fold');
        });
        document.querySelectorAll('#gChaps .g-more').forEach((m) => { m.hidden = !!cat; });
        document.querySelectorAll('#gChaps .g-chap').forEach((sec) => {
          sec.hidden = !sec.querySelector('.g-pl:not([hidden])');
        });
        /* the contents mirror the pick \u2014 counts follow, empty rows hide */
        chapters.forEach((c) => {
          const a = document.querySelector('#gTocRows a[href="#' + c.id + '"]');
          if (!a) return;
          const cn2 = cat ? c.ps.filter((p) => String(p.category || '').toLowerCase() === cat).length : c.ps.length;
          a.hidden = !cn2;
          const nEl = a.querySelector('.n');
          if (nEl) nEl.textContent = cn2 + ' ' + (cat ? cat.toUpperCase() : 'PLACE' + (cn2 === 1 ? '' : 'S'));
        });
        try { window.pvTrack && window.pvTrack('share_cat', { t: token, cat: cat || 'all' }); } catch (_) {}
      });
    }
  }
  $('gColo').textContent = been
    ? 'Made from ' + been + ' real visit' + (been === 1 ? '' : 's') + ', stamped as they happened.'
    : 'Saved one by one \u2014 a collection, not a listicle.';

  /* R37: a city door opens at the top of ITS page, never mid-scroll;
     any other #ga- hash keeps the R36 chapter jump */
  if (CITY_OTHERS) {
    setTimeout(() => { try { window.scrollTo(0, 0); } catch (_) {} }, 80);
  } else if (/^#ga-/.test(location.hash)) {
    const dlEl = document.getElementById(location.hash.slice(1));
    if (dlEl) setTimeout(() => { try { dlEl.scrollIntoView({ block: 'start' }); } catch (_) {} }, 80);
  }

  /* ── ROUND 16.1: the place sheet — a tap means interest. Answer it
     (save this one, free), then open the two bigger doors (keep all /
     start your own). Same anonymous buffer, same provenance. ── */
  const byId = new Map(places.map((p) => [String(p.id), p]));
  const sheetW = $('gSheetW');
  const openSheet = (p, imgSrc) => {
    $('gShImg').src = imgSrc || p.photo || catSrc(p.category);
    $('gShName').innerHTML = esc(p.name) + (p.verified ? ' <span class="pv">\u2713</span>' : '');
    $('gShSub').textContent = [p.category, p.area].filter(Boolean).join(' \u00b7 ').toUpperCase();
    const mkEl = $('gShMk');
    const MARKT = {
      been: '\u2713 ' + NAME_U + '\u2019S BEEN \u2014 A REAL VISIT, STAMPED',
      worth: '\u2665 ' + NAME_U + ' SAYS IT\u2019S WORTH IT',
      saved: '\u2691 ON ' + NAME_U + '\u2019S LIST'
    };
    mkEl.textContent = MARKT[p.mark] || MARKT.saved;
    mkEl.className = 'mkl' + (p.mark === 'worth' ? ' w' : '');
    /* Round 26: the sender's note leads the sheet — their words, quoted */
    const nq = $('gShNote');
    if (nq) {
      nq.hidden = !p.note;
      nq.textContent = p.note ? '“' + p.note + '” — ' + (NAME_U.charAt(0) + NAME_U.slice(1).toLowerCase()) : '';
    }
    /* R41 (Guy): the gift shows what Prevoya KNOWS about the place —
       why it's worth it, the facts, the good-to-knows (shared-trip v23) */
    const gi = $('gShInfo');
    if (gi) {
      const facts = [];
      if (p.price) facts.push('$'.repeat(Math.max(1, Math.min(4, p.price))));
      if (Array.isArray(p.best) && p.best.length) facts.push(p.best.map((t) => String(t).toUpperCase()).join(' · '));
      if (p.book) facts.push('BOOK AHEAD');
      /* R42: two lines first — MORE opens the rest */
      const knows = [p.tip, p.timing].filter(Boolean);
      let ih = '';
      if (p.why) ih += '<p class="w">' + esc(p.why) + '</p>';
      if (facts.length) ih += '<p class="f">' + esc(facts.join('   ·   ')) + '</p>';
      if (knows.length) {
        ih += '<div class="gsw" hidden>' + knows.map((k) => '<p class="k">' + esc(k) + '</p>').join('') + '</div>';
      }
      if (knows.length || (p.why && String(p.why).length > 140)) {
        ih += '<button type="button" class="gsmore">MORE ↓</button>';
      }
      gi.innerHTML = ih;
      gi.classList.add('clamp');
      gi.hidden = !ih;
      const mb = gi.querySelector('.gsmore');
      if (mb) mb.onclick = () => {
        gi.classList.remove('clamp');
        const w = gi.querySelector('.gsw');
        if (w) w.hidden = false;
        mb.remove();
      };
    }
    $('gShMaps').href = 'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent([p.name, p.area, DEST].filter(Boolean).join(' '));
    const sv = $('gShSave');
    /* once kept, the button is a DOOR to the shelf, never a dead status
       (17.10 testers: a tappable that does nothing reads as broken) */
    const done1 = () => {
      sv.classList.add('done');
      sv.textContent = 'On your list \u2713 \u2014 open your shelf';
      sv.onclick = () => { seed(p.name); location.href = '/app/'; };
    };
    sv.classList.remove('done');
    if (anonMap().has(String(p.id))) done1();
    else {
      sv.textContent = '\u2691 Save ' + p.name + ' \u2014 free';
      sv.onclick = () => {
        if (!anonMap().has(String(p.id))) anonToggle({
          id: p.id, name: p.name, area: p.area, category: p.category,
          via: { t: token, name: name }
        });
        seed(p.name);
        try { window.pvTrack && window.pvTrack('share_save_tap', { kind: 'list', n: 1, t: token, one: p.name }); } catch (_) {}
        done1();
        const f = document.querySelector('.gkp[data-kp="' + String(p.id) + '"]');
        if (f) f.classList.add('on');
        if (GIFT_BAR) GIFT_BAR();
      };
    }
    $('gShAll').textContent = 'Keep all ' + n + ' instead \u2192';
    sheetW.classList.add('on');
    sheetW.setAttribute('aria-hidden', 'false');
  };
  const closeSheet = () => { sheetW.classList.remove('on'); sheetW.setAttribute('aria-hidden', 'true'); };
  sheetW.addEventListener('click', (e) => { if (e.target === sheetW) closeSheet(); });
  $('gShX').onclick = closeSheet;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  /* R45: "keep all" from the sheet means ALL, whatever lens the rail holds */
  $('gShAll').onclick = () => {
    const have = anonMap();
    places.forEach((p) => {
      if (!have.has(String(p.id))) anonToggle({
        id: p.id, name: p.name, area: p.area, category: p.category,
        via: { t: token, name: name }
      });
    });
    seed(null);
    try { window.pvTrack && window.pvTrack('share_save_tap', { kind: 'list', n: n, t: token, cat: 'all' }); } catch (_) {}
    document.querySelectorAll('#gChaps .gkp').forEach((x) => x.classList.add('on'));
    if (GIFT_BAR) GIFT_BAR();
    closeSheet();
  };
  $('gShOwn').addEventListener('click', () => seed(null));
  $('gChaps').addEventListener('click', (e) => {
    const more = e.target.closest('.g-more');
    if (more) {
      more.parentElement.querySelectorAll('.g-pl[hidden]').forEach((el) => {
        el.hidden = false;
        el.removeAttribute('data-fold'); /* R35: an expanded chapter stays expanded under All */
      });
      more.remove();
      return;
    }
    /* R45: the row's own ⚑ keeps (or unkeeps) that one place in place */
    const kp = e.target.closest('.gkp');
    if (kp) {
      const krow = kp.closest('.g-pl');
      const p = krow && byId.get(krow.getAttribute('data-id'));
      if (p) {
        anonToggle({ id: p.id, name: p.name, area: p.area, category: p.category,
          via: { t: token, name: name } });
        const on = anonMap().has(String(p.id));
        kp.classList.toggle('on', on);
        if (on) {
          seed(p.name);
          try { window.pvTrack && window.pvTrack('share_save_tap', { kind: 'list', n: 1, t: token, one: p.name }); } catch (_) {}
        }
        if (GIFT_BAR) GIFT_BAR();
      }
      return;
    }
    const row = e.target.closest('.g-pl');
    if (!row) return;
    const p = byId.get(row.getAttribute('data-id'));
    if (p) openSheet(p, row.querySelector('img') && row.querySelector('img').src);
  });
  $('gChaps').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const row = e.target.closest('.g-pl');
    if (!row) return;
    e.preventDefault();
    const p = byId.get(row.getAttribute('data-id'));
    if (p) openSheet(p, row.querySelector('img') && row.querySelector('img').src);
  });

  /* provenance travels into sign-up — same seed the passport share plants */
  const seed = (place) => {
    try {
      localStorage.setItem('tripos_via', JSON.stringify({
        via: name, place: place || null, token: token, at: Date.now(),
        places: n, kind: 'list'
      }));
    } catch (_) {}
  };
  $('gfOwn').addEventListener('click', () => seed(null));
  const top = $('gTopCta');
  if (top) top.addEventListener('click', () => seed(null));

  /* the door: every place lands in the anonymous buffer — the same buffer
     the public shelf fills, claimed on the first signed-in open */
  const btn = $('gfSaveAll');
  /* \u2500\u2500 ROUND 45 (Guy's receiver test): freedom over what you keep. The bar
     follows the rail \u2014 All keeps everything, a category keeps that slice,
     every row carries its own \u2691. Once what you're looking at is kept, the
     bar turns amber: the one-tap Google claim (R44), now impossible to
     read as "just another black button". \u2500\u2500 */
  const claim = () => {
    seed(null);
    try { localStorage.setItem('pv_signin_via', 'gift:' + Date.now()); } catch (_) {}
    try { window.pvTrack && window.pvTrack('gift_signin', { t: token }); } catch (_) {}
    location.href = cfg.url + '/auth/v1/authorize?provider=google&redirect_to=' +
      encodeURIComponent(location.origin + '/app/');
  };
  const giftVia = { t: token, name: name }; /* ROUND 12: the gift stays the giver's until promoted */
  const slice = () => GIFT_CAT
    ? places.filter((p) => String(p.category || '').toLowerCase() === GIFT_CAT) : places;
  const unkept = () => { const have = anonMap(); return slice().filter((p) => !have.has(String(p.id))); };
  const keptN = () => { const have = anonMap(); return places.filter((p) => have.has(String(p.id))).length; };
  const barFr = () => document.querySelector('#gKeepbar .g-fr');
  const barInner = document.querySelector('#gKeepbar .inner');
  const mine = $('gfMine');
  /* \u2500\u2500 R50 (Guy's test): the bar NEVER dead-ends. Three states, no latch:
     nothing kept \u2192 one dark keep (lens-aware); something kept and more
     to keep \u2192 amber "\u2713 My N \u2014 Google" beside dark "Keep \u2026" (the lens
     slice if it has unkept places, else the rest of the gift); all kept
     \u2192 one amber claim. You can roam food \u2192 nightlife \u2192 flags and the
     keep door follows; the claim door never leaves. \u2500\u2500 */
  const unkeptAll = () => { const have = anonMap(); return places.filter((p) => !have.has(String(p.id))); };
  const keepInto = (list, catLbl) => {
    list.forEach((p) => anonToggle({
      id: p.id, name: p.name, area: p.area, category: p.category, via: giftVia
    }));
    seed(null);
    try { window.pvTrack && window.pvTrack('share_save_tap', { kind: 'list', n: list.length, t: token, cat: catLbl }); } catch (_) {}
    document.querySelectorAll('#gChaps .gkp').forEach((x) => {
      if (list.some((p) => String(p.id) === x.getAttribute('data-kp'))) x.classList.add('on');
    });
    /* instant \u2713 first, then the bar moves on (feedback rule) */
    btn.classList.remove('claim');
    btn.classList.add('done');
    btn.textContent = '\u2713 Kept';
    setTimeout(paintBar, 900);
  };
  const paintBar = () => {
    const k = keptN();
    const uSlice = unkept();
    const uAll = unkeptAll();
    if (!uAll.length) {
      /* everything kept \u2014 one door left */
      barInner.classList.remove('two');
      mine.hidden = true;
      btn.classList.remove('done');
      btn.classList.add('claim');
      btn.textContent = 'Make them yours \u2014 Google';
      btn.onclick = claim;
      const f = barFr();
      if (f) f.innerHTML = '\u2713 ' + k + ' KEPT \u2014 IN THIS<br>BROWSER ONLY';
      return;
    }
    /* the keep door \u2014 the lens slice while it has unkept places, else the rest */
    const useSlice = uSlice.length > 0;
    const list = useSlice ? uSlice : uAll;
    const catLbl = useSlice && GIFT_CAT ? GIFT_CAT : 'all';
    btn.classList.remove('done', 'claim');
    btn.textContent = (useSlice && GIFT_CAT)
      ? 'Keep ' + GIFT_CAT + ' \u00b7 ' + list.length + (k ? ' more' : '') + ' \u2014 free'
      : (k ? 'Keep the other ' + list.length + ' \u2014 free' : 'Keep all ' + list.length + ' \u2014 free');
    btn.onclick = () => keepInto(list, catLbl);
    if (k) {
      barInner.classList.add('two');
      mine.hidden = false;
      mine.textContent = '\u2713 My ' + k + ' \u2014 Google';
      mine.onclick = claim;
    } else {
      barInner.classList.remove('two');
      mine.hidden = true;
      const f = barFr();
      if (f) f.innerHTML = 'FREE \u00b7 NO PASSWORD, EVER<br>ON YOUR LIST WHEN YOU OPEN PREVOYA';
    }
  };
  GIFT_BAR = paintBar;
  paintBar();

  /* ROUND 11: the token rides along (a share slug, not PII) — it's what
     lets the SENDER hear the echo as counts, never as identities */
  /* R47: pass the gift on — the ORIGINAL link travels, the giver's name
     intact; &f=1 marks the hop so chains show in the numbers */
  const fwdBtn = $('gfFwd');
  if (fwdBtn) {
    const FWD_LABEL = fwdBtn.textContent;
    fwdBtn.onclick = async () => {
      const url = location.origin + location.pathname + '?t=' + encodeURIComponent(token) + '&f=1';
      const destW = DEST ? DEST[0].toUpperCase() + DEST.slice(1) : 'favorite';
      const msg = 'Passing on ' + name + '’s ' + destW + ' places — ' + n +
        ' spot' + (n === 1 ? '' : 's') + ' ' + name + ' vouches for. ' + url;
      try { window.pvTrack && window.pvTrack('gift_forward', { t: token, from: 'gift' }); } catch (_) {}
      if (navigator.share) { try { await navigator.share({ text: msg }); } catch (_) {} return; }
      let ok = true;
      try { await navigator.clipboard.writeText(msg); } catch (_) { ok = false; }
      fwdBtn.textContent = ok ? '✓ Copied — paste it anywhere' : '⚠ Copy blocked — copy the page link instead';
      setTimeout(() => { fwdBtn.textContent = FWD_LABEL; }, 2000);
    };
  }
  const FWD_IN = new URLSearchParams(location.search).get('f') === '1';
  try { window.pvTrack && window.pvTrack('share_visit', FWD_IN ? { kind: 'list', t: token, f: 1 } : { kind: 'list', t: token }); } catch (_) {}

  $('shLoading').hidden = true;
  $('g16').hidden = false;
  $('gKeepbar').hidden = false;
  $('dayFoot').hidden = false;
}

function stampHTML(s, count, viaName, hide) {
  const seed = stampSeed(s.key);
  const rot = (((seed % 61) / 10) - 3).toFixed(1);
  const shape = ((seed >> 3) % 2) ? 'st-diamond' : 'st-circle';
  const tint = AREA_TINT[s.area] || 'var(--teal)';
  const cc = CAT_CC[s.category] || 'var(--teal)';
  const badge = s.verified ? '<span class="st-v">✓</span>' : (s.discovered ? '<span class="st-v st-disc">◔</span>' : '');
  /* the owner's like travels with the share — read-only heart (v7 payload) */
  const worth = s.worth ? '<span class="st-like st-like-ro on">♥</span>' : '';
  return '<button type="button"' + (hide ? ' hidden' : '') + ' class="stamp ' + shape + '" data-name="' + esc(s.name) + '" data-area="' + esc(s.area) + '" data-cat="' + esc(s.category || '') + '"' +
    ' style="--st:' + tint + ';--rot:' + rot + 'deg">' +
    (count > 1 ? '<span class="st-count">×' + count + '</span>' : '') +
    '<span class="st-dot" style="background:' + cc + '"></span>' +
    worth +
    '<span class="st-name">' + esc(s.name) + '</span>' +
    '<span class="st-date">' + dateLbl(s.date) + (s.category ? ' · ' + esc(s.category) : '') + ' ' + badge + '</span>' +
  '</button>';
}

(async function () {
  const token = new URLSearchParams(location.search).get('t') || '';
  const gone = () => { $('shLoading').hidden = true; $('shGone').hidden = false; };
  if (!cfg.url || !token) { gone(); return; }
  let data = null;
  try {
    const r = await fetch(cfg.url + '/functions/v1/shared-trip?t=' + encodeURIComponent(token));
    if (r.ok) data = await r.json();
  } catch (_) {}
  if (!data || data.error) { gone(); return; }
  /* a route-card token belongs to the route page — send it home (the old
     unfiltered share button handed those out; links live forever) */
  if (data.kind === 'route') { location.replace('/route/?t=' + encodeURIComponent(token)); return; }
  /* the gift — a collection, not a passport: its own render, then done */
  if (data.kind === 'list') { renderGift(data, token); return; }
  if (!data.counts) { gone(); return; }

  /* the passport keeps its cosmic world — flip the page out of daylight */
  document.body.classList.remove('day');
  const mt = document.getElementById('metaTheme');
  if (mt) mt.setAttribute('content', '#0a0a14');

  paintDial();
  setInterval(paintDial, 60000);

  const name = (data.name || 'a traveler');
  const poss = name.toUpperCase() + (name.toUpperCase().endsWith('S') ? '’' : '’S');
  $('shTitle').textContent = poss + ' ' + (data.destination || 'BALI').toUpperCase();
  const monthWord = data.month ? MONTH_FULL[+data.month.split('-')[1] - 1] : null;
  $('shCounts').innerHTML = (monthWord ? esc(monthWord.toUpperCase()) + ' · ' : '') +
    '<em>' + data.counts.places + '</em> PLACES · <em>' + data.counts.areas + '</em> AREAS · <em>' + data.counts.stamps + '</em> STAMPS';
  $('shCtaLine').textContent = 'Plan your ' + (data.destination || 'Bali') + ' from ' + name + '’s ' + (monthWord || 'trip') + '.';
  $('shFootCta').textContent = 'plan your own ' + (data.destination || 'Bali') + ' like ' + name + '’s →';

  /* provenance travels with the new user into sign-up (S4 seed) — every
   * exit from this page carries it, not only the stamp mini-card */
  const seedVia = (place) => {
    try { window.pvTrack && window.pvTrack('share_save_tap', { kind: 'passport' }); } catch (_) {}
    try {
      localStorage.setItem('tripos_via', JSON.stringify({
        via: name, place: place || null, token: token, at: Date.now(),
        places: (data.counts && data.counts.places) || null,
        month: data.month || null
      }));
    } catch (_) {}
  };
  ['shCtaBtn', 'shFootCta'].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener('click', () => seedVia(null));
  });

  /* beat 2a · THE LIVED MAP — trace + dots from stamps, never the plan */
  const stops = liveStops(data.stamps || []);
  if (stops.length >= 2) {
    $('shMapSec').hidden = false;
    const pts = stops.map((s) => AREA_XY[s.area]);
    $('shTrace').setAttribute('d', pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join(' '));
    /* one dot per place, hash-offset around its AREA anchor — a dot claims
       an area, never a point (M3: no coordinates on any public surface) */
    const seenDot = new Set();
    $('shMapDots').innerHTML = (data.stamps || []).map((s) => {
      const reg = String(s.area || '').split('/')[0].trim();
      const xy = AREA_XY[reg];
      const k = String(s.key);
      if (!xy || seenDot.has(k)) return '';
      seenDot.add(k);
      let h = 0;
      for (let i = 0; i < k.length; i++) h = ((h * 31) + k.charCodeAt(i)) >>> 0;
      const ang = (h % 360) * Math.PI / 180, rad = 7 + ((h >> 4) % 8);
      return '<circle cx="' + (xy[0] + Math.cos(ang) * rad).toFixed(1) +
        '" cy="' + (xy[1] + Math.sin(ang) * rad).toFixed(1) + '" r="1.7" fill="#e8e8f0" opacity="0.8"/>';
    }).join('');
    /* orbs + labels: one label per area, dense-band anchors, collision rows */
    const ANCH = { Canggu: [-9, 3, 'end'], Uluwatu: [0, 16, 'middle'], 'Nusa Penida': [0, 15, 'middle'],
      'Gili Trawangan': [12, -10, 'end'], Lombok: [6, 14, 'end'] };
    const Wd = (t) => t.length * 5;
    /* one label per area — total days across every return visit */
    const daysBy = {};
    stops.forEach((s) => { daysBy[s.area] = (daysBy[s.area] || 0) + s.days; });
    const seenL = new Set();
    const labs = stops.map((s, i) => {
      if (seenL.has(s.area)) return null;
      seenL.add(s.area);
      const t = s.area.toUpperCase() + (daysBy[s.area] > 1 ? ' · ' + daysBy[s.area] + 'D' : '');
      const a = ANCH[s.area];
      let x = pts[i][0] + 9, y = pts[i][1] + 3, anchor = 'start';
      if (a) { x = pts[i][0] + a[0]; y = pts[i][1] + a[1]; anchor = a[2]; }
      else if (x + Wd(t) > 316) { anchor = 'end'; x = pts[i][0] - 9; }
      return { t, x, y, anchor, i };
    }).filter(Boolean);
    const sL = (o) => o.anchor === 'end' ? o.x - Wd(o.t) : (o.anchor === 'middle' ? o.x - Wd(o.t) / 2 : o.x);
    labs.sort((a, b) => a.y - b.y);
    for (let i = 1; i < labs.length; i++) {
      for (let k = 0; k < i; k++) {
        if (Math.abs(labs[i].y - labs[k].y) < 9 && sL(labs[k]) < sL(labs[i]) + Wd(labs[i].t) && sL(labs[i]) < sL(labs[k]) + Wd(labs[k].t)) {
          labs[i].y = labs[k].y + 9; k = -1;
        }
      }
    }
    $('shMapOrbs').innerHTML =
      stops.map((s, i) => '<circle cx="' + pts[i][0] + '" cy="' + pts[i][1] + '" r="' + (s.days > 2 ? 5 : 3.2) + '" fill="' + (AREA_HEX[s.area] || '#3dffd0') + '"/>').join('') +
      labs.map((o) => '<text x="' + o.x + '" y="' + o.y + '"' + (o.anchor !== 'start' ? ' text-anchor="' + o.anchor + '"' : '') +
        ' fill="' + (AREA_HEX[stops[o.i].area] || '#3dffd0') + '" font-size="8" style="font-family:ui-monospace,Menlo,monospace;letter-spacing:0.06em">' + esc(o.t) + '</text>').join('');
  }

  /* beat 2 · the route rows — the lived stops; the plan only when there are
     no stamps yet (a day-1 share), and then it says so */
  if (stops.length >= 2) {
    $('shRouteSec').hidden = false;
    $('shLegs').innerHTML = stops.map((s) =>
      '<div class="ri-leg done" style="--at:' + (AREA_TINT[s.area] || 'var(--teal)') + '">' +
        '<span class="ri-orb"></span>' +
        '<div class="ri-row" style="cursor:default">' +
          '<span class="ri-name">' + esc(s.area.toUpperCase()) + '</span>' +
          '<span class="ri-dots"></span>' +
          '<span class="ri-n">' + s.days + (s.days === 1 ? ' DAY' : ' DAYS') + '</span>' +
        '</div>' +
      '</div>').join('');
    $('shStillOut').hidden = !data.ongoing;
  } else if ((data.legs || []).length || data.ongoing) {
    $('shRouteSec').hidden = false;
    $('shRouteCap').textContent = 'the route — the plan (no stamps yet)';
    $('shLegs').innerHTML = (data.legs || []).map((l) =>
      '<div class="ri-leg done" style="--at:' + (AREA_TINT[l.area] || 'var(--teal)') + '">' +
        '<span class="ri-orb"></span>' +
        '<div class="ri-row" style="cursor:default">' +
          '<span class="ri-name">' + esc(l.area.toUpperCase()) + '</span>' +
          '<span class="ri-dots"></span>' +
          '<span class="ri-n">' + l.nights + ' NIGHTS</span>' +
        '</div>' +
      '</div>').join('');
    $('shStillOut').hidden = !data.ongoing;
  }

  /* beat 2b · the highlights — the places stamped again and again */
  const perPlace = new Map();
  (data.stamps || []).forEach((s) => {
    const k = String(s.key);
    if (!perPlace.has(k)) perPlace.set(k, { s, count: 0 });
    perPlace.get(k).count++;
  });
  const top = [...perPlace.values()].filter((v) => v.count >= 2)
    .sort((a, b) => b.count - a.count).slice(0, 6);
  if (top.length >= 3) {
    $('shHiSec').hidden = false;
    $('shHi').innerHTML = top.map((v) => stampHTML(v.s, v.count, name)).join('');
  }

  /* beat 3 · the spread — one stamp per place, pages by area, FOLDED:
     a page shows 6, the rest wait behind one tap (Guy 2026-09-08: nobody
     scrolls a 227-stamp pile) */
  const pages = new Map();
  perPlace.forEach((v) => {
    if (!pages.has(v.s.area)) pages.set(v.s.area, { first: v.s.date, items: [] });
    const g = pages.get(v.s.area);
    if (v.s.date < g.first) g.first = v.s.date;
    g.items.push(v);
  });
  $('shSpread').innerHTML = [...pages.entries()]
    .sort((a, b) => (a[1].first < b[1].first ? -1 : 1))
    .map(([area, g]) => {
      const items = g.items.sort((a, b) => (b.count - a.count) || (a.s.date < b.s.date ? -1 : 1));
      const more = items.length > 6
        ? '<button type="button" class="st-more">+ ' + (items.length - 6) + ' more in ' + esc(area.toUpperCase()) + '</button>' : '';
      return '<div class="pp-page">' +
        '<div class="visa" style="--st:' + (AREA_TINT[area] || 'var(--teal)') + '">' +
          '<span class="visa-name">' + esc(area.toUpperCase()) + '</span>' +
          '<span class="visa-date">ENTRY · ' + dateLbl(g.first) + ' · ' + items.length + ' PLACES</span>' +
        '</div>' +
        '<div class="stamp-grid">' +
          items.map((v, i) => stampHTML(v.s, v.count, name, i >= 6)).join('') + more +
        '</div>' +
      '</div>';
    }).join('');

  /* beat 4 · the last stamped days (past only — the endpoint guarantees it) */
  const byDay = new Map();
  (data.stamps || []).forEach((s) => {
    if (!byDay.has(s.date)) byDay.set(s.date, []);
    byDay.get(s.date).push(s);
  });
  const days = [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-5);
  if (days.length) {
    $('shDaysSec').hidden = false;
    $('shDays').innerHTML = days.map(([d, ss]) =>
      '<div class="pp-day"><span class="pp-day-label">' + dateLbl(d) + '</span>' +
        '<div class="stamp-grid">' + ss.map((s) => stampHTML(s, 1, name)).join('') + '</div>' +
      '</div>').join('');
  }

  /* stamp tap → mini card with the provenance chip (S4 lands here) */
  document.addEventListener('click', (e) => {
    const more = e.target.closest('.st-more');
    if (more) {
      more.parentElement.querySelectorAll('.stamp[hidden]').forEach((el) => { el.hidden = false; });
      more.remove();
      return;
    }
    const st = e.target.closest('.stamp');
    const mini = $('shMini');
    if (st) {
      $('shMiniCard').innerHTML =
        '<div class="place-name">' + esc(st.getAttribute('data-name')) + '</div>' +
        '<div class="poi-type">' + (st.getAttribute('data-cat') ? esc(st.getAttribute('data-cat')) + ' · ' : '') +
          esc(st.getAttribute('data-area')) + ' · from ' + esc(name) + '’s passport</div>' +
        '<a class="btn btn-primary sh-save" href="../bali/">save · via ' + esc(name) + '</a>' +
        '<button type="button" class="ck-reset sh-close">close</button>';
      mini.hidden = false;
      mini.querySelector('.sh-save').addEventListener('click', () =>
        seedVia(st.getAttribute('data-name')));
      mini.querySelector('.sh-close').onclick = () => { mini.hidden = true; };
      return;
    }
    if (e.target === mini) mini.hidden = true;
  });

  $('shLoading').hidden = true;
  $('shBody').hidden = false;
  try { window.pvTrack && window.pvTrack('share_visit', { kind: 'passport' }); } catch (_) {}

  /* counts count-up — with the stall-proof fallback */
  const ems = $('shCounts').querySelectorAll('em');
  if (!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    ems.forEach((el) => {
      const target = +el.textContent; let t0 = null;
      el.textContent = '0';
      const step = (ts) => {
        if (!t0) t0 = ts;
        const p = Math.min(1, (ts - t0) / 700);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      setTimeout(() => { el.textContent = target; }, 900);
    });
  }
})();
