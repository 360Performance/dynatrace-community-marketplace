import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  SecretInput,
  Checkbox,
  Switch,
  TextInput,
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
  Paragraph,
  Strong,
} from "@dynatrace/strato-components/typography";
import { PlusIcon, DotMenuIcon, RefreshIcon } from "@dynatrace/strato-icons";
import { TableCell } from "../components/TableCell";
import { useScan, type SourceScanResult } from "../hooks/ScanProvider";
import { describeError } from "../hooks/useInstall";
import { TABLE_VARIANT } from "../tableVariant";
import {
  SOURCE_URL_PATTERN,
  addSource,
  deleteSource,
  listSources,
  isDuplicateSource,
  setSourceEnabled,
  updateSource,
  normalizeSourceUrl,
  type Source,
} from "../sources";

interface Row extends Source {
  type: string;
  scanResult?: SourceScanResult;
}

const sourceType = (url: string) =>
  url.replace("https://github.com/", "").includes("/")
    ? "Repository"
    : "Organisation";

export const SourcesPage = () => {
  const { scan, scanning, results } = useScan();
  const [sources, setSources] = useState<Source[]>();
  const [error, setError] = useState<string>();
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [token, setToken] = useState("");
  const [description, setDescription] = useState("");
  const [togglingId, setTogglingId] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Source>();
  const [editing, setEditing] = useState<Source>();
  const [removeToken, setRemoveToken] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setSources(await listSources());
    } catch (e) {
      setError(describeError(e));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const normalizedUrl = normalizeSourceUrl(url);
  const urlInvalid =
    url.trim() !== "" && !SOURCE_URL_PATTERN.test(normalizedUrl);

  const dialogOpen = addOpen || editing !== undefined;
  const urlValid = url.trim() !== "" && !urlInvalid;
  const duplicate =
    urlValid && isDuplicateSource(sources ?? [], normalizedUrl, editing?.id);
  // A stored token must not silently start being used for a different repository.
  const tokenNeeded =
    editing !== undefined &&
    editing.hasToken &&
    normalizedUrl.toLowerCase() !== editing.url.toLowerCase() &&
    token === "" &&
    !removeToken;

  const closeDialog = () => {
    setAddOpen(false);
    setEditing(undefined);
    setUrl("");
    setToken("");
    setDescription("");
    setRemoveToken(false);
  };

  const openEdit = (source: Source) => {
    setEditing(source);
    setUrl(source.url);
    setDescription(source.description);
    setToken("");
    setRemoveToken(false);
  };

  const onSave = async () => {
    setSaving(true);
    try {
      if (editing) {
        await updateSource(editing, {
          url: normalizedUrl,
          description: description.trim(),
          token: token || undefined,
          removeToken,
        });
      } else {
        await addSource(normalizedUrl, token, description.trim());
      }
      closeDialog();
      await refresh();
      void scan();
    } catch (e) {
      closeDialog();
      setError(describeError(e));
    } finally {
      setSaving(false);
    }
  };

  const onToggle = async (source: Source, enabled: boolean) => {
    setTogglingId(source.id);
    try {
      await setSourceEnabled(source, enabled);
      await refresh();
      void scan();
    } catch (e) {
      setError(describeError(e));
    } finally {
      setTogglingId(undefined);
    }
  };

  const onDelete = async () => {
    if (!toDelete) {
      return;
    }
    try {
      await deleteSource(toDelete);
      setToDelete(undefined);
      await refresh();
      void scan();
    } catch (e) {
      setToDelete(undefined);
      setError(describeError(e));
    }
  };

  const rows = useMemo<Row[]>(() => {
    const term = search.trim().toLowerCase();
    return (sources ?? [])
      .filter(
        (source) =>
          !term ||
          source.url.toLowerCase().includes(term) ||
          source.description.toLowerCase().includes(term),
      )
      .map((source) => ({
        ...source,
        type: sourceType(source.url),
        scanResult: results.find((result) => result.sourceId === source.id),
      }));
  }, [sources, search, results]);

  const columns = useMemo<DataTableColumnDef<Row>[]>(
    () => [
      { id: "url", header: "GitHub link", accessor: "url", width: "2fr" },
      {
        id: "description",
        header: "Description",
        accessor: "description",
        width: "2fr",
      },
      { id: "type", header: "Type", accessor: "type" },
      {
        id: "access",
        header: "Access",
        // A source with an access token is treated as private, one without as public.
        accessor: (row) => (row.hasToken ? "Private (access token)" : "Public"),
      },
      {
        id: "lastScan",
        header: "Last scan",
        accessor: (row) =>
          !row.enabled
            ? "Disabled"
            : row.scanResult
              ? row.scanResult.error
                ? "Error"
                : "Ok"
              : "",
        cell: ({ rowData }) => {
          const chip = !rowData.enabled ? (
            <Chip color="neutral">Disabled</Chip>
          ) : scanning ? (
            <Chip color="neutral">Scanning</Chip>
          ) : !rowData.scanResult ? (
            <Chip color="neutral">Not scanned</Chip>
          ) : rowData.scanResult.error ? (
            <Chip color="critical" title={rowData.scanResult.error}>
              Error
            </Chip>
          ) : (
            <Chip color="success">Ok</Chip>
          );
          return <TableCell>{chip}</TableCell>;
        },
      },
      {
        id: "status",
        header: "Status",
        alignment: "right",
        accessor: (row) => (row.enabled ? "Enabled" : "Disabled"),
        cell: ({ rowData }) => (
          <TableCell align="right">
            <Switch
              value={rowData.enabled}
              disabled={togglingId === rowData.id}
              onChange={(enabled) => void onToggle(rowData, enabled)}
              aria-label={`Scan ${rowData.url}`}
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
        cell: ({ rowData }) => (
          <TableCell>
            <Menu>
              <Menu.Trigger aria-label={`Actions for ${rowData.url}`}>
                <Button
                  size="condensed"
                  aria-label={`Actions for ${rowData.url}`}
                >
                  <Button.Prefix>
                    <DotMenuIcon />
                  </Button.Prefix>
                </Button>
              </Menu.Trigger>
              <Menu.Content>
                <Menu.Item onSelect={() => openEdit(rowData)}>Edit</Menu.Item>
                <Menu.Item onSelect={() => setToDelete(rowData)}>
                  Remove
                </Menu.Item>
              </Menu.Content>
            </Menu>
          </TableCell>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onToggle only uses stable setters
    [scanning, togglingId],
  );

  return (
    <Flex flexDirection="column" gap={16} padding={16}>
      <Heading level={2} as="h1">
        Sources
      </Heading>
      <Paragraph>
        GitHub organisations, users or single repositories that are scanned for
        community apps. What is found is listed on the start page.
      </Paragraph>
      <Flex alignItems="flex-end" gap={16} flexFlow="wrap">
        <FormField>
          <Label>Search</Label>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search sources"
          />
        </FormField>
        <Button aria-label="Refresh" onClick={() => void refresh()}>
          <Button.Prefix>
            <RefreshIcon />
          </Button.Prefix>
        </Button>
        <Flex flexGrow={1} justifyContent="flex-end">
          <Button onClick={() => setAddOpen(true)}>
            <Button.Prefix>
              <PlusIcon />
            </Button.Prefix>
            Add source
          </Button>
        </Flex>
      </Flex>
      {error && (
        <MessageContainer
          variant="critical"
          onDismiss={() => setError(undefined)}
        >
          <MessageContainer.Title>Request failed</MessageContainer.Title>
          <MessageContainer.Description>{error}</MessageContainer.Description>
        </MessageContainer>
      )}
      {sources && sources.length === 0 && (
        <EmptyState preset="create-new">
          <EmptyState.Title>No sources yet</EmptyState.Title>
          <EmptyState.Details>
            Add a GitHub link to start scanning.
          </EmptyState.Details>
        </EmptyState>
      )}
      {sources && sources.length > 0 && rows.length === 0 && (
        <EmptyState preset="no-result">
          <EmptyState.Title>No sources match</EmptyState.Title>
          <EmptyState.Details>Change the search.</EmptyState.Details>
        </EmptyState>
      )}
      {rows.length > 0 && (
        <DataTable
          data={rows}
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
        title={editing ? "Edit source" : "Add source"}
        show={dialogOpen}
        onDismiss={closeDialog}
        footer={
          <Flex gap={8}>
            <Button onClick={closeDialog}>Cancel</Button>
            <Button
              variant="accent"
              color="primary"
              onClick={() => void onSave()}
              disabled={!urlValid || duplicate || tokenNeeded || saving}
            >
              {editing ? "Save" : "Add source"}
            </Button>
          </Flex>
        }
      >
        <Flex flexDirection="column" gap={16}>
          <FormField>
            <Label>GitHub link</Label>
            <TextInput
              value={url}
              onChange={setUrl}
              placeholder="https://github.com/organisation or https://github.com/owner/repository"
            />
          </FormField>
          {urlInvalid && (
            <Paragraph>
              Use a link like https://github.com/organisation or
              https://github.com/owner/repository.
            </Paragraph>
          )}
          {duplicate && (
            <Paragraph>This source is already configured.</Paragraph>
          )}
          <FormField>
            <Label>Description (optional)</Label>
            <TextInput
              value={description}
              onChange={setDescription}
              maxLength={200}
              placeholder="What this source provides"
            />
          </FormField>
          <FormField>
            <Label>
              {editing
                ? "Access token"
                : "Access token (for private repositories, optional)"}
            </Label>
            <SecretInput
              value={token}
              onChange={setToken}
              placeholder={
                editing?.hasToken && !removeToken
                  ? "Leave empty to keep the current token"
                  : undefined
              }
              disabled={removeToken}
            />
          </FormField>
          {editing?.hasToken && (
            <Checkbox value={removeToken} onChange={setRemoveToken}>
              Remove the stored access token
            </Checkbox>
          )}
          {tokenNeeded && (
            <Paragraph>
              You changed the link. Enter the access token again or remove it,
              so that it is not used for a different repository.
            </Paragraph>
          )}
          <Paragraph>
            Use a GitHub personal access token with read access to the
            repository contents. It is stored as a secret that only app
            functions can read. A token also raises GitHub's rate limit, which
            matters when scanning large organisations.
          </Paragraph>
        </Flex>
      </Modal>

      <Modal
        title="Remove source"
        show={toDelete !== undefined}
        onDismiss={() => setToDelete(undefined)}
        footer={
          <Flex gap={8}>
            <Button onClick={() => setToDelete(undefined)}>Cancel</Button>
            <Button
              color="critical"
              variant="accent"
              onClick={() => void onDelete()}
            >
              Remove
            </Button>
          </Flex>
        }
      >
        <Paragraph>
          Remove <Strong>{toDelete?.url}</Strong>? Apps already installed from
          it stay installed.
        </Paragraph>
      </Modal>
    </Flex>
  );
};
