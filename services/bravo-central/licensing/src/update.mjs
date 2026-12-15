// Installing an update, in two separated steps.
//
// `prepare` downloads a release the vendor signed, checks it against the sha256 in
// that signature, and unpacks it beside the running build. Nothing running is touched.
// `apply` is what swaps it in, and it is deliberately a separate call: a school must be
// able to finish teaching, and a school in the middle of an exam must be able to say no.
//
// The separation is the whole design. A download that fails leaves a school exactly as
// it was, and a restart is a decision someone makes at a moment they choose - which is
// also how a browser asks, and for the same reason.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, existsSync, rmSync, statSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readRelease, newerThan, readVersion } from '../shared/release.mjs';

const need = (ok, msg, status = 400) => {
  if (!ok) throw Object.assign(Error(msg), { status });
};

// The largest thing that will be accepted. The bundle is the vendor's own school setup, so
// this is a ceiling above the installer's real size (~400 MB) and nothing more.
export const MAX_BYTES = 900 * 1024 * 1024;

// Where a prepared update waits, beside the running build rather than over it.
export const pendingDir = (dir) => path.join(dir, 'update-pending');

/**
 * Download and verify a release, without applying it.
 *
 * `fetchBytes` is injected so this is testable without a network, exactly as `rpc` is
 * injected for the registry calls. It must return { status, bytes }.
 */
export async function prepare({ dir, release, publicKey, currentVersion, fetchBytes }) {
  const r = readRelease(release, publicKey);

  // Already on it, or ahead of it. Either way there is nothing to do, and saying so
  // plainly is better than downloading 400 MB to discover it.
  if (!newerThan(r.version, currentVersion))
    return { state: 'current', version: currentVersion, release: r };

  need(r.bytes <= MAX_BYTES, 'That update is larger than this server will accept.', 409);

  const res = await fetchBytes(r.url);
  need(res && res.status === 200, 'The update could not be downloaded. Try again later.', 502);
  const bytes = Buffer.from(await res.arrayBuffer());
  need(bytes.length === r.bytes, 'The downloaded update is not the size the vendor published.', 502);

  const digest = createHash('sha256').update(bytes).digest('hex');
  need(digest === r.sha256, 'The downloaded update is not the one the vendor signed. It was discarded.', 502);

  // Written only after the hash matches, so a partial or substituted download never
  // reaches the pending directory at all.
  const to = pendingDir(dir);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  writeFileSync(path.join(to, 'bundle.bin'), bytes);
  writeFileSync(path.join(to, 'release'), release);
  writeFileSync(
    path.join(to, 'staged'),
    JSON.stringify({ version: r.version, bytes: r.bytes, readyAt: Math.floor(Date.now() / 1000) }),
  );
  return { state: 'ready', version: r.version, release: r, restored: false };
}

/** What is waiting, if anything. Read-only, so the bell can ask cheaply. */
export function pending(dir) {
  const file = path.join(pendingDir(dir), 'staged');
  if (!existsSync(file)) return null;
  try {
    const s = JSON.parse(String(readFileSync(file)));
    return readVersion(s.version) ? s : null;
  } catch {
    return null;
  }
}

/**
 * Whether an update may be applied right now.
 *
 * The only genuinely dangerous moment for a school server is a sitting in progress: a
 * restart mid-exam is the one update failure that cannot be undone by waiting. So the
 * rule is a refusal with a reason, not a warning, and the decision stays with whoever
 * is at the machine.
 */
export function applyBlocked({ sitting }) {
  if (sitting) return 'An examination is in progress. Apply the update when it is finished.';
  return null;
}

/**
 * Hand the prepared update to a process that outlives this one.
 *
 * An application cannot replace the files it is running from. So this returns the command
 * the caller must start detached and then exit - the caller owns its own shutdown, because
 * only it knows when it is safe to stop (no sitting, nothing being written).
 */
export function handover({ dir, appDir, version, readyFile, node = process.execPath }) {
  // Resolved from this module's own location, so it works from a packed build and from a
  // checkout without either knowing where the other is.
  const script = fileURLToPath(new URL('../setup/apply-update.mjs', import.meta.url));
  // The bundle is the setup executable the vendor already builds; the helper runs it.
  return {
    command: node,
    args: [
      script,
      appDir,
      path.join(pendingDir(dir), 'bundle.bin'),
      String(version),
      readyFile,
    ],
  };
}

/**
 * Swap the prepared update in.
 *
 * `install` is injected: it is the platform step (replacing the application payload and
 * restarting), and keeping it behind a function means this module never needs to know
 * how the EXE is laid out on disk. It is called only after every check above passes.
 */
export async function apply({ dir, install, sitting }) {
  const blocked = applyBlocked({ sitting });
  need(!blocked, blocked, 409);
  const staged = pending(dir);
  need(staged, 'There is no update waiting to be applied.', 409);
  // The previous build is kept by the install step, which knows the application
  // directory; here only the intent is recorded, so a crash between the two leaves a
  // trace rather than a mystery.
  const from = pendingDir(dir),
    keep = path.join(dir, 'update-previous');
  rmSync(keep, { recursive: true, force: true });
  mkdirSync(keep, { recursive: true });
  writeFileSync(path.join(keep, 'version'), String(staged.version));
  await install({ dir, bundle: path.join(from, 'bundle.bin'), version: staged.version });
  rmSync(from, { recursive: true, force: true });
  return { version: staged.version, applied: true };
}

/** Whether a previous build is available to go back to, and which. */
export function rollbackAvailable(dir) {
  const file = path.join(dir, 'update-previous', 'version');
  try {
    return statSync(file).isFile() ? { version: String(readFileSync(file)).trim() } : null;
  } catch {
    return null;
  }
}
