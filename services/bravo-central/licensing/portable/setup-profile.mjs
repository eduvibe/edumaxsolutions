// A school appends DATA ONLY after the NSIS image, never code or an archive.
// The NSIS CRC covers the original installer; the school verifies the grant at pairing.
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
const marker = Buffer.from('BRAVO-ISSUED-1'),
  footer = 4 + marker.length,
  max = 16 * 1024;
function length(tail) {
  const n = tail.length === footer && tail.subarray(4).equals(marker) && tail.readUInt32LE();
  if (!n || n > max) throw Error('Use Bravo-Student-Setup.exe downloaded from your school.');
  return n;
}
export function profileTrailer(profile) {
  const bytes = Buffer.from(JSON.stringify(profile)),
    tail = Buffer.alloc(footer);
  tail.writeUInt32LE(bytes.length);
  marker.copy(tail, 4);
  length(tail);
  return Buffer.concat([bytes, tail]);
}
export function readIssuedProfile(file) {
  const fd = openSync(file, 'r');
  try {
    const size = fstatSync(fd).size;
    const read = (n, pos) => {
      const buf = Buffer.alloc(n);
      if (pos < 0 || readSync(fd, buf, 0, n, pos) !== n)
        throw Error('Incomplete student installer.');
      return buf;
    };
    const n = length(read(footer, size - footer));
    return decodeTrailer(read(n + footer, size - footer - n));
  } finally {
    closeSync(fd);
  }
}
// Verify the exact suffix (also used by the artifact-consuming test controller).
export function decodeTrailer(tail) {
  const n = length(tail.subarray(-footer));
  if (tail.length !== n + footer) throw Error('Invalid issued profile length.');
  return JSON.parse(tail.subarray(0, n));
}
