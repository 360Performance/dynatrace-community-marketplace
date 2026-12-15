import { functions } from "@dynatrace-sdk/app-utils";
import { appSettingsObjectsClient } from "@dynatrace-sdk/client-app-settings-v2";
import { loadCuratedSources, type CuratedSource } from "./curated";

const SCHEMA_ID = "repository-source";

export interface Source {
  id: string;
  version: string;
  url: string;
  description: string;
  enabled: boolean;
  /** The UI only receives a masked token, so it can tell whether one is set but not read it. */
  hasToken: boolean;
  /** The source comes from the curated list; its link cannot be changed. */
  curated: boolean;
  /** A curated source the user has not touched yet, so nothing is stored for it. */
  virtual?: boolean;
  /** A stored curated source that the curated list no longer offers. */
  withdrawn?: boolean;
  /** The curated list says that an access token is needed. */
  privateHint?: boolean;
}

export const SOURCE_URL_PATTERN =
  /^https:\/\/github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})(?:\/[A-Za-z0-9._-]{1,100})?$/;

/** Turns user input like "github.com/org/repo.git/" into the canonical link. */
export function normalizeSourceUrl(input: string): string {
  const trimmed = input
    .trim()
    .replace(/\/+$/, "")
    .replace(/\.git$/, "");
  return /^https?:\/\//.test(trimmed)
    ? trimmed.replace(/^http:/, "https:")
    : `https://${trimmed}`;
}

export async function listSources(): Promise<Source[]> {
  const { items } = await appSettingsObjectsClient.getAppSettingsObjects({
    schemaId: SCHEMA_ID,
    addFields: "value",
    pageSize: 500,
  });
  return items.map((item) => {
    const value = item.value as
      | {
          url?: string;
          token?: string;
          description?: string;
          enabled?: boolean;
          curated?: boolean;
        }
      | undefined;
    return {
      id: item.objectId,
      version: item.version,
      url: value?.url ?? "",
      description: value?.description ?? "",
      enabled: value?.enabled !== false,
      hasToken: Boolean(value?.token),
      curated: value?.curated === true,
    };
  });
}

const sameUrl = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * All sources for the Sources page: the stored ones plus the curated entries the user has not
 * touched yet. Curated sources are off until the user switches them on. `curatedKnown` is false
 * if the curated list could not be loaded.
 */
export async function listSourceRows(): Promise<{
  rows: Source[];
  curatedKnown: boolean;
}> {
  const [stored, curated] = await Promise.all([
    listSources(),
    loadCuratedSources(),
  ]);
  const entryFor = (url: string) =>
    curated?.find((entry) => sameUrl(entry.url, url));
  const rows = stored.map((source): Source => {
    if (!source.curated || !curated) {
      return source;
    }
    const entry = entryFor(source.url);
    return entry?.enabled
      ? {
          ...source,
          description: entry.description,
          privateHint: entry.private,
        }
      : { ...source, withdrawn: true };
  });
  const taken = new Set(stored.map((source) => source.url.toLowerCase()));
  for (const entry of curated ?? []) {
    // A source the user added themselves wins over the curated entry with the same link.
    if (entry.enabled && !taken.has(entry.url.toLowerCase())) {
      rows.push(virtualRow(entry));
    }
  }
  return { rows, curatedKnown: curated !== undefined };
}

const virtualRow = (entry: CuratedSource): Source => ({
  id: `curated:${entry.url}`,
  version: "",
  url: entry.url,
  description: entry.description,
  enabled: false,
  hasToken: false,
  curated: true,
  virtual: true,
  privateHint: entry.private,
});

/** The sources to scan: enabled ones, without curated sources the maintainers withdrew. */
export async function listScannableSources(): Promise<Source[]> {
  const [stored, curated] = await Promise.all([
    listSources(),
    loadCuratedSources(),
  ]);
  return stored.filter((source) => {
    if (!source.enabled) {
      return false;
    }
    if (!source.curated || !curated) {
      return true;
    }
    return curated.some(
      (entry) => entry.enabled && sameUrl(entry.url, source.url),
    );
  });
}

export async function addSource(
  url: string,
  token: string,
  description: string,
  options: { curated?: boolean; enabled?: boolean } = {},
): Promise<void> {
  await appSettingsObjectsClient.postAppSettingsObject({
    body: {
      schemaId: SCHEMA_ID,
      value: {
        url,
        // A secret must not be empty, so a source without a token has no token property.
        ...(token ? { token } : {}),
        description,
        enabled: options.enabled ?? true,
        curated: options.curated ?? false,
      },
    },
  });
}

/**
 * Stores a curated source the first time the user switches it on or gives it a token.
 * Curated sources start switched off.
 */
export function createCuratedSource(
  source: Source,
  options: { enabled: boolean; token?: string },
): Promise<void> {
  return addSource(source.url, options.token ?? "", source.description, {
    curated: true,
    enabled: options.enabled,
  });
}

export async function deleteSource(source: Source): Promise<void> {
  await appSettingsObjectsClient.deleteAppSettingsObjectByObjectId({
    objectId: source.id,
    optimisticLockingVersion: source.version,
  });
}

/** The other source that already points to the same link (GitHub names are case-insensitive). */
export function findSourceByUrl(
  sources: Source[],
  url: string,
  ignoreId?: string,
): Source | undefined {
  return sources.find(
    (source) => source.id !== ignoreId && sameUrl(source.url, url),
  );
}

export interface SourceChanges {
  enabled?: boolean;
  url?: string;
  description?: string;
  /** A new token. Without it the stored token is kept. */
  token?: string;
  removeToken?: boolean;
}

/** Goes through an app function, because only functions can resubmit the secret token. */
export async function updateSource(
  source: Source,
  changes: SourceChanges,
): Promise<void> {
  const response = await functions.call("update-source", {
    data: { sourceId: source.id, ...changes },
  });
  const result = (await response.json()) as { error?: string };
  if (result.error) {
    throw new Error(result.error);
  }
}

export const setSourceEnabled = (source: Source, enabled: boolean) =>
  updateSource(source, { enabled });
