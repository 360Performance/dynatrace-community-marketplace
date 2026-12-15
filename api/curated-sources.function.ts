import { describeError } from "./lib/github";

// The curated list is a public file, read through the CDN so it does not use up the API rate limit.
const LIST_URL =
  "https://raw.githubusercontent.com/360Performance/dynatrace-community-marketplace-sources/main/sources.json";
const MAX_BYTES = 256 * 1024;
const MAX_SOURCES = 200;
const MAX_DESCRIPTION_LENGTH = 200;
const SOURCE_URL_PATTERN =
  /^https:\/\/github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})(?:\/[A-Za-z0-9._-]{1,100})?$/;

export interface CuratedSource {
  url: string;
  description: string;
  /** The maintainers' switch: false withdraws the source from all users. */
  enabled: boolean;
  /** Users need an access token to scan this source. */
  private: boolean;
}

export type CuratedSourcesResponse =
  { sources: CuratedSource[] } | { error: string };

export default async function (): Promise<CuratedSourcesResponse> {
  try {
    const response = await fetch(LIST_URL, {
      headers: { "User-Agent": "dynatrace-community-marketplace" },
    });
    if (!response.ok) {
      return {
        error: `The curated list could not be loaded (status ${response.status}).`,
      };
    }
    const text = await response.text();
    if (text.length > MAX_BYTES) {
      return { error: "The curated list is too large." };
    }
    return { sources: parse(JSON.parse(text)) };
  } catch (error) {
    return { error: describeError(error) };
  }
}

/** Keeps the valid entries and drops anything that does not match the documented format. */
function parse(data: unknown): CuratedSource[] {
  const list =
    (data as { schemaVersion?: unknown; sources?: unknown } | null) ?? {};
  if (list.schemaVersion !== 1 || !Array.isArray(list.sources)) {
    throw new Error("The curated list has an unsupported format.");
  }
  const seen = new Set<string>();
  const sources: CuratedSource[] = [];
  for (const entry of list.sources.slice(0, MAX_SOURCES) as unknown[]) {
    const item = entry as Record<string, unknown> | null;
    const url = item?.url;
    if (typeof url !== "string" || !SOURCE_URL_PATTERN.test(url)) {
      continue;
    }
    const key = url.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    sources.push({
      url,
      description:
        typeof item?.description === "string"
          ? item.description.slice(0, MAX_DESCRIPTION_LENGTH)
          : "",
      enabled: item?.enabled !== false,
      private: item?.private === true,
    });
  }
  return sources;
}
