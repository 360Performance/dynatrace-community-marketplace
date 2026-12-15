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
  repository: string;
  repositoryUrl: string;
  /** Newest first. Only releases that provide a .zip asset are included. */
  releases: Release[];
}

export type ScanResponse =
  | { apps: FoundApp[]; scannedRepositories: number; truncated: boolean }
  | { error: string };

interface Repository {
  name: string;
  html_url: string;
  archived: boolean;
  description: string | null;
}

interface AppIdentity {
  id: string;
  name: string;
  version: string;
  description?: string;
}

export default async function (payload: ScanRequest): Promise<ScanResponse> {
  try {
    const source = await getSource(payload.sourceId);
    const { owner, repo } = parseSourceUrl(source.url);
    const repositories = repo
      ? [await getRepository(owner, repo, source.token)]
      : await listRepositories(owner, source.token);
    const truncated = repositories.length > MAX_REPOSITORIES;
    const toScan = repositories
      .filter((r) => !r.archived)
      .slice(0, MAX_REPOSITORIES);

    const apps: FoundApp[] = [];
    for (let i = 0; i < toScan.length; i += CONCURRENCY) {
      const batch = toScan.slice(i, i + CONCURRENCY);
      const found = await Promise.all(
        batch.map((r) => scanRepository(owner, r, source.token)),
      );
      apps.push(...found.flatMap((app) => (app ? [app] : [])));
    }
    return { apps, scannedRepositories: toScan.length, truncated };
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

/** Lists the repositories of an organisation, or of a user if no such organisation exists. */
async function listRepositories(
  owner: string,
  token?: string,
): Promise<Repository[]> {
  for (const kind of ["orgs", "users"]) {
    const response = await fetch(
      `${GITHUB_API}/${kind}/${owner}/repos?per_page=${MAX_REPOSITORIES + 1}&sort=pushed`,
      { headers: githubHeaders("application/vnd.github+json", token) },
    );
    if (response.status === 404 && kind === "orgs") {
      continue;
    }
    if (!response.ok) {
      throw githubFailure(response.status, `Organisation or user ${owner}`);
    }
    return (await response.json()) as Repository[];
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
  token?: string,
): Promise<FoundApp | undefined> {
  const identity = await detectApp(owner, repository.name, token);
  if (!identity) {
    return undefined;
  }
  let releases: Release[] = [];
  try {
    releases = (
      await listReleases(owner, repository.name, token, RELEASES_PER_APP)
    ).filter((release) => release.assets.length > 0);
  } catch (error) {
    // Rate limits apply to the whole scan; other release problems only affect this repository.
    if (error instanceof GithubError && error.status === 403) {
      throw error;
    }
  }
  return {
    ...identity,
    // The app's own description wins; the GitHub repository description is the fallback.
    description: identity.description || repository.description || undefined,
    repository: `${owner}/${repository.name}`,
    repositoryUrl: repository.html_url,
    releases,
  };
}

async function detectApp(
  owner: string,
  repo: string,
  token?: string,
): Promise<AppIdentity | undefined> {
  for (const file of ["app.config.json", "app.config.ts"]) {
    const response = await fetch(
      `${GITHUB_API}/repos/${owner}/${repo}/contents/${file}`,
      {
        headers: githubHeaders("application/vnd.github.raw+json", token),
      },
    );
    if (response.status === 404) {
      continue;
    }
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
) {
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
  };
}

function identityFromJson(text: string): AppIdentity | undefined {
  try {
    const config = JSON.parse(text) as { app?: Record<string, unknown> };
    const app = config.app;
    return app
      ? toIdentity(app.id, app.name, app.version, app.description)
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
  );
}
