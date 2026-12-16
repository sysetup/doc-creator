---
title: "Document generator control panel standard"
description: >-
  Establishes binding configuration, schema, security, and override criteria for the portable document generator control panel. Normatively governs declarative configuration syntax, restrictive file permissions, closed nineteen-key schema and scalar validation, sparse workspace override precedence, fail-closed path and tracked linter policy resolution, single source of truth discipline, and branding guardrails. Centralizes documentary defaults, developer attribution, tracked Markdown linter profiles, and neutral license templates inside one unified control panel. Pairs every mandatory requirement with an objective assessment basis, defines explicit exception and conflict resolution authorities, and outlines adoption, review, and transition controls.
topics:
  - "control-panel"
  - "configuration-standard"
  - "schema-governance"
  - "override-precedence"
  - "fail-closed-validation"
  - "path-resolution"
  - "opt-in-branding"
  - "layer-separation"
use_when:
  - "A maintainer or workspace owner is authoring, validating, or overriding documentary generator configuration settings."
  - "An assessor is verifying configuration syntax, restrictive permissions, closed nineteen-key schema conformance, or fail-closed path and validator behavior."
  - "An authority is evaluating a configuration exception request, layer boundary dispute, or schema transition rule."
not_for:
  - "Executing the step-by-step document authoring workflow or universal Markdown formatting checks."
  - "Discovering, disambiguating, or binding individual specification contracts from a specification catalog."
  - "Governing operational catalog taxonomies, third-party legal rights, or language-specific coding standards."
---

# Document generator control panel standard

**Specification ID:** `STANDARD@core`.

## Contents

- [Authority, identity, and applicability](#authority-identity-and-applicability)
- [Terms and interpretation](#terms-and-interpretation)
- [Mandatory criteria and assessment basis](#mandatory-criteria-and-assessment-basis)
    - [Normative declarative settings](#normative-declarative-settings)
    - [CLI path and validation conventions](#cli-path-and-validation-conventions)
- [Exceptions](#exceptions)
- [Adoption, review, and change](#adoption-review-and-change)

## Authority, identity, and applicability

- **Standard domain and subject:** Configuration governance for the Layer 1 `doc-creator` control panel (`doc-creator/config/`), covering the local declarative settings document (`../config/settings.md`, templated by `../config/settings.example.md`), tracked Markdown L1 policies (`../config/markdownlint.jsonc` and `../config/markdownlint-readme.jsonc`), tracked neutral SPDX license templates (`../config/licenses/`), and optional sparse workspace overrides (`<workspace>/.agents/doc-creator/config/settings.md` and `markdownlint*.jsonc`).
- **Issuing authority:** Delegated `Documentation Authority` declared in `maintainer.role` of `../config/settings.md`, governing the declarative settings contract.
- **Accountable maintainer:** Inherits the default maintainer declared in `../config/settings.md` (`maintainer.role` and `maintainer.name`), referred to throughout this standard as the `Documentation Authority`.
- **Affected roles, activities, and artifacts:** Applies to the `Documentation Authority`, `Author`, `Requester`, workspace owners, and `Reviewer` roles during settings authoring, workspace override authoring, configuration preflight validation, and specification or validator resolution. Governs `doc-creator/config/`, the neutral template `../config/settings.example.md`, the Git-ignored active local `../config/settings.md`, tracked SPDX license templates under `../config/licenses/`, tracked `../config/markdownlint.jsonc` and `../config/markdownlint-readme.jsonc`, any sparse override under `<workspace>/.agents/doc-creator/config/`, and `../scripts/doc-creator.node.mjs`.
- **Scope boundaries and exclusions:** Governs declarative non-secret host and workspace constants (`brand.*`, `developer.*`, `document.*`, `host.*`, `maintainer.*`, `organization`), tracked SPDX license templates under `../config/licenses/`, tracked Layer 1 Markdown L1 policies, and convention-based CLI defaults (`../doc-specs`, `instructions/creator-doc-specs-instruction.md`, `INDEX.csv`). Explicitly excludes secrets or credentials, volatile tool or document version pins, operational dataset catalogs, non-Markdown Plane 2 linter configurations, and specification-library internals.
- **Controlled edition:** Identified by the unified package version in repository `CHANGELOG.md` plus Git commit revision, paired with `../scripts/doc-creator.node.mjs --version` (first-party release series starting at `1.0.0`; `0.x` identifiers are reserved and prohibited; current release `2.0.0`).
- **Issuance state and date of effect:**
    - **Issuance state:** `effective` for release `2.0.0` (distinguished from `proposed`, `authorized`, and `superseded`/`retired`).
    - **Date of effect:** `2026-12-16` upon release `2.0.0` of `doc-creator`. Approval date, date of effect, and any compliance deadline for subsequent editions are tracked separately in repository `CHANGELOG.md` and Git history when they differ.

## Terms and interpretation

Definitions below clarify assessment scope and carry an obligation only where an explicit mandatory criterion (`CPS-001` through `CPS-010`) attaches one:

- **Control Panel (`settings.md`):** The active local Layer 1 declarative Markdown settings file at `../config/settings.md` (instantiated from the neutral repository template `../config/settings.example.md` and kept Git-ignored), read directly by agents as the single source of truth (SSOT) for uniform non-secret authoring defaults without template renderers or query scripts.
- **Doc-creator root (`<doc-creator-root>`):** The real, non-symlink parent of the active base `config/` directory for a standalone repository checkout or installed package root.
- **Sparse workspace override:** An optional declarative Markdown file at `<workspace>/.agents/doc-creator/config/settings.md` redefining a non-empty subset of keys from the closed 19-key schema for that workspace alone.
- **Declarative settings boundary:** Single human- and agent-readable Markdown plane centralizing documentary defaults, branding constants (`brand.*`), software/skill attribution (`developer.*`), tracked SPDX license templates (`config/licenses/<SPDX-ID>`), and tracked Layer 1 Markdown lint policies (`config/markdownlint.jsonc`, `config/markdownlint-readme.jsonc`) inside `doc-creator/config/`, while CLI path and output options resolve by sibling conventions and explicit CLI flags.
- **Fail-closed:** Halting execution immediately with a deterministic non-zero exit code (`1` for content or schema violation; `2` for CLI usage, filesystem, permission, symlink, traversal, or unavailable configured-validator error) rather than guessing paths, using silent default fallbacks, or skipping configured validation.
- **Normative keywords:** `MUST` and `MUST NOT` express mandatory criteria and prohibitions; `SHOULD` and `SHOULD NOT` express standard defaults requiring documented justification to depart; `MAY` expresses an explicit permission.
- **Ambiguity and conflict resolution:** When multiple valid layers supply a setting, strict precedence `Task > Workspace override > Host settings` resolves value conflicts (except base `maintainer.role` and `document.review_cycle_months` enforced for `0640` exception security bounds under `CPS-003`). Any ambiguity or interaction conflict between criteria in this standard is resolved exclusively by the `Documentation Authority` (`maintainer.role` in `../config/settings.md`); an `Author` or workspace owner MUST NOT resolve ambiguity through local waiver.

## Mandatory criteria and assessment basis

Every obligation `CPS-001` through `CPS-010` states an individually assessable condition alongside its required inspection or verification basis. Passing automated validation (`--check-config`) proves structural, schema, and boundary compliance only; a full conformity claim requires actual observed evidence across every paired assessment basis below.

| Criterion ID | Governed artifact and addressee | Applicability | Mandatory criterion (meet / miss condition) | Assessment basis |
| --- | --- | --- | --- | --- |
| `CPS-001` | `../config/settings.md` and every sparse workspace override; `Documentation Authority` and workspace owners | Always | File MUST be a non-empty valid UTF-8 Markdown file with LF line endings only (zero BOM, NUL, CR, or literal tabs), within `1048576` bytes, declaring key-value defaults clearly in GFM tables, keyed lists, or a fenced `text`/`console` block (`brand.ascii`) with zero unclosed fences so agents read values directly without query scripts or template renderers. | Run `node <doc-creator-root>/scripts/doc-creator.node.mjs --check-config [--workspace <dir>]` (expect exit `0`) and inspect file encoding and declarative entries. |
| `CPS-002` | `doc-creator/config/`, `../config/settings.md`, tracked policies/licenses, and any workspace override path; `Documentation Authority` and workspace owners | Always | Parent `config/` directory, `settings.md`, tracked policies, license templates, and any workspace override MUST be real non-symlink entries without world write permissions (`mode & 0o002 === 0`). Zero symlinks MAY appear anywhere along the full ancestor path from filesystem root to the target. Edits MUST preserve atomic write semantics (`temp -> fsync -> rename`). | Inspect filesystem metadata (`stat` confirming `mode & 0o002 === 0` and non-symlink ancestry) and observe `--check-config` exit `0` (exit `2` confirms symlink or world-write rejection). |
| `CPS-003` | `../config/settings.md`, sparse overrides, and `--write-doc --mode`; `Documentation Authority` and `Author` | Always | Primary `../config/settings.md` MUST declare all `19` required keys in [Normative declarative settings](#normative-declarative-settings) with non-empty values, zero duplicate or unknown keys, and positive safe integer `document.review_cycle_months` (`> 0`), with zero silent fallback defaults. Sparse overrides MUST declare at least `1` valid key from the closed 19-key schema. Authored deliverables written via `--write-doc` default to mode `0600`; `--mode 0640` is permitted only under a current committed `CPS-003` exception record validated strictly against the base host `maintainer.role` and base host `document.review_cycle_months` (a workspace override MUST NOT extend `0640` expiry bounds). | Run `--check-config` on valid and malformed/incomplete `settings.md` (5-byte file and missing key exit `1`), verify positive-integer `document.review_cycle_months`, and test `--write-doc --mode 0640` enforcement against workspace override expiry-extension attempts. |
| `CPS-004` | `doc-creator/config/`, `../config/settings.md`, `../config/markdownlint*.jsonc`, and `../config/licenses/`; `Documentation Authority` and workspace owners | Always | Keep declarative instance defaults centralized strictly in Git-ignored `../config/settings.md` without duplicating instance values across multiple config files. Track generic Layer 1 Markdown L1 policies (`config/markdownlint.jsonc` with `MD009.code_blocks: false` and `MD010.code_blocks: true`, plus `config/markdownlint-readme.jsonc` for native `README@core`) and neutral SPDX templates (`config/licenses/<SPDX-ID>`) in Git as real non-symlink regular files without world write (`mode & 0o002 === 0`). | Run `--check-config`, verify `git ls-files config/` includes `settings.example.md`, `markdownlint.jsonc`, `markdownlint-readme.jsonc`, and `licenses/` while excluding `settings.md`, and verify `stat` non-world-writable regular files. |
| `CPS-005` | `../config/settings.md` and every workspace override; `Documentation Authority` and workspace owners | Always | Configuration files MUST NOT contain secrets, passwords, API tokens, private keys, certificates, personal credentials, volatile tool or document version strings, or hardcoded machine-local user-home paths (`$HOME`, `${HOME}`, `~/`, `/home/`, `/root/`, `%USERPROFILE%`). | Run `--check-config` (exit `1` on prohibited home paths) and inspect directly for zero secret material and zero volatile version pins. |
| `CPS-006` | Merged setting context across `Task`, workspace override, and host settings; `Author` and workspace owners | Whenever a workspace override or task parameter is supplied | Effective values MUST resolve in strict precedence `Task > Workspace override > Host settings` (except `0640` security bounds locked to base host settings under `CPS-003`). A workspace override at `<workspace>/.agents/doc-creator/config/settings.md` MAY declare a sparse subset of `1`–`19` valid keys; omitted entries inherit from host `../config/settings.md`. Empty, unknown-key, symlinked, or world-writable overrides fail closed with exit `1` or `2`. | Run `--check-config --workspace <dir>` and verify that agents read both host and workspace `settings.md` in precedence order without symlinks. |
| `CPS-007` | Specification `{root, adapter, catalog}` resolution (`--resolve-specs` and `--find-spec`); `Documentation Authority`, workspace owners, and `Author` | Always | `--resolve-specs` and `--find-spec` resolve sibling conventions by default (`../doc-specs`, `instructions/creator-doc-specs-instruction.md`, `INDEX.csv`) without requiring `settings.md`, and accept explicit CLI overrides (`--specs-root`, `--specs-adapter`, `--specs-catalog`). Relative `--specs-adapter` paths MUST resolve contained strictly inside `<doc-creator-root>`, and `catalog` MUST resolve strictly inside `root` without path traversal. Every target (`root`, `adapter` + parent dir, `catalog`, and optional `CATALOG.json` when present) MUST pass full-ancestor symlink absence and `mode & 0o002 === 0`; any defect MUST fail closed with exit `2`. | Run `--resolve-specs [--workspace <dir>]` and `--find-spec` verifying exit `0` and deterministic JSON, plus exit `2` on world-writable (`0666`), escaping, missing, or symlinked targets. |
| `CPS-008` | Output mode (`0640`), `--check-doc`, and `--check-markdown` validation; `Author` and `doc-creator.node.mjs` | Always (Option 2A & output fail-closed contract) | Before any destination or parent write at `--mode 0640`, `--write-doc` MUST require `--workspace <dir>` and `--exception <record>` and verify a unique committed `CPS-003` approval (`DECISION-LOG@core`, `DECISION-REGISTRY@core`, `DEVIATION-WAIVER-REQUEST@core`, or `PHASE-REPORT@core`) against base host `maintainer.role` and `document.review_cycle_months`. `--check-doc` and `--check-markdown [--profile default\|readme]` MUST resolve `markdownlint` policy without requiring `settings.md` (strict order: explicit `--markdownlint-config` > workspace `<workspace>/.agents/doc-creator/config/<policy>` > base `<configDir>/<policy>`), ALWAYS validating `--config-dir` and `--workspace` when supplied, enforcing full-ancestor symlink absence and `mode & 0o002 === 0` on the policy and its parent directory, and failing closed (`exit 2`) if configured/required policy or `markdownlint-cli2` is unavailable. | Run `--check-doc` and `--check-markdown [--profile readme]` on fresh clones lacking `settings.md` (expect exit `0`), test missing/world-writable/symlinked policies and unavailable binaries (expect exit `2`), and test `0640` acceptance/rejection. |
| `CPS-009` | All reusable `doc-creator/instructions/*.md`, `doc-creator/config/settings.example.md`, and `doc-creator/scripts/*`; `Documentation Authority` and `Author` | Always (SSOT discipline) | Concrete instance values (organization identifiers, maintainer literals, host alias, timezone, document ID prefix, developer attribution, and branding literals) MUST live exclusively in Git-ignored `../config/settings.md` (or a workspace override), read directly by agents without duplicating concrete literals into reusable instructions, neutral templates, or scripts. | Run negative pattern scans across `doc-creator/instructions/`, `doc-creator/config/settings.example.md`, and `doc-creator/scripts/` confirming zero duplicated instance literals. |
| `CPS-010` | `brand.{ascii,tagline,website}` rendering in authored outputs; `Author` and `Requester` | Every document authoring execution | `Author` workflows MUST treat `brand.*` strictly as opt-in for all general documents EXCEPT first-party repository-root `README.md` (`README@core` native projection), where declared `Organization and Branding` keys (`organization`, `brand.ascii`, `brand.tagline`, `brand.website`) in `../config/settings.md` (or workspace override) emit automatically directly beneath the H1 unless the `Requester` explicitly opts out. Omit branding on colocated subpackage `README.md` files, unbranded projects, and third-party repositories, never overwrite existing third-party rights, and never place `brand.*` values inside `FM-01` frontmatter (preserving `FM-02` purity). | Directly inspect generated Markdown files (frontmatter and body) to verify automatic branding on first-party root `README.md` absent opt-out, zero unrequested branding elsewhere, and `--check-doc` / `--check-markdown --profile readme` compliance. |

### Normative declarative settings

Every primary `../config/settings.md` file MUST declare all `19` uniform non-secret defaults below; sparse workspace overrides MAY declare `1` to `19` keys that differ:

| Key | Value type and constraint | Operational role and primary consumer |
| --- | --- | --- |
| `brand.ascii` | Non-empty fenced `text` or `console` ASCII emblem | Visual ASCII mark; applied by `Author` strictly under `CPS-010`. |
| `brand.tagline` | Non-empty string | Brand tagline; applied by `Author` strictly under `CPS-010`. |
| `brand.website` | Non-empty string | Brand website label; applied by `Author` strictly under `CPS-010`. |
| `developer.author` | Non-empty string | Default first-party software and skill contributor attribution name. |
| `developer.license` | Non-empty string | Default SPDX license identifier for new first-party software and skills. |
| `developer.organization` | Non-empty string | Default declared software authoring organization. |
| `developer.role` | Non-empty string | Default functional software authoring role. |
| `document.classification` | Non-empty string | Default document classification label. |
| `document.date_format` | Non-empty string | Default date representation convention for authored bodies. |
| `document.id_prefix` | Non-empty string | Default local document identifier prefix when required by a contract. |
| `document.review_cycle_months` | Positive safe integer (`> 0`) | Default periodic review interval referenced by Layer 1 instructions and locked to base host settings for `CPS-003` exception validation. |
| `document.timestamp_format` | Non-empty string | Default timestamp representation convention for authored bodies and records. |
| `host.alias` | Non-empty string | Human-readable host environment label when context metadata is needed. |
| `host.timezone` | Non-empty string | Default timezone identifier for timestamped document records. |
| `maintainer.actor` | Non-empty string | Default maintainer handle or account label for body attribution. |
| `maintainer.id` | Non-empty string | Default maintainer authority identifier for governance records. |
| `maintainer.name` | Non-empty string | Default accountable maintainer display name inherited by dataset documents. |
| `maintainer.role` | Non-empty string | Default accountable role (`Documentation Authority`) governing approvals and exceptions. |
| `organization` | Non-empty string | Owning organization identifier when attribution is required. |

### CLI path and validation conventions

CLI path and validation conventions operate without any separate YAML settings file:

| CLI capability | Default convention | Explicit CLI override |
| --- | --- | --- |
| Specification root | `../doc-specs` (relative to `<doc-creator-root>`) | `--specs-root <dir>` |
| Specification adapter | `instructions/creator-doc-specs-instruction.md` (contained inside `<doc-creator-root>`) | `--specs-adapter <file>` |
| Specification catalog | `INDEX.csv` (contained inside specification root) | `--specs-catalog <relpath>` |
| Compact Tier-2 spec search | `INDEX.csv` + shortlisted `.spec.md` frontmatter (zero `CATALOG.json` load) | `--find-spec --id\|--family\|--query [--limit <n>]` |
| Operational dataset detection | Header `domain,title,path,summary` in `<root>/INDEX.csv` | `--dataset-mode` / `--operational-root <dir>` |
| Output file mode | `0600` | `--mode 0640` (requires `--workspace` + committed `--exception`) |
| Tracked `markdownlint` default policy | Workspace override else `config/markdownlint.jsonc` | `--markdownlint-config <path>` |
| Tracked `markdownlint` native `README` policy | Workspace override else `config/markdownlint-readme.jsonc` | `--check-markdown --profile readme` / `--markdownlint-config <path>` |

## Exceptions

- **Permit and prohibition scope:**
    - **Permitted bounded exceptions:** Strictly limited to non-security operational settings where an explicit workspace need justifies controlled relaxation—such as passing `--mode 0640` to `--write-doc` for an authorized shared team directory without world access, or temporarily suspending `CPS-009` during a documented migration window.
    - **Prohibited exceptions:** Exceptions are **strictly prohibited** for `CPS-001` (valid UTF-8 LF tab-free declarative settings integrity), `CPS-002` (full-ancestor symlink prohibition, no world write, and atomic writes), `CPS-004` (unified declarative settings and tracked Layer 1 policy boundary), `CPS-005` (secrets and hardcoded user-home exclusion), and `CPS-008` (fail-closed refusal when a configured or required validator is missing or unrunnable). If an operational need conflicts with a prohibited criterion, halt work and raise a formal standard-revision proposal to the `Documentation Authority`.
- **Request and decision authority:** Any exception request MUST be submitted in writing by the `Author`, `Requester`, or workspace owner. Approval or rejection authority belongs exclusively to the `Documentation Authority` (`maintainer.role` in `../config/settings.md`), escalating to the repository owner whenever security posture or multi-workspace policy is affected.
- **Assessment conditions and bounded scope:** The decision authority MUST evaluate the exact criterion ID (`CPS-00X`), affected workspace or path, risk impact, and compensating controls before deciding. An approved exception applies strictly to the named scope and MUST NOT alter the global Layer 1 contract or waive unrelated criteria.
- **Recording and expiry rule:** Every approved exception MUST be recorded in the owning repository's version-controlled decision log, decision registry, deviation waiver request, or phase report citing the criterion ID, approver role, exact scope, rationale, compensating controls, and an explicit expiry trigger or review period not exceeding base host `document.review_cycle_months` from `../config/settings.md`. Expired exceptions lapse automatically. For `0640`, use a `doc-creator-exception` YAML block in a committed record (`DECISION-LOG@core`, `DECISION-REGISTRY@core`, `DEVIATION-WAIVER-REQUEST@core`, or `PHASE-REPORT@core`) matching the repository's `HEAD` and index. Include exactly `9` keys: `criterion`, `status`, `approver`, `mode`, `destination`, `rationale`, `controls`, `approved_on`, and `expires_on`. Set `criterion` to `CPS-003`, `status` to `approved`, `approver` to the base `maintainer.role`, and `mode` to `"0640"`. Use an exact absolute or workspace-relative destination and UTC `YYYY-MM-DD` dates with exclusive expiry.
- **Pending-request rule:** While an exception request is pending, every criterion of this standard remains strictly enforced (`fail-closed`). A submitted request, an inspection note, or the absence of objection (silence) is NEVER an authorized exception.

## Adoption, review, and change

- **Edition identification and communication:** Editions are tracked via the package repository's unified `CHANGELOG.md` and Git commit history alongside `../scripts/doc-creator.node.mjs --version`. Approved changes take effect upon release commitment to the authoritative repository baseline and are communicated through repository changelog entries and release notes.
- **Review cadence and change triggers:** The `Documentation Authority` (`maintainer.role` in `../config/settings.md`) maintains this standard on the periodic cycle configured in `document.review_cycle_months` of `../config/settings.md` and MUST trigger an out-of-cycle review whenever any of the following occurs:
    - `../scripts/doc-creator.node.mjs` modifies settings validation, path conventions, containment, or exit codes.
    - Software attribution, tracked license templates, or tracked `markdownlint*.jsonc` policies change under `CPS-004`.
    - [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md) or [creator-architecture-description.md](creator-architecture-description.md) alters settings consumption, dataset semantics, or validator integration.
    - Host or workspace security policy changes permission rules or validator isolation requirements.
- **Transition, grandfathering, and remediation rule:** Release `2.0.0` enforces full 19-key primary `settings.md` validation, base-host `reviewCycleMonths` expiry locking, non-world-writable specification/policy checks, tracked Layer 1 `markdownlint*.jsonc` policies and `config/licenses/`, and retirement of separate staging-tree defaults immediately with zero unapproved grandfathering. Incomplete `settings.md` files or world-writable `0666` specification catalogs fail closed immediately until remediated to full `2.0.0` conformance.
