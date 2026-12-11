import https from 'node:https';
import { read, need } from './core.mjs';
export const ports = (n = 4310) => ({
  vendor: +n,
  school: +n + 1,
  client: +n + 2,
  registryTLS: +n + 10000,
  schoolTLS: +n + 10001,
});
// Reuse verified peer connections. A school can have many seats, not one TLS
// handshake or DB connection per student. Certificate/link rotations require restart.
const peers = new Map();
function peer(dir, cert, port) {
  const k = JSON.stringify([dir, cert, port]);
  if (!peers.has(k))
    peers.set(k, {
      agent: new https.Agent({ keepAlive: true, maxSockets: 80, maxFreeSockets: 16 }),
      ca: read(dir, cert + '.crt'),
      link: read(dir, cert + '.link'),
    });
  return peers.get(k);
}
export function callLocal(dir, cert, port, route, body, headers = {}) {
  const data = Buffer.from(JSON.stringify(body)),
    target = peer(dir, cert, port);
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: '127.0.0.1',
        port,
        servername: 'localhost',
        ca: target.ca,
        agent: target.agent,
        path: '/internal/' + route,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': data.length,
          'X-Studio-Link': target.link,
          ...headers,
        },
        timeout: 9000,
      },
      (res) => {
        let chunks = [];
        res.on('data', (v) => chunks.push(v));
        res.on('end', () => {
          try {
            let v = JSON.parse(Buffer.concat(chunks));
            need(
              res.statusCode === 200,
              v.error || 'Local service rejected the request.',
              res.statusCode,
            );
            resolve(v);
          } catch (e) {
            reject(e);
          }
        });
      },
    );
    req.on('error', () =>
      reject(
        Object.assign(new Error('The paired local service could not be verified or reached.'), {
          status: 503,
        }),
      ),
    );
    req.on('timeout', () => req.destroy());
    req.end(data);
  });
}
