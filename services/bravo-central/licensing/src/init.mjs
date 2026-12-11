import { generate } from 'selfsigned';
import { generateKeyPairSync, createPublicKey } from 'node:crypto';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { token, knownFile, secureFile } from './core.mjs';
export async function initialize(dir, { mode = 'demo', issuerPublic } = {}) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!['demo', 'registry', 'school'].includes(mode)) throw Error('Unknown installation mode.');
  if (mode === 'school') {
    const src = readFileSync(issuerPublic, 'utf8'),
      trusted = createPublicKey(src);
    if (trusted.asymmetricKeyType !== 'ed25519' || !src.startsWith('-----BEGIN PUBLIC KEY-----'))
      throw Error('Supply only the trusted Ed25519 public key of the vendor.');
    const f = path.join(dir, 'registry.public.pem');
    if (!existsSync(f)) secureFile(f, src);
    else if (!createPublicKey(readFileSync(f)).equals(trusted))
      throw Error('Vendor signing identity differs from this installation.');
    if (existsSync(path.join(dir, 'registry.signing.key')))
      throw Error(
        'Use a school-only installation for a hosted issuer. Never install a vendor private key on the school server.',
      );
  }
  for (const name of mode === 'demo'
    ? ['vendor', 'school']
    : mode === 'registry'
      ? ['vendor']
      : ['school']) {
    if (!existsSync(path.join(dir, name + '.crt'))) {
      let r = await generate([{ name: 'commonName', value: 'localhost' }], {
        keyType: 'ec',
        algorithm: 'sha256',
        extensions: [
          { name: 'basicConstraints', cA: true },
          {
            name: 'subjectAltName',
            altNames: [
              { type: 2, value: 'localhost' },
              { type: 7, ip: '127.0.0.1' },
            ],
          },
        ],
      });
      secureFile(path.join(dir, name + '.key'), r.private);
      secureFile(path.join(dir, name + '.crt'), r.cert);
    }
    knownFile(dir, name + '.link', () => token(32));
  }
  if (mode !== 'school' && !existsSync(path.join(dir, 'registry.public.pem'))) {
    const kp = generateKeyPairSync('ed25519');
    secureFile(
      path.join(dir, 'registry.signing.key'),
      kp.privateKey.export({ format: 'pem', type: 'pkcs8' }),
    );
    secureFile(
      path.join(dir, 'registry.public.pem'),
      kp.publicKey.export({ format: 'pem', type: 'spki' }),
    );
  }
}
