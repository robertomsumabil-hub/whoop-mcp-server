// Loads the plain browser scripts into one scope so Node can test them.
import { readFileSync } from 'node:fs';
const here = new URL('../src/', import.meta.url);
export function load(files, names) {
  const src = files.map(f => readFileSync(new URL(f, here), 'utf8')).join('\n');
  return new Function(src + `\nreturn {${names.join(',')}};`)();
}
