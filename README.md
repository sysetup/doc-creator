# SYSETUP document creator

```console
   ____             __
  / __/_ _____ ___ / /___ _____ _/|
 _\ \/ // (_-</ -_) __/ // / _ > _<
/___/\_, /___/\__/\__/\_,_/ .__//
    /___/                /_/
> Systems development company.
```

[sysetup.com](https://sysetup.com/) · [Configuration template](config/settings.example.yaml) · [Authoring procedure](instructions/creator-document-authoring-procedure.md) · [Changelog](CHANGELOG.md)

## Overview

`doc-creator` (version [1.0.0](CHANGELOG.md#100)) is a standalone, portable Layer 1 document generator package for authoring, validating, writing, and indexing specification-governed Markdown documentation.

The package pairs a zero-dependency Node.js ESM CLI ([scripts/doc-creator.node.mjs](scripts/doc-creator.node.mjs)) using `node:*` built-in modules only with four governing instruction documents under `instructions/` and a neutral Control Panel configuration template ([config/settings.example.yaml](config/settings.example.yaml)). An optional external `markdownlint-cli2` policy can be enabled through configuration and runs fail-closed when configured.

`doc-creator` separates document authoring mechanics from concrete specification collections and organization-specific operational corpora so each layer can evolve or be replaced independently.

## Architecture

The package implements the two-layer architecture specified in [instructions/creator-architecture-description.md](instructions/creator-architecture-description.md):

- **Layer 1 (Document Generator):** Lives inside `doc-creator/` and owns the specification-agnostic authoring SOP, specification-catalog adapter contract, Control Panel configuration standard, universal GitHub Flavored Markdown (GFM) hygiene rules, and CLI verification and atomic-write tooling.
- **Layer 2 (External sibling resources):** Consists of the configured read-only specification library (`specifications.root`), an optional read-only operational catalog (`output.operations_catalog`), and an optional writable staging tree (`output.staging_root`). Layer 1 binds to these resources strictly through `config/settings.yaml`.
- **Unified Control Panel:** Documentary defaults, developer attribution (`developer.*`), language tie-break preferences (`language_preferences.*`), adapter pointers, output/validator settings, and opt-in visual branding (`brand.*`) live in `config/settings.yaml` (instantiated from `config/settings.example.yaml`), alongside optional untracked local license templates under `config/licenses/`.
- **Override precedence:** Effective configuration resolves deterministically in strict order `Task > Workspace override > Control Panel`, where an optional sparse workspace override lives at `<workspace>/.agents/doc-creator/config/settings.yaml`.

## Repository layout

| Directory or file | Purpose |
| --- | --- |
| `config/settings.example.yaml` | Neutral strict YAML 1.2 Layer 1 Control Panel template (`0600`). Copy to untracked `config/settings.yaml` for local configuration. |
| `instructions/creator-document-authoring-procedure.md` | Specification-agnostic authoring standard operating procedure (`SOP@core`) and universal GFM authoring rules. |
| `instructions/creator-doc-specs-instruction.md` | Default `doc-specs` catalog adapter work instruction (`WORK-INSTRUCTION@core`) for progressive discovery, contract binding, and staging classification. |
| `instructions/creator-control-panel-standard.md` | Binding standard (`STANDARD@core`) governing Control Panel schema keys, permissions, workspace overrides, and `CPS-003` exceptions. |
| `instructions/creator-architecture-description.md` | System architecture description (`ARCHITECTURE-DESCRIPTION@core`) covering layer boundaries, authoring control flow, and the generic operational staging taxonomy contract. |
| `scripts/doc-creator.node.mjs` | Zero-dependency Node.js ESM CLI (`1.0.0`) for configuration checks, setting queries, specification resolution, document validation, atomic writes, and staging catalog indexing. |
| `llms.txt` | Concise repository entrypoint for automated readers. |
| `CHANGELOG.md` | Version history following Keep a Changelog `1.1.0`. |
| `CONTRIBUTING.md` | Engineering standards, repository hygiene rules, and pre-submission checks. |
| `SECURITY.md` | Vulnerability reporting route and enforced security invariants. |
| `LICENSE` | MIT License governing use of the package. |

## Quickstart

1. Copy the neutral configuration template to your untracked local Control Panel and set restrictive permissions:

   ```bash
   cp config/settings.example.yaml config/settings.yaml
   chmod 0700 config
   chmod 0600 config/settings.yaml
   ```

1. Edit `config/settings.yaml` to set your organization, maintainer, developer attribution, language tie-break preferences, host metadata, and sibling directory paths (`specifications.root`, `output.operations_catalog`, `output.staging_root`). Keep `validators.markdownlint_config: null` unless you supply a local policy file and have `markdownlint-cli2` available.
1. Verify the CLI version and validate your Control Panel configuration:

   ```bash
   node scripts/doc-creator.node.mjs --version
   node scripts/doc-creator.node.mjs --check-config
   ```

1. Once `specifications.root` points to a readable non-symlink specification collection (for example a sibling `../doc-specs` checkout), confirm dynamic specification resolution:

   ```bash
   node scripts/doc-creator.node.mjs --resolve-specs
   ```

## Configurable sibling directories

`doc-creator` never hardcodes machine-local home paths or fixed sibling repository layouts inside scripts or instructions. Configure external sibling paths in `config/settings.yaml` (or override them sparsely per workspace):

| Setting key | Example default | Nullable | Role |
| --- | --- | --- | --- |
| `specifications.root` | `"../doc-specs"` | No | Read-only specification collection directory resolved alongside `specifications.catalog` (`"INDEX.csv"`) and `specifications.adapter`. |
| `output.operations_catalog` | `"../doc-operations/INDEX.csv"` | Yes | Optional read-only operational catalog consulted to reuse existing domain subfolder prefixes for staging-eligible documents. Set to `null` to disable. |
| `output.staging_root` | `"../doc-requests"` | Yes | Optional writable staging directory for staging-eligible operational documents and generated `INDEX.csv`. Set to `null` to require explicit output paths. |

Relative paths resolve against the layer that supplies them: the `doc-creator` package root for `config/settings.yaml`, and `<workspace>/.agents/doc-creator` for sparse workspace overrides. `specifications.catalog` always resolves strictly inside the resolved `specifications.root`.

## CLI reference

Run `node scripts/doc-creator.node.mjs --help` for live command syntax.

| Command | Summary |
| --- | --- |
| `--help`, `-h` | Print CLI usage, option details, and exit codes. |
| `--version`, `-V` | Print the package version (`1.0.0`). |
| `--check-config [--config-dir <dir>] [--workspace <dir>]` | Validate YAML 1.2 strict syntax, closed Control Panel schema, directory/file modes (`0700`/`0600`), symlink absence, workspace override rules, and optional validator prerequisites. |
| `--settings-get <dot.path> [--config-dir <dir>] [--workspace <dir>]` | Query a single resolved configuration setting using `Task > Workspace override > Control Panel` precedence. |
| `--resolve-specs [--config-dir <dir>] [--workspace <dir>]` | Resolve and verify real non-symlink `root`, `adapter`, and `catalog` targets, emitting deterministic JSON. |
| `--check-doc <file...> [--root <dir>] [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]` | Validate standalone and `FM-01` native-surface (`AGENTS.md`, `PLAN.md`) Markdown documents for encoding, frontmatter, GFM hygiene, link containment, and optional `markdownlint-cli2` compliance. `README.md`, `CHANGELOG.md`, `SKILL.md`, and `LICENSE.md` follow external native contracts and are excluded. |
| `--write-doc <dest> [--root <dir>] [--config-dir <dir>] [--workspace <dir>] [--revise] [--exception <record>]` | Atomically write UTF-8 stdin (`temp -> fsync -> rename`) inside `--root` or `--workspace` at `output.file_mode` (`0600` default; `0640` requires `--workspace` and a current approved `CPS-003` exception record). Pass `--revise` to update an authorized existing file. |
| `--check-index --root <dir>` | Verify RFC 4180 staging `INDEX.csv` synchronization, naming grammar, and containment inside `--root`. |
| `--write-index --root <dir>` | Deterministically generate and atomically write staging `INDEX.csv` inside `--root`. |

Exit codes:

- `0`: Success.
- `1`: Validation violation or missing setting.
- `2`: Usage error, symlink/filesystem/prerequisite failure, or unavailable configured optional validator.

## Swapping specification libraries

Replacing the default `doc-specs` collection requires zero edits to [scripts/doc-creator.node.mjs](scripts/doc-creator.node.mjs) or [instructions/creator-document-authoring-procedure.md](instructions/creator-document-authoring-procedure.md):

1. Point `specifications.root` and `specifications.catalog` in `config/settings.yaml` (or a sparse workspace override) to your read-only specification library and its index file.
1. Create a local adapter instruction (for example `instructions/custom-<library>-instruction.md`, ignored by `.gitignore`) defining discovery, contract binding, metadata rules, and staging classification for that library.
1. Set `specifications.adapter` to the adapter path and verify resolution with `node scripts/doc-creator.node.mjs --resolve-specs`.

## Community and license

- Release history: [CHANGELOG.md](CHANGELOG.md)
- Contribution guidelines: [CONTRIBUTING.md](CONTRIBUTING.md)
- Security policy and vulnerability reporting: [SECURITY.md](SECURITY.md)
- Automated-reader index: [llms.txt](llms.txt)
- License: [MIT License](LICENSE)
