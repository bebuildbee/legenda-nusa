#!/bin/sh
# Rebuild the wiki data from the game files: run after changing items, monsters, jobs, skills or maps.
set -e
cd "$(dirname "$0")/../.."
npx -y esbuild@0.24.0 tools/wiki/extract.js --bundle --platform=node --format=esm --outfile=/tmp/ln-wiki-extract.mjs --log-level=error
node /tmp/ln-wiki-extract.mjs > /tmp/ln-wiki-data.json
python3 tools/wiki/finish.py /tmp/ln-wiki-data.json wiki/data.js
