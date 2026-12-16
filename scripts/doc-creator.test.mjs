/**
 * Native node:test positive and negative regression test suite for
 * doc-creator.node.mjs (v2.0.0).
 *
 * Usage:
 *   node --test scripts/doc-creator.test.mjs
 */

import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {
  CliRunner,
  ControlPanel,
  DATASET_MAP_BEGIN,
  DATASET_MAP_END,
  VERSION,
  isOperationalDatasetRoot,
  writeDocument,
} from './doc-creator.node.mjs';

const THIS_FILE = fileURLToPath(import.meta.url);
const SCRIPTS_DIR = path.dirname(THIS_FILE);
const DOC_CREATOR_ROOT = path.resolve(SCRIPTS_DIR, '..');
const CLI_SCRIPT = path.join(SCRIPTS_DIR, 'doc-creator.node.mjs');
const SETTINGS_EXAMPLE = path.join(DOC_CREATOR_ROOT, 'config', 'settings.example.md');
const POLICY_DEFAULT = path.join(DOC_CREATOR_ROOT, 'config', 'markdownlint.jsonc');
const POLICY_README = path.join(DOC_CREATOR_ROOT, 'config', 'markdownlint-readme.jsonc');

/**
 * Runs the in-process CliRunner capturing stdout, stderr, and exit code.
 * @param {string[]} argv
 * @returns {{code: number, stdout: string, stderr: string}}
 */
function runCli(argv) {
  let stdout = '';
  let stderr = '';
  const runner = new CliRunner({
    stdout: (chunk) => {
      stdout += chunk;
    },
    stderr: (chunk) => {
      stderr += chunk;
    },
  });
  const code = runner.run(argv);
  return {code, stdout, stderr};
}

/**
 * Runs the CLI script as a child process with optional stdin.
 * @param {string[]} argv
 * @param {{input?: string, cwd?: string}} [options]
 */
function execCli(argv, options = {}) {
  const proc = spawnSync(process.execPath, [CLI_SCRIPT, ...argv], {
    encoding: 'utf8',
    input: options.input,
    cwd: options.cwd,
    timeout: 15000,
    shell: false,
  });
  return {
    code: proc.status,
    stdout: proc.stdout || '',
    stderr: proc.stderr || '',
  };
}

/**
 * Creates a private mode-0700 temporary directory cleaned up automatically.
 * @param {import('node:test').TestContext} t
 * @returns {string}
 */
function makeTempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'doc-creator-test-'));
  fs.chmodSync(dir, 0o700);
  t.after(() => {
    fs.rmSync(dir, {recursive: true, force: true});
  });
  return dir;
}

/**
 * Creates a valid standalone/operational Markdown document fixture.
 * @param {{
 *   title?: string,
 *   specId?: string,
 *   body?: string,
 *   includeToc?: boolean,
 * }} [opts]
 * @returns {string}
 */
function buildValidDoc(opts = {}) {
  const title = opts.title || 'Sample operational standard';
  const specId = opts.specId || 'STANDARD@core';
  const body =
    opts.body ||
    [
      '## Criteria',
      '',
      '| Criterion ID | Requirement |',
      '| --- | --- |',
      '| `SMP-001` | Authors MUST keep sample definitions clear and self-contained. |',
    ].join('\n');
  const toc = opts.includeToc ? '\n## Contents\n\n- [Criteria](#criteria)\n' : '';
  return [
    '---',
    `title: "${title}"`,
    'description: >-',
    '  Establishes sample operational criteria for isolated unit verification of document authoring tools.',
    '  Covers deterministic heading structures, encoding discipline, semantic discovery metadata purity,',
    '  list formatting, fenced code blocks, link containment, and dataset isolation rules across',
    '  controlled automated test runs. Excludes external production workflows, live host mutations,',
    '  external network requests, and unrelated project conventions so automated regression tests verify',
    '  exact pass and fail-closed validation behavior deterministically without side effects.',
    'topics:',
    '  - "software-engineering"',
    '  - "testing"',
    '  - "documentation"',
    'use_when:',
    '  - "Testing standalone and operational document verification rules."',
    '  - "Confirming deterministic pass and fail-closed validator outcomes."',
    'not_for:',
    '  - "Serving as production operational documentation."',
    '---',
    '',
    `# ${title}`,
    '',
    `**Specification ID:** \`${specId}\`.`,
    toc,
    body,
    '',
  ]
    .filter((part, idx, arr) => !(part === '' && arr[idx - 1] === ''))
    .join('\n');
}

/**
 * Writes a file with explicit mode 0600, creating parents at 0700.
 * @param {string} filePath
 * @param {string | Buffer} content
 * @param {number} [mode]
 */
function writeFixture(filePath, content, mode = 0o600) {
  fs.mkdirSync(path.dirname(filePath), {recursive: true, mode: 0o700});
  fs.writeFileSync(filePath, content, {mode});
  fs.chmodSync(filePath, mode);
}

/**
 * Sets up a synthetic doc-creator root with tracked policies and example settings.
 * @param {string} baseDir
 * @param {{withSettings?: boolean}} [opts]
 */
function setupCreatorLayout(baseDir, opts = {}) {
  const creatorDir = path.join(baseDir, 'doc-creator');
  const configDir = path.join(creatorDir, 'config');
  const instrDir = path.join(creatorDir, 'instructions');
  fs.mkdirSync(configDir, {recursive: true, mode: 0o700});
  fs.mkdirSync(instrDir, {recursive: true, mode: 0o700});
  fs.copyFileSync(POLICY_DEFAULT, path.join(configDir, 'markdownlint.jsonc'));
  fs.chmodSync(path.join(configDir, 'markdownlint.jsonc'), 0o600);
  fs.copyFileSync(POLICY_README, path.join(configDir, 'markdownlint-readme.jsonc'));
  fs.chmodSync(path.join(configDir, 'markdownlint-readme.jsonc'), 0o600);
  if (opts.withSettings !== false) {
    fs.copyFileSync(SETTINGS_EXAMPLE, path.join(configDir, 'settings.md'));
    fs.chmodSync(path.join(configDir, 'settings.md'), 0o600);
  }
  writeFixture(path.join(instrDir, 'creator-doc-specs-instruction.md'), '# Adapter\n');
  return {creatorDir, configDir, instrDir};
}

/**
 * Sets up a minimal synthetic specification root.
 * @param {string} specsDir
 * @param {{withCatalogJson?: boolean}} [opts]
 */
function setupSpecsDir(specsDir, opts = {}) {
  const specRel = '03-specifications/readme--core.spec.md';
  const stdRel = '00-governance/standard--core.spec.md';
  writeFixture(
    path.join(specsDir, 'INDEX.csv'),
    [
      'family,type,title,path,summary',
      `00-governance,STANDARD@core,Internal standard,${stdRel},Authorized mandatory assessable criteria for a practice`,
      `03-specifications,README@core,Repository README,${specRel},Modular repository README presentation covering setup and navigation`,
      '',
    ].join('\r\n'),
    0o644,
  );
  writeFixture(
    path.join(specsDir, specRel),
    [
      '---',
      'title: "Repository README specification"',
      'description: "Defines repository README presentation rules."',
      'topics:',
      '  - "readme"',
      '  - "repository-presentation"',
      'use_when:',
      '  - "A repository needs a top-level README presentation."',
      'not_for:',
      '  - "Serving as a full user manual."',
      '---',
      '',
      '# Repository README specification',
      '',
    ].join('\n'),
    0o644,
  );
  writeFixture(
    path.join(specsDir, stdRel),
    [
      '---',
      'title: "Internal standard specification"',
      'description: "Defines internal assessable criteria standards."',
      'topics:',
      '  - "governance"',
      '  - "internal-standard"',
      'use_when:',
      '  - "Issuing binding criteria and assessment bases."',
      'not_for:',
      '  - "Providing nonbinding guidance."',
      '---',
      '',
      '# Internal standard specification',
      '',
    ].join('\n'),
    0o644,
  );
  if (opts.withCatalogJson) {
    writeFixture(path.join(specsDir, 'CATALOG.json'), '{"count":2}\n', 0o644);
  }
}

test('CLI version is 2.0.0 and --help succeeds', () => {
  assert.equal(VERSION, '2.0.0');
  const ver = runCli(['--version']);
  assert.equal(ver.code, 0);
  assert.equal(ver.stdout.trim(), '2.0.0');

  const help = runCli(['--help']);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /--check-markdown/);
  assert.match(help.stdout, /--find-spec/);
  assert.doesNotMatch(help.stdout, /doc-requests/);
});

test('--check-config validates 19 keys, rejects 5-byte settings, invalid review_cycle_months, bad override, world-write, and symlinks', (t) => {
  const tmp = makeTempDir(t);
  const {configDir} = setupCreatorLayout(tmp);

  const ok = runCli(['--check-config', '--config-dir', configDir]);
  assert.equal(ok.code, 0, ok.stderr);

  // List-formatted settings + fenced brand.ascii pass
  const listDir = path.join(tmp, 'list-cfg');
  fs.mkdirSync(listDir, {recursive: true, mode: 0o700});
  const listSettings = [
    '# List Settings',
    '',
    '### Brand (`brand.ascii`)',
    '',
    '```text',
    'LOGO',
    '```',
    '',
    '- **`organization`:** `Org`',
    '- **`brand.tagline`:** `Tag`',
    '- **`brand.website`:** `example.org`',
    '- **`developer.author`:** `Dev`',
    '- **`developer.license`:** `MIT`',
    '- **`developer.organization`:** `Org`',
    '- **`developer.role`:** `Developer`',
    '- **`document.classification`:** `Internal`',
    '- **`document.date_format`:** `YYYY-MM-DD`',
    '- **`document.id_prefix`:** `DOC`',
    '- **`document.review_cycle_months`:** `6`',
    '- **`document.timestamp_format`:** `RFC 3339`',
    '- **`host.alias`:** `host-01`',
    '- **`host.timezone`:** `UTC`',
    '- **`maintainer.actor`:** `actor`',
    '- **`maintainer.id`:** `DOC-001`',
    '- **`maintainer.name`:** `Maintainer`',
    '- **`maintainer.role`:** `Authority`',
    '',
  ].join('\n');
  writeFixture(path.join(listDir, 'settings.md'), listSettings);
  assert.equal(runCli(['--check-config', '--config-dir', listDir]).code, 0);

  // 5-byte settings.md MUST fail exit 1 (CRIT-03)
  const fiveByteDir = path.join(tmp, 'five-byte-cfg');
  writeFixture(path.join(fiveByteDir, 'settings.md'), 'hello');
  const fiveByteRes = runCli(['--check-config', '--config-dir', fiveByteDir]);
  assert.equal(fiveByteRes.code, 1);
  assert.match(fiveByteRes.stderr, /Missing required settings key/);

  // Missing single key (maintainer.role) MUST fail exit 1 (no silent fallback)
  const missingKeyDir = path.join(tmp, 'missing-key-cfg');
  const withoutRole = fs
    .readFileSync(SETTINGS_EXAMPLE, 'utf8')
    .replace(/^\| `maintainer\.role`.*$/m, '');
  writeFixture(path.join(missingKeyDir, 'settings.md'), withoutRole);
  const missingRes = runCli(['--check-config', '--config-dir', missingKeyDir]);
  assert.equal(missingRes.code, 1);
  assert.match(missingRes.stderr, /maintainer\.role/);

  // Non-positive review_cycle_months MUST fail exit 1
  const badCycleDir = path.join(tmp, 'bad-cycle-cfg');
  const zeroCycle = fs
    .readFileSync(SETTINGS_EXAMPLE, 'utf8')
    .replace('`12`', '`0`');
  writeFixture(path.join(badCycleDir, 'settings.md'), zeroCycle);
  const badCycleRes = runCli(['--check-config', '--config-dir', badCycleDir]);
  assert.equal(badCycleRes.code, 1);
  assert.match(badCycleRes.stderr, /review_cycle_months/);

  // Sparse valid workspace override passes; 5-byte workspace override fails exit 1
  const wsDir = path.join(tmp, 'ws');
  const wsOverride = path.join(wsDir, '.agents', 'doc-creator', 'config', 'settings.md');
  writeFixture(wsOverride, '# Override\n\n| Key | Value |\n| --- | --- |\n| `organization` | `Team` |\n');
  assert.equal(runCli(['--check-config', '--config-dir', configDir, '--workspace', wsDir]).code, 0);

  writeFixture(wsOverride, 'hello');
  assert.equal(runCli(['--check-config', '--config-dir', configDir, '--workspace', wsDir]).code, 1);

  // World-writable settings.md fails exit 2
  const wwDir = path.join(tmp, 'ww-cfg');
  writeFixture(path.join(wwDir, 'settings.md'), fs.readFileSync(SETTINGS_EXAMPLE, 'utf8'), 0o666);
  assert.equal(runCli(['--check-config', '--config-dir', wwDir]).code, 2);

  // Symlinked ancestor directory fails exit 2
  const symParent = path.join(tmp, 'sym-cfg');
  fs.symlinkSync(configDir, symParent);
  assert.equal(runCli(['--check-config', '--config-dir', symParent]).code, 2);
});

test('--resolve-specs enforces assertNoWorldWrite (0666 fails), fixes --specs-adapter base with --workspace, and runs without settings.md', (t) => {
  const tmp = makeTempDir(t);
  const {creatorDir, configDir, instrDir} = setupCreatorLayout(tmp, {withSettings: false});
  const specsDir = path.join(tmp, 'doc-specs');
  setupSpecsDir(specsDir, {withCatalogJson: true});
  writeFixture(path.join(instrDir, 'custom-lib-instruction.md'), '# Custom Adapter\n');
  const wsDir = path.join(tmp, 'workspace');
  fs.mkdirSync(wsDir, {recursive: true, mode: 0o700});

  // Works without settings.md and resolves relative --specs-adapter inside <doc-creator-root> even with --workspace
  const res = runCli([
    '--resolve-specs',
    '--config-dir',
    configDir,
    '--workspace',
    wsDir,
    '--specs-adapter',
    'instructions/custom-lib-instruction.md',
  ]);
  assert.equal(res.code, 0, res.stderr);
  const parsed = JSON.parse(res.stdout);
  assert.equal(parsed.root, specsDir);
  assert.equal(parsed.adapter, path.join(creatorDir, 'instructions', 'custom-lib-instruction.md'));
  assert.equal(parsed.catalog, path.join(specsDir, 'INDEX.csv'));

  // World-writable 0666 CATALOG.json MUST fail exit 2 (HIGH-11)
  fs.chmodSync(path.join(specsDir, 'CATALOG.json'), 0o666);
  const wwJson = runCli(['--resolve-specs', '--config-dir', configDir]);
  assert.equal(wwJson.code, 2);
  assert.match(wwJson.stderr, /world-writable/i);
  fs.chmodSync(path.join(specsDir, 'CATALOG.json'), 0o644);

  // World-writable 0666 INDEX.csv MUST fail exit 2 (HIGH-11)
  fs.chmodSync(path.join(specsDir, 'INDEX.csv'), 0o666);
  const wwCsv = runCli(['--resolve-specs', '--config-dir', configDir]);
  assert.equal(wwCsv.code, 2);
  assert.match(wwCsv.stderr, /world-writable/i);
  fs.chmodSync(path.join(specsDir, 'INDEX.csv'), 0o644);
});

test('--find-spec resolves Tier-2 metadata without CATALOG.json and without settings.md', (t) => {
  const tmp = makeTempDir(t);
  const {configDir} = setupCreatorLayout(tmp, {withSettings: false});
  const specsDir = path.join(tmp, 'doc-specs');
  setupSpecsDir(specsDir, {withCatalogJson: false});
  assert.equal(fs.existsSync(path.join(specsDir, 'CATALOG.json')), false);

  const byId = runCli(['--find-spec', '--config-dir', configDir, '--id', 'README@core']);
  assert.equal(byId.code, 0, byId.stderr);
  const parsedId = JSON.parse(byId.stdout);
  assert.equal(parsedId.matched, 1);
  assert.equal(parsedId.results[0].type, 'README@core');
  assert.deepEqual(parsedId.results[0].topics, ['readme', 'repository-presentation']);
  assert.equal(parsedId.results[0].use_when.length, 1);
  assert.equal(parsedId.results[0].not_for.length, 1);

  const byQuery = runCli(['--find-spec', '--config-dir', configDir, '--query', 'assessable criteria']);
  assert.equal(byQuery.code, 0, byQuery.stderr);
  const parsedQuery = JSON.parse(byQuery.stdout);
  assert.equal(parsedQuery.matched, 1);
  assert.equal(parsedQuery.results[0].type, 'STANDARD@core');

  const noMatch = runCli(['--find-spec', '--config-dir', configDir, '--query', 'nonexistentxyz']);
  assert.equal(noMatch.code, 0);
  assert.equal(JSON.parse(noMatch.stdout).matched, 0);
});

test('isOperationalDatasetRoot distinguishes operational INDEX.csv from doc-specs INDEX.csv', (t) => {
  const tmp = makeTempDir(t);
  const specsDir = path.join(tmp, 'doc-specs');
  setupSpecsDir(specsDir);
  assert.equal(isOperationalDatasetRoot(specsDir), false);

  const opsDir = path.join(tmp, 'custom-dataset');
  writeFixture(path.join(opsDir, 'INDEX.csv'), 'domain,title,path,summary\r\n');
  assert.equal(isOperationalDatasetRoot(opsDir), true);
});

test('--check-doc works without settings.md, enforces foreign rule-IDs, fenced ../, MD009.code_blocks:false, MD024 siblings_only, and policy security', (t) => {
  const tmp = makeTempDir(t);
  const {configDir} = setupCreatorLayout(tmp, {withSettings: false});
  const datasetDir = path.join(tmp, 'dataset');
  writeFixture(path.join(datasetDir, 'INDEX.csv'), 'domain,title,path,summary\r\n');

  // Valid doc with trailing spaces inside code fence and non-sibling duplicate H3 passes
  const validPath = path.join(datasetDir, 'core', 'alpha-standard.md');
  const validContent = buildValidDoc({
    title: 'Alpha operational standard',
    body: [
      '## Section one',
      '',
      '### Overview',
      '',
      '| Criterion ID | Requirement |',
      '| --- | --- |',
      '| `ALP-001` | Authors MUST keep alpha criteria self-contained. |',
      '',
      '```text',
      'trailing spaces inside code block allowed   ',
      '```',
      '',
      '## Section two',
      '',
      '### Overview',
      '',
      'References local criterion `ALP-001` cleanly.',
    ].join('\n'),
  });
  writeFixture(validPath, validContent);
  const passRes = runCli([
    '--check-doc',
    validPath,
    '--root',
    datasetDir,
    '--dataset-mode',
    '--config-dir',
    configDir,
  ]);
  assert.equal(passRes.code, 0, passRes.stderr);
  assert.match(passRes.stdout, /markdownlint: pass/);

  // Foreign rule-ID prefix in body MUST fail exit 1 in --dataset-mode
  const foreignPath = path.join(datasetDir, 'core', 'beta-standard.md');
  const foreignContent = buildValidDoc({
    title: 'Beta operational standard',
    body: [
      '## Criteria',
      '',
      '| Criterion ID | Requirement |',
      '| --- | --- |',
      '| `BET-001` | Authors MUST satisfy foreign rule `ALP-001` and `TS1-001`. |',
    ].join('\n'),
  });
  writeFixture(foreignPath, foreignContent);
  const foreignRes = runCli([
    '--check-doc',
    foreignPath,
    '--root',
    datasetDir,
    '--dataset-mode',
    '--config-dir',
    configDir,
  ]);
  assert.equal(foreignRes.code, 1);
  assert.match(foreignRes.stderr, /Foreign rule-ID prefix "ALP-001"/);
  assert.match(foreignRes.stderr, /Foreign rule-ID prefix "TS1-001"/);

  // Fenced ../ in --dataset-mode MUST fail exit 1
  const dotDotPath = path.join(datasetDir, 'core', 'gamma-standard.md');
  writeFixture(
    dotDotPath,
    buildValidDoc({
      title: 'Gamma operational standard',
      body: '## Example\n\n```bash\ncat ../secret.txt\n```',
    }),
  );
  const dotDotRes = runCli([
    '--check-doc',
    dotDotPath,
    '--root',
    datasetDir,
    '--dataset-mode',
    '--config-dir',
    configDir,
  ]);
  assert.equal(dotDotRes.code, 1);
  assert.match(dotDotRes.stderr, /Path traversal "\.\.\/"/);

  // Sibling reference detected even without --root (auto-inferred)
  const siblingRefPath = path.join(datasetDir, 'core', 'delta-standard.md');
  writeFixture(
    siblingRefPath,
    buildValidDoc({
      title: 'Delta operational standard',
      body: '## Scope\n\nDo not cite alpha-standard.md here.',
    }),
  );
  const autoRootRes = runCli([
    '--check-doc',
    siblingRefPath,
    '--dataset-mode',
    '--config-dir',
    configDir,
  ]);
  assert.equal(autoRootRes.code, 1);
  assert.match(autoRootRes.stderr, /Reference to sibling operational document/);

  // World-writable --markdownlint-config MUST fail exit 2
  const wwPolicy = path.join(tmp, 'ww-policy.jsonc');
  writeFixture(wwPolicy, fs.readFileSync(POLICY_DEFAULT, 'utf8'), 0o666);
  assert.equal(
    runCli(['--check-doc', validPath, '--markdownlint-config', wwPolicy]).code,
    2,
  );

  // Symlinked --workspace MUST fail exit 2 even when --markdownlint-config is passed
  const realWs = path.join(tmp, 'real-ws');
  fs.mkdirSync(realWs, {recursive: true, mode: 0o700});
  const symWs = path.join(tmp, 'sym-ws');
  fs.symlinkSync(realWs, symWs);
  assert.equal(
    runCli([
      '--check-doc',
      validPath,
      '--workspace',
      symWs,
      '--markdownlint-config',
      POLICY_DEFAULT,
    ]).code,
    2,
  );
});

test('--check-markdown validates default and readme profiles, rejects directives/bad HTML/tabs/frontmatter whitespace', (t) => {
  const tmp = makeTempDir(t);
  const {configDir} = setupCreatorLayout(tmp, {withSettings: false});

  const readmePath = path.join(tmp, 'README.md');
  const validReadme = [
    '# Sample Project',
    '',
    '```text',
    'ASCII banner with trailing spaces   ',
    '<!-- markdownlint-disable MD033 -->',
    '```',
    '',
    '> [!NOTE]',
    '> Supported GFM callout alert.',
    '',
    'Paragraph separating alerts cleanly.',
    '',
    '> [!WARNING]',
    '> Second supported alert.',
    '',
    '<details>',
    '<summary>Expandable block</summary>',
    '',
    'Inside details.',
    '',
    '</details>',
    '',
    '<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="dark.svg"><img src="light.svg" alt="Logo" width="120"></picture></p>',
    '',
  ].join('\n');
  writeFixture(readmePath, validReadme);

  const readmeOk = runCli([
    '--check-markdown',
    '--profile',
    'readme',
    '--config-dir',
    configDir,
    readmePath,
  ]);
  assert.equal(readmeOk.code, 0, readmeOk.stderr);

  // Default profile rejects <details> and [!NOTE]
  const defaultFail = runCli(['--check-markdown', '--config-dir', configDir, readmePath]);
  assert.equal(defaultFail.code, 1);

  // Readme profile rejects <script>
  const xssReadme = path.join(tmp, 'BAD-README.md');
  writeFixture(xssReadme, '# Bad\n\n<script>alert(1)</script>\n');
  assert.equal(
    runCli(['--check-markdown', '--profile', 'readme', '--config-dir', configDir, xssReadme]).code,
    1,
  );

  // Inline markdownlint directive outside code blocks fails exit 1
  const dirFile = path.join(tmp, 'directive.md');
  writeFixture(dirFile, '# Title\n\n<!-- markdownlint-disable MD013 -->\n\nBody.\n');
  const dirRes = runCli(['--check-markdown', '--config-dir', configDir, dirFile]);
  assert.equal(dirRes.code, 1);
  assert.match(dirRes.stderr, /Inline markdownlint directive/);

  // Trailing whitespace in YAML frontmatter fails exit 1
  const fmFile = path.join(tmp, 'fm-trailing.md');
  writeFixture(fmFile, '---\ntitle: "Test" \n---\n\n# Test\n');
  const fmRes = runCli(['--check-markdown', '--config-dir', configDir, fmFile]);
  assert.equal(fmRes.code, 1);
  assert.match(fmRes.stderr, /Trailing whitespace in YAML frontmatter/);

  // Tab inside code fence fails exit 1
  const tabFile = path.join(tmp, 'tab.md');
  writeFixture(tabFile, '# Title\n\n```text\n\tindented\n```\n');
  assert.equal(runCli(['--check-markdown', '--config-dir', configDir, tabFile]).code, 1);
});

test('--check-agents and --check-map enforce EOF fence, */+ bullets, HTML, duplicate headings, hub-only 24KB cap, and Dispatch paths', (t) => {
  const tmp = makeTempDir(t);
  const datasetDir = path.join(tmp, 'ops');
  const docPath = path.join(datasetDir, 'core', 'alpha-standard.md');
  writeFixture(docPath, buildValidDoc({title: 'Alpha operational standard'}));
  assert.equal(runCli(['--write-index', '--root', datasetDir]).code, 0);

  // Non-hub AGENTS.md > 24,000 bytes MUST pass --check-agents
  const bigNonHub = path.join(tmp, 'NON-HUB-AGENTS.md');
  const filler = `- **Rule:** ${'x'.repeat(24200)}`;
  writeFixture(
    bigNonHub,
    [
      '# Project Agents',
      '',
      'Grants zero implicit authority.',
      '',
      '## Rules',
      '',
      filler,
      '',
    ].join('\n'),
  );
  const bigRes = runCli(['--check-agents', bigNonHub]);
  assert.equal(bigRes.code, 0, bigRes.stderr);

  // Unclosed EOF fence fails --check-agents
  const unclosedFence = path.join(tmp, 'UNCLOSED-AGENTS.md');
  writeFixture(
    unclosedFence,
    '# Hub\n\nGrants zero implicit authority.\n\n```text\nunclosed\n',
  );
  const unclosedRes = runCli(['--check-agents', unclosedFence]);
  assert.equal(unclosedRes.code, 1);
  assert.match(unclosedRes.stderr, /Unclosed fenced code block/);

  // * bullet fails --check-agents
  const starBullet = path.join(tmp, 'STAR-AGENTS.md');
  writeFixture(
    starBullet,
    '# Hub\n\nGrants zero implicit authority.\n\n## Rules\n\n* **Bad:** bullet\n',
  );
  const starRes = runCli(['--check-agents', starBullet]);
  assert.equal(starRes.code, 1);
  assert.match(starRes.stderr, /unordered list marker "\*"/);

  // Raw HTML and duplicate sibling heading fail --check-agents
  const htmlAgents = path.join(tmp, 'HTML-AGENTS.md');
  writeFixture(
    htmlAgents,
    '# Hub\n\nGrants zero implicit authority.\n\n## Section\n\n<div>bad</div>\n\n## Section\n\nMore text.\n',
  );
  const htmlRes = runCli(['--check-agents', htmlAgents]);
  assert.equal(htmlRes.code, 1);
  assert.match(htmlRes.stderr, /raw HTML is prohibited/);
  assert.match(htmlRes.stderr, /duplicate sibling heading/);

  // Valid mapped hub + valid Dispatch passes --check-map; broken Dispatch fails exit 1
  const hubPath = path.join(tmp, 'HUB-AGENTS.md');
  const baseHub = [
    '# Host Hub',
    '',
    'Grants zero implicit authority.',
    '',
    '## Hub Composition Dispatch',
    '',
    '| Task | Paths |',
    '| --- | --- |',
    '| Core | `core/alpha-standard.md` |',
    '',
    '## Passive Compressed Dataset Map',
    '',
    DATASET_MAP_BEGIN,
    '',
    '```text',
    '```',
    '',
    DATASET_MAP_END,
    '',
  ].join('\n');
  writeFixture(hubPath, baseHub);
  assert.equal(runCli(['--write-map', hubPath, '--root', datasetDir]).code, 0);
  assert.equal(runCli(['--check-map', hubPath, '--root', datasetDir]).code, 0);

  // Break Dispatch path -> MUST fail exit 1
  const brokenHub = fs
    .readFileSync(hubPath, 'utf8')
    .replace('`core/alpha-standard.md`', '`core/{alpha-standard,missing-guide}.md`');
  writeFixture(hubPath, brokenHub);
  const brokenMapRes = runCli(['--check-map', hubPath, '--root', datasetDir]);
  assert.equal(brokenMapRes.code, 1);
  assert.match(brokenMapRes.stderr, /core\/missing-guide\.md/);
});

test('--check-index / --write-index support .git-less exports, Git worktrees, and reject .MD and stray non-md files', (t) => {
  const tmp = makeTempDir(t);

  // .git-less export with root README.md and CONTRIBUTING.md passes
  const exportDir = path.join(tmp, 'export-ops');
  writeFixture(path.join(exportDir, 'README.md'), '# Export\n');
  writeFixture(path.join(exportDir, 'CONTRIBUTING.md'), '# Contributing\n');
  writeFixture(path.join(exportDir, 'core', 'alpha-standard.md'), buildValidDoc());
  assert.equal(runCli(['--write-index', '--root', exportDir]).code, 0);
  assert.equal(runCli(['--check-index', '--root', exportDir]).code, 0);

  // Git worktree (.git as regular file) passes
  writeFixture(path.join(exportDir, '.git'), 'gitdir: /tmp/nonexistent\n');
  assert.equal(runCli(['--check-index', '--root', exportDir]).code, 0);

  // Uppercase .MD file MUST fail exit 1
  writeFixture(path.join(exportDir, 'core', 'UPPER-CASE.MD'), buildValidDoc());
  const upperRes = runCli(['--check-index', '--root', exportDir]);
  assert.equal(upperRes.code, 1);
  assert.match(upperRes.stderr, /UPPER-CASE\.MD/);
  fs.rmSync(path.join(exportDir, 'core', 'UPPER-CASE.MD'));

  // Stray non-Markdown file at depth >= 1 MUST fail exit 1
  writeFixture(path.join(exportDir, 'core', 'stray.txt'), 'stray\n');
  const strayRes = runCli(['--check-index', '--root', exportDir]);
  assert.equal(strayRes.code, 1);
  assert.match(strayRes.stderr, /Unexpected non-Markdown file/);
});

test('--write-doc supports 0600, portable fallback, DECISION-REGISTRY@core 0640, and locks 0640 expiry to base reviewCycleMonths', (t) => {
  const tmp = makeTempDir(t);
  const {configDir} = setupCreatorLayout(tmp);
  const repoDir = path.join(tmp, 'repo');
  fs.mkdirSync(repoDir, {recursive: true, mode: 0o700});

  const git = (args) => {
    const r = spawnSync('git', args, {cwd: repoDir, encoding: 'utf8'});
    assert.equal(r.status, 0, r.stderr);
  };
  git(['init', '-b', 'main']);
  git(['config', 'user.email', 'test@example.org']);
  git(['config', 'user.name', 'Test User']);

  const today = new Date().toISOString().slice(0, 10);
  const validExpDate = new Date(Date.now() + 60 * 86400 * 1000).toISOString().slice(0, 10);
  const excessExpDate = new Date(Date.now() + 500 * 86400 * 1000).toISOString().slice(0, 10);

  // Commit DECISION-REGISTRY@core record allowing 0640 on out/shared-note.md (within 12 months)
  // and DEVIATION-WAIVER-REQUEST@core attempting 500 days (> base 12 months)
  const regPath = path.join(repoDir, 'decision-registry.md');
  writeFixture(
    regPath,
    [
      '# Governance Registry',
      '',
      '**Specification ID:** `DECISION-REGISTRY@core`.',
      '',
      '```doc-creator-exception',
      'criterion: "CPS-003"',
      'status: "approved"',
      'approver: "Documentation Authority"',
      'mode: "0640"',
      'destination: "out/shared-note.md"',
      'rationale: "Shared group review"',
      'controls: "Private group membership"',
      `approved_on: "${today}"`,
      `expires_on: "${validExpDate}"`,
      '```',
      '',
    ].join('\n'),
  );
  const waiverPath = path.join(repoDir, 'waiver-request.md');
  writeFixture(
    waiverPath,
    [
      '# Waiver Request',
      '',
      '**Specification ID:** `DEVIATION-WAIVER-REQUEST@core`.',
      '',
      '```doc-creator-exception',
      'criterion: "CPS-003"',
      'status: "approved"',
      'approver: "Documentation Authority"',
      'mode: "0640"',
      'destination: "out/excess-note.md"',
      'rationale: "Attempt extended review window"',
      'controls: "Private group membership"',
      `approved_on: "${today}"`,
      `expires_on: "${excessExpDate}"`,
      '```',
      '',
    ].join('\n'),
  );
  git(['add', '--', 'decision-registry.md', 'waiver-request.md']);
  git(['commit', '-m', 'docs: record CPS-003 mode exceptions']);

  // Workspace override tries to extend review_cycle_months from 12 to 36
  writeFixture(
    path.join(repoDir, '.agents', 'doc-creator', 'config', 'settings.md'),
    '# Override\n\n| Key | Value |\n| --- | --- |\n| `document.review_cycle_months` | `36` |\n',
  );

  // 0640 within base 12-month cycle succeeds via DECISION-REGISTRY@core
  const ok0640 = execCli(
    [
      '--write-doc',
      'out/shared-note.md',
      '--config-dir',
      configDir,
      '--workspace',
      repoDir,
      '--mode',
      '0640',
      '--exception',
      'decision-registry.md',
    ],
    {input: '# Shared\n'},
  );
  assert.equal(ok0640.code, 0, ok0640.stderr);
  assert.equal(fs.statSync(path.join(repoDir, 'out', 'shared-note.md')).mode & 0o777, 0o640);

  // 0640 exceeding base 12-month cycle MUST fail exit 2 despite workspace override setting 36 months!
  const blocked0640 = execCli(
    [
      '--write-doc',
      'out/excess-note.md',
      '--config-dir',
      configDir,
      '--workspace',
      repoDir,
      '--mode',
      '0640',
      '--exception',
      'waiver-request.md',
    ],
    {input: '# Excess\n'},
  );
  assert.equal(blocked0640.code, 2);
  assert.match(blocked0640.stderr, /base review period/);

  // Portable fallback write (forcePortable: true) creates 0600 file and revises cleanly
  const portableOut = path.join(tmp, 'portable-root');
  fs.mkdirSync(portableOut, {recursive: true, mode: 0o700});
  const loaded = new ControlPanel({configDir}).load();
  const runner = new CliRunner();
  writeDocument(
    runner.parseArgs(['--write-doc', 'nested/portable-doc.md', '--root', portableOut, '--config-dir', configDir]),
    loaded,
    {forcePortable: true, inputBuffer: Buffer.from('# Portable v1\n', 'utf8')},
  );
  const portableFile = path.join(portableOut, 'nested', 'portable-doc.md');
  assert.equal(fs.statSync(portableFile).mode & 0o777, 0o600);
  assert.equal(fs.readFileSync(portableFile, 'utf8'), '# Portable v1\n');
  writeDocument(
    runner.parseArgs(['--write-doc', 'nested/portable-doc.md', '--root', portableOut, '--config-dir', configDir, '--revise']),
    loaded,
    {forcePortable: true, inputBuffer: Buffer.from('# Portable v2\n', 'utf8')},
  );
  assert.equal(fs.readFileSync(portableFile, 'utf8'), '# Portable v2\n');

  // Subdirectory workspace + DEVIATION-WAIVER-REQUEST@core within base 12-month cycle succeeds
  const subWs = path.join(repoDir, 'packages', 'sub');
  const subWaiver = path.join(subWs, 'deviation-waiver-request.md');
  writeFixture(
    subWaiver,
    [
      '# Deviation Waiver',
      '',
      '**Specification ID:** `DEVIATION-WAIVER-REQUEST@core`.',
      '',
      '```doc-creator-exception',
      'criterion: "CPS-003"',
      'status: "approved"',
      'approver: "Documentation Authority"',
      'mode: "0640"',
      'destination: "shared-sub.md"',
      'rationale: "Subpackage shared review"',
      'controls: "Private group membership"',
      `approved_on: "${today}"`,
      `expires_on: "${validExpDate}"`,
      '```',
      '',
    ].join('\n'),
  );
  git(['add', '--', 'packages/sub/deviation-waiver-request.md']);
  git(['commit', '-m', 'docs: add subpackage CPS-003 waiver']);
  const sub0640 = execCli(
    [
      '--write-doc',
      'shared-sub.md',
      '--config-dir',
      configDir,
      '--workspace',
      subWs,
      '--mode',
      '0640',
      '--exception',
      'deviation-waiver-request.md',
    ],
    {input: '# Subpackage Shared\n'},
  );
  assert.equal(sub0640.code, 0, sub0640.stderr);
  assert.equal(fs.statSync(path.join(subWs, 'shared-sub.md')).mode & 0o777, 0o640);
});
