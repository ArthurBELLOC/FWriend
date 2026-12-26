import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..");
const fixturesDir = join(here, "fixtures");

const ZIZMOR_VERSION = "1.33.1";
const COAUTHOR_TRAILER_GIT_CONFIG = {
  GIT_CONFIG_COUNT: "1",
  GIT_CONFIG_KEY_0: "trailer.coauthoredby.key",
  GIT_CONFIG_VALUE_0: "Co-authored-by:",
};

const fixtures = [
  {
    id: "boundaries-sibling-feature",
    label: "boundaries/dependencies: a feature imports a sibling feature",
    gate: "eslint",
    add: [
      { from: "boundaries-sibling-feature/feature-a.ts", to: "apps/agentd/src/gate-feature-a/index.ts" },
      { from: "boundaries-sibling-feature/feature-b.ts", to: "apps/agentd/src/gate-feature-b/index.ts" },
    ],
    lintTarget: "apps/agentd/src/gate-feature-a/index.ts",
    expect: { kind: "eslint", ruleId: "boundaries/dependencies" },
  },
  {
    id: "boundaries-electron-main-renderer",
    label: "boundaries/dependencies: electron-main imports electron-renderer",
    gate: "eslint",
    tsconfigInclude: { file: "apps/desktop/tsconfig.json", add: ["electron-main", "electron-renderer"] },
    add: [
      { from: "boundaries-electron-main-renderer/renderer.ts", to: "apps/desktop/electron-renderer/gate-target.ts" },
      { from: "boundaries-electron-main-renderer/main.ts", to: "apps/desktop/electron-main/gate-bad-import.ts" },
    ],
    lintTarget: "apps/desktop/electron-main/gate-bad-import.ts",
    expect: { kind: "eslint", ruleId: "boundaries/dependencies" },
  },
  {
    id: "boundaries-no-unknown-files",
    label: "boundaries/no-unknown-files: a file outside every known element",
    gate: "eslint",
    tsconfigInclude: { file: "apps/desktop/tsconfig.json", add: ["electron-mystery"] },
    add: [{ from: "boundaries-no-unknown-files/stray.ts", to: "apps/desktop/electron-mystery/gate-stray.ts" }],
    lintTarget: "apps/desktop/electron-mystery/gate-stray.ts",
    expect: { kind: "eslint", ruleId: "boundaries/no-unknown-files" },
  },
  {
    id: "ban-child-process",
    label: "no-restricted-imports: child_process outside the sandbox",
    gate: "eslint",
    add: [{ from: "ban-child-process/index.ts", to: "apps/agentd/src/gate-child-process/index.ts" }],
    lintTarget: "apps/agentd/src/gate-child-process/index.ts",
    expect: { kind: "eslint", ruleId: "no-restricted-imports" },
  },
  {
    id: "ban-fs",
    label: "no-restricted-syntax: fs outside tools/fs and audit",
    gate: "eslint",
    add: [{ from: "ban-fs/index.ts", to: "apps/agentd/src/gate-fs-ban/index.ts" }],
    lintTarget: "apps/agentd/src/gate-fs-ban/index.ts",
    expect: { kind: "eslint", ruleId: "no-restricted-syntax" },
  },
  {
    id: "ban-fetch",
    label: "no-restricted-globals: fetch outside the router",
    gate: "eslint",
    add: [{ from: "ban-fetch/index.ts", to: "apps/agentd/src/gate-fetch-ban/index.ts" }],
    lintTarget: "apps/agentd/src/gate-fetch-ban/index.ts",
    expect: { kind: "eslint", ruleId: "no-restricted-globals" },
  },
  {
    id: "ban-io-core",
    label: "no-restricted-imports: IO module in packages/core",
    gate: "eslint",
    add: [{ from: "ban-io-core/index.ts", to: "packages/core/src/gate-io.ts" }],
    lintTarget: "packages/core/src/gate-io.ts",
    expect: { kind: "eslint", ruleId: "no-restricted-imports" },
  },
  {
    id: "ban-io-protocol",
    label: "no-restricted-imports: IO module in packages/protocol",
    gate: "eslint",
    add: [{ from: "ban-io-protocol/index.ts", to: "packages/protocol/src/gate-io.ts" }],
    lintTarget: "packages/protocol/src/gate-io.ts",
    expect: { kind: "eslint", ruleId: "no-restricted-imports" },
  },
  {
    id: "ban-fetch-pure",
    label: "no-restricted-globals: fetch in packages/protocol",
    gate: "eslint",
    add: [{ from: "ban-fetch-pure/index.ts", to: "packages/protocol/src/gate-fetch.ts" }],
    lintTarget: "packages/protocol/src/gate-fetch.ts",
    expect: { kind: "eslint", ruleId: "no-restricted-globals" },
  },
  {
    id: "ban-ipc-renderer",
    label: "no-restricted-imports: ipcRenderer outside the preload",
    gate: "eslint",
    tsconfigInclude: { file: "apps/desktop/tsconfig.json", add: ["electron-main"] },
    add: [{ from: "ban-ipc-renderer/index.ts", to: "apps/desktop/electron-main/gate-ipc.ts" }],
    lintTarget: "apps/desktop/electron-main/gate-ipc.ts",
    expect: { kind: "eslint", ruleId: "no-restricted-imports" },
  },
  {
    id: "ban-any",
    label: "@typescript-eslint/no-explicit-any",
    gate: "eslint",
    add: [{ from: "ban-any/index.ts", to: "apps/agentd/src/gate-any-ban/index.ts" }],
    lintTarget: "apps/agentd/src/gate-any-ban/index.ts",
    expect: { kind: "eslint", ruleId: "@typescript-eslint/no-explicit-any" },
  },
  {
    id: "ban-type-assertion",
    label: "@typescript-eslint/consistent-type-assertions: x as T",
    gate: "eslint",
    add: [{ from: "ban-type-assertion/index.ts", to: "apps/cli/src/gate-assertion-ban.ts" }],
    lintTarget: "apps/cli/src/gate-assertion-ban.ts",
    expect: { kind: "eslint", ruleId: "@typescript-eslint/consistent-type-assertions" },
  },
  {
    id: "ban-throw-core",
    label: "no-restricted-syntax: throw in packages/core",
    gate: "eslint",
    add: [{ from: "ban-throw-core/index.ts", to: "packages/core/src/gate-throw-ban.ts" }],
    lintTarget: "packages/core/src/gate-throw-ban.ts",
    expect: { kind: "eslint", ruleId: "no-restricted-syntax" },
  },
  {
    id: "tsc-no-unchecked-indexed-access",
    label: "tsc --strict noUncheckedIndexedAccess",
    gate: "tsc",
    add: [{ from: "tsc-no-unchecked-indexed-access/index.ts", to: "apps/cli/src/gate-no-unchecked-indexed-access.ts" }],
    project: "apps/cli/tsconfig.json",
    expect: { kind: "tsc", code: "TS2322" },
  },
  {
    id: "tsc-exact-optional-property-types",
    label: "tsc --strict exactOptionalPropertyTypes",
    gate: "tsc",
    add: [{ from: "tsc-exact-optional-property-types/index.ts", to: "apps/cli/src/gate-exact-optional-property-types.ts" }],
    project: "apps/cli/tsconfig.json",
    expect: { kind: "tsc", code: "TS2375" },
  },
  {
    id: "tsc-no-implicit-override",
    label: "tsc --strict noImplicitOverride",
    gate: "tsc",
    add: [{ from: "tsc-no-implicit-override/index.ts", to: "apps/cli/src/gate-no-implicit-override.ts" }],
    project: "apps/cli/tsconfig.json",
    expect: { kind: "tsc", code: "TS4114" },
  },
  {
    id: "tsc-strict-no-implicit-any",
    label: "tsc --strict (noImplicitAny)",
    gate: "tsc",
    add: [{ from: "tsc-strict-no-implicit-any/index.ts", to: "apps/cli/src/gate-strict-no-implicit-any.ts" }],
    project: "apps/cli/tsconfig.json",
    expect: { kind: "tsc", code: "TS7006" },
  },
  {
    id: "cycle",
    label: "dependency-cruiser no-circular",
    gate: "depcruise",
    add: [
      { from: "cycle/a.ts", to: "packages/protocol/src/gate-cycle-a.ts" },
      { from: "cycle/b.ts", to: "packages/protocol/src/gate-cycle-b.ts" },
    ],
    expect: { kind: "depcruise", ruleName: "no-circular" },
  },
  {
    id: "knip-unused-file",
    label: "knip: unused file",
    gate: "knip",
    add: [{ from: "knip-unused-file/index.ts", to: "apps/cli/src/gate-unused-file.ts" }],
    expect: { kind: "knip", issueType: "files", match: "apps/cli/src/gate-unused-file.ts" },
  },
  {
    id: "knip-unused-export",
    label: "knip: unused export",
    gate: "knip",
    add: [{ from: "knip-unused-export/helper.ts", to: "apps/cli/src/gate-unused-export-helper.ts" }],
    textAppend: {
      file: "apps/cli/src/index.ts",
      content: 'export { helperUsed } from "./gate-unused-export-helper.js";\n',
    },
    expect: { kind: "knip", issueType: "exports", match: "helperUnused" },
  },
  {
    id: "commitlint-missing-scope",
    label: "commitlint scope-empty: a commit title without a scope",
    gate: "commitlint",
    message: "feat: add thing without scope\n",
    expect: { kind: "commitlint", ruleId: "scope-empty" },
  },
  {
    id: "commitlint-coauthor-title-case",
    label: "commitlint trailer-exists: a Co-Authored-By trailer",
    gate: "commitlint",
    message: "feat(x): add thing\n\nBody text.\n\nCo-Authored-By: Jane Doe <jane@example.com>\n",
    expect: { kind: "commitlint", ruleId: "trailer-exists" },
  },
  {
    id: "commitlint-coauthor-lower-case",
    label: "commitlint trailer-exists: a Co-authored-by trailer",
    gate: "commitlint",
    message: "feat(x): add thing\n\nBody text.\n\nCo-authored-by: Jane Doe <jane@example.com>\n",
    expect: { kind: "commitlint", ruleId: "trailer-exists" },
  },
  {
    id: "actionlint-missing-job",
    label: "actionlint job-needs: a job needs a job that does not exist",
    gate: "actionlint",
    add: [{ from: "actionlint-missing-job/workflow.yml", to: ".github/workflows/gate-actionlint.yml" }],
    lintTarget: ".github/workflows/gate-actionlint.yml",
    expect: { kind: "actionlint", ruleId: "job-needs" },
  },
  {
    id: "zizmor-unpinned-uses",
    label: "zizmor unpinned-uses: a uses: reference pinned to a tag instead of a hash",
    gate: "zizmor",
    add: [{ from: "zizmor-unpinned-uses/workflow.yml", to: ".github/workflows/gate-zizmor.yml" }],
    lintTarget: ".github/workflows/gate-zizmor.yml",
    expect: { kind: "zizmor", ident: "unpinned-uses" },
  },
];

const seenIds = new Set();
for (const fixture of fixtures) {
  if (seenIds.has(fixture.id)) {
    throw new Error(`Duplicate gate-fixture id "${fixture.id}". Fixture ids must be unique.`);
  }
  seenIds.add(fixture.id);
}

const copyRepoInto = (tmpDir) => {
  const result = spawnSync(
    "sh",
    [
      "-c",
      `tar --exclude=.git --exclude=tools/gate-fixtures -cf - . | tar -xf - -C "${tmpDir}"`,
    ],
    { cwd: repoRoot, encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(`Could not copy the repository into ${tmpDir}: ${result.stderr}`);
  }
};

const applyFixture = (tmpDir, fixture) => {
  if (fixture.tsconfigInclude) {
    const path = join(tmpDir, fixture.tsconfigInclude.file);
    const parsed = JSON.parse(readFileSync(path, "utf8"));
    const include = new Set(parsed.include ?? []);
    for (const entry of fixture.tsconfigInclude.add) {
      include.add(entry);
    }
    parsed.include = [...include];
    writeFileSync(path, `${JSON.stringify(parsed, null, 2)}\n`);
  }
  for (const entry of fixture.add ?? []) {
    const source = readFileSync(join(fixturesDir, entry.from), "utf8");
    const dest = join(tmpDir, entry.to);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, source);
  }
  if (fixture.textAppend) {
    appendFileSync(join(tmpDir, fixture.textAppend.file), fixture.textAppend.content);
  }
  if (fixture.gate === "commitlint") {
    spawnSync("git", ["init", "-q"], { cwd: tmpDir });
    writeFileSync(join(tmpDir, "gate-commit-message.txt"), fixture.message);
  }
};

const bin = (tmpDir, name) => join(tmpDir, "node_modules", ".bin", name);

const runGate = (tmpDir, fixture) => {
  if (fixture.gate === "eslint") {
    return spawnSync(bin(tmpDir, "eslint"), [fixture.lintTarget, "-f", "json"], {
      cwd: tmpDir,
      encoding: "utf8",
      maxBuffer: 1024 * 1024 * 20,
    });
  }
  if (fixture.gate === "tsc") {
    return spawnSync(bin(tmpDir, "tsc"), ["-p", fixture.project, "--noEmit"], {
      cwd: tmpDir,
      encoding: "utf8",
      maxBuffer: 1024 * 1024 * 20,
    });
  }
  if (fixture.gate === "depcruise") {
    return spawnSync(
      bin(tmpDir, "depcruise"),
      ["--config", ".dependency-cruiser.cjs", "-T", "json", "apps", "packages"],
      { cwd: tmpDir, encoding: "utf8", maxBuffer: 1024 * 1024 * 20 },
    );
  }
  if (fixture.gate === "knip") {
    return spawnSync(bin(tmpDir, "knip"), ["--reporter", "json", "--no-exit-code"], {
      cwd: tmpDir,
      encoding: "utf8",
      maxBuffer: 1024 * 1024 * 20,
    });
  }
  if (fixture.gate === "commitlint") {
    return spawnSync(bin(tmpDir, "commitlint"), ["--edit", "gate-commit-message.txt", "--no-color"], {
      cwd: tmpDir,
      encoding: "utf8",
      maxBuffer: 1024 * 1024 * 20,
      env: { ...process.env, ...COAUTHOR_TRAILER_GIT_CONFIG },
    });
  }
  if (fixture.gate === "actionlint") {
    const result = spawnSync("actionlint", ["-format", "{{json .}}", fixture.lintTarget], {
      cwd: tmpDir,
      encoding: "utf8",
      maxBuffer: 1024 * 1024 * 20,
    });
    if (result.error && result.error.code === "ENOENT") {
      return { ...result, missingTool: "actionlint" };
    }
    return result;
  }
  if (fixture.gate === "zizmor") {
    return spawnSync("uvx", [`zizmor==${ZIZMOR_VERSION}`, "--offline", "--format", "json", fixture.lintTarget], {
      cwd: tmpDir,
      encoding: "utf8",
      maxBuffer: 1024 * 1024 * 20,
    });
  }
  throw new Error(`Unknown gate "${fixture.gate}" for fixture "${fixture.id}".`);
};

const evaluate = (fixture, result) => {
  const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  if (fixture.expect.kind === "eslint") {
    let parsed;
    try {
      parsed = JSON.parse(result.stdout);
    } catch {
      return { proved: false, reason: `eslint did not produce JSON output: ${output.slice(0, 500)}` };
    }
    const ruleIds = parsed.flatMap((file) => file.messages.map((message) => message.ruleId));
    if (ruleIds.includes(fixture.expect.ruleId)) {
      return { proved: true, reason: `reported ${fixture.expect.ruleId}` };
    }
    return {
      proved: false,
      reason: `expected ruleId "${fixture.expect.ruleId}", got [${ruleIds.join(", ")}]`,
    };
  }
  if (fixture.expect.kind === "tsc") {
    if (result.status === 0) {
      return { proved: false, reason: "tsc exited 0, the fixture did not fail typecheck" };
    }
    if (output.includes(`error ${fixture.expect.code}:`)) {
      return { proved: true, reason: `reported ${fixture.expect.code}` };
    }
    return { proved: false, reason: `expected ${fixture.expect.code}, got:\n${output.trim()}` };
  }
  if (fixture.expect.kind === "depcruise") {
    let parsed;
    try {
      parsed = JSON.parse(result.stdout);
    } catch {
      return { proved: false, reason: `depcruise did not produce JSON output: ${output.slice(0, 500)}` };
    }
    const violations = parsed.summary?.violations ?? [];
    const matched = violations.some((violation) => violation.rule?.name === fixture.expect.ruleName);
    if (matched) {
      return { proved: true, reason: `reported rule "${fixture.expect.ruleName}"` };
    }
    return {
      proved: false,
      reason: `expected rule "${fixture.expect.ruleName}", got [${violations.map((v) => v.rule?.name).join(", ")}]`,
    };
  }
  if (fixture.expect.kind === "knip") {
    let parsed;
    try {
      parsed = JSON.parse(result.stdout);
    } catch {
      return { proved: false, reason: `knip did not produce JSON output: ${output.slice(0, 500)}` };
    }
    const issues = parsed.issues ?? [];
    const matched = issues.some((issue) => {
      const entries = issue[fixture.expect.issueType] ?? [];
      if (fixture.expect.issueType === "files") {
        return issue.file === fixture.expect.match;
      }
      return entries.some((entry) => entry.name === fixture.expect.match);
    });
    if (matched) {
      return { proved: true, reason: `reported ${fixture.expect.issueType} "${fixture.expect.match}"` };
    }
    return {
      proved: false,
      reason: `expected ${fixture.expect.issueType} "${fixture.expect.match}", got:\n${JSON.stringify(issues)}`,
    };
  }
  if (fixture.expect.kind === "commitlint") {
    if (output.includes(`[${fixture.expect.ruleId}]`)) {
      return { proved: true, reason: `reported ${fixture.expect.ruleId}` };
    }
    return { proved: false, reason: `expected rule "${fixture.expect.ruleId}", got:\n${output.trim()}` };
  }
  if (fixture.expect.kind === "actionlint") {
    if (result.missingTool) {
      return {
        proved: false,
        reason:
          "actionlint not found: install it with `sudo pacman -S actionlint` (or see https://github.com/rhysd/actionlint for other platforms), then rerun `pnpm gates:prove`.",
      };
    }
    let parsed;
    try {
      parsed = JSON.parse(result.stdout);
    } catch {
      return { proved: false, reason: `actionlint did not produce JSON output: ${output.slice(0, 500)}` };
    }
    const kinds = parsed.map((entry) => entry.kind);
    if (kinds.includes(fixture.expect.ruleId)) {
      return { proved: true, reason: `reported ${fixture.expect.ruleId}` };
    }
    return {
      proved: false,
      reason: `expected kind "${fixture.expect.ruleId}", got [${kinds.join(", ")}]`,
    };
  }
  if (fixture.expect.kind === "zizmor") {
    let parsed;
    try {
      parsed = JSON.parse(result.stdout);
    } catch {
      return { proved: false, reason: `zizmor did not produce JSON output: ${output.slice(0, 500)}` };
    }
    const idents = parsed.map((finding) => finding.ident);
    if (idents.includes(fixture.expect.ident)) {
      return { proved: true, reason: `reported ${fixture.expect.ident}` };
    }
    return {
      proved: false,
      reason: `expected ident "${fixture.expect.ident}", got [${idents.join(", ")}]`,
    };
  }
  throw new Error(`Unknown expectation kind for fixture "${fixture.id}".`);
};

const results = [];
for (const fixture of fixtures) {
  const tmpDir = mkdtempSync(join(tmpdir(), "fwriend-gate-"));
  try {
    copyRepoInto(tmpDir);
    applyFixture(tmpDir, fixture);
    const gateResult = runGate(tmpDir, fixture);
    const outcome = evaluate(fixture, gateResult);
    results.push({ fixture, outcome });
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

let allProved = true;
for (const { fixture, outcome } of results) {
  const status = outcome.proved ? "PROVED" : "NOT PROVED";
  if (!outcome.proved) {
    allProved = false;
  }
  console.log(`[${status}] ${fixture.id} — ${fixture.label}`);
  console.log(`  ${outcome.reason}`);
}

if (!allProved) {
  console.error(`\n${results.filter((r) => !r.outcome.proved).length} of ${results.length} gate fixtures did not prove their gate failed as expected.`);
  process.exit(1);
}

console.log(`\nAll ${results.length} gate fixtures proved their gate fails on its seeded violation.`);
