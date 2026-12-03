NEXUS  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
NO LICENCE IS GRANTED. No copying, adaptation, redistribution, reverse
engineering or commercial use without the author's written permission.
See LICENCE.txt.
--------------------------------------------------------------------------

# Nexus for iPhone and iPad

Nexus keeps a home's devices, backups, network and services safe in one place, on the home's own devices, and gives a family's businesses a side of their own, kept apart and joined only when its owner chooses. It is one of the apps of the Offline Project, with Ingenium, Phaistos and Clavis.

The app is being built. This repository holds its logo now; the app's files will follow here.

## The logo

The standard logo is the knot of two gold loops with its lapis heart: the bond that joins. It is drawn live in true 3D, in polished gold lit as Phaistos's gold is lit (a large soft window at the upper left, a rim light at the right, a dark floor).

Each loop is a full, rounded bar of gold, 19.4 of its units wide and 16 deep, that rises over the other loop and dips under it in one smooth swell (until 3 December 2026 it was a thinner, flatter ribbon; the owner asked for it thicker, not flat and sharp).

When it is pressed it turns as a weighted thing does: slow to start, once round under the room's fixed lights, a little past the front and back to rest, leaning as it goes and swaying, less each time, until it is still. Its sapphire heart turns on its own pivot inside the gold, lagging behind the loops and swinging past them, so the gold and the stone catch the light at different moments. It is seen close and in true perspective, its near side larger than its far side as it turns.

The drawings are kept light: at most 30 pictures a second (20 while the sphere only turns by itself), at most 1.25 pixels for each of the screen's own (1 while they move), nothing drawn off the screen, in a hidden page or while another drawing moves, and nothing at all 30 seconds after the last touch (12 on a touch screen), or at once when the app is hidden.

| File | What it is |
| --- | --- |
| `src/nx3d.js` | The live 3D drawings: the knot (the logo) and the armillary sphere (the head of Home). WebGL; they rest when nobody is there. |
| `art/logo/1024/knot-day.png`, `knot-night.png` | The logo, 1024 pixels, on nothing (transparent), by day and by night. |
| `art/logo/128/knot-day.png`, `knot-night.png` | The logo, 128 pixels, for the browser tab and the top bar. |
| `art/logo/1024/knot-plain-day.png`, `knot-plain-night.png` | The knot alone, without its heart. |
| `art/logo/frames/knot-glisten-day.webp`, `-night.webp` | The glisten: 32 frames of 480 pixels in one strip. |
| `art/logo/live.html` | The logo, live: it turns toward the pointer, glistens, and turns once, weighted, when pressed. |
| `tools/logo_art.js` | Paints the pictures above from `src/nx3d.js`. |

To paint the pictures again, from the repository's root:

```bash
node tools/logo_art.js
```

It needs Playwright's Chromium and, for the glisten strip, Python with Pillow.

## The name

Nexus: the bond that joins. Two other names are kept in reserve for it: Arx (the citadel) and Lares (the household's own).

## Ownership

Nexus belongs to its author alone. `LICENCE.txt` sets out the terms; `THIRD_PARTY_NOTICES.txt` lists the work of others it carries.
