# Changelog

Notable changes to this package are recorded here, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). One semantic version governs the entire package.

## Unreleased

Version `2.1.0` adds a read-only dataset check to the [CLI](scripts/doc-creator.node.mjs).

### Added

- [`--check-coherence`](README.md#dataset-coherence) detects conflicting declarations, duplicate titles and opening summaries, and topic overlaps without explicit exclusions. It supports a peer dataset, optional hub verification, primary domain and path policies, and deterministic JSON diagnostics with source locations.
- [Regression tests](scripts/doc-creator.test.mjs) cover declaration scope, peer boundaries, threshold equality, map drift, invalid arguments and unsafe input trees.

## 2.0.0

Released 2026-12-16. Hardens the Layer 1 control plane and validator, unifies Markdown L1 ownership inside `doc-creator/`, migrates declarative settings to `config/settings.md`, and retires legacy staging-inbox defaults.

### Added

- Tracked Layer 1 Markdown L1 policies `config/markdownlint.jsonc` (`MD009.code_blocks: false`, `MD010.code_blocks: true`) and `config/markdownlint-readme.jsonc` (bounded native `README@core` HTML subset `<details>`, `<summary>`, `<picture>`, `<source>`, `<img>`, `<p>`, `<div>` and GFM callout alerts `!note`, `!tip`, `!important`, `!warning`, `!caution`) plus tracked neutral SPDX license templates under `config/licenses/` (`MIT`).
- `--check-markdown <file...> [--profile <default|readme>]`: General and native Markdown verifier enforcing UTF-8/LF/tab/BOM/NUL/CR/size hygiene, single final LF, frontmatter trailing-whitespace checks, unclosed fence checks, inline `markdownlint-*` directive detection outside code blocks, and fail-closed `markdownlint-cli2` stdin verification.
- `--find-spec [--id <spec-id>] [--family <family>] [--query <text>] [--limit <n>]`: Compact Tier-2 specification discovery querying Tier-1 `INDEX.csv` and reading only shortlisted `.spec.md` frontmatter blocks without loading derived `CATALOG.json`.
- `--check-agents <agents-file...>`, `--check-map <agents-file> --root <dataset-root>`, and `--write-map <agents-file> --root <dataset-root>`: Native `AGENTS.md` validation, Passive Compressed Dataset Map synthesis/parity verification, and fail-closed `Hub Composition Dispatch` path validation against `<dataset-root>/INDEX.csv`.
- `--operational-root <dir>` option on `--check-doc` plus automatic parent-directory dataset root inference when `--dataset-mode` is passed without `--root`.
- `scripts/doc-creator.test.mjs`: Zero-dependency `node:test` positive and negative regression test suite covering all CLI modes, security invariants, and fail-closed boundaries.
- Layer-2 operational override precedence clause in `instructions/creator-doc-specs-instruction.md` and `## Contents` TOCs across all four `instructions/*.md` files.

### Changed

- Replaced `config/settings.example.yaml` / `config/settings.yaml` with declarative Markdown `config/settings.example.md` / Git-ignored `config/settings.md` read directly by agents (`Task > Workspace override > Host settings`).
- Hardened `--check-config` to enforce all `19` required keys in primary `settings.md` with zero silent fallbacks, require positive safe integer `document.review_cycle_months`, validate sparse workspace overrides (`>= 1` valid key from the closed 19-key schema), and reject literal tabs.
- Locked `--write-doc --mode 0640` exception verification strictly to base host `maintainer.role` and `baseReviewCycleMonths`, expanded accepted committed record types to include `DECISION-REGISTRY@core` and `DEVIATION-WAIVER-REQUEST@core`, supported contained subdirectory workspaces inside Git repositories, and added a portable non-symlink directory-traversal write fallback when Linux `/proc/self/fd` is unavailable.
- Enforced full-ancestor symlink absence and `assertNoWorldWrite` (`mode & 0o002 === 0`) across `--resolve-specs` (`root`, `adapter`, `catalog`, and optional `CATALOG.json`), `--find-spec`, `verifyMarkdownlintPolicy`, `--check-index`, and `--check-map`.
- Decoupled `--check-doc`, `--check-markdown`, `--resolve-specs`, and `--find-spec` from Git-ignored `config/settings.md`, always validating `--config-dir` and `--workspace` when supplied; fixed relative `--specs-adapter` resolution to bind strictly inside `<doc-creator-root>`.
- Replaced hardcoded repository names in `isOperationalDatasetRoot` with header-based detection (`domain,title,path,summary` in `INDEX.csv`) so specification catalogs (`family,type,title,path,summary`) are never misclassified.
- Hardened `--check-doc --dataset-mode` with body foreign rule-ID prefix detection, fenced `../` traversal rejection, and `MD024` `siblings_only` heading parity; relaxed standalone filename grammar to `2`–`4` lowercase `kebab-case` tokens.
- Hardened `--check-agents` with EOF unclosed-fence checks, `*`/`+` unordered bullet rejection, raw HTML rejection, sibling duplicate-heading checks, zero tabs inside code blocks, `MD009.code_blocks: false` parity, and `24,000`-byte ceiling scoped strictly to mapped hubs.
- Fixed `CatalogManager.walkDirectory` to support Git worktrees (`.git` regular file), `.git`-less exports with root meta files (`README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE.md`), uppercase `.MD` rejection, and stray non-Markdown file rejection at depth `>= 1`.
- Aligned `CPS-010` and Layer 1 authoring instructions to project declared `brand.*` keys automatically on first-party repository-root `README.md` (`README@core` native projection) absent explicit opt-out while keeping `brand.*` opt-in elsewhere.
- Bumped `VERSION` in `scripts/doc-creator.node.mjs` to `2.0.0`.

### Removed

- Removed retired `--settings-get` mode, dead `StrictYamlParser` `controlPanel` YAML-settings branches, unused `overrideDocCreatorRoot`, and hardcoded `doc-requests/` staging-inbox defaults across CLI and instructions.

## 1.0.0

Released 2026-11-26. Initial standalone release of the Layer 1 `doc-creator` document generator package.

### Added

- `scripts/doc-creator.node.mjs` (`1.0.0`): Zero-dependency Node.js ESM CLI providing `--help`, `--version`, `--check-config`, `--settings-get`, `--resolve-specs`, `--check-doc`, `--write-doc`, `--check-index`, and `--write-index` with fail-closed validation, symlink rejection, containment checks, atomic writes, `CPS-003` exception verification for `0640` outputs, and optional fail-closed `markdownlint-cli2` integration.
- `config/settings.example.yaml`: Neutral strict YAML 1.2 Layer 1 Control Panel configuration template separating documentary defaults and opt-in `brand.*` settings from untracked local `config/settings.yaml` and sparse workspace overrides.
- `instructions/creator-document-authoring-procedure.md`: Specification-agnostic document authoring standard operating procedure (`SOP@core`) and universal GFM hygiene contract.
- `instructions/creator-doc-specs-instruction.md`: Default `doc-specs` catalog adapter work instruction (`WORK-INSTRUCTION@core`) covering progressive discovery, `FM-01`/`FM-02` frontmatter rules, native-surface exclusions (`README.md`, `CHANGELOG.md`, `SKILL.md`, `LICENSE.md`), and operational staging classification.
- `instructions/creator-control-panel-standard.md`: Binding Control Panel configuration standard (`STANDARD@core`) governing closed schema keys, restrictive permissions (`0700`/`0600`), sparse workspace override precedence, and fail-closed path and validator resolution.
- `instructions/creator-architecture-description.md`: Two-layer documentation system architecture description (`ARCHITECTURE-DESCRIPTION@core`) defining package isolation, dynamic specification adapter indirection, and the generic operational staging taxonomy contract.
- Public repository documentation and configuration hygiene files: `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE`, `.gitignore`, `.editorconfig`, and `.gitattributes`.
