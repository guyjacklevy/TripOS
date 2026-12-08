/* ─── Prevoya · the shelf (Round 17.1, expert cut D) ──────────────────
 * The app's home: collections through time, the living This-week lane,
 * the ask row, the gift door, the echo. The planner is one door away at
 * /app/trip/ (the old app, untouched). Renders anonymous (browser buffer)
 * and signed-in (own rows via RLS). No service keys, no new endpoints:
 * everything here reads what the user already owns, plus the public echo. */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { anonList, anonToggle, anonMap } from './anon-saves.js';
import { exifMeta } from './exif-lite.js';
import { clusterPhotos } from './photo-match.js';

const cfg = window.TRIPOS_SUPABASE || {};
const sb = createClient(cfg.url, cfg.anonKey);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const track = (n, p) => { try { window.pvTrack && window.pvTrack(n, p); } catch (_) {} };
const cap = (s) => { const d = String(s || '').trim(); return d ? d[0].toUpperCase() + d.slice(1) : ''; };

const CAT_FILE = {
  food: 'food', cafe: 'work', work: 'work', gym: 'gym', wellness: 'wellness',
  explore: 'explore', beach: 'beach', nightlife: 'nightlife', 'day-club': 'beach',
  stay: 'explore', health: 'wellness', services: 'explore', rental: 'explore'
};
const catSrc = (c) => '/shared/img/cat-' + (CAT_FILE[c] || 'explore') + '.webp';

function ago(ts) {
  const m = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (m < 60) return m + 'MIN AGO';
  const h = Math.round(m / 60);
  if (h < 24) return h + 'H AGO';
  const d = Math.round(h / 24);
  if (d < 7) return d + 'D AGO';
  const w = Math.round(d / 7);
  if (w < 5) return w + 'W AGO';
  return new Date(ts).toLocaleDateString('en-US', { month: 'short' }).toUpperCase() + ' ’' + String(new Date(ts).getFullYear()).slice(2);
}
const monthLbl = (ts) => new Date(ts).toLocaleDateString('en-US', { month: 'short' }).toUpperCase() + ' ’' + String(new Date(ts).getFullYear()).slice(2);

/* ── ROUND 25: YOUR photos lead. A place you saved from your own photo
   can wear that photo — shelf, covers, collection, and the gift pages
   (which already prefer own photos). MEM maps curated place id → a
   signed URL of the latest photo YOU put on it. ── */
let MEM = new Map();

/* ── google place photos, display-time (same contract as /g and /s) ── */
const GUR = new Map();
async function resolvePhotos(names) {
  const need = [...new Set(names.filter((n) => n && !GUR.has(n)))].slice(0, 16);
  if (!need.length || !cfg.url || !cfg.anonKey) return;
  try {
    const r = await fetch(cfg.url + '/functions/v1/places-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey },
      body: JSON.stringify({ action: 'photos', names: need, maxw: 480 })
    });
    if (!r.ok) return;
    const j = await r.json();
    Object.entries((j && j.uris) || {}).forEach(([n, u]) => { if (u) GUR.set(n, u); });
  } catch (_) {}
}
function swapIn(img, uri) {
  const im = new Image();
  im.onload = () => { img.src = uri; };
  im.src = uri;
}
function applyPhotos() {
  document.querySelectorAll('img[data-pn]').forEach((img) => {
    const n = img.getAttribute('data-pn');
    if (n && GUR.has(n)) { swapIn(img, GUR.get(n)); img.removeAttribute('data-pn'); }
  });
}

/* ── the claim: saves buffered before the account existed become rows,
   provenance intact — same semantics as the old app's claimAnonSaves ── */
async function claimAnon(user) {
  let buf = [];
  try { buf = JSON.parse(localStorage.getItem('prevoya_saves_anon') || '[]'); } catch (_) {}
  if (!Array.isArray(buf) || !buf.length) return;
  const { data: existing } = await sb.from('places')
    .select('curated_place_id').eq('user_id', user.id).not('curated_place_id', 'is', null);
  const have = new Set((existing || []).map((r) => String(r.curated_place_id)));
  let claimed = 0;
  const failed = [];
  for (const s of buf) {
    const id = String(s.id || '');
    if (!id || have.has(id)) continue;
    const via = (s.via && s.via.t)
      ? { token: String(s.via.t).slice(0, 64), name: String(s.via.name || 'a friend').slice(0, 40) } : null;
    const { error } = await sb.from('places').insert({
      user_id: user.id, curated_place_id: s.id,
      name: s.name, area: s.area, category: s.category || null, curated: true,
      via_token: via ? via.token : null, via_name: via ? via.name : null
    });
    if (error) { console.warn('[Prevoya] shelf claim failed:', error.message); failed.push(s); continue; }
    have.add(id);
    claimed++;
  }
  /* a failed insert keeps its buffer entry — the next open retries it;
     only what claimed (or already existed) leaves the browser (17.9) */
  try {
    if (failed.length) localStorage.setItem('prevoya_saves_anon', JSON.stringify(failed));
    else localStorage.removeItem('prevoya_saves_anon');
  } catch (_) {}
  if (claimed) {
    let viaTok = null;
    try { const s = JSON.parse(localStorage.getItem('tripos_via') || 'null'); viaTok = (s && s.token) || null; } catch (_) {}
    track('anon_saves_claimed', viaTok ? { n: claimed, via: viaTok } : { n: claimed });
  }
}

/* ── render pieces ── */
function weekRow(it) {
  const img = it.mem
    ? '<img alt="" src="' + esc(it.mem) + '">'
    : it.photo_name
    ? '<img alt="" data-pn="' + esc(it.photo_name) + '" src="' + esc(catSrc(it.category)) + '">'
    : (it.category && CAT_FILE[it.category]
      ? '<img alt="" src="' + esc(catSrc(it.category)) + '">'
      : '<span class="wph">' + esc((it.name || '·')[0].toUpperCase()) + '</span>');
  /* R48: a signed row is a DOOR to its own place sheet (chev says so);
     anonymous rows stay inert inside the lane-level door */
  const door = it.cpid
    ? ' role="button" tabindex="0" data-cpid="' + esc(String(it.cpid)) + '"' +
      (it.rid ? ' data-rid="' + esc(String(it.rid)) + '"' : '')
    : '';
  return '<div class="wsave"' + door + '>' + img +
    '<span class="n">' + esc(it.name) + '<span>' + esc(it.sub) + '</span></span>' +
    '<span class="ago">' + esc(it.when) + '</span>' +
    (it.cpid ? '<span class="chev">›</span>' : '') + '</div>';
}
const slugOf = (key) => encodeURIComponent(key === '—' ? 'more' : key);
const keyOf = (slug) => { const d = decodeURIComponent(slug); return d === 'more' ? '—' : d; };
function coverCard(g) {
  const img = g.mem
    ? '<img alt="" src="' + esc(g.mem) + '">'
    : g.photo_name
    ? '<img alt="" data-pn="' + esc(g.photo_name) + '" src="' + esc(catSrc('explore')) + '">'
    : '<img alt="" src="' + esc(catSrc('explore')) + '">';
  return '<a class="gc" href="#c/' + esc(slugOf(g.slug)) + '">' + img + '<span class="sh"></span>' +
    '<span class="nm"><b>' + esc(g.title) + '</b><span>' + g.items.length + ' PLACE' + (g.items.length === 1 ? '' : 'S') +
    ' · ' + esc(g.label) + '</span>' +
    /* R40: the card carries its collection's echo once the counts land */
    '<span class="gec" data-gd="' + esc(g.slug) + '" hidden></span></span></a>';
}
/* Round 23: a new collection starts itself the moment you save a place
   somewhere new — so the tile opens the save sheet, never another world */
const NEW_TILE = '<button type="button" class="gc new" id="newTile"><span class="plus"><i>＋</i>New collection<em>SAVE A PLACE SOMEWHERE NEW — IT STARTS ITSELF</em></span></button>';

function openSheet() { $('linksSh').classList.add('on'); }
$('linksSh').addEventListener('click', (e) => { if (e.target === $('linksSh')) $('linksSh').classList.remove('on'); });

/* ── signed-in boot ── */
async function bootSigned(user) {
  SAVE_USER = user;
  /* R44: Google sign-ins redirect away before signin_ok can fire, so the
     departing page leaves a note — counted once here, only if fresh. */
  try {
    const v = localStorage.getItem('pv_signin_via');
    if (v) {
      localStorage.removeItem('pv_signin_via');
      const p = v.split(':');
      if (Date.now() - (+p[1] || 0) < 900e3) track('signin_ok', { method: 'google', via: p[0] });
    }
  } catch (_) {}
  await claimAnon(user);
  const [plR, ckR, shR, ppR, rcR, pfR, trR] = await Promise.all([
    /* R38: notes ride along — they were written but never read back.
       R39: pub rides too — the owner's public/private word per place */
    sb.from('places').select('id, curated_place_id, name, area, category, notes, pub, created_at, via_token, via_name, adopted_at')
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(1000),
    sb.from('checkins').select('place_id, photo_path, created_at').eq('user_id', user.id)
      .order('created_at', { ascending: true }).limit(2000),
    sb.from('trip_shares').select('id, token, destination, scope, note, photos, category, created_at')
      .eq('user_id', user.id).eq('kind', 'list').is('revoked_at', null).is('profile_slug', null)
      .order('created_at', { ascending: false }).limit(12),
    sb.from('public_profiles').select('slug').eq('user_id', user.id)
      .order('created_at', { ascending: true }).limit(1),
    sb.from('place_recs').select('place_id').eq('user_id', user.id).eq('worth_it', true).limit(2000),
    sb.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
    sb.from('trips').select('destination, arrive, depart, duration_days')
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(3)
  ]);
  const rows = plR.data || [];
  const cks = ckR.data || [];
  /* R25: your latest photo per place, signed for this hour */
  const latestPath = new Map();
  cks.forEach((r) => { if (r.photo_path && r.place_id) latestPath.set(String(r.place_id), r.photo_path); });
  MEM = new Map();
  const memPaths = [...new Set([...latestPath.values()])].slice(0, 100);
  if (memPaths.length) {
    try {
      const { data: signed } = await sb.storage.from('memories').createSignedUrls(memPaths, 3600);
      const by = new Map((signed || []).filter((s) => s.signedUrl).map((s) => [s.path, s.signedUrl]));
      latestPath.forEach((p, pid) => { const u = by.get(p); if (u) MEM.set(pid, u); });
    } catch (_) {}
  }
  const beenSet = new Set(cks.filter((r) => r.place_id).map((r) => String(r.place_id)));
  const photoSet = new Set(cks.filter((r) => r.photo_path && r.place_id).map((r) => String(r.place_id)));
  const worthSet = new Set((rcR.data || []).map((r) => String(r.place_id)));
  const shares = shR.data || [];
  const slug = ppR.data && ppR.data[0] && ppR.data[0].slug;
  const firstName = ((pfR.data && pfR.data.full_name) || '').trim().split(/\s+/)[0] || null;

  /* ROUND 17.6: the trip door is CONTEXTUAL — it exists only around an
     actual trip (arrive−7d … depart/arrive+duration +2d), as the experts
     ruled: a standing door to a two-weeks-a-year tool is dead weight. */
  let tripNow = null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  (trR.data || []).some((t) => {
    if (!t.arrive) return false;
    const a = new Date(t.arrive + 'T00:00:00');
    const end = t.depart ? new Date(t.depart + 'T00:00:00')
      : new Date(a.getTime() + (t.duration_days || 14) * 864e5);
    const from = new Date(a.getTime() - 7 * 864e5);
    const to = new Date(end.getTime() + 2 * 864e5);
    if (today >= from && today <= to) {
      tripNow = { destination: t.destination ? cap(t.destination) : 'trip',
        phase: today < a ? Math.round((a - today) / 864e5) : 0 };
      return true;
    }
    return false;
  });

  /* curated lookup for destination + photo, chunked */
  const ids = [...new Set(
    rows.map((r) => r.curated_place_id).filter(Boolean).map(String).concat([...beenSet])
  )];
  const cmap = new Map();
  for (let i = 0; i < ids.length; i += 100) {
    /* R41: the curated layer rides along — the place sheet shows what
       we actually know about a place, not just its name */
    const { data } = await sb.from('curated_places')
      .select('id, name, destination, area, photo_name, category, categories, verified, why, tip, timing_note, price_level, price_note, best_time, book_ahead')
      .in('id', ids.slice(i, i + 100));
    (data || []).forEach((c) => cmap.set(String(c.id), c));
  }

  const own = rows.filter((r) => !r.via_token);
  const received = rows.filter((r) => r.via_token);
  const savedSet = new Set(own.filter((r) => r.curated_place_id).map((r) => String(r.curated_place_id)));
  /* ── R39 (Guy's ruling): PUBLIC IS PER PLACE. pub null = default by
     provenance (own save public, via-keep private); explicit pub = the
     owner's word. A been-only place (no row) is private by absence. ── */
  const pubEff = (r) => (r.pub === null || r.pub === undefined) ? !r.via_token : !!r.pub;
  const pubSet = new Set(rows.filter((r) => r.curated_place_id && pubEff(r)).map((r) => String(r.curated_place_id)));
  /* ── Round 28 (Guy's ruling): a collection IS everywhere you've
     saved OR been — the save/check-in split is plumbing, not product.
     Been-to places join their destination's collection as full rows
     (dated by the visit). R38: the place sheet gives every row a ✎ —
     a been-only place quietly gets its row on the first note. ── */
  const ckLatest = new Map();
  cks.forEach((r) => { if (r.place_id) ckLatest.set(String(r.place_id), r.created_at); });
  /* R45 (Guy's receiver test): a claimed gift place has a places row too —
     been-only means no row of EITHER kind, not just no own-save */
  const rowSet = new Set(rows.filter((r) => r.curated_place_id).map((r) => String(r.curated_place_id)));
  const beenOnly = [];
  beenSet.forEach((id) => {
    if (rowSet.has(id)) return;
    const c = cmap.get(id);
    if (!c) return;
    beenOnly.push({
      curated_place_id: id, name: c.name, area: c.area || '',
      category: c.category, created_at: ckLatest.get(id) || new Date().toISOString(),
      been_only: true
    });
  });

  /* composer context — one standing link per collection ('' = legacy) */
  CTX = {
    user, cmap, savedSet, stampSet: beenSet, worthSet, photoSet, ckLatest, pubSet,
    shares: new Map(shares.map((s) => [shareKey(s.destination, s.category), s])),
    dominant: null, destList: []
  };

  /* collections = everywhere you've saved OR been, by destination (R28) */
  const groups = new Map();
  const addTo = (r) => {
    const c = cmap.get(String(r.curated_place_id));
    const key = (c && c.destination) ? String(c.destination).toLowerCase() : '—';
    if (!groups.has(key)) groups.set(key, { key, title: (c && c.destination) ? cap(c.destination) : 'More places', items: [], latest: 0, first: Infinity, photo_name: null });
    const g = groups.get(key);
    g.items.push(r);
    const ts = new Date(r.created_at).getTime();
    if (ts > g.latest) g.latest = ts;
    if (ts < g.first) g.first = ts;
    if (!g.photo_name && c && c.photo_name) g.photo_name = c.photo_name;
    if (!g.mem && MEM.has(String(r.curated_place_id))) g.mem = MEM.get(String(r.curated_place_id));
  };
  own.forEach(addTo);
  /* ── R46 (Guy's ruling): LIVED / MINE / HELD. A received place joins
     Your <Dest> only once it has GRADUATED — you went there (check-in)
     or you added it by intent (adopted_at). Everything else stays HELD
     under the giver's name: trust in them, not yours yet. R45 merged
     them all and broke authenticity; this is the honest split. ── */
  const gradOf = (r) => beenSet.has(String(r.curated_place_id)) || !!r.adopted_at;
  received.filter(gradOf).forEach(addTo);
  beenOnly.forEach(addTo);
  const sorted = [...groups.values()].sort((a, b) => b.latest - a.latest);
  const current = sorted[0] || null;
  const rest = sorted.slice(1);
  const biggest = [...groups.values()].sort((a, b) => b.items.length - a.items.length)[0];
  CTX.dominant = biggest && biggest.key !== '—' ? biggest.key : null;
  CTX.destList = sorted.filter((g) => g.key !== '—').map((g) => ({ slug: g.key, title: g.title }));
  CTX.groups = groups; /* the collection view reads these (17.4) */
  /* ── R46: the HELD lanes — one group per gift, keyed 'h/<token>', added
     AFTER current/rest/destList so they never leak into Your shelf. ── */
  let heldFirst = null;
  {
    const heldBy = new Map();
    received.filter((r) => !gradOf(r)).forEach((r) => {
      const k = 'h/' + String(r.via_token);
      if (!heldBy.has(k)) heldBy.set(k, { key: k, held: true, token: String(r.via_token), giver: r.via_name || 'A friend', items: [], latest: 0, first: Infinity, photo_name: null });
      const h = heldBy.get(k);
      h.items.push(r);
      const ts = new Date(r.created_at).getTime();
      if (ts > h.latest) h.latest = ts;
      if (ts < h.first) h.first = ts;
      const c = cmap.get(String(r.curated_place_id));
      if (!h.photo_name && c && c.photo_name) h.photo_name = c.photo_name;
    });
    [...heldBy.values()].sort((a, b) => b.latest - a.latest).forEach((h) => {
      const tally = new Map();
      h.items.forEach((r) => {
        const c = cmap.get(String(r.curated_place_id));
        if (c && c.destination) tally.set(c.destination, (tally.get(c.destination) || 0) + 1);
      });
      const top = [...tally.entries()].sort((a, b) => b[1] - a[1])[0];
      h.title = String(h.giver) + '’s ' + (top ? cap(top[0]) : 'places');
      groups.set(h.key, h);
      if (!heldFirst) heldFirst = h.key;
    });
  }
  CTX.me = { firstName, slug, email: user.email || '', nPlaces: own.length, nColl: CTX.destList.length };
  CTX.tripNow = tripNow;

  render({
    signed: true,
    avatar: (user.email || '·')[0].toUpperCase(),
    slug,
    /* R49 (Guy): the momentum lane counts PURE saves only — your own
       intent (own saves + adopted). Held places are the giver's until
       graduated; they live in the held lanes, not in "this week". */
    week: rows.filter((r) => !r.via_token || r.adopted_at)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 3).map((r) => {
      const c = cmap.get(String(r.curated_place_id));
      return {
        cpid: r.curated_place_id, rid: r.id, /* R48: the row's own door */
        name: r.name, category: r.category, photo_name: c && c.photo_name,
        mem: MEM.get(String(r.curated_place_id)) || null,
        when: ago(new Date(r.created_at).getTime()),
        sub: (r.via_token ? 'FROM ' + String(r.via_name || 'A FRIEND').toUpperCase()
          : '→ YOUR ' + ((c && c.destination) ? String(c.destination).toUpperCase() : 'PLACES'))
      };
    }),
    weekN: rows.filter((r) => (!r.via_token || r.adopted_at) &&
      Date.now() - new Date(r.created_at).getTime() < 7 * 864e5).length,
    currentSlug: current && current.key !== '—' ? current.key : null,
    current: current && {
      title: 'Your ' + current.title,
      dt: monthLbl(current.first) + ' → NOW',
      n: current.items.length,
      been: current.items.filter((r) => beenSet.has(String(r.curated_place_id))).length,
      photos: current.items.slice(0, 40).map((r) => {
        const id = String(r.curated_place_id);
        if (MEM.has(id)) return { u: MEM.get(id) };
        const c = cmap.get(id);
        return (c && c.photo_name) ? { n: c.photo_name } : null;
      }).filter(Boolean).sort((a, b) => (a.u ? 0 : 1) - (b.u ? 0 : 1)).slice(0, 3)
    },
    rest: rest.map((g) => ({ slug: g.key, title: g.title, items: g.items, label: monthLbl(g.first), photo_name: g.photo_name })),
    shares,
    received: [],
    heldFirst,
    destinations: sorted.map((g) => g.title)
  });
}
/* ── R46: the held lanes paint from CTX.groups so an adoption can repaint
   them live. Signed only — the anonymous shelf keeps its gift-page lanes. ── */
const HELD_OPEN = new Set(); /* R49: which held lanes are unfolded */
/* R50 (Guy): the unfolded lane carries the gift page's soul — the photo
   strip, the counts, the category chips, the giver's lines — only the
   screen jump is gone. */
function heldXHTML(g) {
  const covers = g.items.map((r) => {
    const c = CTX.cmap.get(String(r.curated_place_id));
    return c && c.photo_name;
  }).filter(Boolean).slice(0, 3);
  const strip = covers.length
    ? '<div class="strip">' + covers.map((pn) =>
        '<img alt="" data-pn="' + esc(pn) + '" src="' + esc(catSrc('explore')) + '">').join('') + '</div>'
    : '';
  const tally = new Map();
  g.items.forEach((r) => {
    const c = String(r.category || '').trim().toLowerCase();
    if (c) tally.set(c, (tally.get(c) || 0) + 1);
  });
  const cats = [...tally.entries()].filter(([, cn]) => cn >= 2)
    .sort((a, b) => b[1] - a[1]).slice(0, 8);
  const rail = cats.length >= 2
    ? '<div class="cvrail heldrail">' +
        '<button type="button" class="gcat on" data-hf="">All<i>' + g.items.length + '</i></button>' +
        cats.map(([c, cn]) => '<button type="button" class="gcat" data-hf="' + esc(c) + '">' +
          esc(c[0].toUpperCase() + c.slice(1)) + '<i>' + cn + '</i></button>').join('') + '</div>'
    : '';
  const byArea = new Map();
  g.items.forEach((r) => {
    const a = String(r.area || '').trim() || 'Around';
    if (!byArea.has(a)) byArea.set(a, []);
    byArea.get(a).push(r);
  });
  return strip +
    '<p class="cc heldct">' + g.items.length + ' PLACE' + (g.items.length === 1 ? '' : 'S') +
      ' · FROM ' + esc(String(g.giver || 'A FRIEND').toUpperCase()) + ' — NOT YOURS YET</p>' +
    rail +
    [...byArea.entries()].sort((a, b) => b[1].length - a[1].length).map(([area, items]) =>
      '<section class="cvarea"><h3>' + esc(area) + '</h3>' +
      '<p class="cc">' + items.length + ' PLACE' + (items.length === 1 ? '' : 'S') + '</p>' +
      items.map((r, i) => {
        const id = String(r.curated_place_id);
        const c = CTX.cmap.get(id);
        const pn = (c && c.photo_name) ? ' data-pn="' + esc(c.photo_name) + '"' : '';
        const fold = items.length > 4 && i >= 3 ? ' hidden data-hfold="1"' : '';
        return '<div class="cvpl"' + fold + ' data-cpid="' + esc(id) + '" data-rid="' + esc(String(r.id)) + '"' +
          ' data-cat="' + esc(String(r.category || '').toLowerCase()) + '">' +
          '<img alt="" loading="lazy"' + pn + ' src="' + esc(catSrc(r.category)) + '">' +
          '<span class="n">' + esc(r.name) + (c && c.verified ? ' <span class="pv">✓</span>' : '') +
            '<span>' + esc([String(r.category || '').toUpperCase(), String(r.area || '').toUpperCase()].filter(Boolean).join(' · ')) + '</span>' +
            (r.notes ? '<span class="cvq">“' + esc(r.notes) + '”</span>' : '') + '</span>' +
          '<span class="chev">›</span></div>';
      }).join('') +
      (items.length > 4 ? '<button type="button" class="cvmore heldmore">Show ' + (items.length - 3) + ' more in ' + esc(area) + ' ↓</button>' : '') +
      '</section>').join('') +
    '<button type="button" class="cvmore heldfwd" data-ht="' + esc(g.token) + '">⤳ Pass it on — ' + esc(g.giver || 'their') + '’s link</button>';
}
function paintHeldLanes() {
  if (!CTX || !CTX.groups) return;
  const held = [...CTX.groups.values()].filter((g) => g.held && g.items.length)
    .sort((a, b) => b.latest - a.latest);
  const sec = $('recSec');
  sec.querySelector('h2').textContent = 'Held for you';
  $('recCc').textContent = 'THEIR TASTE, IN THEIR NAME — GO THERE, OR ADD ONE, AND IT JOINS YOURS';
  /* R49 (Guy): the lane unfolds IN PLACE — no page jump, no back button */
  $('recRows').innerHTML = held.map((g) => {
    const open = HELD_OPEN.has(g.key);
    return '<div class="heldw">' +
      '<button type="button" class="lane" data-htg="' + esc(g.key) + '">' +
        '<span class="rg"><i>' + esc((g.giver || 'F')[0].toUpperCase()) + '</i></span>' +
        '<span class="n">' + esc(g.title) + '<span>' + g.items.length + ' PLACE' + (g.items.length === 1 ? '' : 'S') + ' HELD · TAP TO ' + (open ? 'CLOSE' : 'OPEN') + '</span></span>' +
        '<span class="chev hx">' + (open ? '⌄' : '›') + '</span></button>' +
      '<div class="heldx"' + (open ? '' : ' hidden') + '>' + (open ? heldXHTML(g) : '') + '</div></div>';
  }).join('');
  sec.hidden = !held.length;
  resolveHeldPhotos();
}
function resolveHeldPhotos() {
  /* visible rows first, strips included; two chunks of 16 */
  const names = [...document.querySelectorAll('#recRows img[data-pn]')]
    .filter((i) => !i.closest('[hidden]'))
    .map((i) => i.getAttribute('data-pn')).filter(Boolean);
  if (!names.length) return;
  resolvePhotos(names.slice(0, 16)).then(() => {
    applyPhotos();
    if (names.length > 16) resolvePhotos(names.slice(16, 32)).then(applyPhotos);
  });
}
/* the held section's one delegate: unfold lanes, unfold areas, open
   place sheets, pass the gift on */
$('recRows').addEventListener('click', async (e) => {
  /* R50: the inline chips filter THIS unfolded lane, gift-page style */
  const chip = e.target.closest('.gcat[data-hf]');
  if (chip) {
    const box = chip.closest('.heldx');
    const f = chip.getAttribute('data-hf') || '';
    box.querySelectorAll('.gcat').forEach((x) => x.classList.toggle('on', x === chip));
    box.querySelectorAll('.cvpl[data-cpid]').forEach((row) => {
      row.hidden = f ? row.getAttribute('data-cat') !== f : row.hasAttribute('data-hfold');
    });
    box.querySelectorAll('.heldmore').forEach((m) => { m.hidden = !!f; });
    box.querySelectorAll('.cvarea').forEach((sec) => {
      sec.hidden = !sec.querySelector('.cvpl:not([hidden])');
    });
    resolveHeldPhotos();
    track('held_filter', { f: f || 'all' });
    return;
  }
  const fwd = e.target.closest('.heldfwd');
  if (fwd) {
    const tok = fwd.getAttribute('data-ht');
    const g = [...CTX.groups.values()].find((x) => x.held && x.token === tok);
    if (!g) return;
    const url = location.origin + '/s/?t=' + encodeURIComponent(tok) + '&f=1';
    const msg = 'Passing on ' + g.title + ' — ' + g.items.length + ' place' + (g.items.length === 1 ? '' : 's') + ' ' + (g.giver || 'they') + ' vouches for. ' + url;
    track('gift_forward', { t: tok, from: 'shelf' });
    if (navigator.share) { try { await navigator.share({ text: msg }); } catch (_) {} return; }
    let ok = true;
    try { await navigator.clipboard.writeText(msg); } catch (_) { ok = false; }
    const was = fwd.textContent;
    fwd.textContent = ok ? '✓ Copied — paste it anywhere' : '⚠ Copy blocked';
    setTimeout(() => { fwd.textContent = was; }, 2000);
    return;
  }
  const more = e.target.closest('.heldmore');
  if (more) {
    more.parentElement.querySelectorAll('.cvpl[data-hfold]').forEach((el) => {
      el.hidden = false;
      el.removeAttribute('data-hfold');
    });
    more.remove();
    resolveHeldPhotos();
    return;
  }
  const row = e.target.closest('.cvpl[data-cpid]');
  if (row) {
    openPlaceSheet(row.getAttribute('data-cpid'), row.getAttribute('data-rid'));
    return;
  }
  const tg = e.target.closest('.lane[data-htg]');
  if (tg) {
    const key = tg.getAttribute('data-htg');
    if (HELD_OPEN.has(key)) HELD_OPEN.delete(key); else HELD_OPEN.add(key);
    track('held_toggle', { open: HELD_OPEN.has(key) });
    paintHeldLanes();
  }
});
/* R46: a graduated place enters its destination group (created if new) */
function graduateToDest(rec) {
  const c = CTX.cmap.get(String(rec.curated_place_id));
  const key = (c && c.destination) ? String(c.destination).toLowerCase() : '—';
  let g = CTX.groups.get(key);
  if (!g) {
    g = { key, title: (c && c.destination) ? cap(c.destination) : 'More places', items: [], latest: 0, first: Infinity, photo_name: (c && c.photo_name) || null };
    CTX.groups.set(key, g);
    if (key !== '—') CTX.destList.push({ slug: key, title: g.title });
  }
  g.items.push(rec);
  const ts = new Date(rec.created_at).getTime();
  if (ts > g.latest) g.latest = ts;
  if (ts < g.first) g.first = ts;
}
function groupReceived(recRows) {
  const by = new Map();
  recRows.forEach((r) => {
    const k = String(r.via_token);
    if (!by.has(k)) by.set(k, { token: k, name: r.via_name || 'A friend', n: 0 });
    by.get(k).n++;
  });
  return [...by.values()];
}

/* ── anonymous boot: the buffer is the shelf ── */
let ANON_MODE = false;
function bootAnon() {
  ANON_MODE = true;
  MEM = new Map(); /* R25: own photos are an account thing */
  const buf = anonList();
  const own = buf.filter((s) => !s.via);
  const rec = buf.filter((s) => s.via && s.via.t);
  const by = new Map();
  rec.forEach((s) => {
    const k = String(s.via.t);
    if (!by.has(k)) by.set(k, { token: k, name: (s.via.name || 'A friend'), n: 0 });
    by.get(k).n++;
  });
  render({
    signed: false,
    avatar: '·',
    slug: null,
    week: [...buf].sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 3).map((s) => ({
      name: s.name, category: s.category, photo_name: null,
      when: s.ts ? ago(s.ts) : '',
      sub: s.via ? 'FROM ' + String(s.via.name || 'A FRIEND').toUpperCase() : (s.area ? String(s.area).toUpperCase() : 'SAVED')
    })),
    weekN: buf.length,
    current: own.length ? {
      title: 'Your places', dt: 'IN THIS BROWSER', n: own.length, been: 0, photos: []
    } : null,
    rest: [],
    shares: [],
    received: [...by.values()],
    destinations: []
  });
}

/* ── the one renderer ── */
function render(m) {
  $('hAva').textContent = m.avatar;
  if (m.slug) {
    const lk = $('hLink');
    const url = 'prevoya.app/g/' + m.slug;
    lk.textContent = '⌲ ' + url + ' · COPY';
    lk.hidden = false;
    lk.onclick = () => {
      const done = () => { lk.textContent = '✓ COPIED'; setTimeout(() => { lk.textContent = '⌲ ' + url + ' · COPY'; }, 1400); };
      try { navigator.clipboard.writeText('https://' + url).then(done, done); } catch (_) { done(); }
    };
  }

  /* ── R48 (Guy's ruling): the momentum lane EARNS its slot. It shows only
     while something is actually moving — saves in the last 7 days — or as
     the first-save invitation on an empty shelf. A stale lane steps aside
     and the shelf opens on what's constant: collections and held gifts.
     And the taps are honest: a place row opens THAT place's sheet; only
     the header opens the full list. ── */
  const hasAnything = !!(m.current || (m.rest && m.rest.length) || m.week.length || m.heldFirst);
  const momentum = !m.signed || m.weekN > 0 || !hasAnything;
  $('week').hidden = !momentum;
  const weekDoor = m.signed
    ? (m.currentSlug ? '#c/' + m.currentSlug
      : (m.heldFirst ? '#c/' + encodeURIComponent(m.heldFirst) : null))
    : '#c/mine';
  const weekHead = $('week').querySelector('.t');
  if (weekDoor) {
    weekHead.style.cursor = 'pointer';
    weekHead.onclick = () => { location.hash = weekDoor; };
    /* anonymous rows keep the whole-lane door (no place sheet without an
       account's context); signed rows own their taps below */
    $('week').onclick = m.signed ? null : () => { location.hash = weekDoor; };
    $('week').style.cursor = m.signed ? '' : 'pointer';
  } else {
    weekHead.style.cursor = ''; weekHead.onclick = null;
    $('week').style.cursor = ''; $('week').onclick = null;
  }
  $('weekRows').onclick = (e) => {
    const row = e.target.closest('.wsave[data-cpid]');
    if (!row || !CTX) return;
    e.stopPropagation();
    openPlaceSheet(row.getAttribute('data-cpid'), row.getAttribute('data-rid'));
  };
  const doorCue = weekDoor ? ' · OPEN →' : '';
  if (m.week.length) {
    $('weekInv').hidden = true;
    $('weekRows').innerHTML = m.week.map(weekRow).join('');
    $('weekN').textContent = (!m.signed
      ? m.weekN + ' SAVE' + (m.weekN === 1 ? '' : 'S') + ' IN THIS BROWSER'
      : (m.weekN ? m.weekN + ' SAVE' + (m.weekN === 1 ? '' : 'S') + ' THIS WEEK' : 'LATEST')) + doorCue;
  } else {
    $('weekN').textContent = '';
    $('weekInv').hidden = false;
  }

  /* Round 30: the SHARE half of the top bar knows its own state —
     links live → the echo sheet; places but no link yet → straight to
     the composer; anonymous → the honest sign-in step (links need one) */
  const shareSub = $('actShareSub');
  const hasPlaces = !!(m.current || m.week.length || (m.rest && m.rest.length));
  if (!m.signed) {
    shareSub.textContent = 'SIGN IN FIRST — FREE, ONE TAP';
    $('actShare').onclick = () => { track('share_top', { signed: false }); openAuth('share-top'); };
  } else if (m.shares.length) {
    shareSub.textContent = m.shares.length + ' LINK' + (m.shares.length === 1 ? '' : 'S') + ' LIVE — OPENS & KEEPS INSIDE';
    $('actShare').onclick = () => { track('share_top', { signed: true, links: m.shares.length }); openSheet(); };
  } else if (hasPlaces) {
    shareSub.textContent = 'GIFT A COLLECTION — ONE LINK';
    $('actShare').onclick = () => { track('share_top', { signed: true, links: 0 }); openComposer(m.currentSlug || false); };
  } else {
    shareSub.textContent = 'SAVE A PLACE FIRST — THEN GIFT IT';
    $('actShare').onclick = () => { track('share_top', { signed: true, links: 0, empty: true }); openSheet(); };
  }

  /* the current collection */
  if (m.current) {
    $('curName').textContent = m.current.title;
    $('curOpn').hidden = !(m.signed && m.currentSlug);
    $('curDt').textContent = m.current.dt;
    $('curMt').textContent = m.current.n + ' PLACE' + (m.current.n === 1 ? '' : 'S') +
      (m.current.been ? ' · ✓ BEEN TO ' + m.current.been : '');
    $('curStrip').innerHTML = m.current.photos.length
      ? m.current.photos.map((p) => p.u
        ? '<img alt="" src="' + esc(p.u) + '">'
        : '<img alt="" data-pn="' + esc(p.n) + '" src="' + esc(catSrc('explore')) + '">').join('')
      : '';
    $('curStrip').style.display = m.current.photos.length ? '' : 'none';
    $('curGift').hidden = !m.signed; /* an anonymous shelf can't mint links */
    $('curGift').onclick = () => openComposer(m.currentSlug || false); /* false = unscoped, never another collection */
    const curOpen = (e) => {
      if (e.target.closest('.gift') || e.target.closest('.echo')) return;
      if (m.signed && m.currentSlug) location.hash = '#c/' + slugOf(m.currentSlug);
      else if (!m.signed) location.hash = '#c/mine'; /* the anonymous list (17.10) */
    };
    $('cur').onclick = curOpen;
    $('cur').style.cursor = (m.signed && m.currentSlug) || !m.signed ? 'pointer' : '';
    $('curOpn').hidden = !((m.signed && m.currentSlug) || !m.signed);
    $('cur').hidden = false;
  }

  /* the shelf grid */
  $('shelfGrid').innerHTML = (m.signed ? m.rest.map(coverCard).join('') : '') + (m.signed ? NEW_TILE : '');

  /* sign-in door for the anonymous */
  $('signin').hidden = m.signed;

  /* R50: the home-screen moment rides the signed arrival, as a sheet */
  if (m.signed) maybeA2HS();
  /* received lanes — R46: signed shelves get HELD collections (in-shelf,
     the giver's name on the lane); the anonymous shelf keeps gift doors */
  if (m.signed) paintHeldLanes();
  else if (m.received.length) {
    $('recRows').innerHTML = m.received.map((g) =>
      '<a class="lane" href="/s/?t=' + encodeURIComponent(g.token) + '">' +
        '<span class="rg"><i>' + esc((g.name || 'F')[0].toUpperCase()) + '</i></span>' +
        '<span class="n">' + esc(g.name) + '’s gift<span>' + g.n + ' PLACE' + (g.n === 1 ? '' : 'S') + ' TAKEN · OPEN THE GIFT →</span></span>' +
        '<span class="chev">›</span></a>').join('');
    $('recSec').hidden = false;
  }

  /* the links sheet + echo */
  if (m.signed && m.shares.length) {
    $('linkRows').innerHTML = m.shares.map((s) => {
      /* R39: every list link serves your public places now — the old
         scope words would lie */
      const nm = 'Your ' + (s.destination ? cap(s.destination) : 'places') +
        (s.category ? ' — ' + s.category + ' only' : '');
      return '<div class="lnk"><span class="n">' + esc(nm) +
        '<span>prevoya.app/s/?t=' + esc(s.token.slice(0, 6)) + '…</span></span>' +
        '<span class="e" data-tok="' + esc(s.token) + '">…</span>' +
        '<button type="button" class="cp" data-copy="https://prevoya.app/s/?t=' + esc(s.token) + '">COPY</button></div>';
    }).join('');
    document.querySelectorAll('#linkRows .cp').forEach((b) => {
      b.addEventListener('click', () => {
        const done = () => { b.textContent = '✓'; setTimeout(() => { b.textContent = 'COPY'; }, 1400); };
        try { navigator.clipboard.writeText(b.getAttribute('data-copy')).then(done, done); } catch (_) { done(); }
      });
    });
    /* ── R40 (Guy: "I don't see the opens anywhere but the share
       button"): the echo surfaces where you already look. The same real
       per-link counts aggregate per COLLECTION onto the shelf cards and
       the current card's pill, and total onto the YOU door. Counts,
       never names — and never a new metric. ── */
    const agg = { total: { links: 0, opened: 0, kept: 0 }, byDest: new Map() };
    const paintEcho = () => {
      agg.byDest.forEach((a, d) => {
        const el = document.querySelector('.gec[data-gd="' + CSS.escape(d) + '"]');
        if (el) {
          el.textContent = a.links + ' LINK' + (a.links === 1 ? '' : 'S') +
            ' · ' + a.opened + ' OPEN' + (a.opened === 1 ? '' : 'S') +
            ' · ' + a.kept + ' KEEP' + (a.kept === 1 ? '' : 'S');
          el.hidden = false;
        }
      });
      const ec = $('curEcho');
      if (ec && m.currentSlug && agg.byDest.has(m.currentSlug)) {
        const a = agg.byDest.get(m.currentSlug);
        ec.innerHTML = '<b>' + a.opened + '</b> OPENED · <b>' + a.kept + '</b> KEPT' +
          (a.links > 1 ? ' · ' + a.links + ' LINKS' : '');
        ec.hidden = false;
        ec.onclick = openSheet;
      }
      const yp = document.querySelector('#yPub .svtl span');
      if (yp && CTX && CTX.pubSet) {
        yp.textContent = CTX.pubSet.size + ' place' + (CTX.pubSet.size === 1 ? '' : 's') + ' live · ' +
          agg.total.opened + ' open' + (agg.total.opened === 1 ? '' : 's') + ' · ' +
          agg.total.kept + ' keep' + (agg.total.kept === 1 ? '' : 's');
      }
    };
    paintEcho();
    m.shares.forEach((s) => {
      fetch(cfg.url + '/functions/v1/profile?echo=' + encodeURIComponent(s.token))
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          const el = document.querySelector('#linkRows .e[data-tok="' + CSS.escape(s.token) + '"]');
          if (el && j) el.innerHTML = '<b>' + (j.opened || 0) + '</b> OPENED · <b>' + (j.kept || 0) + '</b> KEPT';
          else if (el) el.textContent = '';
          if (!j) return;
          const d = String(s.destination || '').toLowerCase();
          agg.total.links++; agg.total.opened += j.opened || 0; agg.total.kept += j.kept || 0;
          if (d) {
            const a = agg.byDest.get(d) || { links: 0, opened: 0, kept: 0 };
            a.links++; a.opened += j.opened || 0; a.kept += j.kept || 0;
            agg.byDest.set(d, a);
          }
          paintEcho();
        }).catch(() => {});
    });
  } else if (m.signed) {
    $('linkRows').innerHTML = '<p class="none">No links yet — your first gift link is one tap away.</p>';
  }
  if (m.signed) {
    $('mkLink').onclick = () => { $('linksSh').classList.remove('on'); openComposer(m.currentSlug); };
  } else {
    $('mkLink').hidden = true;
  }

  $('shLoad').hidden = true;
  $('shBody').hidden = false;

  /* photos arrive behind the paint */
  const names = [...document.querySelectorAll('img[data-pn]')].map((i) => i.getAttribute('data-pn'));
  if (names.length) {
    resolvePhotos(names.slice(0, 16)).then(() => {
      applyPhotos();
      if (names.length > 16) resolvePhotos(names.slice(16, 32)).then(applyPhotos);
    });
  }
  /* the YOU tab is native for everyone now — the sign-in door lives
     inside it, framed, instead of a cold jump to another world (17.10) */
  $('tabYou').setAttribute('href', '#you');

  /* the contextual trip door (17.6): tab + banner only around a trip */
  const tn = m.signed && CTX && CTX.tripNow;
  $('tabTrip').hidden = !tn;
  $('tripBand').hidden = !tn;
  if (tn) {
    $('tripBandQ').childNodes[0].textContent = tn.phase > 0
      ? tn.destination + ' in ' + tn.phase + ' day' + (tn.phase === 1 ? '' : 's')
      : 'On your ' + tn.destination + ' trip';
    $('tripBandSub').textContent = (tn.phase > 0
      ? 'PREP · PACKING · THE ROUTE' : 'TODAY · ROUTE · CONCIERGE') + ' · THE TRIP PLANNER';
  }
  /* Round 23: the loop, taught once — only while the shelf is empty */
  $('loopLine').hidden = !!(m.week.length || m.current || (m.rest && m.rest.length));

  track('shelf_view', { signed: !!m.signed });
  if (location.hash.indexOf('#c/') === 0 || location.hash === '#you' || location.hash === '#signin') applyHash();

  /* Round 23: a search that hit the atlas wall before sign-in resumes
     here, live, the moment the signed shelf paints */
  try {
    const pq = sessionStorage.getItem('pv_pending_q');
    if (pq && m.signed) {
      sessionStorage.removeItem('pv_pending_q');
      $('svIn').value = pq;
      openSave('resume');
      svSearch(pq);
    }
  } catch (_) {}
}

/* ── THE COMPOSER (Round 17.2): make the gift without leaving home.
   Same contract as the old app's sheet: one standing link per collection
   ('' = the legacy unscoped link, serving the dominant collection); a
   live row is UPDATED and its token re-copied, a fresh link is born
   scoped; keepers = photo ∪ worth-it ∪ saved; quiet categories never
   count; share_created carries the origin for generation-2 K. ── */
let CTX = null;
let GC_DEST = null; /* the composer's open collection (the story card follows it) */
const shareKey = (dest, cat) => String(dest || '').toLowerCase() +
  (cat ? '|' + String(cat).toLowerCase() : '');
const QUIET = new Set(['practical', 'stay', 'health', 'services']);
const shareSlug = () => {
  const a = new Uint8Array(16); crypto.getRandomValues(a);
  return Array.from(a, (b) => (b % 36).toString(36)).join('');
};
/* R39: what a gift holds = the owner's PUBLIC places (quiet categories
   never leave, as ever). The old keepers/all scopes retired — shared-trip
   v22 reads the same pub flags, so these numbers ARE the link's numbers. */
function giftable(_scope, destSlug, catSlug) {
  const out = [];
  CTX.pubSet.forEach((id) => {
    const c = CTX.cmap.get(id);
    if (!c) return;
    if (destSlug && String(c.destination || '').toLowerCase() !== destSlug) return;
    const cats = (Array.isArray(c.categories) && c.categories.length) ? c.categories : [c.category];
    if (cats.every((x) => QUIET.has(String(x)))) return;
    if (catSlug && !cats.map((x) => String(x).toLowerCase()).includes(catSlug)) return;
    out.push(id);
  });
  return out;
}
function catTally(destSlug) {
  const tally = new Map();
  giftable(null, destSlug, null).forEach((id) => {
    const c = CTX.cmap.get(id);
    const cats = (Array.isArray(c.categories) && c.categories.length) ? c.categories : [c.category];
    cats.forEach((x) => {
      const k = String(x || '').toLowerCase();
      if (!k || QUIET.has(k)) return;
      tally.set(k, (tally.get(k) || 0) + 1);
    });
  });
  return [...tally.entries()].filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1]).slice(0, 5);
}
function liveRowFor(destSlug, catSlug) {
  const k = shareKey(destSlug, catSlug);
  if (catSlug) return CTX.shares.get(k) || null; /* category links never map to legacy */
  const d = String(destSlug || '').toLowerCase();
  /* Round 27: the legacy unscoped link belongs to NO collection — it
     lives (honestly labeled) in the links sheet only, never pinned to
     whichever collection happens to be biggest */
  return CTX.shares.get(d) || (!d ? CTX.shares.get('') : null) || null;
}
function openComposer(destSlug) {
  if (!CTX || !CTX.user) return;
  /* false = explicitly unscoped (the 'More places' card); null/undefined = default */
  let dest = destSlug === false ? null
    : (destSlug || (CTX.destList[0] && CTX.destList[0].slug) || null);
  const sheet = $('giftSh');
  let gcat = null;       /* 17.8: null = the whole collection; 'food' = that link */
  let fieldsFor;         /* which link the note/photos fields were loaded for */
  let live = null;

  const destName = () => dest ? cap(dest) : 'collection';
  const subjName = () => destName() + (gcat ? ' ' + gcat : '');
  /* R39: one wording — a gift is the places you stand behind */
  const giftMessage = (n, link) =>
    'I made you a list of my ' + subjName() + ' places — ' +
    n + ' spot' + (n === 1 ? '' : 's') + ' I vouch for. ' + link;

  const paint = () => {
    GC_DEST = dest;
    live = liveRowFor(dest, gcat);
    /* Round 27 (Guy's audit): the composer's numbers are ALWAYS the
       chosen collection's. R39: and they are the PUBLIC count — the
       keepers/everything chips retired; control moved onto the places. */
    const pub = giftable(null, dest, gcat);
    const cur = () => pub;
    if (fieldsFor !== dest + '|' + gcat) {
      fieldsFor = dest + '|' + gcat;
      $('gcNote').value = live ? (live.note || '') : '';
      $('gcPhotos').checked = live ? live.photos !== false : true;
    }

    const dh = $('gcDests');
    if (CTX.destList.length > 1) {
      dh.innerHTML = CTX.destList.map((d) =>
        '<button type="button" class="dchip' + (d.slug === dest ? ' on' : '') + '" data-d="' + esc(d.slug) + '">' + esc(d.title) + '</button>').join('');
      dh.hidden = false;
      dh.onclick = (e) => {
        const c = e.target.closest('.dchip');
        if (!c) return;
        dest = c.getAttribute('data-d');
        gcat = null;
        paint();
      };
    } else dh.hidden = true;

    /* 17.8: the category chips — "food only" as its own sendable link */
    const ch = $('gcCats');
    const cats = catTally(dest);
    if (cats.length >= 2) {
      ch.innerHTML = '<button type="button" class="dchip' + (!gcat ? ' on' : '') + '" data-c="">everything</button>' +
        cats.map(([k, cn]) =>
          '<button type="button" class="dchip' + (gcat === k ? ' on' : '') + '" data-c="' + esc(k) + '">' +
          esc(k) + ' · ' + cn + '</button>').join('');
      ch.hidden = false;
      ch.onclick = (e) => {
        const c = e.target.closest('.dchip');
        if (!c) return;
        gcat = c.getAttribute('data-c') || null;
        paint();
      };
    } else { gcat = null; ch.hidden = true; ch.innerHTML = ''; }

    /* R39: the one card that says what the link holds — and the door to
       change it, place by place, in the collection view */
    const shp = $('gcScope');
    shp.innerHTML =
      '<button type="button" class="chip on"><b>⤴ Your public ' + esc(subjName()) + ' · ' + pub.length + '</b>' +
      '<span>Exactly what you’ve made public — tap to change who’s in</span></button>';
    shp.hidden = false;
    shp.onclick = dest ? () => {
      sheet.classList.remove('on');
      location.hash = '#c/' + dest;
    } : null;

    const phN = cur().filter((id) => CTX.photoSet.has(id)).length;
    const phBox = $('gcPhotos');
    if (phN) {
      $('gcPhotosLbl').textContent = 'include my photos (' + phN + ' place' + (phN === 1 ? '' : 's') + ') — they travel only with this gift';
      phBox.disabled = false;
    } else {
      $('gcPhotosLbl').textContent = 'no photos of yours yet — add one to any been place';
      phBox.checked = false; phBox.disabled = true;
    }
    $('gcH').textContent = 'Gift your ' + subjName() + ' — ' + cur().length + ' place' + (cur().length === 1 ? '' : 's');
    $('gcMsg').innerHTML = esc(giftMessage(cur().length, '')) +
      '<i>' + esc(live ? location.origin + '/s/?t=' + live.token : location.origin + '/s/?t=…') + '</i>';
    $('gcRevoke').hidden = !live;
    const btn = $('gcCopy');
    btn.disabled = !cur().length;
    btn.textContent = cur().length ? 'copy message + link' : 'nothing giftable here yet';
    btn.onclick = async () => {
      if (!cur().length) return;
      btn.disabled = true;
      const note = $('gcNote').value.trim().slice(0, 280) || null;
      const photos = !!$('gcPhotos').checked;
      if (live) {
        const { error } = await sb.from('trip_shares').update({ note, photos, scope: 'pub' }).eq('id', live.id);
        if (error) { btn.disabled = false; btn.textContent = '⚠ didn’t save — retry'; return; }
        live.note = note; live.photos = photos; live.scope = 'pub';
      } else {
        const ins = await sb.from('trip_shares')
          .insert({ user_id: CTX.user.id, token: shareSlug(), kind: 'list', note, photos, scope: 'pub', destination: dest || null, category: gcat })
          .select().single();
        if (ins.error) { btn.disabled = false; btn.textContent = '⚠ didn’t save — retry'; return; }
        live = ins.data;
        CTX.shares.set(shareKey(live.destination, live.category), live);
      }
      const msg = giftMessage(cur().length, location.origin + '/s/?t=' + live.token);
      try { await navigator.clipboard.writeText(msg); btn.textContent = '✓ copied — paste it anywhere'; }
      catch (_) { btn.textContent = 'copy failed — long-press the message'; }
      $('gcMsg').innerHTML = esc(giftMessage(cur().length, '')) +
        '<i>' + esc(location.origin + '/s/?t=' + live.token) + '</i>';
      $('gcRevoke').hidden = false;
      const pay = { kind: 'list', n: cur().length, photos, scope, via: 'shelf' };
      if (live.destination) pay.dest = String(live.destination).toLowerCase();
      if (live.category) pay.cat = String(live.category).toLowerCase();
      try { const s = JSON.parse(localStorage.getItem('tripos_via') || 'null'); if (s && s.token) pay.origin = s.token; } catch (_) {}
      track('share_created', pay);
      btn.disabled = false;
      /* 17.9: the links sheet + echo pill learn the new link right away */
      if (SAVE_USER) bootSigned(SAVE_USER).catch(() => {});
    };
    $('gcRevoke').onclick = async () => {
      if (!live) return;
      const { error } = await sb.from('trip_shares')
        .update({ revoked_at: new Date().toISOString() }).eq('id', live.id);
      if (error) { $('gcRevoke').textContent = '⚠ couldn’t revoke — retry'; return; }
      CTX.shares.delete(shareKey(live.destination, live.category));
      live = null;
      $('gcRevoke').textContent = 'revoke the link';
      paint();
    };
  };
  paint();
  sheet.classList.add('on');
}
$('giftSh').addEventListener('click', (e) => { if (e.target === $('giftSh')) $('giftSh').classList.remove('on'); });

/* ── THE SAVE SHEET (Round 17.3): catch a place without leaving home.
   Same ladder as the save catcher: our curated pool first (works
   anonymous, buffers), then the live Google door for the signed-in
   (places-search 'search' → 'add' mints the curated row). A save lands
   in the places table — and on top of the This-week lane, because the
   whole shelf re-boots after it. ── */
let SAVE_USER = null;       /* set by bootSigned; null = anonymous */
let svCurated = [], svGoogle = [];
/* Round 24: the sheet eats anything — same parsing as the save catcher
   (/app/save). A full Maps place URL carries the name in its path; a
   short link (maps.app.goo.gl) carries nothing, so the allowlisted
   expand-link edge fn follows the redirect and reads the name. */
const GOOGLE_LINK = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl|g\.co|maps\.google\.com|www\.google\.com|google\.com)\//i;
function seedFrom(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const m = s.match(/maps[^ ]*\/place\/([^/?]+)/i);
  if (m) {
    try { return decodeURIComponent(m[1]).replace(/\+/g, ' ').trim(); } catch (_) { /* fall through */ }
  }
  if (/^https?:\/\/\S+$/i.test(s)) return '';
  const beforeLink = s.replace(/https?:\/\/\S+/g, ' ');
  let t = beforeLink.split('\n')[0].replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/^check out\s*/i, '').trim().replace(/[!.,:;·]+$/g, '').trim();
  t = t.replace(/^[A-Z0-9]{4,8}\+[A-Z0-9]{2,4}\s*,?\s*/i, '');
  const pc = t.match(/^[23456789CFGHJMPQRVWX]{4,8}\s+[23456789CFGHJMPQRVWX]{2,4}\s+/i);
  if (pc && /\d/.test(pc[0])) t = t.slice(pc[0].length);
  if ((t.match(/,/g) || []).length >= 2) t = t.split(',')[0].trim();
  return t.slice(0, 80);
}
function googleLinkIn(raw) {
  const m = String(raw || '').match(/https:\/\/\S+/);
  return m && GOOGLE_LINK.test(m[0]) ? m[0] : null;
}
function svRow(p, i, kind) {
  const already = SAVE_USER
    ? (CTX && CTX.savedSet.has(String(p.id)))
    : anonMap().has(String(p.id));
  const sub = kind === 'g'
    ? esc((p.area || 'found live').toUpperCase()) + ' · NOT IN THE ATLAS YET'
    : esc([p.category, p.area].filter(Boolean).join(' · ').toUpperCase()) + (p.verified ? ' · ✓ VERIFIED' : '');
  return '<div class="svrow"><span class="n">' + esc(p.name) + '<span>' + sub + '</span></span>' +
    '<button type="button" class="sv1' + (already ? ' done' : '') + '" data-k="' + kind + '" data-i="' + i + '"' +
    (already ? ' disabled' : '') + '>' + (already ? 'On your list ✓' : '⚑ Save') + '</button></div>';
}
async function svSearch(q) {
  q = String(q || '').trim();
  if (!q) return;
  try { $('svWays').hidden = true; } catch (_) {}
  /* 24.8: a typed search never destroys a photo session — the session
     node is lifted out and re-attached under the results */
  const ps = $('phSession');
  const rePhoto = () => {
    if (!ps) return;
    $('svRows').insertAdjacentHTML('beforeend', '<p class="svnote">— YOUR PHOTOS, STILL HERE —</p>');
    $('svRows').appendChild(ps);
  };
  /* Round 24: a pasted link (or a message wrapping one) resolves to the
     place name first; typed names pass straight through. */
  if (/https?:\/\//i.test(q)) {
    let got = seedFrom(q);
    if (!got) {
      const glink = googleLinkIn(q);
      if (glink) {
        $('svSt').textContent = 'READING THE LINK…';
        $('svRows').innerHTML = '';
        try {
          const r = await fetch(cfg.url + '/functions/v1/expand-link', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey },
            body: JSON.stringify({ url: glink })
          });
          const d = r.ok ? await r.json() : null;
          got = (d && d.name) || '';
          /* a dead link resolves to Google's error-page title, not a place */
          if (/\bnot found\b/i.test(got)) got = '';
        } catch (_) {}
      }
    }
    track('save_paste', { resolved: !!got });
    if (!got) {
      $('svSt').textContent = 'THAT LINK DOESN’T CARRY THE PLACE NAME — TYPE IT AND I’LL FIND IT.';
      $('svRows').innerHTML = '';
      rePhoto();
      return;
    }
    q = got;
    $('svIn').value = q;
  }
  $('svSt').textContent = 'LOOKING…';
  $('svRows').innerHTML = '';
  const { data: hits } = await sb.from('curated_places')
    .select('id, name, area, category, verified')
    .ilike('name', '%' + q.replace(/[%_]/g, '') + '%').limit(6);
  svCurated = hits || [];
  let html = svCurated.map((p, i) => svRow(p, i, 'c')).join('');
  svGoogle = [];
  if (SAVE_USER && svCurated.length < 3) {
    try {
      const r = await fetch(cfg.url + '/functions/v1/places-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey },
        body: JSON.stringify({ action: 'search', query: q })
      });
      const g = r.ok ? await r.json() : null;
      svGoogle = ((g && g.candidates) || []).filter((c) =>
        !svCurated.some((p) => p.name.toLowerCase() === String(c.name).toLowerCase())).slice(0, 4);
    } catch (_) {}
    html += svGoogle.map((c, i) => svRow(c, i, 'g')).join('');
  }
  if (!SAVE_USER && !svCurated.length) {
    /* Round 23: the threshold stays in this room — the in-page sign-in
       sheet opens, and the search resumes live after the shelf reboots */
    $('svSt').innerHTML = 'NOT IN OUR ATLAS YET — <button type="button" class="svauth" id="svAuth">SIGN IN</button> AND IT FETCHES LIVE, ANYWHERE ON EARTH.';
    $('svAuth').onclick = () => {
      try { sessionStorage.setItem('pv_pending_q', q); } catch (_) {}
      $('saveSh').classList.remove('on');
      openAuth('save-sheet');
    };
  } else {
    $('svSt').textContent = html ? '' : 'NOTHING MATCHED — TRY FEWER WORDS.';
  }
  $('svRows').innerHTML = html;
  rePhoto();
}
async function svSave(btn, kind, i) {
  btn.disabled = true;
  btn.textContent = 'Saving…';
  const fail = (t) => { btn.disabled = false; btn.textContent = '⚑ Save'; $('svSt').textContent = t; return false; };
  let p = kind === 'c' ? svCurated[i] : null;
  if (kind === 'g') {
    /* the live door mints the curated row first */
    try {
      const r = await fetch(cfg.url + '/functions/v1/places-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey },
        body: JSON.stringify({ action: 'add', place_id: svGoogle[i].google_place_id })
      });
      const d = r.ok ? await r.json() : null;
      p = d && d.place;
    } catch (_) {}
    if (!p) return fail('COULDN’T ADD THAT ONE — TRY AGAIN.');
    /* 24.12: the minted curated row replaces the raw candidate, so an
       UNDO knows the row id */
    svGoogle[i] = p;
  }
  if (!p) return fail('');
  if (SAVE_USER) {
    const { error } = await sb.from('places').insert({
      user_id: SAVE_USER.id, curated_place_id: p.id,
      name: p.name, area: p.area, category: p.category, curated: true
    });
    if (error) return fail('DIDN’T SAVE — TRY AGAIN.');
  } else {
    anonToggle({ id: p.id, name: p.name, area: p.area, category: p.category });
  }
  track('place_saved');
  btn.classList.add('done');
  btn.textContent = 'On your list ✓';
  $('svSt').textContent = 'KEPT — IT’S ON TOP OF YOUR SHELF.';
  /* Round 24.4: the value has been felt once — ONE line teaches the
     faster way in, once per browser, never a gate */
  try {
    if (!localStorage.getItem('pv_share_nudge')) {
      localStorage.setItem('pv_share_nudge', '1');
      $('svSt').innerHTML = 'KEPT — IT’S ON TOP OF YOUR SHELF.<br>' +
        'NEXT TIME, SKIP THE TYPING — <button type="button" class="svauth" id="svNudge">SAVE STRAIGHT FROM GOOGLE MAPS</button>.';
      $('svNudge').onclick = () => {
        $('svWays').hidden = false;
        $('svwSetup').hidden = false;
        track('save_share_setup_open', { via: 'nudge' });
        /* 24.7: land on the labeled door, so the section explains itself */
        try { $('svwShare').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
      };
      track('save_nudge_shown');
    }
  } catch (_) {}
  /* the shelf re-boots quietly: the save appears in This week */
  if (SAVE_USER) bootSigned(SAVE_USER).catch(() => {});
  else bootAnon();
  return true;
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.querySelectorAll('.shw.on').forEach((w) => w.classList.remove('on'));
});
function openSave(src) {
  $('saveSh').classList.add('on');
  /* Round 24: a fresh open shows the ways in; a search hides them.
     24.6: and a fresh open IS fresh — last session's rows are gone */
  try {
    $('svWays').hidden = false; $('svwSetup').hidden = true;
    /* 24.8: a fresh room never throws away a photo session — losing
       20 picked photos to a reopen is the real crime (Guy's test) */
    const ps = $('phSession');
    $('svSt').textContent = ''; $('svRows').innerHTML = '';
    if (ps) $('svRows').appendChild(ps);
  } catch (_) {}
  setTimeout(() => { try { $('svIn').focus(); } catch (_) {} }, 260);
  track('save_open', { via: src || 'fab' });
}
/* Round 24.6: every sheet's ✕ — the way out is always visible */
document.addEventListener('click', (e) => {
  const c = e.target.closest('.shclose');
  if (c) c.closest('.shw').classList.remove('on');
});
/* ── Round 24.3: FROM YOUR PHOTOS — the import-first matcher (Round
   14c) surfaced in daylight. Photos are read ON DEVICE (exif-lite):
   only coordinates are compared, the files never leave the phone.
   A cluster of photos matches the atlas free; signed-in, an uncovered
   spot earns one capped live 'nearby' lookup — the same machinery the
   planner uses. Matched rows reuse the sheet's own save path. ── */
const PH_LOOKUP_CAP = 10;
let phUrls = [];
/* ── ROUND 25: blob url → {file, time}, so USE YOUR PHOTO knows which
   photo a save came from. memShrink is the old planner's one true
   uploader: canvas re-encode ≤1600px JPEG — the camera's hidden
   metadata (GPS included) never leaves the phone. ── */
const phFiles = new Map();
let PHUP_SEQ = 0;
const PHUP = {};
function memShrink(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const s = Math.min(1, 1600 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * s));
      c.height = Math.max(1, Math.round(img.naturalHeight * s));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => (b ? res(b) : rej(new Error('encode failed'))), 'image/jpeg', 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('unreadable image')); };
    img.src = url;
  });
}
/* which photo does this save belong to? the row's own thumb, the
   question card above the group, or the loose row above an inline search */
function phPhotoSrcFor(el) {
  const row = el.closest('.svrow');
  const own = row && row.querySelector('.phth');
  if (own) return own.src;
  const grp = el.closest('.phgrp');
  if (grp && grp.previousElementSibling) {
    const im = grp.previousElementSibling.querySelector && grp.previousElementSibling.querySelector('.phth');
    if (im) return im.src;
  }
  const tr = el.closest('.phtr');
  if (tr) {
    let n = tr.previousElementSibling;          /* the inline form */
    n = n && n.previousElementSibling;          /* the photo's row */
    const im = n && n.querySelector && n.querySelector('.phth');
    if (im) return im.src;
  }
  return null;
}
let PH = [];        /* per-cluster registry for the pickers */
let phBudget = 0;   /* live lookups left in this batch */
const phKm = (la1, ln1, la2, ln2) => {
  const R = 6371, dLa = (la2 - la1) * Math.PI / 180, dLn = (ln2 - ln1) * Math.PI / 180;
  const a = Math.sin(dLa / 2) ** 2 +
    Math.cos(la1 * Math.PI / 180) * Math.cos(la2 * Math.PI / 180) * Math.sin(dLn / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
const phM = (km) => km < 1 ? Math.max(10, Math.round(km * 1000 / 10) * 10) + ' M' : km.toFixed(1) + ' KM';
/* 24.9: when the photos were taken — jogs the memory next to the map */
const PH_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const phWhen = (c) => {
  const ts = c.photos.map((p) => p.time).filter((t) => typeof t === 'number');
  if (!ts.length) return '';
  const d = new Date(Math.min.apply(null, ts));
  return d.getUTCDate() + ' ' + PH_MONTHS[d.getUTCMonth()] +
    (d.getUTCFullYear() !== new Date().getFullYear() ? ' ' + d.getUTCFullYear() : '');
};
const phN = (c) => c.photos.length + (c.adopted ? c.adopted.length : 0);
const phByTime = (c) => c.adopted && c.adopted.length
  ? ' · ' + c.adopted.length + ' JOINED BY TIME' : '';
function phRow(p, i, kind, thumb, sub, extra) {
  const already = kind === 'c' && (SAVE_USER
    ? (CTX && CTX.savedSet.has(String(p.id)))
    : anonMap().has(String(p.id)));
  /* 24.11: an already-saved option stays TAPPABLE — in a WHERE WAS
     THIS? question it is an answer, not a dead end */
  return '<div class="svrow">' + (thumb ? '<img class="phth" alt="" src="' + esc(thumb) + '">' : '') +
    '<span class="n">' + esc(p.name) + '<span>' + esc(sub) + (extra || '') + '</span></span>' +
    '<button type="button" class="sv1' + (already ? ' done' : '') + '" data-k="' + kind + '" data-i="' + i + '">' +
    (already ? 'On your list ✓' : '⚑ Save') + '</button></div>';
}
/* a question card: the photo + WHERE WAS THIS? — the options follow */
function phCard(k, n, subline) {
  return '<div class="svrow"><img class="phth" alt="" src="' + esc(PH[k].thumb) + '">' +
    '<span class="n">Where was this?<span>' + esc((n + ' PHOTO' + (n === 1 ? '' : 'S') + ' · ' + subline).toUpperCase()) + '</span></span></div>';
}
/* atlas options for cluster k (skip hides the already-shown pick);
   signed gets the live door, anonymous gets the honest sign-in line */
function phOptions(k, skip) {
  const r = PH[k];
  let h = '';
  r.alts.forEach((x, idx) => {
    if (idx === skip) return;
    const i = svCurated.push(x.p) - 1;
    h += phRow(x.p, i, 'c', '',
      (phM(x.d) + ' AWAY · ' + [x.p.category, String(x.p.area || '').split('/')[0].trim()].filter(Boolean).join(' · ')).toUpperCase());
  });
  if (SAVE_USER) {
    h += '<p class="svnote"><button type="button" class="svauth phask" data-c="' + k + '">' +
      (h ? 'NONE OF THESE' : 'NOT SURE') + ' — ASK WHAT’S HERE LIVE</button></p>';
  } else {
    h += '<p class="svnote"><button type="button" class="svauth phsign">NOT THERE? SIGN IN AND ASK LIVE</button></p>';
  }
  /* 24.7: options visibly belong to their photo — one indented group */
  return '<div class="phgrp">' + h + '</div>';
}
/* 24.7: the chain never dead-ends — after google's guesses, the honest
   last door is the search box */
const PH_TYPE_DOOR = '<p class="svnote">NONE OF THESE? <button type="button" class="svauth phtype">TYPE ITS NAME INSTEAD</button>.</p>';
/* google candidates for cluster k as option rows — never auto-picked */
function phGRows(k, cands) {
  let h = '';
  cands.slice(0, 4).forEach((cand) => {
    const gi = svGoogle.push(cand) - 1;
    const d = (typeof cand.lat === 'number' && typeof cand.lng === 'number')
      ? phM(phKm(PH[k].cluster.lat, PH[k].cluster.lng, cand.lat, cand.lng)) + ' AWAY'
      : 'FOUND LIVE';
    h += phRow(cand, gi, 'g', '',
      (d + ' · ' + String(cand.area || 'not in the atlas yet').split('/')[0].trim()).toUpperCase());
  });
  return h;
}
async function phNearby(k) {
  const r = await fetch(cfg.url + '/functions/v1/places-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey },
    body: JSON.stringify({ action: 'nearby', lat: PH[k].cluster.lat, lng: PH[k].cluster.lng })
  });
  const d = r.ok ? await r.json() : null;
  return (d && d.candidates) || [];
}
async function phAsk(k, btn) {
  if (phBudget <= 0) {
    btn.outerHTML = '<span>LOOKUPS SPENT FOR THIS BATCH — PICK THE PHOTOS AGAIN FOR MORE.</span>';
    return;
  }
  phBudget--;
  btn.disabled = true;
  btn.textContent = '⟳ ASKING WHAT’S HERE…';
  let cands = [];
  try { cands = await phNearby(k); } catch (_) {}
  track('save_photos_ask', { found: cands.length });
  const p = btn.closest('p');
  if (cands.length) { p.insertAdjacentHTML('beforebegin', phGRows(k, cands)); p.outerHTML = PH_TYPE_DOOR; }
  else btn.outerHTML = '<span>NOTHING KNOWN HERE — NOT EVEN GOOGLE HAS A NAME FOR THIS SPOT. </span>' +
    '<button type="button" class="svauth phtype">TYPE ITS NAME INSTEAD</button>';
}
async function phFlow(files) {
  if (!files.length) return;
  try { $('svWays').hidden = true; } catch (_) {}
  phUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (_) {} });
  phUrls = [];
  phFiles.clear();
  $('svRows').innerHTML = '';
  $('svSt').textContent = 'READING ' + files.length + ' PHOTO' + (files.length === 1 ? '' : 'S') +
    ' — ON YOUR PHONE, NOTHING UPLOADS…';
  const metas = [];
  for (let i = 0; i < files.length; i++) {
    const m = await exifMeta(files[i]);
    metas.push({ i, lat: m.lat, lng: m.lng, time: m.time });
  }
  const { data: pool } = await sb.from('curated_places')
    .select('id, name, area, category, verified, lat, lng')
    .not('lat', 'is', null).limit(1000);
  const { clusters, loose: loose0 } = clusterPhotos(metas);
  /* ── 24.9 (Guy's call): time adopts the GPS-less. A photo with no
     GPS taken within 45 min of a located photo almost surely belongs
     with it — it joins that cluster's count, honestly labeled, and
     the user still rules the row. The rest stay in the no-GPS card. ── */
  const ADOPT_MS = 45 * 60e3;
  const loose = [];
  loose0.forEach((m) => {
    if (typeof m.time !== 'number') { loose.push(m); return; }
    let best = null, bd = Infinity;
    clusters.forEach((c) => {
      c.photos.forEach((p) => {
        if (typeof p.time !== 'number') return;
        const d = Math.abs(p.time - m.time);
        if (d < bd) { bd = d; best = c; }
      });
    });
    if (best && bd <= ADOPT_MS) (best.adopted = best.adopted || []).push(m);
    else loose.push(m);
  });
  svCurated = []; svGoogle = [];
  PH = []; phBudget = PH_LOOKUP_CAP;
  const thumbOf = (c) => {
    const u = URL.createObjectURL(files[c.photos[0].i]);
    phUrls.push(u);
    phFiles.set(u, { file: files[c.photos[0].i], time: c.photos[0].time });
    return u;
  };
  const ph = (n) => n + ' PHOTO' + (n === 1 ? '' : 'S');

  /* ── the check-in grammar (Guy, 29 Nov): GPS names an AREA, not an
     answer. A cluster saves itself a question only when it is truly
     unambiguous — within 100 m of ONE atlas place with nothing else
     inside 250 m, and even then a NOT IT? door stays on the row.
     Everything else asks WHERE WAS THIS? with the nearby options,
     and the user rules — exactly like the check-in. ── */
  let html = '';
  let nSure = 0, nAsks = 0;
  const asks = [];
  clusters.forEach((c) => {
    const alts = (pool || [])
      .map((p) => ({ p, d: phKm(c.lat, c.lng, p.lat, p.lng) }))
      .filter((x) => x.d <= 0.6)
      .sort((a, b) => a.d - b.d).slice(0, 4);
    const k = PH.push({ cluster: c, alts, thumb: thumbOf(c) }) - 1;
    const w = phWhen(c);
    const sure = alts.length && alts[0].d <= 0.1 && (alts.length === 1 || alts[1].d > 0.25);
    if (sure) {
      nSure++;
      const i = svCurated.push(alts[0].p) - 1;
      html += phRow(alts[0].p, i, 'c', PH[k].thumb,
        (ph(phN(c)) + (w ? ' · ' + w : '') + ' · ' + phM(alts[0].d) + ' AWAY' + phByTime(c)).toUpperCase(),
        '<span class="phx"> · <button type="button" class="svauth phalt" data-c="' + k + '">NOT IT?</button></span>');
    } else if (alts.length) {
      nAsks++;
      html += phCard(k, phN(c), (w ? w + ' · ' : '') + alts.length + ' PLACES NEARBY — PICK YOURS' + phByTime(c)) + phOptions(k, -1);
    } else asks.push(k);
  });

  /* clusters with nothing in the atlas: the live question, up front */
  const askNow = SAVE_USER ? asks.slice(0, phBudget) : [];
  const over = SAVE_USER ? asks.slice(phBudget) : [];
  phBudget -= askNow.length;
  askNow.forEach((k) => {
    const c = PH[k].cluster, w = phWhen(c);
    html += '<div class="svrow" id="phlk-' + k + '"><img class="phth" alt="" src="' + esc(PH[k].thumb) + '">' +
      '<span class="n">⟳ Asking what’s here…<span>' + esc((ph(phN(c)) + (w ? ' · ' + w : '') + ' · NOT IN THE ATLAS YET').toUpperCase()) + '</span></span></div>';
  });
  const notes = [];
  if (!SAVE_USER && asks.length) {
    notes.push(asks.length + ' SPOT' + (asks.length === 1 ? '' : 'S') +
      ' NOT IN THE ATLAS — <button type="button" class="svauth" id="phAuth">SIGN IN</button> AND THEY’RE LOOKED UP LIVE. (PICK THE PHOTOS AGAIN AFTER — THEY NEVER LEFT YOUR PHONE.)');
  }
  if (over.length) notes.push(over.length + ' MORE UNCOVERED SPOT' + (over.length === 1 ? '' : 'S') + ' — LOOKUPS STOP AT ' + PH_LOOKUP_CAP + ' PER BATCH; SAVE THESE, THEN PICK THE REST AGAIN.');
  /* Round 24.6 (Guy's test): a photo without GPS gets a CARD, not a
     footnote — what we did, why it found nothing, and the way forward */
  if (loose.length) {
    /* 24.11 (Guy's call): ONE photo, ONE door — each GPS-less photo
       gets its own row and its own Type-it, so the answer always
       belongs to a photo you can see */
    html += '<p class="svnote">' + esc('NO GPS IN ' + (loose.length === 1 ? 'THIS FILE' : 'THESE ' + loose.length + ' FILES') +
      ' — SCREENSHOTS, WHATSAPP PHOTOS, AND SHOTS TAKEN RIGHT HERE WITH THE CAMERA BUTTON ALL ARRIVE WITHOUT IT. NAME ' +
      (loose.length === 1 ? 'IT' : 'EACH ONE') + ':') + '</p>';
    loose.forEach((meta, li) => {
      const u = URL.createObjectURL(files[meta.i]);
      phUrls.push(u);
      phFiles.set(u, { file: files[meta.i], time: meta.time });
      const w = phWhen({ photos: [meta] });
      /* Round 32 (Guy's camera test): a photo taken moments ago through
         the camera button NEVER carries GPS — the phone only geotags
         album shots. But the photographer is still standing there, so
         the honest door is the phone's live location, feeding the same
         options grammar. Older GPS-less photos keep the type door. */
      const fresh = files[meta.i].lastModified && (Date.now() - files[meta.i].lastModified) < 3 * 3600e3;
      html += '<div class="svrow"><img class="phth" alt="" src="' + esc(u) + '">' +
        '<span class="n">Photo ' + (li + 1) + (w ? ' · ' + esc(w) : '') +
        '<span>' + (fresh
          ? 'JUST TAKEN — CAMERA SHOTS CARRY NO LOCATION. STILL THERE?'
          : 'NO GPS IN THE FILE — TYPE WHERE IT WAS') + '</span></span>' +
        (fresh
          ? '<button type="button" class="sv1 phloc">◉ I’m here</button>'
          : '<button type="button" class="sv1 phtype">Type it</button>') + '</div>';
    });
  }
  /* 24.8: the whole photo session lives in ONE node — searches and
     sheet reopens move it, never destroy it. 24.12: it ends on YOUR
     word — the Done door clears the batch */
  $('svRows').innerHTML = '<div id="phSession">' + html + notes.map((t) => '<p class="svnote">' + t + '</p>').join('') +
    '<button type="button" class="svwdoor phdone">✓ Done with these photos<span>CLEARS THE LIST — EVERYTHING YOU SAVED IS ON THE SHELF</span></button></div>';
  const pa = $('phAuth');
  if (pa) pa.onclick = () => { $('saveSh').classList.remove('on'); openAuth('save-photos'); };
  const parts = [];
  if (nSure) parts.push(nSure + ' MATCHED');
  if (nAsks + askNow.length) parts.push((nAsks + askNow.length) + ' TO PICK');
  if (loose.length) parts.push(loose.length + ' WITHOUT LOCATION');
  const interactive = nSure + nAsks + askNow.length;
  $('svSt').textContent = interactive
    ? files.length + ' PHOTO' + (files.length === 1 ? '' : 'S') + ' → ' + parts.join(' · ') + '. YOU RULE EVERY ROW.'
    : loose.length
      ? 'WE LOOKED — NO GPS IN ' + (loose.length === files.length
          ? (files.length === 1 ? 'THAT PHOTO' : 'THOSE PHOTOS')
          : loose.length + ' OF THOSE') + '.'
      : (asks.length ? '' : 'NO PLACES FOUND IN THESE — TRY ONES TAKEN OUT AND ABOUT.');
  track('save_photos', { n: files.length, matched: nSure, picks: nAsks, lookups: askNow.length, loose: loose.length, anon: !SAVE_USER });

  if (askNow.length) {
    /* two workers, same cadence as the planner's import — results come
       back as OPTIONS, never as an auto-pick */
    const lq = askNow.slice();
    const worker = async () => {
      while (lq.length) {
        const k = lq.shift();
        let cands = [];
        try { cands = await phNearby(k); } catch (_) {}
        const el = $('phlk-' + k);
        if (!el) continue;
        const w = phWhen(PH[k].cluster);
        if (cands.length) {
          el.outerHTML = phCard(k, phN(PH[k].cluster), (w ? w + ' · ' : '') + 'GOOGLE SEES THESE HERE — PICK YOURS') +
            '<div class="phgrp">' + phGRows(k, cands) + PH_TYPE_DOOR + '</div>';
        } else {
          el.querySelector('.n').innerHTML = 'Nothing known here<span>' +
            esc((ph(phN(PH[k].cluster)) + ' · NOT EVEN GOOGLE HAS A NAME FOR THIS SPOT').toUpperCase()) + '</span>';
        }
      }
    };
    await Promise.all([worker(), worker()]);
  }
}
$('svwPhotos').addEventListener('click', () => { track('save_photos_open'); $('svPhIn').click(); });
/* 25.1: the YOU-tab camera-roll door opens the picker HERE — the last
   door that still jumped worlds for something this world already does */
$('yPhotos').addEventListener('click', () => {
  openSave('you-camera-roll');
  track('save_photos_open', { via: 'you-door' });
  $('svPhIn').click();
});
$('svPhIn').addEventListener('change', () => {
  const fs = Array.from($('svPhIn').files || []);
  $('svPhIn').value = '';
  phFlow(fs).catch(() => { $('svSt').textContent = 'SOMETHING TRIPPED READING THOSE — TRY AGAIN.'; });
});
/* the pickers: NOT IT? unfolds the other nearby options; the live door
   asks google; the anonymous line opens the sign-in sheet */
$('svRows').addEventListener('click', async (e) => {
  const alt = e.target.closest('.phalt');
  if (alt) {
    const k = +alt.getAttribute('data-c');
    alt.closest('.svrow').insertAdjacentHTML('afterend', phOptions(k, 0));
    (alt.closest('.phx') || alt).remove();
    track('save_photos_alt');
    return;
  }
  const ask = e.target.closest('.phask');
  if (ask) { phAsk(+ask.getAttribute('data-c'), ask); return; }
  /* ── Round 32: ◉ I'M HERE on a just-taken photo — the phone's live
     location stands in for the GPS the camera button never writes.
     Same grammar: options with distances, you rule, type door last —
     and the photo stays attached, so USE YOUR PHOTO follows the save. */
  const lc = e.target.closest('.phloc');
  if (lc) {
    const row = lc.closest('.svrow');
    lc.disabled = true;
    lc.textContent = '⟳';
    let pos = null;
    try {
      pos = await new Promise((res, rej) =>
        navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true, timeout: 12000, maximumAge: 120000 }));
    } catch (_) {}
    if (!pos) {
      lc.disabled = false;
      lc.textContent = '◉ I’m here';
      row.insertAdjacentHTML('afterend',
        '<p class="svnote">COULDN’T GET A LOCATION — ALLOW IT IN YOUR BROWSER, OR <button type="button" class="svauth phtype">TYPE ITS NAME</button>.</p>');
      track('save_photo_loc', { found: -1 });
      return;
    }
    const lat = pos.coords.latitude, lng = pos.coords.longitude;
    /* a synthetic cluster so the group machinery (distances, rows)
       speaks the same language */
    const k = PH.push({ cluster: { lat, lng, photos: [] }, thumb: '' }) - 1;
    let h = '', n = 0;
    const names = [];
    try {
      const { data: pool } = await sb.from('curated_places')
        .select('id, name, area, category, verified, lat, lng')
        .not('lat', 'is', null).limit(1000);
      (pool || []).map((p) => ({ p, d: phKm(lat, lng, p.lat, p.lng) }))
        .filter((x) => x.d <= 0.6).sort((a, b) => a.d - b.d).slice(0, 5)
        .forEach((x) => {
          const ci = svCurated.push(x.p) - 1;
          names.push(x.p.name.toLowerCase());
          n++;
          h += phRow(x.p, ci, 'c', '',
            (phM(x.d) + ' AWAY · ' + [x.p.category, String(x.p.area || '').split('/')[0].trim()].filter(Boolean).join(' · ')).toUpperCase());
        });
    } catch (_) {}
    if (SAVE_USER) {
      try {
        const cands = (await phNearby(k)).filter((c) => names.indexOf(String(c.name).toLowerCase()) < 0);
        n += Math.min(cands.length, 4);
        h += phGRows(k, cands);
      } catch (_) {}
    } else if (!n) {
      h += '<p class="svnote"><button type="button" class="svauth phsign">NOT THERE? SIGN IN AND ASK LIVE</button></p>';
    }
    track('save_photo_loc', { found: n, anon: !SAVE_USER });
    row.insertAdjacentHTML('afterend', '<div class="phgrp">' +
      (n ? h : h + '<p class="svnote">NOTHING KNOWN RIGHT HERE.</p>') + PH_TYPE_DOOR + '</div>');
    lc.remove();
    return;
  }
  const sg = e.target.closest('.phsign');
  if (sg) { $('saveSh').classList.remove('on'); openAuth('save-photos'); return; }
  /* 24.12: WRONG ONE? UNDO — the save is taken back and the options
     return exactly as they were */
  const un = e.target.closest('.phundo');
  if (un) {
    const grp = un.closest('.phgrp');
    const u = (grp && grp._undo) || {};
    const p = u.kind === 'c' ? svCurated[u.i] : svGoogle[u.i];
    if (!grp || !p) return;
    un.disabled = true;
    un.textContent = 'UNDOING…';
    let failed = false;
    if (SAVE_USER) {
      const { error } = await sb.from('places').delete()
        .eq('user_id', SAVE_USER.id).eq('curated_place_id', p.id);
      failed = !!error;
    } else {
      anonToggle({ id: p.id, name: p.name, area: p.area, category: p.category });
    }
    if (failed) { un.disabled = false; un.textContent = '⚠ COULDN’T UNDO — TRY AGAIN'; return; }
    /* R25: a photo put on during this pick comes off with it */
    if (SAVE_USER && grp._ck) {
      try { await sb.from('checkins').delete().eq('id', grp._ck.id); } catch (_) {}
      try { await sb.storage.from('memories').remove([grp._ck.path]); } catch (_) {}
      grp._ck = null;
    }
    grp.innerHTML = grp._snap || '';
    track('save_photos_undo');
    if (SAVE_USER) bootSigned(SAVE_USER).catch(() => {});
    else bootAnon();
    return;
  }
  /* ── R25: USE YOUR PHOTO — a photo-dated check-in + the one true
     upload (shrink strips all metadata). The gift pages already
     prefer own photos; the shelf learns it on the reboot. ── */
  const up = e.target.closest('.phup');
  if (up) {
    const job = PHUP[+up.getAttribute('data-u')];
    if (!job || !SAVE_USER) return;
    up.disabled = true;
    up.textContent = '⟳ PUTTING IT ON…';
    try {
      const iso = typeof job.time === 'number' ? new Date(job.time).toISOString() : new Date().toISOString();
      const { data: ck, error } = await sb.from('checkins').insert({
        user_id: SAVE_USER.id, place_id: job.place.id, place_name: job.place.name, created_at: iso
      }).select('id').single();
      if (error) throw error;
      const path = SAVE_USER.id + '/' + ck.id + '.jpg';
      const blob = await memShrink(job.file);
      const u2 = await sb.storage.from('memories').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (u2.error) throw u2.error;
      const { error: e2 } = await sb.from('checkins').update({ photo_path: path }).eq('id', ck.id);
      if (e2) throw e2;
      const grp2 = up.closest('.phgrp');
      if (grp2) grp2._ck = { id: ck.id, path };
      up.outerHTML = '<span>✓ YOUR PHOTO IS ON IT — SHELF, COVERS AND GIFTS.</span>';
      track('save_photo_used');
      bootSigned(SAVE_USER).catch(() => {});
    } catch (_) {
      up.disabled = false;
      up.textContent = '⚠ DIDN’T STICK — TRY AGAIN';
    }
    return;
  }
  /* 24.12: the explicit finish — the batch clears, the shelf keeps */
  const dn = e.target.closest('.phdone');
  if (dn) {
    phUrls.forEach((x) => { try { URL.revokeObjectURL(x); } catch (_) {} });
    phUrls = []; PH = [];
    phFiles.clear();
    const ps = $('phSession');
    if (ps) ps.remove();
    $('svSt').textContent = 'ALL DONE — EVERYTHING YOU SAVED IS ON TOP OF YOUR SHELF.';
    try { $('svWays').hidden = false; $('svwSetup').hidden = true; } catch (_) {}
    try { document.querySelector('#saveSh .sh').scrollTop = 0; } catch (_) {}
    track('save_photos_done');
    return;
  }
  /* 24.8 (Guy's test): TYPE IT stays IN PLACE — an inline search opens
     right where the photo is, and the rest of the session survives */
  const tp = e.target.closest('.phtype');
  if (tp) {
    const anchor = tp.closest('p') || tp.closest('.svrow');
    anchor.insertAdjacentHTML('afterend',
      '<form class="svform phtf"><input class="svin" type="search" placeholder="name of the place…" autocomplete="off">' +
      '<button type="submit" class="svgo">Find</button></form><div class="phtr"></div>');
    const f = anchor.nextElementSibling;
    if (tp.closest('p')) anchor.remove(); else tp.remove();
    const inp = f.querySelector('input');
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      phTypeSearch(inp.value, f.nextElementSibling);
    });
    try { inp.focus(); } catch (_) {}
    track('save_photos_type');
  }
});
/* the scoped search: results land inside the photo's own group — the
   same ladder as the sheet (atlas first, live text search signed-in) */
async function phTypeSearch(q, host) {
  q = String(q || '').trim();
  if (!q || !host) return;
  host.innerHTML = '<p class="svnote">LOOKING…</p>';
  const { data: hits } = await sb.from('curated_places')
    .select('id, name, area, category, verified')
    .ilike('name', '%' + q.replace(/[%_]/g, '') + '%').limit(4);
  let h = (hits || []).map((p) => {
    const i = svCurated.push(p) - 1;
    return phRow(p, i, 'c', '',
      ([p.category, String(p.area || '').split('/')[0].trim()].filter(Boolean).join(' · ') + (p.verified ? ' · ✓ VERIFIED' : '')).toUpperCase());
  }).join('');
  if (SAVE_USER && (hits || []).length < 3) {
    try {
      const r = await fetch(cfg.url + '/functions/v1/places-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey },
        body: JSON.stringify({ action: 'search', query: q })
      });
      const g = r.ok ? await r.json() : null;
      ((g && g.candidates) || []).filter((c) =>
        !(hits || []).some((p) => p.name.toLowerCase() === String(c.name).toLowerCase())).slice(0, 3)
        .forEach((c) => {
          const gi = svGoogle.push(c) - 1;
          h += phRow(c, gi, 'g', '', String(c.area || 'found live · not in the atlas yet').toUpperCase());
        });
    } catch (_) {}
  }
  if (!h) {
    h = SAVE_USER
      ? '<p class="svnote">NOTHING MATCHED — TRY FEWER WORDS.</p>'
      : '<p class="svnote">NOT IN OUR ATLAS YET — <button type="button" class="svauth phsign">SIGN IN</button> AND IT SEARCHES ANYWHERE ON EARTH.</p>';
  }
  host.innerHTML = h;
  track('save_photos_typed', { found: h.indexOf('svrow') !== -1 });
}

/* ── Round 31: CHECK IN — the third verb on the sheet. The grammar is
   the law from the photo flow: GPS names an AREA, never an answer —
   options within walking range with distances, you rule, the type door
   last. Picking one saves it AND stamps ✓ been-to now (signed). ── */
function ckRow(p, i, kind, sub) {
  const already = kind === 'c' && (SAVE_USER
    ? (CTX && CTX.savedSet.has(String(p.id)))
    : anonMap().has(String(p.id)));
  /* an already-saved row still checks in (the stamp is the value) —
     only an anonymous shelf, which can't stamp, gets a dead button */
  return '<div class="svrow"><span class="n">' + esc(p.name) + '<span>' + sub + '</span></span>' +
    '<button type="button" class="sv1' + (already ? ' done' : '') + '" data-ck="1" data-k="' + kind + '" data-i="' + i + '"' +
    (already && !SAVE_USER ? ' disabled' : '') + '>' +
    (already ? 'On your shelf ✓' : '◉ I’m here') + '</button></div>';
}
async function ckStamp(place) {
  if (!SAVE_USER || !place) return false;
  try {
    const { error } = await sb.from('checkins').insert({
      user_id: SAVE_USER.id, place_id: place.id, place_name: place.name
    });
    if (error) throw error;
    track('place_checkin', { via: 'save-sheet' });
    bootSigned(SAVE_USER).catch(() => {});
    return true;
  } catch (_) { return false; }
}
let CK_BUSY = false;
async function ckFlow() {
  if (CK_BUSY) return;
  if (!('geolocation' in navigator)) {
    $('svSt').textContent = 'NO LOCATION ON THIS DEVICE — TYPE THE NAME INSTEAD.';
    return;
  }
  CK_BUSY = true;
  try { $('svWays').hidden = true; } catch (_) {}
  /* a check-in never destroys a photo session (the 24.8 law) */
  const ps = $('phSession');
  const rePhoto = () => {
    if (!ps) return;
    $('svRows').insertAdjacentHTML('beforeend', '<p class="svnote">— YOUR PHOTOS, STILL HERE —</p>');
    $('svRows').appendChild(ps);
  };
  $('svRows').innerHTML = '';
  $('svSt').textContent = 'FINDING WHERE YOU ARE…';
  let pos = null;
  try {
    pos = await new Promise((res, rej) =>
      navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true, timeout: 12000, maximumAge: 120000 }));
  } catch (_) {}
  if (!pos) {
    $('svSt').textContent = 'COULDN’T GET A LOCATION — ALLOW IT IN YOUR BROWSER, OR TYPE THE NAME.';
    try { $('svWays').hidden = false; } catch (_) {}
    rePhoto();
    CK_BUSY = false;
    track('save_checkin', { found: -1 });
    return;
  }
  const lat = pos.coords.latitude, lng = pos.coords.longitude;
  let html = '', n = 0;
  const names = [];
  try {
    const { data: pool } = await sb.from('curated_places')
      .select('id, name, area, category, verified, lat, lng')
      .not('lat', 'is', null).limit(1000);
    (pool || []).map((p) => ({ p, d: phKm(lat, lng, p.lat, p.lng) }))
      .filter((x) => x.d <= 0.6).sort((a, b) => a.d - b.d).slice(0, 5)
      .forEach((x) => {
        const ci = svCurated.push(x.p) - 1;
        names.push(x.p.name.toLowerCase());
        n++;
        html += ckRow(x.p, ci, 'c',
          (phM(x.d) + ' AWAY · ' + [x.p.category, String(x.p.area || '').split('/')[0].trim()].filter(Boolean).join(' · ')).toUpperCase());
      });
  } catch (_) {}
  if (SAVE_USER) {
    try {
      const r = await fetch(cfg.url + '/functions/v1/places-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey },
        body: JSON.stringify({ action: 'nearby', lat, lng })
      });
      const d = r.ok ? await r.json() : null;
      ((d && d.candidates) || []).filter((c) => names.indexOf(String(c.name).toLowerCase()) < 0).slice(0, 5)
        .forEach((c) => {
          const gi = svGoogle.push(c) - 1;
          n++;
          const dd = (typeof c.lat === 'number' && typeof c.lng === 'number')
            ? phM(phKm(lat, lng, c.lat, c.lng)) + ' AWAY' : 'FOUND LIVE';
          html += ckRow(c, gi, 'g', (dd + ' · ' + String(c.area || 'not in the atlas yet').split('/')[0].trim()).toUpperCase());
        });
    } catch (_) {}
  }
  track('save_checkin', { found: n, anon: !SAVE_USER });
  if (!n) {
    $('svSt').textContent = SAVE_USER
      ? 'NOTHING KNOWN RIGHT HERE — TYPE THE NAME AND IT SAVES ANYWAY.'
      : 'NOTHING FROM OUR ATLAS RIGHT HERE — SIGN IN TO ASK LIVE, OR TYPE THE NAME.';
  } else {
    $('svSt').textContent = 'YOU’RE AROUND HERE — WHICH ONE IS IT?';
  }
  $('svRows').innerHTML = html + PH_TYPE_DOOR;
  rePhoto();
  CK_BUSY = false;
}
$('svwCheckin').addEventListener('click', () => ckFlow());

/* Round 24: the share-sheet door teaches itself once — only the lines
   that apply to this device are shown */
$('svwShare').addEventListener('click', () => {
  const s = $('svwSetup');
  s.hidden = !s.hidden;
  if (!s.hidden) track('save_share_setup_open');
});
if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) $('svwAndroid').hidden = true;
else if (/Android/i.test(navigator.userAgent)) $('svwIos').hidden = true;
/* Round 30: the fab moved to the top of the screen — same door */
$('actSave').addEventListener('click', () => openSave('top'));
/* Round 23: the new-collection tile and the empty-state line both open
   the save sheet — the loop starts with a save, never a world-jump */
$('shelfGrid').addEventListener('click', (e) => {
  if (e.target.closest('#newTile')) openSave('new-tile');
});
$('invSave').addEventListener('click', () => openSave('empty'));
$('saveSh').addEventListener('click', (e) => { if (e.target === $('saveSh')) $('saveSh').classList.remove('on'); });
$('svForm').addEventListener('submit', (e) => { e.preventDefault(); svSearch($('svIn').value); });
/* 24.12: fold a photo group down to one chosen row */
function phFold(grp, row) {
  let top = row;
  while (top.parentElement && top.parentElement !== grp) top = top.parentElement;
  Array.from(grp.children).forEach((el) => { if (el !== top) el.remove(); });
  if (top !== row) Array.from(top.children).forEach((el) => { if (el !== row) el.remove(); });
}
$('svRows').addEventListener('click', async (e) => {
  const b = e.target.closest('.sv1');
  if (!b || b.disabled || b.classList.contains('phtype') || b.classList.contains('phloc')) return;
  const row = b.closest('.svrow');
  const grp = b.closest('.phgrp');
  /* 24.11: tapping an already-saved option ANSWERS the question — the
     group folds to the chosen row; outside a group it just says so */
  if (b.classList.contains('done')) {
    /* Round 31: a check-in on an already-saved place still stamps —
       the save existed, the ✓ been-to is the new fact */
    if (b.getAttribute('data-ck') && SAVE_USER) {
      b.disabled = true;
      b.textContent = '⟳';
      const kk = b.getAttribute('data-k'), ii = +b.getAttribute('data-i');
      const okk = await ckStamp(kk === 'c' ? svCurated[ii] : svGoogle[ii]);
      b.textContent = okk ? '✓ Checked in' : 'On your shelf ✓';
      if (!okk) b.disabled = false;
      $('svSt').textContent = okk
        ? '✓ CHECKED IN — IT WAS ALREADY SAVED; NOW IT’S STAMPED BEEN-TO.'
        : 'THE STAMP DIDN’T STICK — TRY AGAIN.';
      return;
    }
    track('save_photos_already', { grouped: !!grp });
    if (grp) {
      phFold(grp, row);
      grp.insertAdjacentHTML('beforeend',
        '<p class="svnote">✓ THAT’S THE ONE — ALREADY ON YOUR SHELF, NOTHING NEW TO SAVE.</p>');
    } else {
      $('svSt').textContent = 'ALREADY ON YOUR SHELF.';
    }
    return;
  }
  /* 24.12 (Guy's test): a save inside a photo group REACTS — the
     question folds to the pick, with the way back built in.
     R25: and when the save CAME from your photo, one more door —
     USE YOUR PHOTO puts it on the place (shelf, covers, gifts). */
  const snap = grp ? grp.innerHTML : null;
  const kind = b.getAttribute('data-k'), idx = +b.getAttribute('data-i');
  const src = phPhotoSrcFor(b);
  const ok = await svSave(b, kind, idx);
  if (!ok) return;
  const place = kind === 'c' ? svCurated[idx] : svGoogle[idx];
  /* Round 31: a check-in pick saves AND stamps been-to, and says so */
  if (b.getAttribute('data-ck')) {
    if (SAVE_USER) {
      const st = await ckStamp(place);
      b.textContent = st ? '✓ Checked in' : 'On your list ✓';
      $('svSt').textContent = st
        ? '✓ CHECKED IN — SAVED AND STAMPED BEEN-TO, ON TOP OF YOUR SHELF.'
        : 'SAVED — THE BEEN-TO STAMP DIDN’T STICK, BUT THE PLACE IS KEPT.';
    }
    return;
  }
  let upBtn = '';
  if (SAVE_USER && src && phFiles.has(src) && place) {
    const j = phFiles.get(src);
    PHUP[++PHUP_SEQ] = { file: j.file, time: j.time, place };
    upBtn = ' <button type="button" class="svauth phup" data-u="' + PHUP_SEQ + '">✦ USE YOUR PHOTO</button> ·';
  }
  if (grp) {
    grp._snap = snap;
    grp._undo = { kind, i: idx };
    phFold(grp, row);
    grp.insertAdjacentHTML('beforeend',
      '<p class="svnote">✓ SAVED — ON TOP OF YOUR SHELF.' + upBtn + ' <button type="button" class="svauth phundo">WRONG ONE? UNDO</button></p>');
  } else if (upBtn) {
    /* a confident row saves outside any group — the offer still lands */
    row.insertAdjacentHTML('afterend', '<p class="svnote">✓ SAVED.' + upBtn.replace(/ ·$/, '') + '</p>');
  }
});

/* ── THE SIGN-IN SHEET (Round 18): the threshold stays in daylight.
   Same auth contract as the old app (Google OAuth, or signInWithOtp +
   verifyOtp with the 6-digit code — no redirect needed for email). On
   success a clean reload of /app/ boots signed, and claimAnon carries
   every place kept in this browser into the account. ── */
let AU_EMAIL = null;
function openAuth(src) {
  $('auSt').textContent = '';
  $('authSh').classList.add('on');
  track('signin_open', { via: src || 'shelf' });
}
$('authSh').addEventListener('click', (e) => { if (e.target === $('authSh')) $('authSh').classList.remove('on'); });
$('snBtn').addEventListener('click', () => openAuth('card'));
$('ySign').addEventListener('click', (e) => { e.preventDefault(); openAuth('passport'); });
$('auGoogle').addEventListener('click', async () => {
  $('auSt').textContent = 'Opening Google…';
  try { localStorage.setItem('pv_signin_via', 'shelf:' + Date.now()); } catch (_) {}
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: location.origin + '/app/' }
  });
  if (error) $('auSt').textContent = '⚠ Google didn’t open — try again, or use the email code.';
});
$('auForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('auEmail').value.trim();
  if (!email) return;
  AU_EMAIL = email;
  $('auSt').textContent = 'Sending…';
  const { error } = await sb.auth.signInWithOtp({
    email, options: { emailRedirectTo: location.origin + '/app/' }
  });
  if (error) { $('auSt').textContent = '⚠ ' + error.message; return; }
  track('signin_sent', {});
  $('auCodeForm').hidden = false;
  $('auSt').textContent = '✓ Code sent — check your email. The link in it works too.';
  setTimeout(() => { try { $('auCode').focus(); } catch (_) {} }, 60);
});
$('auCodeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const token = $('auCode').value.trim();
  if (!token || !AU_EMAIL) return;
  $('auSt').textContent = 'Signing you in…';
  const { error } = await sb.auth.verifyOtp({ email: AU_EMAIL, token, type: 'email' });
  if (error) { $('auSt').textContent = '⚠ That code didn’t match. Codes last 60 minutes — send a fresh one?'; return; }
  track('signin_ok', { method: 'email' });
  $('auSt').textContent = '✓ You’re in — bringing your places over…';
  setTimeout(() => location.replace('/app/'), 700);
});

/* ── THE COLLECTION VIEW (Round 17.4): a cover opens in place.
   Your places of one destination, grouped by area with their marks,
   the collection's own gift door on top. Hash-routed (#c/<slug>) so
   back works and a save re-boot keeps the open view. ── */
const SHELF_SECTIONS = ['actbar', 'week', 'cur', 'shelfGrid', 'signin', 'recSec'];
/* ── R50 (Guy killed the card): Add to Home Screen is a MOMENT, not
   furniture — the app's own bottom sheet, once per session at arrival
   on a signed shelf, never inside the installed app. "Later" snoozes a
   week; adding (or Android's install event) retires it for good. ── */
let A2HS_EV = null;
let A2HS_SHOWN = false;
const IS_IOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const IN_APP = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ||
  window.navigator.standalone === true;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); A2HS_EV = e; });
window.addEventListener('appinstalled', () => {
  try { localStorage.setItem('pv_a2hs_done', '1'); } catch (_) {}
  $('a2Sh').classList.remove('on');
});
function a2hsEligible() {
  try {
    if (localStorage.getItem('pv_a2hs_done')) return false;
    const snooze = +localStorage.getItem('pv_a2hs_snooze') || 0;
    if (Date.now() - snooze < 7 * 864e5) return false;
  } catch (_) {}
  return true;
}
function maybeA2HS() {
  if (A2HS_SHOWN || !CTX || IN_APP) return;
  if (!(IS_IOS || A2HS_EV)) return;
  if (!a2hsEligible()) return;
  A2HS_SHOWN = true;
  setTimeout(() => {
    $('a2Sh').classList.add('on');
    track('a2hs_shown', { ios: IS_IOS });
  }, 900);
}
$('a2Go').addEventListener('click', async () => {
  track('a2hs_tap', { ios: IS_IOS });
  if (A2HS_EV) {
    const ev = A2HS_EV;
    A2HS_EV = null;
    ev.prompt();
    try {
      const r = await ev.userChoice;
      if (r && r.outcome === 'accepted') {
        try { localStorage.setItem('pv_a2hs_done', '1'); } catch (_) {}
      }
    } catch (_) {}
    $('a2Sh').classList.remove('on');
    return;
  }
  if (IS_IOS) {
    const st = $('a2Steps');
    if (st.hidden) {
      st.hidden = false;
      $('a2Go').textContent = '✓ Got it';
    } else {
      try { localStorage.setItem('pv_a2hs_done', '1'); } catch (_) {}
      $('a2Sh').classList.remove('on');
    }
  }
});
$('a2Later').addEventListener('click', () => {
  try { localStorage.setItem('pv_a2hs_snooze', String(Date.now())); } catch (_) {}
  $('a2Sh').classList.remove('on');
  track('a2hs_dismiss', {});
});
function showShelf() {
  $('collView').hidden = true;
  SHELF_SECTIONS.forEach((id) => {
    const el = $(id);
    if (el && el.dataset.was !== '1') return; /* only restore what we hid */
    if (el) { el.hidden = false; delete el.dataset.was; }
  });
}
let CV_SLUG = null;
let CV_FILTER = ''; /* R42: the collection view's active lens ('', 'pub', 'c:<cat>') */
/* ── Round 38 (Guy's audit): THE PLACE SHEET — the owner's room for one
   place. Every collection row opens it: photo, category · area · your
   mark, ⌖ Open in Maps, and ✎ your line — on EVERY place. The old row
   pen (R26) retired into it; a been-only place quietly gets its places
   row on the first note (that's also what lets its note ride with the
   gifts, shared-trip v19 semantics unchanged). ── */
const plDate = (iso) => {
  try {
    const d = new Date(iso);
    return (PH_MONTHS[d.getMonth()] || '') + ' ' + d.getDate();
  } catch (_) { return ''; }
};
function plNoteSubTx(rec) {
  return rec.notes
    ? '“' + rec.notes + '” — tap to change it'
    : 'Why you’d send someone here — it rides with every gift';
}
function openPlaceSheet(cpid, rid) {
  if (!CTX || !CTX.groups) return;
  let rec = null;
  CTX.groups.forEach((g) => g.items.forEach((r) => {
    if (rec) return;
    if (rid ? String(r.id) === String(rid)
            : (!r.id && String(r.curated_place_id) === String(cpid))) rec = r;
  }));
  if (!rec) return;
  const id = String(rec.curated_place_id);
  const c = CTX.cmap.get(id) || {};
  /* hero: your own photo leads, else the place's Google photo
     (display-time, same resolver as the rows), else category art */
  const img = $('plImg');
  img.removeAttribute('data-pn');
  const mu = MEM.get(id);
  if (mu) img.src = mu;
  else if (c.photo_name && GUR.has(c.photo_name)) img.src = GUR.get(c.photo_name);
  else {
    img.src = catSrc(rec.category);
    if (c.photo_name) { img.setAttribute('data-pn', c.photo_name); resolvePhotos([c.photo_name]).then(applyPhotos); }
  }
  $('plName').textContent = rec.name;
  const mark = CTX.stampSet.has(id)
    ? '✓ YOU’VE BEEN' + (CTX.ckLatest && CTX.ckLatest.get(id) ? ' · ' + plDate(CTX.ckLatest.get(id)) : '')
    : (CTX.worthSet.has(id) ? '♥ WORTH IT'
      : '⚑ SAVED' + (rec.created_at ? ' · ' + plDate(rec.created_at) : ''));
  $('plSub').textContent = [String(rec.category || '').toUpperCase(),
    String(rec.area || '').toUpperCase(), mark, c.verified ? '✓ VERIFIED' : null]
    .filter(Boolean).join(' · ');
  /* ── R41 (Guy: "I have no information on the place"): the curated
     layer, in the owner's room — why it's worth it, the facts, the
     good-to-knows. Same data the concierge runs on. ── */
  const facts = [];
  if (c.price_level) facts.push('$'.repeat(Math.max(1, Math.min(4, c.price_level))));
  if (Array.isArray(c.best_time) && c.best_time.length) facts.push(c.best_time.map((t) => String(t).toUpperCase()).join(' · '));
  if (c.book_ahead) facts.push('BOOK AHEAD');
  /* R42 (Guy): two lines first — MORE opens the rest. The why clamps,
     the facts stay, the good-to-knows wait behind one tap. */
  const knows = [c.tip, c.timing_note, c.price_note].filter(Boolean);
  let ih = '';
  if (c.why) ih += '<p class="plwhy">' + esc(c.why) + '</p>';
  if (facts.length) ih += '<p class="plfacts">' + esc(facts.join('   ·   ')) + '</p>';
  if (knows.length) {
    ih += '<div class="plmorew" hidden>' +
      knows.map((k) => '<p class="plknow">' + esc(k) + '</p>').join('') + '</div>';
  }
  if (knows.length || (c.why && c.why.length > 140)) {
    ih += '<button type="button" class="plmore">MORE ↓</button>';
  }
  const pi = $('plInfo');
  pi.innerHTML = ih;
  pi.classList.add('clamp');
  pi.hidden = !ih;
  const mb = pi.querySelector('.plmore');
  if (mb) mb.onclick = () => {
    pi.classList.remove('clamp');
    const w = pi.querySelector('.plmorew');
    if (w) w.hidden = false;
    mb.remove();
  };
  $('plMaps').href = 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent([rec.name, rec.area, c.destination].filter(Boolean).join(' '));
  $('plMaps').onclick = () => { try { track('place_maps', { dest: c.destination || null }); } catch (_) {} };
  /* ── R39: the public toggle — the owner's word, place by place.
     A rowless been-to gets its row the moment it goes public. ── */
  let pubBusy = false;
  const paintPub = () => {
    const on = CTX.pubSet.has(id);
    $('plPubTg').classList.toggle('on', on);
    $('plPubSub').textContent = on
      ? (c.destination ? 'In your ' + cap(String(c.destination).toLowerCase()) + ' link and your public page'
                       : 'In your links and your public page')
      : 'Only you see it';
  };
  paintPub();
  $('plPubBtn').onclick = async () => {
    if (pubBusy) return;
    pubBusy = true;
    const want = !CTX.pubSet.has(id);
    let err = null;
    if (rec.id) {
      const { error } = await sb.from('places').update({ pub: want }).eq('id', rec.id);
      err = error;
    } else if (want) {
      const ins = await sb.from('places').insert({
        user_id: CTX.user.id, curated_place_id: rec.curated_place_id,
        name: rec.name, area: rec.area || null, category: rec.category || null,
        pub: true, created_at: rec.created_at || undefined
      }).select('id').single();
      err = ins.error;
      if (!err) { rec.id = ins.data.id; rec.been_only = false; CTX.savedSet.add(id); }
    }
    pubBusy = false;
    if (err) { $('plPubSub').textContent = '⚠ Didn’t stick — tap again.'; return; }
    rec.pub = want;
    if (want) CTX.pubSet.add(id); else CTX.pubSet.delete(id);
    paintPub();
    track('place_pub', { on: want, dest: c.destination ? String(c.destination).toLowerCase() : null });
    if (CV_SLUG != null) renderCollection(CV_SLUG, true);
  };
  /* ── R46: graduation by intent. A HELD place (received, not lived, not
     adopted) hides the public toggle — it isn't yours to publish — and
     offers "Add to my places" instead. Adoption stamps adopted_at and
     sets pub true (an adopted place is your taste, like any own save);
     the giver's name stays on the row forever. ── */
  const adoptBtn = $('plAdoptBtn');
  const heldRow = !!(rec.via_token && !rec.adopted_at && !CTX.stampSet.has(id));
  $('plPubBtn').hidden = heldRow;
  adoptBtn.hidden = !heldRow;
  if (heldRow) {
    const destLbl = c.destination ? cap(String(c.destination).toLowerCase()) : 'places';
    $('plAdoptSub').textContent = 'Into your ' + destLbl + ' — ' + String(rec.via_name || 'your friend') + ' stays on the row';
    let adBusy = false;
    adoptBtn.onclick = async () => {
      if (adBusy) return;
      adBusy = true;
      const { error } = await sb.from('places')
        .update({ adopted_at: new Date().toISOString(), pub: true }).eq('id', rec.id);
      adBusy = false;
      if (error) { $('plAdoptSub').textContent = '⚠ Didn’t stick — tap again.'; return; }
      rec.adopted_at = new Date().toISOString();
      rec.pub = true;
      CTX.pubSet.add(id);
      CTX.savedSet.add(id);
      track('place_adopt', { dest: c.destination ? String(c.destination).toLowerCase() : null });
      $('plAdoptSub').textContent = '✓ In your ' + destLbl;
      /* R48: the sheet can open from the week lane too — find the held
         group by the row itself, not by the open view */
      const hg = [...CTX.groups.values()].find((x) => x.held && x.items.indexOf(rec) !== -1) || null;
      if (hg) hg.items = hg.items.filter((r) => r !== rec);
      graduateToDest(rec);
      paintHeldLanes();
      setTimeout(() => {
        if (hg && !hg.items.length) {
          CTX.groups.delete(hg.key);
          if (CV_SLUG === hg.key) {
            $('plSh').classList.remove('on');
            location.hash = '';
          }
        } else if (CV_SLUG != null) renderCollection(CV_SLUG, true);
      }, 700);
    };
  } else { adoptBtn.onclick = null; }
  const nw = $('plNoteW');
  nw.hidden = true;
  $('plNoteSub').textContent = plNoteSubTx(rec);
  $('plNoteBtn').onclick = () => {
    nw.hidden = !nw.hidden;
    if (!nw.hidden) { $('plNoteIn').value = rec.notes || ''; try { $('plNoteIn').focus(); } catch (_) {} }
  };
  $('plNoteForm').onsubmit = async (ev) => {
    ev.preventDefault();
    const val = $('plNoteIn').value.trim().slice(0, 140);
    const kb = $('plNoteForm').querySelector('.svgo');
    kb.disabled = true; kb.textContent = '…';
    let err = null;
    if (rec.id) {
      const { error } = await sb.from('places').update({ notes: val || null }).eq('id', rec.id);
      err = error;
    } else {
      /* the first touch of a been-only place makes its row — the note
         needs somewhere to live, and from here it counts as a keep */
      const ins = await sb.from('places').insert({
        user_id: CTX.user.id, curated_place_id: rec.curated_place_id,
        name: rec.name, area: rec.area || null, category: rec.category || null,
        notes: val || null
      }).select('id').single();
      err = ins.error;
      if (!err) { rec.id = ins.data.id; rec.been_only = false; CTX.savedSet.add(id); }
    }
    kb.disabled = false; kb.textContent = 'Keep';
    if (err) { kb.textContent = '⚠ retry'; return; }
    rec.notes = val || null;
    track('place_note', { len: val.length });
    $('plNoteSub').textContent = plNoteSubTx(rec);
    nw.hidden = true;
    if (CV_SLUG != null) renderCollection(CV_SLUG, true);
  };
  try { track('place_sheet', { dest: c.destination ? String(c.destination).toLowerCase() : null, been: CTX.stampSet.has(id) }); } catch (_) {}
  $('plSh').classList.add('on');
}
$('plSh').addEventListener('click', (e) => { if (e.target === $('plSh')) $('plSh').classList.remove('on'); });
$('cvAreas').addEventListener('click', (e) => {
  const rowEl = e.target.closest('.cvpl[data-cpid]');
  if (!rowEl) return;
  openPlaceSheet(rowEl.getAttribute('data-cpid'), rowEl.getAttribute('data-rid'));
});
function renderCollection(slug, keepScroll) {
  if (!CTX || !CTX.groups || !CTX.groups.has(slug)) { location.hash = ''; return; }
  if (CV_SLUG !== slug) CV_FILTER = ''; /* R42: a filter belongs to ITS collection */
  const g = CTX.groups.get(slug);
  SHELF_SECTIONS.forEach((id) => {
    const el = $(id);
    if (el && !el.hidden) { el.dataset.was = '1'; el.hidden = true; }
  });
  /* R46: a HELD collection speaks in the giver's name, never "Your" */
  $('cvName').textContent = g.held ? g.title : 'Your ' + g.title;
  $('cvGift').hidden = false;
  if (g.held) {
    /* R47: you can't gift what isn't yours — but you CAN pass the
       original on, the giver's name intact */
    $('cvGift').textContent = '⤳ Pass it on — ' + (g.giver || 'their') + '’s link';
    $('cvGift').onclick = async () => {
      const btn = $('cvGift');
      const url = location.origin + '/s/?t=' + encodeURIComponent(g.token) + '&f=1';
      const msg = 'Passing on ' + g.title + ' — ' + g.items.length +
        ' place' + (g.items.length === 1 ? '' : 's') + ' ' + (g.giver || 'they') + ' vouches for. ' + url;
      track('gift_forward', { t: g.token, from: 'shelf' });
      if (navigator.share) { try { await navigator.share({ text: msg }); } catch (_) {} return; }
      let ok = true;
      try { await navigator.clipboard.writeText(msg); } catch (_) { ok = false; }
      const was = btn.textContent;
      btn.textContent = ok ? '✓ Copied — paste it anywhere' : '⚠ Copy blocked — open the gift to share it';
      setTimeout(() => { btn.textContent = was; }, 2000);
    };
  } else {
    $('cvGift').textContent = '⤴ Gift it — one link';
    $('cvGift').onclick = () => openComposer(slug === '—' ? false : slug);
  }
  const been = g.items.filter((r) => CTX.stampSet.has(String(r.curated_place_id))).length;
  const pubN = g.items.filter((r) => CTX.pubSet.has(String(r.curated_place_id))).length;
  /* R28: been-to places ARE in the collection now — one honest count.
     R39: and the public/private split is always on the header. */
  $('cvCt').textContent = g.held
    ? g.items.length + ' PLACE' + (g.items.length === 1 ? '' : 'S') +
      ' · FROM ' + String(g.giver || 'A FRIEND').toUpperCase() + ' — NOT YOURS YET'
    : g.items.length + ' PLACE' + (g.items.length === 1 ? '' : 'S') +
      (been ? ' · ✓ BEEN TO ' + been : '') +
      ' · ⤴ ' + pubN + ' PUBLIC' +
      (g.items.length - pubN ? ' · ' + (g.items.length - pubN) + ' PRIVATE' : '');

  /* ── R39: the guide rail — the gift page's chips, now for the owner.
     Categories + a Public lens; a filter overrides the fold, All restores. */
  const rail = $('cvRail');
  const rTally = new Map();
  g.items.forEach((r) => {
    const c = String(r.category || '').trim().toLowerCase();
    if (c) rTally.set(c, (rTally.get(c) || 0) + 1);
  });
  const rCats = [...rTally.entries()].filter(([, cn]) => cn >= 2)
    .sort((a, b) => b[1] - a[1]).slice(0, 8);
  /* R42 (Guy): the bulk button FOLLOWS the filter — on Food it means
     "make all the food public", on the Public lens it rests. The active
     filter survives a repaint (a toggle or a bulk never loses your place). */
  const bulkScope = () => {
    if (g.held || CV_FILTER === 'pub') return { list: [], n: 0, cat: null }; /* R46: held places aren't yours to publish */
    const cat = CV_FILTER.indexOf('c:') === 0 ? CV_FILTER.slice(2) : null;
    const inSlice = g.items.filter((r) => !cat || String(r.category || '').toLowerCase() === cat);
    return { list: inSlice.filter((r) => !CTX.pubSet.has(String(r.curated_place_id))), n: inSlice.length, cat };
  };
  const paintBulk = () => {
    const ap = $('cvAllPub');
    if (!ap) return;
    const s = bulkScope();
    ap.hidden = !s.list.length;
    if (s.list.length) ap.textContent = '⤴ Make all ' + s.n + (s.cat ? ' ' + s.cat : '') + ' public';
  };
  const applyRows = (f) => {
    document.querySelectorAll('#cvAreas .cvpl[data-cpid]').forEach((row) => {
      row.hidden = !f ? row.hasAttribute('data-fold')
        : (f === 'pub' ? row.getAttribute('data-pub') !== '1'
          : row.getAttribute('data-cat') !== f.slice(2));
    });
    document.querySelectorAll('#cvAreas .cvmore:not(#cvAllPub)').forEach((m) => { m.hidden = !!f; });
    document.querySelectorAll('#cvAreas .cvarea').forEach((sec) => {
      sec.hidden = !sec.querySelector('.cvpl:not([hidden])');
    });
    paintBulk();
  };
  if (rCats.length >= 2 || g.items.length > 3) {
    /* R41 (Guy couldn't find it): the Public lens is a CONTROL, not a
       category — it stands right after All, never off-screen at the end
       of the scroll */
    rail.innerHTML = '<button type="button" class="gcat on" data-f="">All<i>' + g.items.length + '</i></button>' +
      (g.held ? '' : '<button type="button" class="gcat" data-f="pub">⤴ Public<i>' + pubN + '</i></button>') +
      rCats.map(([c, cn]) => '<button type="button" class="gcat" data-f="c:' + esc(c) + '">' +
        esc(c[0].toUpperCase() + c.slice(1)) + '<i>' + cn + '</i></button>').join('');
    rail.hidden = false;
    rail.onclick = (e) => {
      const b = e.target.closest('.gcat');
      if (!b) return;
      CV_FILTER = b.getAttribute('data-f') || '';
      rail.querySelectorAll('.gcat').forEach((x) => x.classList.toggle('on', x === b));
      applyRows(CV_FILTER);
      track('collection_filter', { dest: slug, f: CV_FILTER || 'all' });
    };
  } else { rail.hidden = true; rail.innerHTML = ''; rail.onclick = null; CV_FILTER = ''; }
  const covers = g.items
    .map((r) => {
      const id = String(r.curated_place_id);
      if (MEM.has(id)) return { u: MEM.get(id) };
      const c = CTX.cmap.get(id);
      return (c && c.photo_name) ? { n: c.photo_name } : null;
    })
    .filter(Boolean).sort((a, b) => (a.u ? 0 : 1) - (b.u ? 0 : 1)).slice(0, 3);
  $('cvStrip').innerHTML = covers.map((p) => p.u
    ? '<img alt="" src="' + esc(p.u) + '">'
    : '<img alt="" data-pn="' + esc(p.n) + '" src="' + esc(catSrc('explore')) + '">').join('');
  $('cvStrip').parentElement.style.display = covers.length ? '' : 'none';

  /* areas, biggest first; fold at 5 */
  const byArea = new Map();
  g.items.forEach((r) => {
    const a = String(r.area || '').trim() || 'Around';
    if (!byArea.has(a)) byArea.set(a, []);
    byArea.get(a).push(r);
  });
  $('cvAreas').innerHTML = [...byArea.entries()].sort((a, b) => b[1].length - a[1].length)
    .map(([area, items]) => {
      const ab = items.filter((r) => CTX.stampSet.has(String(r.curated_place_id))).length;
      return '<section class="cvarea"><h3>' + esc(area) + '</h3>' +
        '<p class="cc">' + items.length + ' PLACE' + (items.length === 1 ? '' : 'S') +
          (ab ? ' · ' + ab + ' VISITED' : '') + '</p>' +
        items.map((r, i) => {
          const id = String(r.curated_place_id);
          const c = CTX.cmap.get(id);
          const mk = CTX.stampSet.has(id) ? ['✓ BEEN', '']
            : (CTX.worthSet.has(id) ? ['♥ WORTH IT', ' w'] : ['⚑ SAVED', ' s']);
          const mu = MEM.get(id);
          const pn = (!mu && c && c.photo_name) ? ' data-pn="' + esc(c.photo_name) + '"' : '';
          const fold = items.length > 6 && i >= 5 ? ' hidden data-fold="1"' : '';
          const isPub = CTX.pubSet.has(id);
          /* Round 26: the sender's one-liner lives on the row — and the
             ✎ door writes it (it rides with every gift) */
          /* R28: a been-only row has no places row yet — no ✎ until saved */
          /* R38: every row is a DOOR to the place sheet.
             R39: the mark joins the sub line; the right side tells the
             world-facing truth — public or private. */
          return '<div class="cvpl"' + fold + ' data-cpid="' + esc(id) + '"' +
            ' data-cat="' + esc(String(r.category || '').toLowerCase()) + '"' +
            ' data-pub="' + (isPub ? '1' : '') + '"' +
            (r.id ? ' data-rid="' + esc(String(r.id)) + '"' : '') + '><img alt="" loading="lazy"' + pn +
            ' src="' + esc(mu || catSrc(r.category)) + '">' +
            '<span class="n">' + esc(r.name) +
              '<span>' + esc([String(r.category || '').toUpperCase(), mk[0],
                /* R45/46: a graduated place names its giver in YOUR view;
                   inside a held view the whole room is the giver's */
                (!g.held && r.via_token) ? 'FROM ' + String(r.via_name || 'A FRIEND').toUpperCase() : null
              ].filter(Boolean).join(' · ')) + '</span>' +
              (r.notes ? '<span class="cvq">“' + esc(r.notes) + '”</span>' : '') + '</span>' +
            (g.held ? '' : '<span class="pub ' + (isPub ? 'on' : 'off') + '">' + (isPub ? '⤴ PUBLIC' : 'PRIVATE') + '</span>') +
            '<span class="chev">›</span></div>';
        }).join('') +
        (items.length > 6
          ? '<button type="button" class="cvmore">Show ' + (items.length - 5) + ' more in ' + esc(area) + ' ↓</button>'
          : '') +
      '</section>';
    }).join('');
  /* R39: the one honest bulk move — Guy's "check everything for public".
     R41: it stands at the TOP, under the rail. R42: it follows the
     active lens — paintBulk owns its words and its visibility. */
  $('cvAreas').insertAdjacentHTML('afterbegin',
    '<button type="button" class="cvmore cvtop" id="cvAllPub" hidden>⤴ Make all public</button>');
  if (CV_FILTER) {
    const chip = rail.querySelector('.gcat[data-f="' + CV_FILTER + '"]');
    if (chip) rail.querySelectorAll('.gcat').forEach((x) => x.classList.toggle('on', x === chip));
    else CV_FILTER = '';
  }
  applyRows(CV_FILTER);
  $('collView').hidden = false;
  if (!keepScroll) window.scrollTo(0, 0); /* R39: a toggle repaint stays put */
  CV_SLUG = slug; /* R26: the note editor re-renders this collection */
  const names = [...document.querySelectorAll('#collView img[data-pn]')]
    .map((i) => i.getAttribute('data-pn'));
  if (names.length) resolvePhotos(names.slice(0, 16)).then(() => {
    applyPhotos();
    if (names.length > 16) resolvePhotos(names.slice(16, 32)).then(applyPhotos);
  });
  track('collection_view', { dest: slug });
}
$('cvAreas').addEventListener('click', async (e) => {
  const b = e.target.closest('.cvmore');
  if (!b) return;
  /* R39: make-all-public — rows get the flag, rowless been-tos get rows
     (dated by the visit, so "This week" stays honest) */
  if (b.id === 'cvAllPub') {
    if (!CTX || !CTX.groups || CV_SLUG == null || b.disabled) return;
    const g = CTX.groups.get(CV_SLUG);
    if (!g) return;
    b.disabled = true; b.textContent = 'Making them public…';
    /* R42: the bulk acts on the ACTIVE lens — all, or one category */
    const bCat = CV_FILTER.indexOf('c:') === 0 ? CV_FILTER.slice(2) : null;
    const scoped = g.items.filter((r) => !bCat || String(r.category || '').toLowerCase() === bCat);
    const updIds = [], insRecs = [];
    scoped.forEach((r) => {
      if (CTX.pubSet.has(String(r.curated_place_id))) return;
      if (r.id) updIds.push(r.id); else insRecs.push(r);
    });
    let err = null;
    if (updIds.length) {
      const { error } = await sb.from('places').update({ pub: true }).in('id', updIds);
      err = error;
    }
    if (!err && insRecs.length) {
      const ins = await sb.from('places').insert(insRecs.map((r) => ({
        user_id: CTX.user.id, curated_place_id: r.curated_place_id,
        name: r.name, area: r.area || null, category: r.category || null,
        pub: true, created_at: r.created_at || undefined
      }))).select('id, curated_place_id');
      err = ins.error;
      if (!err) (ins.data || []).forEach((row) => {
        const rec = insRecs.find((x) => String(x.curated_place_id) === String(row.curated_place_id));
        if (rec) { rec.id = row.id; rec.been_only = false; CTX.savedSet.add(String(row.curated_place_id)); }
      });
    }
    if (err) { b.disabled = false; b.textContent = '⚠ didn’t stick — tap to retry'; return; }
    scoped.forEach((r) => { r.pub = true; CTX.pubSet.add(String(r.curated_place_id)); });
    track('pub_all', { dest: CV_SLUG, n: scoped.length, cat: bCat });
    renderCollection(CV_SLUG, true);
    return;
  }
  b.parentElement.querySelectorAll('.cvpl[hidden]').forEach((el) => {
    el.hidden = false;
    el.removeAttribute('data-fold'); /* an expanded area stays expanded under All */
  });
  b.remove();
});
$('cvBack').addEventListener('click', () => { location.hash = ''; });
/* ── THE PASSPORT (Round 17.5): YOU without a scoreboard — the expert
   verdict kept C's header and dropped the opened/kept stats row. ── */
/* the anonymous list (17.10): everything kept in this browser, viewable —
   the testers' top finding was 50 kept places with no way to see them */
function renderAnonList() {
  const buf = anonList();
  if (!buf.length) { location.hash = ''; return; }
  SHELF_SECTIONS.forEach((id) => {
    const el = $(id);
    if (el && !el.hidden) { el.dataset.was = '1'; el.hidden = true; }
  });
  $('youView').hidden = true;
  $('cvName').textContent = 'Your places';
  $('cvGift').hidden = true; /* an anonymous list can't mint links */
  $('cvCt').textContent = buf.length + ' PLACE' + (buf.length === 1 ? '' : 'S') + ' · KEPT IN THIS BROWSER';
  $('cvStrip').parentElement.style.display = 'none';
  const byArea = new Map();
  buf.forEach((p) => {
    const a = String(p.area || '').trim() || 'Around';
    if (!byArea.has(a)) byArea.set(a, []);
    byArea.get(a).push(p);
  });
  $('cvAreas').innerHTML = [...byArea.entries()].sort((a, b) => b[1].length - a[1].length)
    .map(([area, items]) => {
      return '<section class="cvarea"><h3>' + esc(area) + '</h3>' +
        '<p class="cc">' + items.length + ' PLACE' + (items.length === 1 ? '' : 'S') + '</p>' +
        items.map((p, i) => {
          const fold = items.length > 6 && i >= 5 ? ' hidden' : '';
          const sub = [String(p.category || '').toUpperCase(),
            p.via ? 'FROM ' + String(p.via.name || 'A FRIEND').toUpperCase() : null]
            .filter(Boolean).join(' · ');
          return '<div class="cvpl"' + fold + '>' +
            (p.category && CAT_FILE[p.category]
              ? '<img alt="" loading="lazy" src="' + esc(catSrc(p.category)) + '">'
              : '<img alt="" src="' + esc(catSrc('explore')) + '">') +
            '<span class="n">' + esc(p.name) + '<span>' + esc(sub) + '</span></span>' +
            '<span class="mk s">⚑ KEPT</span></div>';
        }).join('') +
        (items.length > 6
          ? '<button type="button" class="cvmore">Show ' + (items.length - 5) + ' more in ' + esc(area) + ' ↓</button>'
          : '') +
      '</section>';
    }).join('');
  $('collView').hidden = false;
  window.scrollTo(0, 0);
  track('anon_list_view', { n: buf.length });
}
function renderYouAnon() {
  const n = anonList().length;
  SHELF_SECTIONS.forEach((id) => {
    const el = $(id);
    if (el && !el.hidden) { el.dataset.was = '1'; el.hidden = true; }
  });
  $('collView').hidden = true;
  $('yAva').textContent = '·';
  $('yName').textContent = 'You';
  $('yCt').textContent = n + ' PLACE' + (n === 1 ? '' : 'S') + ' KEPT IN THIS BROWSER';
  $('yLink').hidden = true;
  $('yPub').hidden = true;
  $('yOut').hidden = true;
  $('ySign').hidden = false;
  /* the trip doors lead to the classic world — signed territory */
  document.querySelectorAll('.ytrip').forEach((d) => { d.hidden = true; });
  $('youView').hidden = false;
  window.scrollTo(0, 0);
}
function renderYou() {
  if (!CTX || !CTX.me) { renderYouAnon(); return; }
  SHELF_SECTIONS.forEach((id) => {
    const el = $(id);
    if (el && !el.hidden) { el.dataset.was = '1'; el.hidden = true; }
  });
  $('collView').hidden = true;
  const me = CTX.me;
  $('ySign').hidden = true;
  document.querySelectorAll('.ytrip').forEach((d) => { d.hidden = false; });
  $('yAva').textContent = (me.firstName || me.email || '·')[0].toUpperCase();
  $('yName').textContent = me.firstName || 'You';
  $('yCt').textContent = me.nPlaces + ' PLACE' + (me.nPlaces === 1 ? '' : 'S') +
    ' · ' + me.nColl + ' COLLECTION' + (me.nColl === 1 ? '' : 'S');
  if (me.slug) {
    const url = 'prevoya.app/g/' + me.slug;
    const lk = $('yLink');
    lk.textContent = '⌲ ' + url + ' · COPY';
    lk.hidden = false;
    lk.onclick = () => {
      const done = () => { lk.textContent = '✓ COPIED'; setTimeout(() => { lk.textContent = '⌲ ' + url + ' · COPY'; }, 1400); };
      try { navigator.clipboard.writeText('https://' + url).then(done, done); } catch (_) { done(); }
    };
    const pub = $('yPub');
    pub.href = '/g/' + me.slug;
    pub.hidden = false;
  }
  const out = $('yOut');
  out.hidden = false;
  out.onclick = async () => {
    out.textContent = 'signing out…';
    try { await sb.auth.signOut(); } catch (_) {}
    location.hash = '';
    location.reload();
  };
  $('youView').hidden = false;
  window.scrollTo(0, 0);
}
$('yBack').addEventListener('click', () => { location.hash = ''; });
function applyHash() {
  const m = location.hash.match(/^#c\/(.+)/);
  if (m && CTX && CTX.groups) { $('youView').hidden = true; renderCollection(keyOf(m[1])); }
  else if (m && !CTX && decodeURIComponent(m[1]) === 'mine') { $('youView').hidden = true; renderAnonList(); }
  else if (location.hash === '#you') renderYou();
  else if (location.hash === '#signin') {
    /* the landing's Log in door: shelf first, the sheet on top — and a
       signed visitor is simply home already */
    $('youView').hidden = true;
    showShelf();
    if (!CTX) openAuth('landing');
    history.replaceState(null, '', location.pathname);
  }
  else { $('youView').hidden = true; showShelf(); }
  /* 25.1: the bottom bar tells the truth about where you are */
  try {
    const you = location.hash === '#you';
    $('tabShelf').classList.toggle('on', !you);
    $('tabYou').classList.toggle('on', you);
  } catch (_) {}
}
window.addEventListener('hashchange', applyHash);
/* 25.1: SHELF is a real tab — home from YOU or any collection */
$('tabShelf').addEventListener('click', () => {
  track('tab_shelf');
  if (location.hash) location.hash = '';
  else { $('youView').hidden = true; showShelf(); window.scrollTo(0, 0); }
});

/* ── THE STORY CARD (Round 17.7 · S3): a 9:16 card for one place,
   drawn on canvas in the daylight brand and handed to the OS share
   sheet. Photos: the place's real Google photo (display-time, credited
   on the card) with the category art as the honest floor. The card
   says "link in bio" — the collection link IS the loop's door. ── */
let ST_DEST = null, ST_PLACES = [], ST_CUR = -1, ST_BLOB = null;
function openStory(destSlug) {
  ST_DEST = destSlug;
  const g = CTX && CTX.groups && CTX.groups.get(destSlug || '—');
  if (!g) return;
  /* photo-first, been-first — the card wants a face */
  ST_PLACES = g.items.slice().map((r) => {
    const c = CTX.cmap.get(String(r.curated_place_id)) || {};
    return { id: String(r.curated_place_id), name: r.name, area: r.area,
      category: r.category, photo_name: c.photo_name || null,
      been: CTX.stampSet.has(String(r.curated_place_id)),
      worth: CTX.worthSet.has(String(r.curated_place_id)) };
  }).sort((a, b) => ((b.photo_name ? 2 : 0) + (b.been ? 1 : 0)) - ((a.photo_name ? 2 : 0) + (a.been ? 1 : 0)))
    .slice(0, 12);
  $('stH').textContent = 'A story card — your ' + (destSlug ? cap(destSlug) : 'places');
  $('stPick').innerHTML = ST_PLACES.map((p, i) =>
    '<button type="button" data-i="' + i + '"><img alt=""' +
      (p.photo_name ? ' data-pn="' + esc(p.photo_name) + '"' : '') +
      ' src="' + esc(catSrc(p.category)) + '"><span>' + esc(p.name) + '</span></button>').join('');
  $('stPrev').hidden = true;
  $('stShare').hidden = true;
  $('stCaption').hidden = true;
  $('stSt').textContent = 'PICK THE PLACE';
  $('storySh').classList.add('on');
  const names = ST_PLACES.map((p) => p.photo_name).filter(Boolean);
  if (names.length) resolvePhotos(names).then(applyPhotos);
}
function loadImg(src, cors) {
  return new Promise((res, rej) => {
    const im = new Image();
    if (cors) im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}
async function drawStory(p) {
  const W = 1080, H = 1920;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  try { await document.fonts.load('900 90px Nunito'); await document.fonts.load('500 34px "JetBrains Mono"'); } catch (_) {}
  /* the photo, cover-fit; category art is the same-origin floor */
  let img = null, credited = false;
  if (p.photo_name && GUR.has(p.photo_name)) {
    try { img = await loadImg(GUR.get(p.photo_name), true); credited = true; } catch (_) {}
  }
  if (!img) { try { img = await loadImg(catSrc(p.category), false); } catch (_) {} }
  x.fillStyle = '#faf6ee'; x.fillRect(0, 0, W, H);
  const PH = 1460;
  if (img) {
    const s = Math.max(W / img.width, PH / img.height);
    const dw = img.width * s, dh = img.height * s;
    x.drawImage(img, (W - dw) / 2, (PH - dh) / 2, dw, dh);
  }
  const gr = x.createLinearGradient(0, PH - 420, 0, PH);
  gr.addColorStop(0, 'rgba(10,10,8,0)'); gr.addColorStop(1, 'rgba(10,10,8,0.55)');
  x.fillStyle = gr; x.fillRect(0, PH - 420, W, 420);
  /* the paper band */
  x.fillStyle = '#faf6ee'; x.fillRect(0, PH, W, H - PH);
  /* the mark chip on the photo */
  const mk = p.been ? '✓ BEEN — A REAL VISIT' : (p.worth ? '♥ WORTH IT' : '⚑ SAVED');
  x.font = '500 30px "JetBrains Mono", monospace';
  const mw = x.measureText(mk).width + 56;
  x.fillStyle = 'rgba(13,122,94,0.92)';
  x.beginPath(); x.roundRect(64, PH - 112, mw, 64, 32); x.fill();
  x.fillStyle = '#fdfcf7'; x.textBaseline = 'middle';
  x.fillText(mk, 92, PH - 80);
  x.textBaseline = 'alphabetic';
  if (credited) {
    x.font = '500 22px "JetBrains Mono", monospace';
    x.fillStyle = 'rgba(253,252,247,0.8)';
    x.fillText('PHOTO · GOOGLE', 64, PH - 28);
  }
  /* the name, wrapped to two lines */
  x.fillStyle = '#23231e';
  x.font = '900 86px Nunito, sans-serif';
  const words = String(p.name).split(' ');
  let line = '', lines = [];
  words.forEach((w) => {
    const t = line ? line + ' ' + w : w;
    if (x.measureText(t).width > W - 128 && line) { lines.push(line); line = w; }
    else line = t;
  });
  lines.push(line);
  lines = lines.slice(0, 2);
  lines.forEach((l, i) => x.fillText(l, 64, PH + 92 + i * 100));
  const ny = PH + 92 + (lines.length - 1) * 100;
  x.font = '500 32px "JetBrains Mono", monospace';
  x.fillStyle = '#8a8676';
  x.fillText([p.category, p.area].filter(Boolean).join(' · ').toUpperCase(), 64, ny + 86);
  /* the footer: the loop's door */
  x.fillStyle = '#1c1c18';
  x.beginPath(); x.roundRect(64, H - 206, W - 128, 118, 59); x.fill();
  x.fillStyle = '#faf6ee';
  x.font = '800 42px Nunito, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('⚑ GET THE PLACE — LINK IN BIO', W / 2, H - 147);
  x.textAlign = 'left';
  x.textBaseline = 'alphabetic';
  /* the brand: dot + wordmark */
  x.fillStyle = '#0d7a5e';
  x.beginPath(); x.arc(78, H - 258, 12, 0, 7); x.fill();
  x.font = '800 34px Nunito, sans-serif';
  x.fillStyle = '#23231e';
  x.fillText('Prevoya', 102, H - 252);
  return new Promise((res) => cv.toBlob(res, 'image/png'));
}
$('gcStory').addEventListener('click', () => {
  $('giftSh').classList.remove('on');
  openStory(GC_DEST || (CTX.destList[0] && CTX.destList[0].slug) || null);
});
$('storySh').addEventListener('click', (e) => { if (e.target === $('storySh')) $('storySh').classList.remove('on'); });
$('stPick').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-i]');
  if (!b) return;
  ST_CUR = +b.getAttribute('data-i');
  [...$('stPick').children].forEach((el) => el.classList.toggle('on', el === b));
  const p = ST_PLACES[ST_CUR];
  $('stSt').textContent = 'DRAWING…';
  if (p.photo_name && !GUR.has(p.photo_name)) await resolvePhotos([p.photo_name]);
  let blob = null;
  try { blob = await drawStory(p); } catch (_) {}
  if (!blob) {
    /* a tainted or failed photo: redraw on the same-origin floor */
    try { const q = Object.assign({}, p, { photo_name: null }); blob = await drawStory(q); } catch (_) {}
  }
  if (!blob) { $('stSt').textContent = 'COULDN’T DRAW — TRY ANOTHER PLACE.'; return; }
  ST_BLOB = blob;
  $('stPrev').src = URL.createObjectURL(blob);
  $('stPrev').hidden = false;
  $('stShare').hidden = false;
  $('stCaption').hidden = false;
  $('stSt').textContent = '';
  track('story_card', { dest: ST_DEST || null });
});
$('stShare').addEventListener('click', async () => {
  if (!ST_BLOB) return;
  const p = ST_PLACES[ST_CUR] || {};
  const file = new File([ST_BLOB], 'prevoya-story.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (_) { /* the user closed it — that's an answer */ }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(ST_BLOB);
  a.download = 'prevoya-' + String(p.name || 'story').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png';
  a.click();
});
$('stCaption').addEventListener('click', () => {
  const p = ST_PLACES[ST_CUR] || {};
  const live = liveRowFor(ST_DEST, null);
  const cap1 = (p.been ? 'Been. Kept. ' : 'Kept. ') + p.name + ' — on my Prevoya ' +
    (ST_DEST ? cap(ST_DEST) : '') + ' list.' +
    (live ? ' Get all of them: ' + location.origin + '/s/?t=' + live.token : ' Link in bio ⚑');
  const b = $('stCaption');
  const done = () => { b.textContent = '✓ caption copied'; setTimeout(() => { b.textContent = 'copy a caption for the post'; }, 1400); };
  try { navigator.clipboard.writeText(cap1).then(done, done); } catch (_) { done(); }
});

/* ── boot ── */
(async function () {
  let booted = false;
  const go = (session) => {
    if (booted) return;
    booted = true;
    if (session && session.user) bootSigned(session.user).catch((e) => { console.warn('[Prevoya] shelf:', e); bootAnon(); });
    else bootAnon();
  };
  /* a magic-link landing carries tokens in the URL; the client picks them
     up asynchronously — listen first, then ask */
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'SIGNED_IN' && !booted) go(session);
  });
  const { data } = await sb.auth.getSession();
  if (data && data.session) go(data.session);
  else setTimeout(() => go(null), location.hash.indexOf('access_token') !== -1 ? 2500 : 400);
})();
