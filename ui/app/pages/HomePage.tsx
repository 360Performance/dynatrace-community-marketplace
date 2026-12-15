import React, { useCallback, useEffect, useMemo, useState } from "react";
import { functions } from "@dynatrace-sdk/app-utils";
import { Button } from "@dynatrace/strato-components/buttons";
import {
  EmptyState,
  MessageContainer,
} from "@dynatrace/strato-components/content";
import { Flex } from "@dynatrace/strato-components/layouts";
import { RefreshIcon } from "@dynatrace/strato-icons";
import {
  DataTable,
  type DataTableColumnDef,
} from "@dynatrace/strato-components/tables";
import { Heading, Paragraph } from "@dynatrace/strato-components/typography";
import { TableCell } from "../components/TableCell";
import { InstallStatus } from "../components/InstallStatus";
import type { GithubReleaseResponse, Release } from "../githubRelease.types";
import { useScan, type FoundAppWithSource } from "../hooks/ScanProvider";
import { useInstall } from "../hooks/useInstall";
import { TABLE_VARIANT } from "../tableVariant";
import { loadInstalledApps } from "../installedApps";

interface Row extends FoundAppWithSource {
  installedVersion?: string;
}

/** The newest stable release with a .zip asset, or the newest pre-release if there is none. */
function pickRelease(
  releases: Release[],
): { release: Release; assetId: string } | undefined {
  const release = releases.find((r) => !r.prerelease) ?? releases[0];
  return release ? { release, assetId: release.assets[0].id } : undefined;
}

export const HomePage = () => {
  const { apps, results, scanning, scanned, error, scan } = useScan();
  const { state, start, reset } = useInstall();
  const [installed, setInstalled] = useState<Record<string, string>>({});
  const busy = state.phase === "installing";

  const refreshInstalled = useCallback(async () => {
    try {
      const list = await loadInstalledApps();
      setInstalled(
        Object.fromEntries(list.map((app) => [app.id, app.version])),
      );
    } catch {
      // The installed version is only a hint, so a failure must not block the page.
    }
  }, []);

  useEffect(() => {
    void refreshInstalled();
  }, [refreshInstalled]);

  useEffect(() => {
    if (state.phase === "done") {
      void refreshInstalled();
    }
  }, [state.phase, refreshInstalled]);

  const onInstall = (app: Row) => {
    const pick = pickRelease(app.releases);
    if (!pick) {
      return;
    }
    const [owner, repo] = app.repository.split("/");
    void start(`Installing ${app.name} ${pick.release.tag}…`, async () => {
      const response = await functions.call("github-release", {
        data: {
          action: "install",
          owner,
          repo,
          assetId: pick.assetId,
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
    });
  };

  const rows = useMemo<Row[]>(
    () => apps.map((app) => ({ ...app, installedVersion: installed[app.id] })),
    [apps, installed],
  );

  const columns = useMemo<DataTableColumnDef<Row>[]>(
    () => [
      { id: "name", header: "Name", accessor: "name" },
      {
        id: "description",
        header: "Description",
        accessor: (row) => row.description ?? "",
        width: "2fr",
      },
      { id: "id", header: "App ID", accessor: "id" },
      {
        id: "release",
        header: "Latest release",
        accessor: (row) =>
          pickRelease(row.releases)?.release.tag ??
          "No release with a .zip asset",
      },
      {
        id: "installed",
        header: "Installed version",
        accessor: (row) => row.installedVersion ?? "Not installed",
      },
      { id: "repository", header: "Repository", accessor: "repository" },
      {
        id: "actions",
        header: "Actions",
        accessor: "id",
        disableSorting: true,
        cell: ({ rowData }) => (
          <TableCell>
            <Button
              size="condensed"
              disabled={busy || !pickRelease(rowData.releases)}
              onClick={() => onInstall(rowData)}
            >
              {rowData.installedVersion ? "Update" : "Install"}
            </Button>
          </TableCell>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onInstall only reads values that change with `busy`
    [busy],
  );

  return (
    <Flex flexDirection="column" gap={16} padding={16}>
      <Heading level={2} as="h1">
        Community Marketplace
      </Heading>
      <Paragraph>
        The 360Performance © Community Marketplace is a management component for
        Dynatrace apps. It installs and updates apps from outside the official
        Dynatrace Hub, either from a .zip file or straight from a GitHub
        release. It handles only apps in the "my" namespace, which are provided
        by the community. Dynatrace offers no built-in way to distribute such
        apps, so add GitHub organisations or repositories as sources and find,
        install and update them in one place.
      </Paragraph>

      <Flex>
        <Button loading={scanning} disabled={busy} onClick={() => void scan()}>
          <Button.Prefix>
            <RefreshIcon />
          </Button.Prefix>
          Scan sources
        </Button>
      </Flex>
      {error && (
        <MessageContainer variant="critical">
          <MessageContainer.Title>Scan failed</MessageContainer.Title>
          <MessageContainer.Description>{error}</MessageContainer.Description>
        </MessageContainer>
      )}
      {results.map((result) =>
        result.error ? (
          <MessageContainer key={result.sourceId} variant="critical">
            <MessageContainer.Title>
              Could not scan {result.url}
            </MessageContainer.Title>
            <MessageContainer.Description>
              {result.error}
            </MessageContainer.Description>
          </MessageContainer>
        ) : result.truncated ? (
          <MessageContainer key={result.sourceId} variant="warning">
            <MessageContainer.Title>
              Only part of {result.url} was scanned
            </MessageContainer.Title>
            <MessageContainer.Description>
              Only the {result.scannedRepositories} most recently updated
              repositories are scanned. Add the repositories you need as
              separate sources.
            </MessageContainer.Description>
          </MessageContainer>
        ) : null,
      )}
      {scanned && results.length === 0 && !error && (
        <EmptyState preset="create-new">
          <EmptyState.Title>No sources configured</EmptyState.Title>
          <EmptyState.Details>
            Add a GitHub organisation or repository on the Sources page to find
            community apps.
          </EmptyState.Details>
        </EmptyState>
      )}
      {scanned && results.length > 0 && rows.length === 0 && (
        <EmptyState preset="no-result">
          <EmptyState.Title>No community apps found</EmptyState.Title>
          <EmptyState.Details>
            A repository counts as an app when its root has an app.config.json
            with an app ID in the "my" namespace.
          </EmptyState.Details>
        </EmptyState>
      )}
      {rows.length > 0 && (
        <DataTable
          data={rows}
          columns={columns}
          rowId={(row) => `${row.repository}:${row.id}`}
          sortable
          fullWidth
          variant={TABLE_VARIANT}
        />
      )}
      <InstallStatus state={state} onDismiss={reset} />
    </Flex>
  );
};
