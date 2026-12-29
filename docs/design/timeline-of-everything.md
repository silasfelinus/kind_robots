# A Timeline of Everything: atlas design

Design record for conductor `timeline-of-everything/t-002`. The prototype is at
`/admin/timeline-of-everything`. Later tasks (t-004 onward) build on these components.

## The idea in one line

The map is the stage, the date is the headline, and one control deck under them holds all of time.

## Rules the screen follows

1. **The map says how sure it is.** A surveyed coast is a crisp inked line with relief. A
   reconstructed continent has a soft edge, no relief, and today's coasts drawn faintly inside it so
   people can find home. A time with no known map gets no map: a full-screen illustration takes its
   place and says so. The line under the date always names which of the three you are looking at.
2. **No fixed centre.** The map turns to put the current event in the middle. People can pin the
   Pacific, Africa, the Americas or Asia instead, and one tap puts south at the top.
3. **Land at its true size.** Equal Earth is the default. Phones start on a globe, because a flat
   world map on a phone is a thin strip. Either can be chosen at any size.
4. **Only show what belongs to this map.** A pin appears only if its place was worked out for the map
   on screen. There are no borders.
5. **Time has two scales.** The ruler is linear and zooms from billions of years down to twenty. The
   coloured strip is ten equal chapters of very unequal length. Chapter colours tint the deck and
   stage. Paleozoic, Mesozoic and Microbes use the familiar geological chart colours.
6. **Picture first, one or two sentences after.** Each event has one picture (labelled as an
   illustration, or credited), a date, how firm that date is, and a link to its source. The joke is never on
   people who were hurt.

7. **Spans are bars, moments are marks.** An event with an end date (Caral) draws a bar along the ruler
   from its start mark. An event with no picture keeps its card, without the picture.

## Asked for by the research pilot, for t-003 and t-004

- **What the picture shows:** the caption chip on the picture carries it ("Kind Robots illustration", or
  "Place today", "Later copy" and the like on a real picture), with the credit and license under it.
- **Solemn events:** same card and type. The text simply has no joke, as with Haiti and Tambora here.
- **Moon events:** the stage shows a Moon globe through the same renderer, with its own map file.
- **No border data:** borders are off by default. When someone turns them on for a year that has none,
  the line under the date says "No border records for this year".

## Totally Fake News

Asked for by Silas on 2026-12-28: absolutely fake events, for fun, with art, that can be switched on and
off. The switch is the last thing in the Layers menu, is off until someone turns it on, and is remembered.
When it is on, its list sits under the switch and its events join the map, ruler, search and playback.

- Fake events live in `utils/timelineOfEverything/fakeNews.ts`. They are never in `fixtures/` or in
  `ATLAS_EVENTS`, so no count, Wikipedia check or coverage audit sees them.
- Each one reads as a joke on its own. The card has its own paper, a Totally Fake News strip and "No source.
  We made it up." The picture carries a Totally Fake stamp, pins and ruler marks are pink and square, and
  every place that shows only a title puts "Fake:" in front of it.
- The pictures are loud pulp cartoons, unlike the painted ones for real events, in
  `/images/timeline-of-everything/fake-news/`.
- Write about folklore and invented things only. No living people, no real tragedies, no characters
  someone else owns, and nothing that could pass as real news.

## Layout

Everything is inside one container (`atlas`), so the layout follows the space it is given.

| Space            | Map            | Event                   | Deck                         |
| ---------------- | -------------- | ----------------------- | ---------------------------- |
| 1024px and up    | flat map, left | card on the right       | menus, ruler, transport      |
| 640 to 1023px    | flat map, top  | wide card under the map | ruler over menus + transport |
| under 640px      | globe, top     | compact card            | same, icon-only menus        |
| under 480px tall | flat map, left | text-only card          | one row, no overview strip   |

Menus (Search, Layers, Map, Saved) open over the stage and never move the page. Only a menu's own
list scrolls.

## Map data

Files are in `public/timeline-of-everything/maps`, about 2 MB in total, loaded one at a time. Each is
a greyscale distance-to-coast image (2048 x 1024), which keeps edges sharp at any size and lets one
small shader draw every map. Deep-time files stack two layers: continental blocks, then today's coasts
carried to their old positions.

| Map                        | Source                                                                  | Licence              |
| -------------------------- | ----------------------------------------------------------------------- | -------------------- |
| Today's coast and relief   | Natural Earth 1:50m land (`world-atlas`), Natural Earth shaded relief   | public domain        |
| Sea floor, 125 m lower sea | ETOPO20 grid shipped with matplotlib basemap                            | public domain (NOAA) |
| 540 to 10 million years    | PALEOMAP plate model, C. R. Scotese, from `GPlates/pygplates-tutorials` | CC BY 3.0            |

Known limits: gaps under about 1.2 degrees between neighbouring blocks were closed so sutures do not read
as rivers; between slices the nearest one is shown; ice sheets are not drawn; the ice age coast ignores
how land rose and sank under ice. The site needs a visible PALEOMAP credit wherever these maps appear (the
Map menu shows it).

`mapRenderer.ts` draws with WebGL2. `mapSoftwareRenderer.ts` draws the same picture on the processor for
devices without it. Change both together.

## The sample events

`events.ts` holds 17 events so the design could be judged with real content. Each was checked against the
linked page. They are not the reviewed corpus: t-003 replaces this file with the validated schema.
