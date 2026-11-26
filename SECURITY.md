# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| `1.0.x` | Yes |

## Reporting a vulnerability

Do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.

Submit vulnerability reports privately using **GitHub Security Advisories** (private vulnerability reporting on this repository's Security tab). Include as much of the following detail as possible to support rapid triage and reproduction:

- Affected package version (`node scripts/doc-creator.node.mjs --version`) or commit SHA.
- Exact command invocation, configuration inputs, and reproduction steps.
- Observed impact on path containment, symlink handling, file permissions, YAML parsing, or fail-closed validation.
- Suggested fix or mitigation, if available.

## Security invariants

`doc-creator` enforces the following defensive invariants across [scripts/doc-creator.node.mjs](scripts/doc-creator.node.mjs) and [instructions/creator-control-panel-standard.md](instructions/creator-control-panel-standard.md):

- **Zero symlink traversal:** Symlinks anywhere along configuration directories, `settings.yaml`, sparse workspace overrides, specification roots/adapters/catalogs, optional validator policies, destination paths, or staging trees are rejected fail-closed with exit code `2`.
- **Strict path containment:** Relative write destinations, `specifications.adapter`, `specifications.catalog`, relative Markdown links, and staging catalog entries must resolve strictly within their authorized containment roots without parent-directory escape.
- **Restrictive permissions:** Control Panel directories require mode `0700` and configuration files require mode `0600`. Authored deliverables default to `output.file_mode: "0600"`. Mode `"0640"` is accepted only when `--workspace` and a current, non-expired, approved `CPS-003` exception record matching the exact mode and destination are verified before any directory or file write occurs.
- **Atomic file writes:** Deliverables and generated staging catalogs are persisted using temporary files with explicit `write -> fsync -> rename` semantics so interrupted or failed writes never corrupt existing targets or leave partial output behind.
- **Fail-closed configuration and validation:** Invalid YAML 1.2 syntax, missing or unknown schema keys, invalid types, missing targets, or an unavailable configured optional validator (`validators.markdownlint_config` or `--markdownlint-config` without a readable non-symlink policy file and accessible `markdownlint-cli2` binary) halt immediately with deterministic non-zero exit codes (`1` or `2`).
- **Zero secrets in configuration:** `config/settings.yaml`, `config/settings.example.yaml`, and sparse workspace overrides must never store passwords, API tokens, private keys, certificates, or personal credentials (`CPS-005`).
