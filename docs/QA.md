# Museum review

> Historical material. Beat Lab, the replica tape and the old radio music were retired. See the [current handoff](../AGENTS.md) before making changes.

[Watch the opening](qa/opening.mp4) · [Desktop](qa/hero.jpg) · [Phone](qa/phone.jpg) · [Menu](qa/menu.jpg) · [V2 change list](../V2.md)

The test route starts at the poster, follows all six chapters, switches between radio and Beat Lab, saves and exports a collection, submits a memory, then unlocks and downloads the tour print.

## Environment

The original artifact and the [motion reference](https://daddyyankee.com/) were inspected in the in-app browser. The live React build was exercised there at [the local development address](http://127.0.0.1:5264/), including the opening, sample selector, album details, Beat Lab, radio and menu.

Browser plugin not available as a separate skill. The desktop control tool provided the first in-app checks. For repeatable captures, touch emulation, alternate engines and reduced motion, a temporary Playwright harness ran against the Vite build at `http://127.0.0.1:4264/`. It used Chromium 153 and WebKit 26.0 with a separate temporary SQLite store. The harness and test data stayed outside the project. The included Node tests use in-memory databases.

The screen captures are rendered browser viewports. [The clip](qa/opening.mp4) uses 237 frames of the running interface at 1440 × 900. It slows the opening scroll to show the wipe and year rolls, then opens the menu. The archived clip is silent. The website starts silent.

## Results

| Check | Result | Evidence |
| --- | --- | --- |
| Identity and content | Pass | The title, two-line headline, six chapters, 13 artist entries and 16 records were present. |
| Blank screen and framework overlays | Pass | The full opening appeared. There was no Vite error overlay in the tested flows. |
| Runtime and console | Pass | No uncaught page errors or console errors in the final tour or mobile checks. |
| Build and tests | Pass | `npm run build` passes strict TypeScript and bundling. All eight `npm test` checks pass. |
| Motion | Pass | Inspected the opening at four scroll positions and each year change. Start, Next chapter, direct jumps, full menu and Escape worked. |
| Radio | Pass | The clock advanced on each of six tracks, including changes by queue, transport and end-of-track. Checked seeking, mute, volume, chapter playback and handoff. |
| Beat Lab | Pass | Pattern, preset, lane mute, tempo, swing, clear, reset, undo, offscreen stop and reload worked. FFprobe read stereo PCM at 44.1 kHz. The clip lasted 8.000 seconds and four bars at 83 BPM lasted 11.566 seconds. |
| Archive | Pass | Opened all 13 artist entries and 16 sleeves. Art decoded and Spotify and YouTube destinations were populated. Checked filters, no matches, both rails, crate persistence, removal and playlist export. |
| Places and links | Pass | Front, rear and hop responded. Map selection, global search, branch traversal, extra connections and direct URL reload worked. With clipboard access unavailable, Copy link offered the correct URL in the fallback prompt. |
| Community | Pass | A local test memory stayed in review until approval and appeared on the right regional map. Changed a vote, requested and withdrew updates, and cleared the browser’s data. |
| Takeaways | Pass | Opened the five picks and tribute links. Downloaded all six prints and the unlocked bonus. Each PNG measured 1080 × 2160. |
| Mobile and reduced motion | Pass | Touch tests covered chapter navigation, record details, the second bank of pads, audio, map and car controls. Reduced motion removed the pinned sequence and animation. |

Checked 320 × 568, 375 × 667, 390 × 844, 430 × 932, 568 × 320, 667 × 375, 844 × 390, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900 and 1672 × 941. No horizontal page overflow in the checked views. The sleeve and artist rows intentionally scroll sideways. At 1280 × 720 all four rows of pads and the export controls fit above the fixed radio.

## Design comparison

I inspected the [opening study](design/hero.webp) and the [finished browser capture](qa/hero.jpg) with `view_image` at their native 1672 × 941 size. I also compared each interior reference with its rendered chapter. The five studies are all 1672 × 941. The [brief](design/BRIEF.md) preserves the original prompts and the later direction to lowercase both initials and cut copy.

| Area | Design study | Shipped result and decision |
| --- | --- | --- |
| Copy | Uppercase initial and four lines of introduction | Lowercase **g funk** in the identity, radio and prints. The 17-word introduction is now 11 words across two lines. Headline, tour action, navigation and opening track remain. |
| Type | Black-and-red condensed display lettering and blackletter logo | Anton with a distressed ink mask, Inter for reading and IBM Plex Mono for labels. Adjusted the width of the second line so the period clears the skyline. |
| Layout | A ruled header, artwork and a black footer player | One continuous paper field. At native size the header is 85 px, the poster about 756 px and the player 100 px. The taller controls accommodate the actual transport and keyboard focus. |
| Color and artwork | Warm paper, vermilion ink, chrome car and palms | Separate halftone car illustration, logo and vinyl assets. Flat colors with ink texture. The new illustration has a slightly closer crop and space above the palms. |
| Controls | Pill action, outlined bookmark, vinyl, waveform | Native buttons, line icons and a real seek slider based on the recording. On phones the waveform becomes a slim progress control. |
| [Roots study](design/root.webp) | Split image, two songs, notes beside the title | [Sample map](qa/chapter-1.jpg) uses a real label scan and one short note for the selected pairing. The extra introduction was removed. |
| [Studio study](design/lab.webp) | Four lanes, 16 columns, two sliders | [Beat Lab](qa/chapter-2.jpg) keeps the full matrix. Export and undo sit below it. Tightened vertical spacing to fix the [laptop overlap](qa/laptop-lab.jpg). Narrow screens use [two banks](qa/phone-lab.jpg). |
| [Shelf study](design/shelf.webp) | Four sleeves and year tabs | [Record Shelf](qa/chapter-3.jpg) uses credited artwork, including DJ Quik’s actual Safe + Sound. Year and label details live with each record. |
| [Ride study](design/ride.webp) | Red car, switches and labeled points | [Low and slow](qa/chapter-4.jpg) uses a side view for the suspension motion and a USGS map beneath four interactive pins. |
| Later chapters | Carry the interior system forward | The [family tree](qa/chapter-5.jpg) shows up to four connections initially. Linked artists have a thin underline that keeps names aligned on [phones](qa/phone-tree.jpg) and desktops. Keyboard and tap selection were rechecked at 1672, 390 and 320 px. The [fan wall](qa/chapter-6.jpg) shows one memory at a time. |
| Motion | Full-screen frames, oversized years and saturated color in the artist reference | The poster copy clears before it can be cropped. The Impala moves into a sleeve-sized square, then the label wipes in as the year changes. The [red chapter index](qa/menu.jpg) opens in staggered lines. |

The implementation was faithfully verified against the design studies with the requested edits. No material visual mismatch remains in the reviewed screens. The illustrated car, fixed controls, shorter copy, actual archive credits and new transition scenes are intentional differences.

## Boundaries

Browser profiles simulate phone screens. No physical phone, screen reader or public hosting environment was tested. The external shop and artist homepages returned HTTP 200. Third-party streaming availability, checkout and message delivery were outside the local test. The original fan quotes were carried over with their attributions and have yet to be independently verified.

## Screens

[Phone](qa/phone.jpg) · [Tablet](qa/tablet.jpg) · [Landscape](qa/landscape.jpg) · [Phone menu](qa/phone-menu.jpg) · [Album details](qa/phone-liner.jpg)

![Opening](qa/hero.jpg)
![Impala at 1964](qa/scroll-0.48.jpg)
![The record appears](qa/scroll-0.63.jpg)
![1975 record](qa/scroll-0.9.jpg)
![The 1994 transition](qa/year-3.jpg)
![Record shelf](qa/chapter-3.jpg)
