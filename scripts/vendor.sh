#!/usr/bin/env bash
# Vendoring una tantum delle librerie: l'app non ha passaggi di build.
set -euo pipefail
cd "$(dirname "$0")/.."
echo "export { create } from 'fontkit';" | npx esbuild --bundle --format=esm --platform=browser --minify --log-level=warning --outfile=vendor/fontkit.mjs
# Font dell'interfaccia (OFL): Doto per i valori, JetBrains Mono per le etichette.
mkdir -p ui-fonts
cp node_modules/@fontsource/doto/files/doto-latin-800-normal.woff2 ui-fonts/doto-800.woff2
cp node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2 ui-fonts/jbmono-400.woff2
cp node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2 ui-fonts/jbmono-600.woff2
