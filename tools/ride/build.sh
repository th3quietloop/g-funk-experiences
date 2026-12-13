#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/../.."
for asset in "${@:-coupe sampler}"; do
  for name in $asset; do
    "${BLENDER:-blender}" -b --factory-startup --python-exit-code 1 -P tools/ride/model.py -- "$name"
  done
done
