import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { appEngineRegistryAppsClient } from "@dynatrace-sdk/client-app-engine-registry";
import { Button } from "@dynatrace/strato-components/buttons";
import {
  Chip,
  EmptyState,
  MessageContainer,
} from "@dynatrace/strato-components/content";
import {
  FormField,
  Label,
  SearchInput,
  Select,
} from "@dynatrace/strato-components/forms";
import { Flex } from "@dynatrace/strato-components/layouts";
import { Menu } from "@dynatrace/strato-components/navigation";
import { Modal } from "@dynatrace/strato-components/overlays";
import {
  DataTable,
  type DataTableColumnDef,
} from "@dynatrace/strato-components/tables";
import {
  Heading,
  Link as TextLink,
  Paragraph,
  Strong,
} from "@dynatrace/strato-components/typography";
import {
  CheckmarkIcon,
  DotMenuIcon,
  RefreshIcon,
  UploadIcon,
} from "@dynatrace/strato-icons";
import { TableCell } from "../components/TableCell";
import { useScan, type FoundAppWithSource } from "../hooks/ScanProvider";
import { installFromSource, isUpdateAvailable } from "../installFromSource";
import { AppIcon } from "../components/AppIcon";
import { InstallStatus } from "../components/InstallStatus";
import { describeError, installBundle, useInstall } from "../hooks/useInstall";
import { TABLE_VARIANT } from "../tableVariant";
import { loadInstalledApps, type InstalledApp } from "../installedApps";

// Must match "app.id" in app.config.json. This app must not uninstall itself.
const OWN_APP_ID = "my.app.marketplace";
const REFRESH_INTERVAL_MS = 2000;

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "OK", label: "Ok" },
  { value: "PENDING", label: "Pending" },
  { value: "DEACTIVATED", label: "Deactivated" },
  { value: "UPDATE", label: "Update available" },
  { value: "ERROR", label: "Error" },
];

interface Row extends InstalledApp {
  /** Repository the app was found in by the last scan, if any. */
  repository?: string;
  repositoryUrl?: string;
  /** The app as found by the last scan, with its releases. */
  found?: FoundAppWithSource;
  updateAvailable: boolean;
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "short" });

const StatusChip = ({
  status,
  updateAvailable,
}: {
  status: string;
  updateAvailable: boolean;
}) => {
  switch (status) {
    case "OK":
      if (updateAvailable) {
        return <Chip color="warning">Update available</Chip>;
      }
      return (
        <Chip color="success">
          <Chip.Prefix>
            <CheckmarkIcon />
          </Chip.Prefix>
          Ok
        </Chip>
      );
    case "PENDING":
      return <Chip color="neutral">Pending</Chip>;
    case "PENDING_DELETION":
      return <Chip color="warning">Uninstalling</Chip>;
    case "DEACTIVATED":
      return <Chip color="warning">Deactivated</Chip>;
    default:
      return <Chip color="critical">Error</Chip>;
  }
};

export const InstalledPage = () => {
  const { apps: foundApps } = useScan();
  const fileInput = useRef<HTMLInputElement>(null);
  const install = useInstall();
  const installing = install.state.phase === "installing";
  const [apps, setApps] = useState<InstalledApp[]>();
  const [error, setError] = useState<string>();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>("all");
  const [toUninstall, setToUninstall] = useState<InstalledApp>();
  const [uninstalling, setUninstalling] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setApps(await loadInstalledApps());
      setError(undefined);
    } catch (e) {
      setError(describeError(e));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (install.state.phase === "done") {
      void refresh();
    }
  }, [install.state.phase, refresh]);

  const onFileChosen = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset so that choosing the same file again triggers another install.
    event.target.value = "";
    if (file) {
      void install.start(`Installing ${file.name}…`, () => installBundle(file));
    }
  };

  // Installs and uninstalls finish asynchronously, so keep refreshing while one is running.
  const hasPending =
    apps?.some((app) => app.status.startsWith("PENDING")) ?? false;
  useEffect(() => {
    if (!hasPending) {
      return;
    }
    const timer = setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [hasPending, refresh]);

  const confirmUninstall = async () => {
    if (!toUninstall) {
      return;
    }
    setUninstalling(true);
    try {
      await appEngineRegistryAppsClient.uninstallApp({ id: toUninstall.id });
      setToUninstall(undefined);
      await refresh();
    } catch (e) {
      setToUninstall(undefined);
      setError(describeError(e));
    } finally {
      setUninstalling(false);
    }
  };

  const visibleApps = useMemo<Row[]>(() => {
    const term = search.trim().toLowerCase();
    return (apps ?? [])
      .map((app): Row => {
        const found = foundApps.find((candidate) => candidate.id === app.id);
        return {
          ...app,
          repository: found?.repository,
          repositoryUrl: found?.repositoryUrl,
          found,
          updateAvailable: isUpdateAvailable(found, app.version),
        };
      })
      .filter(
        (app) =>
          statusFilter === "all" ||
          statusFilter === null ||
          (statusFilter === "UPDATE"
            ? app.updateAvailable
            : app.status === statusFilter),
      )
      .filter(
        (app) =>
          !term ||
          app.name.toLowerCase().includes(term) ||
          app.id.toLowerCase().includes(term) ||
          (app.repository ?? "").toLowerCase().includes(term),
      )
      .sort((a, b) => (b.lastUpdate ?? "").localeCompare(a.lastUpdate ?? ""));
  }, [apps, foundApps, search, statusFilter]);

  const columns = useMemo<DataTableColumnDef<Row>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        accessor: "name",
        width: "2fr",
        cell: ({ rowData }) => (
          <TableCell>
            <span
              title={rowData.id}
              style={{ display: "flex", alignItems: "center", gap: 12 }}
            >
              <AppIcon src={rowData.iconHref ?? rowData.found?.icon} />
              {rowData.name}
            </span>
          </TableCell>
        ),
      },
      {
        id: "source",
        header: "Source",
        width: "2fr",
        accessor: (row) => row.repository ?? "Not from a configured source",
        cell: ({ rowData }) =>
          rowData.repository && rowData.repositoryUrl ? (
            <TableCell>
              <TextLink
                href={rowData.repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {rowData.repository}
              </TextLink>
            </TableCell>
          ) : (
            <TableCell>Not from a configured source</TableCell>
          ),
      },
      {
        id: "version",
        header: "Version",
        accessor: "version",
        width: "content",
        maxWidth: 200,
      },
      {
        id: "lastUpdate",
        header: "Last Update",
        accessor: "lastUpdate",
        alignment: "right",
        width: "content",
        cell: ({ rowData }) => (
          <TableCell align="right">
            {rowData.lastUpdate
              ? dateFormat.format(new Date(rowData.lastUpdate))
              : ""}
          </TableCell>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessor: (row) =>
          row.status === "OK" && row.updateAvailable
            ? "Update available"
            : row.status,
        alignment: "right",
        width: "content",
        cell: ({ rowData }) => (
          <TableCell align="right">
            <StatusChip
              status={rowData.status}
              updateAvailable={rowData.updateAvailable}
            />
          </TableCell>
        ),
      },
      {
        id: "actions",
        header: "",
        accessor: "id",
        disableSorting: true,
        width: "content",
        cell: ({ rowData }) => {
          const canUpdate = rowData.found !== undefined;
          const canUninstall = rowData.id !== OWN_APP_ID;
          if (!canUpdate && !canUninstall) {
            return <></>;
          }
          return (
            <TableCell>
              <Menu>
                <Menu.Trigger aria-label={`Actions for ${rowData.name}`}>
                  <Button
                    size="condensed"
                    aria-label={`Actions for ${rowData.name}`}
                  >
                    <Button.Prefix>
                      <DotMenuIcon />
                    </Button.Prefix>
                  </Button>
                </Menu.Trigger>
                <Menu.Content>
                  {canUpdate && (
                    <Menu.Item
                      disabled={!rowData.updateAvailable || installing}
                      onSelect={() => {
                        if (rowData.found) {
                          void install.start(`Updating ${rowData.name}…`, () =>
                            installFromSource(rowData.found!),
                          );
                        }
                      }}
                    >
                      Update
                    </Menu.Item>
                  )}
                  {canUninstall && (
                    <Menu.Item
                      disabled={rowData.status === "PENDING_DELETION"}
                      onSelect={() => setToUninstall(rowData)}
                    >
                      Uninstall
                    </Menu.Item>
                  )}
                </Menu.Content>
              </Menu>
            </TableCell>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- install.start is stable
    [installing],
  );

  return (
    <Flex flexDirection="column" gap={16} padding={16}>
      <Heading level={2} as="h1">
        Manage installed apps
      </Heading>
      <Flex alignItems="flex-end" gap={16} flexFlow="wrap">
        <FormField>
          <Label>Search</Label>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search installed apps"
          />
        </FormField>
        <FormField>
          <Label>Status</Label>
          <Select value={statusFilter} onChange={setStatusFilter}>
            <Select.Content>
              {STATUS_FILTERS.map((filter) => (
                <Select.Option key={filter.value} value={filter.value}>
                  {filter.label}
                </Select.Option>
              ))}
            </Select.Content>
          </Select>
        </FormField>
        <Button aria-label="Refresh" onClick={() => void refresh()}>
          <Button.Prefix>
            <RefreshIcon />
          </Button.Prefix>
        </Button>
        <Flex flexGrow={1} justifyContent="flex-end">
          <input
            ref={fileInput}
            type="file"
            accept=".zip,application/zip"
            hidden
            onChange={onFileChosen}
          />
          <Button
            disabled={installing}
            onClick={() => fileInput.current?.click()}
          >
            <Button.Prefix>
              <UploadIcon />
            </Button.Prefix>
            Upload app
          </Button>
        </Flex>
      </Flex>
      <Paragraph>Apps in the "my" namespace of this environment.</Paragraph>
      <InstallStatus state={install.state} onDismiss={install.reset} />
      {error && (
        <MessageContainer
          variant="critical"
          onDismiss={() => setError(undefined)}
        >
          <MessageContainer.Title>Request failed</MessageContainer.Title>
          <MessageContainer.Description>{error}</MessageContainer.Description>
        </MessageContainer>
      )}
      {apps && apps.length === 0 && (
        <EmptyState preset="create-new">
          <EmptyState.Title>No apps installed yet</EmptyState.Title>
          <EmptyState.Details>
            Install a bundle to see it here.
          </EmptyState.Details>
        </EmptyState>
      )}
      {apps && apps.length > 0 && visibleApps.length === 0 && (
        <EmptyState preset="no-result">
          <EmptyState.Title>No apps match</EmptyState.Title>
          <EmptyState.Details>
            Change the search or the status filter.
          </EmptyState.Details>
        </EmptyState>
      )}
      {visibleApps.length > 0 && (
        <DataTable
          data={visibleApps}
          columns={columns}
          rowId={(row) => row.id}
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
      <Modal
        title="Uninstall app"
        show={toUninstall !== undefined}
        onDismiss={() => setToUninstall(undefined)}
        footer={
          <Flex gap={8}>
            <Button onClick={() => setToUninstall(undefined)}>Cancel</Button>
            <Button
              color="critical"
              variant="accent"
              onClick={() => void confirmUninstall()}
              disabled={uninstalling}
            >
              Uninstall
            </Button>
          </Flex>
        }
      >
        <Paragraph>
          Uninstall <Strong>{toUninstall?.name}</Strong> ({toUninstall?.id})?
          Its data in this environment can become unavailable. This cannot be
          undone.
        </Paragraph>
      </Modal>
    </Flex>
  );
};
