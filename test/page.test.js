import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { judgePage } from './judge.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const page = read('site/index.html');

test('the page is static and complete', () => assert.deepEqual(judgePage(page), []));

test('exactly the three files are served', () => {
  const files = readdirSync(new URL('../site', import.meta.url)).sort();
  assert.deepEqual(files, ['index.html', 'robots.txt', 'sitemap.xml']);
});

test('robots.txt allows everything and names the sitemap', () => {
  assert.equal(
    read('site/robots.txt'),
    'User-agent: *\nAllow: /\n\nSitemap: https://status.viafrei.de/sitemap.xml\n',
  );
});

test('the sitemap has the one address', () => {
  const locs = [...read('site/sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, ['https://status.viafrei.de/']);
});

test('the version is the newest block of the changelog', () => {
  const newest = /^## \[(\d+\.\d+\.\d+)\]/m.exec(read('CHANGELOG.md'))?.[1];
  assert.equal(JSON.parse(read('package.json')).version, newest);
});

// Each planted fault has to be found, so that the first test cannot pass by finding nothing.
const end = (extra) => (s) => s.replace('</body>', `${extra}</body>`);
const faults = {
  'no policy': (s) => s.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/, ''),
  'a script': end('<script>1</script>'),
  'an event handler': (s) => s.replace('<main', '<main onload="x()"'),
  'a form': end('<form></form>'),
  'a linked style sheet': (s) =>
    s.replace('</head>', '<link rel="stylesheet" href="https://viafrei.de/x.css"></head>'),
  'a foreign picture in single quotes': end("<img src='https://example.org/x.png'>"),
  'a look-alike host': end('<a href="https://viafrei.de.example.org/">x</a>'),
  'a style that loads': (s) => s.replace('</style>', '@import "x.css";</style>'),
  'another canonical': (s) =>
    s.replace('href="https://status.viafrei.de/"', 'href="https://viafrei.de/"'),
  'no language': (s) => s.replace(/<html lang="[a-z]{2}">/, '<html>'),
  'no title': (s) => s.replace(/<title>[^<]+<\/title>/, ''),
  'no description': (s) => s.replace(/<meta name="description"[^>]*>/, ''),
  'no server address': (s) =>
    s.replaceAll('https://mcp.viafrei.de/mcp<', 'https://mcp.viafrei.de/<'),
};
for (const [name, plant] of Object.entries(faults)) {
  test(`found: ${name}`, () => {
    const bad = plant(page);
    assert.notEqual(bad, page, 'the fault was not planted');
    assert.equal(judgePage(bad).length, 1);
  });
}
