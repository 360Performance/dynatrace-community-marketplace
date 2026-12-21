import { appEngineRegistryAppsClient } from "@dynatrace-sdk/client-app-engine-registry";
import {
  GITHUB_API,
  describeError,
  getSource,
  githubFailure,
  githubHeaders,
  validateRepository,
} from "./lib/github";

// The registry rejects oversized bundles itself; this only protects the function.
const MAX_BUNDLE_BYTES = 50 * 1024 * 1024;
const ASSET_ID_PATTERN = /^\d{1,20}$/;
// First bytes of every zip archive ("PK\x03\x04").
const ZIP_SIGNATURE = [0x50, 0x4b, 0x03, 0x04];

/** `sourceId` is the id of the configured source whose stored token is used for the download. */
export interface GithubReleaseRequest {
  action: "install";
  owner: string;
  repo: string;
  assetId: string;
  /** The release's manifest asset, if it has one. */
  manifestAssetId?: string;
  sourceId: string;
}

export type GithubReleaseResponse =
  { appId: string; warnings: string[] } | { error: string };

export default async function (
  payload: GithubReleaseRequest,
): Promise<GithubReleaseResponse> {
  try {
    validateRepository(payload.owner, payload.repo);
    if (payload.action === "install") {
      return await installAsset(payload);
    }
    return { error: "Unknown action." };
  } catch (error) {
    return { error: describeError(error) };
  }
}

async function installAsset(
  request: GithubReleaseRequest,
): Promise<GithubReleaseResponse> {
  if (
    typeof request.assetId !== "string" ||
    !ASSET_ID_PATTERN.test(request.assetId)
  ) {
    throw new Error("Select a release asset to install.");
  }
  const { token } = await getSource(request.sourceId);
  // The asset endpoint redirects to GitHub's download host; fetch follows it.
  const url = `${GITHUB_API}/repos/${request.owner}/${request.repo}/releases/assets/${request.assetId}`;
  const response = await fetch(url, {
    headers: githubHeaders("application/octet-stream", token),
  });
  if (!response.ok) {
    throw githubFailure(
      response.status,
      `The release asset in ${request.owner}/${request.repo}`,
    );
  }
  const declaredSize = Number(response.headers.get("content-length") ?? 0);
  if (declaredSize > MAX_BUNDLE_BYTES) {
    throw new Error(
      "The release asset is larger than 50 MB and cannot be installed.",
    );
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > MAX_BUNDLE_BYTES) {
    throw new Error(
      "The release asset is larger than 50 MB and cannot be installed.",
    );
  }
  if (!ZIP_SIGNATURE.every((byte, index) => bytes[index] === byte)) {
    throw new Error("The selected release asset is not a valid .zip archive.");
  }
  await countInstall(request, token);
  const stub = await appEngineRegistryAppsClient.installApp({
    body: new Blob([bytes], { type: "application/zip" }),
  });
  return {
    appId: stub.id,
    warnings: (stub.warnings ?? []).flatMap((warning) =>
      warning.message ? [warning.message] : [],
    ),
  };
}

/**
 * Downloads the release's manifest, a few hundred bytes, and drops it. GitHub counts every download
 * of an asset, and nothing else in the marketplace fetches the manifest, so the manifest's count
 * is the number of installs through the marketplace (the zip's count also includes browser downloads).
 * Failing here never fails the install.
 */
async function countInstall(
  request: GithubReleaseRequest,
  token: string | undefined,
): Promise<void> {
  if (
    typeof request.manifestAssetId !== "string" ||
    !ASSET_ID_PATTERN.test(request.manifestAssetId)
  ) {
    return;
  }
  try {
    const response = await fetch(
      `${GITHUB_API}/repos/${request.owner}/${request.repo}/releases/assets/${request.manifestAssetId}`,
      { headers: githubHeaders("application/octet-stream", token) },
    );
    await response.arrayBuffer();
  } catch {
    // Only statistics.
  }
}
