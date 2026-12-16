# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| `2.0.x` | Yes |
| `1.0.x` | No |

## Reporting a vulnerability

Do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.

Submit vulnerability reports privately using **GitHub Security Advisories** (private vulnerability reporting on this repository's Security tab). Include as much of the following detail as possible to support rapid triage and reproduction:

- Affected package version (`node scripts/doc-creator.node.mjs --version`) or commit SHA.
- Exact command invocation, configuration inputs, and reproduction steps.
- Observed impact on path containment, symlink handling, file permissions, YAML parsing, or fail-closed validation.
- Suggested fix or mitigation, if available.

## Security invariants

`doc-creator` enforces the following defensive invariants across [scripts/doc-creator.node.mjs](scripts/doc-creator.node.mjs) and [instructions/creator-control-panel-standard.md](instructions/creator-control-panel-standard.md):

- **Zero symlink traversal:** Symlinks anywhere along full ancestor paths of configuration directories, `settings.md`, sparse workspace overrides, specification roots/adapters/catalogs, `markdownlint*.jsonc` policies, destination paths, or dataset trees are rejected fail-closed with exit code `2`.
- **Strict path containment:** Relative write destinations, specification adapters (`<doc-creator-root>`), specification catalogs (`<specs-root>`), relative Markdown links, and dataset catalog entries must resolve strictly within their authorized containment roots without parent-directory escape.
- **Restrictive permissions:** Configuration directories, `settings.md`, `config/licenses/`, `markdownlint*.jsonc` policies (and parent directories), specification roots/adapters/catalogs (and optional `CATALOG.json`), and dataset `INDEX.csv` files reject world-writable modes (`mode & 0o002 === 0`). Authored deliverables default to mode `0600`. Mode `0640` (`--mode 0640`) is accepted only when `--workspace` and a current, non-expired, committed `CPS-003` exception record matching the exact mode, destination, base host `maintainer.role`, and base host `document.review_cycle_months` are verified before any directory or file write occurs.
- **Atomic file writes:** Deliverables, updated agent hubs, and generated dataset catalogs are persisted using temporary files with explicit `write -> fsync -> rename` semantics (and Linux `/proc/self/fd` directory pinning with portable non-symlink fallback) so interrupted or failed writes never corrupt existing targets or leave partial output behind.
- **Fail-closed configuration and validation:** Incomplete or malformed 19-key `settings.md`, invalid workspace overrides, missing targets, broken `Hub Composition Dispatch` paths, or an unavailable configured/required `markdownlint-cli2` policy or binary halt immediately with deterministic non-zero exit codes (`1` or `2`).
- **Zero secrets in configuration:** `config/settings.md`, `config/settings.example.md`, and sparse workspace overrides must never store passwords, API tokens, private keys, certificates, or personal credentials (`CPS-005`).
