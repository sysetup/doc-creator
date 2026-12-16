---
title: "Document specification catalog adapter instruction"
description: >-
  Provides the executable work instruction for discovering, disambiguating, and binding document specifications from a configured catalog during Markdown authoring. Covers dynamic root resolution, compact CLI-assisted progressive catalog lookup, full contract reading, mandatory missing-specification holds, semantic discovery metadata binding, standalone and native surface projection selection, operational override precedence, external client attribution rules, and operational dataset placement classification. Preserves strict read-only protection of the specification library while verifying required, conditional, and optional content obligations before returning an actionable contract packet to the governing authoring procedure.
topics:
  - "work-instruction"
  - "specification-adapter"
  - "specification-discovery"
  - "progressive-disclosure"
  - "frontmatter-contract"
  - "document-projections"
  - "override-precedence"
  - "deviation-handling"
use_when:
  - "An author executing the governing document authoring procedure must discover and bind a specification from the configured catalog."
  - "Multiple candidate document specifications overlap and require progressive disambiguation before loading full specification bodies."
  - "A reviewer is verifying an authored document deliverable for missing-specification holds, metadata purity obligations, projection rules, Layer-2 override precedence, or operational dataset placement eligibility."
not_for:
  - "Orchestrating the overall specification-agnostic document authoring workflow, Markdown formatting rules, or file writing."
  - "Creating, editing, refactoring, or maintaining specifications inside the read-only specification collection."
  - "Governing configuration file schemas, override precedence, or system architecture descriptions."
  - "Read-only lookups, audits, or map and catalog checks over existing documentation where no document deliverable is being authored."
---

# Document specification catalog adapter instruction

**Specification ID:** `WORK-INSTRUCTION@core`.

## Contents

- [Task and applicability](#task-and-applicability)
- [Authorization and preparation](#authorization-and-preparation)
    - [Role competence and execution authority](#role-competence-and-execution-authority)
    - [Work-item confirmation and technical references](#work-item-confirmation-and-technical-references)
    - [Readiness checks and hazard controls](#readiness-checks-and-hazard-controls)
- [Detailed method](#detailed-method)
    - [Finished-document contract rules](#finished-document-contract-rules)
    - [Layer-2 operational override precedence](#layer-2-operational-override-precedence)
    - [Operational dataset placement classification matrix](#operational-dataset-placement-classification-matrix)
- [Quality and deviation control](#quality-and-deviation-control)
    - [In-process and final acceptance checks](#in-process-and-final-acceptance-checks)
    - [Mandatory hold point](#mandatory-hold-point)
    - [Deviation routes](#deviation-routes)
- [Completion and handoff](#completion-and-handoff)
    - [Cleanup and final condition](#cleanup-and-final-condition)
    - [Deliverable and handoff criteria](#deliverable-and-handoff-criteria)
    - [Required work records](#required-work-records)

## Task and applicability

This work instruction defines the single bounded, repeatable task of discovering, disambiguating, binding, and enforcing a document specification from the configured `doc-specs` collection during Step `DAP-02` of [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md).

- **Task and intended output:** Given an authorized document request and a validated `doc-creator` configuration context, produce a complete specification-binding packet containing the confirmed specification identity and relative path, extracted content obligations, finished-document frontmatter and projection contract, applicable Layer-2 operational overrides, external-client inclusion determination, and operational dataset placement classification.
- **Trigger:** Invoked during Step `DAP-02` of [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md) whenever `node <doc-creator-root>/scripts/doc-creator.node.mjs --resolve-specs` resolves `adapter` to this instruction file.
- **Covered item and station:** The configured read-only `doc-specs` collection located at `<specs-root>` (Markdown document specifications organized across families `00-governance/` through `05-evidence/`, indexed by Tier-1 `INDEX.csv` and queried via `--find-spec`).
- **Task limits:** Covers read-only specification discovery, contract interpretation, finished-document metadata and projection binding, Layer-2 override precedence, and dataset-placement classification only. Excludes general GFM hygiene, file writing, dataset catalog indexing, Option 2A CLI validation execution, and authoring or modifying files inside `<specs-root>`.

## Authorization and preparation

### Role competence and execution authority

- **Eligible role:** `Author` (agent or operator executing an active document request under [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md)).
- **Execution-time authorization:** Existence of this instruction confers zero authority to write files, waive a missing specification, or edit `<specs-root>`. Execution requires an active request passing Step `DAP-01` of the governing procedure; releasing a missing-specification hold (`HOLD-SPEC-01`) requires explicit written authorization from the `Requester`.

### Work-item confirmation and technical references

Confirm the exact specification collection and configuration before inspecting any candidate contract:

1. Execute `node <doc-creator-root>/scripts/doc-creator.node.mjs --resolve-specs` (passing `--workspace <dir>` when operating inside a workspace) and verify exit `0` with deterministic JSON `{ "root", "adapter", "catalog" }`. Never hardcode machine-local absolute home paths.
1. Confirm `adapter` points to this file, `root` resolves to a readable non-symlink non-world-writable directory, and `<specs-root>/<specs-catalog>` (`INDEX.csv`) is present, readable, and non-world-writable.

Required read-only tools and technical references:

- `node` and `<doc-creator-root>/scripts/doc-creator.node.mjs` (`--resolve-specs` and `--find-spec`).
- `<specs-root>/INDEX.csv`: Compact RFC 4180 Tier-1 discovery catalog with exact 5-column header `family,type,title,path,summary`.
- `<specs-root>/authoring/families.json`: Authoritative family boundary registry (consult only when family placement boundaries require disambiguation).
- Confirmed `<specs-root>/<family>/<spec-file>.spec.md` contract file(s). Avoid loading `<specs-root>/CATALOG.json` (`~240` KiB) into agent context; use `--find-spec` instead.

### Readiness checks and hazard controls

- **Read-only integrity (mandatory control):** `<specs-root>` and every file inside it are strictly read-only at all times. Never create, modify, rename, delete, or reformat any file beneath `<specs-root>`.
- **Progressive-disclosure discipline:** Never read all specification files, load full bodies of unconfirmed candidates, or ingest the full derived `CATALOG.json`; follow strict `--find-spec` / Tier-1 `INDEX.csv` -> shortlisted frontmatter -> single full-read escalation to prevent context distortion and misselection.
- **Fact-grounding boundary:** A specification defines structural obligations only; it never supplies project facts, approvals, or completed operational records.
- **Inapplicable controls:** Physical equipment hazards and pre-work mechanical signoffs do not apply to read-only catalog lookup; read-only filesystem protection, strict progressive disclosure, and `HOLD-SPEC-01` replace them as the active task controls.

## Detailed method

Execute steps `DSI-01` through `DSI-06` in strict sequence. Every conditional branch MUST resolve to a defined next step, hold, stop, or escalation.

| Step ID | Action | Expected observation or check | Failure or deviation route |
| --- | --- | --- | --- |
| `DSI-01` | Run `node <doc-creator-root>/scripts/doc-creator.node.mjs --resolve-specs [--workspace <dir>]` to confirm `{ root, adapter, catalog }`. | Exit `0`, real non-symlink non-world-writable paths, and `<specs-catalog>` header equals `family,type,title,path,summary`. | Non-zero exit or missing file -> STOP (`DEV-01`); schema mismatch -> STOP (`DEV-03`). |
| `DSI-02` | Run `node <doc-creator-root>/scripts/doc-creator.node.mjs --find-spec` using `--id <spec-id>`, `--family <family>`, or `--query <terms>` (falling back to scanning `<specs-root>/<specs-catalog>` directly only when broad family browsing is required), matching purpose, intended decision/action, and scope boundary against `family`, `type`, `title`, and `summary`. | Compact shortlist of plausible candidate specifications with relative paths inside `<specs-root>` plus their extracted frontmatter metadata. | `0` candidates -> STOP at `HOLD-SPEC-01` (`DEV-02`). `1+` candidates -> proceed to `DSI-03`. |
| `DSI-03` | Inspect the Tier-2 metadata (`topics`, `use_when`, `not_for`) returned by `--find-spec` (or read only the leading YAML frontmatter `---` to `---` of shortlisted `.spec.md` files when full `description` prose is needed) without loading `CATALOG.json`. | Exactly `1` candidate satisfies `use_when` and violates zero `not_for` exclusions. | `0` valid matches -> STOP at `HOLD-SPEC-01` (`DEV-02`). Unresolved tie -> escalate to `Requester` (`DEV-04`). Exactly `1` valid match -> proceed to `DSI-04`. |
| `DSI-04` | Read the single confirmed `.spec.md` file completely from line `1` to EOF. Extract `Specification ID`, scope boundaries, authoring inputs, unresolved-fact rules, Required / Conditional / Optional section roles, MUST / SHOULD / MAY obligations, content definitions, and quality criteria. | Complete checklist of mandatory and conditional content obligations plus explicit list of missing project facts. | Unreadable, missing, symlinked, or malformed `.spec.md` -> STOP (`DEV-01`). Contract excludes the request -> STOP (`DEV-02`). |
| `DSI-05` | Bind the finished-document metadata, specification-provenance marker, projection, Layer-2 operational override precedence, and external-client contracts using [Finished-document contract rules](#finished-document-contract-rules) and [Layer-2 operational override precedence](#layer-2-operational-override-precedence). | Unambiguous frontmatter schema (or native-surface projection contract), exact H1 requirement, mandatory `**Specification ID:**` body marker rule, active Layer-2 overrides, and external-client inclusion determination. | Request conflicts with mandatory specification constraints -> escalate to `Requester` (`DEV-04`). |
| `DSI-06` | Classify the confirmed document type against [Operational dataset placement classification matrix](#operational-dataset-placement-classification-matrix), verify `<specs-root>` remains unmodified, and return the complete specification-binding packet to `DAP-02`. | Confirmed classification (`dataset-eligible` vs. `excluded / explicit-path-only`) and clean read-only state. | Ambiguous operational vs. point-in-time boundary -> classify conservatively as `excluded / explicit-path-only` and request explicit output path (`DEV-04`). |

### Finished-document contract rules

Apply these binding `doc-specs` rules during `DSI-05`:

1. **Semantic-Discovery YAML frontmatter (`FM-01`):** Required at the top of every standalone Markdown finished document, enclosed between `---` delimiter lines in exact key order:
    - `title`: Double-quoted string (`3` to `160` characters) matching the document's single GFM H1 heading verbatim.
    - `description`: `60` to `140` neutral retrieval words with a leading sentence of `8` to `22` words stating the document's scope and purpose.
    - `topics`: Sequence of `3` to `12` lowercase `kebab-case` domain terms.
    - `use_when`: Sequence of `2` to `6` neutral task conditions describing when a reader or agent should select the document.
    - `not_for`: Conditional sequence of `1` to `5` grounded exclusions; MUST be omitted completely when empty rather than written as an empty array.
1. **Semantic purity (`FM-02`):** Frontmatter values MUST exclude internal rule or specification identifiers, version strings, commit hashes, filesystem paths, filenames or file extensions, build metadata, and unresolved template delimiters. Scope boundaries, triggers, authority, maintenance ownership, and specification provenance belong strictly in the document body (while dataset-level VCS versioning and declared default maintainer MAY be inherited when governed inside a unified operational dataset).
1. **Specification provenance marker (`Specification ID`):** For standalone and `FM-01` frontmatter-bearing projections (`PLAN.md` when carrying `FM-01`), every document created from `doc-specs` MUST include a brief body marker identifying the bound specification's exact `Specification ID` extracted in `DSI-04`, formatted verbatim as ``**Specification ID:** `<SPEC-ID>`.`` (for example, ``**Specification ID:** `GUIDE@core`.``). Place this marker as a single standalone line immediately below the document's single GFM H1 heading, separated by single blank lines above and below. Never place the `Specification ID` inside YAML frontmatter (preserving `FM-02`). Frontmatter-free native projections follow their bound native contracts without YAML frontmatter.
1. **Required, Conditional, and Optional semantics:**
    - **Required** content MUST appear in every finished document of that type.
    - **Conditional** content MUST appear whenever its stated predicate holds and SHOULD be omitted (or explicitly attested only when required by the specification) when the predicate does not hold.
    - **Optional** content MAY be included to improve clarity without obscuring required content.
    - **MUST** and **MUST NOT** express strict requirements and prohibitions; **SHOULD** expresses the standard choice requiring documented justification for departure; **MAY** expresses an explicit option.
1. **Standalone vs. native-surface projections:** Check the confirmed specification's projection table before drafting. Apply the **standalone** projection (mandatory 5-key `FM-01`/`FM-02` YAML frontmatter, matching single H1, `**Specification ID:**` marker, and `2`–`4` token `kebab-case` `.md` filename, validated via `--check-doc`) by default. Apply a **native** projection only when the specification defines it and the request explicitly targets it:
    - **Native `AGENTS.md` (`AGENTS-MD@core`):** Line-1 H1, zero YAML frontmatter, validated via `--check-agents` (plus `--check-map` when carrying a Passive Compressed Dataset Map).
    - **Native `README.md` (`README@core`):** Line-1 H1, zero YAML frontmatter, automatic projection of declared `Organization and Branding` keys (`organization`, `brand.ascii`, `brand.tagline`, `brand.website`) on first-party repository roots absent explicit opt-out, bounded safe Git-host HTML and GFM alerts permitted under tracked `config/markdownlint-readme.jsonc`, validated via `--check-markdown --profile readme`.
    - **Other frontmatter-free native surfaces (`CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `SKILL.md`, `LICENSE.md`, `THIRD-PARTY-NOTICES.md`, `PULL_REQUEST_TEMPLATE.md`, and other spec-defined native surfaces):** Line-1 H1, zero YAML frontmatter, validated via `--check-markdown`.
    - **`FM-01` workspace plan (`PLAN.md` when carrying `FM-01`):** Validated via `--check-doc`.
1. **External-client conditional rule:** Include the `Client or receiving party` element in the identity or scope section ONLY when a named external party commissions or receives the work, stating that party's established name and relationship (such as client or receiving organization). Omit it for internal documents unless a specific project policy requires explicit negative attestation. Never invent a party, and never place a party name in the specification ID, filename, or document type name.

### Layer-2 operational override precedence

Vendorized files inside `<specs-root>` remain strictly read-only at all times. Whenever a generic clause inside a read-only `.spec.md` conflicts with active Layer 1 (`doc-creator/`) verification contracts or active Layer 2 operational dataset governance (such as `doc-operations/`), apply this explicit precedence (`Layer 1 / Layer 2 operational governance > generic doc-specs prose`) across five bounded areas without modifying `<specs-root>`:

1. **Leading summary length (`FM-01`):** Layer 1 `doc-creator` enforces an `8`–`22`-word leading sentence in `description` for deterministic `INDEX.csv` `summary` extraction, overriding looser prose examples inside individual `.spec.md` files.
1. **Body provenance marker:** Standalone and `FM-01` frontmatter-bearing deliverables MUST include the post-H1 ``**Specification ID:** `<SPEC-ID>`.`` marker even when a generic `.spec.md` does not repeat that exact formatting rule.
1. **Dataset edition tracking:** Operational dataset leaves track editions through the owning dataset repository's Git commit history (zero per-dataset `CHANGELOG.md` mandate) whenever Layer 2 dataset architecture forbids standalone dataset changelogs.
1. **Catalog schema and inherited maintainer:** Operational catalogs use the 4-column RFC 4180 schema (`domain,title,path,summary`) and inherit default maintainer attribution from `config/settings.md` rather than adding per-file maintainer columns to `INDEX.csv`.
1. **Zero volatile versions and single ownership:** Inside an operational dataset enforcing single-owner autonomy and zero volatile third-party version pins, Layer 2 operational governance supersedes generic `PRODUCT-GUIDE@core` or `RUNBOOK@core` product-version-range prompts (verifiable tool/runtime version pins stay exclusively in the owning runtime manifests).

### Operational dataset placement classification matrix

Apply this classification during `DSI-06` so Step `DAP-03` and Step `DAP-06` of [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md) route outputs safely without polluting reusable operational dataset catalogs:

| `doc-specs` family or artifact class | Operational dataset eligibility | Routing rule |
| --- | --- | --- |
| `00-governance/` (policies, internal standards, engineering guides) | `dataset-eligible` | Eligible for direct Git-native authoring inside an authorized operational dataset repository (indexed in `<dataset-root>/INDEX.csv`) or an explicit authorized output path. |
| `01-processes/` (lifecycle processes, operational runbooks, playbooks, standard operating procedures, work instructions) | `dataset-eligible` | Eligible for direct Git-native authoring inside an authorized operational dataset repository or an explicit authorized output path. |
| `02-plans/` (durable operational, continuity, maintenance, and assurance baselines) | `dataset-eligible` (conditional on reusable operational scope) | Eligible for an operational dataset repository only when intended as a durable reusable operational baseline; project-specific or one-time execution plans require an explicit output path outside operational datasets. |
| `03-specifications/` (reusable architecture descriptions, interface/design specifications, reference guides) | `dataset-eligible` (conditional on reusable operational scope) | Eligible for an operational dataset repository only when intended as a reusable operational reference; product- or project-specific specifications require an explicit output path. |
| `04-control/` (registers, decision logs, matrices, change/service requests) | `excluded / explicit-path-only` | Never place inside a reusable operational dataset catalog; require an explicit authorized project or workspace output path. |
| `05-evidence/` (logs, execution records, incident reports, audit reports, assessment evidence, review records, test reports, release notes, handoffs) | `excluded / explicit-path-only` | Strictly non-operational point-in-time evidence; never place inside a reusable operational dataset catalog; require an explicit authorized output path. |
| Native-surface projections (`AGENTS.md`, `README.md`, `CHANGELOG.md`, `SKILL.md`, `LICENSE.md`, `PLAN.md`) and Layer 1 documents (`doc-creator/`) | `excluded / explicit-path-only` | Never place inside an operational dataset catalog tree; if an explicit path targets an operational dataset tree, enter `H-03` and request an outside path. |
| Ephemeral artifacts (research findings summaries, drafts, scratch notes, conversation transcripts) | `excluded / explicit-path-only` | Never place inside a reusable operational dataset catalog; require an explicit authorized output path. |

Exclusion from an operational dataset does not forbid authoring the document under its matching `doc-specs` specification; it requires writing strictly to an explicit authorized output path outside operational dataset trees.

## Quality and deviation control

### In-process and final acceptance checks

| Check ID | Stage | Assessable acceptance criterion | Response to failure |
| --- | --- | --- | --- |
| `CHK-01` | `DSI-01` | `--resolve-specs` exits `0` with non-symlink non-world-writable `root`, `adapter`, `catalog`, and `INDEX.csv` header equals `family,type,title,path,summary`. | Stop immediately (`DEV-01` or `DEV-03`); do not guess catalog locations or column layouts. |
| `CHK-02` | `DSI-02`–`DSI-03` | Progressive disclosure followed strictly (`--find-spec` / `INDEX.csv` first, shortlisted frontmatter for every candidate without loading `CATALOG.json`, and full body only for the confirmed specification). | Discard ungrounded assumptions and re-run Tier-1/Tier-2 selection cleanly before binding. |
| `CHK-03` | `DSI-02`–`DSI-03` | Exactly one confirmed `.spec.md` satisfies the request's purpose and violates zero `not_for` exclusions. | On `0` matches, stop at `HOLD-SPEC-01` (`DEV-02`); on unresolved tie, pause and escalate (`DEV-04`). |
| `CHK-04` | `DSI-04`–`DSI-06` | All Required and applicable Conditional obligations, `FM-01`/`FM-02` frontmatter, any supported native-surface projection, mandatory body `**Specification ID:**` marker, applicable Layer-2 overrides, external-client rule, and placement classification are bound explicitly with zero invented facts. | Resolve ambiguity with `Requester` (`DEV-04`) before returning packet to `DAP-02`. |
| `CHK-05` | Final handoff | `<specs-root>` remains completely unmodified, zero holds remain unapproved, and complete binding packet satisfies `DAP-03` entry criteria. | Block handoff; report exact gap or integrity defect (`DEV-01` / `DEV-02`). |

### Mandatory hold point

Hold identifier: `HOLD-SPEC-01`.

- **Trigger:** Zero specifications in `<specs-root>/INDEX.csv` (confirmed via `--find-spec` or leading frontmatter `not_for` checks) match the requested document's purpose and scope boundary.
- **Mandatory action:** **MUST STOP IMMEDIATELY** and notify the `Requester`. Proceed only with a matching specification.
- **Release authority and evidence:** Resume selection after written `Requester` direction identifying an applicable existing specification or correcting the request scope. Confirm the match through `DSI-02`–`DSI-04`.

### Deviation routes

1. **`DEV-01` (Missing, symlinked, world-writable, or unreadable specification resources or write-boundary threat):** Halt immediately, preserve `<specs-root>` untouched, report the exact failing path or `--resolve-specs` / `--find-spec` error to the `Requester` and `Documentation Authority`, and resume only after integrity is restored and `CHK-01` passes.
1. **`DEV-02` (No matching specification — `HOLD-SPEC-01`):** Stop before binding, report each inspected candidate's exclusion to the `Requester`, and require the release evidence above.
1. **`DEV-03` (Catalog schema mismatch):** Stop, report the observed and expected catalog headers to the `Documentation Authority`, and resume only after `CHK-01` passes.
1. **`DEV-04` (Candidate tie, contract conflict, or placement-classification ambiguity):** Pause before drafting, present the concrete options and trade-offs to the `Requester`, and resume only after explicit confirmation of deliverable type, scope adaptation, or explicit output path.

## Completion and handoff

### Cleanup and final condition

Confirm that zero temporary files, edits, or metadata changes were made anywhere inside `<specs-root>` (strict read-only invariant).

### Deliverable and handoff criteria

Hand back the completed specification-binding packet to the `Author` at Step `DAP-02` of [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md) for immediate entry into Step `DAP-03`. Acceptance of the handoff requires all four verified items below (serving as the final acceptance check):

1. Confirmed `Specification ID` and relative `.spec.md` path inside `<specs-root>`.
1. Extracted Required, applicable Conditional, and Optional section-role obligations, normative constraints, applicable Layer-2 overrides, and explicit inventory of any unresolved project facts.
1. Bound finished-document contract: `FM-01`/`FM-02` frontmatter and applicable projection (including native `README.md` branding/lint profile or other native verification routes), mandatory ``**Specification ID:** `<SPEC-ID>`.`` body provenance marker rule when applicable, plus external-client inclusion or omission determination.
1. Confirmed operational dataset placement classification (`dataset-eligible` vs. `excluded / explicit-path-only`) with `HOLD-SPEC-01` cleared by a verified match.

### Required work records

These recording instructions govern future executions of this task and do not assert that execution records or approvals already exist. The `Author` MUST capture the following items inside the governing procedure's completion record (`DAP-06` of [creator-document-authoring-procedure.md](creator-document-authoring-procedure.md)):

- Selected `Specification ID` and `.spec.md` relative path.
- Tier-1 and `--find-spec` Tier-2 selection evidence.
- Exact written `Requester` release attribution if `HOLD-SPEC-01` or `DEV-04` occurred.
- Final operational dataset placement classification (`dataset-eligible` vs. `excluded / explicit-path-only`).
