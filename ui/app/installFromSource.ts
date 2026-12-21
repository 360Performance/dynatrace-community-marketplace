import { functions } from "@dynatrace-sdk/app-utils";
import type { GithubReleaseResponse, Release } from "./githubRelease.types";
import type { FoundAppWithSource } from "./hooks/ScanProvider";
import type { InstallOutcome } from "./hooks/useInstall";

/** The newest stable release with a .zip asset, or the newest pre-release if there is none. */
export function pickRelease(
  releases: Release[],
): { release: Release; assetId: string } | undefined {
  const release = releases.find((r) => !r.prerelease) ?? releases[0];
  return release ? { release, assetId: release.assets[0].id } : undefined;
}

/** The version of the latest release, without a leading "v". */
export function latestVersion(app: FoundAppWithSource): string | undefined {
  return pickRelease(app.releases)?.release.tag.replace(/^v/i, "");
}

/** Compares dotted version numbers such as 0.9.3 and 0.10.0; text after a number is ignored. */
export function isNewerVersion(candidate: string, installed: string): boolean {
  const parts = (version: string) =>
    version.split(/[.+-]/).map((part) => parseInt(part, 10) || 0);
  const a = parts(candidate);
  const b = parts(installed);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference !== 0) {
      return difference > 0;
    }
  }
  return false;
}

export function isUpdateAvailable(
  app: FoundAppWithSource | undefined,
  installedVersion: string | undefined,
): boolean {
  const latest = app && latestVersion(app);
  return (
    latest !== undefined &&
    installedVersion !== undefined &&
    isNewerVersion(latest, installedVersion)
  );
}

/** Installs the latest release of a found app with the token of the source that found it. */
export async function installFromSource(
  app: FoundAppWithSource,
): Promise<InstallOutcome> {
  const pick = pickRelease(app.releases);
  if (!pick) {
    throw new Error("This app has no release with a .zip asset.");
  }
  const [owner, repo] = app.repository.split("/");
  const response = await functions.call("github-release", {
    data: {
      action: "install",
      owner,
      repo,
      assetId: pick.assetId,
      manifestAssetId: pick.release.manifestAssetId,
      sourceId: app.sourceId,
    },
  });
  const result = (await response.json()) as GithubReleaseResponse;
  if ("error" in result) {
    throw new Error(result.error);
  }
  if (!("appId" in result)) {
    throw new Error("The function returned an unexpected response.");
  }
  return result;
}
