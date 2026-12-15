#!/usr/bin/env node

// Public, unauthenticated probes from the Bravo Central deployment checklist.
// Run from a machine allowed to reach the deployed origin; this script never sends secrets.
const origin = (process.env.BRAVO_LIVE_ORIGIN || "https://www.edumaxsolutions.com.ng").replace(/\/+$/, "");
const timeoutMs = 12_000;

const json = (value) => JSON.stringify(value);
const cases = [
  {
    method: "POST", path: "/license/public-key", body: "{}", contentType: "application/json",
    expected: [404, { error: "Not a licensing operation." }],
  },
  {
    method: "POST", path: "/license/enrol", body: "{}", contentType: "application/json",
    expected: [404, { error: "Unknown school registration." }],
  },
  {
    method: "POST", path: "/license/enrol", body: "{}", contentType: "application/json",
    headers: { Origin: origin }, expected: [404, { error: "Not a licensing operation." }],
  },
  {
    method: "POST", path: "/payments/paystack", body: "{}", contentType: "application/json",
    expected: [403, { received: false }],
  },
  {
    method: "POST", path: "/license/enrol", body: "{}", contentType: "text/plain",
    expected: [415, { error: "Expected a JSON action." }],
  },
  {
    method: "POST", path: "/license/claim", body: JSON.stringify({ name: "x".repeat(5_000) }), contentType: "application/json",
    expected: [413, { error: "Document exceeds the size limit." }],
  },
  {
    method: "POST", path: "/license/release-key", body: "{}", contentType: "application/json",
    expected: [403, { error: "Registration not recognized." }],
  },
  {
    method: "GET", path: "/license/enrol",
    expected: [404, { error: "Not a licensing operation." }],
  },
  {
    method: "GET", path: "/license/release-key",
    expected: [404, { error: "Not a licensing operation." }],
  },
  {
    method: "GET", path: "/bravo-central/api/state",
    expected: [405, { error: "Use POST for registry operations." }],
  },
];

let failures = 0;
for (const probe of cases) {
  const headers = new Headers(probe.headers);
  if (probe.contentType) headers.set("content-type", probe.contentType);
  let status;
  let raw;
  let actual;
  try {
    const response = await fetch(`${origin}${probe.path}`, {
      method: probe.method,
      headers,
      ...(probe.body === undefined ? {} : { body: probe.body }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    status = response.status;
    raw = await response.text();
    try { actual = JSON.parse(raw); } catch { actual = raw; }
  } catch (error) {
    failures += 1;
    console.log(`${probe.method} ${probe.path} -> FETCH ERROR: ${error instanceof Error ? error.message : String(error)}`);
    continue;
  }

  const [expectedStatus, expectedBody] = probe.expected;
  const passed = status === expectedStatus && json(actual) === json(expectedBody);
  if (!passed) failures += 1;
  console.log(`${passed ? "PASS" : "FAIL"} ${probe.method} ${probe.path} -> ${status} ${raw}`);
}

console.log(`\n${cases.length - failures}/${cases.length} live probes matched at ${origin}`);
if (failures) process.exitCode = 1;
