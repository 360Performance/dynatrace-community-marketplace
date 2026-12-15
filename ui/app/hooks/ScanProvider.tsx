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
import { listSources } from "../sources";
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
  error?: string;
}

interface ScanContextValue {
  apps: FoundAppWithSource[];
  results: SourceScanResult[];
  scanning: boolean;
  /** True after the first scan finished, also when there are no sources. */
  scanned: boolean;
  error?: string;
  scan: () => Promise<void>;
}

const ScanContext = createContext<ScanContextValue | undefined>(undefined);

async function scanSource(sourceId: string): Promise<ScanResponse> {
  const response = await functions.call("scan-sources", { data: { sourceId } });
  return (await response.json()) as ScanResponse;
}

/** Keeps the scan results across page navigation so they are not fetched again every time. */
export const ScanProvider = ({ children }: { children: React.ReactNode }) => {
  const [apps, setApps] = useState<FoundAppWithSource[]>([]);
  const [results, setResults] = useState<SourceScanResult[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [error, setError] = useState<string>();
  const running = useRef(false);

  const scan = useCallback(async () => {
    if (running.current) {
      return;
    }
    running.current = true;
    setScanning(true);
    setError(undefined);
    try {
      const sources = (await listSources()).filter((source) => source.enabled);
      const foundApps: FoundAppWithSource[] = [];
      const sourceResults: SourceScanResult[] = [];
      for (const source of sources) {
        try {
          const response = await scanSource(source.id);
          if ("error" in response) {
            sourceResults.push({
              sourceId: source.id,
              url: source.url,
              error: response.error,
            });
          } else {
            foundApps.push(
              ...response.apps.map((app) => ({ ...app, sourceId: source.id })),
            );
            sourceResults.push({
              sourceId: source.id,
              url: source.url,
              scannedRepositories: response.scannedRepositories,
              truncated: response.truncated,
            });
          }
        } catch (e) {
          sourceResults.push({
            sourceId: source.id,
            url: source.url,
            error: describeError(e),
          });
        }
      }
      setApps(foundApps);
      setResults(sourceResults);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setScanned(true);
      setScanning(false);
      running.current = false;
    }
  }, []);

  useEffect(() => {
    void scan();
  }, [scan]);

  const value = useMemo(
    () => ({ apps, results, scanning, scanned, error, scan }),
    [apps, results, scanning, scanned, error, scan],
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
