import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { functions } from "@dynatrace-sdk/app-utils";
import type { FoundApp, ScanResponse } from "../githubRelease.types";
import { listScannableSources, type Source } from "../sources";
import { describeError } from "./useInstall";

export interface FoundAppWithSource extends FoundApp {
  /** Id of the configured source that found the app; its token is used for the download. */
  sourceId: string;
}

export interface SourceScanResult {
  sourceId: string;
  url: string;
  scannedRepositories?: number;
  truncated?: boolean;
  rateLimited?: boolean;
  error?: string;
}

interface ScanOutcome {
  apps: FoundAppWithSource[];
  result: SourceScanResult;
}

interface ScanContextValue {
  apps: FoundAppWithSource[];
  results: SourceScanResult[];
  scanning: boolean;
  /** Sources finished and total while a scan runs. */
  progress?: { finished: number; total: number };
  /** True after the first scan finished, also when there are no sources. */
  scanned: boolean;
  /** When the shown results were fetched from GitHub. */
  scannedAt?: Date;
  error?: string;
  /** Scans all enabled sources again, unless `useCache` allows recent results. */
  scan: (options?: { useCache?: boolean }) => Promise<void>;
}

const ScanContext = createContext<ScanContextValue | undefined>(undefined);

// Scanning costs GitHub requests, which are rationed, so recent results are reused.
const CACHE_KEY = "community-marketplace.scan";
const CACHE_TTL_MS = 15 * 60 * 1000;
// A few sources at a time: faster than one by one, without flooding GitHub.
const SOURCE_CONCURRENCY = 3;

interface CacheEntry {
  at: number;
  signature: string;
  apps: FoundAppWithSource[];
  results: SourceScanResult[];
}

/** Changes whenever a source is added, removed, edited, enabled or disabled. */
const signatureOf = (sources: Source[]) =>
  sources
    .map((s) => `${s.id}:${s.version}`)
    .sort()
    .join("|");

function readCache(signature: string): CacheEntry | undefined {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const entry = raw ? (JSON.parse(raw) as CacheEntry) : undefined;
    return entry &&
      entry.signature === signature &&
      Date.now() - entry.at < CACHE_TTL_MS
      ? entry
      : undefined;
  } catch {
    return undefined;
  }
}

function writeCache(entry: CacheEntry) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Storage can be full or blocked; the cache is only an optimisation.
  }
}

async function scanSource(source: Source): Promise<ScanOutcome> {
  try {
    const response = await functions.call("scan-sources", {
      data: { sourceId: source.id },
    });
    const body = (await response.json()) as ScanResponse;
    if ("error" in body) {
      return {
        apps: [],
        result: { sourceId: source.id, url: source.url, error: body.error },
      };
    }
    return {
      apps: body.apps.map((app) => ({ ...app, sourceId: source.id })),
      result: {
        sourceId: source.id,
        url: source.url,
        scannedRepositories: body.scannedRepositories,
        truncated: body.truncated,
        rateLimited: body.rateLimited,
      },
    };
  } catch (e) {
    return {
      apps: [],
      result: { sourceId: source.id, url: source.url, error: describeError(e) },
    };
  }
}

/** Keeps the scan results across page navigation so they are not fetched again every time. */
export const ScanProvider = ({ children }: { children: React.ReactNode }) => {
  const [apps, setApps] = useState<FoundAppWithSource[]>([]);
  const [results, setResults] = useState<SourceScanResult[]>([]);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState<{
    finished: number;
    total: number;
  }>();
  const [scanned, setScanned] = useState(false);
  const [scannedAt, setScannedAt] = useState<Date>();
  const [error, setError] = useState<string>();
  const running = useRef(false);

  const scan = useCallback(async (options?: { useCache?: boolean }) => {
    if (running.current) {
      return;
    }
    running.current = true;
    setScanning(true);
    setError(undefined);
    try {
      const sources = await listScannableSources();
      const signature = signatureOf(sources);
      const cached = options?.useCache ? readCache(signature) : undefined;
      if (cached) {
        setApps(cached.apps);
        setResults(cached.results);
        setScannedAt(new Date(cached.at));
        return;
      }

      // Results appear as each source finishes; they are kept in source order.
      const outcomes: (ScanOutcome | undefined)[] = sources.map(
        () => undefined,
      );
      const publish = () => {
        const done = outcomes.flatMap((o) => (o ? [o] : []));
        setApps(done.flatMap((o) => o.apps));
        setResults(done.map((o) => o.result));
        setProgress({ finished: done.length, total: sources.length });
      };
      setApps([]);
      setResults([]);
      setProgress({ finished: 0, total: sources.length });
      let next = 0;
      const worker = async () => {
        while (next < sources.length) {
          const index = next++;
          outcomes[index] = await scanSource(sources[index]);
          publish();
        }
      };
      await Promise.all(
        Array.from(
          { length: Math.min(SOURCE_CONCURRENCY, sources.length) },
          worker,
        ),
      );

      const done = outcomes.flatMap((o) => (o ? [o] : []));
      const at = Date.now();
      setScannedAt(new Date(at));
      // Only complete results are worth reusing.
      if (done.every((o) => !o.result.error && !o.result.rateLimited)) {
        writeCache({
          at,
          signature,
          apps: done.flatMap((o) => o.apps),
          results: done.map((o) => o.result),
        });
      }
    } catch (e) {
      setError(describeError(e));
    } finally {
      setProgress(undefined);
      setScanned(true);
      setScanning(false);
      running.current = false;
    }
  }, []);

  useEffect(() => {
    void scan({ useCache: true });
  }, [scan]);

  const value = useMemo(
    () => ({
      apps,
      results,
      scanning,
      progress,
      scanned,
      scannedAt,
      error,
      scan,
    }),
    [apps, results, scanning, progress, scanned, scannedAt, error, scan],
  );
  return <ScanContext.Provider value={value}>{children}</ScanContext.Provider>;
};

export function useScan(): ScanContextValue {
  const context = useContext(ScanContext);
  if (!context) {
    throw new Error("useScan must be used inside ScanProvider.");
  }
  return context;
}
