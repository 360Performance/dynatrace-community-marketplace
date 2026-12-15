import { useCallback, useRef, useState } from "react";
import {
  appEngineRegistryAppsClient,
  isErrorEnvelopeError,
} from "@dynatrace-sdk/client-app-engine-registry";

export type InstallState =
  | { phase: "idle" }
  | { phase: "installing"; message: string }
  | { phase: "done"; appId: string; warnings: string[] }
  | { phase: "failed"; message: string };

export interface InstallOutcome {
  appId: string;
  warnings: string[];
}

const POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 60;

export function describeError(error: unknown): string {
  if (isErrorEnvelopeError(error)) {
    return error.body.error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "The request failed unexpectedly.";
}

/** Installs a zipped app bundle with the registry. Resolves once the registry accepted it. */
export async function installBundle(bundle: Blob): Promise<InstallOutcome> {
  const stub = await appEngineRegistryAppsClient.installApp({ body: bundle });
  return {
    appId: stub.id,
    warnings: (stub.warnings ?? []).flatMap((warning) =>
      warning.message ? [warning.message] : [],
    ),
  };
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The registry installs asynchronously, so poll until the app leaves the PENDING state. */
async function waitForRegistry(appId: string): Promise<void> {
  for (let attempt = 0; attempt < MAX_POLLS; attempt++) {
    try {
      const app = await appEngineRegistryAppsClient.getApp({
        id: appId,
        latestAppVersion: true,
      });
      if (app.resourceStatus.status === "OK") {
        return;
      }
      if (app.resourceStatus.status === "ERROR") {
        throw new Error(
          `The registry could not install ${appId}. Check the app in App Management for details.`,
        );
      }
    } catch (error) {
      // The app can be unknown for a moment right after the install request.
      if (!isErrorEnvelopeError(error) || error.response.status !== 404) {
        throw error;
      }
    }
    await sleep(POLL_INTERVAL_MS);
  }
  throw new Error(
    `Installing ${appId} is taking longer than expected. Check App Management.`,
  );
}

/**
 * Tracks an installation from request to completion.
 * `start` receives a callback that performs the install request.
 */
export function useInstall() {
  const [state, setState] = useState<InstallState>({ phase: "idle" });
  const running = useRef(false);

  const start = useCallback(
    async (message: string, install: () => Promise<InstallOutcome>) => {
      if (running.current) {
        return;
      }
      running.current = true;
      setState({ phase: "installing", message });
      try {
        const outcome = await install();
        setState({
          phase: "installing",
          message: `Waiting for ${outcome.appId} to become ready…`,
        });
        await waitForRegistry(outcome.appId);
        setState({ phase: "done", ...outcome });
      } catch (error) {
        setState({ phase: "failed", message: describeError(error) });
      } finally {
        running.current = false;
      }
    },
    [],
  );

  const reset = useCallback(() => setState({ phase: "idle" }), []);

  return { state, start, reset };
}
