# Declarative Host and Workspace Settings

This file declares uniform non-secret authoring, attribution, documentary, branding, and host defaults read directly by agents without external template renderers or query scripts.

## Precedence and Guardrails

- **Precedence:** Resolve defaults in strict order `Explicit task instruction > Workspace override (<workspace>/.agents/doc-creator/config/settings.md) > Host settings (<doc-creator-root>/config/settings.md)`.
- **Zero Secrets:** Store zero passwords, API tokens, private keys, certificates, credentials, volatile tool versions, or hardcoded user-home paths here.
- **Opt-In Branding:** Do not emit `brand.ascii`, `brand.tagline`, or `brand.website` unless explicitly requested by the user or mandated by an active convention (such as a first-party repository-root `README.md` without an explicit opt-out).
- **Rights Preservation:** Never overwrite existing or third-party copyright holders, years, notices, or licenses.
- **License Templates:** Store verbatim SPDX license templates under `config/licenses/<SPDX-ID>`.

## Organization and Branding

| Key | Value |
| --- | --- |
| `organization` | `Example Organization` |
| `brand.tagline` | `> Documentation engineering.` |
| `brand.website` | `example.org` |

### Brand ASCII Mark (`brand.ascii`)

```text
  ___   ___   ___
 |   \ / _ \ / __|
 | |) | (_) | (__
 |___/ \___/ \___|
```

## Developer Attribution

| Key | Value |
| --- | --- |
| `developer.author` | `Developer Name` |
| `developer.role` | `Software Developer` |
| `developer.organization` | `Example Organization` |
| `developer.license` | `MIT` |

## Maintainer and Document Defaults

| Key | Value |
| --- | --- |
| `maintainer.actor` | `maintainer` |
| `maintainer.id` | `DOC-001` |
| `maintainer.name` | `Documentation Maintainer` |
| `maintainer.role` | `Documentation Authority` |
| `document.classification` | `Internal` |
| `document.date_format` | `YYYY-MM-DD` |
| `document.id_prefix` | `DOC` |
| `document.review_cycle_months` | `12` |
| `document.timestamp_format` | `RFC 3339 with explicit offset` |

## Host Metadata

| Key | Value |
| --- | --- |
| `host.alias` | `documentation-host` |
| `host.timezone` | `UTC` |
