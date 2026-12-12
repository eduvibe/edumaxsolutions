import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLatestBravoRelease, githubReleaseConfig, latestGithubDownloadUrl } from "@/lib/bravo/github-release";

afterEach(() => vi.unstubAllEnvs());

const goodRelease = {
  draft: false,
  prerelease: false,
  tag_name: "v1.4.2",
  body: "Windows release with signed installer.",
  assets: [{
    name: "BravoCentral.exe",
    size: 123456,
    digest: `sha256:${"a".repeat(64)}`,
    browser_download_url: "https://github.com/eduvibe/bravo-central/releases/download/v1.4.2/BravoCentral.exe",
  }],
};
const publicEnv = {
  ...process.env,
  BRAVO_CENTRAL_GITHUB_REPOSITORY: "eduvibe/bravo-central",
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("Bravo Central GitHub release integration", () => {
  it("requires a safe, configured repository and builds a latest-release download URL", () => {
    expect(githubReleaseConfig({ ...process.env, BRAVO_CENTRAL_GITHUB_REPOSITORY: "https://evil.example/x" }).enabled).toBe(false);
    expect(latestGithubDownloadUrl({ ...process.env, BRAVO_CENTRAL_GITHUB_REPOSITORY: "eduvibe/bravo-central" }))
      .toBe("https://github.com/eduvibe/bravo-central/releases/latest/download/BravoCentral.exe");
  });

  it("reads version, exact asset size, API SHA-256 and the repository download URL", async () => {
    const fetcher = vi.fn(async () => response(goodRelease));
    await expect(fetchLatestBravoRelease(publicEnv, fetcher)).resolves.toEqual({
      version: "1.4.2",
      bytes: 123456,
      sha256: "a".repeat(64),
      url: goodRelease.assets[0].browser_download_url,
      notes: "Windows release with signed installer.",
    });
    expect(fetcher).toHaveBeenCalledWith(
      "https://api.github.com/repos/eduvibe/bravo-central/releases/latest",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("fails closed if release asset digest, tag, asset, or URL is not trustworthy", async () => {
    const noDigest = structuredClone(goodRelease);
    delete (noDigest.assets[0] as Partial<(typeof goodRelease.assets)[0]>).digest;
    await expect(fetchLatestBravoRelease(publicEnv, async () => response(noDigest)))
      .rejects.toThrow(/did not provide a SHA-256 digest/);

    const badTag = { ...goodRelease, tag_name: "latest" };
    await expect(fetchLatestBravoRelease(publicEnv, async () => response(badTag)))
      .rejects.toThrow(/three-part version/);

    const evilUrl = structuredClone(goodRelease);
    evilUrl.assets[0].browser_download_url = "https://github.com.evil.example/eduvibe/bravo-central/releases/download/v1.4.2/BravoCentral.exe";
    await expect(fetchLatestBravoRelease(publicEnv, async () => response(evilUrl)))
      .rejects.toThrow(/does not match the configured GitHub release asset/);
  });
});
