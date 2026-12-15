import { appSettingsObjectsClient } from "@dynatrace-sdk/client-app-settings-v2";
import { describeError } from "./lib/github";

export interface UpdateSourceRequest {
  sourceId: string;
  enabled: boolean;
}

export type UpdateSourceResponse = { ok: true } | { error: string };

/**
 * Enables or disables a source. This runs in a function because settings updates must resubmit
 * secrets, and only functions receive the access token in plain text.
 */
export default async function (
  payload: UpdateSourceRequest,
): Promise<UpdateSourceResponse> {
  try {
    if (
      typeof payload.sourceId !== "string" ||
      typeof payload.enabled !== "boolean"
    ) {
      return { error: "Invalid request." };
    }
    const object =
      await appSettingsObjectsClient.getAppSettingsObjectByObjectId({
        objectId: payload.sourceId,
      });
    await appSettingsObjectsClient.putAppSettingsObjectByObjectId({
      objectId: payload.sourceId,
      optimisticLockingVersion: object.version,
      body: { value: { ...object.value, enabled: payload.enabled } },
    });
    return { ok: true };
  } catch (error) {
    return { error: describeError(error) };
  }
}
