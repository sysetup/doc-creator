---
title: "Two-layer documentation system architecture description"
description: >-
  Describes the organizing two-layer architecture separating the portable document generator plane from the operational guidance plane. Presents structural decomposition, decoupled authoring behavior, unified control panel configuration boundaries, zero-dependency verification tooling, and the generic operational staging taxonomy contract through explicit stakeholder viewpoints. Explains how dynamic specification adapter indirection enables specification-library swappability while eliminating circular runtime dependencies between document creation and operational lookup. Records cross-view correspondence assessments, key architectural design tradeoffs, runtime assumptions, and downstream change implications.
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
  - "An operational author is organizing staged documentation under the generic operational taxonomy contract without mixing generator instructions."
  - "A maintainer is evaluating the cross-view impact of swapping specification libraries or changing layer interfaces."
not_for:
  - "Implementing low-level parser, validator, or command-line module code inside the generator tooling."
  - "Executing the step-by-step document authoring procedure or specification-catalog lookup workflow."
  - "Defining granular key-level validation criteria or exception rules for configuration files."
---

# Two-layer documentation system architecture description

**Specification ID:** `ARCHITECTURE-DESCRIPTION@core`.

## Entity, scope, and basis

- **Primary entity:** The portable two-layer documentation and operational-guidance architecture separating **Layer 1 (Document Generator)** in `doc-creator/` from **Layer 2 (Operational Guidance Plane)** integrated through sibling directory conventions and CLI flags.
- **Boundary and environment:** Operates inside a portable package root (workspace-local or user-installed, resolved dynamically without hardcoded user-home paths) in any environment providing a Node.js ESM runtime and an optional externally installed `markdownlint-cli2` linter. Consumes configured read-only specification collections and emits verified standalone, native-surface, or staged Markdown files inside authorized write boundaries.
- **Described configuration and maturity:** Production release architecture (`1.0.0`, initial first-party release series; `0.x` identifiers are reserved and prohibited). Layer 1 (`doc-creator/` paired with a sibling or CLI-specified specification library) is self-contained and operational; external sibling resources (`../doc-operations/INDEX.csv`, `../doc-requests/`, and optional invocable skills) integrate strictly through convention defaults, CLI flags, and documented interface boundaries, while declarative authoring defaults live in `config/settings.md`.
- **Purpose and intended audience:** Gives the `Documentation Authority`, architects, document authors, skill maintainers, integrators, and reviewers a coherent architectural baseline defining layer boundaries, runtime authoring flow, configuration separation, tooling allocation, and the generic operational staging taxonomy contract.
- **Controlling architectural basis:**

| Basis area | Governing source | Status | Architectural effect |
| --- | --- | --- | --- |
| Generator isolation | Layer 1 package contract (`doc-creator/`) | Active | Keeps the autonomous document generator decoupled from immutable specification libraries and from organization-specific operational datasets. |
| Declarative settings (`settings.md`) | [creator-control-panel-standard.md](creator-control-panel-standard.md) | Active | Centralizes documentary defaults, opt-in `brand.*`, and `developer.*` in `config/settings.md` (instantiated from `config/settings.example.md`) read directly by agents, alongside optional untracked `config/licenses/` templates and optional `config/markdownlint.jsonc`. |
| Zero-dependency verification | `../scripts/doc-creator.node.mjs` (Option 2A) | Active | Provides pure Node.js ESM verification using built-in modules only, paired with an optional fail-closed `markdownlint-cli2` hook and Layer 1 ownership of universal Markdown hygiene. |
| Authoring workflow and adapter contract | [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md) and [creator-doc-specs-instruction.md](creator-doc-specs-instruction.md) | Active | Separates specification-agnostic authoring steps from dynamically resolved specification-library adapters so specification libraries can be swapped without modifying core tooling or procedures. |
| Generic operational staging contract | `VP-04` below | Active | Defines structural `1`–`3` level `kebab-case` directory grammar and strict plane exclusions while leaving concrete domain naming to each adopting organization's operational catalog. |

- **Exclusions:** Excludes code-level module internals, class designs, and parser algorithms of `doc-creator/scripts/doc-creator.node.mjs`; excludes authoring concrete operational documents inside an adopting organization's operational dataset; excludes non-Markdown Layer 2 language verifiers (`bash-l1`, `python-l1`, `data-l1`); excludes external test harnesses and host-specific installation runbooks.

## Stakeholders, concerns, and drivers

| Stakeholder role | Primary concerns | Architectural drivers and implications |
| --- | --- | --- |
| `Documentation Authority` (`maintainer.role` in `../config/settings.md`) | Governance integrity, single source of truth, fail-closed checks, and preventing authoring/operational layer drift. | Requires strict structural separation between Layer 1 and Layer 2, declarative settings governance, and unambiguous operational staging exclusions. |
| `Author` (AI agent or operator) | Deterministic, repeatable authoring without circular skill lookups, host-path fragility, or specification ambiguity. | Drives a direct authoring control flow (`creator-document-authoring-procedure.md` -> resolved adapter) with direct `settings.md` reading and dynamic CLI path resolution (`--resolve-specs`). |
| `Requester` (commissioning user or workflow) | Spec-governed, portable deliverables written strictly inside authorized boundaries with opt-in visual branding. | Drives explicit write containment, restrictive default `0600` output mode, staging eligibility gating, and opt-in `brand.*` isolation. |
| `Operational Reader` and `Skill Maintainer` | Fast, noise-free operational lookup and predictable placement of reusable operational guides without generator clutter. | Drives strict exclusion of Layer 1 generator files, specification libraries, and unpromoted staging drafts from operational catalogs, paired with a uniform `1`–`3` level `kebab-case` taxonomy grammar. |
| `Reviewer` and `Integrator` | Independent auditability, zero external runtime dependencies, specification-library swappability, and portable configuration separation. | Drives pure Node.js ESM Option 2A tooling, neutral tracked `config/settings.example.md` templates, and single-adapter specification indirection. |

### Binding constraints versus design preferences

- **Binding constraints:** Zero hardcoded machine-local user-home paths or personal/organization instance literals inside reusable `doc-creator/` files; zero external npm runtime dependencies in Layer 1; strict read-only preservation of specification libraries and operational datasets; fail-closed exit behavior on invalid settings, symlinks, world-writable config files, path traversal, or unavailable configured validators; English authoring across package artifacts; initial first-party versioning at `1.0` / `1.0.0`; non-world-writable config (`mode & 0o002 === 0`) and `0600` authored outputs by default (`0640` only under an approved `CPS-003` exception).
- **Design preferences:** Compact single-file CLI entry (`doc-creator.node.mjs`) with cohesive internal abstractions; lowercase `kebab-case` `2`–`4` token (maximum `4` tokens) `.md` document naming (`<topic>-<form>.md`, `^[a-z][a-z0-9]*(?:-[a-z0-9]+){1,3}\.md$`); neutral tracked `config/settings.example.md` separated from local ignored `config/settings.md`; uniform `1`–`3` segment lowercase `kebab-case` operational directory hierarchy.

## Viewpoint choices

Four viewpoints address the stated stakeholder concerns at the system architectural abstraction level:

| Viewpoint ID | Name | Concerns addressed | Intended audience | Notation and interpretation rules |
| --- | --- | --- | --- | --- |
| `VP-01` | Structural Decomposition Viewpoint | Layer boundaries, package ownership, configurable sibling bindings, and read/write permissions. | Architects, reviewers, integrators, security auditors | Indented text hierarchy (`text` block) denotes package containment and Control Panel path bindings; bracketed tags `[Layer 1]` and `[Layer 2 / External]` denote plane ownership; paired allocation table defines read/write authority. |
| `VP-02` | Behavioral Authoring Pipeline Viewpoint | End-to-end authoring control flow, dynamic specification adapter indirection, spec-library swappability, and zero operational-reader runtime coupling. | Authors, skill maintainers, reviewers | Directed flow diagram (`text` block) uses `-->` for mandatory control/delegation flow and `..>` with bracketed `[condition]` labels for conditional or optional data and output paths; paired interface table defines boundary direction and constraints. |
| `VP-03` | Configuration and Tooling Allocation Viewpoint | Unified Control Panel allocation, Option 2A Node.js-first Layer 1 verification, and Markdown hygiene ownership. | `Documentation Authority`, DevOps engineers, Layer 2 integrators | Allocation tables classify components as `Active (Layer 1)`, `Optional external`, or `External (Layer 2)`. |
| `VP-04` | Generic Operational Staging Taxonomy Viewpoint | Structural directory grammar, dynamic catalog discovery, fallback routing, and mandatory plane exclusions for operational staging and promotion. | `Documentation Authority`, operational authors, operational catalog consumers | Structural contract table defining level depth, naming grammar, catalog-driven discovery, and mandatory exclusions without prescribing organization-specific folder names. |

**Material concerns outside these viewpoints:** Adopting-organization installation runbooks, organization-specific operational domain taxonomies, and Layer 2 non-Markdown language verifier internals (`bash-l1`, `python-l1`, `data-l1`) are intentionally external to `VP-01`–`VP-04` and bounded in `Limitations and change implications`.

## Architecture views

All four views below describe the `1.0.0` architecture of `doc-creator` and its external Layer 1 and Layer 2 integration boundaries. When a view summarizes detailed procedural, adapter, or schema obligations, the linked controlling documents in `doc-creator/instructions/` take precedence for fine-grained rules.

### Structural view (`VP-01`)

Represented entity and scope: Standalone `doc-creator/` package layout and external Layer 1 / Layer 2 sibling conventions (release `1.0.0`).

```text
<doc-creator-root>/                              # [Layer 1] Autonomous, portable document generator package
├── config/
│   ├── settings.example.md                      # [Layer 1] Tracked neutral declarative settings template
│   ├── settings.md                              # [Layer 1] Local active declarative settings SSOT (untracked)
│   ├── markdownlint.jsonc                       # [Layer 1, optional] Local markdownlint-cli2 policy (untracked)
│   └── licenses/                                # [Layer 1, optional] Local SPDX license templates (untracked)
├── instructions/
│   ├── creator-document-authoring-procedure.md  # Spec-agnostic authoring SOP + universal GFM hygiene (SOP@core)
│   ├── creator-doc-specs-instruction.md         # Default specification-catalog adapter (WORK-INSTRUCTION@core)
│   ├── creator-control-panel-standard.md        # Declarative settings governance standard (STANDARD@core)
│   └── creator-architecture-description.md      # This two-layer architecture description
└── scripts/
    └── doc-creator.node.mjs                     # Pure zero-dep Node.js ESM CLI v1.0.0 (Option 2A)

External sibling conventions (overridable via CLI flags):
├── ../doc-specs/                                # [Layer 1 External] Read-only specification library + INDEX.csv
├── ../doc-operations/INDEX.csv                  # [Layer 2 External, optional] Read-only operational catalog for prefix discovery
├── ../doc-requests/                             # [Layer 2 External, optional] Writable staging inbox + staging INDEX.csv
└── <entrypoint-skills>/                         # [External, optional] Thin invocable skills delegating to authoring or reading planes
```

| Architectural element | Layer allocation | Architectural responsibility | Runtime access boundary |
| --- | --- | --- | --- |
| `<doc-creator-root>/` | Layer 1 | Self-contained generator engine owning declarative settings template/config, four governing instructions, and the Node.js ESM CLI. | Strictly read-only during document authoring. |
| `../doc-specs/` (or `--specs-root`) | Layer 1 (external library) | Immutable read-only specification collection indexed by `INDEX.csv` and interpreted by the resolved adapter. | Strictly read-only to all authoring and validation workflows; resolved dynamically via `--resolve-specs`. |
| `../doc-operations/INDEX.csv` | Layer 2 (optional external) | Active operational guidance catalog (`INDEX.csv`) inspected read-only to discover established domain prefixes during staging. | Strictly read-only to generator workflows. |
| `../doc-requests/` | Layer 2 (optional external) | Optional staging inbox for staging-eligible operational drafts awaiting review and promotion, indexed by its own `INDEX.csv`. | Writable only when present and authorized for staging-eligible document classes. |
| Optional authoring entrypoint skill | Layer 1 entrypoint (external) | Thin invocable skill directing agents exclusively to `instructions/creator-document-authoring-procedure.md`. | Read-only skill package; zero dependency on operational dataset documents and zero hardcoded specification paths. |
| Operational dataset hub (`AGENTS.md`) | Layer 2 entrypoint (external) | Thin hub embedding the synthesized Passive Compressed Dataset Map (`--write-map` / `--check-map`) with `../doc-operations/INDEX.csv` fallback for direct 1-hop leaf retrieval. | Read-only operational routing; explicitly excludes `<doc-creator-root>/`, `../doc-specs/`, and `../doc-requests/`. |

### Behavioral authoring view (`VP-02`)

Represented entity and scope: End-to-end document authoring execution flow and specification-library swappability boundary (release `1.0.0`).

```text
Requester
  --> [optional] thin authoring entrypoint skill (zero operational-reader call)
  --> creator-document-authoring-procedure.md (spec-agnostic SOP + universal GFM hygiene)
        --> direct read: config/settings.md (+ optional <workspace>/.agents/doc-creator/config/settings.md)
        --> doc-creator.node.mjs (--check-config, --resolve-specs)
        --> resolved adapter (default: creator-doc-specs-instruction.md)
              --> <specs-root>/<specs-catalog> (Tier-1 catalog -> optional Tier-2 metadata -> spec file)
              --> specification-binding packet (+ HOLD-SPEC-01 gate if 0 matches)
        ..> [staging path selection] ../doc-operations/INDEX.csv or VP-04 generic staging contract
        --> doc-creator.node.mjs --write-doc (atomic write at 0600 default)
              --> explicit authorized destination
              ..> [when staging] ../doc-requests/
        --> doc-creator.node.mjs --check-doc (native Option 2A checks)
              ..> [optional when configured] external markdownlint-cli2 (fail-closed exit 2 if unavailable)
        --> record rule, check, and pass/fail for each uncovered mandatory rule
              ..> [all checks pass and staged] --write-index --> --check-index
  --> Verified deliverable + evidence handoff to Requester (and optional Reviewer)
```

| Interface boundary | Direction | Architectural role and governing contract | Key architectural constraint |
| --- | --- | --- | --- |
| Entrypoint skill to authoring procedure | Unidirectional delegation | Entrypoint handoff into [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md). | Must never route through an operational-reader skill or hardcode specification paths. |
| Authoring procedure to `doc-creator.node.mjs` | Request / JSON and exit-code response | Settings validation (`--check-config`), dynamic spec resolution (`--resolve-specs`), document writing (`--write-doc`) and validation (`--check-doc`), then staging indexing (`--write-index`, `--check-index`) after all checks pass. | Strictly deterministic exit codes (`0` pass, `1` validation violation, `2` usage/symlink/permission/filesystem/unavailable configured validator); governed by [creator-control-panel-standard.md](creator-control-panel-standard.md). |
| Authoring procedure to specification adapter | Dynamic indirection | Delegates specification discovery, progressive disclosure, `FM-01`/`FM-02` binding, mandatory body `Specification ID` provenance markers, projections, staging eligibility, and `HOLD-SPEC-01` to the resolved adapter (default: [creator-doc-specs-instruction.md](creator-doc-specs-instruction.md)). | **Swappability invariant:** Replacing the specification library requires supplying only `--specs-root`, `--specs-adapter`, and `--specs-catalog` plus a matching adapter instruction, with zero edits to the authoring procedure, `doc-creator.node.mjs`, or Layer 2 resources. |
| Authoring procedure to operational catalog | Optional read-only inspection | Inspects relative path prefixes when choosing staging subfolders inside `../doc-requests/`. | Falls back to `VP-04` generic staging taxonomy rules or `H-03` clarification when the catalog is absent, empty, or lacks an applicable prefix. |
| `doc-creator.node.mjs` to `markdownlint-cli2` | Optional stdin subprocess | Executes external Markdown lint policy when `config/markdownlint.jsonc` or `--markdownlint-config` is active. | Invoked without shell interpolation (`shell: false`), bounded timeout, zero host-version lock; fails closed (`exit 2`) if configured and unavailable, reports `not-run (unconfigured)` when absent. |

### Configuration and tooling view (`VP-03`)

Represented entity and scope: Declarative settings allocation and Option 2A pure Node.js ESM Layer 1 verification tooling (release `1.0.0`).

#### Declarative settings allocation

| Configuration plane | Storage location | Owned keys and artifacts | Disposition |
| --- | --- | --- | --- |
| Declarative settings | `doc-creator/config/settings.md` (instantiated locally from tracked neutral `doc-creator/config/settings.example.md`, with sparse override at `<workspace>/.agents/doc-creator/config/settings.md`; precedence `Task > Workspace override > Host settings`) and optional untracked `doc-creator/config/licenses/<SPDX-ID>` and `doc-creator/config/markdownlint.jsonc` | `brand.*` (opt-in visual branding), `developer.*`, `document.*`, `host.*`, `maintainer.*`, `organization`, optional local license templates, and optional `markdownlint.jsonc` policy. | `Active (Layer 1)` — normatively governed by [creator-control-panel-standard.md](creator-control-panel-standard.md). |

#### Option 2A tooling allocation

| Tooling component | Layer / status | Architectural responsibility |
| --- | --- | --- |
| `doc-creator/scripts/doc-creator.node.mjs` | `Active (Layer 1)` | Pure zero-dependency Node.js ESM CLI (`node:*` built-ins only) owning `settings.md` integrity checks, spec resolution, atomic document writes, generic RFC 4180 CRLF `INDEX.csv` management, native `AGENTS.md` structural checks (`--check-agents`), Passive Compressed Dataset Map synthesis and verification (`--write-map`, `--check-map`), native Markdown/frontmatter/link/dataset-isolation/TOC/size-ceiling validation, and the optional fail-closed `markdownlint-cli2` stdin hook. Universal Markdown authoring rules belong strictly to Layer 1. |
| `markdownlint-cli2` (with configured policy file) | `Optional external` | Optional external GFM policy linter invoked strictly over stdin by `doc-creator.node.mjs` when `config/markdownlint.jsonc` or `--markdownlint-config` is active; fails closed with exit `2` when configured and unavailable. |
| Layer 2 non-Markdown language verifiers (`bash-l1`, `python-l1`, `data-l1`) | `External (Layer 2)` | Language-specific software verification tooling independent of Layer 1 document generation; owned outside `doc-creator/`. |

### Generic operational staging taxonomy view (`VP-04`)

Represented entity and scope: Generic, organization-agnostic structural contract governing subfolder placement inside the sibling staging root (`../doc-requests/`) and downstream promotion into an adopting organization's operational dataset (`../doc-operations/INDEX.csv`). Layer 1 enforces structural grammar and plane exclusions without prescribing organization-specific or personal host folder names.

| Contract dimension | Mandatory rule | Operational boundary and fallback |
| --- | --- | --- |
| Dynamic prefix discovery | When `../doc-operations/INDEX.csv` is present and populated, inspect its relative `path` column prefixes first to match an established operational domain/group folder. | Read-only inspection only; never modify the operational catalog during document authoring. |
| Directory depth and segment grammar | Place staged operational documents at `1` to `3` directory levels (`<domain>/`, `<domain>/<group>/`, or `<domain>/<group>/<unit>/`), where each directory segment contains `1` to `4` lowercase `kebab-case` words (`^[a-z][a-z0-9]*(?:-[a-z0-9]+){0,3}$`). | Root-level Markdown files directly inside the staging root are prohibited by `--check-index` and `--write-index`. |
| Document filename grammar | Name standalone operational documents using `2` to `4` lowercase `kebab-case` tokens (maximum `4` tokens) ending in `.md` (`^[a-z][a-z0-9]*(?:-[a-z0-9]+){1,3}\.md$`). | Supported `FM-01` native-surface files (`PLAN.md`) and external-contract files (`AGENTS.md`, `README.md`, `CHANGELOG.md`, `SKILL.md`, `LICENSE.md`) are excluded from operational staging catalogs. |
| Unpopulated or unmatched catalog fallback | When the operational catalog is absent, contains `0` rows, or has no matching prefix, apply an adopting-organization taxonomy conforming to the `1`–`3` level `kebab-case` grammar above, or stop at Hold `H-03` to obtain an explicit path from the `Requester`. | Never invent host-specific, personal, or machine-local directory names inside reusable Layer 1 guidance. |
| Plane separation exclusions | Operational catalogs and staging roots MUST exclude Layer 1 generator instructions (`doc-creator/instructions/`), read-only specification libraries (`../doc-specs/`), universal Markdown authoring/linting standards (owned by Layer 1), and staging-excluded classes (point-in-time evidence, control registers, and ephemeral artifacts). | Prevents circular dependencies between document creation and operational lookup and keeps operational catalogs focused on reusable guidance. |

## Cross-view consistency and decisions

### Cross-view correspondence assessments

Each correspondence assessment below is limited strictly to the named views and consistency rule using the controlled correspondence states `consistent`, `inconsistent`, and `not-assessed`:

| Correspondence ID | Views compared | Consistency rule | Assessment | Basis and scope limit |
| --- | --- | --- | --- | --- |
| `CVC-01` | `VP-01` vs. `VP-02` | Every element invoked along the authoring pipeline resides in its declared structural layer and honors its assigned read/write boundary (specification library and operational catalog strictly read-only; operational-reader skills absent from authoring execution). | `consistent` | Limited to structural element declarations in `VP-01` and behavioral control/data edges in `VP-02`. |
| `CVC-02` | `VP-02` vs. `VP-03` | Every CLI operation, settings file, and optional validator hook invoked during authoring maps directly to the declarative settings and Option 2A Node.js CLI allocations with zero calls to external duplicate configuration files. | `consistent` | Limited to Layer 1 behavioral interface contracts in `VP-02` versus declarative settings / Option 2A allocations in `VP-03` and [creator-control-panel-standard.md](creator-control-panel-standard.md). |
| `CVC-03` | `VP-01` vs. `VP-03` | All active declarative settings and Layer 1 tooling components reside inside `<doc-creator-root>/`, while non-Markdown Layer 2 language verifiers remain structurally external to Layer 1. | `consistent` | Limited to package topology (`VP-01`) versus configuration/tooling allocation tables (`VP-03`). |
| `CVC-04` | `VP-01` and `VP-03` vs. `VP-04` | Ownership of document authoring procedures, Layer 1 generator instructions, and universal Markdown conventions stays exclusively in Layer 1 (`VP-01`, `VP-03`) and is explicitly excluded from operational staging and operational catalogs (`VP-04`). | `consistent` | Limited to cross-layer domain ownership declarations across Layer 1 boundaries and the generic operational staging contract. |
| `CVC-05` | `VP-02` vs. `VP-04` | Dynamic staging subfolder derivation from a live adopting organization's populated operational catalog aligns with the `VP-04` structural grammar and plane exclusions. | `not-assessed` | `doc-creator` ships without an embedded operational dataset; live populated-catalog correspondence must be assessed against each adopting installation's concrete operational catalog. |

### Key architectural decisions and tradeoffs

| Architectural topic | Chosen architectural design | Alternatives considered | Rationale and impact on drivers |
| --- | --- | --- | --- |
| Generator and specification separation | Package `doc-creator/` as a standalone Layer 1 generator binding an external read-only specification library via sibling conventions and `--specs-*` flags. | Bundling a fixed specification library inside `doc-creator/` or merging generator docs into an operational dataset. | Preserves independent lifecycle management, clean read-only boundaries, and effortless specification-library replacement without duplicating files. |
| Declarative Markdown settings | Centralize documentary defaults, opt-in `brand.*`, and `developer.*` in `config/settings.md` (templated by tracked `config/settings.example.md`) read directly by agents alongside optional untracked `config/licenses/` templates. | Maintaining a strict YAML file queried through a CLI script (`--settings-get`) without any template renderer. | Eliminates script-query friction and strict YAML/permission breakage for values consumed exclusively by agents, while retaining CLI integrity and symlink checks. Tradeoff: CLI path options resolve via sibling conventions and explicit flags. |
| Option 2A zero-dependency CLI | Implement Layer 1 verification and catalog management in a single zero-dependency Node.js ESM script (`doc-creator.node.mjs`) with an optional fail-closed `markdownlint-cli2` hook. | Shell-wrapper chains with external CLI dependencies or bundled npm package trees. | Eliminates external dependency installation, shell-quoting fragility, and version-lock drift while preserving optional strict linting. Tradeoff: requires a Node.js ESM runtime wherever Layer 1 validation runs. |
| Specification-adapter indirection | Split Layer 1 procedural authoring into spec-agnostic [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md) and a dynamically resolved specification adapter via `--resolve-specs`. | Embedding concrete specification-catalog rules directly inside the authoring procedure or entrypoint skills. | Achieves single-file specification-library swappability with zero edits to core procedures or CLI code. Tradeoff: adds one indirection step (`--resolve-specs` plus adapter read) at authoring start. |
| Generic operational staging contract | Enforce `1`–`3` level `kebab-case` directory grammar, dynamic operational catalog prefix discovery, and strict plane exclusions while leaving concrete domain folders to adopting organizations. | Hardcoding a single organization's machine-local or host-specific folder taxonomy inside Layer 1 instructions and CLI validators. | Keeps `doc-creator/` reusable across any organization or workspace without coupling Layer 1 to personal layouts. Tradeoff: when the operational catalog is empty or absent, authors rely on organization-defined taxonomy rules or `H-03` requester confirmation. |

## Limitations and change implications

### Scope boundaries and external extensions

| Extension or boundary item | Ownership plane | Impact on views | Integration contract |
| --- | --- | --- | --- |
| Thin authoring entrypoint skill and operational hub (`AGENTS.md`) | External to `doc-creator/` | `VP-01` and `VP-02` define only the unidirectional delegation and isolation boundaries. | Authoring skills delegate strictly to [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md); the operational hub routes directly via its synthesized Passive Compressed Dataset Map and `INDEX.csv`. |
| Organization-specific operational dataset and domain taxonomy | Layer 2 (adopting organization) | Leaves `CVC-05` `not-assessed` until evaluated against a live populated catalog. | Integrated via sibling `../doc-operations/INDEX.csv` and `../doc-requests/`; must obey `VP-04` grammar and exclusions. |
| Layer 2 non-Markdown language verifiers (`bash-l1`, `python-l1`, `data-l1`) | Layer 2 (external) | `VP-03` classifies them as outside Layer 1 without specifying their runtime contracts. | Maintained independently outside `doc-creator/`. |

### Assumptions, model limits, and architectural risks

- **Runtime assumption:** Assumes a modern Node.js ESM runtime supporting built-in `node:*` modules without external packages; environments lacking Node.js cannot execute `doc-creator.node.mjs`.
- **Optional linter assumption:** Assumes `markdownlint-cli2` is installed independently whenever `config/markdownlint.jsonc` or `--markdownlint-config` is active; unavailability intentionally halts verification (`exit 2`) rather than downgrading silently.
- **Taxonomy drift risk:** Layer 2 authors could inadvertently place document-authoring instructions or universal Markdown guides into an operational dataset. Mitigated by `VP-04` exclusions, operational-hub boundary checks, and promotion reviews.
- **Adapter coupling risk:** Custom specification adapters could reintroduce hardcoded host paths or operational domain allowlists. Mitigated by [creator-control-panel-standard.md](creator-control-panel-standard.md) (`CPS-005`, `CPS-007`) and specification-swap validation.

### Change implications and decision route

- **Swapping specification libraries:** Alters ONLY `--specs-root`, `--specs-adapter`, `--specs-catalog` and the replacement adapter instruction. Leaves `VP-01` layer boundaries, [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md), `doc-creator.node.mjs`, optional entrypoint skills, and `VP-04` intact.
- **Modifying declarative settings or CLI contracts:** Affects `VP-02`, `VP-03`, `doc-creator/scripts/doc-creator.node.mjs`, [creator-control-panel-standard.md](creator-control-panel-standard.md), and [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md); requires re-evaluating `CVC-02` and `CVC-03`.
- **Altering layer boundaries or the generic staging taxonomy contract (`VP-04`):** Affects `VP-01`, `VP-03`, `VP-04`, and operational staging workflows; requires explicit decision authorization from the `Documentation Authority` and reconciliation of `CVC-01` through `CVC-05` before retaining current applicability.
