import React from "react";
import {
  CodeSnippet,
  MessageContainer,
} from "@dynatrace/strato-components/content";
import { Flex } from "@dynatrace/strato-components/layouts";
import {
  DataTable,
  type DataTableColumnDef,
} from "@dynatrace/strato-components/tables";
import { Heading, Paragraph } from "@dynatrace/strato-components/typography";

interface Entry {
  name: string;
  purpose: string;
}

const USER_PERMISSIONS: Entry[] = [
  {
    name: "app-engine:apps:run",
    purpose: "Open the app, list installed apps and read their status.",
  },
  {
    name: "app-engine:functions:run",
    purpose: "Run the app functions that talk to GitHub.",
  },
  {
    name: "app-engine:apps:install",
    purpose: "Install or update an app from a .zip file or a GitHub release.",
  },
  { name: "app-engine:apps:delete", purpose: "Uninstall apps." },
  {
    name: "app-settings:objects:read",
    purpose: "Read the configured GitHub sources.",
  },
  {
    name: "app-settings:objects:write",
    purpose: "Add and remove GitHub sources.",
  },
];

const APP_SCOPES: Entry[] = [
  { name: "app-engine:apps:install", purpose: "Install or update apps." },
  {
    name: "app-engine:apps:run",
    purpose: "List installed apps and poll their installation status.",
  },
  { name: "app-engine:apps:delete", purpose: "Uninstall apps." },
  {
    name: "app-settings:objects:read",
    purpose: "Read sources; the functions read the access tokens with it.",
  },
  { name: "app-settings:objects:write", purpose: "Add and remove sources." },
];

const EXTERNAL_HOSTS: Entry[] = [
  {
    name: "api.github.com",
    purpose:
      "Repository and release lookups, file checks and the release asset download request.",
  },
  {
    name: "*.githubusercontent.com",
    purpose:
      "The host GitHub redirects release downloads to, for example release-assets.githubusercontent.com or objects.githubusercontent.com. Also used to load the curated sources list from raw.githubusercontent.com.",
  },
];

const IAM_POLICY = `ALLOW app-engine:apps:run, app-engine:functions:run;
ALLOW app-engine:apps:install, app-engine:apps:delete;
ALLOW app-settings:objects:read, app-settings:objects:write;`;

const EntryTable = ({
  data,
  nameHeader,
}: {
  data: Entry[];
  nameHeader: string;
}) => {
  const columns: DataTableColumnDef<Entry>[] = [
    { id: "name", header: nameHeader, accessor: "name", width: "content" },
    { id: "purpose", header: "Purpose", accessor: "purpose", width: "1fr" },
  ];
  return <DataTable data={data} columns={columns} rowId={(row) => row.name} />;
};

export const HelpPage = () => {
  return (
    <Flex flexDirection="column" gap={16} padding={16}>
      <Heading level={2} as="h1">
        Configuration and help
      </Heading>
      <Paragraph>
        What the Community Marketplace needs before it can scan GitHub and
        install apps.
      </Paragraph>

      <Heading level={3} as="h2">
        1. Allow external requests
      </Heading>
      <Paragraph>
        App functions cannot reach external hosts by default. An environment
        administrator adds the hosts below in the Settings app under General →
        External requests. A change can take up to 10 seconds to apply. Without
        them, scanning and installing from GitHub fail with a connection error.
        Uploading a .zip file on the Manage page does not need them.
      </Paragraph>
      <EntryTable data={EXTERNAL_HOSTS} nameHeader="Host" />

      <Heading level={3} as="h2">
        2. Permissions for users
      </Heading>
      <Paragraph>
        The people who use the app need these IAM permissions, for example
        through a policy bound to their group. Users who only need to look at
        the list can do without the install, delete and write permissions; the
        matching buttons then fail with a permission error.
      </Paragraph>
      <EntryTable data={USER_PERMISSIONS} nameHeader="Permission" />
      <CodeSnippet showLineNumbers={false}>{IAM_POLICY}</CodeSnippet>

      <Heading level={3} as="h2">
        3. Scopes of the app
      </Heading>
      <Paragraph>
        The app declares these scopes in its manifest. Dynatrace asks to approve
        them when the app is installed or updated. They only apply together with
        the user's own permissions above.
      </Paragraph>
      <EntryTable data={APP_SCOPES} nameHeader="Scope" />

      <Heading level={3} as="h2">
        4. Access to private GitHub repositories
      </Heading>
      <Paragraph>
        Public repositories need no authentication. For private repositories,
        create a GitHub personal access token and enter it when you add the
        source on the Sources page. A fine-grained token needs the repository
        permission Contents: Read-only for the owner of the repositories. A
        classic token needs the repo scope. The token is stored as a secret that
        only the app functions can read. To change it, remove the source and add
        it again.
      </Paragraph>
      <MessageContainer variant="neutral">
        <MessageContainer.Title>GitHub rate limit</MessageContainer.Title>
        <MessageContainer.Description>
          Without a token GitHub allows 60 requests per hour, and a scan needs
          several requests per repository. Use a token when you scan
          organisations.
        </MessageContainer.Description>
      </MessageContainer>

      <Heading level={3} as="h2">
        5. How apps are detected
      </Heading>
      <Paragraph>
        A repository is listed as a community app when its root has an
        app.config.json (or app.config.ts) with an app ID in the "my" namespace,
        an app name and a version. Apps are installed from the newest release
        that has a .zip asset. Archived repositories are skipped, and at most
        the 100 most recently updated repositories of an organisation are
        scanned.
      </Paragraph>

      <Heading level={3} as="h2">
        6. Publishing apps for the marketplace
      </Heading>
      <Paragraph>
        An app repository needs its app.config.json in the root, an app ID in
        the "my" namespace, a version like 1.2.3 and a description of at most 80
        characters. Publish a release tagged v followed by the version, with the
        zip that dt-app builds attached. An icon (svg, png or jpg, up to 40 KB),
        a LICENSE and a README are optional but recommended.
      </Paragraph>
      <Paragraph>
        The check action in the marketplace repository verifies these
        requirements in the release workflow. Attach the marketplace-manifest
        json file it writes to the release, and the list shows a checkmark next
        to the release. The checkmark shows that the check ran. It is not a
        security review, so only install apps from sources you trust.
      </Paragraph>
    </Flex>
  );
};
