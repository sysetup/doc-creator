---
title: "Document generator control panel standard"
description: >-
  Establishes binding configuration, schema, security, and override criteria for the portable document generator control panel. Normatively governs strict structured configuration syntax, restrictive file permissions, closed schema keys and scalar types, sparse workspace override precedence, fail-closed path and optional validator resolution, single source of truth discipline, and opt-in visual branding guardrails. Centralizes documentary defaults, developer attribution, language tie-break preferences, and optional local license templates inside one unified control panel. Pairs every mandatory requirement with an objective assessment basis, defines explicit exception and conflict resolution authorities, and outlines adoption, review, and transition controls.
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
  - "An assessor is verifying configuration syntax, restrictive permissions, closed schema conformance, or fail-closed path and validator behavior."
  - "An authority is evaluating a configuration exception request, layer boundary dispute, or schema transition rule."
not_for:
  - "Executing the step-by-step document authoring workflow or universal Markdown formatting checks."
  - "Discovering, disambiguating, or binding individual specification contracts from a specification catalog."
  - "Governing operational catalog taxonomies, third-party legal rights, or language-specific coding standards."
---

# Document generator control panel standard

**Specification ID:** `STANDARD@core`.

## Authority, identity, and applicability

- **Standard domain and subject:** Configuration governance for the Layer 1 `doc-creator` declarative settings document (`../config/settings.md`, templated by `../config/settings.example.md`) and optional sparse workspace overrides (`<workspace>/.agents/doc-creator/config/settings.md`).
- **Issuing authority:** Delegated `Documentation Authority` declared in `maintainer.role` of `../config/settings.md`, governing the declarative settings contract.
- **Accountable maintainer:** Inherits the default maintainer declared in `../config/settings.md` (`maintainer.role` and `maintainer.name`), referred to throughout this standard as the `Documentation Authority`.
- **Affected roles, activities, and artifacts:** Applies to the `Documentation Authority`, `Author`, `Requester`, workspace owners, and `Reviewer` roles during settings authoring, workspace override authoring, configuration preflight validation, and specification or validator resolution. Governs `doc-creator/config/`, the neutral template `../config/settings.example.md`, the active local `../config/settings.md`, optional local license templates under `../config/licenses/`, optional `../config/markdownlint.jsonc`, any sparse override file at `<workspace>/.agents/doc-creator/config/settings.md`, and `../scripts/doc-creator.node.mjs`.
- **Scope boundaries and exclusions:** Governs declarative non-secret host and workspace constants (`brand.*`, `developer.*`, `document.*`, `host.*`, `language_preferences.*`, `maintainer.*`, `organization`), optional local license templates under `../config/licenses/`, and convention-based CLI defaults (`../doc-specs`, `instructions/creator-doc-specs-instruction.md`, `INDEX.csv`, `../doc-operations/INDEX.csv`, `../doc-requests`, optional `config/markdownlint.jsonc`). Explicitly excludes secrets or credentials, volatile tool or document version pins, operational catalogs, and specification-library internals.
- **Controlled edition:** Identified by the unified package corpus version in repository `CHANGELOG.md` plus Git commit revision, paired with `../scripts/doc-creator.node.mjs --version` (initial first-party release series `1.0` / `1.0.0`; `0.x` identifiers are reserved and prohibited).
- **Issuance state and date of effect:**
    - **Issuance state:** `effective` for release `1.0.0` (distinguished from `proposed`, `authorized`, and `superseded`/`retired`).
    - **Date of effect:** Effective upon initial release `1.0.0` of `doc-creator`. Approval date, date of effect, and any compliance deadline for subsequent editions are tracked separately in repository `CHANGELOG.md` and Git history when they differ.

## Terms and interpretation

Definitions below clarify assessment scope and carry an obligation only where an explicit mandatory criterion (`CPS-001` through `CPS-010`) attaches one:

- **Control Panel (`settings.md`):** The active local Layer 1 declarative Markdown settings file at `../config/settings.md` (instantiated from the neutral repository template `../config/settings.example.md`), read directly by agents as the single source of truth (SSOT) for uniform non-secret authoring defaults without template renderers or query scripts.
- **Doc-creator root (`<doc-creator-root>`):** The real, non-symlink parent of the active base `config/` directory for a standalone repository checkout or installed package root.
- **Sparse workspace override:** An optional declarative Markdown file at `<workspace>/.agents/doc-creator/config/settings.md` redefining a subset of defaults for that workspace alone.
- **Declarative settings boundary:** Single human- and agent-readable Markdown plane centralizing documentary defaults, opt-in visual branding (`brand.*`), software/skill attribution (`developer.*`), language tie-break preferences (`language_preferences.*`), and optional local license templates (`licenses/<SPDX-ID>`) inside `doc-creator/config/`, while CLI path and output options resolve by sibling conventions and explicit CLI flags.
- **Fail-closed:** Halting execution immediately with a deterministic non-zero exit code (`1` for content violation; `2` for CLI usage, filesystem, permission, symlink, traversal, or unavailable configured-validator error) rather than guessing paths or silently skipping configured validation.
- **Normative keywords:** `MUST` and `MUST NOT` express mandatory criteria and prohibitions; `SHOULD` and `SHOULD NOT` express standard defaults requiring documented justification to depart; `MAY` expresses an explicit permission.
- **Ambiguity and conflict resolution:** When multiple valid layers supply a setting, strict precedence `Task > Workspace override > Host settings` resolves value conflicts. Any ambiguity or interaction conflict between criteria in this standard is resolved exclusively by the `Documentation Authority` (`maintainer.role` in `../config/settings.md`); an `Author` or workspace owner MUST NOT resolve ambiguity through local waiver.

## Mandatory criteria and assessment basis

Every obligation `CPS-001` through `CPS-010` states an individually assessable condition alongside its required inspection or verification basis. Passing automated validation (`--check-config`) proves structural and boundary compliance only; a full conformity claim requires actual observed evidence across every paired assessment basis below.

| Criterion ID | Governed artifact and addressee | Applicability | Mandatory criterion (meet / miss condition) | Assessment basis |
| --- | --- | --- | --- | --- |
| `CPS-001` | `../config/settings.md` and every sparse workspace override; `Documentation Authority` and workspace owners | Always | File MUST be a non-empty valid UTF-8 Markdown file with LF line endings only (zero BOM, NUL, or CR), within `1048576` bytes, declaring key-value defaults clearly in GFM tables or lists so agents read values directly without query scripts or template renderers. | Run `node <doc-creator-root>/scripts/doc-creator.node.mjs --check-config [--workspace <dir>]` (expect exit `0`) and inspect file encoding and declarative entries. |
| `CPS-002` | `doc-creator/config/`, `../config/settings.md`, and any workspace override path; `Documentation Authority` and workspace owners | Always | Parent `config/` directory and `settings.md` MUST be real non-symlink entries without world write permissions (`mode & 0o002 === 0`, permitting standard user/group modes such as `0700`/`0755`/`0775` for directories and `0600`/`0644`/`0664` for non-secret files). Zero symlinks MAY appear anywhere along the file or parent path. Edits MUST preserve atomic write semantics (`temp -> fsync -> rename`). | Inspect filesystem metadata (`stat` confirming no world write and regular non-symlink entries) and observe `--check-config` exit `0` (exit `2` confirms symlink or world-write rejection). |
| `CPS-003` | `../config/settings.md` and `--write-doc --mode`; `Documentation Authority` and `Author` | Always | Primary `../config/settings.md` MUST declare all normative declarative defaults listed in `Normative declarative settings` below (`organization`, `brand.*`, `developer.*`, `document.*`, `host.*`, `language_preferences.*`, `maintainer.*`). Authored deliverables written via `--write-doc` default to mode `0600`; `--mode 0640` is permitted only under a current approved `CPS-003` exception record. | Run `node <doc-creator-root>/scripts/doc-creator.node.mjs --check-config` (exit `0`), verify key coverage in `../config/settings.md`, and verify `--write-doc` mode enforcement. |
| `CPS-004` | `doc-creator/config/`, `../config/settings.md`, and `../config/licenses/`; `Documentation Authority` and workspace owners | Always | Keep declarative defaults centralized in `../config/settings.md` without duplicating instance values across multiple config files. Optional local license templates under `doc-creator/config/licenses/` MUST remain untracked in the base package, stored as real non-symlink `<SPDX-ID>` regular files without world write permissions (`mode & 0o002 === 0`). | Run `--check-config` and inspect `doc-creator/config/licenses/` when present (`stat` confirming non-symlink regular files without world write). |
| `CPS-005` | `../config/settings.md` and every workspace override; `Documentation Authority` and workspace owners | Always | Configuration files MUST NOT contain secrets, passwords, API tokens, private keys, certificates, personal credentials, volatile tool or document version strings, or hardcoded machine-local user-home paths (`$HOME`, `~/`, `/home/`, `/root/`, `%USERPROFILE%`). | Run `--check-config` (exit `1` on prohibited home paths) and inspect directly for zero secret material and zero volatile version pins. |
| `CPS-006` | Merged setting context across `Task`, workspace override, and host settings; `Author` and workspace owners | Whenever a workspace override or task parameter is supplied | Effective values MUST resolve in strict precedence `Task > Workspace override > Host settings`. A workspace override at `<workspace>/.agents/doc-creator/config/settings.md` MAY declare a sparse subset of defaults; omitted entries inherit from host `../config/settings.md`. Symlinked, empty, or world-writable overrides fail closed with exit `1` or `2`. | Run `--check-config --workspace <dir>` and verify that agents read both host and workspace `settings.md` in precedence order without symlinks. |
| `CPS-007` | Specification `{root, adapter, catalog}` resolution; `Documentation Authority`, workspace owners, and `Author` | Always | `--resolve-specs` resolves sibling conventions by default (`../doc-specs`, `instructions/creator-doc-specs-instruction.md`, `INDEX.csv`) and accepts explicit CLI overrides (`--specs-root`, `--specs-adapter`, `--specs-catalog`). Relative adapters MUST stay inside their owning root, and `catalog` MUST resolve strictly inside `root` without path traversal. All three targets MUST exist as real non-symlink entries; missing, escaping, or symlinked targets MUST fail closed with exit `2`. | Run `node <doc-creator-root>/scripts/doc-creator.node.mjs --resolve-specs [--workspace <dir>]` verifying exit `0` and deterministic JSON `{ "root", "adapter", "catalog" }` (and exit `2` on missing, escaping, or symlinked targets). |
| `CPS-008` | Output mode and optional `markdownlint` validation; `Author` and `doc-creator.node.mjs` | Always (Option 2A & output fail-closed contract) | Before any destination or parent write at `--mode 0640`, `--write-doc` MUST require `--workspace <dir>` and `--exception <record>` and verify current `CPS-003` approval for that exact mode and destination. Optional `markdownlint` resolves explicit `--markdownlint-config <path>`, else workspace `<workspace>/.agents/doc-creator/config/markdownlint.jsonc`, else base `<configDir>/markdownlint.jsonc`, else `null` (`markdownlint: not-run (unconfigured)`). Any configured missing/symlinked policy or unavailable `markdownlint-cli2` binary MUST fail closed with exit `2`. | Run `--check-doc` without policy (expect exit `0` and `not-run (unconfigured)`), with an authorized policy (expect exit `0` or `1`), and with missing prerequisites (expect exit `2`). Verify approved `0640` writes and rejection of invalid evidence. |
| `CPS-009` | All reusable `doc-creator/instructions/*.md` and `doc-creator/scripts/*`; `Documentation Authority` and `Author` | Always (SSOT discipline) | Concrete instance values (organization identifiers, maintainer literals, host alias, timezone, document ID prefix, developer attribution, and branding literals) MUST live exclusively in `../config/settings.md` (or a workspace override), read directly by agents without duplicating concrete literals into reusable instructions or scripts. | Run negative pattern scans across `doc-creator/instructions/` and `doc-creator/scripts/` confirming zero duplicated instance literals. |
| `CPS-010` | `brand.{ascii,tagline,website}` rendering in authored outputs; `Author` and `Requester` | Every document authoring execution | `Author` workflows MUST treat `brand.*` strictly as opt-in and MUST NOT emit ASCII banners, taglines, or website footers into generated documents unless explicitly requested by the `Requester` or mandated by the bound specification contract. When permitted, values MUST come directly from `../config/settings.md` (or workspace override) and MUST NOT appear in `FM-01` frontmatter fields (preserving `FM-02` purity). | Directly inspect generated Markdown files (frontmatter and body) to verify absence of unrequested branding and compliance with `--check-doc` `FM-02` checks. |

### Normative declarative settings

Every primary `../config/settings.md` file MUST declare the uniform non-secret defaults below; sparse workspace overrides MAY declare only keys that differ:

| Key | Value type and constraint | Operational role and primary consumer |
| --- | --- | --- |
| `brand.ascii` | Non-empty fenced `text` ASCII emblem | Opt-in ASCII emblem; applied by `Author` only under `CPS-010`. |
| `brand.tagline` | Non-empty string | Opt-in brand tagline; applied by `Author` only under `CPS-010`. |
| `brand.website` | Non-empty string | Opt-in brand website label; applied by `Author` only under `CPS-010`. |
| `developer.author` | Non-empty string | Default first-party software and skill contributor attribution name. |
| `developer.license` | Non-empty string | Default SPDX license identifier for new first-party software and skills. |
| `developer.organization` | Non-empty string | Default declared software authoring organization. |
| `developer.role` | Non-empty string | Default functional software authoring role. |
| `document.classification` | Non-empty string | Default document classification label. |
| `document.date_format` | Non-empty string | Default date representation convention for authored bodies. |
| `document.id_prefix` | Non-empty string | Default local document identifier prefix when required by a contract. |
| `document.review_cycle_months` | Positive integer (`> 0`) | Default periodic review interval referenced by Layer 1 instructions and `CPS-003` exception validation. |
| `document.timestamp_format` | Non-empty string | Default timestamp representation convention for authored bodies and records. |
| `host.alias` | Non-empty string | Human-readable host environment label when context metadata is needed. |
| `host.timezone` | Non-empty string | Default timezone identifier for timestamped document records. |
| `language_preferences.installable_program` | Ordered non-empty list of languages | Tie-break candidate list for new host installable programs. |
| `language_preferences.operational_script` | Ordered non-empty list of languages | Tie-break candidate list for new host operational scripts. |
| `maintainer.actor` | Non-empty string | Default maintainer handle or account label for body attribution. |
| `maintainer.id` | Non-empty string | Default maintainer authority identifier for governance records. |
| `maintainer.name` | Non-empty string | Default accountable maintainer display name inherited by corpus documents. |
| `maintainer.role` | Non-empty string | Default accountable role (`Documentation Authority`) governing approvals and exceptions. |
| `organization` | Non-empty string | Owning organization identifier when attribution is required. |

CLI path and validation conventions (no `settings.yaml` required):

| CLI capability | Default convention | Explicit CLI override |
| --- | --- | --- |
| Specification root | `../doc-specs` | `--specs-root <dir>` |
| Specification adapter | `instructions/creator-doc-specs-instruction.md` | `--specs-adapter <file>` |
| Specification catalog | `INDEX.csv` inside specification root | `--specs-catalog <relpath>` |
| Operational catalog (read-only) | `../doc-operations/INDEX.csv` (when present) | Explicit task scope |
| Staging root (writable) | `../doc-requests` (when present) | Explicit destination / `--root <dir>` |
| Output file mode | `0600` | `--mode 0640` (requires `--workspace` + `--exception`) |
| Optional `markdownlint` policy | `<workspace>/.agents/doc-creator/config/markdownlint.jsonc` else `config/markdownlint.jsonc` else `null` | `--markdownlint-config <path>` |

## Exceptions

- **Permit and prohibition scope:**
    - **Permitted bounded exceptions:** Strictly limited to non-security operational settings where an explicit workspace need justifies controlled relaxation—such as passing `--mode 0640` to `--write-doc` for an authorized shared team directory without world access, or temporarily suspending `CPS-009` during a documented migration window.
    - **Prohibited exceptions:** Exceptions are **strictly prohibited** for `CPS-001` (valid UTF-8 LF declarative settings integrity), `CPS-002` (symlink prohibition, no world write, and atomic writes), `CPS-004` (unified declarative settings boundary), `CPS-005` (secrets and hardcoded user-home exclusion), and `CPS-008` (fail-closed refusal when a configured optional validator is missing or unrunnable). If an operational need conflicts with a prohibited criterion, halt work and raise a formal standard-revision proposal to the `Documentation Authority`.
- **Request and decision authority:** Any exception request MUST be submitted in writing by the `Author`, `Requester`, or workspace owner. Approval or rejection authority belongs exclusively to the `Documentation Authority` (`maintainer.role` in `../config/settings.md`), escalating to the repository owner whenever security posture or multi-workspace policy is affected.
- **Assessment conditions and bounded scope:** The decision authority MUST evaluate the exact criterion ID (`CPS-00X`), affected workspace or path, risk impact, and compensating controls before deciding. An approved exception applies strictly to the named scope and MUST NOT alter the global Layer 1 contract or waive unrelated criteria.
- **Recording and expiry rule:** Every approved exception MUST be recorded in the owning workspace's version-controlled decision log or phase report citing the criterion ID, approver role, exact scope, rationale, compensating controls, and an explicit expiry trigger or review period not exceeding `document.review_cycle_months` from `../config/settings.md`. Expired exceptions lapse automatically. For `0640`, use a `doc-creator-exception` YAML block in a record matching the workspace's `HEAD` and index. Include `criterion`, `status`, `approver`, `mode`, `destination`, `rationale`, `controls`, `approved_on`, and `expires_on`. Set `criterion` to `CPS-003`, `status` to `approved`, `approver` to the base `maintainer.role`, and `mode` to `"0640"`. Use an exact absolute or workspace-relative destination and UTC `YYYY-MM-DD` dates with exclusive expiry.
- **Pending-request rule:** While an exception request is pending, every criterion of this standard remains strictly enforced (`fail-closed`). A submitted request, an inspection note, or the absence of objection (silence) is NEVER an authorized exception.

## Adoption, review, and change

- **Edition identification and communication:** Editions are tracked via the package repository's unified `CHANGELOG.md` and Git commit history alongside `../scripts/doc-creator.node.mjs --version`. Approved changes take effect upon release commitment to the authoritative repository baseline and are communicated through repository changelog entries and release notes.
- **Review cadence and change triggers:** The `Documentation Authority` (`maintainer.role` in `../config/settings.md`) maintains this standard on the periodic cycle configured in `document.review_cycle_months` of `../config/settings.md` and MUST trigger an out-of-cycle review whenever any of the following occurs:
    - `../scripts/doc-creator.node.mjs` modifies settings validation, path conventions, containment, or exit codes.
    - Software attribution, language-preference tie-break keys, or local license template handling changes under `CPS-004`.
    - [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md) or [creator-architecture-description.md](creator-architecture-description.md) alters settings consumption, staging semantics, or validator integration.
    - Host or workspace security policy changes permission rules or optional validator isolation requirements.
- **Transition, grandfathering, and remediation rule:** Release `1.0.0` establishes the Layer 1 declarative settings contract with no grandfathered prior configuration files. Whenever a future edition adds, removes, renames, or tightens any criterion affecting existing settings files or workspace overrides, that edition MUST declare an explicit authorized transition rule specifying effective date, remediation window, and whether legacy workspace overrides fail closed immediately or follow a bounded upgrade path. Retroactive exemption or unapproved grandfathering MUST NOT be assumed.
