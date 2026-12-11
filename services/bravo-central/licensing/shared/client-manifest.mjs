// What is installed at a client's own root. One list, no dependencies.
//
// It lives in `shared/` on purpose: the packager imports it, and so does the test that builds the
// flat client layout and resolves every import in it. `src/package-client.mjs` cannot be imported
// by a test - it pulls in the Electron downloader and NSIS - and a hand-written second copy in the
// test would drift, leaving a test that passes while a device is missing a file its own code
// imports. That is exactly the bug this list exists to prevent.
export const CLIENT_ROOT_FILES = [
  'client.mjs',
  'candidate-ops.mjs',
  'session.mjs',
  'windows.mjs',
  'lockdown.ps1',
  'connection.mjs',
  'lan-discovery.mjs',
  'key-protection.mjs',
  'START-HERE.txt',
  // The client must be able to update itself, so the code that does it has to be on the device.
  // Before this it was not, which is why a device could be told it was stale and still had no way
  // to become current.
  'update-client.mjs',
  // The unzip used to unpack an update. Vendored rather than resolved, because the client ships no
  // node_modules, and placed flat beside `update-client.mjs` because that is where it imports it.
  'fflate.mjs',
];
