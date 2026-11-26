# Contributing

Contributions to `doc-creator` must preserve its standalone Layer 1 design, zero-dependency runtime, fail-closed security invariants, and clean separation between generic product files and local environment configuration.

## Engineering standards

- **Zero external runtime dependencies:** Keep [scripts/doc-creator.node.mjs](scripts/doc-creator.node.mjs) pure Node.js ESM using built-in `node:*` modules only. Do not add external runtime packages, lockfiles, or `node_modules/` to the repository.
- **Strict YAML 1.2 template:** Keep [config/settings.example.yaml](config/settings.example.yaml) strictly compliant with `CPS-001`–`CPS-005` in [instructions/creator-control-panel-standard.md](instructions/creator-control-panel-standard.md): leading `---`, UTF-8 without BOM, LF line endings, 2-space indentation, double-quoted keys and string scalars, strict lexical key ordering, neutral placeholder values only, and zero secrets or hardcoded user paths.
- **GFM hygiene and verification:** Ensure every governing instruction under `instructions/` conforms to the universal GFM rules in [instructions/creator-document-authoring-procedure.md](instructions/creator-document-authoring-procedure.md) and passes `node scripts/doc-creator.node.mjs --check-doc`. Public root Markdown files (`README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`) omit YAML frontmatter and follow standard GFM conventions.
- **First-party versioning:** First-party releases use semantic versioning starting at `1.0.0` (`0.x` identifiers are reserved and must not be used). Keep the version in `scripts/doc-creator.node.mjs` and [CHANGELOG.md](CHANGELOG.md) synchronized when releasing changes.
- **Specification-library decoupling:** Never hardcode concrete specification counts, fixed sibling repository names, or personal domain taxonomies inside core scripts or the specification-agnostic authoring procedure.

## Repository hygiene

Keep the repository strictly limited to generic, production-ready generator code, governing instructions, neutral templates, and public community files. Do not commit any of the following (excluded via `.gitignore`):

- Active local configuration (`config/settings.yaml`) or any organization-specific or personal host values.
- Local linter configuration files (`config/markdownlint*.jsonc`).
- Custom specification adapters or local overlays (`instructions/custom-*.md`).
- Development test suites, scratch directories (`.agent-tmp/`), or temporary build artifacts.

## Pre-submission verification

Before opening a pull request, run these checks against your modified tree:

1. Validate `config/settings.example.yaml` by copying it into a temporary `0700` directory with mode `0600` and running:

   ```bash
   node scripts/doc-creator.node.mjs --check-config --config-dir <temp-config-dir>
   ```

1. Validate governing instructions under `instructions/`:

   ```bash
   node scripts/doc-creator.node.mjs --check-doc --root instructions --config-dir <temp-config-dir> instructions/*.md
   ```

1. Verify UTF-8 encoding without BOM, LF line endings, single trailing LF, zero trailing whitespace, and valid relative Markdown links across all changed files.
1. Confirm zero hardcoded user-home paths, credentials, or personal metadata appear in the diff.

Security issues must not be filed as public issues or pull requests; follow [SECURITY.md](SECURITY.md) instead.
