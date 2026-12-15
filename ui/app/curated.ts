import { functions } from "@dynatrace-sdk/app-utils";

export interface CuratedSource {
  url: string;
  description: string;
  /** The maintainers' switch: false withdraws the source from all users. */
  enabled: boolean;
  /** Users need an access token to scan this source. */
  private: boolean;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
let cache: { at: number; sources: CuratedSource[] } | undefined;

/**
 * The curated list, or undefined if it cannot be loaded and nothing is cached. A stale copy is
 * used when a refresh fails, so a GitHub outage does not hide the sources users already switched on.
 */
export async function loadCuratedSources(): Promise<
  CuratedSource[] | undefined
> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
    return cache.sources;
  }
  try {
    const response = await functions.call("curated-sources");
    const body = (await response.json()) as {
      sources?: CuratedSource[];
      error?: string;
    };
    if (body.sources) {
      cache = { at: Date.now(), sources: body.sources };
    }
  } catch {
    // Fall through to whatever is cached.
  }
  return cache?.sources;
}
