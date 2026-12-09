# Changelog — what shipped, in plain language

*Newest first. Every ship adds an entry here; test steps live in the chat
where the ship was reported. "Round" numbers match the decision board.*

## 9 Dec 2026 — The design system: docs/DESIGN-SYSTEM.md + /styleguide/
The whole app, broken down into its professional component library. The spec
(tokens, fonts, the marks vocabulary, every component's anatomy + states +
source, the laws, a capture/rebuild guide for content and video agents) lives
in docs/DESIGN-SYSTEM.md. A live gallery at prevoya.app/styleguide/ renders
every component with the production CSS fetched from /app/ and /s/ at load,
so it can never drift. Sample data is Maya (persona rule). Standing rule:
any round that changes a component updates the spec in the same ship.

## 8 Dec 2026 — Round 50.1: held lanes lose the photo strip (Guy's call)
The unfolded "Held for you" room keeps its chips, counts and row
thumbnails — the three-cover photo strip on top is gone.

## 8 Dec 2026 — Round 50: no dead ends, a worthy held room, the home-screen moment
Guy's second walkthrough. (1) **The gift bar never dead-ends:** after
keeping a slice you can keep roaming — the bar always offers the next
keep (the filtered slice, or the rest of the gift) beside the amber
"✓ My N — Google", until everything is kept. No latch, no stuck state.
(2) **The unfolded held lane carries the gift's soul:** photo strip on
top, the counts line, category chips that filter in place, verified
ticks and the giver's lines on the rows — everything the gift page had,
minus the screen jump. (3) **The home-screen card is dead** (Guy's
call); in its place, the app's own bottom sheet appears once at arrival
on a signed shelf: "Put Prevoya on your Home Screen" — Android fires
the real install prompt, iPhone unfolds the two Share-menu steps.
"Later" snoozes a week; adding retires it. Event: held_filter.

## 8 Dec 2026 — Round 49: Guy's live-test notes — picks, purity, in-place, home screen
Four fixes from Guy's fresh-account walkthrough. (1) **Your picks get
their own door:** tap flags on a gift and the bar shows two buttons —
amber "✓ Done — my 3" (continues to the Google claim) beside "Keep the
other 113 — free". The confusing "see them on your shelf" link is gone.
(2) **The momentum lane is pure:** "This week" counts only places saved
by your own intent (own saves + adopted) — held gift places never
appear there. (3) **Held collections unfold in place:** tapping a held
lane expands it right beneath — areas, places, pass-it-on — no page
jump, no back button; each row still opens its place sheet to adopt.
And the "MORE" reveal on place details is now a real bordered button
(app + gift). (4) **Add to Home Screen:** a dismissible card on the
signed shelf — Android/Chrome gets the real install prompt, iOS unfolds
the two Share-menu steps. Never shown inside the installed app. Events:
gift_done, held_toggle, a2hs_shown/tap/dismiss.

## 7 Dec 2026 — Round 48: the momentum lane earns its slot
Guy's two notes on "saved this week". (1) Honest taps: a place row in
the lane now opens THAT place's sheet (chevron says so); only the
header line opens the full collection. (2) Relevancy: the lane shows
only while something is actually moving — saves in the last 7 days —
or as the first-save invitation on an empty shelf. A stale lane steps
aside and the shelf opens on what's constant: your collections and the
held gifts. Anonymous shelves keep the whole-lane door (no place sheet
without an account). Adoption now also works from a week-row's sheet.

## 7 Dec 2026 — Round 47: pass it on — the chain's cheapest move
A receiver's own honest gift is weeks away (they have to live places
first) — but forwarding the ORIGINAL gift claims nothing and can chain
today. The gift page gets "⤳ Know someone going? Pass this gift on"
(native share sheet, else copy), and a held collection's action button
becomes "⤳ Pass it on — <giver>'s link". The forwarded link is the
original token with &f=1 marking the hop, so the giver's echo keeps
counting and chains show honestly in the numbers. New events:
gift_forward (from: gift/shelf), share_visit f:1.

## 7 Dec 2026 — Round 46: lived, mine, held — the shelf tells the truth
Guy's ruling after his receiver test: keeping is not living. A received
place now stays HELD — the shelf shows "<Giver>'s Bali — held for you"
as its own lane and collection (giver's name on the door, "NOT YOURS
YET" on the header), and "Your <Destination>" holds only what you lived
(check-ins) or chose (your saves + adopted places). Graduation is
automatic by experience — check in at a held place and it enters your
collection as lived — or by intent: every held place's sheet offers
"Add to my places" (one tap, stamps adopted_at + makes it public like
any own save; the giver stays on the row forever). Held places can't be
published or gifted — the public toggle and bulk hide in held views, so
a gift of yours can never resell someone else's taste as lived. New
event: place_adopt. Migration: places.adopted_at.

## 7 Dec 2026 — Round 45: the receiver rules what they keep — and finds it after
Guy walked the receiver journey end to end and it failed him four ways.
All four fixed. (1) **Freedom on the gift:** every place row carries its
own ⚑ (tap keeps or unkeeps that one), and the keep bar follows the
category rail — filter Food and it reads "Keep food · 43", keep some and
it offers "Keep the other 72". (2) **The claim asks to be tapped:**
"Make them yours — Google" is now amber, not another black pill.
(3) **Claimed places have a home:** received-and-kept places JOIN their
destination's collection on the shelf (they were excluded — a receiver's
116 claimed places were findable only by going back out to the gift
page). Each row names its giver ("FROM GUY"). The saves lane on top is
now a door for everyone — "116 SAVES THIS WEEK · OPEN →" opens the
collection. (4) The "saved but vanished" mystery: re-saving a place you
already own was silently skipped AND invisible; with received places in
collections it is simply visible where you expect it.

## 7 Dec 2026 — Round 44 hotfix: minting a link works again
Round 39 retired keepers/all and began writing scope='pub' on new gift
links — but the database CHECK still only allowed the old values, so
every fresh mint since 6 Dec failed with "didn't save — retry" (Guy's
phone caught it). Widened the constraint (migration
r44_scope_pub_allowed), proved the write path with a probe row, removed
the probe. Database-only fix; existing links untouched.

## 7 Dec 2026 — Round 44: the claim happens at the keep moment
The share-gift push, move 1. The funnel showed the leak: 18 people ever
took a gift, only 5 reached the shelf, 2 became accounts — the signup ask
lived two pages away from the moment of received value. Now, after
"Keep all", the gift's keep bar itself flips to "✓ KEPT — IN THIS BROWSER
ONLY · Make them yours — Google": one tap, Google sign-in, back into
/app/ where the kept places are claimed into the new account (the
existing buffer-claim path, untouched). A quiet underlined "see them on
your shelf →" keeps the anonymous door. Also fixed a measurement hole:
Google sign-ins redirect away before `signin_ok` could fire, so the
departing page now leaves a short-lived note that the signed boot counts
once (`method: google, via: gift|shelf`). New event: `gift_signin`.

## 6 Dec 2026 — Round 43: the clipped texts read clean (data repair)
The import had cut many curated texts mid-sentence (why ~240
chars, tip ~220, timing ~130 — 329 places affected). Repaired in
the database without inventing a word: each clipped text trimmed
to its last full sentence, else to a clause boundary with a
period, else marked honestly with an ellipsis. Originals kept in
curated_text_backup_r43 (reversible). Zero dangling texts remain;
verified live on the Bali gift link (Bambu Fitness now ends
"…professional trainers."). A richer regeneration pass — rewriting
from the source reviews so nothing is lost — stays queued for
Guy's call, since it costs API money.

## 6 Dec 2026 — Round 42: two lines first, and the bulk follows the lens
Guy's R41 test: the info is right but too long, and make-all-public
should obey the active filter. (1) Both place sheets (owner + gift)
open with the why clamped to two lines and the facts line; tips,
timing and price notes wait behind one MORE ↓ tap. (2) The bulk
button follows the lens: on Food it reads "⤴ Make all 26 food
public" and publishes only that category; on the ⤴ Public lens it
rests; and the active filter now SURVIVES a repaint — a toggle or
a bulk never throws you back to All (pub_all carries cat).

## 6 Dec 2026 — Round 41: the place carries its knowledge — and the
controls stand where you look
Guy's phone test of R38-40: he couldn't find the Public lens (last
chip of a sideways scroll) or Make-all-public (under 137 rows), and
"I press Bambu Fitness — I have no information on the place." Two
fixes, one layer. Findability: the ⤴ Public chip stands right
after All, and Make all public stands at the TOP of the list,
under the rail. The knowledge: the curated layer (why · price
level · best time · book ahead · tip · timing note — the data the
concierge runs on) now shows in BOTH rooms: the owner's place
sheet in the app (plus price note), and the gift page's place
sheet for visitors — shared-trip v23 sends why/tip/timing/price/
best/book per place (verify_jwt false, anon-probed; Bali link now
51 after Guy's own Dreamland toggle — R39 proven live end-to-end).
Known data debt: some curated texts are clipped mid-sentence from
the import; a repair pass is queued for Guy's call.
Move 3 of the owner-control arc. The per-link opens/keeps counts
(the same real numbers the links sheet always fetched) now
aggregate per collection and surface where the owner already
looks: each shelf collection card carries "N LINKS · X OPENS · Y
KEEPS", the current card's pill shows its whole collection's echo
(every link of that destination, not just the main one), and the
YOU tab's public-page door says "N places live · X opens · Y
keeps". Counts, never names; no new metric, just windows.

## 6 Dec 2026 — Round 39: public is per place — the owner's word
Move 2 of the owner-control arc. The keepers rule stops being a
gate and becomes the starting position: places.pub (null = default
by provenance — an own save public, a kept-from-a-friend place
private; explicit = the owner's word). The r39 migration seeded
every place the old rule published (worth-it or photo check-ins)
as a public row dated by the visit, so no live link changed
meaning — shared-trip v22 reads pub and the old keepers/all scopes
retired (verify_jwt false, anon-probed: Bali 50, everything 65,
unchanged; the two old scope=all category links now serve public
places — food 25, gym 1 — the owner widens them by flipping places
public). In the app: the collection header counts public/private,
a sticky guide rail (categories + a ⤴ Public lens, the gift page's
chip language), every row wears ⤴ PUBLIC / PRIVATE, "Make all N
public" at the end of the list, and the place sheet carries the
toggle — a rowless been-to gets its row the moment it goes public.
The composer's keepers/everything chips dissolved into one card:
"Your public Bali · N — tap to change who's in" (a door to the
collection). One mental model: a gift = your public places.
Events: place_pub, pub_all, collection_filter.
Move 1 of Guy's owner-control arc ("I can't utilize any place I
saved"). Every row in a collection is a door now: tap → the place
sheet — photo (your own leads, else the place's Google photo),
category · area · your mark with its date, ⌖ Open in Maps, and ✎
your line. The pen works on EVERY place at last: a been-only place
(the Dreamland Beach case — no saved row underneath) quietly gets
its row on the first note, which also makes the note ride with the
gifts, same as any keep. The old row-pen retired into the sheet.
Also fixed on the way: notes were written but never read back on
boot (the places select lacked the column), so saved one-liners
vanished after a reload — they load now. Events: place_sheet,
place_maps, place_note. Moves 2 (per-place public) and 3 (echo at
a glance) follow in R39/R40.
Guy's phone test of R36: the Tel Aviv card opened the old 65-place
mixed page — honest card, confusing room. Now a city hash on a
multi-destination gift link (#ga-<city>) scopes the WHOLE page to
that city before render: "Guy saved you their Tel Aviv-Yafo", 15
places, that city's areas as chapters, its own category rail, its
own photo story, "Keep all 15". The other cities wait behind one
quiet "Also in this gift" card (Guy's Bali — 50 places › / The
whole gift — 65 places ›); a door switch is a real page turn
(hashchange reloads), and the mixed contents rows on the full view
became the same doors. A city view always opens at the top. Counts
bar learned singulars (1 AREA, not 1 AREAS). No server change —
same link, same payload, the page just opens through the right
door. Event: share_city{t, city}.

## 6 Dec 2026 — Round 36: the profile is a shelf of city guides
The second half of Guy's social-profile audit. The /g/ lobby never
shows a "places" dump again: profile v9 splits a link that spans
destinations into one card per CITY, deep-linked to that city's
chapter (#ga-<city>), skips cities already covered by a dedicated
link, dedupes duplicate city cards newest-first, and puts each
card's top categories on the card (BALI — 50 places · ✓ been to 49
· food · nightlife · cafe). Titles capitalize across hyphens now
(Tel Aviv-Yafo, not Tel Aviv-yafo). On the gift page, a
multi-destination contents is a clean city chooser — one name per
row, never seven areas in one line — and a city chapter's header
counts its areas instead of listing them (each row already names
its own). Old "everything" links people hold keep working and get
all of it. profile v8+v9 deployed verify_jwt FALSE, anon-probed.

## 6 Dec 2026 — Round 35: the gift becomes a guide (the category rail)
Guy's social-profile audit: a visitor can't USE a collection — no way
to ask "where do I eat tonight". Now every gift page with 2+ real
categories carries a sticky chip rail (All 50 · Food 21 · Nightlife
16 · Cafe 3 …) built from that gift's own places. One tap filters
every chapter; the "What's inside" contents mirror the pick (counts
per area, empty areas hide); All restores the folded chapters
exactly. Category-scoped links ("food only") carry no rail — they
are one slice already. Plus one data-hygiene fix: the stray "Tel
Aviv District" area (one place, Bugrashov Beach) normalized to
Tel Aviv-Yafo in curated_places and places. New event: share_cat.

## 6 Dec 2026 — Round 34: the YOU doors join the one list language
The YOU tab's doors — until now five separate caps-heavy cards —
reuse the save sheet's list parts: grouped cards, icon tiles, a
title and one sentence. Your own acts sit in one card (Camera roll
→ collection with the same amber ⌖ as the photo door, Your public
page), and the two planner doors sit in their own card under a
small THE TRIP PLANNER label — the world-jump stays labeled, just
by the group instead of a caps sentence on every door. The sign-in
door is a single emphasized card for the anonymous, and the whole
planner group hides with its label on an anonymous shelf, exactly
as the doors did. Same ids, same handlers, zero behavior change;
the old .ydoor dress retired.

## 6 Dec 2026 — Round 33: the share side goes quiet too
The same Apple-quiet pass the save sheet got (R31), now on the share
surfaces. Sheet subtitles are one grey sentence instead of mono caps
(links, sign-in, story sheets; the composer's dropped entirely — its
dynamic title "Gift your Bali — 12 places" says it all). The links
sheet's rows live in one grouped card with hairline separators, the
same list language as the save sheet's doors. The composer's scope
chips speak sentence case, and the message preview became a quiet
green-edged quote instead of a dashed box. No behavior changed:
scopes, numbers, note, photos toggle, copy, story card and revoke
all exactly as they were.

## 3 Dec 2026 — Round 32: the camera-button photo finds its place
Guy took a photo right in the picker and was told "no GPS" — correct
but baffling. The truth: a photo taken through the browser's camera
button NEVER carries GPS (phones only geotag album shots); album
picks keep it, direct captures don't. The fix is honest: a GPS-less
photo taken within the last 3 hours now gets "◉ I'm here" — the
phone's live location stands in, feeding the same grammar (options
within 600 m, nearest first with distances, atlas then live, type
door last), with the photo still attached so ✦ USE YOUR PHOTO
follows the save. Older GPS-less photos keep the type door, and the
no-GPS note now names the camera button among the causes. Also
restored: the photo session's Done button lost its dress when Round
31 retired the old door style — it has its own now.

## 3 Dec 2026 — Round 31: a quiet save sheet, and CHECK IN joins it
The save sheet redesigned Apple-quiet: one search field (the paste
hint moved into its placeholder), then one grouped list of three
doors — Check in, From your photos, From Google Maps — each an icon
tile, a title and one sentence. The long caps copy is gone.
CHECK IN is the new third verb: GPS finds where you are, and the
photo flow's grammar is the law — GPS names an area, never an answer.
Options within 600 m come nearest-first with distances (atlas first,
then live for the signed), you rule with "◉ I'm here", and the type
door is the honest last step. Picking one saves the place AND stamps
✓ been-to now; an already-saved place still checks in (the stamp is
the value). Location denied gets a plain sentence and the menu back.
A check-in never destroys a photo session.

## 3 Dec 2026 — Round 30: the two verbs on top
Guy's call: save and share are the product — they must be the most
accessible, most obvious actions on the shelf. A two-button bar now
sits directly under the header, above "This week": ⚑ Save a place
(green, filled — sub: PASTE · PHOTOS · TYPE IT) and ⤴ Share. The
corner fab is gone (same door, moved up), and the "Someone asked for
recs?" row folded away — the Share button IS that door. Share knows
its own state: links live → the Your-links sheet with the echo; places
but no link yet → straight to the gift composer; anonymous → the
sign-in sheet, and the sub-label says so first. The bar hides inside
a collection view and returns with the shelf home.

## 29 Nov 2026 — Round 29: the nearest café beats the famous hotel
The photo lookup's last known weakness: Google's Nearby Search ranks
by popularity, so the hotel tower outranked the café you sat in.
places-search v17–v20 (tuned live, three probe rounds): nearby now
ranks by DISTANCE (nearest first — the right answer for a photo's
GPS point), fetches 10 and returns up to 8; junk POIs are filtered
by their real types (locksmiths, parking lots, bike-share docks,
offices — the first filter missed because Google tags 'service' as
a generic, caught by probing the live types); and a venue's room-type
spam (six "Sweet Orange Pondok - Suite…" rows) collapses to one.
Verified at two live points: Ubud now leads with the café; the Tel
Aviv strip's locksmith, bike docks and parking lot are gone and the
restaurant is on the list.

## 29 Nov 2026 — Round 28: a collection is everywhere you've been
Guy's ruling on the parked question: the saves-vs-check-ins split is
plumbing, not product. Collections now hold everywhere you've SAVED
OR BEEN — the Bali card goes from a bewildering "4 places" to the
truth (~150, dated by the visits, wearing the trip's own photos);
shelf cards, covers, counts and the collection view all agree with
what gifts ship, and the R27 footnote is gone because the gap is
gone. Been-only rows just can't carry a ✎ note until saved. And the
legacy multi-destination gift page stops dumping 61 places in one
scroll: shared-trip v21 ships each place's destination, and a link
that spans cities now chapters by city — Bali (50), Tel Aviv-Yafo
(11) — with each city's areas in the contents.

## 29 Nov 2026 — Round 27: every number belongs to its collection
Guy's audit walk found the composer lying about scope. Root causes,
all fixed: (1) a special case for the LEGACY unscoped link made the
dominant collection's composer count the whole world — "Gift your
Tel Aviv-Yafo — 61 places" over a 12-place collection, "everything
146" counting Bali's 154 trip check-ins. The composer's numbers are
now ALWAYS the chosen collection's. (2) That legacy link was also
pinned to whichever collection happened to be biggest (its OPENED 22
· KEPT 11 pill sat on the Tel Aviv card) — it now lives only in the
links sheet, honestly named "Your places", still live and revocable;
each card's pill shows that collection's OWN link only. (3) The
been-vs-saved gap named: a collection view whose destination holds
check-ins that aren't saves now says "+154 BEEN-TO — THEY RIDE IN
'EVERYTHING' GIFTS", so the composer's bigger number has a visible
reason. Nothing shipped by existing links changed.

## 29 Nov 2026 — Round 26: the sender's one-liner rides with the place
The carried question answered: why Maya vouches for THIS one. In a
collection, every place row now has a quiet ✎ — one line, 140
characters, "why you'd send someone here" — saved to the place and
riding with every gift of that collection (shared-trip v19 ships it,
capped and trimmed). On the gift page the line appears in the
sender's voice: quoted on the row, and leading the place sheet
("…" — Guy). Friends' words on friends' places — the credibility
moat, verbatim.
OUTAGE NOTE: the v19 deploy silently flipped the function's public
access off (the deploy tool defaults verify_jwt on) — gift links
returned 401 for ~4 minutes until v20 restored it with the flag
explicit. Rule recorded: every deploy of a public-by-design function
passes verify_jwt=false explicitly.

## 29 Nov 2026 — Round 25.1: the last camera-roll door comes home; SHELF is a real tab
Two of Guy's catches. The YOU tab's "Camera roll → collection" door
still jumped to the cosmic planner — built before this world had its
own photo flow. It now opens the save sheet's photo picker right
here ("JUST BACK? YOUR PHOTOS FIND THEIR PLACES — RIGHT HERE"); only
the two genuinely-trip doors still name the planner. And the bottom
bar's SHELF was an inert you-are-here span from the days the shelf
was the only view — from YOU or an open collection it did nothing.
It's a real tab now: it brings you home from anywhere, and the bar
tells the truth about where you are (SHELF/YOU active states).

## 29 Nov 2026 — Round 25: your photos become the places' photos
Guy asked why the shelf wears Google's photos and not his. Because
photos never left the phone — until now, by one explicit tap. After a
save that came from your photo: "✦ USE YOUR PHOTO" (signed-in). It
writes a check-in dated by the photo's own taken-at time, shrinks and
re-encodes the image on-device (all metadata, GPS included, stripped
— the standing privacy rule), uploads it to the private memories
bucket, and the place wears it everywhere: the This-week lane,
collection covers, the collection view — and the GIFT pages, which
already preferred own photos (the old planner's pipeline; zero server
changes needed). The photo-dated check-in also marks the place
✓ BEEN honestly. UNDO takes the photo off along with the save.
Bonus: the 14 Bali stamp photos from the old planner surface on the
shelf immediately — they were waiting in the same pipeline.

## 29 Nov 2026 — Round 24.12: the save reacts, the mistake undoes, the batch ends
Guy's fifth live test, the process notes. A save inside a photo group
now REACTS: the question folds to the chosen row with "✓ SAVED — ON
TOP OF YOUR SHELF" — and the way back is built in: "WRONG ONE? UNDO"
takes the save back (row deleted or anon-buffer untoggled) and the
options return exactly as they were. And the batch ends on the
user's word: a "✓ Done with these photos" door at the end of every
session clears the list (the saves stay on the shelf), brings back
the ways-in, and scrolls home.

## 29 Nov 2026 — Round 24.11: answers, not dead buttons; one photo, one door
Guy's fourth live test. One: "On your list ✓" options in a WHERE WAS
THIS? question were disabled dead ends — now they're tappable
answers: tap one and the question folds to the chosen row with
"✓ THAT'S THE ONE — ALREADY ON YOUR SHELF, NOTHING NEW TO SAVE."
Two: one Type-it button served N location-less photos — now every
GPS-less photo gets its own row (thumb + "Photo 1 · 15 OCT") with its
own Type-it that opens right under it, so the answer always belongs
to a photo you can see. The explainer also now names the real
culprits: screenshots, WhatsApp photos (WhatsApp strips all EXIF),
and shots taken with Location off.

## 29 Nov 2026 — Round 24.10: one city, one collection (server)
Guy found twin collections: "Tel Aviv-Yafo" and "תל אביב-יפו".
Collections group by the destination string Google hands us at mint
time, and Google localizes freely — Hebrew for one place, English for
the next, and even in English it alternates spellings (Tel Aviv-Jaffa
vs Tel Aviv-Yafo in one response). places-search v15+v16 (edge fn,
deployed direct): languageCode 'en' pinned on search/nearby/details;
a known-alias map (Jaffa→Yafo); and a geo-snap on 'add' — a new place
within ~12 km of an existing destination whose name agrees (prefix or
two shared leading words) joins it instead of founding a twin. Data
migrated: the Hebrew-destination place (Herzog) moved into
tel aviv-yafo (12 places, one collection), the Hebrew-named
דולפינריום renamed Dolphinarium, and the affected saved rows updated.

## 29 Nov 2026 — Round 24.9: time joins the matcher
Guy's call: photos carry when as well as where — use both. A photo
with no GPS taken within 45 minutes of a located photo now joins that
photo's cluster, honestly labeled ("3 PHOTOS · 20 NOV · 10 M AWAY ·
1 JOINED BY TIME") — the no-GPS pile shrinks to the photos that
truly can't be placed, and the user still rules every row. And every
photo group now wears its taken-date ("20 NOV"), the thing that jogs
the memory when four nearby options all look plausible. All
on-device, no API cost.

## 29 Nov 2026 — Round 24.8: the photo session is sacred
Guy's third live test found the big one: typing a place name (via the
type-it door) wiped the WHOLE photo session — every other pending
photo gone, re-pick everything from the album. Fixed at the root: the
photo session now lives in one node that nothing destroys. TYPE IT
opens an inline search right where the photo is (same ladder: atlas
first, live text search signed-in), its results land inside that
photo's own group, and every other photo stays. A search typed in the
main bar keeps the session too — results on top, then "— YOUR PHOTOS,
STILL HERE —" and the session below. Closing and reopening the sheet
keeps it as well (the fresh-room rule now clears everything EXCEPT a
photo session). Twenty photos picked once stay picked until they're
dealt with.

## 29 Nov 2026 — Round 24.7: every group knows its photo, every chain has a last door
Guy's second live test, three fixes. One: google's candidate list was
a dead end when none fit — every live-lookup group now ends with
"NONE OF THESE? TYPE ITS NAME INSTEAD", and so does the nothing-known
line: the chain atlas → live → type-it never strands anyone. Two:
"No location in 4 of these — which 4?" — the card now shows every
photo it means as a thumbnail strip (up to 8, then +N). Three: the
groups bled together — options now hang indented under their photo's
"Where was this?" card on a connecting rail, so each list visibly
belongs to its photo. Plus: the post-save nudge now scrolls to the
labeled "Save straight from Google Maps" door, so the section it
opens explains itself.

## 29 Nov 2026 — Round 24.6: the dead ends die (Guy's phone test)
Two traps from the live test, both fixed. One: a photo without GPS
ended in a near-silent footnote — now it gets a CARD with the photo
itself: "No location in this photo — we read it on your phone, no GPS
in the file; screenshots and some shared photos don't carry it", a
loud status line ("WE LOOKED — NO GPS IN THAT PHOTO"), and a "Type
it" button that jumps back to the search as the way forward. Two: a
long options list grew past the screen with no scroll and no way
back — sheets now cap at 86% of the screen and scroll inside, every
sheet (save, gift, links, sign-in, story) wears a sticky ✕ that stays
visible however deep you scroll, and reopening the save sheet starts
a fresh room (last session's rows gone).

## 29 Nov 2026 — Round 24.5: photos ask, never guess (the check-in grammar)
Guy's phone test caught it: two photos, two WRONG places — GPS names
an area, not an answer, exactly the lesson the check-in taught. The
photo matcher now rules nothing by itself: a cluster saves itself a
question only when truly unambiguous (within 100 m of ONE atlas place
with nothing else inside 250 m), and even then the row carries a
"NOT IT?" door that unfolds the other nearby options. Everything else
asks "WHERE WAS THIS?" with up to four nearby options, each wearing
its distance ("10 M AWAY · FOOD · ULUWATU") — one tap on the right
one saves it. Live lookups come back the same way: google's
candidates as options to pick from, never an auto-pick. Every group
ends in a live door ("NONE OF THESE — ASK WHAT'S HERE LIVE", budget
10 per batch) or, anonymous, the honest sign-in line. Proof from the
rebuild: the spot the old code confidently called "Single Fin" has
Suluban Beach 60 m and Delpi Cafe 70 m away — now it asks.

## 29 Nov 2026 — Round 24.4: the nudge after the first save
The round's last piece: right after a save lands ("KEPT — IT'S ON TOP
OF YOUR SHELF"), one extra line — "NEXT TIME, SKIP THE TYPING — SAVE
STRAIGHT FROM GOOGLE MAPS" — opens the one-time share-sheet setup.
Shown once per browser, only after the value has been felt, never a
gate. With this, Round 24 (the save-verb round) is complete: the
sheet eats anything pasted, teaches its ways in, matches photos on
device, the share path lands in daylight, and the faster way is
taught at the right moment.

## 29 Nov 2026 — Round 24.3: your photos find their places, in daylight
The camera-roll flow — buried in the old planner since Round 14c —
surfaced where new users actually are: a "From your photos" door in
the save sheet. Photos are read ON DEVICE (exif-lite): only their
coordinates are compared, the files never upload. Photos cluster by
where they were taken; a cluster within 250 m of an atlas place
matches free and lands as a ready-to-save row with its own thumbnail
("2 PHOTOS · 10 M AWAY"); signed in, an uncovered spot earns one live
nearby lookup (capped at 10 per batch, two at a time — the planner's
own cadence) and comes back "FOUND LIVE FROM THE GPS"; anonymous, the
uncovered spots get the honest sign-in line; photos without location
get theirs ("screenshots usually don't"). Saving reuses the sheet's
existing machinery — curated rows and the live-door mint — so photo
saves land on top of This week like any other.

## 29 Nov 2026 — Round 24.2: the share path lands in daylight
Guy phone-tested 24.1 ("everything works amazingly") with one catch:
sharing from Google Maps via the iOS Shortcut landed on /app/save —
still the old cosmic brand. Repainted: /app/save now wears the same
daylight tokens as the home (paper, ink, green, Nunito + mono), with
the bar (dot · Prevoya · YOUR SHELF →), white place rows with the
round ⚑ flag, the floating keep-bar as a daylight pill, and the save
ceremony's photo breath over a soft dark scrim. The machinery
(save-catcher.js — curated-first ladder, link parsing, share/shortcut
arrivals, anon buffering) is untouched; only the room changed. Copy
kept word-for-word, "your list" → "your shelf" in the sub-line to
match the home's language.

## 29 Nov 2026 — Round 24.1: the save sheet eats anything
Guy's verdict after testing Round 23: the loop holds, but the save verb
is too thin — three capture paths exist (Maps share, photos, check-in)
and a new user sees only a search bar. First ship of the save-verb
round: the save sheet now parses whatever is pasted — a full Google
Maps place URL (name read from the path), a WhatsApp message wrapping a
link (the human part wins), or a bare short link (the expand-link edge
fn reads the name server-side, anon-callable; a dead link gets an
honest miss, never a junk search). Same parsing as the save catcher
(/app/save), now in the home's sheet. Below the search: the ways-in
block — "paste works too" plus the "Save straight from Google Maps"
door that teaches the one-time setup for THIS device only (iPhone →
the Shortcut; Android → Add to Home Screen). The block shows on open,
steps aside the moment a search runs. Still queued in Round 24: the
photo flow surfaced in daylight, the post-first-save share-setup
nudge, /app/save repainted.

## 28 Nov 2026 — Round 23: the loop closes in one world
Guy's audit call: the pivot's core loop must work 100% before anything
else. Five leaks from the daylight home (/app/) into the old cosmic
planner, fixed: the "＋ New collection" tile now opens the save sheet
(collections start themselves — a new one is just a save somewhere
new); the save sheet's atlas-miss opens the in-page sign-in sheet and
resumes the same search live after sign-in (sessionStorage handoff);
the empty state's "save your first place" opens the save sheet and its
second door goes to the daylight Bali shelf; the three trip doors in
YOU say plainly that they open the trip planner; and a one-line loop
lesson (SAVE → IT BECOMES A COLLECTION → GIFT IT WITH ONE LINK) shows
on first open only, gone the moment anything is saved. No repaints —
the planner itself is untouched.

## 28 Nov 2026 — Round 22: the cost guide joins the daylight; the app's turn begins
/bali/cost repainted in the daylight language — every word of the
article unchanged, the same bar/tokens/cards as the rest of the public
world. With it, the concierge (/bali/plan/) is the only cosmic page an
anonymous visitor can still reach. And the app pivot opened the way
every brand move does — with an example first: x/22/a is the signed
app's front door (YOUR PLACES: counts, gift door, photo grid of real
curated places, route, browse door, four-tab bar) in daylight, static,
touching nothing live. Guy judges the example before any live repaint.

## 28 Nov 2026 — Round 21: the Bali landing joins the daylight
The last public surface still wearing the deep-space brand. /bali/
rebuilt in the daylight language — same bar, paper, photo-strip hero
and components as the shelf, the root landing and the gift pages.
Every approved line of copy carried over word for word (the hero, the
save ledger, the warung list, the three moves, the concierge card);
only the world changed. The chaos board survived as a daylight
collage (browser tabs, the IG saved grid, the 2:14 AM "which beach
was it??" chat → "47 TABS → ONE COLLECTION"). The flight-metaphor
furniture — flight bar, boarding stages, boarding pass — retired
with the cosmic skin; the pass's honest facts (free, no signup) live
on in the closing card. All six doors kept: shelf, app, concierge,
/save, /bali/cost, home.

## 28 Nov 2026 — Round 20.2: a chip keeps the shelf folded
Guy's note: tapping a category opened every area — "if I'm looking
for food at Canggu, I don't need Uluwatu to be open." A category chip
now respects the accordion: the shelf stays folded, each area header
shows its filtered count (FOOD → Uluwatu · 47, Canggu · 22 …), and
you open the one area you care about. Only a typed search still opens
every area with hits — a search is one specific thing.

## 28 Nov 2026 — Round 20.1: areas you can hold, photos up front
Guy's phone notes on Round 20. The ten area sections became accordion
cards — closed, the page IS the area nav (Uluwatu … Lombok on one
screen, each with its count); one area open at a time, tap to move,
the app's own proven pattern. A live chip or search opens every area
that has hits; clearing it folds the shelf back. And the real Google
photos no longer wait for the sheet: row thumbs resolve lazily in
batches as they scroll into view (category art holds the floor until
each photo lands), with the gift page's collective credit line —
"PLACE PHOTOS · THEIR GOOGLE CONTRIBUTORS" — under the list. The
per-photo credit still shows in the place sheet.

## 28 Nov 2026 — Round 20: the Bali shelf steps into daylight
Guy picked the /x/19/a example, so the public /bali/places left the
cosmic world: paper, photo-strip hero, "The Bali shelf", honest counts
computed from the live data (424 places · 10 areas), category chips,
and white place rows with the labeled "⚑ SAVE" pills. Every row's ›
opens a daylight place sheet — the real Google photo (resolved at
display time, credited), the why, the tip, timing, price, "Open in
Maps" and the save pill. The anonymous save buffer, the keep-bar, the
kept/removed toast and the 60-day brief gate all carry over; a fresh
brief still floats matches to the top of their area with a quiet
✦ note. The signed trip world keeps its cosmic look untouched —
shared/places-browser.js is no longer loaded by the public page at
all. The page's meta left "AI trip planner" for the save-and-share
voice.

## 27 Nov 2026 — Round 19.1: the save mark earns its tap
Guy's phone notes on Round 19. The save mark on place cards is no
longer a bare 16px flag an anonymous visitor can't read — it's a
labeled pill: "⚑ SAVE" on the card, "⚑ SAVED" once kept, "✓ BEEN" for
stamped places (the word is the affordance). The save/remove note
moved off the card entirely — inside the card it overlapped the card's
own content — and is now one floating line above the bottom bar, both
ways. The bottom bar's button tightened so "⚑ N saved" always shows in
full at phone width. And for the look of the page itself — still the
old cosmic brand — a daylight example of the public Bali shelf is up
at /x/19/a (examples before build): paper, photo-strip hero, white
place rows with the labeled save pills, chips, daylight keep-bar.
Guy picks before the real page is repainted.

## 27 Nov 2026 — Round 19: the same company everywhere
The rest of the testers' list, with minimal mods (the trip world keeps
its cosmic look — it now speaks the same language). The classic sign-in
gate says "Your places — and the trip tools around them" instead of
"Bali, decoded — personally", and carries a quiet "‹ back to your
shelf" escape to daylight. On the public Bali browser: un-saving a
place now says so ("Removed — off your list" — it was silent, reading
as a dead tap), the floating save bar no longer wraps at phone width
("⚑ N saved"), and a brief older than 60 days no longer greets a
visitor with "Matched to your brief" (the page falls back to the honest
"matching switches on after your brief" line; a fresh brief still
matches). The landing's category demo now carries the real collection's
real numbers: ALL 50 with FOOD 21 · NIGHTLIFE 16 · CAFE 3 · EXPLORE 3 ·
SURF 3 · BEACH 2 · GYM 1 · DAY CLUB 1 — they finally add up, with real
tap-rows for the two categories that were missing — and the WhatsApp
demo says "✓ been to 49 of 50". The Bali page's share-preview title
matches its own daylight promise.

## 27 Nov 2026 — Round 18: the daylight threshold
Both testers' biggest coherence break — every "Sign in" door teleported
the anonymous keeper into the old cosmic world — is closed. Sign-in now
happens inside the daylight shelf, as a bottom sheet like save and
gift: "Keep your places forever" with Continue-with-Google and a
6-digit email code (same auth contract as the classic screen; the
email code signs you in without ever leaving the page). On success the
shelf re-boots signed and everything kept in this browser comes along.
The anonymous passport is now fully daylight: only the sign-in door
shows (the three classic-world trip doors appear once you're signed
in). The landing's "Log in" opens the shelf with the sheet on top
(/app/#signin) — a signed visitor is simply home. The classic sign-in
screen still exists at /app/trip for the trip world itself; no
anonymous path leads through it any more.

## 26 Nov 2026 — Round 17.10: the anonymous testers' round
Two anonymous evaluator agents walked the live product cold (one as a
receiver opening a friend's link, one as a stranger from a post),
tapped everything, and filed full reports. Their converging top
finding — "I kept 50 places and the app never lets me see them" — is
fixed: the anonymous shelf's week lane and Your-places card now open
the full in-browser list, grouped by area with the giver's name on
every gifted place. The YOU tab is native for everyone: anonymous
visitors get a daylight passport with a framed "Sign in — keep them
forever" door instead of a cold jump into the old cosmic wall. Gift
page: every place sheet has "⌖ Open in Maps"; a kept place's button
becomes a door to the shelf (never a dead status); "Keep all" ends
with "✓ Kept — open your shelf"; the photo story rests after one full
lap and crossfades faster (the caption can no longer sit on the
previous photo). Landing: the hero's link pill is now REAL (it opens
Maya's actual gift page, hero renamed to Maya — one real demo thread),
"Log in" leads to the sign-in door, the import CTA lands at the
import's home and says sign-in comes first, demo copy points at the
chips, chips press visibly. Plus: Escape closes sheets, the FAB no
longer covers the last card, minutes read "5MIN AGO", verified ticks
say VERIFIED, and the sign-in card names the link that comes with it.
Known debt the testers confirmed, left for the next rounds: the old
cosmic surfaces behind the doors (/app/trip, /bali/*) are a second
visual world, and anonymous global search stays honestly sign-in-gated.

## 26 Nov 2026 — Round 17.9: the hardening pass
A full fresh-eyes code review of the day's build (10 findings, 6
important), all fixed: the old app's composer now ignores category and
persona link rows (it could have copied the wrong token as the whole
collection's gift); the current card's echo pill follows the current
collection's own main link, not simply the newest one; /g pages no
longer list category links as duplicate collections (profile v7);
collection slugs are URL-safe (multi-word destinations and the
"More places" group open correctly); cancelling the phone's share
sheet no longer downloads the story card; "Nothing saved yet" hides
after the first save; the claim keeps buffer entries whose insert
failed instead of losing them; the links sheet learns a fresh mint
immediately; the "More places" card gifts the unscoped subject; and
the header pill got its proper ⌲ glyph back.

## 26 Nov 2026 — Round 17.8: per-category share links
"Food only" is now its own sendable link. trip_shares grew a category
column; the gift endpoint (shared-trip v17) ships only that
category's places (honoring multi-category tags), and the gift page
titles it honestly — "Guy saved you their Bali food." The composer
grew category chips ("everything · food · 12 · nightlife · 9…"), each
category holding its own standing link with its own note, scope, and
echo; the links sheet names them ("Your Bali — food only"). Existing
links are untouched (NULL = whole collection). Also fixed: a story
with no own photos no longer claims "camera roll."

## 26 Nov 2026 — Round 17.7: story cards (S3)
The composer grew "▣ Story card for one place": pick a place from the
collection (photo-first, been-first), and the app draws a 1080×1920
card in the daylight brand — the place's real photo (Google,
display-time, credited on the card; category art as the honest
floor), the mark as a chip ("✓ BEEN — A REAL VISIT"), the name, the
Prevoya wordmark, and the black "⚑ GET THE PLACE — LINK IN BIO" pill.
⤴ Share hands the PNG to the phone's share sheet (story-ready);
"copy a caption" writes a post caption carrying the collection's real
link. The influencer's content machine now feeds the loop from
inside the app — before the landing ever claims it.

## 26 Nov 2026 — Round 17.6: the trip door is contextual
The TRIP tab and the "On a trip now" surfaces appear only around an
actual trip — from a week before arrival ("Bali in 5 days — PREP ·
PACKING · THE ROUTE") through two days after it ends ("On your Bali
trip — TODAY · ROUTE · CONCIERGE", as a banner on the shelf). The
rest of the year the shelf carries no planner chrome at all; the trip
tools stay reachable through the passport's doors. The experts' line:
a standing door to a two-weeks-a-year tool is dead weight the other
fifty.

## 26 Nov 2026 — Round 17.5: YOU is the passport
The YOU tab opens natively on the shelf: the ring avatar, your first
name, places · collections (deliberately NO opened/kept scoreboard —
both expert reviews warned the echo must never read as a public
score), your one link with COPY, a door to your public page, and the
planner-era You surfaces (camera-roll import, trip tools, passport &
packing) as doors into /app/trip/. Sign out lives here. Signed users
get the native passport; anonymous taps still reach the sign-in gate.

## 26 Nov 2026 — Round 17.4: covers open their collections
Tapping a collection cover (or the current card — it grew an OPEN ›
cue) opens the collection in place, in daylight: cover strip, counts,
its own Gift door, and every place grouped by area with its mark
(✓ been · ♥ worth it · ⚑ saved), folded at five per area. Hash-routed
(#c/<destination>) so the phone's back button returns to the shelf,
and a save made while a collection is open keeps the view. The old
app's planner surfaces stay where 17.1 put them.

## 26 Nov 2026 — Round 17.3: saving lives on the shelf
The ⚑ Save a place button opens a sheet instead of leaving home: type
a name, our curated pool answers first (works signed-out — saves
buffer in the browser), and for the signed-in the live Google door
fetches anywhere on earth and mints the curated row, same ladder as
the save catcher. A save answers instantly ("On your list ✓") and the
shelf re-boots quietly, so the new place sits on top of This week —
home visibly changes with every save, which was the retention
expert's whole point.

## 26 Nov 2026 — Round 17.2: the composer lives on the shelf
The send loop no longer leaves home: "Gift it" and "Make a gift link"
open the composer as a shelf sheet — collection chips (when you have
more than one), keepers/everything with live counts, the personal
note, the photos consent, the exact message preview, copy = mint (or
update the standing link, same one-link-per-collection contract as
before), and revoke. Quiet categories still never count; share_created
still carries origin for generation-2 K. The anonymous shelf hides the
gift button (it can't mint links).

## 26 Nov 2026 — Round 17.1: the app opens on the shelf
The app's home is now the daylight shelf — the "expert cut" (D) two
blind product reviews prescribed and Guy approved. /app/ renders: the
This-week lane (your latest saves, so home changes with every save),
the ask row ("someone asked for recs?" → your links with live echo
counts and COPY), the current collection with its gift door and echo,
the older collections as photo covers, the + New collection tile, and
received gifts in givers' gold lanes. Anonymous visitors (receivers
who just kept a gift) see their buffered places and a "Keep them
safe" sign-in door; signing in claims the buffer with provenance
intact, same as before. The planner moved — intact, untouched — one
door away to /app/trip/ (TRIP and YOU tabs, the Save FAB, the
composer all lead there). New RLS policy: a user can read their own
public_profiles row (their /g link on the shelf header). The PWA
manifest went daylight and destination-neutral.

## 26 Nov 2026 — Round 16.1: short chapters, and every place is a door
Guy's phone notes on the daylight gift. (1) A chapter opens at 3 places
with "Show N more in <area>" — 50 places no longer mean one long
scroll to the next area. (2) Every place row is tappable (chevron cue):
a tap means interest, so it opens a bottom sheet with the place, the
sender's mark spelled out ("✓ Maya's been — a real visit, stamped"),
and three doors — save this one place (same anonymous buffer, with
via-token provenance and a share_save_tap n:1 echo), keep the whole
collection, or start your own. Also killed a 56px padding leak from
the old stylesheet that doubled the chapter gaps.

## 26 Nov 2026 — Round 16: the gift opens in daylight
The receiver's share page (kind=list) leaves the cosmic world and joins
the daylight landing — Guy's composite of the three /x/16 examples:
A's header ("<Name> saved you their Bali") with the sender's
handwritten note, C's tappable photo story (own photos lead, real
place photos top up, every photo credited), and B's "What's inside"
contents card with the list divided by area and a sticky "Keep all N —
free" bar. The old 4-beat ceremony retired — the story IS the opening.
Everything underneath is unchanged: the anonymous save buffer, the
tripos_via provenance seed, share_visit / share_save_tap, lazy Google
photo resolution, the revoked state (now daylight). The old passport
share (kind=trip) keeps its cosmic world on the same page. Legacy
mixed-destination links title honestly ("saved you 51 places").

## 25 Nov 2026 — Round 15.8b: the demo path is persona-clean end to end
Round 15.8 left one seam: tapping into Maya's Bali collection from
/g/maya opened the original share page, which still greeted as Guy.
Fixed without touching the real gift: trip_shares grew a nullable
profile_slug (→ public_profiles). A share tagged to a persona greets as
that profile's display_name (shared-trip v16) and /g/<slug> lists
exactly its tagged shares, falling back to the old user-wide listing
for untagged profiles like /g/guy (profile v6). Maya got her own
Bali-scoped token over the same real data — her gift page now says
"A GIFT FROM MAYA", 50 places (the Bali scope drops the one Tel Aviv
cafe), and the landing shelf row was corrected 51→50 to match. The
real link sent to real people is byte-for-byte unchanged, and the
premiere rail still counts only that real link.

## 25 Nov 2026 — Round 15.8: personas instead of Guy, the passport shelf, the busy rail
New standing rule from Guy: the landing never refers to Guy by name —
real data can back the demos, but the people shown are varied ICP
personas. Hero gift is now from Noa, §1's sender is Tom (friend Dana),
§2 is Ben asking Ella, the premiere plays Daniel's Bali. The social
passport becomes Maya — and /g/maya is a REAL page (new public_profiles
row; the profile function now titles collections by the profile's own
display name, v5). Her card grew into the shelf Guy described:
Bali (the real 51/49 collection, AUG '26) + Lisbon, Tokyo and Tel Aviv
rows with letter-tile covers and trip dates — collections accumulating
through time, arriving one by one. The premiere rail got his exact
choreography: a third counter on WENT · WORTH IT, and a scripted window
where almost every beat one station pops +1 (opens cluster, keeps
follow, worth-its trail, ~13s), then the numbers roll back to the live
base and loop. The base stays real (live counts of the real link, still
re-fetched every 45s); the caption no longer claims the pops are live.

## 25 Nov 2026 — Round 15.7: one spacing rhythm for the whole landing
Guy's phone note: margins between sections, text and components aren't
equivalent — the page reads unorganized. Audit found the cause: sections
had 58px above their content and 0px below it (content crashed into the
next band's border), and component gaps used ten one-off values (10–28px).
Fixed with one documented scale — 12 tight · 16 caption · 24 component ·
56 section, symmetric: `.sec` now pads 56px top AND bottom, every
component-level margin (demo, chips, carousel label, passport card,
ceremony line, gallery, return row, door, btn2) normalized to 24, intros
and captions keep 12/16, the honest band sits evenly between the shelf
section and the footer, and the footer hangs 56 under it. Measured in
the pane: every section boundary now reads identically. No content,
motion or behavior changed.

## 25 Nov 2026 — Round 15.6: one language, the carousel promoted, a restless rail
Guy's next pass: the ask-vignette chat gets the same sender avatars as
the comparison (one brand language in every conversation). The
real-saves carousel moves up under the before/after, replacing the
static Saltwood card — and gets the context it was missing: real price
levels from curated_places and a real "⟶ MAPS" link per card (built
from each place's Google place id); the MAPS chip pins to the card
bottom; clone-track links leave the tab order. The old bottom section
slims to the Bali-shelf door. The premiere rail now replays its
count-up every ~5.5 seconds — numbers roll station by station to the
real live values (which grew again to 15 opens on their own), so it's
in constant motion without inventing a single count. The camera roll
closes its loop: "⚑ YOUR BALI — THE COLLECTION" pill under the found
rows receives each approved place — thumbnail pop + a floating +1 at
every ✓ tap.

## 25 Nov 2026 — Round 15.5: Guy's section notes, same day
From his phone pass on 15.4: **§1** every chat bubble gets its sender's
avatar circle (G/D, like any group chat), the verdict titles are bigger,
and the copy is save-language — "WITH PREVOYA — SAVED", "omg you just
saved my trip 😭🙌". **Premiere rail**: "PLAYED THE FILM" removed (not
a KPI), one line always, and OPENED / KEPT are now genuinely LIVE —
the page fetches the real counts of the real link (profile function's
new public ?echo mode over the events table; already 14 opens, grown
from 13 on its own) and re-checks every 45s, so a real open ticks the
number up on screen with a pulse. No invented growth — the caption
says exactly what it is: "Live from the link above." **Camera roll**:
found rows now carry ✕ / ✓ approve buttons; the animation taps the ✓
and the row flips from "FOUND · STAMPED — YOURS?" to "⚑ SAVED TO YOUR
BALI" — the approval step made visible. **Bug**: prevoya.app/g/guy
showed "nothing here yet" — the page only read ?u= while the rewrite
carries the slug in the path; fixed to read the path too.

## 25 Nov 2026 — Round 15.4: the five picks shipped, and the passport page is real
Guy's picks off the six-note storyboard, all live:
**1A** — the before/after reads as a verdict: TODAY gray and washed with
✗, WITH PREVOYA in full color with ✓ and its photo card kept. **2A** —
the category chips are real buttons on one always-single scrolling
line: tap FOOD / NIGHTLIFE / CAFE and two real places from the real
gift swap in (every one honestly "✓ been"); the paragraph is gone.
**3A** — the social passport exists before the landing claims it:
**prevoya.app/g/guy** is a live public page (new `public_profiles`
table, new `profile` edge function that reuses shared-trip's own
payload so counts always match, vercel rewrite `/g/:slug`) showing
"Guy's places — 51 · ✓ been to 49"; the landing section is now "Your
social passport — One link. Everyone." and links to the real page.
**4A** — the premiere is the ceremony itself: dark stage, "Guy's Bali ·
a gift · 51 places", four real photos crossfading ~2s apart with their
names. **5A** — the camera-roll stage is the gallery: photo grid
(+53), ticks landing one by one, a scanning line with "READING THE GPS
IN YOUR PICKS…", then green-framed found rows that rotate between the
places. Steps play one by one; arrivals are clearer page-wide.

## 24 Nov 2026 — Phone repairs: the premiere gets room, the dock wakes up
From Guy's phone test: the fanned film frames were piling onto the
live-link line and the rail (the stage had a fixed height shorter than
its frames — now it sizes by ratio, 8/5), and the photo-dock loop looked
static on arrival (a 12s cycle that started at page load — it now starts
only when the section scrolls into view and runs a 7s cycle with shorter
holds, so the scatter→dock plays within a second of getting there).
His bigger note — motion everywhere, text almost nowhere — went to the
decision board as Round 15.3 with three live animated options, per the
storyboard-first methodology.

## 24 Nov 2026 — Round 15.2 S1: "You already keep highlights."
Guy picked **S1** off the social storyboard (where the ICP actually lives).
A slim centered band now sits between Collections and The Send: three
story-highlight circles in the IG gradient ring (BALI · FOOD · VIEWS),
the line "HIGHLIGHTS ARE SCREENSHOTS ↓ COLLECTIONS ARE PLACES", and the
collection card with the real numbers — "Your Bali — 51 places, ✓ been
to 49 · one link in bio". S2's creator pain is folded into the closing
line ("every 'where was this?' DM is answered by the same link, forever").
Band tints re-alternated so every section keeps its own ground (The Send
→ green, camera roll → paper, carousel → green). The third highlight is
VIEWS, not SUNSETS — no sunset photo exists in our real asset set and we
don't fake one. **S3** (story-ready 9:16 place cards) goes on the product
board as a Round 16+ feature, not a landing claim. LinkedIn stays a
distribution channel, not a page element.

## 24 Nov 2026 — Round 15.1: the sections, rebuilt to Guy's picks
From the storyboard: **1A** — the save section is now the chat comparison
("maps.app.goo.gl/… / which one is this??" against the Prevoya preview card
and "booked for January"), with the context card beneath. **2A** — the
collections section opens on the question the ICP actually gets ("where
should we EAT? any gyms?") answered one minute later with the real proof
line "✓ been to 49 of 51" and real category chips (FOOD 22 · NIGHTLIFE 16
· CAFE 3 · SURF 3 · BEACH 2 · GYM 1). **3A+B** — "It opens like a
premiere": fanned film frames of the ceremony, the live link line, and the
journey rail SENT → 13 OPENED → 3 PLAYED THE FILM → 4 KEPT → ✓ WENT ·
♥ WORTH IT with counting numbers; "counts, never who" removed. **4A+B** —
"Pick the photos. We find the places.": scattered photos continuously dock
onto their found-place rows (Bingin Beach, Ulu Fishmarket — FOUND ·
STAMPED), each photo landing with a green highlight frame on the place it
belongs to. Craft pass shipped with it: one section rhythm
(clamp 64–96px top), normalized inner margins, dead CSS removed.

## 24 Nov 2026 — The landing comes alive (Guy: "give it a life")
Below the fold, motion and flow: every section's elements now arrive as a
small choreography when it enters the screen (kicker, headline, demo pieces
in sequence; the save card's flag pops last) — with a catch-up guard so a
fast scroll can never leave a section blank. The echo's real counts (13 ·
3 · 4) count up when seen. Alternating soft green-paper bands separate the
sections. And the "Going to Bali" block became the testimonial moment Guy
asked for: "Real places, really saved" — a slow drifting carousel of ten
real saved places from the shelf, each with its real photo (display-time,
server-cached), its review-sourced line, and its area — Tanah Lot and
Warung Sunny beside La Shuk and Buti & Co. from Dizengoff, ⚑ KEPT. It
pauses on hover, off-screen, and on hidden tabs; reduced-motion gets a
still, scrollable row. The Bali shelf CTA now closes that section.

## 24 Nov 2026 — The landing shows, not tells (Guy's phone notes)
Guy phone-proved the new landing but ruled the below-fold read "like a photo
album app" — the magic ease, the context, and the social loop weren't
demonstrated. Four real-element demos now carry them, all honest: **the
save** — a shared Maps link visibly becomes a full place card (Saltwood
Bingin with its real category, area, price range, review-sourced
one-liner, tags, and Maps button) flagged "saved to Your Bali"; **the
collections** — real cards (Your Bali 51 places · 8 areas with its live
link line; Your Tel Aviv just started); **the echo** — the sender's view
with the real counts (13 opened · 3 played · 4 kept) and a friend's
return: "Amok Sunset · from your gift, two weeks later · ✓ been ♥ worth
it"; **the import** — three photos visibly becoming found, stamped
places above the steps. Counts-never-who stays stated under the echo.

## 24 Nov 2026 — Round 15 SHIPPED: the new landing — postcard daylight
Guy ruled: B wins. prevoya.app's front page is now the daylight world built
around the scroll-story hero: scattered real discoveries gather into YOUR
BALI, condense into one link, open as the gift, and the page settles on
"Never lose a place you discover" with the ink CTA. Below the fold, the
page the audit asked for: collections-like-highlights (replacing the
"In research" destinations board), the camera-roll import in three plain
steps, the Bali shelf as a strength ("no account needed"), and the honesty
strip (free · no password · save first). Gone for good: the flight board,
the boarding-pass section, and "FOR SLOWMADS". The old auth modal left the
landing — Log in and Open app both go to the app, which owns sign-in.
Land analytics kept. Flick test 4/4, console clean, reduced-motion and
no-JS get the settled page. Next: Round 16 — app shell, gift page, and
shelf follow into the daylight world, examples first.

## 24 Nov 2026 — Round 15-D·B: the scroll story in daylight
Guy loved the scroll story and called for it in direction B's world. Live at
prevoya.app/x/15db/ — same four beats and the same engine, reskinned as
postcard daylight: sand-paper canvas, ink text, sea-green accent, the photos
as white-bordered prints, the chat bubble in daylight green, the CTA in ink.
Both skins now stand side by side (/x/15d/ night, /x/15db/ daylight) so the
visual-world call is made on the same moving story. Flick test passed 4/4.

## 24 Nov 2026 — Round 15-D: the scroll story, a working demo
Live at prevoya.app/x/15d/ (unlinked, noindex). After studying the
"$10K websites" technique (scroll-scrubbed hero video), we adapted it for a
phone-first product: no AI video — the story is real photos and plain DOM
animation, so phones get the full effect (the original technique serves
phones a static image). Four beats scrubbed by scroll, forward and backward:
scattered discoveries (camera roll, screenshots, a Maps star, the 2 AM group
chat) gather into YOUR BALI, condense into one glowing link, and the link
opens as the gift — then the page settles on "Never lose a place you
discover" and the CTA. Passed the flick test (every beat fully readable even
at aggressive 360px double-flicks), rests when idle, reduced-motion and
no-JS get the settled page directly. A decision artifact for Round 15, not
yet the landing.

## 24 Nov 2026 — Audit repairs (track A): five fixes from the anonymous visit
An anonymous zero-context visitor walked the site (report on record) and the
five broken behaviors they hit are fixed. **The tour reveals on time** —
sections start appearing before they enter the screen and settle in 0.4s,
instead of staying near-black at normal scroll speed. **The gift shows real
photos everywhere** — every row's real Google photo now loads in the
background right after the page opens (the visitor saw the same stock satay
on a dozen restaurants); photos swap in only once loaded, never a blank or
broken box, and the server now caches photo links for ~a day so a widely
opened gift doesn't re-bill Google per viewer (cold 2.1s → cached 0.24s).
**The ceremony text is readable** — darker shade, faster cross-fade, text
shadow. **The copy stopped overpromising** — "answer 3 questions" became
"answer a few questions" everywhere (the concierge actually asks five).
**A mixed gift stops claiming one destination** — Guy's legacy link carried
a Tel Aviv cafe inside "Guy's Bali"; an unscoped link spanning destinations
is now titled "Guy's places" (contents unchanged — a sent link never changes
under its receiver; per-destination links keep their names).
During the server deploy the gift endpoint returned 401 for ~10 minutes
(a deploy default flipped its public flag); caught and restored.

## 22 Nov 2026 — Signed in always means inside the app
The last of the old chat-first boot is gone: an empty account used to be
redirected to the planning chat on every open (Guy hit it refreshing the
reset test user). Now every signed-in account lands in the app — empty,
gifted, or full. The empty home is a complete first surface (the poem, the
camera-roll door, the shelf), and planning stays a door on Today.

## 22 Nov 2026 — Round 14c: the camera roll is already a collection
A brand-new account's empty home now carries a second door: "just back
from a trip? your camera roll is already a collection." With few stamps,
photos find their places instead of matching stamps: they cluster by where
they were taken, known places match free, and uncovered spots get one live
lookup each (capped at 20 per import). You rule every row — change it,
leave it out, nothing imports silently. One pass builds places, stamps
(dated to the photos) and photos; the gift door lights immediately. A
trip's worth of collecting now takes about three minutes, anywhere.

## 22 Nov 2026 — Round 14b: collections like highlights
From the second destination on, your places read as collections — YOUR
BALI, YOUR TEL AVIV — each a card with real counts and its own gift
status; tap in for the familiar area view scoped to that destination, with
its own gift door. Every collection carries its own standing link (a Bali
gift never drags your Tel Aviv along), and each link's echo shows on its
own card. One-destination travelers see exactly the app as before; links
already sent keep their meaning forever. Received gifts stay their givers'
gold lanes.

## 22 Nov 2026 — Adding a found place now keeps it, and says where
Guy added a Tel Aviv coffee shop from the shelf's Google search and had no
idea where it went. It had landed in the shelf's catalog — added, but not
his. Now the ＋ Add tap saves it to your collection in the same gesture
(the same promise as the paste box), the button answers "⚑ saved to your
places", a line says where it lives ("under Tel Aviv-Yafo"), the shelf
scrolls to the new card already flagged, and the collection shows it
immediately.

## 22 Nov 2026 — Search types smoothly
Guy's phone caught the shelf search freezing on every keystroke. Two
causes, both fixed: filtering while typing re-triggered an entry animation
across every visible card (hundreds of forced layouts per pause — now
typing never animates, and taps animate only the first screenful), and the
first character ran a full-shelf render in the same instant as the
keystroke (now it waits for the typing pause). Measured after: the worst
stall while typing is a single ~44 ms blip.

## 21 Nov 2026 — Round 14a: global, the collection layer
Guy's ruling made real: nothing in the collection layer assumes Bali.
Search carries your words verbatim anywhere on earth; an added place gets
its real destination (a Lisbon cafe files under "lisboa", area Lisboa; Bali
stays Bali with its area model). Gifts ship places from any destination
and name themselves from their own contents. The app's home calls itself
"Your Bali" / "Your Lisboa" / "Your places" by what you actually keep —
title, tab, composer, message, all derived. Brand residue swept ("Prevoya
Concierge" off the landing and the pass). The planner remains a Bali
product for now — that's content (and Round 14b), not architecture.

## 21 Nov 2026 — The weekly K readout, automated
A cloud routine runs every Monday 09:00 (Israel) and reports the funnel —
sends, opens, plays, takes, sign-ups, relay beats, chains — from real
queries only (it says "no data" rather than estimating). Results:
https://claude.ai/code/routines/trig_01WS2FAuZRSKaMU92N824Ah7

## 20 Nov 2026 — Round 13: the relay
Three one-time moments turn a receiver into a sender: **"Yours begins"**
(their first own place), the **lineage line** on their gift door ("began as
Guy's gift — now yours to pass on"), and **"Three keepers — that's a
gift"** (an invitation to send, once, at 3 vouched-for places). No meters
or progress bars — every moment rises once and fades.
Structural change underneath: a gift now belongs to a **user**, not a trip
— someone who never planned a trip can still send one. Also fixed: places
received but not yet made your own can no longer ride in your own gift.

## 20 Nov 2026 — Round 12.5: the receiver's door
A gift receiver signing up used to be thrown into the trip-planning chat
(unskippable, double sign-in) before seeing their gift. Now an account
with places but no trip lands directly on its collection — the giver's
lane open, a banner naming the giver — and planning is an invitation on
Today, never a wall.

## 20 Nov 2026 — Round 12: the received collection
Taken gift places stopped posing as the receiver's own. They live in a
gold lane — "FROM GUY · 46 · a gift" — until ⚑ makes a place truly
theirs. "✕ let this list go" releases the lane (two taps). Received
places never enter the receiver's own gift — no second-hand gifting.

## 19 Nov 2026 — Round 11: the sender's echo
A gift no longer lands in silence: the gift door shows OPENED · PLAYED ·
TOOK — real counts or nothing, never who (the gift page stays anonymous).
Also the global rule took effect: nothing new hard-codes Bali; copy
derives from the trip's destination.

## 19 Nov 2026 — Round 10: the photo import
One pass over the camera roll: pick up to 60 trip photos, EXIF GPS + time
match them to stamped places (auto within 250 m, suggestions beyond),
every row can be changed or left out, uploads run in the background.
A trip's photos become a photo-backed collection in ~2 minutes.

## 19 Nov 2026 — Instant photos
Adding a photo signals instantly: the image appears at once (optimistic),
uploads in the background, and failures say so and roll back. (The iOS
iCloud download wait before our code runs is Apple's, and is said so.)

## 19 Nov 2026 — Real place photos on the gift
Gift pages show each place's real Google photo (resolved at view time with
author credit, never stored) — the sender's own photo always outranks it.

## 18 Nov 2026 — Round 9: the lived collection
"Been there" joined "saved" as collection membership: Your Bali = saved ∪
stamped, with ✓ been marks, area groups, honest counts. The gift grew two
scopes: **keepers** (photos · worth-its · saves — the vouched-for core,
the default) or **everything**. Links already sent never change meaning.

## 16–17 Nov 2026 — Rounds 6–8
**Round 6:** the app opens on Your Bali — the collection is the front
door, every open. **Round 7:** global unlock designed and parked until the
first real gift chains move (Guy's ruling). **Round 8:** the receiver
ceremony — the gift opens as a short film of the sender's places, then
the list, then "start your own collection". (The sender export film —
sharing the ceremony as a video — waits for Guy's call.)

## 8–9 Nov 2026 — The pivot's first two weeks
**Week 1:** the save mechanic — save from the shelf without an account
(buffered, claimed at signup), the paste-anything catcher at /app/save.
**Week 2:** the front-door flip — saves lead the product; landing copy
moved from "AI trip planner" to "save and share places you discover".
