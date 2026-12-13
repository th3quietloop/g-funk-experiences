# g funk

**One codebase, three ways to explore West Coast music.** Browse the records, take a 50-second ride through Los Angeles and Long Beach, or look around a custom ’64 convertible.

| Experience | Live reference | Local development | Entry point |
| --- | --- | --- | --- |
| **g funk Museum** | [Open Museum](https://g-funk-museum.vercel.app/) | [Open locally](http://127.0.0.1:5264/) | `index.html` → `src/main.tsx` |
| **Low & Slow** | [Play the ride](https://g-funk-ride.vercel.app/) | [Open locally](http://127.0.0.1:5264/ride.html) | `ride.html` → `src/ride/main.ts` |
| **g funk Garage** | [Enter Garage](https://g-funk-garage.vercel.app/) | [Open locally](http://127.0.0.1:5264/garage.html) | `garage.html` → `src/garage/main.tsx` |

[**Read the collaborator handoff**](AGENTS.md) for the design decisions, source map, interaction checks and next steps. [Word guide](share/g-funk-Museum.docx) · [Ride](docs/ride/README.md) · [Garage](docs/garage/README.md) · [Seven editable Blender scenes](blender/README.md)

## Get all three running

Clone the repository or extract the source ZIP. Open a terminal in the folder containing `package.json`. Use Node **22.23.0** and npm for the tested setup. The minimum declared Node version is 22.13. No credentials, database setup or Blender installation are needed for development.

```sh
npm ci
npm run check
npm run dev
```

Use the local links above. If Vite prints another port, use that port for all three routes. Keep the terminal open. For a preview of the build, run `npm start` and use the same routes on port 4264. Open the sites through Vite so the TypeScript, model requests and Museum API work correctly.

`npm run check` runs the test suite and production build, then starts a temporary local preview. It checks each entry page, a compiled script, a media asset and an isolated read of the Museum API. For visual and audio checks, follow [the walkthrough](AGENTS.md). Online music requires an internet connection.

The three sites share a lockfile and assets. A complete clone includes the working sources, art, preview metadata, packed Blender models, build tools, tests, guides and silent demonstration videos. There are no Git submodules or LFS downloads. Keep a local copy before the source goes private.

## Where to start

- **Museum** uses React, TypeScript, Vite and Three.js. Start at `src/App.tsx` and `src/catalog.ts`.
- **Low & Slow** uses TypeScript and Three.js. [Watch the silent film](share/Low-and-Slow.mp4) or open the [standalone HTML](share/Low-and-Slow.html) in a desktop browser after downloading it. Play streams “Regulate” from [the artist’s music page](https://www.warreng.com/test). Scrolling leaves the music playing.
- **Garage** uses React, TypeScript, Three.js and Web Audio. Start at `src/garage/main.tsx` and `src/garage/scene.ts`. The trunk sampler works without the stereo.

The private offline MP3 and HTML that embeds it, visitor records, credentials, cloud project settings, old ZIP files and the original chat are excluded. The standard standalone HTML streams music. Rebuild it with `npm run pack:ride`.

## Take the tour

Scroll the opening poster slowly to scrub from the 1964 Impala to a 1975 record. **Start the tour** runs that transition for you. **Play** streams the selected song preview from iTunes. **Menu** shows visited chapters, search, your crate and posters. Use **⌘ K** or **Ctrl K** to search directly. **Escape** goes back a level in a panel.

- In **Sample Map**, choose **McDonald → Hear the switch**. Listen to eight beats from each preview. Follow the moving waveforms or drag the timeline across the change. Each circular play button opens that recording’s 30-second preview. Drag the artwork divider to compare the sleeves.
- In **Turntable**, tap the start switch. Drag the vinyl to scrub. Try 45 rpm, change the pitch or set a cue point. Press the record in the radio bar to return to the same playback position.
- In **The builders**, browse the portraits and open a profile to hear a featured recording.
- Open a jacket on the **Record Shelf**. Tap the LP to play the featured cut. Bookmark sleeves and export your listening list from the header.
- Try the Impala switches, inspect the **Wire wheel** and pick a part. Choose an L.A. stop, then follow an artist through the family tree.
- Visit six chapters to unlock the seventh phone print.

## Edit the museum

| File | Contents |
| --- | --- |
| `src/catalog.ts` | Chapters, releases, people, places, sources |
| `src/components/Cut.tsx`, `cut.css` | Dates, sleeve reveal and scroll motion |
| `src/App.tsx` | Navigation, visit tracking and keyboard commands |
| `src/exhibits/` | Six chapters and the Sample Map comparison player |
| `src/previews.json`, `src/envelopes.json` | Store links, preview stream addresses and amplitude measurements |
| `src/objects/` | Turntable, tape, LP jackets and the live three.js wheel |
| `blender/`, `tools/blender/` | Editable [scenes and rebuild instructions](blender/README.md) |
| `src/components/Radio.tsx`, `src/garage/pads.ts` | Music player and trunk sampler voices |
| `public/`, `src/credits.json` | Local media and links to original credits |
| `server.mjs`, `tools/moderate.mjs` | SQLite storage and local review commands |
| `docs/design/` | Five concept images and the original design prompts |

## Music previews

The Sample Map and Record Shelf use 21 distinct US iTunes previews. Three selections appear in both places. Each song has a linked store badge. The browser requests a preview from Apple after a listening action. Availability depends on the catalog, connection and browser. The radio and Garage stereo share six of those selections. The 16 pads in the Garage trunk play individual instrument sounds locally.

The two-lane view compares excerpts of finished recordings. The cues are listening guides, with eight beats counted at the native tempo of each excerpt. They do not identify isolated studio tracks or the exact points where a producer cut a sample. Zapp and 2Pac compare two Roger Troutman performances. The [silent demonstration](docs/v3/sample-map.mp4) shows the interface. Use the website to hear each recording.

The preview URLs come from the [iTunes Search API](https://performance-partners.apple.com/search-api). The previews are provided courtesy of iTunes. The repository includes 750 amplitude measurements per excerpt. It contains no third-party music files. When replacing a track, update its catalog link and preview URL together, regenerate the envelopes with `python3 tools/envelopes.py` using NumPy and FFmpeg, then check the cue locations in `SamplePlayer.tsx`.

## Local data and moderation

The browser stores a random visitor key, chapter progress, saved records, radio selection, cue points and volume. The server stores votes, submitted memories and opt-ins in `~/.local/share/g-funk-museum/museum.sqlite`. Set `GFUNK_DATA_DIR` to a directory outside the project to use a different database. Use the same value when running the moderation commands.

New memories are private until approved. List the queue, then substitute a real row ID for 1 below. Approved memories appear on the fan wall and regional map after a refresh. **Hide** returns a memory to review. **Reject** removes a pending entry.

```sh
npm run moderate -- pending
npm run moderate -- approve 1
npm run moderate -- approved
npm run moderate -- hide 1
npm run moderate -- reject 1
```

A ballot belongs to a browser profile. Changing the choice replaces that vote. **Menu → Updates** lets the visitor withdraw an opt-in. **Menu → About → Your data** removes that browser’s local preferences and associated submissions, including approved memories. Use this control before clearing browser storage to retain access to the visitor key during removal.

## Independent deployment

Local development is complete without cloud access. For a separate deployment, use three projects you control. The two staging commands below only write build directories. They never publish.

```sh
npm run stage
npm run stage:garage
```

| Project folder | Contents | Optional origin setting for your deployment |
| --- | --- | --- |
| `.publish/g-funk-museum` | Static Museum plus the community function | `GFUNK_MUSEUM_URL` |
| `.publish/g-funk-ride` | Standalone static ride | `GFUNK_RIDE_URL` |
| `.publish/g-funk-garage` | Standalone static Garage | `GFUNK_GARAGE_URL` |

Set these three environment variables to your own full HTTPS origins before staging your copies. For example, `GFUNK_RIDE_URL=https://ride.example.org` sets the Museum’s ride link and redirect. Defaults reproduce the current live reference URLs. The output folders stay the same. The combined local build uses the local ride path by default.

Deploy only the corresponding generated folder to each new project. Choose your own unique project names. The Museum needs a Node runtime with built-in SQLite and its own **private** Vercel Blob store connected to the function. Keep `BLOB_READ_WRITE_TOKEN` on the server. The other two sites are static. A plain static server cannot handle Museum voting, fan submissions or opt-ins.

The local moderation commands above use your local database. For authorized maintenance of your own hosted store, `npm run moderate:public -- pending` uses the private store credential in the current environment. Never commit a token or give it to browser code.

## History and scope

The [original reference](https://claude.ai/artifact/Jg6GbfwnmmsqZULrsfM9MX) led to a museum, a narrative ride and an explorable car. [Early design studies](docs/design/BRIEF.md), [V2](V2.md), [V3](V3.md) and the [archived walkthrough](docs/v3/walkthrough.mp4) document earlier iterations. The historical clips in this copy are silent. Some older materials show features that were later removed, including Beat Lab and a replica tape. Use [AGENTS.md](AGENTS.md) for the current direction.

- The local signup form records preferences and sends no email or text. There is no analytics integration.
- The illustrations, wordmark and some environmental art were created with ImageGen. The 3D objects were built in Blender. See [image credits](src/credits.json), [catalog sources](src/catalog.ts), [ride art](docs/ride/art.md) and [Garage art](docs/garage/art.md).
- Cover images, recordings, likenesses and archival material have their own sources. Verify permissions, credits and catalog availability before broader distribution. No third-party recording is bundled.
