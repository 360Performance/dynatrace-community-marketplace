import { functions } from "@dynatrace-sdk/app-utils";
import { appSettingsObjectsClient } from "@dynatrace-sdk/client-app-settings-v2";

const SCHEMA_ID = "repository-source";

export interface Source {
  id: string;
  version: string;
  url: string;
  description: string;
  enabled: boolean;
  /** The UI only receives a masked token, so it can tell whether one is set but not read it. */
  hasToken: boolean;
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
        }
      | undefined;
    return {
      id: item.objectId,
      version: item.version,
      url: value?.url ?? "",
      description: value?.description ?? "",
      enabled: value?.enabled !== false,
      hasToken: Boolean(value?.token),
    };
  });
}

export async function addSource(
  url: string,
  token: string,
  description: string,
): Promise<void> {
  await appSettingsObjectsClient.postAppSettingsObject({
    body: {
      schemaId: SCHEMA_ID,
      value: { url, token, description, enabled: true },
    },
  });
}

export async function deleteSource(source: Source): Promise<void> {
  await appSettingsObjectsClient.deleteAppSettingsObjectByObjectId({
    objectId: source.id,
    optimisticLockingVersion: source.version,
  });
}

/** True if another source already points to the same link (GitHub names are case-insensitive). */
export function isDuplicateSource(
  sources: Source[],
  url: string,
  ignoreId?: string,
): boolean {
  return sources.some(
    (source) =>
      source.id !== ignoreId && source.url.toLowerCase() === url.toLowerCase(),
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
