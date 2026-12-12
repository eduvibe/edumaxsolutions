import { readVersion } from "../../../services/bravo-central/licensing/shared/release.mjs";

const MAX_RELEASE_BYTES = 900 * 1024 * 1024;
const REPOSITORY_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const ASSET_RE = /^[A-Za-z0-9_.-]+\.exe$/i;

type GitHubRelease = {
  draft?: boolean;
  prerelease?: boolean;
  tag_name?: unknown;
  body?: unknown;
  assets?: unknown;
};
type GitHubAsset = {
  name?: unknown;
  size?: unknown;
  digest?: unknown;
  browser_download_url?: unknown;
};

export type LatestBravoRelease = {
  version: string;
  bytes: number;
  sha256: string;
  url: string;
  notes: string;
};

export class GitHubReleaseError extends Error {
  status: number;
  constructor(message: string, status = 503) {
    super(message);
    this.status = status;
  }
}

export function githubReleaseConfig(env: NodeJS.ProcessEnv = process.env) {
  const repository = env.BRAVO_CENTRAL_GITHUB_REPOSITORY?.trim() || "";
  const assetName = env.BRAVO_CENTRAL_GITHUB_ASSET?.trim() || "BravoCentral.exe";
  if (!repository || !REPOSITORY_RE.test(repository) || repository.split("/").some((part) => part === "." || part === "..")) {
    return { enabled: false as const, repository: "", assetName };
  }
  if (!ASSET_RE.test(assetName)) {
    return { enabled: false as const, repository: "", assetName: "" };
  }
  return { enabled: true as const, repository, assetName };
}

export async function fetchLatestBravoRelease(
  env: NodeJS.ProcessEnv = process.env,
  fetcher: typeof fetch = fetch,
): Promise<LatestBravoRelease> {
  const config = githubReleaseConfig(env);
  if (!config.enabled) throw new GitHubReleaseError("Bravo Central GitHub release repository is not configured.", 503);

  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "EduMax-Bravo-Central-release-sync",
  };
  const token = env.BRAVO_CENTRAL_GITHUB_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetcher(`https://api.github.com/repos/${config.repository}/releases/latest`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new GitHubReleaseError("Could not reach the configured Bravo Central GitHub release repository.", 503);
  }
  if (!response.ok) {
    const message = response.status === 404 || response.status === 403
      ? "GitHub latest release is unavailable. Confirm the repository, release visibility, and server-side GitHub token."
      : "GitHub latest release lookup failed.";
    throw new GitHubReleaseError(message, 503);
  }

  let release: GitHubRelease;
  try {
    release = (await response.json()) as GitHubRelease;
  } catch {
    throw new GitHubReleaseError("GitHub returned invalid release metadata.", 503);
  }
  if (release.draft || release.prerelease) {
    throw new GitHubReleaseError("The latest GitHub release must be published and stable.", 503);
  }
  const tag = typeof release.tag_name === "string" ? release.tag_name.trim() : "";
  const version = tag.replace(/^v/i, "");
  if (!readVersion(version)) {
    throw new GitHubReleaseError("The latest GitHub release tag must be a three-part version such as v1.2.3.", 503);
  }

  const assets = Array.isArray(release.assets) ? release.assets as GitHubAsset[] : [];
  const asset = assets.find((candidate) => candidate?.name === config.assetName);
  if (!asset) throw new GitHubReleaseError(`The latest GitHub release has no ${config.assetName} asset.`, 503);

  const bytes = asset.size;
  if (!Number.isSafeInteger(bytes) || Number(bytes) <= 0 || Number(bytes) > MAX_RELEASE_BYTES) {
    throw new GitHubReleaseError("The latest GitHub installer has an invalid or unsupported file size.", 503);
  }
  const digest = typeof asset.digest === "string" ? /^sha256:([a-f0-9]{64})$/i.exec(asset.digest) : null;
  if (!digest) {
    throw new GitHubReleaseError("GitHub did not provide a SHA-256 digest for the installer asset; release sync is fail-closed.", 503);
  }
  const url = typeof asset.browser_download_url === "string" ? asset.browser_download_url : "";
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new GitHubReleaseError("GitHub returned an invalid installer download URL.", 503);
  }
  const expectedPrefix = `/${config.repository}/releases/download/${encodeURIComponent(tag)}/`;
  if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "github.com" || parsedUrl.username || parsedUrl.password || !parsedUrl.pathname.startsWith(expectedPrefix) || decodeURIComponent(parsedUrl.pathname.slice(expectedPrefix.length)) !== config.assetName || parsedUrl.search || parsedUrl.hash) {
    throw new GitHubReleaseError("The installer URL does not match the configured GitHub release asset.", 503);
  }

  return {
    version,
    bytes: Number(bytes),
    sha256: digest[1].toLowerCase(),
    url,
    notes: typeof release.body === "string" ? release.body.slice(0, 300) : "",
  };
}

export function latestGithubDownloadUrl(env: NodeJS.ProcessEnv = process.env) {
  const config = githubReleaseConfig(env);
  if (!config.enabled) return null;
  return `https://github.com/${config.repository}/releases/latest/download/${encodeURIComponent(config.assetName)}`;
}
