// Checks that an app repository meets the Community Marketplace requirements and writes a
// manifest that the release can carry. The rules mirror what the marketplace scan detects.
//
// Usage: node validate-app.mjs [--dir <path>] [--tag <v1.2.3>] [--manifest <file>]
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";

const APP_ID_PATTERN =
  /^my\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
const SEMVER_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const MAX_DESCRIPTION_LENGTH = 80;
const MAX_ICON_BYTES = 40 * 1024;
const ICON_EXTENSIONS = new Set([".svg", ".png", ".jpg", ".jpeg"]);

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .map((arg, i, all) => [arg, all[i + 1]])
    .filter(([arg]) => arg.startsWith("--")),
);
const dir = resolve(args["--dir"] ?? ".");
const errors = [];
const warnings = [];

function readApp() {
  const jsonPath = join(dir, "app.config.json");
  if (existsSync(jsonPath)) {
    try {
      return JSON.parse(readFileSync(jsonPath, "utf8")).app;
    } catch {
      errors.push("app.config.json is not valid JSON.");
      return undefined;
    }
  }
  const tsPath = join(dir, "app.config.ts");
  if (existsSync(tsPath)) {
    // app.config.ts is code, so read the literal values like the marketplace scan does.
    const text = readFileSync(tsPath, "utf8");
    const block = text.slice(Math.max(text.search(/\bapp\s*:/), 0));
    const read = (key) =>
      new RegExp(`\\b${key}\\s*:\\s*(["'\`])([^"'\`]*)\\1`).exec(block)?.[2];
    return {
      id: read("id"),
      name: read("name"),
      version: read("version"),
      description: read("description"),
      icon: read("icon"),
    };
  }
  errors.push(
    "No app.config.json (or app.config.ts) in the repository root. The marketplace only lists repositories that have one.",
  );
  return undefined;
}

const app = readApp();
if (app) {
  if (typeof app.id !== "string" || !APP_ID_PATTERN.test(app.id)) {
    errors.push(
      `The app id "${String(app.id)}" must be in the "my" namespace, for example my.acme.dashboards.`,
    );
  }
  if (typeof app.name !== "string" || app.name.trim() === "") {
    errors.push("The app needs a name.");
  }
  if (typeof app.version !== "string" || !SEMVER_PATTERN.test(app.version)) {
    errors.push(
      `The version "${String(app.version)}" must look like 1.2.3.`,
    );
  } else if (args["--tag"] && args["--tag"] !== `v${app.version}`) {
    errors.push(
      `The tag ${args["--tag"]} does not match the app version ${app.version}. Tag releases as v${app.version}.`,
    );
  }
  if (typeof app.description !== "string" || app.description.trim() === "") {
    errors.push(
      "The app needs a description. The marketplace shows it in the list.",
    );
  } else if (app.description.length > MAX_DESCRIPTION_LENGTH) {
    errors.push(
      `The description has ${app.description.length} characters; Dynatrace allows at most ${MAX_DESCRIPTION_LENGTH}.`,
    );
  }
  if (typeof app.icon !== "string") {
    warnings.push("The app declares no icon, so the list shows a placeholder.");
  } else {
    const iconPath = join(dir, app.icon);
    if (!ICON_EXTENSIONS.has(extname(app.icon).toLowerCase())) {
      warnings.push(
        "The marketplace shows icons in SVG, PNG or JPG format only.",
      );
    } else if (!existsSync(iconPath)) {
      warnings.push(`The icon ${app.icon} does not exist.`);
    } else if (statSync(iconPath).size > MAX_ICON_BYTES) {
      warnings.push(
        `The icon is larger than ${MAX_ICON_BYTES / 1024} KB, so the marketplace does not show it.`,
      );
    }
  }
}
if (!["LICENSE", "LICENSE.md", "LICENSE.txt", "COPYING"].some((f) => existsSync(join(dir, f)))) {
  warnings.push("The repository has no LICENSE file, so others do not know how they may use the app.");
}
if (!existsSync(join(dir, "README.md"))) {
  warnings.push("The repository has no README.md.");
}

for (const message of errors) {
  console.log(`::error::${message}`);
}
for (const message of warnings) {
  console.log(`::warning::${message}`);
}
if (errors.length > 0) {
  console.log(`Marketplace check failed with ${errors.length} error(s).`);
  process.exit(1);
}
if (args["--manifest"] && app) {
  writeFileSync(
    resolve(args["--manifest"]),
    `${JSON.stringify(
      {
        schemaVersion: 1,
        app: { id: app.id, name: app.name, version: app.version },
        checkedAt: new Date().toISOString(),
      },
      null,
      2,
    )}\n`,
  );
}
console.log(`Marketplace check passed for ${app?.id} ${app?.version}.`);
