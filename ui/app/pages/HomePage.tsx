import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Button } from "@dynatrace/strato-components/buttons";
import {
  EmptyState,
  MessageContainer,
  ProgressBar,
} from "@dynatrace/strato-components/content";
import { Flex } from "@dynatrace/strato-components/layouts";
import { Tooltip } from "@dynatrace/strato-components/overlays";
import Colors from "@dynatrace/strato-design-tokens/colors";
import { CheckmarkIcon, RefreshIcon } from "@dynatrace/strato-icons";
import {
  DataTable,
  type DataTableColumnDef,
} from "@dynatrace/strato-components/tables";
import {
  ExternalLink,
  Heading,
  Link as TextLink,
  Paragraph,
} from "@dynatrace/strato-components/typography";
import { AppIcon } from "../components/AppIcon";
import { CommunityBanner } from "../components/CommunityBanner";
import { TableCell } from "../components/TableCell";
import { TextCell } from "../components/TextCell";
import { InstallStatus } from "../components/InstallStatus";
import { StarRating } from "../components/StarRating";
import { useScan, type FoundAppWithSource } from "../hooks/ScanProvider";
import { useInstall } from "../hooks/useInstall";
import {
  installFromSource,
  isUpdateAvailable,
  pickRelease,
} from "../installFromSource";
import { loadInstalledApps } from "../installedApps";
import { TABLE_VARIANT } from "../tableVariant";

interface Row extends FoundAppWithSource {
  installedVersion?: string;
  installedIcon?: string;
}

const WEBSITE = "https://360performance.net";

/** True from the given width on; the banner artwork is hidden on narrow screens. */
function useMinWidth(pixels: number): boolean {
  const query = `(min-width: ${pixels}px)`;
  const [matches, setMatches] = useState(
    () => window.matchMedia(query).matches,
  );
  useEffect(() => {
    const list = window.matchMedia(query);
    const onChange = () => setMatches(list.matches);
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

export const HomePage = () => {
  const {
    apps,
    results,
    scanning,
    progress,
    scanned,
    scannedAt,
    error,
    scan,
  } = useScan();
  const { state, start, reset } = useInstall();
  const [installed, setInstalled] = useState<
    Record<string, { version: string; iconHref?: string }>
  >({});
  const busy = state.phase === "installing";
  const wide = useMinWidth(900);

  const refreshInstalled = useCallback(async () => {
    try {
      const list = await loadInstalledApps();
      setInstalled(
        Object.fromEntries(
          list.map((app) => [
            app.id,
            { version: app.version, iconHref: app.iconHref },
          ]),
        ),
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

  const rows = useMemo<Row[]>(
    () =>
      apps.map((app) => ({
        ...app,
        installedVersion: installed[app.id]?.version,
        installedIcon: installed[app.id]?.iconHref,
      })),
    [apps, installed],
  );

  const repositories = results.reduce(
    (sum, result) => sum + (result.scannedRepositories ?? 0),
    0,
  );
  const plural = (count: number, one: string, many: string) =>
    `${count} ${count === 1 ? one : many}`;

  const columns = useMemo<DataTableColumnDef<Row>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        accessor: "name",
        width: "1.5fr",
        cell: ({ rowData }) => (
          <TextCell
            prefix={<AppIcon src={rowData.icon ?? rowData.installedIcon} />}
          >
            {rowData.name}
          </TextCell>
        ),
      },
      {
        id: "description",
        header: "Description",
        accessor: (row) => row.description ?? "",
        width: "2fr",
        cell: ({ rowData }) => <TextCell>{rowData.description ?? ""}</TextCell>,
      },
      {
        id: "repository",
        header: "Repository",
        accessor: "repository",
        cell: ({ rowData }) => <TextCell>{rowData.repository}</TextCell>,
      },
      {
        id: "release",
        header: "Latest release",
        accessor: (row) =>
          pickRelease(row.releases)?.release.tag ??
          "No release with a .zip asset",
        width: "content",
        cell: ({ rowData }) => {
          const release = pickRelease(rowData.releases)?.release;
          return (
            <TableCell>
              {release ? release.tag : "No release with a .zip asset"}
              {release?.checked && (
                <Tooltip text="This release passed the Community Marketplace check. It meets the published requirements; it is not a security review.">
                  <span
                    role="img"
                    aria-label="Checked"
                    style={{
                      display: "inline-flex",
                      color: Colors.Charts.Status.Ideal.Default,
                    }}
                  >
                    <CheckmarkIcon />
                  </span>
                </Tooltip>
              )}
            </TableCell>
          );
        },
      },
      {
        id: "rating",
        header: "Rating",
        accessor: "stars",
        width: "content",
        cell: ({ rowData }) => (
          <TableCell>
            <StarRating stars={rowData.stars} downloads={rowData.downloads} />
          </TableCell>
        ),
      },
      {
        id: "actions",
        header: "Action",
        accessor: "id",
        disableSorting: true,
        width: "content",
        // Install if the app is not installed, Update if a newer release exists, else nothing.
        cell: ({ rowData }) => {
          const hasRelease = pickRelease(rowData.releases) !== undefined;
          const label = !rowData.installedVersion
            ? "Install"
            : isUpdateAvailable(rowData, rowData.installedVersion)
              ? "Update"
              : undefined;
          return (
            <TableCell>
              {label && hasRelease && (
                <Button
                  size="condensed"
                  disabled={busy}
                  onClick={() =>
                    void start(
                      `${label === "Install" ? "Installing" : "Updating"} ${rowData.name}…`,
                      () => installFromSource(rowData),
                    )
                  }
                >
                  {label}
                </Button>
              )}
            </TableCell>
          );
        },
      },
    ],
    [busy, start],
  );

  return (
    <Flex flexDirection="column" gap={16} padding={16}>
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          borderRadius: 24,
          background: Colors.Background.Container.Neutral.Default,
        }}
      >
        {wide && (
          <>
            {/* As tall as the banner, so it shrinks with it; anchored right and a little past the edge. */}
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                right: "-2%",
                aspectRatio: "1600 / 520",
              }}
            >
              <CommunityBanner />
            </div>
            {/* Keeps the text readable where the illustration reaches behind it. */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: `linear-gradient(90deg, ${Colors.Background.Container.Neutral.Default} 0%, ${Colors.Background.Container.Neutral.Default} 52%, transparent 74%)`,
              }}
            />
          </>
        )}
        <Flex
          flexDirection="column"
          gap={12}
          justifyContent="center"
          style={{
            position: "relative",
            padding: "28px 40px",
            maxWidth: wide ? "66%" : undefined,
          }}
        >
          <Heading level={2} as="h1">
            Dynatrace, built by its community
          </Heading>
          <Paragraph>
            Dynatrace has a great community. Its members build apps and
            extensions that make it even more powerful. Much of this work is
            worth sharing, so others can use it or build on top of it.
          </Paragraph>
          <Paragraph>
            The Community Marketplace for Dynatrace © provides a platform to
            share this work, gives these additions more visibility and inspires
            others to enhance the functionality of Dynatrace.
          </Paragraph>
          <Paragraph>
            Inspired by our long history with Dynatrace, we at{" "}
            <ExternalLink href={WEBSITE}>360Performance</ExternalLink> started
            this community project and invite all Dynatrace enthusiasts to
            contribute to the marketplace.
          </Paragraph>
        </Flex>
      </div>

      <Paragraph>
        Add GitHub organisations or repositories as{" "}
        <TextLink as={RouterLink} to="/sources">
          sources
        </TextLink>
        . The marketplace lists the community apps it finds there, in the "my"
        namespace, and installs or updates them in one click.
      </Paragraph>

      <Flex alignItems="center" gap={16} flexFlow="wrap">
        <Button disabled={busy || scanning} onClick={() => void scan()}>
          <Button.Prefix>
            <RefreshIcon />
          </Button.Prefix>
          Scan sources
        </Button>
        {!scanning && scannedAt && (
          <Paragraph>Last scan: {scannedAt.toLocaleTimeString()}</Paragraph>
        )}
      </Flex>
      {scanning && progress && (
        <ProgressBar
          value={progress.finished === 0 ? "indeterminate" : progress.finished}
          max={progress.total}
          aria-valuetext={`${progress.finished} of ${progress.total} sources scanned`}
        >
          <ProgressBar.Label>
            {progress.finished === 0
              ? `Scanning ${plural(progress.total, "source", "sources")}…`
              : `${progress.finished} of ${plural(progress.total, "source", "sources")} scanned · ${plural(repositories, "repository", "repositories")} checked · ${plural(rows.length, "app", "apps")} found`}
          </ProgressBar.Label>
        </ProgressBar>
      )}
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
        ) : result.rateLimited ? (
          <MessageContainer key={result.sourceId} variant="warning">
            <MessageContainer.Title>
              Scan of {result.url} is incomplete
            </MessageContainer.Title>
            <MessageContainer.Description>
              GitHub's rate limit was reached, so only the apps found so far are
              listed. Add an access token to this source or scan again later.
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
        >
          <DataTable.Pagination
            defaultPageSize={10}
            pageSizeOptions={[10, 25, 50]}
          />
        </DataTable>
      )}
      <InstallStatus state={state} onDismiss={reset} />
    </Flex>
  );
};
