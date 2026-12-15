import { appSettingsObjectsClient } from "@dynatrace-sdk/client-app-settings-v2";
import { describeError } from "./lib/github";

const SCHEMA_ID = "repository-source";
const SOURCE_URL_PATTERN =
  /^https:\/\/github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})(?:\/[A-Za-z0-9._-]{1,100})?$/;
const MAX_DESCRIPTION_LENGTH = 200;

/** Only the fields that are present are changed. */
export interface UpdateSourceRequest {
  sourceId: string;
  enabled?: boolean;
  url?: string;
  description?: string;
  /** A new token. Without it the stored token is kept. */
  token?: string;
  removeToken?: boolean;
}

export type UpdateSourceResponse = { ok: true } | { error: string };

interface StoredSource {
  url?: string;
  token?: string;
  description?: string;
  enabled?: boolean;
  curated?: boolean;
}

/**
 * Changes a source. This runs in a function because settings updates must resubmit secrets,
 * and only functions receive the access token in plain text.
 */
export default async function (
  payload: UpdateSourceRequest,
): Promise<UpdateSourceResponse> {
  try {
    if (typeof payload.sourceId !== "string") {
      return { error: "Invalid request." };
    }
    const object =
      await appSettingsObjectsClient.getAppSettingsObjectByObjectId({
        objectId: payload.sourceId,
      });
    const current = (object.value ?? {}) as StoredSource;
    const next: StoredSource = { ...current };

    if (typeof payload.enabled === "boolean") {
      next.enabled = payload.enabled;
    }
    if (typeof payload.description === "string") {
      if (payload.description.length > MAX_DESCRIPTION_LENGTH) {
        return {
          error: `The description can have at most ${MAX_DESCRIPTION_LENGTH} characters.`,
        };
      }
      next.description = payload.description;
    }
    if (payload.removeToken) {
      // A secret must not be empty, so removing the token removes the property.
      delete next.token;
    } else if (payload.token) {
      next.token = payload.token;
    }
    if (typeof payload.url === "string" && payload.url !== current.url) {
      if (current.curated) {
        return { error: "The link of a curated source cannot be changed." };
      }
      if (!SOURCE_URL_PATTERN.test(payload.url)) {
        return {
          error: "Enter a valid GitHub organisation or repository link.",
        };
      }
      if (await isDuplicate(payload.url, payload.sourceId)) {
        return { error: "This source is already configured." };
      }
      // A token must not silently start being used for a different repository.
      if (current.token && !payload.removeToken && !payload.token) {
        return {
          error:
            "Enter the access token again or remove it when you change the link.",
        };
      }
      next.url = payload.url;
    }

    await appSettingsObjectsClient.putAppSettingsObjectByObjectId({
      objectId: payload.sourceId,
      optimisticLockingVersion: object.version,
      body: { value: { ...next } },
    });
    return { ok: true };
  } catch (error) {
    return { error: describeError(error) };
  }
}

async function isDuplicate(url: string, ownId: string): Promise<boolean> {
  const { items } = await appSettingsObjectsClient.getAppSettingsObjects({
    schemaId: SCHEMA_ID,
    addFields: "value",
    pageSize: 500,
  });
  return items.some(
    (item) =>
      item.objectId !== ownId &&
      ((item.value as StoredSource | undefined)?.url ?? "").toLowerCase() ===
        url.toLowerCase(),
  );
}
