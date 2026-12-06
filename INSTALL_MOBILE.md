NEXUS  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
NO LICENCE IS GRANTED. See LICENCE.txt.

# Nexus on an iPhone, an iPad, a Fire tablet or an Android device

Each app file is built in the cloud from this repository and put on its
**Releases** page (on the right of the repository's main page, or add
`/releases/latest` to its address). Each new build replaces the files there.
Nexus 0.9 is the ninth build to install: the app's look, its live 3D logo and
sphere, its sounds and its keys, with the example home it shows; the family's
top bar, a side bar that folds away, an About card, a sphere that answers the
hand over the whole of its surface, its door at the start, in three designs
(the constellation, the sphere and the vault), chosen under Display, each room
in the side bar drawn whole, as Home is, with Home's keys leading to them, and
under Alerts, the name beside each switch turning it, as a label does;
from 0.7, the sphere door and the vault door standing whole on the screen of a
phone held upright and of a tablet either way up; and, from 0.8, its own
sign-in, with its people and their levels of access, each person's look and
choices sealed in a space of their own.
New in 0.9: the Guide is a page of its own, with a guided tour. At its head
lies an open golden book, with the tour's chapters on its left page and the
chapter to take next on its right, with a gold plaque that begins it; below, a part for
every room and every part of Nexus, under a divider tab for each group of the
side bar. Help opens the Guide at the part of the room in hand. The tour walks
through Nexus itself, a ring round each part it speaks of and a card beside it
in plain words, and puts back everything it pressed when it ends. It runs on
the device alone and sends nothing anywhere.

| App file | For | Repository |
| --- | --- | --- |
| `Nexus-iPhone-iPad-unsigned.ipa` | iPhone and iPad (iOS 16.4 or newer) | nexus-ios |
| `Nexus-Android-Fire.apk` | Fire tablets, Android tablets and phones (Android 7 or newer) | nexus-fire-tablet |

## Fire tablet or Android device

1. On the tablet, open Silk (or another browser) and open the Releases page
   of the nexus-fire-tablet repository.
2. Tap **Nexus-Android-Fire.apk** to download it.
3. Allow installing apps from this source when asked. On a Fire tablet this
   is Settings, then Security and Privacy, then **Apps from Unknown Sources**,
   for Silk or for the Docs app. You may turn it off again afterwards.
4. Open the downloaded file and tap **Install**, then **Open**.

A newer build installs over the older one and keeps Nexus's settings, as long
as it is signed with the same key. The cloud build keeps one key for this (see
the repository's README). If the tablet ever says the app is not installed
when you update, remove the old Nexus first (hold its icon, then Uninstall),
then install the new file.

## iPhone and iPad

Apple does not allow any app onto an iPhone or iPad unless it is signed with
an Apple ID. This is a rule of Apple's, and no build can avoid it. The file
on the Releases page is therefore unsigned, and you sign it once on a
computer with your own Apple ID. Two free tools do this:

* **Sideloadly** (Windows or Mac): https://sideloadly.io
* **AltStore** (Windows or Mac): https://altstore.io

The steps with Sideloadly, in outline. Please follow the tool's own guide
too, because its screens change between versions.

1. On the computer, download **Nexus-iPhone-iPad-unsigned.ipa** from the
   Releases page of the nexus-ios repository.
2. Connect the iPhone or iPad with a cable and unlock it.
3. Open Sideloadly, drop the file onto it, enter your Apple ID, and start.
4. On the device, open Settings, then General, then **VPN and Device
   Management**, and trust your Apple ID.
5. On iOS 16 and later, also turn on **Developer Mode** (Settings, then
   Privacy and Security) when the device asks for it, and restart.

What to know about signing with a free Apple ID:

* The signature lasts **7 days**. After that the app will not open until you
  sign it again (Sideloadly or AltStore can do this). Installing again over
  the old copy keeps Nexus's settings.
* A free Apple ID can have 3 such apps on a device at once.
* A paid Apple Developer membership makes the signature last a year.

These limits are Apple's and may have changed since this was written; the
Sideloadly and AltStore sites describe the current ones.

## Sound

Nexus makes its sounds on the device as they play. On an iPhone or iPad the
app asks to be heard as music is, so the side switch set to silent does not
hold its sounds back, and music playing in another app plays on beside them.
This could not be tried on a real iPhone in the cloud build; if Nexus stays
quiet on yours, say so and the way it asks for sound will be changed.
