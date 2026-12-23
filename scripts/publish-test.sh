#!/usr/bin/env bash
# Builds the web version and puts it on the TEST site (a web server that serves build/site).
set -euo pipefail
cd "$(dirname "$0")/.."
npm run check
npx expo export -p web
mkdir -p build/site
cp -r dist/. build/site/
echo "Test site updated"
