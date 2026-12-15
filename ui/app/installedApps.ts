import { appEngineRegistryAppsClient } from "@dynatrace-sdk/client-app-engine-registry";

export interface InstalledApp {
  id: string;
  name: string;
  version: string;
  status: string;
  iconHref?: string;
  /** ISO timestamp of the last installation or update. */
  lastUpdate?: string;
}

/** Lists the apps in the "my" namespace, including deactivated and non-runnable ones. */
export async function loadInstalledApps(): Promise<InstalledApp[]> {
  const { apps } = await appEngineRegistryAppsClient.getApps({
    filter: "id starts-with 'my.'",
    includeDeactivated: true,
    includeNonRunnable: true,
  });
  return apps
    .map((app) => ({
      id: app.id,
      name: app.name,
      version: app.version,
      status: app.resourceStatus.status,
      iconHref: app.appIcon?.href,
      lastUpdate: app.modificationInfo.lastModifiedAt,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
