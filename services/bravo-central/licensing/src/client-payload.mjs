// The client update payload: what a device downloads to update itself.
//
// Not the setup EXE. Measured in `setup/install-files.mjs`: a student setup *refuses* to install over
// an existing client ("Remove Bravo Student in Windows Settings > Apps, then run this setup again").
// That refusal is correct for a first install and useless for an update, so an update is not an
// installer at all - it is the set of files the client runs, and the device swaps them in place.
//
// The payload is built when the school is packaged, from the same sources the client installer uses
// (`dist/app.js`, `web/index.html`, the art and models), and shipped with the school build. That way
// the school serves a payload known to be complete rather than assembling one at runtime from
// whatever happens to be on disk.
import path from 'node:path';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { zipSync } from '../portable/fflate.mjs';

const need = (ok, msg, status = 400) => {
  if (!ok) throw Object.assign(Error(msg), { status });
};

export const PAYLOAD = 'dist/client-update.zip';
export const PAYLOAD_STAMP = 'dist/client-update.json';

// The same file set a student client is installed with, mapped to where it lives in the client.
// Kept next to the serving code so a mismatch is a failing test rather than a mystery at a school.
export const CLIENT_FILES = [
  ['ui/app.js', 'dist/app.js'],
  ['ui/app.css', 'dist/app.css'],
  ['ui/word-math.js', 'dist/word-math.js'],
  ['ui/face-worker.js', 'dist/face-worker.js'],
  ['ui/index.html', 'web/index.html'],
  ['ui/campus.jpg', 'web/art/campus.jpg'],
  ['ui/desk.jpg', 'web/art/desk.jpg'],
  ['ui/bravo.png', 'web/brand/bravo.png'],
  ['ui/frame-assets/face.tflite', 'web/models/blazeface-short.tflite'],
];

/** Build the payload from a source tree. Used at packaging time, never at a school. */
export function buildClientPayload(root, version) {
  const files = {};
  for (const [to, from] of CLIENT_FILES) {
    const full = path.join(root, from);
    need(existsSync(full), `The client payload is missing ${from}.`, 409);
    files[to] = new Uint8Array(readFileSync(full));
  }
  const dir = path.join(root, 'node_modules/@mediapipe/tasks-vision/wasm');
  if (existsSync(dir))
    for (const n of ['vision_wasm_internal', 'vision_wasm_nosimd_internal'])
      for (const ext of ['js', 'wasm'])
        files[`ui/frame-assets/${n}.${ext}`] = new Uint8Array(readFileSync(path.join(dir, `${n}.${ext}`)));
  files['version.json'] = new Uint8Array(Buffer.from(JSON.stringify({ version })));
  const zip = zipSync(files, { level: 6 });
  return { zip, sha256: createHash('sha256').update(zip).digest('hex'), version, bytes: zip.length };
}

/** What this school has to hand out, or null. Never a partial answer. */
export function localPayload(dir) {
  const file = path.join(dir, PAYLOAD),
    stamp = path.join(dir, PAYLOAD_STAMP);
  if (!existsSync(file) || !existsSync(stamp)) return null;
  const st = lstatSync(file);
  if (!st.isFile()) return null;
  const bytes = readFileSync(file),
    sha256 = createHash('sha256').update(bytes).digest('hex');
  let meta = {};
  try {
    meta = JSON.parse(readFileSync(stamp, 'utf8'));
  } catch {
    return null;
  }
  // A stamp whose digest disagrees with the file is not a payload anyone should install: it means
  // the archive was changed after it was built, which is exactly what the digest is for.
  if (meta.sha256 && meta.sha256 !== sha256) return null;
  return { file, bytes: bytes.length, sha256, version: meta.version || null };
}

/**
 * Replace the payload a school serves, against the digest the vendor or the build published.
 *
 * Written to a temporary file and renamed, so a device downloading during an update gets either the
 * old payload or the new one and never a half-written file.
 */
export function installPayloadFile({ dir, incoming, digest, version }) {
  need(existsSync(incoming), 'The client update is missing.', 409);
  need(!statSync(incoming).isDirectory(), 'The client update is not a file.', 409);
  const bytes = readFileSync(incoming),
    sha256 = createHash('sha256').update(bytes).digest('hex');
  need(
    sha256 === String(digest || '').toLowerCase(),
    'The client update does not match the digest it was published with. It was not installed.',
    409,
  );
  const to = path.join(dir, PAYLOAD),
    tmp = to + '.incoming';
  writeFileSync(tmp, bytes);
  renameSync(tmp, to);
  writeFileSync(
    path.join(dir, PAYLOAD_STAMP),
    JSON.stringify({ version: version || null, sha256 }),
  );
  return { sha256, version: version || null, bytes: bytes.length };
}

/**
 * A payload member is safe only if it stays inside the client directory and is not the pairing
 * identity. Checked against the names in the archive, before any file is written.
 */
export function memberIsSafe(name) {
  const clean = String(name).replace(/\\/g, '/');
  return (
    Boolean(clean) &&
    !clean.startsWith('/') &&
    !/^[a-zA-Z]:/.test(clean) &&
    !clean.split('/').some((p) => p === '..' || p === '') &&
    clean !== 'connection.json'
  );
}
