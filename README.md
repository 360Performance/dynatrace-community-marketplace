# Community Marketplace

A Dynatrace app that installs and uninstalls other Dynatrace apps. It has these features:

1. **Upload app**: on the Manage page, pick a .zip bundle in the browser and install it.
2. **Sources and scanning**: configure GitHub organisations, users or single repositories (with an optional description and access token for private ones). Sources can be edited and switched off without removing them, and the same link cannot be added twice. The start page scans them and lists the community apps found, with its icon, description, repository and latest release, and installs or updates an app with one click. The action is Install for apps that are not installed and Update when a newer release exists.
3. **Manage** (installed apps): list the apps in the `my` namespace with their version, source and status (Ok, or Update available when a newer release exists in a source), update them from the ⋮ menu and uninstall them after a confirmation. This app cannot uninstall itself.

Installing a bundle for an app that already exists updates that app. The app polls the registry until the installation reaches `OK` or `ERROR`.

## Installing the Marketplace

You can install the Community Marketplace without building it. The first install is a manual upload. After that, the Marketplace can update itself from its own releases.

1. Open the [latest release](https://github.com/360Performance/dynatrace-community-marketplace/releases/latest) and download the zip, for example `community-marketplace-<version>.zip`. Don't unpack it.
2. In Dynatrace, open the **Dynatrace Hub** app and go to **Manage**.
3. Choose **Upload app**, select the downloaded zip and confirm the installation.
4. Open **Community Marketplace** from the launcher.

Before the first scan, an environment administrator needs to:

- allow the GitHub hosts under **Settings → General → External requests** (see [Allow GitHub for the app function](#allow-github-for-the-app-function)), and
- give the users of the app the permissions listed under [How it works](#how-it-works) (for example through an IAM policy bound to their group). The permissions are also listed on the Help page of the app.

### Updating

Once the Marketplace is installed, you don't need to upload anything again. Add this repository as a source on the **Sources** page (or enable the curated source of 360Performance), run **Scan sources** and press **Update** on the Community Marketplace row. Reload the browser afterwards. Uploading a newer zip in the Hub works too.

## How it works

| Feature | Where it runs | Why |
| --- | --- | --- |
| Upload | UI calls `appEngineRegistryAppsClient.installApp` (`@dynatrace-sdk/client-app-engine-registry`) with the file as a `Blob` | No external request is needed. |
| Install from a scanned repository | UI calls the app function `api/github-release.function.ts`, which downloads the release asset with the source's token and calls `installApp` | The browser cannot reach GitHub because of the CSP; app functions can, once the hosts are allowed. |

The app declares these scopes in `app.config.json`: `app-engine:apps:install`, `app-engine:apps:run` (list apps, read status), `app-engine:apps:delete` (uninstall) and `app-settings:objects:read` / `app-settings:objects:write` (the configured sources). The user running the app needs the matching IAM permissions to install apps.

## Sources and how apps are detected

Sources are app settings objects (`settings/schemas/repository-source.schema.json`), shared by everyone who uses the app in the environment. The token is a `secret` property: the UI only sees a masked value, and only the app functions read it in plain text. To replace or remove a token, edit the source. Changing the link of a source that has a token requires entering the token again or removing it. Editing, enabling and disabling a source run in the function `api/update-source.function.ts`, because updating a settings object requires resubmitting its secret.

The function `api/scan-sources.function.ts` scans a source. A repository counts as a community app when its root contains an `app.config.json` (or `app.config.ts`) whose `app.id` is in the `my.` namespace and which has an `app.name` and `app.version`. The icon named in `app.icon` (svg, png or jpg, up to 40 KB) is loaded too. Releases that provide a `.zip` asset are what can be installed; the newest stable release is used. Archived repositories are skipped, and at most the 100 most recently updated repositories of an organisation are scanned. Only github.com is supported.

Scanning needs several GitHub requests per repository. Without a token GitHub allows only 60 requests per hour, so use a token for organisations.

## Publishing apps for the marketplace

The marketplace lists a repository when it meets these requirements. Nothing else about the repository layout matters, because what gets installed is the zip that `dt-app` builds.

| Requirement | Why |
| --- | --- |
| `app.config.json` (or `app.config.ts`) in the repository root | The scan only looks at the root |
| `app.id` in the `my.` namespace, a name and a version like `1.2.3` | Only custom apps can be installed |
| `app.description` of at most 80 characters | Dynatrace rejects longer ones; the list shows it |
| A release tagged `v<version>` with the zip built by `dt-app` attached | The marketplace installs from the newest release with a `.zip` asset |
| Optional: icon (svg, png or jpg, up to 40 KB), `LICENSE`, `README.md` | Shown in the list, and others need to know how they may use the app |

### Check action

The composite action `.github/actions/validate-app` checks these requirements and writes `marketplace-manifest.json`. Attach that file to the release and the marketplace shows a checkmark next to the release in the list. Example for the release workflow of an app repository:

```yaml
- uses: actions/setup-node@v7
  with:
    node-version: "24"
- uses: 360Performance/dynatrace-community-marketplace/.github/actions/validate-app@v0.16.0
  with:
    tag: ${{ github.ref_name }}
    build: "true" # also runs npm ci and dt-app build
# ...build the zip, then attach it with the manifest:
- run: gh release create "$GITHUB_REF_NAME" out/*.zip marketplace-manifest.json --generate-notes
  env:
    GH_TOKEN: ${{ github.token }}
```

Use the latest release tag of this repository instead of `v0.16.0`. The same check can also run on pull requests; just do not attach the manifest there. This repository uses the action in its own release workflow.

The checkmark means the release carries the manifest, so the repository ran the check. It is not a security review and anyone can attach the file by hand; users decide for themselves which sources to trust, and the curated list is maintained by hand.

## Curated sources

Besides their own sources, users see a **curated list** that is maintained in a separate repository, [dynatrace-community-marketplace-sources](https://github.com/360Performance/dynatrace-community-marketplace-sources) (`sources.json`). The function `api/curated-sources.function.ts` reads it through `raw.githubusercontent.com`, and the UI merges it with the user's sources.

- Curated sources are **off by default**. A user switches one on, which stores it in the app settings (with `curated: true`).
- The maintainers can set `enabled: false` for an entry to withdraw it from all users. A withdrawn source is no longer scanned, and a user who had switched it on can remove it.
- The link of a curated source cannot be changed, in the UI or in `api/update-source.function.ts`. Users can add an access token, which is how curated private repositories work. An entry can set `private: true` so that users are told a token is needed.
- A source the user added themselves wins over a curated entry with the same link.
- If the curated list cannot be loaded, the Sources page warns and the user's own sources keep working.

## Scale and limits

A scan costs GitHub requests: one to list a source's repositories, one per repository to look at its root, and three more for each app found (config file, releases, icon). GitHub allows 60 requests per hour without a token and 5,000 per hour with one, so use tokens for organisations.

- At most the 100 most recently updated, non-archived repositories of an organisation are scanned. The start page says when more exist.
- If GitHub's rate limit is reached, the apps found so far are shown with a warning instead of failing the whole source.
- Sources are scanned three at a time and shown as each one finishes. Results are kept for 15 minutes (in the browser) and reused when the app is opened again; **Scan sources** and any change to the sources scan again.
- Icons are inlined in the scan result, so they are limited to 40 KB each and 1.5 MB per source.
- All tables are paged (10, 25 or 50 rows).

## Setup

Requirements: Node.js as listed on the [App Toolkit page](https://developer.dynatrace.com/quickstart/app-toolkit/) (currently 24 or newer; the toolkit warns about unsupported versions).

```bash
npm install
# set "environmentUrl" in app.config.json to your environment
npm run start     # dev server
npm run lint
npm run build
npm run deploy
```

### Allow GitHub for the app function

External requests from app functions are blocked by default. Open **Settings → General → External requests** and add:

- `api.github.com`
- the host GitHub redirects release downloads to, which currently is `release-assets.githubusercontent.com` (older redirects use `objects.githubusercontent.com`). If an install fails with a connection error, check which host the error names and add it.

## Releasing

Pushing a version tag builds the app bundle and publishes it as a GitHub release, so the Community Marketplace itself can install it from a source. The workflow is `.github/workflows/release.yml`.

1. Bump the version in `app.config.json` and `package.json`.
2. Commit, then run `git tag v<version> && git push --tags`. The tag must match the version, or the workflow fails.

The workflow needs a repository variable `DT_APP_ENVIRONMENT_URL` and the repository secrets `DT_APP_OAUTH_CLIENT_ID` and `DT_APP_OAUTH_CLIENT_SECRET` for an OAuth client of the target environment. `dt-app` uses them to validate and package the app; nothing is deployed.

## Notes and limits

- The app function rejects assets over 50 MB; the registry applies its own limits and reports violations.
- A source's GitHub access token is stored as a secret that only the app functions can read. Use one for private repositories or to avoid the unauthenticated rate limit.
- The app ID is `my.app.marketplace`. Changing the ID in `app.config.json` creates a different app, so the old one stays installed and its settings, such as the configured sources, do not carry over. Keep `OWN_APP_ID` in `ui/app/pages/InstalledPage.tsx` in sync with it.

## Layout

```text
app.config.json                  app metadata and scopes
api/github-release.function.ts   download a release asset and install it (runs in the Dynatrace JS runtime)
ui/app/pages/HomePage.tsx        start page: description and scan results
ui/app/pages/SourcesPage.tsx     configure GitHub sources
ui/app/pages/InstalledPage.tsx   installed apps and uninstall
ui/app/hooks/ScanProvider.tsx    scan state shared between pages
settings/schemas/                source settings schema
api/update-source.function.ts    edit, enable or disable a source
api/curated-sources.function.ts  load the curated sources list
api/scan-sources.function.ts     scan a source for apps
api/lib/github.ts                GitHub and settings helpers shared by the functions
ui/app/hooks/useInstall.ts       install call, status polling and error text
ui/app/components/               header and install status message
```

## Contributing and licence

This project was started by [360Performance](https://360performance.net) and invites all Dynatrace enthusiasts to contribute.

It is licensed under the [PolyForm Shield License 1.0.0](LICENSE). In short, you may use, change and share it, including inside a company, but you may not use it to provide a product or service that competes with it or with products 360Performance offers using it. This is a source-available licence, not an open source licence in the OSI sense. The notice in [NOTICE](NOTICE) must be passed on with copies. This summary is not legal advice; the licence text applies.
