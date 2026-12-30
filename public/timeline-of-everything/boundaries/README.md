# Historical border data

The Timeline boundary overlay uses **Cliopatria** by James S. Bennett,
Erin Mutch, Andrew Tollefson, Ed Chalstrey, Majid Benam, Enrico Cioni,
Jenny Reddish, Jakob Zsambok, Jill Levine, C. Justin Cook, Pieter Francois,
Daniel Hoyer, and Peter Turchin (Seshat Global History Databank), version
0.2.2, pinned at
[commit 04b4e06bb4cce4f4834a057efbd23d4453619256](https://github.com/Seshat-Global-History-Databank/cliopatria/tree/04b4e06bb4cce4f4834a057efbd23d4453619256).
See the [data license](https://github.com/Seshat-Global-History-Databank/cliopatria/blob/04b4e06bb4cce4f4834a057efbd23d4453619256/LICENSE.md),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and the
[authors’ methods article](https://doi.org/10.1038/s41597-025-04516-9).
The pinned ZIP SHA-256 is
`20d8e38baf8ea958d149883bc9b8e10f72c703bfdc79cb655b4fe16534c2f003`.

**Changes made:** extract polity polygon rings, excluding relationship
components that repeat member geometry; simplify with 0.23 degree tolerance,
quantize to hundredths of a degree, and shard by source-year interval. The
renderer uses a neutral outline without state colors or ownership labels.
Tiny shapes can be lost during simplification. Geometry is a sourced
approximation and not a legal boundary or position on a dispute. Blank regions
may lack source coverage; they do not imply nobody lived there. This geodata
does not replace the Timeline’s independent event-text provenance.

The browser loads only the required gzip shard and filters each shape to its
inclusive source interval. It never interpolates between outlines or substitutes
a previous/modern year for an uncovered year. The last source year is 2024 CE.
Years before 3400 BCE or after 2024 CE have no polygon overlay and are labeled
accordingly. A modern-reference coastline is distinct from political borders.

Regenerate with Python 3.12 and the checked archive:

```
python scripts/generate-timeline-boundaries.py cliopatria.geojson.zip public/timeline-of-everything/boundaries/v022
```
