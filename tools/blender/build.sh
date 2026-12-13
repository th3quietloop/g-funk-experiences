#!/usr/bin/env sh
# Build the original assets in new Blender background sessions.
set -eu
root=$(CDPATH='' cd -- "$(dirname "$0")/../.." && pwd)
cd "$root"
blender_bin=${BLENDER:-blender}
command -v "$blender_bin" >/dev/null || { echo "Set BLENDER to the Blender executable." >&2; exit 1; }
command -v cwebp >/dev/null || { echo "Install cwebp to encode the transparent layers." >&2; exit 1; }
export OBJECTS_OUT=${OBJECTS_OUT:-"$root/renders"}
mkdir -p "$OBJECTS_OUT" public/objects blender
for object in deck cassette pressing wheel; do
  "$blender_bin" --background --factory-startup --python-exit-code 1 --python tools/blender/objects.py -- "$object"
done
for part in deck arm cassette hub pressing wheel wheel-parts; do
  cwebp -quiet -q 94 -m 5 "$OBJECTS_OUT/$part.png" -o "public/objects/$part.webp"
done
for scene in mixtape pressing turntable wire-wheel; do
  cp "$OBJECTS_OUT/$scene.blend" "blender/$scene.blend"
done
cp "$OBJECTS_OUT/wire-wheel.glb" public/objects/
