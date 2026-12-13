# g funk • collaborator handoff

This repository holds three finished, playable prototypes in one Vite project. Work from the current code. The original builder may make the source repository private after the transfer. A full clone or the extracted source ZIP works independently. All seven Blender scenes and all runtime art are regular files.

## Start here

1. Read [README.md](README.md). Use Node 22.23.0 if available. Run `npm ci`, `npm run check`, then `npm run dev`. The check runs the unit tests, TypeScript, production build and a local smoke test of the three pages and Museum API. No cloud credentials are needed.
2. Open the three routes printed in the README in a browser. Exercise each on desktop and at phone width. A passing build cannot tell you if an interaction looks right or if a song actually keeps playing.
3. Keep the original live deployments as visual references. Work in your own clone. The recipient decides what to change, whether to push and where to deploy. Keep credentials, visitor data and offline music out of Git.
4. If the brief is just to get set up, report the working URLs, the checks you actually ran, any blockers and a short ranked list of next improvements. Wait for creative direction before redesigning the sites.

## What ties the three together

Use **g funk** and **Warren g** in interface copy. The car, chrome wire wheel, records and people carry the story. Keep the writing short and specific. Let one gesture reveal a detail. Favor clean silhouettes, tactile materials, warm paper, dark ink, vermilion, bold condensed type and restrained motion. Avoid template cards, glows, decorative dashboards and long explanations. Preserve keyboard access, reduced motion and still-image fallbacks. Give phones the same care as wide screens.

The project started with a [museum reference](https://claude.ai/artifact/Jg6GbfwnmmsqZULrsfM9MX). [Daddy Yankee](https://daddyyankee.com/) informed the scroll pacing. [Cloud Lab](https://cloud-lab-lovis.vercel.app/) suggested direct orbit and tap interactions. [Afterlight](https://afterlight-piscine-des-ormes.openai.chatgpt.site/) informed the level of environmental detail. The checked-in scenes and guides are sufficient if any reference disappears.

## Museum • a place to browse

Follow the opening Impala poster through six chapters. Trace funk sources, meet the builders, browse the Record Shelf, explore car culture, follow the family tree and visit the community exhibits. The turntable, sample comparison, lifted LP jackets, wheel and radio make the history tangible.

- Edit the route and overlays in `src/App.tsx` and `src/components/`. Chapter content and credits live in `src/catalog.ts` and `src/credits.json`. Keep Warren g fourth and DJ Quik immediately after him in the Builders list.
- In `src/exhibits/SamplePlayer.tsx`, the listener hears the source and the later record with measured waveforms. Keep the change audible and visible in the browser. These are comparisons of released recordings. Never describe them as isolated stems or exact sample cuts.
- The old Beat Lab and replica 213 cassette were deliberately removed from the visitor experience. A historical reference to the actual 213 demo is intentional. Some source, old hashes, tests, art and archives survive. Do not reintroduce old features just because files exist.
- Museum radio and Garage stereo share six real iTunes previews through `src/recordings.ts`. Album links, preview audio and waveform data are in `src/previews.json` and `src/envelopes.json`. Keep the music real. No fabricated soundtrack or simulated artist recordings.
- Local community features use `server.mjs` and SQLite. The hosted function uses `api/museum.mjs` and `storage.mjs` with a private Blob store. Test with synthetic local data only. Submissions require moderation. Opt-ins store a preference and do not send messages.

**Try it.** Open Sample Map, choose McDonald, press Hear the switch, scrub both waveforms, return to the radio and open a record. Check that two recordings never play over each other. Verify a saved sleeve survives reload. Separate and reassemble the wire wheel.

## Low & Slow • one continuous 50-second ride

The six shots move from a hopping red ’64 to its wheel, The Chronic, a sliding record, a sampler and a sunset. Keep the frame uninterrupted. No slide CTAs, jumps into the Museum or embedded video player. The separate music-note panel deliberately pauses the ride for a listening break.

- `ride.html` holds the prose and player. `src/ride/story.ts` defines the timeline. `world.ts` renders the objects. `main.ts` coordinates the timeline and manual control. `soundtrack.ts` controls the native audio element. `listening.ts` owns the separate previews.
- Play starts the artist-hosted recording of “Regulate” by Warren g and Nate Dogg. The audio clock drives automatic playback. It ends at 50 seconds and waits for replay. Scrolling, dragging the timeline or changing scenes takes control of the camera while the song continues on its own clock, even past 50 seconds. Explicit Pause stops the audio. Resume preserves the beat.
- This was the last major fix. The 30-second preview and YouTube approaches were superseded. Keep Play in the page with no new window or layout change. The public build streams the song. The original owner’s personal offline recording is excluded. [Ride guide](docs/ride/README.md).

**Try it.** Let one playthrough reach sunset and replay. On the next pass, scroll backward near the end. Watch the story time decrease while `document.querySelector('#recording').currentTime` keeps increasing. Check mute, pause, resume and the preview panel. Physical iPhone Safari is a useful next check.

## Garage • explore by touch

The ’64 convertible is an orbitable Three.js scene. Drag, pinch, tap details and return to the same exterior angle. Explore the Long Beach custom shop, Carson record store and waterfront. Only the waterfront has time-of-day choices. Scene changes keep the camera fixed as the suspension lifts and settles.

- `src/garage/main.tsx` and `screen.css` own the interface. `scene.ts` controls the camera and picking. `hardware.ts` connects the wheels to the moving suspension. `places.ts`, `journey.ts`, `props.ts`, `light.ts` and `pavement.ts` shape the surroundings and movement.
- Keep Hydraulics at the bottom left on mobile, with paint and stance controls close at hand. Preserve the mechanical connections during hops, wheel separation, draggable dice, backseat records, stereo, trunk, photos and return navigation. Avoid repetitive “Orbit” labels and uncanny people or car posters on the shop wall.
- The 16 playable pads in the trunk are intentional. `sampler.ts`, `pads.ts` and `sound.ts` provide short instrument sounds with touch, swipe and keyboard control. They work independently of the stereo. This is distinct from the retired Museum beat sequencer.
- Read [Garage controls](docs/garage/README.md), [scene direction](docs/garage/v2/design.md) and [checked interactions](docs/garage/v2/QA.md). The [Garage proposal](docs/garage/V2.md) contains both shipped ideas and possibilities. Verify in code before treating an idea as unfinished.

**Try it.** Change paint, hop, pull the wheel apart, switch locations, drag the dice, pick a record, then open Trunk → Pads with music off. Try keyboard and touch. Check for clipping, camera jumps and overlapping mobile controls.

## What to work on next

Start with evidence. The Museum description in `index.html` still mentions making a beat after the feature was retired. Test audio continuity on a physical phone. Profile the Garage on a mid-range device before adding geometry. Check audio provider availability and asset credits before a larger release.

Older V2 and V3 documents preserve historical decisions and include retired music and features. The current code and the latest owner directions take precedence. For Blender changes, duplicate scenes before running generators. They overwrite editable models and exported assets. See [Blender sources](blender/README.md).
