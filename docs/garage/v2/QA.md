# Garage release checks · December 12, 2026

[Public build](https://g-funk-garage.vercel.app/) · [Desktop](../garage.jpg) · [Phone](phone.jpg) · [Sampler](sampler.jpg) · [Side wall](wall.jpg) · [Wire wheel](wheel.jpg)

## Visual review

The [design study](concept.png) places a red convertible between a backlit window and a painted sign. Compared with the [rendered result](../garage.jpg), the live car retains the existing Blender body and grille. Its wheels, gold wires and glass stay in perspective when the viewer moves. The corrected wall has paint samples, tins and brushes. The earlier distorted car poster and figures are gone. The record store has an unbroken skyline above the sign.

The bottom row keeps the windshield clear. On phones the tools move above the car and adjustments replace the navigation at the bottom. Checked the settings sheet and wheel controls at phone sizes, including a 320-pixel viewport, and the record view in landscape. WebKit and Chromium checks used simulated screens and touch input.

## Interaction and delivery

- On the public URL, Chromium turned to the paint chart, changed the finish, separated a wheel, moved its slider to 35 percent and returned to the same projected wheel center. The roller door opened the location picker. Hiding and restoring controls left the view intact.
- The public build preserved the finish across all three places and all three waterfront light settings. A photo downloaded without interface elements. With motion enabled, the hop, dice drag, record pickup and camera return ran in the same session. With WebGL disabled, the still version opened a record and played its preview.
- On the public site WebKit played all six iTunes clips, the four matching sleeve selections and Regulate from the dice. The staged Chromium build passed the same playback checks. Clips depend on iTunes availability and are streamed on request.
- No physical iPhone, sustained thermal or cellular network tests were run. The car and exhibits use 3D geometry. Wall details and the distant street use projected artwork.
- The bottom-left Hydraulics drawer and exterior bar fit 13 viewport sizes, from 320 × 560 through 1440 × 960. Only Waterfront showed a time picker. The exterior camera stayed in place when switching from the custom shop to the waterfront.
- On the public build, both WebKit and Chromium produced a signal from the kick pad with music off. All 16 voices produced nonzero samples below full scale in Chromium’s offline audio renderer. With and without WebGL, the live deck registered 16 presses, 16 keyboard shortcuts and four hits in a swipe.
- All 19 project tests, the TypeScript check, the combined build and the standalone Garage build passed. The public HTML matched the staged output.
