// Where a client build comes from: **the school**, not a vendor download page.
//
// Measured, and this corrects an earlier design. A student client is not published by the vendor
// at all. `dist/student-setup-base.exe` is *built into the school installer*, the school streams it
// at `/setup/<ticket>/Bravo-Student-Setup.exe`, and a device gets a profile appended as trailer
// data at download time (`portable/setup-profile.mjs`). So a client build is a school artefact.
//
// That has two consequences the earlier design got wrong:
//
//  1. The school, not the vendor, is authoritative about which client build its devices get. A
//     vendor-published URL for clients was the wrong source, and is gone.
//  2. A client build ships *with the server build*. Updating the school can therefore deliver a new
//     client at the same time, which is the cheapest possible route: one download the school already
//     does, one file it already serves.
//
// The school cannot *self-build* a client — that needs Electron, NSIS and a 90 MB base, on a school
// PC. So "the school builds it" means: the build arrives with the school's own update, and the school
// serves it from its own disk.
import path from 'node:path';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, writeFileSync, renameSync, rmSync, mkdirSync } from 'node:fs';
import { readIssuedProfile } from '../portable/setup-profile.mjs';

const need = (ok, msg, status = 400) => {
  if (!ok) throw Object.assign(Error(msg), { status });
};

export const BASE = 'dist/student-setup-base.exe';
export const BASE_DIGEST = 'dist/student-setup-base.exe.json';

/** The base this installation serves. Its own digest is what it tells devices and the vendor. */
export function localBase(dir) {
  const file = path.join(dir, BASE);
  need(existsSync(file), 'This school has no client build to hand out.', 409);
  const bytes = readFileSync(file);
  return { file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
}

/** The version the base carries, read from the stamp written when it was packaged. */
export function localBaseVersion(dir) {
  try {
    return String(JSON.parse(readFileSync(path.join(dir, BASE_DIGEST), 'utf8')).version || '') || null;
  } catch {
    return null;
  }
}

/**
 * Replace the client base a school serves.
 *
 * This is the one place a school's client build changes. `digest` is what the vendor signed, and it
 * is checked **before** the file replaces the old one: a school must never end up serving a client
 * it cannot vouch for, because the next device to install would get it.
 */
export function installBase({ dir, incoming, digest, version }) {
  need(existsSync(incoming), 'The new client build is missing.', 409);
  const st = lstatSync(incoming);
  need(st.isFile(), 'The new client build is not a plain file.', 409);
  const bytes = readFileSync(incoming);
  // A setup base is an NSIS image: it starts with MZ and ends with the profile trailer marker only
  // when issued. The base itself must be unissued, so a device gets a fresh profile appended.
  need(bytes.subarray(0, 2).toString('latin1') === 'MZ', 'That is not a Windows setup program.', 409);
  need(
    bytes.subarray(-14).toString('latin1') !== 'BRAVO-ISSUED-1',
    'That client build was already issued to a school; a base must be unissued.',
    409,
  );
  const actual = createHash('sha256').update(bytes).digest('hex');
  need(
    actual === String(digest || '').toLowerCase(),
    'The client build does not match the digest the vendor published. It was not installed.',
    409,
  );

  const to = path.join(dir, BASE),
    aside = path.join(dir, BASE + '.previous');
  mkdirSync(path.dirname(to), { recursive: true });
  rmSync(aside, { force: true });
  if (existsSync(to)) renameSync(to, aside);
  const staging = to + '.incoming';
  writeFileSync(staging, bytes);
  renameSync(staging, to);
  writeFileSync(
    path.join(dir, BASE_DIGEST),
    JSON.stringify({ version: version || null, sha256: actual, at: Math.floor(Date.now() / 1000) }),
  );
  return { version: version || null, sha256: actual, previous: existsSync(aside) ? aside : null };
}

/** Put the previous client base back. */
export function rollbackBase(dir) {
  const to = path.join(dir, BASE),
    aside = path.join(dir, BASE + '.previous');
  need(existsSync(aside), 'There is no previous client build to go back to.', 409);
  const bytes = readFileSync(aside);
  rmSync(to, { force: true });
  renameSync(aside, to);
  // Consumed, not kept: leaving it would make a second rollback swap *forward* again, which is a
  // silent no-op reported as success. One rollback, one previous build.
  rmSync(aside, { force: true });
  writeFileSync(path.join(dir, BASE_DIGEST), JSON.stringify({ sha256: createHash('sha256').update(bytes).digest('hex') }));
  return { rolledBack: true };
}

/**
 * What a device downloads: the school's base with this device's profile appended.
 *
 * Re-exported here so the serving path has one entry point and no caller has to know the trailer
 * format. `readIssuedProfile` is the other side of it, used when the device installs.
 */
export { readIssuedProfile };
