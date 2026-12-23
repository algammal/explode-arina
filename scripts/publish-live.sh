#!/usr/bin/env bash
# Sends exactly what is on the test site to Vercel. Run only when the owner says "publish".
set -euo pipefail
cd "$(dirname "$0")/.."
VERCEL="${VERCEL:-$HOME/.local/vercel/node_modules/.bin/vercel}"
SCOPE="${VERCEL_SCOPE:?Set VERCEL_SCOPE to the Vercel team}"
rm -rf build/vercel/_expo build/vercel/assets
mkdir -p build/vercel
cp -r build/site/. build/vercel/
cp scripts/vercel.json build/vercel/
"$VERCEL" link --yes --project explode-arena --scope "$SCOPE" --cwd build/vercel </dev/null
"$VERCEL" deploy --prod --yes --scope "$SCOPE" --cwd build/vercel </dev/null
