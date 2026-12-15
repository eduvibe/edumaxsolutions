// Optional separately hosted vendor. Only server-controlled HTTPS destinations and the scoped
// registration operations. The public operator UI, signing key and database are not on this port.
import https from "node:https";
import http from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { isIP } from "node:net";
import { networkInterfaces } from "node:os";
import { need } from "./core.mjs";
const isLoopback = (a) => /^127\./.test(a);
const UNSPECIFIED = new Set(["0.0.0.0", "::"]);
export const issuerOps = new Set([
  // A school that minted its own product ID introduces itself with it; the vendor
  // records the ID it was given rather than issuing one.
  "claim",
  "enrol",
  "refresh",
  "renewal-request",
  "activate-renewal",
  "adopt",
  "billing-start",
  "billing-check",
  "billing-resume",
  "release-key",
]);
// Say which link failed, in terms the person standing at the school PC can act on.
// The origin is already public (it is pinned into the installer), so naming it is safe.
export function issuerTrouble(u, e, timedOut) {
  const at = u.host;
  if (timedOut)
    return `No answer from ${at} within 8 seconds. Renewal is optional and nothing stops you teaching; check the vendor registry is running and that this PC can reach it.`;
  const code = e?.code || "";
  if (/CERT|TLS|SSL|SELF_SIGNED|ALTNAME/i.test(code))
    return `The certificate at ${at} is not the one this school was built to trust (${code}). If the build PC's address changed, build and install a new school installer.`;
  if (code === "ECONNREFUSED")
    return `Nothing is accepting connections at ${at}. Renewal is optional and nothing stops you teaching; start the vendor's registry, or issue a key by hand and paste it on the school's licence page.`;
  if (code === "ENOTFOUND" || code === "EAI_AGAIN")
    return `${at} could not be found on this network. Use the build PC's IPv4 address, not a computer name.`;
  if (code === "EHOSTUNREACH" || code === "ENETUNREACH" || code === "ETIMEDOUT")
    return `${at} does not answer from this school PC. Renewal is optional: a signed key issued by hand works with no network at all.`;
  if (code === "ECONNRESET" || code === "EPIPE")
    return `The connection to ${at} was closed before a license reply arrived. Retry, or issue a key by hand for this school's Server ID.`;
  return `The school could not reach ${at}${code ? " (" + code + ")" : ""}. Renewal is optional; a key issued by hand needs no network.`;
}
// For an installation with no vendor to reach. Every licensing call it makes fails
// in the same way, with a sentence that says why - so the office shows "vendor
// unreachable" rather than a stale term, and no address is implied.
export function keysOnlyClient() {
  return (op) => {
    need(
      op === "fixture",
      "This school is activated with a key from the vendor. There is no licensing server to contact.",
      409,
    );
    throw Object.assign(
      Error(
        "This school is activated with a key from the vendor. There is no licensing server to contact.",
      ),
      { status: 409 },
    );
  };
}
export function issuerClientFromEnv(env = process.env, ca) {
  const origin = typeof env.BRAVO_ISSUER_URL === "string" ? env.BRAVO_ISSUER_URL.trim() : "";
  need(origin, "Set BRAVO_ISSUER_URL to the trusted HTTPS origin of the hosted licensing registry.", 503);
  return issuerClient(origin, ca);
}
export function issuerClient(origin, ca) {
  const u = new URL(origin);
  need(
    u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      u.pathname === "/" &&
      !u.search &&
      !u.hash,
    "Configure a trusted vendor HTTPS origin.",
  );
  const agent = new https.Agent({ keepAlive: true, maxSockets: 8 });
  return (op, data) => {
    need(issuerOps.has(op), "Not a hosted licensing operation.", 403);
    return new Promise((resolve, reject) => {
      const req = https.request(
        new URL("/license/" + op, u),
        {
          method: "POST",
          agent,
          ca,
          minVersion: "TLSv1.2",
          rejectUnauthorized: true,
          headers: { "Content-Type": "application/json" },
        },
        (res) => {
          let n = 0,
            chunks = [];
          res.on("data", (b) => {
            if ((n += b.length) > 32768) req.destroy(Error("oversize"));
            else chunks.push(b);
          });
          res.on("error", fail);
          res.on("end", () => {
            try {
              const v = JSON.parse(Buffer.concat(chunks));
              if (res.statusCode !== 200) {
                need(
                  false,
                  "Vendor: " + (v.error || "License operation was rejected."),
                  [400, 403, 404, 409, 429].includes(res.statusCode) ? res.statusCode : 503,
                );
              }
              resolve(v);
            } catch (e) {
              reject(
                e.status
                  ? e
                  : unavailable(
                      `It answered with something that is not a license reply (HTTP ${res.statusCode}).`,
                    ),
              );
            }
          });
        },
      );
      function unavailable(detail) {
        const d = detail || issuerTrouble(u, null);
        return Object.assign(
          Error("The hosted license registry could not be verified or reached. " + d),
          { status: 503, cause: d },
        );
      }
      function fail(e) {
        reject(unavailable(timedOut ? issuerTrouble(u, null, true) : issuerTrouble(u, e)));
      }
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        req.destroy();
      }, 8000);
      req.on("close", () => clearTimeout(timer));
      req.on("error", fail);
      req.end(JSON.stringify(data));
    });
  };
}
// A refusal costs the peer its budget, never a school its licence. The budget used to
// be checked before reading the body, so twenty bad calls from one address answered
// even a well-formed, correctly authenticated refresh with 429 - and behind a proxy
// every school shares one address, so one attacker silenced the whole field. Now the
// operation is answered on its merits and the budget is consulted only when it has
// already been spent: a school with a valid registration is never held back by
// somebody else's refusals, while a peer that keeps guessing is still cut off.
export function licenseApi(reg, readBody) {
  const failures = new Map();
  const RATE = "Too many invalid license requests. Try again later.";
  return async (req, res) => {
    let status = 200,
      v;
    const peer = req.socket.remoteAddress,
      t = Date.now();
    try {
      const op = req.url.slice(9);
      need(
        req.method === "POST" &&
          req.url === "/license/" + op &&
          issuerOps.has(op) &&
          !req.headers.origin,
        "Not a licensing operation.",
        404,
      );
      const quota = failures.get(peer),
        spent = !!quota && quota.end > t && quota.n >= 20;
      if (spent) {
        // The budget is gone, so a wrong guess is answered without touching the
        // registry at all. A right one is still answered: the caller holding a
        // valid registration is a school, not the peer that spent the budget.
        try {
          v = await reg.internal(op, await readBody(req, 4096));
        } catch (e) {
          if (e.status === 403) e = Object.assign(Error(RATE), { status: 429 });
          throw e;
        }
      } else v = await reg.internal(op, await readBody(req, 4096));
      // Internal operations may update the tenant, billing ledger, or outbox. A hosted
      // store commits asynchronously, so do not acknowledge the licensing request until
      // every write issued by the operation has landed.
      try {
        if (typeof reg.settled === "function") await reg.settled();
        const health = typeof reg.health === "function" ? reg.health() : { ok: true };
        need(health.ok, "License service unavailable.", 503);
      } catch {
        need(false, "License service unavailable.", 503);
      }
    } catch (e) {
      status = e.status || 500;
      if (status === 403) {
        const q = failures.get(peer);
        if (q && q.end > t) q.n++;
        else {
          if (failures.size >= 4096) failures.delete(failures.keys().next().value);
          failures.set(peer, { n: 1, end: t + 60000 });
        }
      }
      v = { error: e.status ? e.message : "License service unavailable." };
    }
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      // This endpoint must never be indexed or crawled; it serves licences only.
      "X-Robots-Tag": "noindex, nofollow, noarchive",
    });
    res.end(JSON.stringify(v));
  };
}
// A bind address must be one this PC actually owns, or the listener fails with a bare
// EADDRNOTAVAIL after the banner already said it was ready. Report it in operator words.
export function bindFault(address, nics = networkInterfaces()) {
  const here = Object.entries(nics).flatMap(([nic, list]) =>
    (list || [])
      .filter((n) => n.family === "IPv4" || n.family === 4)
      .map((n) =>
        n.internal || /^127\./.test(n.address)
          ? `${nic} (loopback ${n.address})`
          : `${nic} (${n.address})`,
      ),
  );
  return Object.assign(
    Error(
      `This PC has no address ${address}, so it cannot serve the school trial there. Use one of: ${here.join(", ") || "none found - connect to the school network first"}. Run ipconfig to confirm the IPv4 of the adapter on the school LAN, then retry with that address.`,
    ),
    { setup: true, code: "EADDRNOTAVAIL", address, local: here },
  );
}
export function serveIssuer(reg, env, readBody, nics = networkInterfaces()) {
  const port = Number(env.BRAVO_ISSUER_PORT || env.PORT || 8080),
    bind = env.BRAVO_ISSUER_BIND || "0.0.0.0",
    certPath = env.BRAVO_ISSUER_CERT || "",
    keyPath = env.BRAVO_ISSUER_KEY || "",
    directTLS = !!certPath && !!keyPath;
  // Hosted platforms normally terminate public TLS at their ingress and provide PORT.
  // Direct TLS remains supported for a host that owns its certificate files itself.
  need(
    !!certPath === !!keyPath,
    "Set both BRAVO_ISSUER_CERT and BRAVO_ISSUER_KEY, or neither.",
  );
  need(
    directTLS || env.BRAVO_ISSUER_TLS_TERMINATED === "true",
    "Without a certificate pair, set BRAVO_ISSUER_TLS_TERMINATED=true only behind a trusted HTTPS ingress.",
  );
  if (directTLS)
    need(
      existsSync(certPath) && existsSync(keyPath),
      "The TLS certificate and key must be existing files on this host.",
    );
  need(
    isIP(bind) && Number.isInteger(port) && port >= 0 && port <= 65535,
    "Configure a valid vendor listener bind address and port.",
  );
  if (
    !isLoopback(bind) &&
    !UNSPECIFIED.has(bind) &&
    !Object.values(nics)
      .flat()
      .some((n) => n?.address === bind)
  )
    throw bindFault(bind, nics);

  const api = licenseApi(reg, readBody);
  const handler = (req, res) => {
    if (req.url === "/robots.txt") {
      res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      });
      return res.end("User-agent: *\nDisallow: /\n");
    }
    if (req.url.startsWith("/api/") && typeof reg.operatorApi === "function") {
      return reg.operatorApi(req, res, readBody).catch(() => {
        if (!res.headersSent) {
          res.writeHead(500, { "Content-Type": "application/json", "Cache-Control": "no-store" });
          res.end(JSON.stringify({ error: "The registry could not answer." }));
        }
      });
    }
    if (req.url === "/payments/paystack") return paymentWebhook(reg.billing, req, res, reg);
    return api(req, res);
  };
  const server = directTLS
    ? https.createServer({
        cert: readFileSync(certPath),
        key: readFileSync(keyPath),
        minVersion: "TLSv1.2",
        requestTimeout: 10000,
      }, handler)
    : http.createServer({ requestTimeout: 10000 }, handler);

  return server
    .on("error", (e) => {
      const owner = Object.assign(
        e.code === "EADDRNOTAVAIL"
          ? bindFault(bind, nics)
          : e.code === "EADDRINUSE"
            ? Error(`Port ${port} is already in use. Stop the other Bravo process or release ${bind}:${port}.`)
            : Error(`The vendor listener could not start (${e.code || e.message}). Check the host network configuration.`),
        { code: e.code },
      );
      console.error(owner.message);
      process.exitCode = 1;
    })
    .listen(port, bind, () =>
      console.log(directTLS ? "Vendor HTTPS licensing listener ready" : "Vendor listener ready behind HTTPS ingress"),
    );
}

// This route accepts a provider signature over the exact bytes, never a browser success page.
export async function paymentWebhook(billing, req, res, durability = null) {
  let status = 200;
  try {
    need(
      req.method === "POST" &&
        !req.headers.origin &&
        req.headers["content-type"]?.split(";")[0] === "application/json",
      "Invalid webhook.",
      400,
    );
    need(Number(req.headers["content-length"] || 0) <= 131072, "Too large.", 413);
    let n = 0;
    const chunks = [];
    for await (const b of req.iterator({ destroyOnReturn: false })) {
      n += b.length;
      need(n <= 131072, "Too large.", 413);
      chunks.push(b);
    }
    const raw = Buffer.concat(chunks);
    need(
      billing.signature(raw, req.headers["x-paystack-signature"]),
      "Unverified notification.",
      403,
    );
    let event;
    try {
      event = JSON.parse(raw);
    } catch {
      need(false, "Malformed notification.", 400);
    }
    if (event?.event === "charge.success" && /^REN-[0-9A-F]{16}$/.test(event.data?.reference || "")) {
      await billing.verifyPayment(event.data.reference);
      // Provider success is only acknowledged after the invoice/grant writes are durable.
      if (typeof durability?.settled === "function") await durability.settled();
      const health = typeof durability?.health === "function" ? durability.health() : { ok: true };
      need(health.ok, "Registry persistence unavailable.", 503);
    }
  } catch (e) {
    status = e.status || 503;
    req.resume();
  }
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify({ received: status === 200 }));
}
