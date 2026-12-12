---
title: "Document authoring procedure"
description: >-
  Defines the universal, specification-agnostic standard operating procedure for authoring, validating, and delivering Markdown documentation across portable generator installations. Governs control panel preflight checks, dynamic specification adapter resolution, destination selection precedence, path containment, restrictive file permissions, universal Markdown hygiene, optional staging catalog registration, and fail-closed verification with explicit hold and failure recovery routes. Keeps document creation completely independent of concrete specification libraries, host directory layouts, and operational catalog domains. Supports atomic writing, opt-in branding controls, and consistent handoff records across single-role or independently reviewed documentation workflows.
topics:
  - "document-authoring"
  - "standard-operating-procedure"
  - "specification-adapter"
  - "control-panel"
  - "markdown-hygiene"
  - "destination-containment"
  - "document-validation"
  - "failure-recovery"
use_when:
  - "An author or agent is creating, updating, or staging a standalone or native-surface Markdown document deliverable."
  - "A workflow must resolve configuration defaults and a specification adapter dynamically without hardcoding host paths or specification collections."
  - "A reviewer is independently verifying a delivered Markdown file produced under this procedure for destination containment, restrictive file permissions, Markdown quality hygiene, and fail-closed validation."
not_for:
  - "Conversational replies, inline reviews, chat summaries, read-only lookups, audits, or map and catalog checks over existing documentation where no persistent Markdown file deliverable is requested."
  - "Specification-library discovery rules, catalog column schemas, or projection binding delegated to the configured specification adapter."
  - "Governing configuration schema keys, workspace override contracts, or system architecture descriptions."
---

# Document authoring procedure

**Specification ID:** `SOP@core`.

## Purpose and applicability

This standard operating procedure establishes the single, repeatable, specification-agnostic workflow for creating, updating, validating, and delivering Markdown documentation files through the Layer 1 `doc-creator` package. Its operational outcome is a verified, specification-governed Markdown file written atomically to an authorized destination or configured staging directory, or a documented fail-closed hold when prerequisites, specifications, or permissions are unsatisfied.

- **Trigger:** Any authorized request to create, revise, or stage a standalone or native-surface Markdown document file, including requests that supply an explicit destination path.
- **Process boundary:** Covers the recurring document-authoring workflow from configuration preflight and dynamic specification-adapter resolution through Markdown drafting, containment-checked writing, verification, and optional staging catalog registration.
- **Execution-time selection rule:** Resolve `<doc-creator-root>` from the active workspace package when present or from the invoking runtime's installed package root; read declarative defaults directly from `<doc-creator-root>/config/settings.md` (and `<workspace>/.agents/doc-creator/config/settings.md` when present); pass `--workspace <dir>` to `../scripts/doc-creator.node.mjs` whenever executing inside a workspace; resolve the active specification library and adapter strictly at execution time via `--resolve-specs`.
- **Exclusions:** Excludes chat-only replies, inline reviews, conversational summaries, read-only lookups, audits, and map/catalog checks of existing documentation where no document file is requested; excludes modifying `<doc-creator-root>`, any configured specification library, or any read-only operational dataset; excludes library-specific specification discovery, metadata projection specifics, and staging-eligibility tables (all delegated to the resolved `specifications.adapter`); excludes declarative settings governance (governed by [creator-control-panel-standard.md](creator-control-panel-standard.md)) and repository-level promotion from staging into active operational datasets. Ambiguous applicability or scope cases are resolved by the `Requester` or escalated to the `Documentation Authority` declared in `maintainer.role` of `../config/settings.md`.
- **Alternative methods:** No alternative authoring procedure is designated inside `doc-creator`. Swapping specification libraries changes only `--specs-root`, `--specs-adapter`, and `--specs-catalog` (or the sibling adapter instruction), with zero edits to this procedure.
- **Method edition:** Governed by the active repository revision and package changelog alongside the installed `../scripts/doc-creator.node.mjs --version` tool output rather than duplicated file-local version headers.

## Roles and decision authority

Process ownership inherits the default maintainer declared in `../config/settings.md` (`maintainer.role` and `maintainer.name`), referred to below as the `Documentation Authority`.

| Role | Responsibility | Decision authority | Escalation route |
| --- | --- | --- | --- |
| `Documentation Authority` (`maintainer.role` in `../config/settings.md`) | Accountable process owner for this procedure, declarative settings defaults, and systematic quality controls. | Approves procedure revisions, settings contract exceptions, and validator-policy reconfigurations. | Escalates unresolved organizational or policy conflicts to the repository owner. |
| `Author` | Executing agent or operator performing preflight checks, adapter invocation, drafting, atomic writing, optional staging registration, and verification. | Executes routine workflow steps within authorized write boundaries; MUST NOT waive holds, invent specifications, or override destination containment. | Escalates missing specifications, destination conflicts, or access blocks to the `Requester`; escalates configuration or tooling defects to the `Documentation Authority`. |
| `Requester` (receiving role) | Commissioning user, team, or workflow defining the document's subject, verified facts, and optional explicit output path. | Authorizes explicit destination paths, clarifies missing project facts, resolves scope ambiguity, and provides written direction for resolving missing-specification holds. | Escalates package or configuration defects to the `Documentation Authority`. |
| `Reviewer` (conditional independent check) | Independent verifier engaged only when the receiving workflow requires segregation of duties before acceptance or promotion. | Independently audits the finished file and CLI verification output; refuses acceptance if verification fails or holds remain open. | Returns nonconforming outputs to the `Author` and reports unresolved disputes to the `Documentation Authority`. |

A role's participation in an activity MUST NOT be treated as authority to approve or release a hold unless that release right is explicitly assigned above. Silence or inferred intent never releases a hold.

## Inputs and readiness

### Accepted inputs and prerequisites

1. **Authorized request:** A clear request for a Markdown document file stating purpose, intended audience, and any explicit output path or workspace scope.
1. **Grounded facts:** Verifiable project facts, inspected evidence, and explicit visibility of any unresolved facts (stating each gap, its effect, the resolving action, and the owner when known rather than fabricating values).
1. **Declarative settings (`settings.md`):** A readable, non-symlinked `../config/settings.md` (no world write) governed by [creator-control-panel-standard.md](creator-control-panel-standard.md), plus an optional sparse override at `<workspace>/.agents/doc-creator/config/settings.md`, read directly by the `Author` without query scripts or template renderers.
1. **Resolved specification adapter:** A readable, non-symlinked adapter instruction and specification library resolved dynamically via `../scripts/doc-creator.node.mjs --resolve-specs`.
1. **Runtime and permissions:** Node.js (`node`) available to execute `../scripts/doc-creator.node.mjs`; read-only access to `../config/settings.md`, the resolved specification root/adapter, and optional sibling `../doc-operations/INDEX.csv`; write access strictly limited to the authorized destination directory (or sibling `../doc-requests` when staging). When `config/markdownlint.jsonc` or `--markdownlint-config` is active, `markdownlint-cli2` and the referenced policy file MUST both be accessible.

### Preflight checks and blocking conditions

Execute these preflight checks before drafting or writing any file:

1. Validate settings and optional validator prerequisites with `node <doc-creator-root>/scripts/doc-creator.node.mjs --check-config` (adding `--workspace <dir>` when inside a workspace). Expect exit `0`.
1. Resolve the active specification library with `node <doc-creator-root>/scripts/doc-creator.node.mjs --resolve-specs` (adding `--workspace <dir>` and any explicit `--specs-*` overrides when applicable). Expect exit `0` and deterministic JSON containing `root`, `adapter`, and `catalog`.
1. Read declarative defaults directly from `<doc-creator-root>/config/settings.md` (and `<workspace>/.agents/doc-creator/config/settings.md` when present) using precedence `Task > Workspace override > Host settings`. Never embed concrete instance values into reusable procedure text.
1. When an explicit path is supplied, confirm that it lies inside authorized write boundaries, contains zero symlinks, and never writes into `specifications.root` or any read-only operational dataset.

Work MUST NOT start if any blocking condition is present:

- `--check-config` or `--resolve-specs` exits non-zero (`1` or `2`).
- No persistent Markdown file deliverable was requested.
- An explicit destination escapes authorized boundaries, traverses a symlink, or targets `specifications.root` or an unauthorized operational directory.
- An active optional validator (`config/markdownlint.jsonc` or `--markdownlint-config`) is unreadable, symlinked, or missing its `markdownlint-cli2` binary.

### Safety limits and work commitments

- **Read-only preservation:** Treat `<doc-creator-root>`, the resolved specification root, and any active operational dataset (`../doc-operations/`) not explicitly authorized for editing as strictly read-only at all times.
- **Execution and privilege boundaries:** Operate strictly through local filesystem checks, authorized destination writes, and local `node` execution of `../scripts/doc-creator.node.mjs` (plus any active optional `markdownlint-cli2` policy invoked fail-closed by that CLI). Perform no network access, no package installation, no privilege escalation (`sudo` or `root`), and no unrequested repository commits.
- **Restrictive permissions and atomic writes:** Create missing destination directories within authorized scope at mode `0700` and write finished files atomically at default mode `0600` (or `0640` only under an approved `CPS-003` exception) so failed writes never corrupt existing targets or expose secrets.
- **Confidentiality and portability:** Exclude secrets, credentials, private tokens, hardcoded machine-local home paths, and unverified personal identifiers from finished documentation.
- **Universal Markdown quality:** Enforce every rule in `Universal GFM authoring rules` below as a mandatory deliverable commitment.

## Ordered workflow and handoffs

Execute activities `DAP-01` through `DAP-06` in strict order. Do not skip a step or proceed past an open hold.

| Step ID | Responsible role | Entry condition | Action and decision | Expected output | Next route and recipient |
| --- | --- | --- | --- | --- | --- |
| `DAP-01` | `Author` | Authorized request for a Markdown document file received. | Run `--check-config` and `--resolve-specs` (with `--workspace <dir>` when applicable); read declarative defaults directly from `config/settings.md` (plus workspace override when present). | Validated settings context and resolved JSON `{ root, adapter, catalog }`. | `Author` proceeds to `DAP-02`; on non-zero exit, enter Hold `H-01`. |
| `DAP-02` | `Author` | Valid `{ root, adapter, catalog }` from `DAP-01`. | Read and execute the resolved `adapter` instruction verbatim to perform specification discovery, bind required/conditional/optional content rules, resolve frontmatter, specification-provenance, and projection obligations, and classify staging eligibility. | Specification-binding packet (confirmed contract, metadata/provenance/projection rules, staging eligibility, unresolved-fact inventory). | `Author` proceeds to `DAP-03`; on missing specification or contract failure, enter Hold `H-02`. |
| `DAP-03` | `Author` (with `Requester` for overrides) | Complete binding packet from `DAP-02` with zero open holds. | Follow `Destination selection precedence` below. Verify containment, symlink absence, and collision safety. | Verified target path, authorized containment root, and target file mode (`0600` default). | `Author` proceeds to `DAP-04`; on any unresolved destination, enter Hold `H-03`. |
| `DAP-04` | `Author` | Verified target path from `DAP-03` and bound contract from `DAP-02`. | Draft the document strictly from verified facts, declarative defaults from `settings.md`, and the bound specification contract, keeping unresolved facts explicitly visible and complying with every rule in `Universal GFM authoring rules`. Include `brand.*` only when the `Requester` explicitly asks for branding or the bound contract requires it. | Complete, spec-compliant Markdown draft in memory. | `Author` proceeds to `DAP-05`. |
| `DAP-05` | `Author` | Complete draft from `DAP-04` ready for persistence. | Pipe the UTF-8 draft to `--write-doc` with the root authorized at `DAP-03` (use `../doc-requests` for staging). Apply `--revise` only to an authorized existing revision target or a regular file this execution created and must repair under `H-05`. Verify regular non-symlink status and target file mode. | Persisted deliverable file. | `Author` proceeds to `DAP-06`; on write, permission, or sandbox failure, enter Hold `H-04`. |
| `DAP-06` | `Author` (`Reviewer` if required) | Persisted file from `DAP-05`. | Branch verification by the projection bound at `DAP-02`: (1) standalone and `FM-01` native-surface (`PLAN.md`) projections: run `--check-doc <file> --root <containment-root>` (with `--workspace <dir>` and/or `--markdownlint-config <policy>` when applicable) and record exit `0` plus `markdownlint` status; (2) native `AGENTS.md` projection (`AGENTS-MD@core`, line-1 H1, zero YAML frontmatter): run `--check-agents <file>` (plus `--check-map <file> --root <dataset-root>` when a Passive Compressed Dataset Map is active) and record exit `0`, omitting `--check-doc`; (3) other frontmatter-free native projections (`README.md`, `CHANGELOG.md`, `SKILL.md`, `LICENSE.md`): verify the bound native contract, UTF-8/LF byte hygiene, and active `markdownlint-cli2` policy (exit `0`, or explicit `markdownlint: not-run (unconfigured)`), omitting `--check-doc`. For every applicable mandatory rule the CLI does not cover, record the rule, check performed, and `pass`/`fail`. After all checks pass, run `--write-index` then `--check-index` for staged files. Verify zero unintended dataset mutations and prepare the handoff record. | Verified deliverable, check evidence, and verified staging index when applicable. | Handoff to `Requester` (or `Reviewer` when independent review applies) for completion; on validation failure or missing evidence, enter `H-05`. On index failure, enter `H-04`. |

### Destination selection precedence

Apply this strict order during `DAP-03`:

1. **Explicit authorized path:** When the `Requester` supplies an explicit output path, verify containment in the authorized writable workspace, symlink absence, and exclusion of the specification root and read-only datasets. For a staging-excluded document, enter `H-03` if this path is inside staging.
1. **Sibling staging root (`../doc-requests`):** When no explicit output path is supplied, the bound adapter classifies the document as staging-eligible, and the sibling `../doc-requests` staging directory exists and is authorized, write inside it. Derive the subfolder prefix from an applicable entry in sibling `../doc-operations/INDEX.csv` when present. If the operational catalog is absent, has `0` rows, or lacks an applicable prefix, apply an organization-defined generic taxonomy conforming to [`VP-04`](creator-architecture-description.md#generic-operational-staging-taxonomy-view-vp-04) (`1`–`3` directory levels with `1`–`4` lowercase `kebab-case` words per segment), or enter `H-03` and request an explicit destination path from the `Requester`.
1. **Clarification required:** When no explicit output path is supplied and either no authorized staging directory exists or the bound adapter marks the document excluded from staging, stop at Hold `H-03` and ask the `Requester` for an explicit authorized output path before writing.

### Universal GFM authoring rules

Every document produced under `DAP-04` MUST satisfy these GitHub Flavored Markdown (GFM) rules. A supported native-surface projection supplies its filename.

- **Encoding and line discipline:** Valid UTF-8 with LF line endings only; zero UTF-8 BOM, zero NUL bytes, zero carriage returns, zero literal tab characters, zero trailing spaces outside fenced code blocks, single trailing LF at end of file, and maximum size `1048576` bytes (`1 MiB`).
- **Headings and structure:** Use ATX headings (`#`, `##`, `###`) only; for standalone and `FM-01` native-surface projections (`PLAN.md`), include exactly one H1 matching frontmatter `title` verbatim followed by the bound `Specification ID` marker, whereas frontmatter-free native projections (`AGENTS.md`, `README.md`, `CHANGELOG.md`, `SKILL.md`, `LICENSE.md`) follow their bound native heading and provenance contract without YAML frontmatter; never skip heading levels; omit trailing punctuation on headings; avoid duplicate headings within one document; surround headings, lists, tables, and fenced blocks with single blank lines.
- **Paragraphs and markup purity:** Write single-line paragraphs without hard mid-paragraph wraps; omit raw HTML tags; omit inline linter suppression comments; omit unresolved template placeholders (such as double-brace or brace-percent template tags) outside code examples; wrap angle-bracket placeholders such as `<dir>` in backticks.
- **Lists:** Use `-` for unordered lists and `1.` for ordered lists; indent every nested list level by exactly `4` spaces; keep list-item spacing uniform.
- **Code blocks:** Fence code with triple backticks and an explicit language identifier (such as `bash`, `yaml`, `json`, or `text`); close every fence cleanly; never prefix executable commands with interactive shell prompts (`$` or `#`).
- **Tables:** Use compact GFM pipe tables with leading and trailing pipes, single-space cell padding, and standard `---` separator rows.
- **Links and filenames:** Use portable relative Markdown links contained strictly inside the document root for Layer 1 instructions, and enforce zero inter-document links or sibling filename references inside operational dataset documents (only local `#anchor` links permitted, with a `## Contents` TOC immediately after `Specification ID` above `10,240` bytes or `80` lines and a `30,720`-byte size ceiling); never hardcode machine-local absolute home paths or links that escape containment boundaries. Name standalone files using `2`–`4` lowercase `kebab-case` tokens (maximum `4` tokens) ending in `.md`, or an explicitly governed native-surface filename when mandated by the active contract.
- **Opt-in branding:** Omit `brand.*` ASCII banners, taglines, and website footers unless explicitly requested by the `Requester` or mandated by the active document contract.

### CLI invocation reference

Use the Layer 1 CLI at `<doc-creator-root>/scripts/doc-creator.node.mjs` across `DAP-01`, `DAP-05`, and `DAP-06` (exit `0` = pass, `1` = validation violation, `2` = usage, symlink, permission, filesystem, or unavailable optional-validator failure):

```bash
node <doc-creator-root>/scripts/doc-creator.node.mjs --check-config [--workspace <dir>] [--markdownlint-config <policy>]
node <doc-creator-root>/scripts/doc-creator.node.mjs --resolve-specs [--workspace <dir>] [--specs-root <dir>] [--specs-adapter <file>] [--specs-catalog <relpath>]
node <doc-creator-root>/scripts/doc-creator.node.mjs --write-doc <dest> [--root <dir>] [--config-dir <dir>] [--workspace <dir>] [--mode <0600|0640>] [--revise] [--exception <record>]
node <doc-creator-root>/scripts/doc-creator.node.mjs --check-doc <file...> --root <containment-root> [--dataset-mode] [--workspace <dir>] [--markdownlint-config <policy>]
node <doc-creator-root>/scripts/doc-creator.node.mjs --write-index --root <staging-root>
node <doc-creator-root>/scripts/doc-creator.node.mjs --check-index --root <staging-root>
node <doc-creator-root>/scripts/doc-creator.node.mjs --check-agents <agents-file...>
node <doc-creator-root>/scripts/doc-creator.node.mjs --write-map <agents-file> --root <dataset-root>
node <doc-creator-root>/scripts/doc-creator.node.mjs --check-map <agents-file> --root <dataset-root>
```

`--write-doc` requires `--root` or an explicit `--workspace` as the root. Writes at `--mode 0640` require both `--workspace` and `--exception` under `CPS-008`.

## Holds and abnormal routes

No physical or occupational safety hold applies to documentation authoring; information-security, path-containment, specification-integrity, and fail-closed verification holds below serve as the mandatory operational safety boundary.

| Hold ID | Trigger and observable condition | Release authority and required evidence | Mandatory stop and refusal route |
| --- | --- | --- | --- |
| `H-01` | `--check-config` or `--resolve-specs` exits `1` or `2` (invalid `settings.md`, world-writable config, missing file, or symlinked config/adapter/root). | `Documentation Authority` (or workspace owner for workspace overrides) after repairing configuration and observing exit `0` on both commands. | Stop immediately before `DAP-02`; do not guess settings or fall back to hardcoded paths. |
| `H-02` | Resolved adapter reports zero matching specifications, unresolved candidate overlap, or incompatible specification-library structure. | `Requester` provides written direction identifying an applicable specification or correcting the request scope. `Documentation Authority` resolves catalog incompatibility. | Stop before `DAP-03` until the adapter confirms a matching specification. |
| `H-03` | Destination escapes authorized boundaries, traverses a symlink, collides unexpectedly with an existing file, targets a read-only dataset, or fails `Destination selection precedence`. | `Requester` supplies or approves a clean contained destination path verified free of symlinks and unauthorized overwrites. | Stop before entering `DAP-04`. |
| `H-04` | Atomic file write fails, target file mode cannot be applied, sandbox blocks the target path, or `--write-index` / `--check-index` exits non-zero in staging. | `Author` restores write or index consistency and reruns the applicable checks. `Requester` resolves external access or permission limits. | Halt handoff; never bypass sandbox restrictions or leave an unreported unindexed staging artifact. |
| `H-05` | The required projection validator (`--check-doc`, `--check-agents`, `--check-map`, or active `markdownlint-cli2` policy) exits nonzero, or a mandatory check fails or lacks evidence. | `Author` corrects defects and repeats writing, validation, and conditional indexing. For unavailable configured validation, `Requester` or `Documentation Authority` restores the prerequisite or explicitly reconfigures the policy. | After `2` failed repair passes, stop and escalate to `Requester`. |

### Abnormal recovery routes

1. **Save or atomic write failure:** Verify the prior destination state, report the exact target path and OS error to the `Requester`, and retry only after the filesystem cause is resolved.
1. **Partial unindexed staging write:** If a staging-eligible file persists inside `<staging-root>` but `--write-index` or `--check-index` fails, do not report completion. Inspect the reported catalog error (such as invalid directory depth, disallowed filename segment, or symlink), remediate it inside authorized scope, and repeat `DAP-06` from document validation. After two failed repair attempts, report the exact unindexed file path and error and stop.
1. **Sandbox or access block:** If the runtime environment denies read or write access to an authorized path or required binary, halt dependent steps immediately, report the exact blocked command and path without bypassing access controls, and wait for explicit `Requester` resolution.
1. **Unavailable optional validator:** When no `config/markdownlint.jsonc` policy exists and `--markdownlint-config` is omitted, `--check-doc` runs native checks and explicitly reports `markdownlint: not-run (unconfigured)` (normal pass path). When an external policy IS active and `--check-doc` exits `2`, treat the result as a hard fail-closed hold (`H-05`) and never downgrade silently to native-only verification.

## Completion, records, and maintenance

### Completion and handoff criteria

An authoring execution is complete and ready for handoff to the `Requester` (and `Reviewer` when independent review is established) only when every criterion below holds:

1. The finished document exists as a regular non-symlink file at the verified authorized path with restrictive permissions matching the authorized output mode (`0600` default).
1. If written into `<staging-root>` as a staging-eligible document, `node <doc-creator-root>/scripts/doc-creator.node.mjs --check-index --root <staging-root>` returns exit `0`.
1. The bound projection's required validator passes: `node <doc-creator-root>/scripts/doc-creator.node.mjs --check-doc <file> --root <containment-root>` (with active workspace or external policy flags) returns exit `0` with explicit `markdownlint` outcome (`pass` or `not-run (unconfigured)`) for standalone and `FM-01` native-surface (`PLAN.md`) projections; `node <doc-creator-root>/scripts/doc-creator.node.mjs --check-agents <file>` (plus `--check-map <file> --root <dataset-root>` when a Passive Compressed Dataset Map is active) returns exit `0` for native `AGENTS.md`; or the bound native contract, UTF-8/LF byte hygiene, and active `markdownlint-cli2` policy pass (exit `0`, or explicit `markdownlint: not-run (unconfigured)`) for other frontmatter-free native projections (`README.md`, `CHANGELOG.md`, `SKILL.md`, `LICENSE.md`).
1. Every applicable mandatory rule outside CLI coverage has a recorded passing check.
1. Zero holds (`H-01` through `H-05`) remain open, any unresolved project facts are stated visibly inside the document rather than invented, and the specification root plus read-only operational datasets remain unmodified.

### Required work records

These recording requirements govern future executions of this procedure and do not assert that completed execution records already exist. For every completed or held execution, the `Author` MUST report the following items in the active session summary (or the orchestrating workflow's phase record), keeping verification diagnostics and session notes strictly outside the delivered document file:

- Final deliverable path, destination basis (explicit authorized path vs. sibling staging), and verified file mode.
- Resolved specification adapter path, selected specification identifier, and any `H-02` release authorization granted by the `Requester`.
- Exact verification commands, exit codes, `markdownlint` status (`pass`, `fail`, or `not-run (unconfigured)`), and required non-CLI check evidence.
- Any unresolved facts recorded in the deliverable, open holds, abnormal routes taken, or escalation requests.

Record retention and access control follow the owning workspace's version-control history and authorized output-mode policy.

### Procedure review and change management

The `Documentation Authority` (`maintainer.role` in `../config/settings.md`) owns maintenance of this procedure. Review and revise this document whenever any of the following change triggers occurs:

- `../scripts/doc-creator.node.mjs` changes CLI flags, exit codes, or validation rules.
- `../config/settings.md` changes declarative keys, permission rules, or override precedence.
- Universal GFM authoring rules or Option 2A verification behavior change.
- An abnormal execution reveals an unhandled failure mode or ambiguity in hold authority.

Periodic review follows the interval configured in `document.review_cycle_months` of `../config/settings.md` rather than a duplicated hardcoded calendar schedule. Communicate approved revisions through the package repository's version-control history and changelog.
