import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const path = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const read = (p) => readFileSync(path(p), 'utf8');

test('the manifest of Release Please names the version of package.json', () => {
  const manifest = JSON.parse(read('.release-please-manifest.json'));
  assert.deepEqual(manifest, { '.': JSON.parse(read('package.json')).version });
});

test('every action of the workflows is pinned by commit', () => {
  const dir = '.github/workflows';
  const uses = readdirSync(path(dir)).flatMap((f) => [...read(`${dir}/${f}`).matchAll(/uses: (\S+)/g)].map((m) => m[1]));
  assert.ok(uses.length > 0);
  assert.deepEqual(uses.filter((u) => !u.startsWith('./') && !/@[0-9a-f]{40}$/.test(u)), []);
});

const SHA = 'a'.repeat(40);
const REPO = 'o/r';
const run = (over = {}) => ({
  path: '.github/workflows/ci.yml', head_sha: SHA, event: 'push', head_branch: 'main', run_number: 1,
  head_repository: { full_name: REPO }, status: 'completed', conclusion: 'success', ...over,
});
const gate = (runs, input = JSON.stringify([{ workflow_runs: runs }])) =>
  spawnSync('bash', [path('scripts/ci-gate.sh'), SHA, REPO], { input }).status;

test('the gate accepts a green CI run on main alone', () => {
  assert.equal(gate([run()]), 0);
  for (const over of [
    { conclusion: 'failure' }, { status: 'in_progress', conclusion: null }, { event: 'pull_request' }, { head_branch: 'x' },
    { head_sha: 'b'.repeat(40) }, { path: '.github/workflows/other.yml' }, { head_repository: { full_name: 'fork/r' } },
  ]) assert.equal(gate([run(over)]), 1, JSON.stringify(over));
  assert.equal(gate([]), 1);
});

test('the newest CI run decides, and an unreadable answer is no verdict', () => {
  assert.equal(gate([run({ run_number: 2, conclusion: 'failure' }), run()]), 1);
  assert.equal(gate([run({ run_number: 2 }), run({ conclusion: 'failure' })]), 0);
  assert.equal(gate([], 'no json'), 2);
});

test('only a branch of Release Please is approved', () => {
  const r = spawnSync('bash', [path('scripts/approve-release-runs.sh'), 'feature'], { env: { ...process.env, GH_REPO: REPO } });
  assert.equal(r.status, 2);
});

// gh as a stub: the first FAILS calls fail, the rest answer the branch, RUNS and the approval.
function approve(fails, runs, wait = '30') {
  const dir = mkdtempSync(join(tmpdir(), 'approve-'));
  try {
    writeFileSync(join(dir, 'gh'), `#!/usr/bin/env bash
n=$(cat "${dir}/n" 2>/dev/null || echo 0); echo $((n + 1)) > "${dir}/n"
(( n >= ${fails} )) || { echo "HTTP 502" >&2; exit 1; }
case "$*" in
  *branches*) echo ${SHA} ;;
  *approve*) echo "$*" > "${dir}/approved" ;;
  *) echo '${JSON.stringify({ workflow_runs: runs })}' ;;
esac
`);
    chmodSync(join(dir, 'gh'), 0o755);
    const r = spawnSync('bash', [path('scripts/approve-release-runs.sh'), 'release-please--branches--main'], {
      env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, GH_REPO: REPO, APPROVE_WAIT_S: wait, APPROVE_POLL_S: '0' },
    });
    return { status: r.status, approved: existsSync(join(dir, 'approved')) };
  } finally {
    rmSync(dir, { recursive: true });
  }
}
const held = (over = {}) => run({
  id: 7, event: 'pull_request', head_branch: 'release-please--branches--main', conclusion: 'action_required',
  actor: { login: 'github-actions[bot]' }, ...over,
});

test('the held CI run is approved, also after failed reads', () => {
  assert.deepEqual(approve(0, [held()]), { status: 0, approved: true });
  assert.deepEqual(approve(3, [held()]), { status: 0, approved: true });
});

test('a run of somebody else is not approved, and no run by the deadline is a failure', () => {
  assert.deepEqual(approve(0, [held({ actor: { login: 'x' } })], '0'), { status: 1, approved: false });
  assert.deepEqual(approve(0, [held({ head_repository: { full_name: 'fork/r' } })], '0'), { status: 1, approved: false });
  assert.deepEqual(approve(999, [held()], '0'), { status: 1, approved: false });
});
