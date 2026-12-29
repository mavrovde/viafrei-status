import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { judgeDocs } from './docs.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const paths = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).trim().split('\n');
const files = new Map(paths.map((p) => [p, readFileSync(`${root}/${p}`, 'utf8')]));
const known = {
  scripts: Object.keys(JSON.parse(files.get('package.json')).scripts),
  projects: ['viafrei-api', 'viafrei-database', 'viafrei-mcp', 'viafrei-status', 'viafrei-translator', 'viafrei-web'],
};

test('every link, file and script the documents name exists', () => {
  assert.ok(files.has('README.md'));
  assert.deepEqual(judgeDocs(files, known), []);
});

// Each planted fault has to be found, so that the first test cannot pass by finding nothing.
for (const [name, line] of Object.entries({
  'a dead link': '[x](docs/none.md)',
  'a dead heading': '[x](docs/releasing.md#none)',
  'a dead heading of its own': '[x](#none)',
  'a dead link with a title': '[x](docs/none.md "none")',
  'a dead link in HTML': '<a href="docs/none.md">x</a>',
  'a dead link of a reference': '[x]: docs/none.md',
  'a missing file': '`test/none.js`',
  'a missing script in a command': '`bash test/none.sh --all`',
  'a missing script': '`npm run none`',
  'a project that is not public': '[x](https://github.com/mavrovde/none)',
  'its bare address': 'See https://github.com/mavrovde/none/issues.',
  'its short form': 'See mavrovde/none#1.',
  'its bare name': 'See viafrei-none.',
  'its issue': 'See viafrei#1.',
})) {
  test(`found in the documents: ${name}`, () => {
    const bad = new Map(files).set('README.md', `${files.get('README.md')}\n${line}\n`);
    assert.equal(judgeDocs(bad, known).length, 1);
  });
}

test('found in the changelog too: a project that is not public', () => {
  const bad = new Map(files).set('CHANGELOG.md', 'See viafrei-none.');
  assert.deepEqual(judgeDocs(bad, known), ['CHANGELOG.md: a project that is not public: viafrei-none']);
});
