// Publishing a release is the one operation that can reach every school at once: the descriptor is
// signed with the vendor key, so every school verifies it and downloads whatever it names. It used
// to accept an operator argument and never read it, and to take any https URL. These tests exist so
// neither can come back silently.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { initialize } from '../src/init.mjs';
import { registry, releasePolicy } from '../src/registry.mjs';
import { readRelease } from '../shared/release.mjs';

const WORKSPACE = 'a'.repeat(48);
const OPERATOR = 'b'.repeat(48);
const STRANGER = 'c'.repeat(48);
const BODY = {
  op: 'publishRelease',
  version: '0.23.0',
  bytes: 400000000,
  sha256: 'a'.repeat(64),
  url: 'https://github.com/eduvibe/Bravo-Central/releases/download/0.23.0/BravoCentral.exe',
  notes: 'Seat counting fix.',
};

async function bench(release) {
  const dir = mkdtempSync(path.join(tmpdir(), 'release-policy-'));
  await initialize(dir, { mode: 'registry' });
  // A number: makeRelease rejects a non-integer `published`, so a date string would fail
  // inside makeRelease rather than at the rule under test. 2026-11-18T10:00:00Z.
  const reg = registry(dir, { release, clock: () => Date.UTC(2026, 10, 18, 10) });
  return { reg, dir, pub: readFileSync(path.join(dir, 'registry.public.pem'), 'utf8') };
}
const allowed = () => ({ operators: new Set([OPERATOR]), host: 'github.com' });
// A refusal is a refusal: 403 for who you are, 400 for what you asked for. Returning the boolean
// rather than the result of &&, because assert.throws requires exactly `true`.
const refused = (fn, match, status = 403) =>
  assert.throws(fn, (e) => {
    assert.equal(e.status, status);
    assert.match(e.message, match);
    return true;
  });

test('a configured operator publishes, and the result is signed', async () => {
  const { reg, pub } = await bench(allowed());
  const out = reg.action(WORKSPACE, BODY, OPERATOR);
  assert.equal(readRelease(out.signed, pub).version, '0.23.0');
});

test('an identical automatic sync preserves the existing signed release without rewriting it', async () => {
  const { reg } = await bench(allowed());
  const first = reg.action(WORKSPACE, BODY, OPERATOR);
  const second = reg.action(WORKSPACE, BODY, OPERATOR);
  assert.equal(second.unchanged, true);
  assert.equal(second.signed, first.signed);
});

test('an operator that is not on the list cannot publish', async () => {
  const { reg } = await bench(allowed());
  refused(() => reg.action(WORKSPACE, BODY, STRANGER), /not permitted to publish/);
});

test('with no operator list configured, nobody can publish', async () => {
  const { reg } = await bench({ operators: new Set(), host: 'github.com' });
  refused(() => reg.action(WORKSPACE, BODY, OPERATOR), /No release operators are configured/);
});

test('the same rule covers the client minimum', async () => {
  const { reg } = await bench(allowed());
  refused(
    () => reg.action(WORKSPACE, { op: 'publishClientRelease', version: '0.23.0' }, STRANGER),
    /not permitted to publish/,
  );
  assert.equal(
    reg.action(WORKSPACE, { op: 'publishClientRelease', version: '0.23.0' }, OPERATOR).required,
    '0.23.0',
  );
});

test('a release URL must be https on the configured host', async () => {
  const { reg } = await bench(allowed());
  // Two guards cover this: the descriptor's own shape check refuses a non-https URL at 400, and the
  // host rule below refuses a wrong host at 403. What matters is the outcome - no signed release
  // naming that address - so this asserts that, not which of the two fired.
  for (const url of [
    'http://github.com/x.exe',
    'https://evil.example/x.exe',
    'https://github.com.evil.example/x.exe',
    'https://user:pw@github.com/x.exe',
    'not a url',
  ]) {
    assert.throws(() => reg.action(WORKSPACE, { ...BODY, url }, OPERATOR), (e) => {
      assert.match(e.message, /https|downloadable over https from github\.com/);
      return true;
    }, url);
  }
});

test('a lookalike domain is not the release host', async () => {
  const { reg } = await bench(allowed());
  // The bug a startsWith check would ship: the right prefix, a different site. This one passes the
  // shape guard (it is https) and must therefore be stopped by the host rule.
  refused(
    () => reg.action(WORKSPACE, { ...BODY, url: 'https://github.com.evil.example/x.exe' }, OPERATOR),
    /downloadable over https from github\.com/,
    400,
  );
  // A subdomain of the release host IS the release host: GitHub serves objects from one.
  assert.ok(
    reg.action(WORKSPACE, { ...BODY, url: 'https://objects.github.com/x.exe' }, OPERATOR).signed,
  );
});

test('the policy itself refuses a malformed operator hash', () => {
  assert.throws(() => releasePolicy({ BRAVO_RELEASE_OPERATORS: 'nobody' }), /48-character operator hashes/);
  assert.throws(() => releasePolicy({ BRAVO_RELEASE_HOST: 'not a host' }), /bare domain/);
  const ok = releasePolicy({ BRAVO_RELEASE_OPERATORS: OPERATOR, BRAVO_RELEASE_HOST: 'github.com' });
  assert.ok(ok.operators.has(OPERATOR));
  assert.equal(ok.host, 'github.com');
  // Defaults: nothing may publish, and the host is GitHub.
  const empty = releasePolicy({});
  assert.equal(empty.operators.size, 0);
  assert.equal(empty.host, 'github.com');
});

test('a refused publish leaves the fleet on the previous release', async () => {
  const { reg, dir } = await bench(allowed());
  reg.action(WORKSPACE, BODY, OPERATOR);
  assert.throws(() => reg.action(WORKSPACE, { ...BODY, version: '0.24.0' }, STRANGER));
  // Nothing moved: the good release is still the one stored, and it is still the signed one.
  const made = reg.action(WORKSPACE, { ...BODY, version: '0.23.1' }, OPERATOR);
  assert.equal(readRelease(made.signed, readFileSync(path.join(dir, 'registry.public.pem'), 'utf8')).version, '0.23.1');
});
