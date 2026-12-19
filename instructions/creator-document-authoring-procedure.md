---
title: "Document authoring procedure"
description: >-
  Defines the universal, specification-agnostic standard operating procedure for authoring, validating, and delivering Markdown documentation across portable generator installations. Governs control panel preflight checks, dynamic specification adapter resolution, destination selection precedence, path containment, restrictive file permissions, Layer-owned universal Markdown hygiene, Git-native operational dataset registration, and fail-closed verification with explicit hold and failure recovery routes. Keeps document creation completely independent of concrete specification libraries, host directory layouts, and operational catalog domains. Supports atomic writing, opt-in and first-party repository branding controls, and consistent handoff records across single-role or independently reviewed documentation workflows.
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
  - "An author or agent is creating, revising, or registering a standalone or native-surface Markdown document deliverable."
  - "A workflow must resolve configuration defaults and a specification adapter dynamically without hardcoding host paths or specification collections."
  - "A reviewer is independently verifying a delivered Markdown file produced under this procedure for destination containment, restrictive file permissions, Markdown L1 hygiene, and fail-closed validation."
not_for:
  - "Conversational replies, inline reviews, chat summaries, read-only lookups, audits, or map and catalog checks over existing documentation where no persistent Markdown file deliverable is requested."
  - "Specification-library discovery rules, catalog column schemas, or projection binding delegated to the configured specification adapter."
  - "Governing configuration schema keys, workspace override contracts, or system architecture descriptions."
---

# Document authoring procedure

**Specification ID:** `SOP@core`.

## Contents

- [Purpose and applicability](#purpose-and-applicability)
- [Roles and decision authority](#roles-and-decision-authority)
- [Inputs and readiness](#inputs-and-readiness)
    - [Accepted inputs and prerequisites](#accepted-inputs-and-prerequisites)
    - [Preflight checks and blocking conditions](#preflight-checks-and-blocking-conditions)
    - [Safety limits and work commitments](#safety-limits-and-work-commitments)
- [Ordered workflow and handoffs](#ordered-workflow-and-handoffs)
    - [Destination selection precedence](#destination-selection-precedence)
    - [Universal GFM and Markdown L1 authoring rules](#universal-gfm-and-markdown-l1-authoring-rules)
    - [CLI invocation reference](#cli-invocation-reference)
- [Holds and abnormal routes](#holds-and-abnormal-routes)
    - [Abnormal recovery routes](#abnormal-recovery-routes)
- [Completion, records, and maintenance](#completion-records-and-maintenance)
    - [Completion and handoff criteria](#completion-and-handoff-criteria)
    - [Required work records](#required-work-records)
    - [Procedure review and change management](#procedure-review-and-change-management)

## Purpose and applicability

This standard operating procedure establishes the single, repeatable, specification-agnostic workflow for creating, updating, validating, and delivering Markdown documentation files through the Layer 1 `doc-creator` package. Layer 1 (`doc-creator/`) is the sole authoritative owner of universal Markdown L1 syntax, encoding, byte hygiene, tracked `markdownlint-cli2` policies (`config/markdownlint.jsonc` and `config/markdownlint-readme.jsonc`), and mechanical Markdown verification (`--check-doc`, `--check-markdown`, `--check-agents`, and `--check-map`). Its operational outcome is a verified, specification-governed Markdown file written atomically to an authorized destination or authorized Git-native operational dataset repository, or a documented fail-closed hold when prerequisites, specifications, or permissions are unsatisfied.

- **Trigger:** Any authorized request to create or structurally revise a persistent standalone or native-surface Markdown document file, including requests that supply an explicit destination path or target an authorized operational dataset repository.
- **Process boundary:** Covers the recurring document-authoring workflow from configuration preflight and dynamic specification-adapter resolution through Markdown drafting, containment-checked atomic writing, projection-scoped verification, and conditional operational dataset catalog updates.
- **Execution-time selection rule:** Resolve `<doc-creator-root>` from the active workspace package only when both `<workspace>/.agents/doc-creator/instructions/creator-document-authoring-procedure.md` and `<workspace>/.agents/doc-creator/scripts/doc-creator.node.mjs` exist as real non-symlink files, else from the invoking runtime's installed package root; read declarative defaults directly from `<doc-creator-root>/config/settings.md` (and `<workspace>/.agents/doc-creator/config/settings.md` when present); pass `--workspace <dir>` to `../scripts/doc-creator.node.mjs` whenever executing inside a workspace; resolve the active specification library and adapter strictly at execution time via `--resolve-specs`.
- **Exclusions:** Excludes chat-only replies, inline reviews, conversational summaries, read-only lookups, audits, and direct verification CLI runs (`--check-markdown`, `--check-doc`, `--check-agents`, `--check-map`, `--check-index`, `--check-config`, `--find-spec`) over existing documentation where no document file deliverable is being authored; excludes modifying `<doc-creator-root>` or any read-only specification library; excludes library-specific specification discovery, metadata projection specifics, and dataset placement classification (all delegated to the resolved adapter); excludes declarative settings governance (governed by [creator-control-panel-standard.md](creator-control-panel-standard.md)) and optional Layer 2 Markdown L2 editorial architecture. Ambiguous applicability or scope cases are resolved by the `Requester` or escalated to the `Documentation Authority` declared in `maintainer.role` of `../config/settings.md`.
- **Alternative methods:** No alternative authoring procedure or parallel Markdown L1 standard is designated inside `doc-creator` or operational datasets. Swapping specification libraries changes only `--specs-root`, `--specs-adapter`, and `--specs-catalog` (or the adapter instruction), with zero edits to this procedure.
- **Method edition:** Governed by the active repository revision and package changelog alongside the installed `../scripts/doc-creator.node.mjs --version` tool output rather than duplicated file-local version headers.

## Roles and decision authority

Process ownership inherits the default maintainer declared in `../config/settings.md` (`maintainer.role` and `maintainer.name`), referred to below as the `Documentation Authority`.

| Role | Responsibility | Decision authority | Escalation route |
| --- | --- | --- | --- |
| `Documentation Authority` (`maintainer.role` in `../config/settings.md`) | Accountable process owner for this procedure, declarative settings defaults, tracked Markdown L1 policies, and quality controls. | Approves procedure revisions, settings contract exceptions, and validator-policy reconfigurations. | Escalates unresolved organizational or policy conflicts to the repository owner. |
| `Author` | Executing agent or operator performing preflight checks, adapter invocation, drafting, atomic writing, conditional dataset catalog updates, and verification. | Executes routine workflow steps within authorized write boundaries; MUST NOT waive holds, invent specifications, or override destination containment. | Escalates missing specifications, destination conflicts, or access blocks to the `Requester`; escalates configuration or tooling defects to the `Documentation Authority`. |
| `Requester` (receiving role) | Commissioning user, team, or workflow defining the document's subject, verified facts, and authorized output destination or operational dataset repository. | Authorizes explicit destination paths or dataset repository edits, clarifies missing project facts, resolves scope ambiguity, and provides written direction for missing-specification holds. Only the requesting user may approve a bounded Markdown L1 exception. | Escalates package or configuration defects to the `Documentation Authority`. |
| `Reviewer` (conditional independent check) | Independent verifier engaged only when the receiving workflow requires segregation of duties before acceptance or merge. | Independently audits the finished file and CLI verification output; refuses acceptance if verification fails or holds remain open. | Returns nonconforming outputs to the `Author` and reports unresolved disputes to the `Documentation Authority`. |

A role's participation in an activity MUST NOT be treated as authority to approve or release a hold unless that release right is explicitly assigned above. Silence or inferred intent never releases a hold.

## Inputs and readiness

### Accepted inputs and prerequisites

1. **Authorized request:** A clear request for a persistent Markdown document file stating purpose, intended audience, and any explicit output path, target operational dataset repository, or workspace scope.
1. **Grounded facts:** Verifiable project facts, inspected evidence, and explicit visibility of any unresolved facts (stating each gap, its effect, the resolving action, and the owner when known rather than fabricating values).
1. **Declarative settings (`settings.md`):** A readable, non-symlinked `../config/settings.md` (no world write, declaring all `19` required keys) governed by [creator-control-panel-standard.md](creator-control-panel-standard.md), plus an optional sparse override at `<workspace>/.agents/doc-creator/config/settings.md`, read directly by the `Author` without query scripts or template renderers.
1. **Resolved specification adapter:** A readable, non-symlinked, non-world-writable adapter instruction and specification library resolved dynamically via `../scripts/doc-creator.node.mjs --resolve-specs`.
1. **Runtime and permissions:** Node.js (`node`) available to execute `../scripts/doc-creator.node.mjs`; read-only access to `../config/settings.md`, tracked `../config/markdownlint.jsonc` and `../config/markdownlint-readme.jsonc`, and the resolved specification root/adapter; write access strictly limited to the authorized destination directory or explicitly authorized operational dataset repository. Because Layer 1 ships tracked `config/markdownlint.jsonc` and `config/markdownlint-readme.jsonc`, `markdownlint-cli2` MUST be accessible whenever those policies are active.

### Preflight checks and blocking conditions

Execute these preflight checks before drafting or writing any file:

1. Validate settings, tracked policies, and validator prerequisites with `node <doc-creator-root>/scripts/doc-creator.node.mjs --check-config` (adding `--workspace <dir>` when inside a workspace). Expect exit `0`.
1. Resolve the active specification library with `node <doc-creator-root>/scripts/doc-creator.node.mjs --resolve-specs` (adding `--workspace <dir>` and any explicit `--specs-*` overrides when applicable). Expect exit `0` and deterministic JSON containing `root`, `adapter`, and `catalog`.
1. Read declarative defaults directly from `<doc-creator-root>/config/settings.md` (and `<workspace>/.agents/doc-creator/config/settings.md` when present) using precedence `Task > Workspace override > Host settings`. Never embed concrete instance values into reusable procedure text.
1. Confirm that the target destination lies strictly inside authorized write boundaries, contains zero symlinks, and never writes into the resolved specification root or an unauthorized read-only operational dataset.

Work MUST NOT start if any blocking condition is present:

- `--check-config` or `--resolve-specs` exits non-zero (`1` or `2`).
- No persistent Markdown file deliverable was requested.
- An explicit destination escapes authorized boundaries, traverses a symlink, or targets the specification root or an unauthorized operational directory.
- An active `markdownlint` policy (`config/markdownlint.jsonc`, `config/markdownlint-readme.jsonc`, workspace override, or `--markdownlint-config`) is unreadable, symlinked, world-writable, or missing its `markdownlint-cli2` binary.

### Safety limits and work commitments

- **Read-only preservation:** Treat `<doc-creator-root>`, the resolved specification root, and any operational dataset repository not explicitly authorized for editing as strictly read-only at all times.
- **Execution and privilege boundaries:** Operate strictly through local filesystem checks, authorized destination writes, and local `node` execution of `../scripts/doc-creator.node.mjs` (plus active `markdownlint-cli2` policies invoked fail-closed over stdin without shell interpolation). Perform no network access, no package installation, no privilege escalation (`sudo` or `root`), no fenced snippet execution, and no unrequested repository commits.
- **Restrictive permissions and atomic writes:** Create missing destination directories within authorized scope at mode `0700` and write finished files atomically at default mode `0600` (or `0640` only under a verified committed `CPS-003` exception) so failed writes never corrupt existing targets or expose secrets.
- **Confidentiality and portability:** Exclude secrets, credentials, private tokens, hardcoded machine-local home paths, and unverified personal identifiers from finished documentation.
- **Universal Markdown L1 quality and source preservation:** Enforce every rule in [Universal GFM and Markdown L1 authoring rules](#universal-gfm-and-markdown-l1-authoring-rules) below as a mandatory deliverable commitment. Verification MUST leave checked source bytes unchanged (`fix: false`).

## Ordered workflow and handoffs

Execute activities `DAP-01` through `DAP-06` in strict order. Do not skip a step or proceed past an open hold.

| Step ID | Responsible role | Entry condition | Action and decision | Expected output | Next route and recipient |
| --- | --- | --- | --- | --- | --- |
| `DAP-01` | `Author` | Authorized request for a persistent Markdown document file received. | Run `--check-config` and `--resolve-specs` (with `--workspace <dir>` when applicable); read declarative defaults directly from `config/settings.md` (plus workspace override when present). | Validated settings context and resolved JSON `{ root, adapter, catalog }`. | `Author` proceeds to `DAP-02`; on non-zero exit, enter Hold `H-01`. |
| `DAP-02` | `Author` | Valid `{ root, adapter, catalog }` from `DAP-01`. | Read and execute the resolved `adapter` instruction verbatim (using `--find-spec` for compact Tier-2 lookup without loading full JSON catalogs) to bind required/conditional/optional content rules, frontmatter/provenance/projection obligations, Layer-2 override rules, and dataset placement classification. | Specification-binding packet (confirmed contract, metadata/provenance/projection rules, placement classification, unresolved-fact inventory). | `Author` proceeds to `DAP-03`; on missing specification or contract failure, enter Hold `H-02`. |
| `DAP-03` | `Author` (with `Requester` for overrides) | Complete binding packet from `DAP-02` with zero open holds. | Follow [Destination selection precedence](#destination-selection-precedence) below. Verify containment, symlink absence, and collision safety. | Verified target path, authorized containment root, and target file mode (`0600` default). | `Author` proceeds to `DAP-04`; on any unresolved destination, enter Hold `H-03`. |
| `DAP-04` | `Author` | Verified target path from `DAP-03` and bound contract from `DAP-02`. | Draft the document strictly from verified facts, declarative defaults from `settings.md`, and the bound specification contract, keeping unresolved facts explicitly visible and complying with every rule in [Universal GFM and Markdown L1 authoring rules](#universal-gfm-and-markdown-l1-authoring-rules). Apply `brand.*` per `CPS-010` (automatic on first-party repository-root `README.md` absent explicit opt-out; strictly opt-in elsewhere). | Complete, spec-compliant Markdown draft in memory. | `Author` proceeds to `DAP-05`. |
| `DAP-05` | `Author` | Complete draft from `DAP-04` ready for persistence. | Pipe the UTF-8 draft to `--write-doc` with the containment root authorized at `DAP-03`. Apply `--revise` only to an authorized existing revision target or a regular file this execution created and must repair under `H-05`. Verify regular non-symlink status and target file mode. | Persisted deliverable file. | `Author` proceeds to `DAP-06`; on write, permission, or sandbox failure, enter Hold `H-04`. |
| `DAP-06` | `Author` (`Reviewer` if required) | Persisted file from `DAP-05`. | Branch verification by the projection bound at `DAP-02`: (1) standalone and `FM-01` frontmatter-bearing projections (including `PLAN.md` when carrying `FM-01`): run `--check-doc <file> --root <containment-root>` (adding `--dataset-mode` for operational dataset leaves, plus `--workspace <dir>` or `--markdownlint-config <policy>` when applicable) and record exit `0` plus `markdownlint` status; (2) native `AGENTS.md` (`AGENTS-MD@core`, line-1 H1, zero YAML frontmatter): run `--check-agents <file>` (plus `--check-map <file> --root <dataset-root>` when a Passive Compressed Dataset Map is active) and record exit `0`, omitting `--check-doc`; (3) native `README.md` (`README@core`, line-1 H1, zero YAML frontmatter): run `--check-markdown --profile readme <file>` and record exit `0`; (4) all other frontmatter-free native projections (`CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `SKILL.md`, `LICENSE.md`, and any other spec-defined native surface): run `--check-markdown <file>` and record exit `0`. For every applicable mandatory rule the CLI does not cover, record the rule, check performed, and `pass`/`fail`. When authoring directly inside an authorized operational dataset repository, run `--write-index --root <dataset-root>` then `--check-index --root <dataset-root>` (and `--write-map` / `--check-map` when an authorized hub is in scope) after all checks pass. | Verified deliverable, check evidence, and verified dataset index/map when applicable. | Handoff to `Requester` (or `Reviewer` when independent review applies) for completion; on validation failure or missing evidence, enter `H-05`. On index failure, enter `H-04`. |

### Destination selection precedence

Apply this strict order during `DAP-03`:

1. **Explicit authorized path:** When the `Requester` supplies an explicit output path, verify containment in the authorized writable workspace, symlink absence, and exclusion of the specification root and unauthorized read-only datasets. For a dataset-excluded document (control registers, evidence reports, native surfaces, or Layer 1 files), enter `H-03` if this path targets an operational dataset tree.
1. **Authorized Git-native operational dataset repository:** When authoring or revising a dataset-eligible operational document directly inside an explicitly authorized operational dataset repository (using Git branches and diffs rather than a separate staging inbox), derive the subfolder prefix from an applicable entry in `<dataset-root>/INDEX.csv` when present. If `<dataset-root>/INDEX.csv` is absent, empty, or lacks an applicable prefix, apply the organization taxonomy conforming to [`VP-04`](creator-architecture-description.md#generic-operational-dataset-taxonomy-view-vp-04) (`1`–`3` directory levels with `1`–`4` lowercase `kebab-case` words per segment), or enter `H-03` to confirm the exact path with the `Requester`.
1. **Clarification required:** When no explicit output path or authorized operational dataset destination is supplied, stop at Hold `H-03` and ask the `Requester` for an explicit authorized output path before writing.

### Universal GFM and Markdown L1 authoring rules

Layer 1 (`doc-creator/`) is the sole owner of universal Markdown L1 syntax and mechanical lint compliance. Every document produced under `DAP-04` (and every general workspace Markdown file checked under `--check-markdown`) MUST satisfy these rules:

- **Encoding and byte discipline:** Valid UTF-8 with LF line endings only; zero UTF-8 BOM, zero NUL bytes, zero carriage returns, zero literal tab characters anywhere including inside fenced code blocks (`MD010.code_blocks: true`), zero trailing ASCII spaces outside fenced code blocks and on fence delimiter lines (`MD009.code_blocks: false`), zero trailing whitespace in YAML frontmatter, single final LF at end of file (`MD047`), and maximum size `1048576` bytes (`1 MiB`).
- **Native lint policy compliance:** Pass every rule enabled in the active tracked policy without rewriting or suppressing rule settings (`noInlineConfig: true`, `fix: false`): `config/markdownlint.jsonc` for standalone, operational dataset, and general workspace Markdown, or `config/markdownlint-readme.jsonc` for native `README.md` (`README@core`) files.
- **Headings and structure:** Use ATX headings (`#`, `##`, `###`) only; for standalone and `FM-01` frontmatter-bearing projections (`PLAN.md`), include exactly one H1 matching frontmatter `title` verbatim followed by the bound `Specification ID` marker, whereas frontmatter-free native projections (`AGENTS.md`, `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `SKILL.md`, `LICENSE.md`, and other spec-defined native surfaces) follow their bound native heading contract without YAML frontmatter; never skip heading levels; omit trailing punctuation on headings; avoid duplicate sibling headings under the same parent section (`MD024.siblings_only: true`); surround headings, lists, tables, and fenced blocks with single blank lines.
- **Paragraphs, directives, and markup purity:** Write single-line paragraphs without hard mid-paragraph wraps; omit inline `markdownlint-disable`, `markdownlint-enable`, `markdownlint-configure-file`, `markdownlint-capture`, and `markdownlint-restore` directives outside literal code blocks; omit raw HTML tags and HTML comments everywhere except the exact Passive Compressed Dataset Map delimiters in mapped `AGENTS.md` hubs and the bounded safe Git-host HTML subset (`<details>`, `<summary>`, `<picture>`, `<source>`, `<img>`, `<p>`, `<div>`) plus GFM callout alerts (`> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`) permitted strictly on native `README.md` projections under `config/markdownlint-readme.jsonc`; omit unresolved template placeholders (such as double-brace or brace-percent tags) outside code examples; wrap angle-bracket placeholders such as `<dir>` in backticks.
- **Lists:** Use `-` for unordered lists and `1.` for ordered lists; indent every nested list level by exactly `4` spaces; keep list-item spacing uniform.
- **Code blocks:** Fence code with triple backticks and an explicit language identifier (such as `bash`, `yaml`, `json`, or `text`); close every fence cleanly before EOF; never prefix executable commands with interactive shell prompts (`$` or `#`, `MD014`).
- **Tables:** Use compact GFM pipe tables (`MD060.style: "compact"`) with leading and trailing pipes, single-space cell padding, and standard `---` separator rows.
- **Links, dataset isolation, and filenames:** Use portable relative Markdown links contained strictly inside the document root for Layer 1 instructions, and enforce zero inter-document links, zero sibling filename references, zero foreign body rule-ID prefixes, zero `../` traversal (including inside fenced blocks), a `## Contents` TOC immediately after `Specification ID` above `10,240` bytes or `80` lines, and a `30,720`-byte size ceiling inside operational dataset documents (`--dataset-mode`); never hardcode machine-local absolute home paths or links that escape containment boundaries. Name standalone files using `2`–`4` lowercase `kebab-case` tokens (maximum `4` tokens) ending in `.md`, or an explicitly governed native-surface filename when mandated by the active contract.
- **Branding discipline (`CPS-010`):** Omit `brand.*` ASCII banners, taglines, and website footers by default unless explicitly requested by the `Requester` or mandated by the bound contract—specifically, first-party repository-root `README.md` (`README@core` native projection) automatically projects declared `Organization and Branding` keys (`organization`, `brand.ascii`, `brand.tagline`, `brand.website`) from `config/settings.md` absent an explicit opt-out, while subpackages, unbranded projects, and third-party repositories omit branding headers and preserve existing rights.
- **Verification scope and source preservation:** Route specification-governed standalone documents to `--check-doc`, native `AGENTS.md` to `--check-agents` (+ `--check-map`), native `README.md` to `--check-markdown --profile readme`, and general/other native Markdown to `--check-markdown`. Verification MUST inspect `100%` of the declared file inventory, leave source bytes unchanged, execute zero snippets, and perform zero network access.

**Markdown L1 exceptions.** For each request, the `Author` records six fields in the authorized conversation or external change record, outside the document under review. Record the criterion by its rule label and specific requirement, the exact document and revision, technical rationale, bounded scope, compensating controls and expiry date or review trigger. Technical review grants no approval. File permissions and configuration follow their separate controls. All required checks and holds remain in force.

The `Author` evaluates the claim in order and stops at the first matching case.

1. **Protected rule:** Reject any waiver of security boundaries, source rights or the ban on inline lint suppression, even with approval (`fail-closed`).
1. **Undecided request:** Escalate to the requesting user (`escalate-to-authority`). Keep enforcing the rule and reassess from the first case after a written decision.
1. **Valid approval:** Apply the exception only if the requesting user explicitly approved it in the external record with all six fields, the document and revision fall within scope, and neither expiry nor a review trigger has been reached (`pass` within that scope only).
1. **All other claims:** Reject the exception and enforce the rule (`fail-closed`).

### CLI invocation reference

Use the Layer 1 CLI at `<doc-creator-root>/scripts/doc-creator.node.mjs` across `DAP-01`, `DAP-02`, `DAP-05`, and `DAP-06` (exit `0` = pass, `1` = validation violation, `2` = usage, symlink, permission, filesystem, or unavailable configured-validator failure):

```bash
node <doc-creator-root>/scripts/doc-creator.node.mjs --check-config [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <policy>]
node <doc-creator-root>/scripts/doc-creator.node.mjs --resolve-specs [--workspace <dir>] [--specs-root <dir>] [--specs-adapter <file>] [--specs-catalog <relpath>]
node <doc-creator-root>/scripts/doc-creator.node.mjs --find-spec [--id <spec-id>] [--family <family>] [--query <text>] [--limit <n>] [--workspace <dir>] [--specs-root <dir>]
node <doc-creator-root>/scripts/doc-creator.node.mjs --write-doc <dest> [--root <dir>] [--config-dir <dir>] [--workspace <dir>] [--mode <0600|0640>] [--revise] [--exception <record>]
node <doc-creator-root>/scripts/doc-creator.node.mjs --check-doc <file...> [--root <containment-root>] [--operational-root <dir>] [--dataset-mode] [--workspace <dir>] [--markdownlint-config <policy>]
node <doc-creator-root>/scripts/doc-creator.node.mjs --check-markdown <file...> [--profile <default|readme>] [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <policy>]
node <doc-creator-root>/scripts/doc-creator.node.mjs --write-index --root <dataset-root>
node <doc-creator-root>/scripts/doc-creator.node.mjs --check-index --root <dataset-root>
node <doc-creator-root>/scripts/doc-creator.node.mjs --check-agents <agents-file...>
node <doc-creator-root>/scripts/doc-creator.node.mjs --write-map <agents-file> --root <dataset-root>
node <doc-creator-root>/scripts/doc-creator.node.mjs --check-map <agents-file> --root <dataset-root>
```

`--write-doc` requires `--root` or an explicit `--workspace` as the containment root. Writes at `--mode 0640` require both `--workspace` and a committed `--exception` record under `CPS-008`. `--check-doc`, `--check-markdown`, `--resolve-specs`, and `--find-spec` operate cleanly without requiring git-ignored `config/settings.md`.

## Holds and abnormal routes

No physical or occupational safety hold applies to documentation authoring; information-security, path-containment, specification-integrity, and fail-closed verification holds below serve as the mandatory operational safety boundary.

| Hold ID | Trigger and observable condition | Release authority and required evidence | Mandatory stop and refusal route |
| --- | --- | --- | --- |
| `H-01` | `--check-config` or `--resolve-specs` exits `1` or `2` (missing key in `settings.md`, invalid `review_cycle_months`, world-writable config/spec catalog, missing file, or symlinked ancestor/config/adapter/root). | `Documentation Authority` (or workspace owner for workspace overrides) after repairing configuration/permissions and observing exit `0` on both commands. | Stop immediately before `DAP-02`; do not guess settings or fall back to hardcoded paths. |
| `H-02` | Resolved adapter reports zero matching specifications, unresolved candidate overlap, or incompatible specification-library structure. | `Requester` provides written direction identifying an applicable specification or correcting the request scope. `Documentation Authority` resolves catalog incompatibility. | Stop before `DAP-03` until the adapter confirms a matching specification. |
| `H-03` | Destination escapes authorized boundaries, traverses a symlink, collides unexpectedly with an existing file, targets an unauthorized read-only dataset, or fails [Destination selection precedence](#destination-selection-precedence). | `Requester` supplies or approves a clean contained destination path verified free of symlinks and unauthorized overwrites. | Stop before entering `DAP-04`. |
| `H-04` | Atomic file write fails, target file mode cannot be applied, sandbox blocks the target path, or `--write-index` / `--check-index` / `--write-map` / `--check-map` exits non-zero in an authorized operational dataset. | `Author` restores write or index/map consistency and reruns the applicable checks. `Requester` resolves external access or permission limits. | Halt handoff; never bypass sandbox restrictions or leave an unreported unindexed dataset artifact. |
| `H-05` | The required projection validator (`--check-doc`, `--check-markdown`, `--check-agents`, `--check-map`, or active `markdownlint-cli2` policy) exits non-zero, or a mandatory check fails or lacks evidence. | `Author` corrects defects and repeats writing, validation, and conditional indexing. For unavailable configured validation (`exit 2`), `Requester` or `Documentation Authority` restores the prerequisite or explicitly reconfigures the policy. | After `2` failed repair passes, stop and escalate to `Requester`. |

### Abnormal recovery routes

1. **Save or atomic write failure:** Verify the prior destination state, report the exact target path and OS error to the `Requester`, and retry only after the filesystem cause is resolved.
1. **Partial unindexed dataset write:** If a dataset-eligible file persists inside an authorized `<dataset-root>` but `--write-index` or `--check-index` fails, do not report completion. Inspect the reported catalog error (such as invalid directory depth, disallowed filename segment, stray non-Markdown file, or symlink), remediate it inside authorized scope, and repeat `DAP-06` from document validation. After two failed repair attempts, report the exact unindexed file path and error and stop.
1. **Sandbox or access block:** If the runtime environment denies read or write access to an authorized path or required binary, halt dependent steps immediately, report the exact blocked command and path without bypassing access controls, and wait for explicit `Requester` resolution.
1. **Unavailable configured validator:** When `--check-doc` runs against an isolated custom `--config-dir` with no `markdownlint.jsonc` policy and `--markdownlint-config` is omitted, it explicitly reports `markdownlint: not-run (unconfigured)`. Whenever tracked `config/markdownlint.jsonc`, `config/markdownlint-readme.jsonc`, a workspace override, `--markdownlint-config`, or `--check-markdown` is active and exits `2`, treat the result as a hard fail-closed hold (`H-05`) and never downgrade silently.

## Completion, records, and maintenance

### Completion and handoff criteria

An authoring execution is complete and ready for handoff to the `Requester` (and `Reviewer` when independent review is established) only when every criterion below holds:

1. The finished document exists as a regular non-symlink file at the verified authorized path with restrictive permissions matching the authorized output mode (`0600` default).
1. If written inside an authorized operational dataset repository, `node <doc-creator-root>/scripts/doc-creator.node.mjs --check-index --root <dataset-root>` returns exit `0` (and `--check-map` returns exit `0` whenever a bound hub is in scope).
1. The bound projection's required validator passes with exit `0`: `--check-doc <file> --root <containment-root>` (with `--dataset-mode` for operational dataset leaves) for standalone and `FM-01` frontmatter-bearing projections (`PLAN.md`); `--check-agents <file>` (plus `--check-map` when mapped) for native `AGENTS.md`; `--check-markdown --profile readme <file>` for native `README.md`; or `--check-markdown <file>` for all other frontmatter-free native projections.
1. Every applicable mandatory rule outside CLI coverage has a recorded passing check, and checked source bytes remain unmodified.
1. Zero holds (`H-01` through `H-05`) remain open, any unresolved project facts are stated visibly inside the document rather than invented, and the specification root plus unauthorized operational datasets remain unmodified.

### Required work records

These recording requirements govern future executions of this procedure and do not assert that completed execution records already exist. For every completed or held execution, the `Author` MUST report the following items in the active session summary (or the orchestrating workflow's phase record), keeping verification diagnostics and session notes strictly outside the delivered document file:

- Final deliverable path, destination basis (explicit authorized path vs. authorized operational dataset repository), and verified file mode.
- Resolved specification adapter path, selected specification identifier, and any `H-02` release authorization granted by the `Requester`.
- Exact verification commands, exit codes, `markdownlint` profile/status (`pass`, `fail`, or `not-run (unconfigured)`), and required non-CLI check evidence.
- Any unresolved facts recorded in the deliverable, open holds, abnormal routes taken, or escalation requests.

Record retention and access control follow the owning workspace's version-control history and authorized output-mode policy.

### Procedure review and change management

The `Documentation Authority` (`maintainer.role` in `../config/settings.md`) owns maintenance of this procedure. Review and revise this document whenever any of the following change triggers occurs:

- The Markdown renderer, verification engine (`../scripts/doc-creator.node.mjs`) or either lint policy (`../config/markdownlint.jsonc` or `../config/markdownlint-readme.jsonc`) changes.
- `../config/settings.md` changes declarative keys, permission rules or override precedence.
- Universal GFM / Markdown L1 authoring rules or verification behavior change.
- An abnormal execution reveals an unhandled failure mode or ambiguity in hold authority.

Periodic review follows the interval configured in `document.review_cycle_months` of `../config/settings.md` rather than a duplicated hardcoded calendar schedule. Communicate approved revisions through the package repository's version-control history and changelog.
