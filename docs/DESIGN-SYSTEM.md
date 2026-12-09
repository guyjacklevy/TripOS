# Prevoya Design System — the component library

*Last updated: 9 Dec 2026 (extracted from the live code at Round 50.1). This
file is the professional breakdown of every component in the product. It exists
for two jobs: (1) brand consistency — anything new is built from these parts,
never invented beside them; (2) agent self-service — a content, video or
tutorial agent can rebuild any screen pixel-faithfully from this file plus
`/styleguide/`, without screenshots or screen recordings from Guy.*

**Sources of truth, in order:** the shipped code → this file → anything else.
If this file and the code disagree, the code wins and this file gets fixed in
the same ship. Live rendered reference: **https://prevoya.app/styleguide/**
(renders every component below with the production CSS, fetched live from the
real pages — it cannot drift).

---

## 0 · Rules for any agent using this file

- **Never-fake.** Every number, count, screen and claim shown in content must
  be real. The components here let you *reconstruct* the UI (for motion
  graphics, tutorials, mockups-of-real-screens); they never license inventing
  states the product doesn't have.
- **Persona rule.** Never "Guy" on marketing surfaces. Sample data in demos is
  **Maya** (`prevoya.app/g/maya` is the real demo profile). Avatars show the
  first letter of the first name.
- **Copy voice.** Captions are MONO CAPS, short, honest ("NOT YOURS YET",
  "OPENS FREE · NO LOGIN"). Headings are sentence case, warm, person-to-person.
  The giver's own words always render in Caveat (the handwriting font) — and
  are always real words someone wrote, never invented.
- **Every tappable surface has a visible cue** (chevron, border, pill shape)
  **and instant feedback** (`:active` scale). If you animate a tap in a video,
  show the press-scale — that's how the product actually behaves.

---

## 1 · The two worlds

| World | Where | Feel |
|---|---|---|
| **DAYLIGHT** — the product | `/app/` (shelf), `/s/?t=…` gift page (kind=list), save/gift/place sheets | Warm paper, ink, deep green, one amber accent. Calm, personal, a gift in the hand. |
| **COSMIC** — landing + legacy | `/` landing, `/bali/…`, `/app/trip/` (old planner), `/s/` kind=trip passport | Near-black space, teal/purple glow, flight metaphors. Being pivoted away on marketing surfaces (docs/PIVOT.md). |

**All new product and content work speaks DAYLIGHT.** Cosmic appears only when
a surface that still wears it is shown as-is. On the gift page both coexist:
`body.day` flips the page into daylight; the cosmic shell beneath serves only
the legacy kind=trip passport.

---

## 2 · Brand assets — `shared/brand/`

| File | Use |
|---|---|
| `logo-mark.svg` | The planet mark (512×512). Nav, favicons. |
| `logo-wordmark.svg`, `wordmark-standalone.svg` | "Prevoya" wordmark. |
| `logo-lockup-h.svg` / `logo-lockup-v.svg` | Mark + wordmark lockups. |
| `logo-mono-teal.svg` | One-color teal variant (cosmic surfaces). |
| `favicon.svg`, `icon-192.png`, `icon-512.png` | Favicon + PWA icons (manifest: `app/manifest.json`). |
| `og-image.png` | Social share card. |

In daylight chrome the brand is usually just the word **Prevoya** preceded by a
12px green planet dot (`radial-gradient(circle at 35% 35%, #2fbf8f, #0d7a5e)`)
— see Top bar below.

---

## 3 · Tokens

### 3.1 Daylight palette (the product)

Defined on `:root` in `app/index.html` and (as `--g*` under `body.day`) in
`s/index.html`. One palette, two prefixes:

| Token (app / gift) | Hex | Role |
|---|---|---|
| `--paper` / `--gp` | `#faf6ee` | Page background (warm paper) |
| `--ink` / `--gi` | `#23231e` | Primary text |
| `--dim` / `--gdim` | `#6b6a5f` | Secondary text |
| `--soft` / `--gsoft` | `#8a8676` | Tertiary text, mono captions |
| `--green` / `--ggreen` | `#0d7a5e` | THE brand accent: links, kept/done, marks |
| `--amber` / `--gamber` | `#b06c0a` | The one warning/attention accent: ♥ WORTH IT, claim button, focus outlines |
| `--line` / `--gline` | `#e4ddcf` | Borders, dividers |
| `--card` / `--gcard` | `#ffffff` | Card surfaces |

Supporting constants (used as literals in the code):

| Hex | Role |
|---|---|
| `#1c1c18` | Primary button black (near-black warm ink) |
| `#19513f` | Green-ink text on tinted green surfaces |
| `#e9f6ee` | Green tint background (notes, selected chips, ic-ck tile) |
| `#cfe8da` | Green tint border |
| `#2fbf8f` | Light green of the planet-dot gradient |
| `#ffe9c4 → #f0c06a` | Golden avatar gradient (`radial-gradient(circle at 32% 30%, …)`) |
| `#7a4e07` | Avatar initial color |
| `#f0c06a → #e2766a` | Gold-coral ring gradient (`linear-gradient(45deg,…)`) — profile ring, received badge |
| `#eee7d8`, `#efe9db`, `#f4efe4` | Photo placeholders / strip gaps / inset panels |
| `#fdfcf7` | Cream text over photos |
| `rgba(10,10,8,…)` | Photo shade gradients (story, cover tiles) |
| `#ffd98a` | Gold echo counts on dark cover tiles |
| `#3b6fb5` | Maps-blue icon tile (`.ic-gm`) |
| `rgba(40,30,10,…)` | ALL daylight shadows (warm brown, never pure black) |
| `rgba(35,35,30,.42)` | Sheet scrim |

### 3.2 Cosmic palette (landing/legacy) — `shared/tripos.css:3`

`--bg #0a0a14 · --surf #12121e · --teal #3dffd0 · --purple #a78bfa ·
--am #ffb454 · --cy #4cc9f0 · --rd #ff6b6b · --tx #e8e8f0 · --mut #7b7b9a ·
--dim #4a4a6a · --glass rgba(255,255,255,.055) · --line rgba(255,255,255,.08)`
plus per-area terrain colors (`--area-*`) and category colors (`--cat-*`) —
see tripos.css:20–48.

### 3.3 Typography

One Google Fonts request serves the whole daylight world:

```
https://fonts.googleapis.com/css2?family=Nunito:wght@700;800;900&family=JetBrains+Mono:wght@500&family=Caveat:wght@600&display=swap
```

| Face | Stack | Role |
|---|---|---|
| **Nunito** 700/800/900 | `'Nunito', system-ui, sans-serif` | Everything: body (700), labels/buttons (800), headings (900, `letter-spacing:-.01em`) |
| **JetBrains Mono** 500 | `'JetBrains Mono', monospace` | The caption voice: ALL-CAPS microcopy, counts, timestamps. Always small (.48–.66rem) with `letter-spacing:.04–.12em` |
| **Caveat** 600 | `'Caveat', cursive` | The giver's handwriting — personal notes only (gift note bubble, composer note input). Never UI chrome. |

Base: `line-height:1.5`. Headings 1.1–1.4rem · body .82–.95rem · mono captions
.5–.66rem. (Cosmic uses the system stack + `--mono`.)

### 3.4 Spacing, radius, shadow, motion

- **Spacing scale:** `12 tight · 16 caption · 24 component · 56 section`
  (declared in both style headers; margins stick to these four).
- **Column:** everything lives in a `max-width:430px` centered column
  (`.wrap`), side padding `max(20px, env(safe-area-inset-*))`.
- **Radius:** `999px` all pills/buttons/chips/toggles · `11–14px` rows &
  inputs · `14–16px` cards · `18px 18px 0 0` bottom sheets · `50%` avatars.
- **Shadows (warm, never gray):** card `0 4px 14px rgba(40,30,10,.08)` ·
  row `0 3px 10px rgba(40,30,10,.08)` · cover `0 5px 14px rgba(40,30,10,.1)` ·
  primary button `0 8px 22px rgba(40,30,10,.25)` · sheet `0 -14px 44px rgba(40,30,10,.3)` ·
  hero/story `0 18px 48px rgba(40,30,10,.22)`.
- **Motion:** press = `:active { transform: scale(.96–.985) }` (buttons .97,
  rows .985, flags .88); sheets slide `translateY(24px)→0` over
  `.25s cubic-bezier(.2,.9,.3,1)` with scrim fade `.25s ease-out`; story
  photos Ken-Burns `scale(1.04)→1` over `4.6s linear`; loading text pulses
  1.4s. `prefers-reduced-motion` disables the decorative ones.
- **Accessibility:** `:focus-visible { outline: 3px solid var(--amber);
  outline-offset: 2px }` on primary CTAs; tap targets ≥ 34px (flags) and
  ≥ 44–50px (buttons); `[hidden]{display:none!important}` always wins.

---

## 4 · The marks language

The product's one-glance vocabulary, used identically on gift rows, collection
rows and sheets (classes `.mk` / `.gf-mark`):

| Mark | Render | Color |
|---|---|---|
| `✓ BEEN` | mono caps | green (default `.mk`) |
| `♥ WORTH IT` | mono caps | amber (`.mk.w`) |
| `⚑ SAVED` | mono caps | soft gray (`.mk.s`) |

**The honesty rule is structural:** a receiver's kept places stay under the
giver's name ("<Giver>'s Bali — held for you", counts say "NOT YOURS YET")
until the receiver actually goes (check-in) or adopts by intent. No component
may present someone else's taste as lived.

---

## 5 · Component inventory

Each entry: anatomy (real markup), states, behavior, source. CSS lives inline
in `app/index.html` (app styles) and `s/index.html` (gift styles) unless a
tripos.css line is given. Rendering logic: `shared/shelf.js` (app),
`s/share.js` (gift).

### A · Chrome

**A1 · Top bar** — `.bar` (app) / `.dbar` (gift). Fixed, blurred paper
(`rgba(250,246,238,.84)` + `backdrop-filter:blur(10px)`), hairline bottom
border, brand word with the green planet dot (`::before`). The gift bar adds
the right-aligned dark pill CTA `.dcta` ("Start your own — free").
```html
<div class="bar">Prevoya</div>
```

**A2 · Bottom tab bar** — `.tabs` (app only). Fixed, blurred paper, top
hairline. Tabs are icon-over-label, mono-ish .62rem 800; active = `.on`
(ink), inactive = soft.
```html
<nav class="tabs">
  <button class="tb on"><i>▤</i>SHELF</button>
  <a href="/app/trip/#you"><i>☉</i>YOU</a>
</nav>
```

**A3 · The column** — `.wrap`: `max-width:430px`, top padding clears the bar
(+ safe-area), bottom padding clears tabs/keep-bar.

**A4 · Loading state** — `.load` / `.pulse-note`: centered mono caps pulsing
("OPENING YOUR SHELF…", "opening the gift…"). Never a spinner.

### B · Buttons

**B1 · Primary pill (dark)** — the one main action per screen. Near-black
`#1c1c18` on paper text, radius 999, min-height 42–50, weight 800, warm
shadow. Classes: `.g-keep` (keep bar), `.gift`, `.mid` (sheets), `.g-save1`,
`.svgo`, `.dcta`, `.signin button`.
```html
<button class="g-keep">Keep all 43 — free</button>
```
States: `:active` scale .97 · `.done` turns green `#0d7a5e` · keep-bar
variant `.claim` turns **amber** (`--gamber`, ink text) = the claim/Google
door. Focus-visible = amber outline.

**B2 · Outline pill** — secondary action beside a primary. Transparent,
`1.5px solid var(--line)`, ink text. Classes: `.mid2`, `.g-maps`.

**B3 · Mono outline pill (green)** — tertiary/utility, speaks caption voice:
JetBrains Mono caps, green text, `1.5px solid rgba(13,122,94,.4)` or
`var(--green)`, radius 999. Classes: `.plink` (your link), `.gsmore`/`.plmore`
(MORE — R49: a real button, not a whisper), `.lnk .cp` (COPY), `.sv1`,
`.hb-live-ci`, `.gift-door-go`.
```html
<button class="gsmore">MORE</button>
```

**B4 · Dashed door** — "there's more here": full-width, `1.5px dashed
var(--line)`, dim text. Classes: `.g-more` ("All 43 places"), `.cvmore`,
`.hb-browse`, `.gc.new` (the + tile).

**B5 · Action tiles** — `.actbar` > `.abtn`: the two verbs on top of the
shelf. Equal halves, radius 16, bold title + mono subline; `.em` = filled
green (SAVE). 
```html
<div class="actbar">
  <button class="abtn em"><b>⚑ Save a place</b><span>PASTE · PHOTOS · TYPE IT</span></button>
  <button class="abtn"><b>⤴ Share</b><span>ONE LINK, PERSON TO PERSON</span></button>
</div>
```

**B6 · Pass-on block** — `.g-fwd` / `.heldfwd`: full-width white card-button,
`⤳` glyph, forwards the ORIGINAL gift (giver's name intact).
```html
<button class="g-fwd">⤳ Know someone going? Pass this gift on</button>
```

**B7 · Quiet text buttons** — underlined mono caps, soft: `.a2later`
("LATER — I KNOW THE WAY BACK"), `.yout` (sign out), `.grevoke` (revoke link);
inline green text links `.invb`/`.svauth`.

### C · Chips

**C1 · Category chip** — `.gcat` (+count `<i>`): white pill, 1.5px line
border, 800 text; `.on` = green border, `#e9f6ee` tint, `#19513f` text. Lives
in the sticky rails `.gcats` (gift) / `.cvrail` (collection) — horizontal
scroll, no scrollbar, paper gradient under.
```html
<div class="gcats">
  <button class="gcat on">All <i>43</i></button>
  <button class="gcat">Food <i>18</i></button>
</div>
```

**C2 · Scope chips** — composer: `.chip` (block, title+sentence) and `.dchip`
(small pill), same `.on` tint treatment.

### D · Rows, cards, lanes

**D1 · Place row** — THE core molecule. Photo-left row: 46–52px rounded thumb
(2px white border + tiny shadow), name 800 + mono subline, mark right.
Variants: `.g-pl` (gift page: + per-row keep flag `.gkp` + chevron),
`.cvpl` (collection: + chevron; owner view swaps mark for `.pub` badge or
`.tgl` toggle), `.gf-row`, `.svrow` (save results), `.wsave` (week lane,
40px thumb + `.ago`).
```html
<div class="g-pl" data-pid="…">
  <img src="…">
  <div class="n">Uluwatu Temple <span class="s">ULUWATU · TEMPLE</span>
    <span class="gq">"go at sunrise, skip the queue"</span></div>
  <span class="mk">✓ BEEN</span>
  <button class="gkp" data-kp="…">⚑</button>
  <span class="chev">›</span>
</div>
```
The sender's one-liner `.gq`/`.cvq` renders italic 600 — their voice on the
row. Keep flag `.gkp`: 34px circle, line border; `.on` = filled green, white
⚑; press scale .88.

**D2 · Menu row** — `.svmenu` > `.svitem`: the Apple-quiet grouped list used
everywhere (save sheet doors, place sheet, YOU doors). Icon tile `.svic`
(34px, radius 9, white glyph on `.ic-ck` green / `.ic-ph` amber / `.ic-gm`
maps-blue / `.ic-tp` gray) + title/sentence `.svtl` + chevron `.svchev` (or a
toggle).
```html
<div class="svmenu">
  <button class="svitem"><i class="svic ic-ck">◉</i>
    <span class="svtl"><b>Check in</b><span>You're there now — GPS finds it</span></span>
    <span class="svchev">›</span></button>
</div>
```

**D3 · Week card** — `.week`: white card, "This week" + mono count, `.wsave`
rows (each a door to the place sheet), empty-state invite `.inv`. Momentum
rule: pure saves only, hides for signed users with an empty week (shelf.js).

**D4 · Current-collection card** — `.coll`: photo `.strip` (3 squares) over
body: name + `OPEN ›` + date, mono meta line, action row = `.gift` pill +
`.echo` (mono counts pill: "12 OPENED · 7 TOOK").

**D5 · Shelf cover tile** — `.grid` (2-col) > `.gc`: square photo tile,
bottom shade, name + mono count; `.gec` gold echo line; received collections
carry the gold-coral ring badge `.rgb`; `.gc.new` = dashed + tile.

**D6 · Held lane** — `.lane` (button variant R49): the "Given to you" row.
Gold-coral ring `.rg` with giver initial, "<Giver>'s Bali", mono subline
("NOT YOURS YET · 12 PLACES"), chevron. Tapping unfolds `.heldx` **in place**
(left-indent border): counts line, `.gcat` filter chips, `.cvarea` groups of
`.cvpl` rows, `.heldfwd` pass-on at bottom. Section header: `.sec` h2 +
amber mono `.cc` caption. (Rendered by `paintHeldLanes()`/`heldXHTML()` in
shelf.js.)

**D7 · Ask band** — `.ask`: green-tint full-width band (trip band "On a trip
now"), green-ink text + chevron.

**D8 · Link row** — `#linkRows` > `.lnk`: grouped card of minted links —
name + green mono URL, echo counts `.e`, COPY pill `.cp`.

### E · Sheets (the overlay pattern)

**E1 · Bottom sheet** — `.shw` (scrim `rgba(35,35,30,.42)`, fade) > `.sh`
(white, radius 18 top, slide-up, `max-height:86dvh`, scrolls). Anatomy, in
order: `.grab` handle · sticky `.shtop` > `.shclose` ✕ (40px circle, rides
the scroll — the way out is always visible) · `h3` title · `.s` one gray
sentence · content · `.mid` primary pill. Gift page twin: `.g-sheetw`/`.g-sheet`.
```html
<div class="shw on"><div class="sh">
  <div class="grab"></div>
  <div class="shtop"><button class="shclose">✕</button></div>
  <h3>Save a place</h3>
  <p class="s">One gray sentence, speaking not shouting.</p>
  …
  <button class="mid">Primary action</button>
</div></div>
```
Instances: links `#linksSh`, place `#plSh`, save `#saveSh`, gift composer
`#giftSh`, A2HS `#a2Sh`, sign-in, gift-page place sheet.

**E2 · Place sheet** — `#plSh`: photo `.plimg` (150px) · name · mono `.plsub`
· curated info block `.plinfo` (see E4) · `.svmenu` doors (Maps / public
toggle `.tgl` / **Add to my places** `#plAdoptBtn` on held places / your line
`.svitem` + `.svform`).

**E3 · A2HS sheet** — `#a2Sh` (R50): "📲 Put Prevoya on your Home Screen",
`.a2steps` iOS guide panel (inset `#f4efe4`), `.mid` "Add it now", `.a2later`.
Fires once per session at the signed arrival moment.

**E4 · Curated info block** — `.plinfo` / `.gsinfo`: bordered paper panel:
why-line 600 (`.plwhy`/`.w`), green mono facts line (`.plfacts`/`.f` — "₹ ·
BEST AT SUNRISE"), know-more text (`.plknow`/`.k`). `.clamp` shows 2 lines;
`.gsmore`/`.plmore` MORE pill opens the rest.

### F · The gift page (receiver ceremony)

**F1 · Gift header** — `.g-from`: 52px golden avatar `.g-ava` (giver initial)
+ `h1` "Maya's Bali" + mono `.g-when` "OPENS FREE · NO LOGIN".

**F2 · The note** — `.g-note`: the signature component. Green-tint speech
bubble (radius `16 16 16 4`), giver's words in **Caveat** 1.35rem `#19513f`.
```html
<div class="g-note"><p>the ones with my photos — don't skip those</p></div>
```

**F3 · Photo story** — `.g-story`: 4/5.2 tappable story card. Frames `.fr`
crossfade + Ken-Burns; top row = small avatar + giver line + mono counter;
progress `.g-ticks`; bottom caption = place name + area + floating green mark
pill `.g-mk`; vertical hint "TAP FOR THE NEXT ONE →".

**F4 · Contents card** — `.g-toc`: "What's inside", dotted-leader rows
(`.dots`) to green mono counts — area chapters as a menu.

**F5 · Chapters** — `.g-chap`: area h2 + mono `.cc` count, then `.g-pl` rows
(D1). Pull-quote variant `.gshq`: green-tint left-border block for a longer
sender line.

**F6 · Keep bar** — `#gKeepbar`: fixed blurred-paper bottom bar. THE
state machine (R50, `paintBar()` in s/share.js — no latch, never dead-ends):

| State | Renders |
|---|---|
| nothing kept | mono reassurance `.g-fr` ("FREE · NO PASSWORD, EVER") + one dark keep pill, lens-aware ("Keep all 43 — free" / "Keep food · 18") |
| some kept | `.inner.two`: amber `✓ My 7 — Google` (`.claim`, direct claim) **beside** a dark keep pill for the rest |
| all kept | single amber "Make them yours — Google" |

Keeping flashes "✓ Kept" then repaints after 900ms.

**F7 · Colophon** — `.g-colo`: top hairline, `.g-fwd` pass-on (B6), credit
line, "…or start your own collection →".

**F8 · Gone state** — `#shGone`: brand voice, not an error: "this gift went
private" + explanation + primary CTA.

### G · Indicators & identity

- **Toggle** — `.tgl`: 42×25 iOS-style, green when `.on`, animated knob.
- **Pub badge** — `.pub.on` ("PUBLIC", green tint) / `.pub.off` ("PRIVATE").
- **Avatars** — golden radial circles with initial: `.ava` 46px (app),
  `.g-ava` 52px (gift), `.g-sava` 28px (story), white border + warm shadow.
- **Profile ring** — `.yring`: 86px gold-coral gradient ring, initial inside.
  Mini version `.rgb`/`.rg` badges received collections.
- **Echo counts** — `.echo`, `.lnk .e`, `.gc .gec`: mono counts, numbers
  green/gold — "OPENED · PLAYED · TOOK", **counts never names**.
- **Live dot** — `.hb-live-dot`: 8px teal glow dot (on-trip only).

### H · Cosmic world (landing/legacy) — reference only

`shared/tripos.css`: `.cosmos` starfield backdrop (:69) · planet orbs
(:1637) · glass cards `--glass`/`--line` (:1794) · flight bar (:97) ·
boarding pass (:2633) · departures board (:2872) · the `/s/` kind=trip
passport (:3403+). New work does not extend this world; the landing rebuild
(PIVOT.md) will replace it with daylight.

---

## 6 · The laws (apply to every component, old and new)

1. **430px column, safe-areas respected** — fixed bars pad with
   `env(safe-area-inset-*)`.
2. **Every tappable: visible cue + instant press feedback**, then a
   processing state, then a done state. The user never guesses.
3. **`[hidden]` always wins** — no display rule may override it.
4. **Sheets never outgrow the screen** (`max-height:86dvh`, inner scroll) and
   the ✕ is always reachable (sticky).
5. **One primary (dark) pill per view**; amber is reserved for claim/attention;
   green marks what's done/kept/yours.
6. **Mono caps = metadata voice, Caveat = a human's voice, Nunito = the
   product's voice.** Never mix roles.
7. **Warm shadows only** (`rgba(40,30,10,…)`) — nothing pure black/gray.
8. **Honesty is structural** — held ≠ owned; echo is counts, never names;
   no screen may claim what didn't happen.

---

## 7 · Capture & rebuild guide (video / tutorial / content agents)

**Live surfaces** (all free to capture, no login to look):
- Shelf: `prevoya.app/app/` — demo profile `prevoya.app/g/maya`
- Gift flow end-to-end: open any gift link in a fresh incognito session
- Styleguide (every component, isolated, production CSS):
  `prevoya.app/styleguide/`

**To rebuild a screen in motion graphics** instead of recording: take tokens
(§3), fonts (§3.3), the component anatomy (§5) — the markup snippets are the
real DOM. Counts shown must be read off the live screen on the day
(never hardcode); the `[N]` convention in scripts means exactly this.

**Checklist before any content ships:** palette hexes exact · Nunito/Mono/
Caveat in their roles · marks vocabulary exact (✓ BEEN / ♥ WORTH IT /
⚑ SAVED) · keep-bar states match §F6 · persona = Maya · every claim exists
on a real screen today.

---

## 8 · Keeping this current

Any round that adds or visibly changes a component updates this file **in the
same ship** (same rule as CHANGELOG.md). The styleguide page needs no update
for CSS changes (it fetches live styles) — only when a component's *markup*
changes or a new component is born.
