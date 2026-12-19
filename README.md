# SYSETUP document creator

```console
   ____             __
  / __/_ _____ ___ / /___ _____ _/|
 _\ \/ // (_-</ -_) __/ // / _ > _<
/___/\_, /___/\__/\__/\_,_/ .__//
    /___/                /_/
> Systems development company.
```

[sysetup.com](https://sysetup.com/) · [Configuration template](config/settings.example.md) · [Authoring procedure](instructions/creator-document-authoring-procedure.md) · [Changelog](CHANGELOG.md)

## Overview

`doc-creator` (version [2.1.0](CHANGELOG.md#unreleased)) is a standalone, portable Layer 1 document generator package for authoring, validating, writing, and indexing specification-governed and general GitHub Flavored Markdown (GFM) documentation.

The package pairs a zero-dependency Node.js ESM CLI ([scripts/doc-creator.node.mjs](scripts/doc-creator.node.mjs)) using `node:*` built-in modules only with four governing instruction documents under `instructions/`, a neutral declarative Markdown settings template ([config/settings.example.md](config/settings.example.md)), tracked Markdown L1 policies ([config/markdownlint.jsonc](config/markdownlint.jsonc) and [config/markdownlint-readme.jsonc](config/markdownlint-readme.jsonc)), neutral SPDX license templates under `config/licenses/`, and a native `node:test` regression suite ([scripts/doc-creator.test.mjs](scripts/doc-creator.test.mjs)).

`doc-creator` is the sole Layer 1 owner of universal Markdown L1 syntax and linting while keeping document authoring mechanics decoupled from concrete specification collections and organization-specific operational datasets.

## Architecture

The package implements the two-layer architecture specified in [instructions/creator-architecture-description.md](instructions/creator-architecture-description.md):

- **Layer 1 (Document Generator):** Lives inside `doc-creator/` and owns the specification-agnostic authoring SOP, specification-catalog adapter contract, declarative settings standard, tracked Markdown L1 lint policies (`config/markdownlint.jsonc` and `config/markdownlint-readme.jsonc`), neutral SPDX license templates (`config/licenses/`), and CLI verification and atomic-write tooling.
- **Layer 2 (External sibling resources):** Consists of the sibling read-only specification library (`../doc-specs`) and optional Git-native operational datasets (such as `../doc-operations/` indexed by 4-column `INDEX.csv`), overridable via CLI flags.
- **Declarative settings (`config/settings.md`):** Documentary defaults, developer attribution (`developer.*`), and branding constants (`brand.*`) live in Git-ignored `config/settings.md` (instantiated from `config/settings.example.md`) and are read directly by agents without query scripts or template renderers.
- **Override precedence:** Effective defaults resolve in strict order `Task > Workspace override > Host settings`, where an optional sparse workspace override lives at `<workspace>/.agents/doc-creator/config/settings.md` (while `--write-doc --mode 0640` expiry bounds remain locked strictly to base host settings).

## Repository layout

| Directory or file | Purpose |
| --- | --- |
| `config/settings.example.md` | Neutral 19-key declarative Markdown settings template. Copy to Git-ignored `config/settings.md` for local configuration. |
| `config/markdownlint.jsonc` | Tracked universal Markdown L1 policy (`MD009.code_blocks: false`, `MD010.code_blocks: true`, `noInlineConfig: true`, `fix: false`). |
| `config/markdownlint-readme.jsonc` | Tracked native `README@core` lint policy allowing bounded safe Git-host HTML (`details`, `summary`, `picture`, `source`, `img`, `p`, `div`) and GFM alerts. |
| `config/licenses/` | Tracked neutral SPDX license templates (for example `MIT`). |
| `instructions/creator-document-authoring-procedure.md` | Specification-agnostic authoring standard operating procedure (`SOP@core`) and universal Markdown L1 rules. |
| `instructions/creator-doc-specs-instruction.md` | Default `doc-specs` catalog adapter work instruction (`WORK-INSTRUCTION@core`) covering `--find-spec`, Layer-2 override precedence, projections, and dataset placement. |
| `instructions/creator-control-panel-standard.md` | Binding standard (`STANDARD@core`) governing the 19-key declarative settings contract, non-world-writable permissions, workspace overrides, and `CPS-003` exceptions. |
| `instructions/creator-architecture-description.md` | System architecture description (`ARCHITECTURE-DESCRIPTION@core`) covering layer boundaries, authoring control flow, and the generic operational dataset taxonomy contract. |
| `scripts/doc-creator.node.mjs` | Zero-dependency Node.js ESM CLI (`2.1.0`) for settings validation, spec resolution and search, document/Markdown/agent checks, atomic writes, RFC 4180 `INDEX.csv` indexing, operational dataset coherence, and Passive Compressed Dataset Map + Dispatch verification. |
| `scripts/doc-creator.test.mjs` | Native `node:test` positive and negative regression test suite. |
| `CHANGELOG.md` | Version history following Keep a Changelog `1.1.0`. |
| `CONTRIBUTING.md` | Engineering standards, repository hygiene rules, and pre-submission checks. |
| `SECURITY.md` | Vulnerability reporting route and enforced security invariants. |
| `LICENSE` | MIT License governing use of the package. |

## Quickstart

1. If `config/settings.md` is absent, copy the neutral template to create the Git-ignored local file.

    ```bash
    cp config/settings.example.md config/settings.md
    ```

1. Edit `config/settings.md` directly to declare all 19 keys (organization, maintainer, developer attribution, documentary defaults, host metadata, and brand marks).
1. Verify the CLI version, validate settings, and run the regression test suite:

    ```bash
    node scripts/doc-creator.node.mjs --version
    node scripts/doc-creator.node.mjs --check-config
    node --test scripts/doc-creator.test.mjs
    ```

1. Once a sibling specification collection exists (for example `../doc-specs`), confirm specification resolution and compact Tier-2 search without loading `CATALOG.json`:

    ```bash
    node scripts/doc-creator.node.mjs --resolve-specs
    node scripts/doc-creator.node.mjs --find-spec --id README@core
    ```

## Sibling directory conventions

`doc-creator` never hardcodes machine-local home paths inside scripts or instructions. Default sibling conventions resolve relative to `<doc-creator-root>` and can be overridden via CLI flags:

| Capability | Default convention | CLI override | Role |
| --- | --- | --- | --- |
| Specification root | `../doc-specs` | `--specs-root <dir>` | Read-only specification collection directory. |
| Specification adapter | `instructions/creator-doc-specs-instruction.md` | `--specs-adapter <file>` | Adapter instruction contained inside `<doc-creator-root>`. |
| Specification catalog | `INDEX.csv` | `--specs-catalog <relpath>` | Tier-1 discovery catalog strictly inside the specification root. |
| Default Markdown policy | `config/markdownlint.jsonc` | `--markdownlint-config <path>` | Tracked `markdownlint-cli2` policy enforced fail-closed. |
| Native `README` policy | `config/markdownlint-readme.jsonc` | `--check-markdown --profile readme` | Tracked native `README@core` policy for bounded HTML and GFM alerts. |

## CLI reference

Run `node scripts/doc-creator.node.mjs --help` for live command syntax.

| Command | Summary |
| --- | --- |
| `--help`, `-h` | Print CLI usage, option details, and exit codes. |
| `--version`, `-V` | Print the package version (`2.1.0`). |
| `--check-config [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]` | Validate all 19 required keys and positive-integer `document.review_cycle_months` in `config/settings.md`, non-world-writable permissions (`mode & 0o002 === 0`), full-ancestor symlink absence, sparse workspace overrides, `config/licenses/`, and tracked `markdownlint*.jsonc` prerequisites. |
| `--resolve-specs [--config-dir <dir>] [--workspace <dir>] [--specs-root <dir>] [--specs-adapter <file>] [--specs-catalog <relpath>]` | Resolve and verify non-symlink, non-world-writable `root`, `adapter`, `catalog` (and optional `CATALOG.json`), emitting deterministic JSON without requiring `settings.md`. |
| `--find-spec [--id <spec-id>] [--family <family>] [--query <text>] [--limit <n>] [<query...>]` | Query Tier-1 specification `INDEX.csv` and read only shortlisted `.spec.md` frontmatter blocks without loading derived `CATALOG.json`. |
| `--check-doc <file...> [--root <dir>] [--operational-root <dir>] [--dataset-mode] [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]` | Validate standalone and `FM-01` frontmatter-bearing Markdown documents without requiring `settings.md`, enforcing dataset isolation, foreign rule-ID prefix bans, fenced `../` bans, `## Contents` TOC above `10 KiB` / `80` lines, `30 KiB` ceiling, and fail-closed `markdownlint-cli2`. |
| `--check-markdown <file...> [--profile <default\|readme>] [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]` | Validate general or native Markdown files (byte hygiene, zero tabs, single final LF, frontmatter whitespace, inline `markdownlint-*` directive detection outside code blocks, unclosed fences, and fail-closed `markdownlint-cli2`). |
| `--write-doc <dest> [--root <dir>] [--config-dir <dir>] [--workspace <dir>] [--mode <0600\|0640>] [--revise] [--exception <record>]` | Atomically write UTF-8 stdin (`0600` default; Linux `/proc/self/fd` pinning with portable non-symlink fallback). `--mode 0640` requires `--workspace` and a committed `CPS-003` exception verified against base host `maintainer.role` and `document.review_cycle_months`. |
| `--check-index --root <dir>` | Verify RFC 4180 CRLF `INDEX.csv` synchronization, naming grammar, and containment across Git checkouts, worktrees, and `.git`-less exports. |
| `--write-index --root <dir>` | Deterministically generate and atomically write dataset `INDEX.csv` inside `--root`. |
| `--check-agents <agents-file...>` | Validate native `AGENTS.md` files for UTF-8/LF/zero-tabs, line-1 H1 without frontmatter, heading hierarchy, sibling duplicate headings, raw HTML ban, closed fences, `- **Key:** Value` syntax (rejecting `*`/`+`), section key uniqueness, zero-implicit-authority clause, and `24,000`-byte ceiling strictly on mapped hubs. |
| `--check-map <agents-file> --root <dataset-root>` | Verify 1:1 parity between the Passive Compressed Dataset Map in `<agents-file>` and `<dataset-root>/INDEX.csv`, validate `Hub Composition Dispatch` paths fail-closed, and enforce the `24,000`-byte hub ceiling. |
| `--write-map <agents-file> --root <dataset-root>` | Deterministically synthesize and atomically write the Passive Compressed Dataset Map inside `<agents-file>` from `<dataset-root>/INDEX.csv` within the `24,000`-byte hub ceiling. |
| `--check-coherence --root <dir> [--peer-root <dir>] [--hub <agents-file>] [--allowed-domains <csv>] [--forbid-relpath <relpath>]... [--overlap-threshold <number>] [--format text\|json]` | Scan operational leaves at directory depths 1–3 without writing. Use a separate peer root to include a second dataset. With `--hub`, verify the live primary index, map and dispatch paths. |

Exit codes:

- `0`: Success.
- `1`: Validation violation.
- `2`: Usage error, symlink/world-write/filesystem/prerequisite failure, or unavailable configured validator.

### Dataset coherence

From a workspace containing the package and an operational dataset, run:

```bash
node doc-creator/scripts/doc-creator.node.mjs --check-coherence --root doc-operations --format json
```

Use nonempty, disjoint roots without symlinks or world-writable paths. Supply a comma-separated list of unique top-level names to `--allowed-domains` and repeat `--forbid-relpath` for distinct relative leaf paths. These policies apply only to the primary root. Run `--check-doc` separately for full document validation.

- **Ownership.** Within and across roots, duplicate titles, opening description sentences and full rule IDs fail. The checker trims text, folds case and collapses whitespace. It recognizes two-digit steps and three-digit criteria at the start of first table cells, headings and bold leads, including list items. It skips fenced examples, references in prose, reference tables, example and reference sections, ranges and reserved external series. Numbered two-digit substeps under `Rollback procedure` have document-local scope. Within each dataset a prefix spanning top-level domains fails. Disjoint series within one domain are informational.
- **Topics.** For each pair, divide the size of the topic intersection by the size of the union. At or above the threshold (default `0.60`, valid range `0 < t <= 1`), both documents must have nonempty `not_for` exclusions. Bounded overlaps are informational.
- **Results.** Text is the default. JSON reports the total `documents` and sorted `diagnostics`, `overlaps` and `sharedDomainSeries`. Each record contains a `code`, `locations` and a `value`. Collision locations identify both sources by `dataset` (`root` or `peer`), relative `path` and one-based `line`. Exit `0` means no violations, `1` reports violations and `2` rejects invalid arguments or input trees.

## Swapping specification libraries

Replacing the default `doc-specs` collection requires zero edits to [scripts/doc-creator.node.mjs](scripts/doc-creator.node.mjs) or [instructions/creator-document-authoring-procedure.md](instructions/creator-document-authoring-procedure.md):

1. Create a local adapter instruction (for example `instructions/custom-<library>-instruction.md`, ignored by `.gitignore`) defining discovery, contract binding, metadata rules, and dataset placement classification for that library.
1. Pass `--specs-root <dir>`, `--specs-adapter <file>`, and `--specs-catalog <relpath>` to `node scripts/doc-creator.node.mjs --resolve-specs` (or `--find-spec`) to verify resolution.

## Community and license

- Release history: [CHANGELOG.md](CHANGELOG.md)
- Contribution guidelines: [CONTRIBUTING.md](CONTRIBUTING.md)
- Security policy and vulnerability reporting: [SECURITY.md](SECURITY.md)
- License: [MIT License](LICENSE)
