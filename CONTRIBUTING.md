# Contributing

Contributions to `doc-creator` must preserve its standalone Layer 1 design, zero-dependency runtime, fail-closed security invariants, and clean separation between generic product files and local environment configuration.

## Engineering standards

- **Zero external runtime dependencies:** Keep [scripts/doc-creator.node.mjs](scripts/doc-creator.node.mjs) and [scripts/doc-creator.test.mjs](scripts/doc-creator.test.mjs) pure Node.js ESM using built-in `node:*` modules only. Do not add external runtime packages, lockfiles, or `node_modules/` to the repository.
- **Declarative settings template:** Keep [config/settings.example.md](config/settings.example.md) compliant with `CPS-001`–`CPS-005` in [instructions/creator-control-panel-standard.md](instructions/creator-control-panel-standard.md): all 19 required keys, valid UTF-8 without BOM or tabs, LF line endings, neutral placeholder values only, and zero secrets or hardcoded user paths.
- **GFM and Markdown L1 verification:** Ensure every governing instruction under `instructions/` conforms to [instructions/creator-document-authoring-procedure.md](instructions/creator-document-authoring-procedure.md) and passes `node scripts/doc-creator.node.mjs --check-doc --root instructions instructions/*.md`. Verify `README.md` with `--check-markdown --profile readme README.md` and other public root Markdown files (`CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`) with `--check-markdown`.
- **First-party versioning:** First-party releases use semantic versioning starting at `1.0.0` (`0.x` identifiers are reserved and must not be used). Keep the version in `scripts/doc-creator.node.mjs` and [CHANGELOG.md](CHANGELOG.md) synchronized when releasing changes.
- **Specification-library decoupling:** Never hardcode concrete specification counts, fixed organization operational repository names, or personal domain taxonomies inside core scripts or the specification-agnostic authoring procedure.

## Repository hygiene

Keep the repository limited to generic, production-ready generator code, regression tests, governing instructions, neutral templates, tracked Layer 1 Markdown L1 policies (`config/markdownlint.jsonc`, `config/markdownlint-readme.jsonc`), neutral SPDX license templates (`config/licenses/`), and public community files. Do not commit any of the following (excluded via `.gitignore`):

- Active local instance configuration (`config/settings.md`) or any organization-specific or personal host values.
- Custom local specification adapters or overlays (`instructions/custom-*.md`).
- Scratch directories (`.agent-tmp/`) or temporary build artifacts.

## Pre-submission verification

Before opening a pull request, run these checks against your modified tree:

1. Run the native regression test suite:

    ```bash
    node --test scripts/doc-creator.test.mjs
    ```

1. Validate `config/settings.example.md` by copying it into a temporary non-world-writable directory as `settings.md` and running:

    ```bash
    node scripts/doc-creator.node.mjs --check-config --config-dir <temp-config-dir>
    ```

1. Validate governing instructions and public repository Markdown files:

    ```bash
    node scripts/doc-creator.node.mjs --check-doc --root instructions instructions/*.md
    node scripts/doc-creator.node.mjs --check-markdown --profile readme README.md
    node scripts/doc-creator.node.mjs --check-markdown CHANGELOG.md CONTRIBUTING.md SECURITY.md
    ```

1. Confirm zero hardcoded user-home paths, credentials, or personal metadata appear in the diff.

Security issues must not be filed as public issues or pull requests; follow [SECURITY.md](SECURITY.md) instead.
