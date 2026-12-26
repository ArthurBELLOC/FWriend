import tseslint from "typescript-eslint";
import boundaries from "eslint-plugin-boundaries";
import globals from "globals";

const agentdFeatureFiles = "apps/agentd/src/**/*.ts";
const desktopFiles = "apps/desktop/**/*.ts";
const desktopPreElectronSplit = "apps/desktop/src/**";

export default tseslint.config(
  {
    ignores: ["**/dist/**", "**/node_modules/**", "tools/gate-fixtures/**"],
  },
  {
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "error",
    },
  },
  {
    files: ["apps/**/*.ts", "packages/**/*.ts"],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "never" },
      ],
    },
  },
  {
    files: [agentdFeatureFiles, desktopFiles],
    ignores: [desktopPreElectronSplit],
    plugins: { boundaries },
    settings: {
      "boundaries/elements": [
        {
          type: "agentd-feature",
          pattern: "apps/agentd/src/*",
          capture: ["feature"],
          exclusive: true,
        },
        { type: "agentd-entry", pattern: "apps/agentd/src" },
        { type: "electron-main", pattern: "apps/desktop/electron-main" },
        {
          type: "electron-preload",
          pattern: "apps/desktop/electron-preload",
        },
        {
          type: "electron-renderer",
          pattern: "apps/desktop/electron-renderer",
        },
        { type: "core-package", pattern: "packages/core" },
        { type: "protocol-package", pattern: "packages/protocol" },
      ],
      "import/resolver": {
        typescript: true,
      },
    },
    rules: {
      "boundaries/no-unknown-files": "error",
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            {
              from: { element: { type: "agentd-feature" } },
              allow: {
                to: {
                  element: { type: ["core-package", "protocol-package"] },
                },
              },
              message:
                "A feature in apps/agentd/src/ imports @fwriend/core, @fwriend/protocol and its own files, never a sibling feature (ADR 0006). Move the shared code into packages/core or packages/protocol instead.",
            },
            {
              from: { element: { type: "agentd-entry" } },
              allow: {
                to: {
                  element: {
                    type: [
                      "agentd-feature",
                      "core-package",
                      "protocol-package",
                    ],
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
  {
    files: [agentdFeatureFiles],
    ignores: ["apps/agentd/src/sandbox/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "child_process",
              message:
                "child_process is only allowed in apps/agentd/src/sandbox/**. Run the subprocess through the sandbox feature instead.",
            },
            {
              name: "node:child_process",
              message:
                "child_process is only allowed in apps/agentd/src/sandbox/**. Run the subprocess through the sandbox feature instead.",
            },
          ],
        },
      ],
    },
  },
  {
    files: [agentdFeatureFiles],
    ignores: ["apps/agentd/src/tools/fs/**", "apps/agentd/src/audit/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "ImportDeclaration[source.value=/^(node:)?fs(\\/promises)?$/]",
          message:
            "fs and fs/promises are only allowed in apps/agentd/src/tools/fs/** and apps/agentd/src/audit/**. Add the file operation there instead.",
        },
        {
          selector:
            "ExportNamedDeclaration[source.value=/^(node:)?fs(\\/promises)?$/]",
          message:
            "fs and fs/promises are only allowed in apps/agentd/src/tools/fs/** and apps/agentd/src/audit/**. Add the file operation there instead.",
        },
      ],
    },
  },
  {
    files: [agentdFeatureFiles],
    ignores: ["apps/agentd/src/router/**"],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message:
            "global fetch is only allowed in apps/agentd/src/router/**. Call out to a provider through the router instead.",
        },
      ],
    },
  },
  {
    files: [desktopFiles],
    ignores: ["apps/desktop/electron-preload/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "electron",
              importNames: ["ipcRenderer"],
              message:
                "ipcRenderer is only allowed in apps/desktop/electron-preload/**. Expose the bridge from the preload script instead.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["packages/core/**/*.ts", "packages/protocol/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(node:)?(fs|child_process|net|http|https|http2|dgram|tls)(/.*)?$",
              message:
                "packages/core and packages/protocol are pure code with no IO (ADR 0001). Do the IO in an apps/agentd feature and pass the result in.",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message:
            "packages/core and packages/protocol are pure code with no IO (ADR 0001). Call out to a provider through apps/agentd/src/router/** instead.",
        },
      ],
    },
  },
  {
    files: ["packages/core/**/*.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "ThrowStatement",
          message:
            "packages/core/** returns a neverthrow Result instead of throwing.",
        },
      ],
    },
  },
);
