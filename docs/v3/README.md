# V3 verification

> Historical material. Beat Lab, the replica tape and the old radio music were retired. See the [current handoff](../../AGENTS.md) before making changes.

[Open the tour](http://127.0.0.1:5264/) · [35-second walkthrough](walkthrough.mp4) · [14-second silent waveform demo](sample-map.mp4) · [60 changes](../../V3.md)

The archived walkthrough is silent. The waveform demo shows Michael McDonald and Warren g. Open [Sample Map](http://127.0.0.1:5264/#sample-map), select **McDonald** and press **Hear the switch** for the actual previews.

## Visual checks

| Screen | Desktop | Phone layout |
| --- | --- | --- |
| Opening and radio | [Poster](poster.jpg) · [Turntable](deck.jpg) | [Deck](deck-phone.jpg) |
| Sample Map | [Artwork](sample-map.jpg) · [Source](source.jpg) · [Beat](beat.jpg) | [Waveforms](map-phone.jpg) |
| Beat Lab | [1990](year-tape.jpg) · [Side A](tape.jpg) · [Builders](builders.jpg) | [Side B](tape-phone.jpg) |
| Record Shelf | [Jackets](shelf.jpg) · [Liner notes](vinyl.jpg) · [Playing](playing-lp.jpg) | [Regulate](record-phone.jpg) |
| Low and slow | [1964](year-wheel.jpg) · [Chrome](wheel.jpg) · [Disassembled](apart.jpg) | [Gold](wheel-phone.jpg) · [Spokes](spokes-phone.jpg) |

## Browser checks

- Chromium 153 and WebKit 26 ran on macOS. Phone checks used emulated viewport sizes and touch input. No physical phone was tested.
- Checked the poster and object layouts at 16 sizes ranging from 320 × 568 to 1672 × 941, including landscape. Small screens can scroll vertically inside the full-screen controls. No horizontal document overflow appeared.
- All eight Sample Map recordings and 16 shelf selections started playing. Checked all four comparisons through the handoff, seek, replay, pause and return to radio. The comparison uses measured envelopes from promotional excerpts of finished songs. It cannot isolate the original multitracks.
- Verified that no preview, wheel geometry or three.js core was requested on first load. The wheel loaded when opened. With WebGL disabled, both studio views and the parts descriptions remained available.
- Checked Warren g fourth and DJ Quik fifth in the Builders rail, Record Shelf and family tree. Verified the lowercase initial in the rendered artist heading, shelf, family tree, search result and Regulate panel.
- Checked the physical switch, 33⅓ and 45 rpm, pitch, original speed, keyboard seeking, one full turn of platter scrubbing, cue recall, repeat, track changes, audio handoff and MP3 download. Reduced motion kept the label still.
- Recorded A at 94 BPM and B at 105 BPM with different notes, swing and bass mute. Verified the 1500 × 960 PNG and two nonempty stereo WAVs of four bars each. Reopened both ZIP and JSON, checked malformed file handling and undo, reloaded the browser, loaded a side into Beat Lab and undid the change.
- Rechecked the six-chapter tour, 13 artist panels, 16 record panels, links, filters, saved crate, family connections, map, Impala switches, all six radio tracks, seven poster downloads, voting, moderation, contact withdrawal and visitor deletion. Community tests used a temporary database.

## Files and builds

- The production build completed and the 12 automated tests passed. Run `npm test` and `npm run build` from the project root to repeat them.
- Opened all four editable files in Blender 5.2.3. Confirmed the cameras, meshes and packed studio images. Ran the [generator](../../tools/blender/build.sh) in a separate scratch copy with reduced render settings and verified all seven WebP layers and the GLB export.
- The main site runs locally. The third-party previews need a network connection and depend on store availability. The six original radio tracks and Beat Lab use local audio.

## Design review

The thick one-sided accent was removed. The two Inter declarations in `src/base.css` share the existing file-specific Impeccable exception for body type and controls. The headlines use Anton, the labels use IBM Plex Mono, and the wordmark uses its own lettering. No new suppressions were added.
