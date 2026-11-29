import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const nm = (p) => fileURLToPath(new URL(`../node_modules/${p}`, import.meta.url));

// Font open (OFL / licenza DejaVu) usati solo nei test.
export const FIXTURES = {
  ttf: nm('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'),
  otf: nm('source-sans/OTF/SourceSans3-Regular.otf'),
  woff: nm('@fontsource/inter/files/inter-latin-400-normal.woff'),
  woff2var: nm('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'),
};

export const readBytes = (path) => new Uint8Array(readFileSync(path));
