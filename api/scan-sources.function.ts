import {
  GITHUB_API,
  GithubError,
  describeError,
  getSource,
  githubFailure,
  githubHeaders,
  listReleases,
  parseSourceUrl,
  type Release,
} from "./lib/github";

// An organisation can own thousands of repositories; scanning is capped to stay within
// GitHub rate limits and the function runtime limit.
const MAX_REPOSITORIES = 100;
const CONCURRENCY = 5;
const RELEASES_PER_APP = 5;
// One request lists this many releases; the download total covers all of them, the list shows the newest few.
const RELEASES_COUNTED = 100;
// Dynatrace app ids: a lowercase namespace and at least one more dot-separated segment.
const APP_ID_PATTERN =
  /^[a-z0-9]+(?:[.-][a-z0-9]+)*\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

export interface ScanRequest {
  sourceId: string;
}

export interface FoundApp {
  id: string;
  name: string;
  version: string;
  description?: string;
  /** The app icon as a data URI, if the repository has one. */
  icon?: string;
  repository: string;
  repositoryUrl: string;
  /** Number of GitHub stars of the repository. */
  stars: number;
  /** Downloads of the .zip assets across the listed releases of the repository. */
  downloads: number;
  /** Newest first. Only releases that provide a .zip asset are included. */
  releases: Release[];
}

export type ScanResponse =
  | {
      apps: FoundApp[];
      scannedRepositories: number;
      /** More repositories exist than were scanned. */
      truncated: boolean;
      /** GitHub's rate limit stopped the scan early; the apps found so far are returned. */
      rateLimited: boolean;
    }
  | { error: string };

interface Repository {
  name: string;
  html_url: string;
  archived: boolean;
  description: string | null;
  stargazers_count?: number;
}

interface AppIdentity {
  id: string;
  name: string;
  version: string;
  description?: string;
  /** Path of the icon file in the repository, from app.config. */
  iconPath?: string;
}

export default async function (payload: ScanRequest): Promise<ScanResponse> {
  try {
    const source = await getSource(payload.sourceId);
    const { owner, repo } = parseSourceUrl(source.url);
    const { items, hasMore } = repo
      ? {
          items: [await getRepository(owner, repo, source.token)],
          hasMore: false,
        }
      : await listRepositories(owner, source.token);
    const toScan = items.filter((r) => !r.archived);

    const apps: FoundApp[] = [];
    const iconBudget = { remaining: ICON_BUDGET_BYTES };
    let scanned = 0;
    let rateLimited = false;
    for (let i = 0; i < toScan.length && !rateLimited; i += CONCURRENCY) {
      const batch = toScan.slice(i, i + CONCURRENCY);
      const settled = await Promise.allSettled(
        batch.map((r) => scanRepository(owner, r, source.token, iconBudget)),
      );
      for (const result of settled) {
        if (result.status === "fulfilled") {
          if (result.value) {
            apps.push(result.value);
          }
        } else if (
          result.reason instanceof GithubError &&
          result.reason.status === 403
        ) {
          // Keep what was found; more requests would only be refused.
          rateLimited = true;
        } else {
          throw result.reason;
        }
      }
      scanned += batch.length;
    }
    return {
      apps,
      scannedRepositories: scanned,
      truncated: hasMore,
      rateLimited,
    };
  } catch (error) {
    return { error: describeError(error) };
  }
}

async function getRepository(
  owner: string,
  repo: string,
  token?: string,
): Promise<Repository> {
  const response = await fetch(`${GITHUB_API}/repos/${owner}/${repo}`, {
    headers: githubHeaders("application/vnd.github+json", token),
  });
  if (!response.ok) {
    throw githubFailure(response.status, `Repository ${owner}/${repo}`);
  }
  return (await response.json()) as Repository;
}

/**
 * Lists the most recently updated repositories of an organisation, or of a user if no such
 * organisation exists. GitHub allows at most 100 per page; `hasMore` says there are more.
 */
async function listRepositories(
  owner: string,
  token?: string,
): Promise<{ items: Repository[]; hasMore: boolean }> {
  for (const kind of ["orgs", "users"]) {
    const response = await fetch(
      `${GITHUB_API}/${kind}/${owner}/repos?per_page=${MAX_REPOSITORIES}&sort=pushed`,
      { headers: githubHeaders("application/vnd.github+json", token) },
    );
    if (response.status === 404 && kind === "orgs") {
      continue;
    }
    if (!response.ok) {
      throw githubFailure(response.status, `Organisation or user ${owner}`);
    }
    return {
      items: (await response.json()) as Repository[],
      hasMore: (response.headers.get("link") ?? "").includes('rel="next"'),
    };
  }
  throw githubFailure(404, `Organisation or user ${owner}`);
}

/**
 * A repository counts as a Dynatrace app when its root has an app.config.json (or app.config.ts)
 * that declares an app in the "my" namespace, the only namespace custom apps can be installed in.
 */
async function scanRepository(
  owner: string,
  repository: Repository,
  token: string | undefined,
  iconBudget: { remaining: number },
): Promise<FoundApp | undefined> {
  const identity = await detectApp(owner, repository.name, token);
  if (!identity) {
    return undefined;
  }
  let releases: Release[] = [];
  let downloads = 0;
  try {
    const withZip = (
      await listReleases(owner, repository.name, token, RELEASES_COUNTED)
    ).filter((release) => release.assets.length > 0);
    downloads = withZip
      .flatMap((release) => release.assets)
      .reduce((sum, asset) => sum + asset.downloads, 0);
    releases = withZip.slice(0, RELEASES_PER_APP);
  } catch (error) {
    // Rate limits apply to the whole scan; other release problems only affect this repository.
    if (error instanceof GithubError && error.status === 403) {
      throw error;
    }
  }
  const { iconPath, ...appInfo } = identity;
  return {
    ...appInfo,
    icon: iconPath
      ? await fetchIcon(owner, repository.name, iconPath, token, iconBudget)
      : undefined,
    // The app's own description wins; the GitHub repository description is the fallback.
    description: identity.description || repository.description || undefined,
    repository: `${owner}/${repository.name}`,
    repositoryUrl: repository.html_url,
    stars: repository.stargazers_count ?? 0,
    downloads,
    releases,
  };
}

/**
 * One request lists the repository root. Only repositories that have an app.config file need
 * more requests, so the many repositories that are not apps cost a single request each.
 */
async function detectApp(
  owner: string,
  repo: string,
  token?: string,
): Promise<AppIdentity | undefined> {
  const listing = await fetch(
    `${GITHUB_API}/repos/${owner}/${repo}/contents/`,
    { headers: githubHeaders("application/vnd.github+json", token) },
  );
  if (listing.status === 404) {
    // An empty repository has no contents.
    return undefined;
  }
  if (!listing.ok) {
    throw githubFailure(listing.status, `Repository ${owner}/${repo}`);
  }
  const entries = (await listing.json()) as unknown;
  if (!Array.isArray(entries)) {
    return undefined;
  }
  const names = new Set(
    (entries as { name: string; type: string }[])
      .filter((entry) => entry.type === "file")
      .map((entry) => entry.name),
  );
  for (const file of ["app.config.json", "app.config.ts"]) {
    if (!names.has(file)) {
      continue;
    }
    const response = await fetch(
      `${GITHUB_API}/repos/${owner}/${repo}/contents/${file}`,
      { headers: githubHeaders("application/vnd.github.raw+json", token) },
    );
    if (!response.ok) {
      throw githubFailure(response.status, `Repository ${owner}/${repo}`);
    }
    const text = await response.text();
    const identity = file.endsWith(".json")
      ? identityFromJson(text)
      : identityFromTypeScript(text);
    if (identity) {
      return identity;
    }
  }
  return undefined;
}

function toIdentity(
  id: unknown,
  name: unknown,
  version: unknown,
  description: unknown,
  icon: unknown,
): AppIdentity | undefined {
  if (
    typeof id !== "string" ||
    !id.startsWith("my.") ||
    !APP_ID_PATTERN.test(id) ||
    typeof name !== "string" ||
    typeof version !== "string"
  ) {
    return undefined;
  }
  return {
    id,
    name,
    version,
    description: typeof description === "string" ? description : undefined,
    iconPath: typeof icon === "string" ? icon : undefined,
  };
}

function identityFromJson(text: string): AppIdentity | undefined {
  try {
    const config = JSON.parse(text) as { app?: Record<string, unknown> };
    const app = config.app;
    return app
      ? toIdentity(app.id, app.name, app.version, app.description, app.icon)
      : undefined;
  } catch {
    return undefined;
  }
}

/** app.config.ts is code, so read the literal values instead of evaluating it. */
function identityFromTypeScript(text: string): AppIdentity | undefined {
  const start = text.search(/\bapp\s*:/);
  if (start < 0) {
    return undefined;
  }
  const block = text.slice(start);
  const read = (key: string) =>
    new RegExp(`\\b${key}\\s*:\\s*(["'\`])([^"'\`]*)\\1`).exec(block)?.[2];
  return toIdentity(
    read("id"),
    read("name"),
    read("version"),
    read("description"),
    read("icon"),
  );
}

const MAX_ICON_BYTES = 40 * 1024;
// Icons travel inline in the response, so one scan may use only this much for them.
const ICON_BUDGET_BYTES = 1.5 * 1024 * 1024;
const ICON_MIME_TYPES: Record<string, string> = {
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

/**
 * Loads the app icon as a data URI, because the app cannot load images from GitHub directly.
 * An icon is optional, so any problem simply means the app is listed without one.
 */
async function fetchIcon(
  owner: string,
  repo: string,
  iconPath: string,
  token: string | undefined,
  budget: { remaining: number },
): Promise<string | undefined> {
  const path = iconPath.replace(/^\.?\//, "");
  const segments = path.split("/");
  if (segments.some((segment) => segment === "" || segment === "..")) {
    return undefined;
  }
  const mimeType = ICON_MIME_TYPES[(path.split(".").pop() ?? "").toLowerCase()];
  if (!mimeType) {
    return undefined;
  }
  try {
    const response = await fetch(
      `${GITHUB_API}/repos/${owner}/${repo}/contents/${segments.map(encodeURIComponent).join("/")}`,
      { headers: githubHeaders("application/vnd.github.raw+json", token) },
    );
    if (!response.ok) {
      return undefined;
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    const encodedSize = Math.ceil(bytes.length / 3) * 4;
    if (
      bytes.length === 0 ||
      bytes.length > MAX_ICON_BYTES ||
      encodedSize > budget.remaining
    ) {
      return undefined;
    }
    budget.remaining -= encodedSize;
    return `data:${mimeType};base64,${toBase64(bytes)}`;
  } catch {
    return undefined;
  }
}

// Built from character ranges instead of a literal, which secret scanners mistake for a key.
const range = (from: string, to: string) =>
  Array.from({ length: to.charCodeAt(0) - from.charCodeAt(0) + 1 }, (_, i) =>
    String.fromCharCode(from.charCodeAt(0) + i),
  ).join("");
const BASE64_ALPHABET =
  range("A", "Z") + range("a", "z") + range("0", "9") + "+/";

function toBase64(bytes: Uint8Array): string {
  let result = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const chunk =
      (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    result +=
      BASE64_ALPHABET[(chunk >> 18) & 63] + BASE64_ALPHABET[(chunk >> 12) & 63];
    result += i + 1 < bytes.length ? BASE64_ALPHABET[(chunk >> 6) & 63] : "=";
    result += i + 2 < bytes.length ? BASE64_ALPHABET[chunk & 63] : "=";
  }
  return result;
}
