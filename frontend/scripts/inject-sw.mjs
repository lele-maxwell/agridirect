// After `expo export`: write the list of app files and a version into dist/sw.js.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const skip = new Set(['sw.js', 'metadata.json']);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const files = walk(dist)
  .map((path) => ({ path, url: '/' + relative(dist, path).split(sep).join('/') }))
  .filter((f) => !skip.has(f.url.slice(1)) && !f.url.endsWith('.map'))
  .sort((a, b) => a.url.localeCompare(b.url));

const hash = createHash('sha256');
for (const f of files) hash.update(f.url).update(readFileSync(f.path));
const version = hash.digest('hex').slice(0, 12);

const sw = join(dist, 'sw.js');
let text = readFileSync(sw, 'utf8');
if (!text.includes("'__VERSION__'") || !text.includes('const FILES = [];')) {
  throw new Error('dist/sw.js does not have the VERSION and FILES placeholders');
}
text = text
  .replace("'__VERSION__'", JSON.stringify(version))
  .replace('const FILES = [];', `const FILES = ${JSON.stringify(files.map((f) => f.url))};`);
writeFileSync(sw, text);
console.log(`sw.js: version ${version}, ${files.length} files`);
