---
title: "Two-layer documentation system architecture description"
description: >-
  Describes the organizing two-layer architecture separating the portable document generator plane from the operational guidance plane. Presents structural decomposition, decoupled authoring behavior, unified control panel configuration boundaries, zero-dependency verification tooling, sole Layer ownership of universal Markdown linting, and the generic operational dataset taxonomy contract through explicit stakeholder viewpoints. Explains how dynamic specification adapter indirection enables specification-library swappability while eliminating circular runtime dependencies between document creation and operational lookup. Records cross-view correspondence assessments, key architectural design tradeoffs, runtime assumptions, and downstream change implications.
topics:
  - "architecture-description"
  - "two-layer-architecture"
  - "document-generator"
  - "specification-decoupling"
  - "control-panel"
  - "operational-taxonomy"
  - "cross-view-consistency"
  - "architectural-decisions"
use_when:
  - "An architect, integrator, or reviewer needs to inspect layer boundaries, authoring control flow, configuration separation, and tooling allocation."
  - "An operational author is organizing operational dataset documents under the generic operational taxonomy contract without mixing generator instructions or Markdown source linting."
  - "A maintainer is evaluating the cross-view impact of swapping specification libraries or changing layer interfaces."
not_for:
  - "Implementing low-level parser, validator, or command-line module code inside the generator tooling."
  - "Executing the step-by-step document authoring procedure or specification-catalog lookup workflow."
  - "Defining granular key-level validation criteria or exception rules for configuration files."
---

# Two-layer documentation system architecture description

**Specification ID:** `ARCHITECTURE-DESCRIPTION@core`.

## Contents

- [Entity, scope, and basis](#entity-scope-and-basis)
- [Stakeholders, concerns, and drivers](#stakeholders-concerns-and-drivers)
    - [Binding constraints versus design preferences](#binding-constraints-versus-design-preferences)
- [Viewpoint choices](#viewpoint-choices)
- [Architecture views](#architecture-views)
    - [Structural view (`VP-01`)](#structural-view-vp-01)
    - [Behavioral authoring view (`VP-02`)](#behavioral-authoring-view-vp-02)
    - [Configuration and tooling view (`VP-03`)](#configuration-and-tooling-view-vp-03)
    - [Generic operational dataset taxonomy view (`VP-04`)](#generic-operational-dataset-taxonomy-view-vp-04)
- [Cross-view consistency and decisions](#cross-view-consistency-and-decisions)
    - [Cross-view correspondence assessments](#cross-view-correspondence-assessments)
    - [Key architectural decisions and tradeoffs](#key-architectural-decisions-and-tradeoffs)
- [Limitations and change implications](#limitations-and-change-implications)
    - [Scope boundaries and external extensions](#scope-boundaries-and-external-extensions)
    - [Assumptions, model limits, and architectural risks](#assumptions-model-limits-and-architectural-risks)
    - [Change implications and decision route](#change-implications-and-decision-route)

## Entity, scope, and basis

- **Primary entity:** The portable two-layer documentation and operational-guidance architecture separating **Layer 1 (Document Generator)** in `doc-creator/` from **Layer 2 (Operational Guidance Plane)** integrated through sibling conventions, Git-native authoring, and CLI flags.
- **Boundary and environment:** Operates inside a portable package root (workspace-local or user-installed, resolved dynamically without hardcoded user-home paths) in any environment providing a Node.js ESM runtime and `markdownlint-cli2`. Consumes configured read-only specification collections and emits verified standalone, native-surface, or operational dataset Markdown files inside authorized write boundaries.
- **Described configuration and maturity:** Package architecture (`2.1.0`, first-party semantic versioning starting at `1.0.0`; `0.x` identifiers are reserved and prohibited). Layer 1 (`doc-creator/` paired with a sibling or CLI-specified specification library) is self-contained and operational; external sibling operational datasets (such as `../doc-operations/` or adopting organization dataset repositories) integrate strictly through header-driven catalog detection, CLI flags, and documented interface boundaries, while declarative instance defaults live in Git-ignored `config/settings.md`.
- **Purpose and intended audience:** Gives the `Documentation Authority`, architects, document authors, skill maintainers, integrators, and reviewers a coherent architectural baseline defining layer boundaries, runtime authoring flow, configuration separation, sole Layer 1 Markdown L1 ownership, tooling allocation, and the generic operational dataset taxonomy contract.
- **Controlling architectural basis:**

| Basis area | Governing source | Status | Architectural effect |
| --- | --- | --- | --- |
| Generator isolation | Layer 1 package contract (`doc-creator/`) | Active | Keeps the autonomous document generator decoupled from immutable specification libraries and from organization-specific operational datasets. |
| Declarative settings and tracked policies | [creator-control-panel-standard.md](creator-control-panel-standard.md) | Active | Centralizes Git-ignored instance defaults in `config/settings.md` (templated by `config/settings.example.md`) alongside tracked `config/markdownlint.jsonc`, `config/markdownlint-readme.jsonc`, and `config/licenses/`. |
| Zero-dependency verification and Markdown L1 ownership | `../scripts/doc-creator.node.mjs` (`2.1.0`, Option 2A) | Active | Provides pure Node.js ESM verification (`--check-doc`, `--check-markdown [--profile readme]`, `--check-agents`, `--check-map`, `--check-index`, `--check-coherence`, `--find-spec`) using `node:*` built-ins only, paired with fail-closed `markdownlint-cli2` stdin execution and sole Layer 1 ownership of universal Markdown L1 hygiene. |
| Authoring workflow and adapter contract | [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md) and [creator-doc-specs-instruction.md](creator-doc-specs-instruction.md) | Active | Separates specification-agnostic authoring steps from dynamically resolved specification-library adapters with explicit Layer-2 operational override precedence and compact `--find-spec` lookup. |
| Generic operational dataset contract | `VP-04` below | Active | Defines structural `1`–`3` level `kebab-case` directory grammar, Git-native direct dataset authoring, and strict plane exclusions while leaving concrete domain naming to each adopting organization's operational catalog. |

- **Exclusions:** Excludes code-level module internals and parser algorithms of `doc-creator/scripts/doc-creator.node.mjs`; excludes authoring concrete operational documents inside an adopting organization's operational dataset; excludes Layer 2 non-Markdown language verifiers (`bash`, `python`, `data`, `html-css`, `typescript`); excludes host-specific deployment runbooks.

## Stakeholders, concerns, and drivers

| Stakeholder role | Primary concerns | Architectural drivers and implications |
| --- | --- | --- |
| `Documentation Authority` (`maintainer.role` in `../config/settings.md`) | Governance integrity, single source of truth, fail-closed checks, and preventing authoring/operational layer drift. | Requires strict structural separation between Layer 1 and Layer 2, sole Layer 1 Markdown L1 ownership, full 19-key settings validation, and unambiguous operational dataset exclusions. |
| `Author` (AI agent or operator) | Deterministic, repeatable authoring without circular lookups, context bloat (`240` KiB JSON catalogs), host-path fragility, or specification ambiguity. | Drives a direct authoring control flow (`creator-document-authoring-procedure.md` -> resolved adapter -> `--find-spec`) with direct `settings.md` reading and dynamic CLI path resolution. |
| `Requester` (commissioning user or workflow) | Spec-governed, portable deliverables written strictly inside authorized boundaries with clean native `README.md` branding and formatting. | Drives explicit write containment, restrictive `0600` default output mode, tracked `markdownlint-readme.jsonc` profile, and `CPS-010` branding boundaries. |
| `Operational Reader` and `Skill Maintainer` | Fast, noise-free operational lookup and predictable placement of reusable operational standards without generator clutter or Markdown L1 duplication. | Drives strict exclusion of Layer 1 generator files, specification libraries, and Markdown L1 syntax rules from operational catalogs (while optionally retaining Markdown L2 editorial architecture), paired with a uniform `1`–`3` level `kebab-case` taxonomy grammar. |
| `Reviewer` and `Integrator` | Independent auditability, zero external runtime dependencies, reproducible cold-start clones, and portable configuration separation. | Drives pure Node.js ESM Option 2A tooling, tracked `markdownlint*.jsonc` and `config/licenses/`, decoupled `--check-doc`/`--check-markdown` execution without `settings.md`, and single-adapter specification indirection. |

### Binding constraints versus design preferences

- **Binding constraints:** Zero hardcoded machine-local user-home paths or personal/organization instance literals inside reusable `doc-creator/` files; zero external npm runtime dependencies in Layer 1; strict read-only preservation of specification libraries; fail-closed exit behavior on missing/invalid settings keys, full-ancestor symlinks, world-writable config/spec/policy files (`mode & 0o002 !== 0`), path traversal, broken Dispatch paths, or unavailable configured validators; English authoring across package artifacts; first-party versioning `>= 1.0.0`; `0600` authored outputs by default (`0640` only under a verified committed `CPS-003` exception bound to base host `maintainer.role` and `document.review_cycle_months`).
- **Design preferences:** Compact single-file CLI entry (`doc-creator.node.mjs`) with cohesive internal classes and native `node:test` regression suite (`doc-creator.test.mjs`); lowercase `kebab-case` `2`–`4` token `.md` document naming (`^[a-z][a-z0-9]*(?:-[a-z0-9]+){1,3}\.md$`); neutral tracked `config/settings.example.md` separated from Git-ignored `config/settings.md`; uniform `1`–`3` segment lowercase `kebab-case` operational directory hierarchy.

## Viewpoint choices

Four viewpoints address the stated stakeholder concerns at the system architectural abstraction level:

| Viewpoint ID | Name | Concerns addressed | Intended audience | Notation and interpretation rules |
| --- | --- | --- | --- | --- |
| `VP-01` | Structural Decomposition Viewpoint | Layer boundaries, package ownership, tracked vs. ignored config assets, and read/write permissions. | Architects, reviewers, integrators, security auditors | Indented text hierarchy (`text` block) denotes package containment; bracketed tags `[Layer 1]` and `[Layer 2 / External]` denote plane ownership; paired allocation table defines read/write authority. |
| `VP-02` | Behavioral Authoring Pipeline Viewpoint | End-to-end authoring control flow, dynamic specification adapter indirection, compact `--find-spec` lookup, and projection-routed verification. | Authors, skill maintainers, reviewers | Directed flow diagram (`text` block) uses `-->` for mandatory control flow and `..>` with bracketed `[condition]` labels for conditional data and output paths; paired interface table defines boundary constraints. |
| `VP-03` | Configuration and Tooling Allocation Viewpoint | Control Panel allocation, Option 2A Node.js-first Layer 1 verification, and sole Layer 1 Markdown L1 ownership. | `Documentation Authority`, DevOps engineers, Layer 2 integrators | Allocation tables classify components as `Active (Layer 1)`, `Tracked policy (Layer 1)`, `Required external`, or `External (Layer 2)`. |
| `VP-04` | Generic Operational Dataset Taxonomy Viewpoint | Structural directory grammar, Git-native dataset authoring, catalog-driven discovery, and mandatory plane exclusions without hardcoded organization folders. | `Documentation Authority`, operational authors, operational catalog consumers | Structural contract table defining level depth, naming grammar, catalog-driven discovery, and mandatory exclusions. |

## Architecture views

All four views below describe the `2.1.0` architecture of `doc-creator` and its external Layer 1 and Layer 2 integration boundaries. When a view summarizes detailed procedural, adapter, or schema obligations, the linked controlling documents in `doc-creator/instructions/` take precedence for fine-grained rules.

### Structural view (`VP-01`)

Represented entity and scope: Standalone `doc-creator/` package layout and external Layer 1 / Layer 2 sibling conventions (version `2.1.0`).

```text
<doc-creator-root>/                              # [Layer 1] Autonomous, portable document generator package
├── config/
│   ├── settings.example.md                      # [Layer 1] Tracked neutral declarative settings template
│   ├── settings.md                              # [Layer 1] Local active declarative settings SSOT (Git-ignored)
│   ├── markdownlint.jsonc                       # [Layer 1] Tracked universal Markdown L1 policy (MD009.code_blocks: false)
│   ├── markdownlint-readme.jsonc                # [Layer 1] Tracked native README@core policy (bounded HTML + GFM alerts)
│   └── licenses/                                # [Layer 1] Tracked neutral SPDX license templates (e.g., MIT)
├── instructions/
│   ├── creator-document-authoring-procedure.md  # Spec-agnostic authoring SOP + universal Markdown L1 rules (SOP@core)
│   ├── creator-doc-specs-instruction.md         # Default specification-catalog adapter + Layer-2 overrides (WORK-INSTRUCTION@core)
│   ├── creator-control-panel-standard.md        # Declarative settings & policy governance standard (STANDARD@core)
│   └── creator-architecture-description.md      # This two-layer architecture description
└── scripts/
    ├── doc-creator.node.mjs                     # Pure zero-dep Node.js ESM CLI v2.1.0 (Option 2A)
    └── doc-creator.test.mjs                     # Native node:test positive and negative regression suite

External sibling conventions (overridable via CLI flags):
├── ../doc-specs/                                # [Layer 1 External] Read-only specification library + INDEX.csv
├── ../doc-operations/                           # [Layer 2 External, optional] Git-native operational dataset + INDEX.csv
└── <entrypoint-skills-and-hub>/                 # [External, optional] Operational hub (AGENTS.md) and portable skills
```

| Architectural element | Layer allocation | Architectural responsibility | Runtime access boundary |
| --- | --- | --- | --- |
| `<doc-creator-root>/` | Layer 1 | Self-contained generator engine owning tracked Markdown L1 policies, tracked neutral license templates, declarative settings template/config, four governing instructions, CLI, and regression suite. | Strictly read-only during document authoring. |
| `../doc-specs/` (or `--specs-root`) | Layer 1 (external library) | Immutable read-only specification collection indexed by `INDEX.csv` (`family,type,title,path,summary`), queried via `--find-spec` and interpreted by the resolved adapter. | Strictly read-only to all authoring and validation workflows; resolved dynamically via `--resolve-specs`. |
| Operational dataset repo (such as `../doc-operations/`) | Layer 2 (optional external) | Active Git-native operational guidance dataset indexed by 4-column `INDEX.csv` (`domain,title,path,summary`), authored directly on Git branches when explicitly authorized. | Read-only during lookup; writable only when explicitly authorized for dataset-eligible authoring. |
| Operational dataset hub (`AGENTS.md`) | Layer 2 entrypoint (external) | Thin hub embedding the synthesized Passive Compressed Dataset Map (`--write-map` / `--check-map`) and fail-closed `Hub Composition Dispatch` table with `INDEX.csv` fallback for direct 1-hop leaf retrieval. | Read-only operational routing; explicitly excludes `<doc-creator-root>/` and `../doc-specs/` as operational guidance. |

### Behavioral authoring view (`VP-02`)

Represented entity and scope: End-to-end document authoring execution flow and specification-library swappability boundary (version `2.1.0`).

```text
Requester
  --> creator-document-authoring-procedure.md (spec-agnostic SOP + universal Markdown L1 rules)
        --> direct read: config/settings.md (+ optional <workspace>/.agents/doc-creator/config/settings.md)
        --> doc-creator.node.mjs (--check-config, --resolve-specs)
        --> resolved adapter (default: creator-doc-specs-instruction.md)
              --> doc-creator.node.mjs --find-spec (INDEX.csv -> shortlisted .spec.md frontmatter; zero CATALOG.json load)
              --> single confirmed .spec.md full read + Layer-2 operational override precedence
              --> specification-binding packet (+ HOLD-SPEC-01 gate if 0 matches)
        ..> [authorized dataset authoring] <dataset-root>/INDEX.csv prefix discovery or VP-04 generic taxonomy
        --> doc-creator.node.mjs --write-doc (atomic write at 0600 default; Linux /proc/self/fd or portable fallback)
              --> explicit authorized destination or authorized Git-native operational dataset path
        --> projection-routed verification (fail-closed external markdownlint-cli2 over stdin):
              ..> [standalone / FM-01] --check-doc [--dataset-mode]
              ..> [native AGENTS.md] --check-agents (+ --check-map when mapped)
              ..> [native README.md] --check-markdown --profile readme
              ..> [other native / general Markdown] --check-markdown
        --> record rule, check, and pass/fail for each uncovered mandatory rule
              ..> [all checks pass in dataset repo] --write-index --> --check-index (and --write-map / --check-map if in scope)
  --> Verified deliverable + evidence handoff to Requester (and optional Reviewer)
```

| Interface boundary | Direction | Architectural role and governing contract | Key architectural constraint |
| --- | --- | --- | --- |
| Authoring procedure to `doc-creator.node.mjs` | Request / JSON and exit-code response | Settings validation (`--check-config`), spec resolution (`--resolve-specs`), compact Tier-2 lookup (`--find-spec`), atomic writing (`--write-doc`), projection-routed verification (`--check-doc`, `--check-markdown`, `--check-agents`, `--check-map`), and catalog management (`--write-index`, `--check-index`). | Strictly deterministic exit codes (`0` pass, `1` validation violation, `2` usage/symlink/world-write/filesystem/unavailable validator); governed by [creator-control-panel-standard.md](creator-control-panel-standard.md). |
| Authoring procedure to specification adapter | Dynamic indirection | Delegates specification discovery, progressive disclosure, `FM-01`/`FM-02` binding, Layer-2 override precedence, projections, placement classification, and `HOLD-SPEC-01` to the resolved adapter. | **Scoped swappability invariant:** Replacing the specification collection swaps `{root, adapter, catalog}` via `--specs-*` flags and a matching adapter instruction with zero edits to the SOP or CLI; the CLI itself enforces shared `FM-01`/`FM-02` frontmatter and header-driven (`domain,title,path,summary`) operational dataset detection without hardcoded organization repo names. |
| `doc-creator.node.mjs` to `markdownlint-cli2` | Stdin subprocess | Executes tracked `config/markdownlint.jsonc` or `config/markdownlint-readme.jsonc` (or workspace/CLI override) over stdin. | Invoked without shell interpolation (`shell: false`), bounded timeout, zero source mutation (`fix: false`); fails closed (`exit 2`) if configured/required and unavailable. |

### Configuration and tooling view (`VP-03`)

Represented entity and scope: Unified Control Panel allocation and Option 2A pure Node.js ESM Layer 1 verification tooling (version `2.1.0`).

| Component | Allocation / status | Architectural responsibility |
| --- | --- | --- |
| `doc-creator/config/settings.md` (templated by tracked `settings.example.md`) | `Active (Layer 1, Git-ignored)` | Local active SSOT for all `19` normative non-secret constants (`brand.*`, `developer.*`, `document.*`, `host.*`, `maintainer.*`, `organization`) with sparse workspace override precedence `Task > Workspace override > Host settings`. |
| `doc-creator/config/markdownlint.jsonc` & `markdownlint-readme.jsonc` | `Tracked policy (Layer 1)` | Sole authoritative host Markdown L1 lint policies (`MD009.code_blocks: false`, `MD010.code_blocks: true`, `noInlineConfig: true`, `fix: false`), separating strict GFM from bounded native `README@core` HTML/alerts. |
| `doc-creator/config/licenses/` | `Tracked template (Layer 1)` | Neutral SPDX license templates (such as `MIT`) tracked in Git for reproducible first-party package generation. |
| `doc-creator/scripts/doc-creator.node.mjs` (`2.1.0`) | `Active (Layer 1)` | Pure zero-dependency Node.js ESM CLI (`node:*` built-ins only) owning 19-key `settings.md` checks, spec resolution and `--find-spec`, atomic document writes, generic RFC 4180 CRLF `INDEX.csv` management (supporting Git checkouts, worktrees, and `.git`-less exports), read-only coherence checking across datasets with caller-supplied policies (`--check-coherence`), native `AGENTS.md` checks (`--check-agents`), Passive Compressed Dataset Map + fail-closed `Hub Composition Dispatch` verification (`--write-map`, `--check-map`), specification-governed validation (`--check-doc`), and general/native Markdown verification (`--check-markdown [--profile readme]`). |
| `markdownlint-cli2` | `Required external` | External GFM linter invoked strictly over stdin by `doc-creator.node.mjs` whenever a policy is active (default for all tracked Layer 1 policies); fails closed (`exit 2`) when unavailable. |
| Layer 2 non-Markdown language verifiers (`bash`, `python`, `data`, `html-css`, `typescript`) | `External (Layer 2)` | Language-specific software verification tooling and Plane 2 linter configs independent of Layer 1 document generation; owned outside `doc-creator/`. |

### Generic operational dataset taxonomy view (`VP-04`)

Represented entity and scope: Generic, organization-agnostic structural contract governing Git-native operational dataset repositories indexed by 4-column `INDEX.csv` (`domain,title,path,summary`). Layer 1 enforces structural grammar and plane exclusions without prescribing organization-specific folder names.

| Contract dimension | Mandatory rule | Operational boundary and fallback |
| --- | --- | --- |
| Dynamic prefix discovery | When an authorized `<dataset-root>/INDEX.csv` is present and populated, inspect its relative `path` column prefixes first to match an established operational domain/group folder. | Never modify an operational dataset unless explicitly authorized for that repository. |
| Directory depth and segment grammar | Place indexed operational documents at `1` to `3` directory levels (`<domain>/`, `<domain>/<group>/`, or `<domain>/<group>/<unit>/`), where each directory segment contains `1` to `4` lowercase `kebab-case` words (`^[a-z][a-z0-9]*(?:-[a-z0-9]+){0,3}$`). | Root-level non-meta Markdown files directly inside the dataset root and non-Markdown files inside depth `>= 1` directories are prohibited by `--check-index` and `--write-index`. Standard repository root meta files (`README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE.md`) are ignored cleanly across Git checkouts, worktrees, and `.git`-less exports. |
| Document filename grammar | Name standalone operational documents using `2` to `4` lowercase `kebab-case` tokens (maximum `4` tokens) ending in lowercase `.md` (`^[a-z][a-z0-9]*(?:-[a-z0-9]+){1,3}\.md$`). | Uppercase `.MD`, `FM-01` workspace plans (`PLAN.md`), and external-contract files (`AGENTS.md`, `README.md`, `CHANGELOG.md`, `SKILL.md`, `LICENSE.md`) are excluded from operational dataset catalogs. |
| Unpopulated or unmatched catalog fallback | When the operational catalog is absent, contains `0` rows, or has no matching prefix, apply an adopting-organization taxonomy conforming to the `1`–`3` level `kebab-case` grammar above, or stop at Hold `H-03` to obtain an explicit path from the `Requester`. | Never invent host-specific, personal, or machine-local directory names inside reusable Layer 1 guidance. |
| Plane separation exclusions | Operational dataset catalogs MUST exclude Layer 1 generator instructions (`doc-creator/instructions/`), read-only specification libraries (`../doc-specs/`), universal Markdown L1 syntax/linting standards (owned solely by Layer 1, while optional Markdown L2 document architecture MAY reside in Layer 2), and dataset-excluded classes (point-in-time evidence, control registers, and ephemeral artifacts). | Prevents circular dependencies between document creation and operational lookup and eliminates duplicate Markdown L1 ownership. |

## Cross-view consistency and decisions

### Cross-view correspondence assessments

Each correspondence assessment below is limited strictly to the named views and consistency rule using the controlled correspondence states `consistent`, `inconsistent`, and `not-assessed`:

| Correspondence ID | Views compared | Consistency rule | Assessment | Basis and scope limit |
| --- | --- | --- | --- | --- |
| `CVC-01` | `VP-01` vs. `VP-02` | Every element invoked along the authoring pipeline resides in its declared structural layer and honors its assigned read/write boundary (specification library strictly read-only; no retired staging inbox). | `consistent` | Limited to structural element declarations in `VP-01` and behavioral control/data edges in `VP-02`. |
| `CVC-02` | `VP-02` vs. `VP-03` | Every CLI operation, tracked policy, and settings check invoked during authoring maps directly to the Control Panel and Option 2A Node.js CLI allocations with zero duplicate config files or external ad-hoc Markdown checkers. | `consistent` | Limited to Layer 1 behavioral interface contracts in `VP-02` versus Control Panel / Option 2A allocations in `VP-03` and [creator-control-panel-standard.md](creator-control-panel-standard.md). |
| `CVC-03` | `VP-01` vs. `VP-03` | All active declarative settings, tracked Markdown L1 policies, license templates, and Layer 1 tooling components reside inside `<doc-creator-root>/`, while non-Markdown Layer 2 language verifiers remain structurally external to Layer 1. | `consistent` | Limited to package topology (`VP-01`) versus configuration/tooling allocation tables (`VP-03`). |
| `CVC-04` | `VP-01` and `VP-03` vs. `VP-04` | Ownership of document authoring procedures, Layer 1 generator instructions, and universal Markdown L1 syntax/linting policies stays exclusively in Layer 1 (`VP-01`, `VP-03`) and is explicitly excluded from operational dataset catalogs (`VP-04`), while Layer 2 MAY retain Markdown L2 document architecture. | `consistent` | Limited to cross-layer domain ownership declarations across Layer 1 boundaries and the generic operational dataset contract. |
| `CVC-05` | `VP-02` vs. `VP-04` | Dynamic prefix discovery and Git-native authoring inside a live adopting organization's populated operational catalog aligns with the `VP-04` structural grammar and plane exclusions. | `not-assessed` | `doc-creator` ships without an embedded operational dataset; live populated-catalog correspondence must be assessed against each adopting installation's concrete operational catalog. |

### Key architectural decisions and tradeoffs

| Architectural topic | Chosen architectural design | Alternatives considered | Rationale and impact on drivers |
| --- | --- | --- | --- |
| Sole Layer 1 Markdown L1 ownership | Track `config/markdownlint.jsonc` (`MD009.code_blocks: false`), `config/markdownlint-readme.jsonc`, and `config/licenses/` inside `doc-creator/` and provide `--check-markdown [--profile readme]` in `doc-creator.node.mjs`. | Splitting Markdown L1 across `doc-operations/`, `settings/`, `static-checkers-guide.md`, and skills while keeping policies untracked. | Eliminates cold-start loss and 5-way Markdown ownership conflict; guarantees identical lint rules across specification-governed and general workspace Markdown. Tradeoff: requires `markdownlint-cli2` on hosts invoking tracked policies. |
| Git-native operational dataset authoring | Author operational dataset documents directly inside authorized dataset repositories on Git branches using `--check-doc --dataset-mode`, `--write-index`, and `--check-index`. | Maintaining a separate external staging tree with dual `INDEX.csv` catalogs and a manual promotion copy procedure. | Eliminates dual-catalog maintenance, `proposed -> effective` checksum paradoxes, and cross-root sibling blind spots. Tradeoff: authors must verify repository authorization before editing active dataset trees. |
| Compact `--find-spec` Tier-2 lookup | Query `INDEX.csv` and read only leading YAML frontmatter of shortlisted `.spec.md` files via `--find-spec`. | Loading the full `~240` KiB derived `CATALOG.json` into agent context during every authoring task. | Saves ~60K tokens per authoring workflow and keeps `.spec.md` frontmatter authoritative without needing `CATALOG.json`. |
| Decoupled validation without `settings.md` | Allow `--check-doc`, `--check-markdown`, `--resolve-specs`, and `--find-spec` to run cleanly without Git-ignored `config/settings.md`, while enforcing strict 19-key validation in `--check-config` and `--write-doc`. | Coupling every CLI mode to `ControlPanel.load()`. | Allows fresh clones and CI runners to verify documents and resolve specs immediately without fabricating local personal settings. |
| Fail-closed Dispatch and foreign-ID checks | Validate `Hub Composition Dispatch` paths inside `--check-map` and reject foreign body rule-ID prefixes inside `--check-doc --dataset-mode`. | Relying on manual reviews to spot stale Dispatch recipes and cross-document rule-ID coupling. | Mechanically enforces Zero-Ripple Atomic Autonomy and prevents dead Dispatch routes from passing CI. |

## Limitations and change implications

### Scope boundaries and external extensions

| Extension or boundary item | Ownership plane | Impact on views | Integration contract |
| --- | --- | --- | --- |
| Operational hub (`AGENTS.md`) and portable skills | External to `doc-creator/` | `VP-01` and `VP-02` define only unidirectional delegation and isolation boundaries. | Operational hubs route directly via their synthesized Passive Compressed Dataset Map and validated `Hub Composition Dispatch`; portable skills never hijack Layer 1 Markdown L1 governance. |
| Organization-specific operational dataset and domain taxonomy | Layer 2 (adopting organization) | Leaves `CVC-05` `not-assessed` until evaluated against a live populated catalog. | Integrated via header-driven `INDEX.csv` detection (`domain,title,path,summary`) and explicit CLI roots; must obey `VP-04` grammar and exclusions. |
| Layer 2 non-Markdown language verifiers (`bash`, `python`, `data`, `html-css`, `typescript`) | Layer 2 (external) | `VP-03` classifies them as outside Layer 1 without specifying their runtime contracts. | Maintained independently outside `doc-creator/`. |

### Assumptions, model limits, and architectural risks

- **Runtime assumption:** Assumes a modern Node.js ESM runtime supporting built-in `node:*` modules without external packages; environments lacking Node.js cannot execute `doc-creator.node.mjs`.
- **Linter assumption:** Assumes `markdownlint-cli2` is installed independently wherever tracked `config/markdownlint*.jsonc` policies or `--check-markdown` run; unavailability intentionally halts verification (`exit 2`) rather than downgrading silently.
- **Taxonomy drift risk:** Layer 2 authors could inadvertently place document-authoring instructions or duplicate Markdown L1 syntax standards into an operational dataset. Mitigated by `VP-04` exclusions, operational-hub boundary checks, and dataset audits.
- **Adapter coupling risk:** Custom specification adapters could reintroduce hardcoded host paths or operational domain allowlists. Mitigated by [creator-control-panel-standard.md](creator-control-panel-standard.md) (`CPS-005`, `CPS-007`) and specification-swap validation.

### Change implications and decision route

- **Swapping specification libraries:** Alters ONLY `--specs-root`, `--specs-adapter`, `--specs-catalog` and the replacement adapter instruction. Leaves `VP-01` layer boundaries, [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md), `doc-creator.node.mjs`, and `VP-04` intact.
- **Modifying declarative settings, tracked policies, or CLI contracts:** Affects `VP-02`, `VP-03`, `doc-creator/scripts/doc-creator.node.mjs`, [creator-control-panel-standard.md](creator-control-panel-standard.md), and [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md); requires re-evaluating `CVC-02` and `CVC-03` and passing `scripts/doc-creator.test.mjs`.
- **Altering layer boundaries or the generic dataset taxonomy contract (`VP-04`):** Affects `VP-01`, `VP-03`, `VP-04`, and operational dataset workflows; requires explicit decision authorization from the `Documentation Authority` and reconciliation of `CVC-01` through `CVC-05` before retaining current applicability.
