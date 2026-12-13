// Updating an installed student client.
//
// The client is per-user and its files are its own, so this is simpler than the school: no
// shortcut, no registry. Everything that changes is inside the client's own directory.
//
// **The build comes from the school, and it is not the installer.** A student setup refuses to
// install over an existing client - measured in `setup/install-files.mjs`, it tells the person to
// remove Bravo Student first. That is right for a first install and useless for an update, so an
// update is not an installer: the school serves the client's own file payload at
// `/client-update.zip` (built by `client-payload.mjs`), and the device swaps those files in place.
// There is no vendor download for a client, by design - a device must never take a build its
// school did not choose.
//
// The one invariant that matters more than the update itself: **the pairing identity is never
// touched.** `connection.json` is what ties this device to its school; replacing it would mean
// the device has to be paired again, in front of a class, before it can be used. An update that
// costs a re-pairing is worse than no update. So the swapped set is an allowlist, not "everything
// except", and an unknown file in a bundle is refused rather than written.
import path from 'node:path';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
// A sibling, not a parent: this file is installed at the client's root and `portable/` does not
// exist on a device. `package-client.mjs` ships fflate beside it under exactly this name.
import { unzipSync } from './fflate.mjs';

// Kept here rather than imported: this file ships inside the client, where there is no `shared/`
// directory to reach into. The rule is the same one the school uses, and `tests/version-rule`
// checks the two agree.
export const compareVersions = (a, b) => {
  const parse = (v) => String(v || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const [x, y] = [parse(a), parse(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d < 0 ? -1 : 1;
  }
  return 0;
};
const newClienterThan = (next, current) => compareVersions(next, current) > 0;

/** The most a payload may be. Comfortably above a real client; small enough to bound a mistake. */
export const MAX_PAYLOAD = 200 * 1024 * 1024;

const need = (ok, msg, status = 400) => {
  if (!ok) throw Object.assign(Error(msg), { status });
};

// What an update may replace.
//
// `ui/` and `version.json`, and **nothing else**. In particular not `resources/app.asar`, which an
// earlier version of this list wrongly allowed: the built EXE embeds an `ELECTRONASAR` integrity
// record in its own resources whose SHA-256 must equal the asar's header hash, and the
// `EnableEmbeddedAsarIntegrityValidation` fuse is enabled (`src/package-electron.mjs`, asserted in
// `src/package-inspect.mjs`). Replacing `app.asar` on disk therefore does not update the client -
// Electron refuses to load the app at all, and the device needs a setup EXE to recover, in front of
// a class.
//
// The consequence is a stated boundary, not a hidden one: **a release that changes main-process
// code cannot ship through this channel.** It needs a new client build from the school, which is
// the setup path. A release that changes the interface - which is what these updates are for -
// ships here.
export const REPLACEABLE = ['version.json', 'ui'];

// What must survive an update untouched, whatever a bundle contains.
export const IDENTITY = ['connection.json'];

const safeMember = (name) => {
  const clean = String(name).replace(/\\/g, '/');
  need(
    clean && !clean.startsWith('/') && !/^[a-zA-Z]:/.test(clean) &&
      !clean.split('/').some((p) => p === '..' || p === ''),
    `Unsafe path in update: ${name}`,
  );
  return clean;
};

/**
 * Where a device fetches its update.
 *
 * **Not** the setup link. Measured in `setup/install-files.mjs`: a student setup refuses to install
 * over an existing client and tells the person to remove it first — correct for a first install, and
 * useless for an update. So an update is the client's own file payload, served by the school at
 * `/client-update.zip`, and the device swaps those files in place.
 *
 * One source, and it is the school that owns the device: a vendor address here would let a school's
 * device take a build its school never chose.
 */
export const updateSource = ({ schoolOrigin }) => {
  // An origin, not a link: host, optional port, nothing else. Anything carrying a path could smuggle
  // a different source in behind a school-looking prefix.
  const m = /^https:\/\/([A-Za-z0-9.-]+|\[[0-9a-fA-F:]+\])(?::(\d{1,5}))?\/?$/.exec(schoolOrigin || '');
  need(m, 'The school address is missing.', 409);
  const [, host, port] = m;
  return `https://${host}${port ? ':' + port : ''}/client-update.zip`;
};
/** Read the bundle and return its members, or throw. Refuses identity files by name. */
export function openClientBundle(bundlePath) {
  need(existsSync(bundlePath), 'The prepared update is missing.', 409);
  const st = lstatSync(bundlePath);
  need(st.isFile(), 'The prepared update is not a plain file.', 409);
  const files = unzipSync(new Uint8Array(readFileSync(bundlePath)));
  for (const name of Object.keys(files)) {
    const clean = safeMember(name);
    // Refused by name, not filtered out: a bundle that ships a pairing identity is either
    // built wrong or hostile, and both should stop the update rather than be silently trimmed.
    if (IDENTITY.includes(clean.split('/').pop()) && clean === 'connection.json')
      throw Object.assign(Error('An update must never carry a pairing identity.'), { status: 409 });
    need(
      REPLACEABLE.some((r) => clean === r.replace(/\\/g, '/') || clean.startsWith(r.replace(/\\/g, '/') + '/')),
      `An update must not write ${clean}.`,
      409,
    );
  }
  need(Object.keys(files).includes('version.json'), 'That update has no version in it.', 409);
  return files;
}

/**
 * Replace the client's files. Staged completely, then swapped by rename, previous kept.
 *
 * `connection.json` is read before and compared after: if an update ever changed it, that is a
 * bug worth failing on rather than discovering at the next exam.
 */
export function installClientPayload({ appDir, bundle, version, onSwap }) {
  need(existsSync(appDir), 'The installed client was not found.', 409);
  const files = openClientBundle(bundle);
  const identityBefore = existsSync(path.join(appDir, 'connection.json'))
    ? readFileSync(path.join(appDir, 'connection.json'))
    : null;

  const staging = path.join(appDir, '.update-staging'),
    previous = path.join(appDir, '.update-previous');
  rmSync(staging, { recursive: true, force: true });
  rmSync(previous, { recursive: true, force: true });
  mkdirSync(staging, { recursive: true });

  // 1. Write everything first.
  for (const [name, bytes] of Object.entries(files)) {
    const to = path.join(staging, safeMember(name));
    mkdirSync(path.dirname(to), { recursive: true });
    writeFileSync(to, bytes);
  }

  // 2. Move the old parts aside and the new ones in, one top-level entry at a time.
  const moved = [];
  mkdirSync(previous, { recursive: true });
  for (const entry of readdirSync(staging)) {
    const from = path.join(appDir, entry);
    if (existsSync(from)) {
      renameSync(from, path.join(previous, entry));
      moved.push(entry);
    }
    renameSync(path.join(staging, entry), from);
  }
  rmSync(staging, { recursive: true, force: true });

  // 3. The identity must be exactly what it was.
  const identityAfter = existsSync(path.join(appDir, 'connection.json'))
    ? readFileSync(path.join(appDir, 'connection.json'))
    : null;
  need(
    String(identityBefore) === String(identityAfter),
    'The pairing identity changed during the update. Reinstate the previous client.',
    500,
  );

  writeFileSync(path.join(previous, 'installed.json'), JSON.stringify({ version, replaced: moved }));
  onSwap?.({ version, replaced: moved, previous });
  return { version, replaced: moved, previous, identityPreserved: true };
}

/** Put the previous client back. The identity is not part of what moves, so it is untouched. */
export function rollbackClient({ appDir }) {
  const previous = path.join(appDir, '.update-previous');
  need(existsSync(previous), 'There is no previous build to go back to.', 409);
  const restored = readdirSync(previous).filter((e) => e !== 'installed.json');
  // A second rollback must not report success for doing nothing. The directory survives the first
  // one (empty except its log), so the contents are what decide whether there is anything to undo.
  need(
    restored.length,
    'There is no previous build to go back to; it was already restored.',
    409,
  );
  for (const entry of restored) {
    const from = path.join(appDir, entry);
    if (existsSync(from)) rmSync(from, { recursive: true, force: true });
    renameSync(path.join(previous, entry), from);
  }
  rmSync(previous, { recursive: true, force: true });
  return { rolledBack: true, restored };
}

/** Forget the previous build once the new one is known to work. */
export function acceptClient({ appDir }) {
  rmSync(path.join(appDir, '.update-previous'), { recursive: true, force: true });
  return { accepted: true };
}

/** The digest a school stores so it can tell a client build from a tampered one. */
export const bundleDigest = (bundlePath) =>
  createHash('sha256').update(readFileSync(bundlePath)).digest('hex');

/**
 * Fetch, verify and stage an update from the device's own school.
 *
 * Staging, not applying: the swap happens when the candidate next restarts, because replacing the
 * files a window is running from is exactly what must not happen mid-exam. `fetchBytes` is injected
 * so this is testable, and so the caller owns the network stack the device already uses.
 */
export async function stageClientUpdate({
  appDir,
  schoolOrigin,
  currentVersion,
  fetchBytes,
  version,
  schoolVersion,
}) {
  // If the school already told this device what it is serving - the version notice carries it - the
  // decision is made before a byte is downloaded. A device on a slow link must not spend ten minutes
  // fetching an update it does not need.
  if (schoolVersion && currentVersion && !newClienterThan(schoolVersion, currentVersion))
    need(false, 'This device is already current.', 409);
  const url = updateSource({ schoolOrigin });
  const res = await fetchBytes(url);
  need(res && res.status === 200, 'The school could not provide an update. Try again later.', 502);
  const bytes = Buffer.from(await res.arrayBuffer());
  need(bytes.length > 0 && bytes.length <= MAX_PAYLOAD, 'That update is not a usable size.', 502);

  const staged = path.join(appDir, '.update-pending');
  const pendingFile = path.join(staged, 'payload.zip');
  // The school states the digest it is serving. If it does not match what arrived, the download was
  // damaged in transit and is discarded rather than installed.
  const stated = res.headers?.get?.('x-bravo-client-sha256') || '';
  const actual = bundleDigestOf(bytes);
  if (stated) need(stated === actual, 'The update did not arrive intact. It was discarded.', 502);
  const next = version || res.headers?.get?.('x-bravo-client-version') || '';
  if (next) need(!currentVersion || newClienterThan(next, currentVersion), 'This device is already current.', 409);

  rmSync(staged, { recursive: true, force: true });
  mkdirSync(staged, { recursive: true });
  writeFileSync(pendingFile, bytes);
  writeFileSync(path.join(staged, 'staged.json'), JSON.stringify({ version: next || null, sha256: actual }));
  // The payload is opened once now, so a broken archive is discovered while someone is looking at
  // the screen rather than at the next restart, in front of a candidate.
  openClientBundle(pendingFile);
  return { staged: true, version: next || null, sha256: actual, bytes: bytes.length };
}

/** What is waiting to be applied, if anything. */
export function pendingClientUpdate(appDir) {
  try {
    const meta = JSON.parse(readFileSync(path.join(appDir, '.update-pending', 'staged.json'), 'utf8'));
    return existsSync(path.join(appDir, '.update-pending', 'payload.zip')) ? meta : null;
  } catch {
    return null;
  }
}

/** Apply what was staged. Separate from staging, and separately refused. */
export function applyStagedClientUpdate({ appDir }) {
  const meta = pendingClientUpdate(appDir);
  need(meta, 'There is no update waiting to be applied.', 409);
  const r = installClientPayload({
    appDir,
    bundle: path.join(appDir, '.update-pending', 'payload.zip'),
    version: meta.version || 'unknown',
  });
  rmSync(path.join(appDir, '.update-pending'), { recursive: true, force: true });
  return r;
}

const bundleDigestOf = (bytes) => createHash('sha256').update(bytes).digest('hex');
