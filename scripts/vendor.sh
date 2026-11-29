#!/usr/bin/env bash
# Vendoring una tantum delle librerie: l'app non ha passaggi di build.
set -euo pipefail
cd "$(dirname "$0")/.."
echo "export { create } from 'fontkit';" | npx esbuild --bundle --format=esm --platform=browser --minify --log-level=warning --outfile=vendor/fontkit.mjs
