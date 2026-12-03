NEXUS  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
NO LICENCE IS GRANTED. No copying, adaptation, redistribution, reverse
engineering or commercial use without the author's written permission.
See LICENCE.txt.
--------------------------------------------------------------------------

# Nexus for iPhone and iPad

Nexus keeps a home's devices, backups, network and services safe in one place, on the home's own devices, and gives a family's businesses a side of their own, kept apart and joined only when its owner chooses. It is one of the apps of the Offline Project, with Ingenium, Phaistos and Clavis.

The app is being built. This repository holds its logo now; the app's files will follow here.

## The logo

The standard logo is the knot of two gold loops with its lapis heart: the bond that joins. It is drawn live in true 3D, in polished gold lit as Phaistos's gold is lit (a large soft window at the upper left, a rim light at the right, a dark floor). Its lights are softboxes with firm edges, so the reflections in the gold are crisp, and its shadows are deeper where one loop passes close by the other (3 December 2026, the owner's words: "Please sharpen the metal and add some more depth and definition to the 3D drawing so that it does not look so fake and blurry").

Each loop is a full, rounded bar of gold, 19.4 of its units wide and 16 deep, that rises over the other loop and dips under it in one smooth swell (until 3 December 2026 it was a thinner, flatter ribbon; the owner asked for it thicker, not flat and sharp).

Its heart is a round sapphire. The faceted ball, a round ball of 114 small facets, is the stone shown unless another is chosen; the others are the galaxy ball (the same ball, with small stars twinkling inside it at every depth), the faceted round stone and the smooth dome. A page chooses one with `data-stone` on its root element: `ball`, `galaxy`, `round` or `dome`. The stone's outer face mirrors only small, hard lights, so a facet turned toward one flashes white and the rest stay a deep blue (the owner's words, 3 December 2026: "I want the sapphire to have the faceted ball set as the default but I want the other options to be added in as alternative options for me to choose from in the app").

It moves as the seal of Ingenium moves, on Ingenium's own clocks and curves. It sways 18 degrees to each side and tips 5 degrees, over 7 seconds. Its loops turn in their own plane a quarter at a time, 9 seconds a round. Its sapphire heart turns slowly against them, rises toward the eye twice in each sway, and beats twice every 3.2 seconds.

About once a minute while the app is in use, it turns by itself as a weighted thing does: quick to start, once round under the room's fixed lights, a little past the front and back to rest. Its sapphire heart turns on its own pivot inside the gold, lagging behind the loops and swinging past them, so the gold and the stone catch the light at different moments. When it is pressed, it plays one of the flourishes of Ingenium's seal, never the same twice running: the spin, the pulse, the hop, the wobble, the twirl, the beat, or the weighted turn. Every seventh press plays the grand one. Only the motion is Ingenium's: no glow or ring is drawn round the logo, which is the 3D design alone.

At the heart of the armillary sphere the knot turns steadily, as the engine at the heart of Ingenium's Home does, and the sphere's jewels go round it once in 74 seconds. The knot is seen close and in true perspective, its near side larger than its far side as it turns.

The drawings are kept light: at most 30 pictures a second (20 while the sphere only turns by itself), at rest up to 2 pixels for each of the screen's own (the small logos always), and while they move 1, rising to 1.25 and then 1.5 only while the device shows every picture on time (a step that falls behind is left, and not tried again while the app is open), with fewer pictures a second, and at last 85 in a hundred of the pixels, on a device that falls behind, nothing drawn off the screen or in a hidden page, and nothing at all 30 seconds after the last touch (12 on a touch screen), or at once when the app is hidden. Every motion is timed in seconds, not in pictures, so a slower device shows the same motion in fewer steps, never more slowly. With Motion: Still, or the device's own Reduce motion, nothing moves, and a press only sounds its chime.

| File | What it is |
| --- | --- |
| `src/nx3d.js` | The live 3D drawings: the knot (the logo) and the armillary sphere (the head of Home). WebGL; they rest when nobody is there. |
| `art/logo/1024/knot-day.png`, `knot-night.png` | The logo, 1024 pixels, on nothing (transparent), by day and by night. |
| `art/logo/128/knot-day.png`, `knot-night.png` | The logo, 128 pixels, for the browser tab and the top bar. |
| `art/logo/1024/knot-plain-day.png`, `knot-plain-night.png` | The knot alone, without its heart. |
| `art/logo/frames/knot-glisten-day.webp`, `-night.webp` | The glisten: 32 frames of 480 pixels in one strip. |
| `art/logo/live.html` | The logo, live: it sways and turns as Ingenium's seal does, turns toward the pointer, glistens, and plays a flourish when pressed. Its Stone key shows the four stones in turn. |
| `src/famseal.js` | The family's seals as keys, each as its own app draws it: Ingenium's seal now, in its layers, with its own sway, tilt, press and flourishes, and nothing drawn round it. `NXFAM.mount(host, name, size)` puts one into a page; `NXFAM.add(name, seal)` adds any app made later. |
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
