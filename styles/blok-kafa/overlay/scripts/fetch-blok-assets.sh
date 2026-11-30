#!/usr/bin/env bash
# Blok kafa needs only the Xbot rig (three.js examples, Mixamo) and the Anton font (SIL OFL); not redistributed here.
set -euo pipefail
cd "$(dirname "$0")/../engine"
mkdir -p assets/rigs film
curl -fsSL -o assets/rigs/Xbot.glb "https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/models/gltf/Xbot.glb"
curl -fsSL -o film/Anton.ttf "https://github.com/google/fonts/raw/main/ofl/anton/Anton-Regular.ttf"
echo "blok assets ok"
