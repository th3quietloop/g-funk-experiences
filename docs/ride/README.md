# Low & Slow

[Play locally](http://127.0.0.1:5264/ride.html) · [Film](../../share/Low-and-Slow.mp4) · [Word guide](../../share/g-funk-Museum.docx) · [Editable scenes](../../blender/README.md)

## Share the ride

The `share/` folder includes the Word guide, interactive page and silent film. Keep all three together. The Garage V2 proposal is in `docs/garage/`. The first page of the Word guide links to the interactive HTML and MP4 by filename. If a viewer blocks local links, open either file directly. The film is the simplest option on a phone.

The interactive file contains its own fonts, 3D models and stills. It works offline in a desktop browser. The soundtrack, song previews and external links need a connection in the share copy. The MP4 is silent. The full museum has recording previews, the Sample Map, artist profiles and the Record Shelf.

## Follow the wheel

Press **Play** on the [public ride](https://g-funk-ride.vercel.app/) to hear [“Regulate” by Warren g and Nate Dogg](https://www.warreng.com/test). The song plays directly in the browser. The six scenes follow the first 50 seconds of the recording and stop at sunset.

Scroll, change scenes or drag the bottom line to take control of the visuals while the song keeps playing. Pause stops the music. Press Play again to resume the automatic ride from that spot. The speaker mutes the track. The music note pauses playback and opens four song previews. **Reduce motion** holds one composition per scene. Devices without WebGL show stills of the same objects.

The website and shared HTML stream the recording on Play. The original owner’s offline copy is excluded. For offline development with your own authorized audio, place it at `.storage/ride/regulate.mp3` and run `npm run pack:ride -- --private`. The resulting `.storage/ride/Low-and-Slow.html` stays outside Git, deployments and share packages.

| Scene | What happens |
| --- | --- |
| Low & slow | The front end of the red ’64 lifts over Los Angeles. |
| Out of tapes | The camera tracks a wire wheel as it separates from the car. |
| The Chronic | The 1992 album cover comes into view. |
| The first loop | A record slides out of the jacket. |
| The beat | The camera closes in on the moving sampler pads. |
| Ride on | The car returns, viewed from behind above Long Beach at sunset. |

The reference film follows a recurring figure through changing skies, large titles and close-ups. Here the car’s wheel connects the scenes. The [concept](design.png) and four sky backgrounds came from the built-in ImageGen tool. [See the prompts and asset paths](art.md). Blender and Three.js supply the objects and their movement. The story draws on [Pitchfork](https://pitchfork.com/features/rolling-on-dubs/9413-warren-gs-regulate-g-funk-era/) and the [Library of Congress](https://www.loc.gov/static/programs/national-recording-preservation-board/documents/the-chronic.pdf).

## Edit and rebuild

From the project root, run `npm ci` and `npm run dev`. The museum menu has a **Play the ride** link. Edit the page in `ride.html` and `src/ride/`. The timeline is in seconds in `story.ts`. `main.ts` handles playback, navigation and input. `world.ts` positions the lights, camera and objects.

- Run `npm test` and `npm run build` for both pages. Run `npm run pack:ride` for a fresh standalone HTML.
- For a model rebuild, first back up edits to the Blender scenes. Run `sh tools/ride/build.sh` with Blender on the path, or set `BLENDER` to the executable. The script accepts `coupe`, `convertible` and `sampler` individually. It saves editable scenes and exports compressed GLB data into `public/ride/`.
- Optional capture on a Mac with WebGL requires Playwright and Chromium. Run `npm install --no-save --package-lock=false playwright@1.63.0` and `npx playwright install chromium`. Keep the local site running on port 5264. Use `node tools/ride/stills.mjs` for fallback images and `node tools/ride/film.mjs` to record the master. Both commands replace existing output files. The film renderer advances the site's clock one frame at a time. It generates the 1080p master locally. The repository includes the smaller share film.

```sh
ffmpeg -i docs/ride/Low-and-Slow-1080p.mp4 -vf 'scale=1280:800:flags=lanczos' -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -movflags +faststart -an share/Low-and-Slow.mp4
npm run pack:ride
zip -X -j g-funk-Museum-share.zip share/g-funk-Museum.docx share/Low-and-Slow.html share/Low-and-Slow.mp4 docs/garage/g-funk-Garage-V2.docx
```

## Screen and playback checks

Chromium at 1280 × 800 and WebKit at 364 × 510 both played the public ride through all six scenes in order, stopped at the bottom and replayed. The standalone HTML passed the same test in WebKit with HTTP and HTTPS requests blocked. In phone-sized browsers, all four music selections streamed in place and the timeline held its position until resumed. The MP4 has 1,500 H.264 frames at 30 fps and no audio stream.
