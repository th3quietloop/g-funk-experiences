# [g funk Garage](https://g-funk-garage.vercel.app/)

Look around a custom ’64 convertible in a Long Beach workshop, outside a Carson record store or by the waterfront. The places are imagined. The stereo plays excerpts of released songs.

[Live interface](garage.jpg) · [Phone view](v2/phone.jpg) · [Sampler](v2/sampler.jpg) · [V2 ideas](V2.md) · [Illustrated Word edition](g-funk-Garage-V2.docx)

## Try it

- Drag to turn around the car. Pinch or use the mouse wheel to zoom. Tap open space to hide the controls and tap again to restore them.
- Tap **Custom shop** to choose a place. The waterfront offers morning, sunset or blue hour. Between locations the car lifts and settles at the same camera angle. Paint, ride height and music carry over.
- Find the paint chart on the side wall. Tap its marker to try a color. The roller door opens the location picker. The neon **Records** sign takes you to the back seat.
- Tap the front wheel, then **Pull apart**. Drag the slider to separate the spokes, hub and rim. **Hop** shows how the front suspension travels. With reduced motion, **Lift** changes the stance instantly.
- Choose **Records**, lift a sleeve and tap its song title. Choose **Back to records** to put it down. **Back to car** restores the last exterior angle.
- In **Driver’s seat**, tap the dice and pull them sideways. Tap **Regulate** to hear Warren g and Nate Dogg. The horn and stereo dial also respond to a tap.
- Open **Trunk** and choose **Pads**. Play one pad at a time or drag across a row. The bottom row has the kick, clap and hats. The top row bends between whistle notes. On a keyboard, play the rows with **1234**, **QWER**, **ASDF** and **ZXCV**. The pads work with the stereo off.
- Tap **Hydraulics** at bottom left for ride height, paint, lighting and camera controls. The camera button saves a clean JPEG at 3,840 pixels on the long side.

Play starts a roughly 30-second stream provided courtesy of iTunes. Previews depend on connectivity and catalog availability. See [catalog and preview information](../../README.md#music-previews).

Arrow keys rotate the view. Plus and minus zoom. Press 0 to reset, T to open the trunk, M to play or pause, and Escape to return.

## Project files

Run `npm run dev:garage` to start Vite and open the example. The combined build includes `garage.html`, `index.html` and `ride.html`. Run `npm run stage:garage` to create a separate static site in `.publish/g-funk-garage`. Its public directory contains only the visitor assets.

The editable convertible is in `blender/convertible.blend`. The dashboard, upholstery, trim, trunk lid, body and wheel instances are editable in Blender. The browser adds the sleeves, hanging dice, speakers, sampler, dashboard dial, light rig and moving suspension. See `src/garage/hardware.ts` and `src/garage/scene.ts` for the wheel connections. The project uses WebGL 2. Devices without it get rendered still views with audio controls.

To regenerate the car with Blender 5.2 from the project root, use the command below in a new background process. It writes the editable file, merged GLB and compressed web asset.

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/ride/model.py -- convertible
```

See [art direction and credits](art.md) for the sky plates, texture source and design study.

See [the release checks](v2/QA.md) for the December 12 Garage update.
