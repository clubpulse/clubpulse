# Missing asset requirements (photography)

The redesign does not block on photography. Each slot below renders as a `PhotoSlot` placeholder (dark Forest slate with the shot brief, caption "Photograph to be supplied") until a cleared file is placed. No photograph is generated, bought or taken from a source whose licence has not been confirmed. The workspace cannot reach Unsplash, Pexels, Pixabay, Wikimedia Commons or Openverse, so a person must obtain and clear files.


> Update (CR-I): the supplied media pack filled seven slots (home hero, home played band x2, Academy, Parents, Safeguarding, Community) with cleared Pexels photographs of nets, equipment and a scorebook. Shots 3, 4, 5, 7, 8, 9, 11, 12, 13 and 15 below (people photography) and the home grassroots and coaching frames are still needed. See `PHOTOGRAPHY_INTEGRATION.md`.

## Rules for every shot

- Adults only unless the junior route in the last section is followed in full. Default is adults only.
- No club logos, crests, sponsor marks or identifiable shirt names or numbers. No named players. No broadcast footage or stills from broadcasts. No images of recognisable professional players.
- Real grassroots settings: village or club grounds, nets, community pavilions. Not stadium crowds.
- Natural light preferred. No heavy grading, no gloss, no composited graphics. No AI-generated or AI-extended images.
- Cricket accuracy: correct kit, grips, stance and field settings. Have a coach check each frame.
- Delivery: original file (JPEG or RAW), at least the minimum pixels below, with EXIF intact, plus the licence record and release forms. We convert and compress.
- Orientation shown is the slot's native crop. Supply a wider original so desktop and mobile crops both work.

## Shot list

| # | Page and slot | Subject | Composition | Orientation | Minimum pixels | Light | People |
|---|---|---|---|---|---|---|---|
| 1 | Home, grassroots section | Club net session at a village ground, bowler in delivery stride, batter at the crease | Low angle from behind the stumps, long lens, shallow depth, whole action readable | Landscape 3:2 | 4000 x 2667 | Daytime, late afternoon | Adults, consented |
| 2 | Home, closing band | Empty club pavilion steps with kit bags and a scorebook | Documentary still life, no people | Landscape 16:9 | 3840 x 2160 | Daytime | None |
| 3 | Analysis hero | Adult batter side-on at the point of front-foot landing in the nets, phone on a tripod in foreground | Camera at hip height, phone in frame to show how a clip is filmed | Landscape 16:9 | 3840 x 2160 | Daytime | Adult, release signed |
| 4 | Analysis, how to film | Phone on a tripod behind the bowler's arm line at a net | Over-the-shoulder view of the set-up, no face required | Portrait 4:5 | 2400 x 3000 | Daytime | None or an adult hand |
| 5 | Academy hero | Coach and adult player with a whiteboard or cones at a nets session | Coach in conversation, ground-level, kit visible | Landscape 3:2 | 4000 x 2667 | Daytime | Adults, releases signed |
| 6 | Academy, lesson band | Close detail of a batting grip on a bat handle | Macro, hands only, no face | Square 1:1 | 3000 x 3000 | Daytime | Adult hands, release |
| 7 | Wellness hero | Adult player sitting on a pavilion step after a net, calm, kit bag beside | Side-on, warm tone, unposed. Nothing implying illness or distress | Landscape 3:2 | 4000 x 2667 | Daytime | Adult, release signed |
| 8 | Wellness, routine band | Warm-up stretch on the outfield before play | Group of adults at distance, no faces needed | Landscape 16:9 | 3840 x 2160 | Early morning | Adults, releases |
| 9 | Community hero | Club members and volunteers at a teas table or scoring hut | Candid, readable faces optional, everyone adult | Landscape 3:2 | 4000 x 2667 | Daytime | Adults, releases signed |
| 10 | Community, fixtures band | Scorer's hut and scoreboard at a small ground, match in background | Wide, no readable names | Landscape 16:9 | 3840 x 2160 | Daytime | None readable |
| 11 | Players page hero | Adult player walking out to bat, helmet on, back or three-quarter view | Back view acceptable, no readable names or numbers | Portrait 4:5 | 2400 x 3000 | Daytime | Adult, release |
| 12 | Coaches page hero | Adult coach reviewing a phone clip with a player at the nets | Over-shoulder, phone screen not legible | Landscape 3:2 | 4000 x 2667 | Daytime | Adults, releases |
| 13 | Parents page hero | Adult volunteer and a parent at a ground gate or sign-in table | No children in frame | Landscape 3:2 | 4000 x 2667 | Daytime | Adults, releases |
| 14 | Safeguarding | Ground noticeboard, clean and legible generic safeguarding poster (written by ShiftUp, no real club details) | Flat on, no logos | Landscape 4:3 | 3200 x 2400 | Daytime | None |
| 15 | About and Our Story | The founders at a net or pavilion, only if they wish to be shown | Documentary, adults only | Landscape 3:2 | 4000 x 2667 | Daytime | Subjects' own consent |

## Licensing guidance

On the licence page for every candidate, confirm and record:
1. The exact licence name and version, and a link to the licence deed.
2. That commercial use is allowed, and that use in a paid product's marketing is not excluded.
3. Whether attribution is required, the exact credit wording, and where it must appear. We place credits in the page footer credits line and in the register, and never crop or hide them.
4. Whether modification (cropping, resizing, colour grading, compression to WebP) is permitted, and whether a derivative must carry the same licence.
5. Whether the photographer held model releases for every identifiable person, and whether any person is under 18. If it cannot be shown, do not use the image.
6. That it does not include third-party marks (club crests, brands, sponsor boards) or private property restrictions.
7. The date, the URL, the creator and the licence text copied into the register at the time of download. Licence pages change.

CC BY-SA 4.0: it allows commercial use but requires attribution and that adaptations (including a crop or colour grade) are shared under the same licence. For a marketing page this creates a share-alike obligation on the adapted image, not on the surrounding site. Recommendation: avoid CC BY-SA for hero imagery and prefer commissioned photography or a licence without share-alike (CC BY, CC0, or a paid commercial licence). If a CC BY-SA image is still wanted, it needs an owner or legal decision first. The previously identified Highgate ground files remain candidates only.

Rights and pre-clearance preferred route: commission a local photographer, with a written licence that grants ShiftUp perpetual commercial use, edits and sublicensing, plus signed releases.

## Junior route (only if the owner wants juniors shown)

Not required for the redesign and not assumed. If wanted: a written guardian consent specific to marketing use, the child's own agreement where appropriate, club safeguarding lead approval, no names, no identifying kit details, no location tags, and a removal process. Absent all of these, no junior appears. Existing `coaches-hero.jpg` appears to show a junior and is blocked until then.


## Placement table (every PhotoSlot in the code)

Every slot renders a dark Forest slate labelled "Photograph to be supplied" with the subject and spec until a file is supplied. To go live: put the cleared file at `public/site/photo/<slot-id>.jpg` (convert to WebP if preferred), then pass `src="/site/photo/<slot-id>.jpg"`, `alt` and `credit` to that `<PhotoSlot>`. The slot's `position` prop sets the crop focus. Every slot below also follows the universal rules above: adults only unless stated, no club logos or crests, no named players, no broadcast footage or stills, no stock or AI-generated images.

| Slot id | Page | Slate headline | Subject and composition | Orientation | Minimum pixels | People and consent | File to drop in |
|---|---|---|---|---|---|---|---|
| `home-hero-nets` | Home | Bowler at club nets, late afternoon | Bowler in the delivery stride at a club net session, late afternoon, pavilion and boundary rope behind, side-on | Portrait 4:5 (ratio 4/5) | 2400 x 3000 | Adult or fully released | `public/site/photo/home-hero-nets.jpg` |
| `home-played-green` | Home | Village green on match day | Wide: pavilion and sightscreen visible, fielders small in frame | Landscape 3:2 (ratio 3/2) | 4000 x 2667 | Adults or no identifiable faces | `public/site/photo/home-played-green.jpg` |
| `home-played-coaching` | Home | Coach and junior at nets | Coach and junior at nets, from behind, no face | Portrait 4:5 (ratio 4/5) | 2400 x 3000 | JUNIOR CONSENT REQUIRED (parent release plus club permission); otherwise use adults | `public/site/photo/home-played-coaching.jpg` |
| `home-played-scorebook` | Home | Scorebook at the boundary | Hands on a paper scorebook at the boundary edge, tea urn blurred behind | Square 1:1 (ratio 1/1) | 3000 x 3000 | Hands only, adult | `public/site/photo/home-played-scorebook.jpg` |
| `home-story-record` | Home | Phone set up behind the bowler | Phone on a tripod behind the bowler's arm at a club net, run-up in view | Landscape 16:10 (ratio 16/10) | 3840 x 2400 | No identifiable faces | `public/site/photo/home-story-record.jpg` |
| `home-community-tea` | Home | Tea at the boundary edge | Players and families at the boundary edge during tea | Landscape 3:2 (ratio 3/2) | 4000 x 2667 | Adults or no identifiable juniors | `public/site/photo/home-community-tea.jpg` |
| `home-grassroots-nets` | Home | Club nets at dusk | Wide club net session at dusk, coach and players at adjacent nets | Portrait 4:5 (ratio 4/5) | 2400 x 3000 | No identifiable juniors | `public/site/photo/home-grassroots-nets.jpg` |
| `analysis-recording-nets` | Analysis | Phone on a tripod at a club net | A phone on a small tripod beside a practice net, level and side-on to the bowler's arm, bowler mid-delivery in evening light | Landscape 3:2 (ratio 3/2) | 3600 x 2400 | Adults only, or no people | `public/site/photo/analysis-recording-nets.jpg` |
| `academy-drill-nets` | Academy | A drill, set up at the nets | A club batter working through a drill in a practice net: cones or a target on the pitch, a coach or team-mate looking on | Landscape 16:10 (ratio 16/10) | 3840 x 2400 | Adults only | `public/site/photo/academy-drill-nets.jpg` |
| `academy-pathway-outfield` | Academy | Learning the game at the club | A small group of club players taking part in a coaching session on the outfield: a coach explaining a field setting with a ball in hand | Landscape 21:9 (supply 3:2 original) (ratio 21/9) | 3600 x 1543 crop minimum | Adults only | `public/site/photo/academy-pathway-outfield.jpg` |
| `wellness-warm-up` | Wellness | Warm-up on the outfield | Club players warming up before a Saturday fixture: stretching, light jogging, a ball thrown between pairs, early light | Landscape 21:9 (supply 16:9 original) (ratio 21/9) | 3840 x 1646 crop minimum | Adults; faces optional | `public/site/photo/wellness-warm-up.jpg` |
| `community-hero` | Community | The club on a Sunday afternoon | Adult club members at their own ground after a match: a scorebook, tea on a trestle table, a few players sitting on the boundary rope | Landscape 4:3 (ratio 4/3) | 3200 x 2400 | Adults only; written releases; no club crests | `public/site/photo/community-hero.jpg` |
| `players-hero-nets` | Players | Club net session, evening | An adult club player batting in a practice net in evening light, shot from behind the bowler's arm | Portrait 4:5 (ratio 4/5) | 2400 x 3000 | Adult; model release; no club logos | `public/site/photo/players-hero-nets.jpg` |
| `players-coaching-nets` | Players | A club coach and an adult batter at the nets | A club coach and an adult batter in conversation beside a net, bat in hand, kit bags on the grass | Portrait 4:5 (ratio 4/5) | 2400 x 3000 | Adults; both released | `public/site/photo/players-coaching-nets.jpg` |
| `coaches-hero-nets` | Coaches | The coach at the net | A club coach at the side of a practice net watching a batter, squad warming up on the outfield behind, late-afternoon light | Landscape 21:9 (supply 3:2 original) (ratio 21/9) | 4200 x 1800 crop minimum | Adults; releases | `public/site/photo/coaches-hero-nets.jpg` |
| `parents-hero-club-nets` | Parents | Saturday morning at the club nets | A club net session seen from behind the netting at the boundary, kit bags and a parent watching from a distance. No identifiable child | Portrait 4:5 (ratio 4/5) | 2400 x 3000 | Adults or kit only | `public/site/photo/parents-hero-club-nets.jpg` |
| `safeguarding-nets` | Safeguarding | Club nets, in daylight, with a parent watching | A parent or guardian standing behind a net while a coach works with players. Adults only, or children from behind with no face, name or club identifier | Landscape 3:2 (ratio 3/2) | 3600 x 2400 | JUNIOR CONSENT REQUIRED where any junior is identifiable | `public/site/photo/safeguarding-nets.jpg` |
| `about-club-saturday` | About | A grassroots club on a Saturday | Adult club cricketers at their own ground: scorebook, tea on a trestle table, players on the boundary rope | Landscape 16:10 (ratio 16/10) | 3600 x 2250 | Adults; written releases; no crests | `public/site/photo/about-club-saturday.jpg` |
| `our-story-clubhouse` | Our story | The clubhouse after a home fixture | Scorebook, kettle and team sheet on a clubhouse table; the square visible through the window. No people required | Landscape 21:9 (supply 3:2 original) (ratio 21/9) | 4200 x 1800 crop minimum | None required | `public/site/photo/our-story-clubhouse.jpg` |

The numbered shot list above is the original wishlist; the placement table is authoritative for what the code now asks for. Home slots belong to the homepage workstream and are listed here so one list covers the site.
