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

| File | What it is |
| --- | --- |
| `src/nx3d.js` | The live 3D drawings: the knot (the logo) and the armillary sphere (the head of Home). WebGL; they rest when nobody is there. |
| `art/logo/1024/knot-day.png`, `knot-night.png` | The logo, 1024 pixels, on nothing (transparent), by day and by night. |
| `art/logo/128/knot-day.png`, `knot-night.png` | The logo, 128 pixels, for the browser tab and the top bar. |
| `art/logo/1024/knot-plain-day.png`, `knot-plain-night.png` | The knot alone, without its heart. |
| `art/logo/frames/knot-glisten-day.webp`, `-night.webp` | The glisten: 32 frames of 480 pixels in one strip. |
| `art/logo/live.html` | The logo, live: it turns toward the pointer, glistens, and turns once when pressed. |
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
