# Changelog

Notable changes to this package are recorded here, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). One semantic version governs the entire package.

## 1.0.0

Released 2026-11-26. Initial standalone release of the Layer 1 `doc-creator` document generator package.

### Added

- `scripts/doc-creator.node.mjs` (`1.0.0`): Zero-dependency Node.js ESM CLI providing `--help`, `--version`, `--check-config`, `--settings-get`, `--resolve-specs`, `--check-doc`, `--write-doc`, `--check-index`, and `--write-index` with fail-closed validation, symlink rejection, containment checks, atomic writes, `CPS-003` exception verification for `0640` outputs, and optional fail-closed `markdownlint-cli2` integration.
- `config/settings.example.yaml`: Neutral strict YAML 1.2 Layer 1 Control Panel configuration template separating documentary defaults and opt-in `brand.*` settings from untracked local `config/settings.yaml` and sparse workspace overrides.
- `instructions/creator-document-authoring-procedure.md`: Specification-agnostic document authoring standard operating procedure (`SOP@core`) and universal GFM hygiene contract.
- `instructions/creator-doc-specs-instruction.md`: Default `doc-specs` catalog adapter work instruction (`WORK-INSTRUCTION@core`) covering progressive discovery, `FM-01`/`FM-02` frontmatter rules, native-surface exclusions (`README.md`, `CHANGELOG.md`, `SKILL.md`, `LICENSE.md`), and operational staging classification.
- `instructions/creator-control-panel-standard.md`: Binding Control Panel configuration standard (`STANDARD@core`) governing closed schema keys, restrictive permissions (`0700`/`0600`), sparse workspace override precedence, and fail-closed path and validator resolution.
- `instructions/creator-architecture-description.md`: Two-layer documentation system architecture description (`ARCHITECTURE-DESCRIPTION@core`) defining package isolation, dynamic specification adapter indirection, and the generic operational staging taxonomy contract.
- Public repository documentation and configuration hygiene files: `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `llms.txt`, `LICENSE`, `.gitignore`, `.editorconfig`, and `.gitattributes`.
