# Atlas event schema and versioned pilot

## Source rule (owner decision, 2026-12-27)

Wikipedia is the single source of truth for the atlas. This replaces the earlier
mix of papers and institutions, and it replaces human editorial review.

- Every record cites one or more English Wikipedia articles, each with the
  revision that was checked. The validator rejects any other source.
- The agent that writes a record checks it against the article: date, place and
  every claim in the summary and caption. `review.result` says whether the record
  already agreed or was corrected. A claim the article does not make is removed.
- Where the article reports a live disagreement, `dispute` says so in one short
  line and the card shows it as "Not settled". Do not pick a side. Records marked debated or
  contested must have one. Disputed borders follow the same rule.
- Use the article for facts and write the words fresh. Do not paste its text.
- Check map positions against the place name. The Maotianshan Shales article gives
  a position in the Pacific, so that one was not used.

All 64 events were checked this way on 2026-12-27: 22 agreed, 42 were corrected
and 24 carry a dispute line. Sections below that mention other sources or pending
editorial review describe earlier versions.

The invented events of Totally Fake News are outside this rule and outside the
dataset. See "Totally Fake News" in `timeline-of-everything.md`.

## Countries and borders (2026-12-28)

`fixtures/countries-v1.json` holds 206 records and `fixtures/borders-v1.json`
holds 100. With Haiti, which was already in the pilot, there is a founding event
for each of the 193 UN members, Vatican City, Palestine and ten places with
limited recognition or free association: 205 in all. China and Morocco have two
events each.

- The date is the one the country's own article gives for independence or
  formation. Where a country is older than any such date, the record uses one
  founding step that the article names, is marked debated or approximate, and
  the dispute line names the others.
- Where two Wikipedia pages give different dates, the card shows both.
- 96 of the 306 records carry a dispute line. Live border and status disputes
  come from "List of territorial disputes" and "List of states with limited
  recognition". They say who claims what and stop there. Places whose statehood
  is itself in dispute are marked contested, whichever side they are on.
- Most pins stand at today's capital, and `place.meaning` says so.
- Search for "country formation" or "border change" to list a set.
- All 306 records have a picture. Flags are avoided. Where a place or a border is in
  dispute, the picture is a landscape, a town or a document, not one side's map.

Pins that would sit on top of each other are thinned on the map, and the chosen
one always stays. The time ruler and search still reach every event.

## People (2026-12-28)

`fixtures/people-v1.json` holds 374 people, from Narmer (about 3100 BCE) to
Lionel Messi (1987). With Marie Curie and Ibn Khaldun, already in the pilot, the
People layer has 376.

- The set comes from Wikipedia's level 4 list of vital people, 1,908 articles on
  this date, chosen to spread across regions and eras rather than taken in list
  order. Freddie Mercury and Marsha P. Johnson are the only two from outside it.
- 134 records are in Asia, 110 in Europe, 67 in North America and the Caribbean,
  42 in Africa, 15 in South America and 6 in Oceania. South America and Oceania
  are thin and come first in the next batch.
- Most records are births. Where no useful birth date survives, the record is
  what the person is known for, such as Boudica's revolt.
- Dates, places and captions follow the person's own article. Claims that go
  beyond its introduction were looked up in the article text, and the ones not
  found there were rewritten.
- 48 records carry a dispute line: rival birth dates or birthplaces, and people
  whose life or authorship is debated.
- A day before 1582 is written as the article gives it. `isoGregorian` is left
  out unless the date was converted and `time.original` keeps the source date.
  Records for countries and borders were brought into line with this.
- A pin that is not on the birthplace says so in `place.meaning`, or the place is
  a `region`.
- All 374 records have a picture. Where no likeness from life is known, the card
  says that it shows a later portrait, a statue, a coin or a tomb.

## Animals (2026-12-28)

`fixtures/animals-v1.json` holds 233 animal events, from sponges (about 800
million years ago) to the release of Spix's macaws in 2022. All sit on the Life
layer, extinctions included, so the Disasters layer stays for mass extinctions.

- Every record has the category `animals` and one of `evolution` (123),
  `extinction` (55), `conservation` (27: discoveries, rescues and returns),
  `domestication` (23) or `human evolution` (5).
- The set is a chosen spread of well-known animals across eras and continents,
  not a complete list of anything.
- A fossil range is written as a range, from the introduction or the fossil range
  box of the animal's own article. Where the article names only a geological age,
  such as the Maastrichtian, the age's own article is a second source.
- Relatives are described as branches. No caption calls one animal a step on the
  way to another.
- A fossil older than 5 million years has no pin. The place says where fossils are
  found today and is marked as needing reconstruction. Younger records may have a
  representative point, and `place.meaning` says what it shows.
- 37 records carry a dispute line, such as rival identities for a fossil or a
  species that may not be gone.
- Yak, reindeer, Bactrian camel, rabbit, ferret and honey bee domestication were
  left out, because no usable date was found in their articles.
- All 233 records have a picture. The card says when it shows a fossil, a skeleton,
  a museum specimen, an artist's reconstruction or a living relative.

## Wars and disasters (2026-12-28)

`fixtures/conflicts-v1.json` holds 209 wars, battles, sieges, revolts and mass
killings, from Jebel Sahaba (around the 12th millennium BCE) to the wars that are
still being fought. `fixtures/disasters-v1.json` holds 168 earthquakes,
eruptions, floods, storms, droughts, famines, epidemics and impacts, from the
Zanclean flood to Hurricane Melissa in 2025.

- `conflict` records now have a Wars layer of their own. The Disasters layer keeps
  disasters and mass extinctions.
- The first category is `conflict` or `disaster`, and the second says which kind.
- The tone is `plain` or `solemn`, never `dry`. The validator refuses a dry caption
  on either category.
- Death tolls are the ones in the article. A wide range is given as a range, and a
  disputed one goes in the dispute line. 78 records carry one.
- A war that is still going has an end of 2026, the year it was checked, and its
  caption says so or its sentence says only when it began.
- Live wars and disputed borders name each side's claim. No caption decides one.
- Dates before 1582 stay as the article gives them. The Great Storm of 1703 and the
  1692 Jamaica earthquake keep their Old Style dates, so they have no
  `isoGregorian`.
- A war gets one pin, on a town or battlefield that `place.meaning` names. It is not
  the extent of the war.
- Coverage is thinnest for Africa before 1500, the Americas before 1500 and Oceania.
- Discoveries and cultural events, the rest of Conductor t-007, are not in here.
- All 377 records have a picture. None shows the dead, the wounded or people in
  distress. For massacres and famines it is a memorial, a place or a document.

## Discoveries and inventions (2026-12-28)

`fixtures/discoveries-v1.json` holds 275 discoveries, inventions, tools, crops,
scripts and archaeological finds, from the Lomekwi stone tools about 3.3 million
years ago to Chang'e 6 in 2024. The atlas now has 1,629 checked events.

- The first category is `discovery` and the second is the field, such as `medicine`
  or `writing`. All of them land on the Ideas layer.
- When more than one person has a claim to being first, the caption names them or
  the dispute line says so. No record picks a winner. 34 records carry a dispute line.
- An archaeological find is dated to the find. A made object is dated to its making.
- A range means that the thing took that long or that the date is only known to lie
  inside it. The summary sentence says which.
- Things that happened on the Moon carry Moon coordinates. Other places off the
  Earth have no pin.
- When a place is only known as a country or region, `place.meaning` names the
  town where the pin sits.
- Details that came from a second article name it in `sources`.
- Europe has 121 of the 275 and North America 54. Oceania, the Americas before 1500
  and Africa outside Egypt are thin.
- All 275 records have a picture. When it is not the original, the card says so, for
  example "the inventor", "modern replica" or "a later copy".
- Cultural events have their own file, described below.

## Cultural events (2026-12-28)

`fixtures/culture-v1.json` holds 323 events in art, architecture, writing, music,
religion, theatre, dance, film, television, games and sport, from the carved
figures of about 42,000 years ago to Squid Game in 2021. The atlas now has 1,952
checked events.

- The first category is `culture` and the second is the field, such as `music` or
  `religion`. They have a Culture layer of their own. A record whose first category
  is something else stays on its old layer, so the Jikji is still under Ideas.
- A book, song or film is dated to its publication or first showing, a building to
  its building years, and a tradition to the period in which it took shape.
- A sacred text or founder is dated the way the article dates it. What believers
  hold is given as what they hold, in the caption or the dispute line. No record
  decides whether it is true.
- 30 records carry a dispute line, for dates, authors or live matters such as the
  status of Tibet and of the hill under the Dome of the Rock.
- When a work belongs to a whole country or language, `place.meaning` names the
  town where the pin sits.
- Europe has 118 of the 323, Asia 89 and North America 67. South America has 18,
  Oceania 13 and Africa 36.
- All 323 records have a picture. See "Pictures" below.

## Historical states and Indigenous histories (2026-12-29)

`fixtures/states-v1.json` holds the beginnings of 1,224 historical states,
from the list of named territories in Cliopatria, and 98 events in the histories of
Indigenous and non-state societies in the Americas, the Arctic, Australia, New Zealand
and the Pacific.

- Cliopatria only says which names to look up. Every date comes from Wikipedia. A name
  is left out when its article gives no beginning, when it covers a wider subject, or
  when the atlas already has the event.
- The categories are `states` with `historical state`, and `civilization` with
  `Indigenous history`. Both land on the layer for states and societies.
- A founding legend is told as a legend, and the dispute line says how sure the date is.
- Pins stand at the capital or main town. Otherwise the place is a `region` and
  `place.meaning` says what the pin shows.

## Migration, trade and travel (2026-12-29)

`fixtures/migration-v1.json` holds 170 events: 100 about people on the move, from the
first humans outside Africa to the refugees of the 2020s, and 70 about trade routes,
goods, ships, railways and travelers. All land on the Journeys layer.

- Slavery, expulsion and flight are told plainly, with a solemn tone.
- A movement over a wide area gets a `region` and one pin, and `place.meaning` says
  what it shows. No route is drawn, because the articles give no exact lines.

## More people and wars, and one event per moment (2026-12-29)

407 more people, thin regions first: Latin America and the Caribbean, Africa,
Oceania and Asia, with more women and more lives before 1850. 141 more wars,
sieges, revolts and peace agreements, most of them outside Europe.

An event is told once. When a person's moment is also a state's, a war's or a
work's, one record stays, and the ID of the other one points to it in
`LEGACY_EVENT_IDS`, so saved events and links keep working.

## Past climates, culture and deep time (2026-12-29)

Disasters now include 31 climate episodes, on the Earth and Moon layer. Culture
has 135 more events, thin regions first. Deep time has 133 more: life, plants,
fossil sites, supercontinents, mountains, impacts, hominins and the Solar
System. A deep-time pin marks today's place of the rocks or fossils, and the
card says so. Events without a place on Earth have a symbolic pin that names
what it shows.

## Society, animals and plants (2026-12-29)

`society-v1.json` is new: 138 events on law, rights, the end of slavery, labor,
money, health, schools, cities and protest, on the layer for societies. The
animals have 117 more, 24 of them on plants and crops. A crop's origin is told
only where an article gives a date or a range for it.

## Inventions and journeys, and the first full set (2026-12-29)

127 more discoveries and inventions, half of them from before 1700. The journeys
have 124 more in the thinnest places: Antarctica, Oceania, South America, Central
Asia and Siberia, Africa south of the Sahara, and the Arctic. That completes the
first full set of about 5,000 events.

## Pictures (t-007)

- A record's picture is a file on Wikimedia Commons. `image.page` is its file page,
  and `commonsPicture` in `eventAdapter.ts` turns that into the address the card
  loads. Pictures load from Wikimedia and are not copied into this repository.
- `image.status` is `viewed` only after someone has looked at the picture and read
  its license and credit on Commons. Files that exist only on Wikipedia itself are
  there under fair use, so they are never used.
- `image.shows` is `subject` when the picture is the thing the event is about. When it
  is something else, such as the place today, a later copy or the writer, it says so in
  a few words, and the card prints those words on the picture. Most works after 1930
  are still in copyright, so their cards show the maker, a performer or a place.
- The card shows the whole picture, uncropped, with its credit and license on it.
  Round marks on the ruler and thumbnails in lists are cropped.
- A Kind Robots illustration wins over a sourced picture. Events drawn as a full-stage
  scene keep the illustration or stay without a picture.
- Muhammad is not depicted. The Hijrah card shows a mosque in Medina.
- Every record has a checked picture or an illustration of ours, except two pilot
  records, Cascadia and Adwa. New records come with a picture.
- A picture of a person is always an unedited file from Commons. Nobody's picture is
  altered here.

Conductor timeline-of-everything/t-003. Source: conductor research/trial-events.json
and FEASIBILITY.md (33 source-checked records). This is a private atlas and is not
published. The admin atlas now uses the 33-record validated dataset, retaining the five distinct
illustrated prototype drafts. All remain private, with review status visible.

- `schema.ts` validates untrusted JSON, rejects duplicate IDs and exact duplicate
  title/time/place fingerprints, sorts by start/end/ID, and exports stable JSON.
- `fixtures/pilot-v1.json` holds dates, coordinates, Wikipedia sources, image
  credit/license/subject, confidence and check results. Each event has an
  explicit onward-reading link. No source images are downloaded.
- A source-checked record may enter an internal editorial preview only if its
  picture was viewed and no editorial decision is pending. Rejected, missing,
  or unresolved rights are never silently promoted. Tupaia's chart credit is
  flagged for clarification, as the pilot memo requests.
- Existing prototype IDs are not canonical pilot IDs; t-004 must migrate bookmarks
  explicitly rather than reusing an ID for a different event.
- A geographic point here can be evidence at its modern findspot, NOT its
  prehistoric position. Do not display it on a paleogeographic reconstruction
  until rotated with a versioned model. Routes marked direction-only have no
  fabricated vertices. Geometry is optional, and explicit points, lines and
  closed polygons require frame, source, version, attribution and license.
- Date display, source calendar and signed year range are separate. Gregorian
  year fractions use UTC-style day fractions, no JS Date or timezone; year zero
  is internal only. Historical calendar conversions are recorded from research,
  not recalculated by guessing. Precision and bounds are retained.
- Run `npx tsx --test tests/timelineOfEverythingSchema.test.ts` to exercise
  the schema and pilot data. Expansion and public approval are separate tasks.

## t-004 vertical slice

The adapter preserves the 33 pilot IDs, remaps 12 prior illustration/bookmark IDs,
and retains five distinct illustrated prototype drafts rather than dropping their
work. Art from Kind Robots is labeled illustration; externally sourced pictures
carry their credit and license and are shown only once viewed. Draft and
pending records are explicitly labeled; no final editorial approval is implied.

Moon observations suppress Earth basemaps. Early dates without sourced maps use
a labeled scene or neutral backdrop. Modern evidence coordinates are not drawn
as ancient positions on plate-model maps; approximate regional and migration
points are marked as such. Historical borders are not drawn.

Time navigation now opens at the beginning, supports absolute start/today,
date and era jumps (BCE, CE, BP, YYYY-MM-DD), distinct adaptive time steps and
event steps, and configurable playback speed. Earth map zoom is independent
from time zoom and uses the same projection scale/offset in pins, WebGL and
software fallback. Compass direction and regional focus remain adjustable.

Lunar textures, full historical borders, reconstructed positions and
comprehensive real-device browser QA are later tasks.

## t-005 deep-time expansion, private draft

The immutable 33-record pilot is joined with `fixtures/deep-time-v1.json`
(29 source-backed records, three of which replace illustrated prototype drafts).
The combined atlas contains 62 canonical records plus two remaining prototype
drafts. Dates use the same fixed 1950 BP epoch. Fossil occurrence ranges are
evidence bounds, not exact speciation or extinction dates. Source links and
caption wording were checked against institutional and research references;
independent editorial review and individual image rights/delivery are pending.
Three illustrations and their bookmark aliases carry forward; no new source
image is claimed as viewed or cleared. In particular, the unsupported
Chengjiang reconstructed pin is removed.

The existing PALEOMAP-derived 540–10 Ma raster samples carry explicit local
sample IDs and source/credit; upstream exact rotation model revision is not
known. We label the nearest discrete sample and distance in time, not a
simulated or interpolated coast. The ice-age layer is a fixed sea-level
scenario, not an ice-sheet model. Modern coastlines from older dates are
orientation only; no map before coverage. These are not new geological
reconstructions, nor are their uncertainty labels quantitative error bars.
Historical plate interpolation, pre-540 Ma coverage and individual licensed
pictures remain outstanding; avoid fabricated locations to fill gaps.

## Audit of the first 5,000 events

`npx tsx scripts/timeline_gap_report.ts [countries.geojson]` prints events by
era and region, events by era and layer, what the records hold, and pins that
lie far from the country their label names. Run it before and after each batch.

On 2026-12-29 two separate readings against Wikipedia tested 487 events. In a
random sample of 161, 129 had nothing to correct and 3 stated something the
article contradicts. In 326 more, chosen because their text uses an absolute
word such as "never" or "nobody", 27 needed a correction and 5 of those were
contradicted.

On 2026-12-29 and 30 the other 4,547 events were read a second time. Each card
was set beside the live text of its article: the opening, the fact box and the
sentences that best match the card, with a search of the whole article where
those did not settle a claim. So most articles were not read from end to end.
The eight stretches of the set with the fewest corrections, 947 events, were
then read once more. In all, 796 events were corrected:

| Worst fault found                         | Events |
| ----------------------------------------- | ------ |
| Contradicted by the article               | 152    |
| A detail the article does not give        | 173    |
| Told as more certain or larger than it is | 139    |
| A rival date or account left out          | 233    |
| Wording or a pin note only                | 99     |

What is left was measured with a random sample of 120 of the 4,547, read a
third time after the main corrections and before the eight stretches were read
again. In 102 nothing needed changing. Four stated something the article
contradicts, five gave a detail it does not support, and the rest were a
missing rival date or a word too strong. All 18 were corrected. By that measure
about 3 in 100 events still hold a wrong detail (between 1 and 8 in 100, given
the size of the sample), and about 1 in 7 could be more exact or say more about
what is not settled. Each further reading finds less, but it does find
something.

## Guided tours

`tour.ts` holds three tours from the Big Bang to today: 76 chosen stops, about 250
stops spread evenly over eras, regions and layers, and every event. The same
data always gives the same tour. Each stop is held for as long as its words take
to read, a card opens each chapter, and the map moves to the event and comes
closer when the place is a point. A tour can be paused, skipped, stopped and
moved to any stop, at four speeds. Playback runs on a timer and never waits for a
picture. With reduced motion, the map jumps instead of gliding.

`npx tsx scripts/timeline_tour_export.ts OUT [tour] [stops]` writes the shot
list, timed captions, credits, chapter marks and ffmpeg playlist for a private
video. The frames are screenshots of the atlas. A sample of 20 stops was made
this way on 2026-12-29. Nothing is uploaded.

## Speed, accessibility and limits

`node --expose-gc --import tsx scripts/timeline_benchmark.ts` times the data work
without a screen, for the real set and for a synthetic set of 20,000 events made
by repeating it with shifted dates. On 2026-12-29:

|                      | Real set       | Synthetic set  |
| -------------------- | -------------- | -------------- |
| Events               | 5,034          | 20,000         |
| Data, compressed     | 1.4 MB         | 5.7 MB         |
| Memory held          | 14 MB          | 55 MB          |
| Read the data        | 21 ms          | 98 ms          |
| Check every record   | 27 ms          | 133 ms         |
| Make the events      | 10 ms          | 40 ms          |
| Filter               | 1 ms           | 2 ms           |
| Search "new zealand" | 3 ms           | 8 ms           |
| Spread the pins      | 2 ms for 1,191 | 8 ms for 4,664 |
| Plan the long tour   | 6 ms           | 44 ms          |

The components were then driven in a browser at 1440 by 900, in a test build
outside the site. Script time for one step, median and 95th percentile:

|                      | 5,034 events | 20,000 events |
| -------------------- | ------------ | ------------- |
| Choose an event      | 7 ms, 16 ms  | 11 ms, 22 ms  |
| Move through time    | 6 ms, 14 ms  | 12 ms, 20 ms  |
| Change the time span | 28 ms, 37 ms | 88 ms, 94 ms  |
| Move the map         | 3 ms, 5 ms   | 6 ms, 8 ms    |
| Search               | 11 ms, 49 ms | 16 ms, 84 ms  |
| Page memory          | 128 MB       | 239 MB        |

That browser has no graphics chip, so painting took 40 to 200 ms a frame and says
nothing about a real device. A slow phone has not been tried. The first visit
downloads about 1.7 MB of script and data. The admin page loads the atlas
separately, so the rest of the site does not carry it.

What keeps it quick: pins that would overlap are grouped on a grid and the pin
says how many it stands for, the ruler draws at most 24 spans, and only events in
the chosen time are drawn at all.

The same build was checked with axe-core on the card, map, search, layers, view,
tour, saved and chapter screens, with no violations left. When the map holds
more than 12 pins, they leave the Tab order and the ruler, search and the earlier
and later buttons reach every event. An automatic check finds only some faults,
and nobody has tried the atlas with a screen reader.

Known limits:

- 22 events have no fitting free picture.
- The event map starts 540 million years ago. Older times show an illustration.
- Oceania, Antarctica and the early Americas are thin.
- 119 historical states in the Cliopatria list have no event.
- The signed-in page, account sync and the report queue have been tested in code
  only, not on the live site.
- Pictures load from Wikimedia, so one can vanish. The card then shows its text.

Growing past this size: up to about 10,000 events the single download is fine.
Beyond that, split the data by chapter and load a chapter when the time bar gets
near it, with a small index of titles and dates for search and the ruler. Nothing
here costs money to run: the data ships with the site and there are no paid
services. The cost of growth is reading, not computing.
