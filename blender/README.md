# g funk Museum · Blender scenes

Open a scene in Blender 5.2.3. The camera, lighting and packed studio environment are included. Use camera view to see the composition, then render with F12.

| Scene | What to edit |
| --- | --- |
| [Turntable](turntable.blend) | S-arm, platter, switches, groove bands, pitch scale and cartridge |
| [Mixtape](mixtape.blend) | Shell, paper insert, tape gauge, screws, hubs and capstan openings |
| [Pressing](pressing.blend) | Standalone LP for the record jackets |
| [Wire wheel](wire-wheel.blend) | Tire, whitewall, rim, wire groups, hub and spinner |
| [Low & Slow coupe](coupe.blend) | Bodywork, suspension, chrome, lights, plates and wheels |
| [Garage convertible](convertible.blend) | Body, upholstery, dashboard, trunk lid and trim. The browser adds the moving suspension. |
| [Sampler](sampler.blend) | Cabinet, LCD, transport, dial and 16 separate rubber pads |

The coupe and sampler have a [separate build procedure](../docs/ride/README.md). For the convertible, see the [Garage build](../docs/garage/README.md). The browser uses the coupe body and four instances of the wire wheel. Its camera and lighting are in `src/ride/world.ts`.

The web player positions the separate arm, label, pitch slider and hubs relative to the Blender cameras. The cassette title, side, ink and tempo are printed in the browser. The wheel uses the exported GLB with its axle along Z. Keep mesh name prefixes Tire, Whitewall, Rim, Lacing, Hub and Cap for the parts controls.

## Rebuild the supplied designs

The script constructs the models from geometry in fresh background sessions. It does not open or modify your active Blender scene. Back up edits to the packaged scenes before rebuilding because the script replaces those copies.

Install Blender and the WebP command-line tool `cwebp`. From the folder containing `tools` and `blender`, run the following with Blender on your path.

```sh
sh tools/blender/build.sh
```

For a macOS install with a versioned application name, point the command to the Blender executable.

```sh
BLENDER="/Applications/Blender 5.2.3.app/Contents/MacOS/Blender" sh tools/blender/build.sh
```

The raw PNG layers go in `renders/`. The script places editable scenes in `blender/` and web assets in `public/objects/`. The shipped renders use 100% size and 16 Cycles samples. Set `SCALE=25 SAMPLES=2` for a small test render in a scratch copy.
