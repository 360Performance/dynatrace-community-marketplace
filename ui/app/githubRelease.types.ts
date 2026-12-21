// Mirrors the request and response types of the functions in api/.
// The api and ui folders have separate tsconfig roots, so they cannot import each other.
export interface ReleaseAsset {
  id: string;
  name: string;
  size: number;
  downloads: number;
}

export interface Release {
  id: number;
  tag: string;
  name: string;
  prerelease: boolean;
  publishedAt?: string;
  /** The release passed the marketplace check action. */
  checked: boolean;
  manifestAssetId?: string;
  assets: ReleaseAsset[];
}

export type GithubReleaseResponse =
  { appId: string; warnings: string[] } | { error: string };

export interface FoundApp {
  id: string;
  name: string;
  version: string;
  description?: string;
  /** The app icon as a data URI. */
  icon?: string;
  repository: string;
  repositoryUrl: string;
  /** Number of GitHub stars of the repository. */
  stars: number;
  /** Downloads of the .zip assets across the listed releases. */
  downloads: number;
  releases: Release[];
}

export type ScanResponse =
  | {
      apps: FoundApp[];
      scannedRepositories: number;
      truncated: boolean;
      rateLimited: boolean;
    }
  | { error: string };
