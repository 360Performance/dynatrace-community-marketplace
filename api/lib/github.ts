import { isErrorEnvelopeError } from "@dynatrace-sdk/client-app-engine-registry";
import { appSettingsObjectsClient } from "@dynatrace-sdk/client-app-settings-v2";

export const GITHUB_API = "https://api.github.com";
export const SOURCE_SCHEMA_ID = "repository-source";
// Written by the check action of the marketplace; a release that carries it passed the check.
const MANIFEST_ASSET = "marketplace-manifest.json";
const OWNER_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;
const SOURCE_URL_PATTERN = /^https:\/\/github\.com\/([^/]+)(?:\/([^/]+))?$/;

export interface ReleaseAsset {
  id: string;
  name: string;
  size: number;
  /** How often GitHub counted this asset as downloaded. */
  downloads: number;
}

export interface Release {
  id: number;
  tag: string;
  name: string;
  prerelease: boolean;
  publishedAt?: string;
  /** The release carries the manifest written by the marketplace check action. */
  checked: boolean;
  /** Id of the manifest asset. Installing fetches it once, so GitHub's download count of the manifest counts installs through the marketplace. */
  manifestAssetId?: string;
  assets: ReleaseAsset[];
}

interface GithubRelease {
  id: number;
  tag_name: string;
  name: string | null;
  prerelease: boolean;
  draft: boolean;
  published_at: string | null;
  assets: {
    id: number;
    name: string;
    size: number;
    download_count?: number;
  }[];
}

export class GithubError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export function validateRepository(owner: unknown, repo: unknown): void {
  if (typeof owner !== "string" || !OWNER_PATTERN.test(owner)) {
    throw new Error('Enter a valid GitHub owner, for example "my-org".');
  }
  if (typeof repo !== "string" || !REPO_PATTERN.test(repo)) {
    throw new Error(
      'Enter a valid GitHub repository name, for example "my-app".',
    );
  }
}

export function githubHeaders(
  accept: string,
  token?: string,
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: accept,
    "X-GitHub-Api-Version": "2022-11-28",
    // GitHub rejects requests without a User-Agent.
    "User-Agent": "dynatrace-community-marketplace",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function githubFailure(status: number, subject: string): GithubError {
  switch (status) {
    case 401:
      return new GithubError(
        "GitHub rejected the access token. Check the token and try again.",
        status,
      );
    case 403:
      return new GithubError(
        "GitHub denied the request, possibly because of the rate limit. Add an access token and try again.",
        status,
      );
    case 404:
      return new GithubError(
        `${subject} was not found. For private repositories, add an access token with read access.`,
        status,
      );
    default:
      return new GithubError(`GitHub responded with status ${status}.`, status);
  }
}

export async function listReleases(
  owner: string,
  repo: string,
  token: string | undefined,
  count: number,
): Promise<Release[]> {
  const response = await fetch(
    `${GITHUB_API}/repos/${owner}/${repo}/releases?per_page=${count}`,
    {
      headers: githubHeaders("application/vnd.github+json", token),
    },
  );
  if (!response.ok) {
    throw githubFailure(response.status, `Repository ${owner}/${repo}`);
  }
  const releases = (await response.json()) as GithubRelease[];
  return releases
    .filter((release) => !release.draft)
    .map((release) => ({
      id: release.id,
      tag: release.tag_name,
      name: release.name || release.tag_name,
      prerelease: release.prerelease,
      publishedAt: release.published_at ?? undefined,
      checked: release.assets.some((asset) => asset.name === MANIFEST_ASSET),
      manifestAssetId: release.assets.find(
        (asset) => asset.name === MANIFEST_ASSET,
      )?.id.toString(),
      assets: release.assets
        .filter((asset) => asset.name.toLowerCase().endsWith(".zip"))
        .map((asset) => ({
          id: String(asset.id),
          name: asset.name,
          size: asset.size,
          downloads: asset.download_count ?? 0,
        })),
    }));
}

export interface Source {
  url: string;
  token?: string;
}

/**
 * Reads a configured source. Only app functions receive the token in plain text;
 * the UI only ever sees a masked value.
 */
export async function getSource(objectId: string): Promise<Source> {
  const object = await appSettingsObjectsClient.getAppSettingsObjectByObjectId({
    objectId,
  });
  const value = object.value as { url?: string; token?: string } | undefined;
  if (!value?.url) {
    throw new Error("The source has no URL.");
  }
  return { url: value.url, token: value.token || undefined };
}

export function parseSourceUrl(url: string): { owner: string; repo?: string } {
  const match = SOURCE_URL_PATTERN.exec(url);
  if (!match) {
    throw new Error(
      `"${url}" is not a GitHub organisation or repository link.`,
    );
  }
  validateRepository(match[1], match[2] ?? "placeholder");
  return { owner: match[1], repo: match[2] };
}

export function describeError(error: unknown): string {
  if (isErrorEnvelopeError(error)) {
    return error.body.error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "The request failed unexpectedly.";
}
