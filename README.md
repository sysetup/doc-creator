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

`doc-creator` (version [1.0.0](CHANGELOG.md#100)) is a standalone, portable Layer 1 document generator package for authoring, validating, writing, and indexing specification-governed Markdown documentation.

The package pairs a zero-dependency Node.js ESM CLI ([scripts/doc-creator.node.mjs](scripts/doc-creator.node.mjs)) using `node:*` built-in modules only with four governing instruction documents under `instructions/` and a neutral declarative Markdown settings template ([config/settings.example.md](config/settings.example.md)). An optional external `markdownlint-cli2` policy (`config/markdownlint.jsonc` or `--markdownlint-config`) runs fail-closed when present.

`doc-creator` separates document authoring mechanics from concrete specification collections and organization-specific operational datasets so each layer can evolve or be replaced independently.

## Architecture

The package implements the two-layer architecture specified in [instructions/creator-architecture-description.md](instructions/creator-architecture-description.md):

- **Layer 1 (Document Generator):** Lives inside `doc-creator/` and owns the specification-agnostic authoring SOP, specification-catalog adapter contract, declarative settings standard, universal GitHub Flavored Markdown (GFM) hygiene rules, and CLI verification and atomic-write tooling.
- **Layer 2 (External sibling resources):** Consists of the sibling read-only specification library (`../doc-specs`), optional read-only operational catalog (`../doc-operations/INDEX.csv`), and optional writable staging tree (`../doc-requests`), overridable via CLI flags.
- **Declarative settings (`config/settings.md`):** Documentary defaults, developer attribution (`developer.*`), and opt-in visual branding (`brand.*`) live in `config/settings.md` (instantiated from `config/settings.example.md`) and are read directly by agents without query scripts or template renderers, alongside optional untracked local license templates under `config/licenses/`.
- **Override precedence:** Effective defaults resolve in strict order `Task > Workspace override > Host settings`, where an optional sparse workspace override lives at `<workspace>/.agents/doc-creator/config/settings.md`.

## Repository layout

| Directory or file | Purpose |
| --- | --- |
| `config/settings.example.md` | Neutral declarative Markdown settings template. Copy to untracked `config/settings.md` for local configuration. |
| `instructions/creator-document-authoring-procedure.md` | Specification-agnostic authoring standard operating procedure (`SOP@core`) and universal GFM authoring rules. |
| `instructions/creator-doc-specs-instruction.md` | Default `doc-specs` catalog adapter work instruction (`WORK-INSTRUCTION@core`) for progressive discovery, contract binding, and staging classification. |
| `instructions/creator-control-panel-standard.md` | Binding standard (`STANDARD@core`) governing declarative settings, permissions (no world write), workspace overrides, and `CPS-003` exceptions. |
| `instructions/creator-architecture-description.md` | System architecture description (`ARCHITECTURE-DESCRIPTION@core`) covering layer boundaries, authoring control flow, and the generic operational staging taxonomy contract. |
| `scripts/doc-creator.node.mjs` | Zero-dependency Node.js ESM CLI (`1.0.0`) for settings checks, specification resolution, document validation, atomic writes, staging catalog indexing, and Passive Compressed Dataset Map synthesis/verification. |
| `CHANGELOG.md` | Version history following Keep a Changelog `1.1.0`. |
| `CONTRIBUTING.md` | Engineering standards, repository hygiene rules, and pre-submission checks. |
| `SECURITY.md` | Vulnerability reporting route and enforced security invariants. |
| `LICENSE` | MIT License governing use of the package. |

## Quickstart

1. If `config/settings.md` is absent, copy the neutral template to create the Git-ignored local file.

   ```bash
   cp config/settings.example.md config/settings.md
   ```

1. Edit `config/settings.md` directly to declare your organization, maintainer, developer attribution, host metadata, and optional brand marks.
1. Verify the CLI version and validate your declarative settings:

   ```bash
   node scripts/doc-creator.node.mjs --version
   node scripts/doc-creator.node.mjs --check-config
   ```

1. Once a sibling specification collection exists (for example `../doc-specs`), confirm dynamic specification resolution:

   ```bash
   node scripts/doc-creator.node.mjs --resolve-specs
   ```

## Sibling directory conventions

`doc-creator` never hardcodes machine-local home paths inside scripts or instructions. Default sibling conventions resolve relative to the `doc-creator` package root and can be overridden via CLI flags:

| Capability | Default convention | CLI override | Role |
| --- | --- | --- | --- |
| Specification root | `../doc-specs` | `--specs-root <dir>` | Read-only specification collection directory. |
| Specification adapter | `instructions/creator-doc-specs-instruction.md` | `--specs-adapter <file>` | Adapter instruction interpreting the specification catalog. |
| Specification catalog | `INDEX.csv` | `--specs-catalog <relpath>` | Tier-1 discovery catalog strictly inside the specification root. |
| Optional linter policy | `config/markdownlint.jsonc` (when present) | `--markdownlint-config <path>` | Optional `markdownlint-cli2` policy enforced fail-closed when active. |

## CLI reference

Run `node scripts/doc-creator.node.mjs --help` for live command syntax.

| Command | Summary |
| --- | --- |
| `--help`, `-h` | Print CLI usage, option details, and exit codes. |
| `--version`, `-V` | Print the package version (`1.0.0`). |
| `--check-config [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]` | Validate declarative `config/settings.md`, non-world-writable permissions (`mode & 0o002 === 0`), symlink absence, workspace override, optional `config/licenses/`, and optional validator prerequisites. |
| `--resolve-specs [--config-dir <dir>] [--workspace <dir>] [--specs-root <dir>] [--specs-adapter <file>] [--specs-catalog <relpath>]` | Resolve and verify real non-symlink `root`, `adapter`, and `catalog` targets, emitting deterministic JSON. |
| `--check-doc <file...> [--root <dir>] [--dataset-mode] [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]` | Validate standalone and `FM-01` native-surface (`PLAN.md`) Markdown documents for encoding, frontmatter, GFM hygiene, link containment (or zero-cross-reference isolation, `## Contents` TOC above `10 KiB` / `80` lines, and `30 KiB` ceiling in operational dataset mode), and optional `markdownlint-cli2` compliance. |
| `--write-doc <dest> [--root <dir>] [--config-dir <dir>] [--workspace <dir>] [--mode <0600\|0640>] [--revise] [--exception <record>]` | Atomically write UTF-8 stdin (`temp -> fsync -> rename`) inside `--root` or `--workspace` at `0600` default (`--mode 0640` requires `--workspace` and a current approved `CPS-003` exception record). Pass `--revise` to update an authorized existing file. |
| `--check-index --root <dir>` | Verify RFC 4180 dataset or staging `INDEX.csv` synchronization, naming grammar, and containment inside `--root`. |
| `--write-index --root <dir>` | Deterministically generate and atomically write dataset or staging `INDEX.csv` inside `--root`. |
| `--check-agents <agents-file...>` | Validate native `AGENTS.md` files for UTF-8 without BOM, LF endings, line-1 H1 without YAML frontmatter, heading hierarchy, `- **Key:** Value` syntax, section key uniqueness, zero-implicit-authority declaration, and the `24,000`-byte ceiling. |
| `--check-map <agents-file> --root <dataset-root>` | Verify 1:1 parity between the delimited Passive Compressed Dataset Map in `<agents-file>` and `<dataset-root>/INDEX.csv`, enforcing the `24,000`-byte hub ceiling. |
| `--write-map <agents-file> --root <dataset-root>` | Deterministically synthesize and atomically write the delimited Passive Compressed Dataset Map inside `<agents-file>` from `<dataset-root>/INDEX.csv` within the `24,000`-byte hub ceiling. |

Exit codes:

- `0`: Success.
- `1`: Validation violation.
- `2`: Usage error, symlink/permission/filesystem/prerequisite failure, or unavailable configured optional validator.

## Swapping specification libraries

Replacing the default `doc-specs` collection requires zero edits to [scripts/doc-creator.node.mjs](scripts/doc-creator.node.mjs) or [instructions/creator-document-authoring-procedure.md](instructions/creator-document-authoring-procedure.md):

1. Create a local adapter instruction (for example `instructions/custom-<library>-instruction.md`, ignored by `.gitignore`) defining discovery, contract binding, metadata rules, and staging classification for that library.
1. Pass `--specs-root <dir>`, `--specs-adapter <file>`, and `--specs-catalog <relpath>` to `node scripts/doc-creator.node.mjs --resolve-specs` to verify resolution.

## Community and license

- Release history: [CHANGELOG.md](CHANGELOG.md)
- Contribution guidelines: [CONTRIBUTING.md](CONTRIBUTING.md)
- Security policy and vulnerability reporting: [SECURITY.md](SECURITY.md)
- License: [MIT License](LICENSE)
