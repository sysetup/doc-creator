/**
 * Layer-1 document generator CLI for declarative configuration checks,
 * specification resolution, Option 2A Markdown validation, atomic document
 * output, and generic RFC 4180 catalog management.
 *
 * Usage:
 *   node doc-creator.node.mjs --help
 *   node doc-creator.node.mjs --version
 *   node doc-creator.node.mjs --check-config [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]
 *   node doc-creator.node.mjs --resolve-specs [--config-dir <dir>] [--workspace <dir>] [--specs-root <dir>] [--specs-adapter <file>] [--specs-catalog <relpath>]
 *   node doc-creator.node.mjs --find-spec [--id <spec-id>] [--family <family>] [--query <text>] [--limit <n>] [--config-dir <dir>] [--workspace <dir>] [--specs-root <dir>] [--specs-adapter <file>] [--specs-catalog <relpath>] [<query...>]
 *   node doc-creator.node.mjs --check-doc <file...> [--root <dir>] [--operational-root <dir>] [--dataset-mode] [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]
 *   node doc-creator.node.mjs --check-markdown <file...> [--profile <default|readme>] [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]
 *   node doc-creator.node.mjs --write-doc <dest> [--root <dir>] [--workspace <dir>] [--config-dir <dir>] [--mode <0600|0640>] [--revise] [--exception <record>]
 *   node doc-creator.node.mjs --check-index --root <dir>
 *   node doc-creator.node.mjs --check-coherence --root <dir> [--peer-root <dir>] [--hub <agents-file>] [--allowed-domains <csv>] [--forbid-relpath <relpath>]... [--overlap-threshold <number>] [--format text|json]
 *   node doc-creator.node.mjs --write-index --root <dir>
 *   node doc-creator.node.mjs --check-agents <agents-file...>
 *   node doc-creator.node.mjs --check-map <agents-file> --root <dataset-root>
 *   node doc-creator.node.mjs --write-map <agents-file> --root <dataset-root>
 */

import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

/** First-party semantic version of the Layer-1 CLI. */
export const VERSION = '2.1.0';

/** Maximum regular file size accepted for YAML and Markdown inputs (1 MiB). */
export const MAX_FILE_BYTES = 1048576;

/** Maximum byte size for an operational dataset document (30 KiB). */
export const MAX_DATASET_DOC_BYTES = 30720;

/** Byte threshold above which an operational dataset document requires `## Contents` (10 KiB). */
export const DATASET_TOC_BYTE_THRESHOLD = 10240;

/** Line-count threshold above which an operational dataset document requires `## Contents`. */
export const DATASET_TOC_LINE_THRESHOLD = 80;

/** Maximum byte size for an agents instruction file carrying a Passive Compressed Dataset Map. */
export const MAX_AGENTS_MAP_FILE_BYTES = 24000;

/** Canonical delimiter lines bounding the Passive Compressed Dataset Map. */
export const DATASET_MAP_BEGIN = '<!-- BEGIN DATASET MAP -->';
export const DATASET_MAP_END = '<!-- END DATASET MAP -->';

/** Bounded subprocess timeout in milliseconds for optional markdownlint-cli2. */
export const DEFAULT_MARKDOWNLINT_TIMEOUT_MS = 15000;

const SCRIPT_FILE = fileURLToPath(import.meta.url);
const SCRIPT_DIR = path.dirname(SCRIPT_FILE);
const DEFAULT_CONFIG_DIR = path.resolve(SCRIPT_DIR, '../config');
const UTF8_DECODER = new TextDecoder('utf-8', {fatal: true});

const DEFAULT_SPECS_ROOT = '../doc-specs';
const DEFAULT_SPECS_ADAPTER = 'instructions/creator-doc-specs-instruction.md';
const DEFAULT_SPECS_CATALOG = 'INDEX.csv';
const DEFAULT_OUTPUT_MODE = '0600';
const DEFAULT_FIND_SPEC_LIMIT = 10;
const MAX_FIND_SPEC_LIMIT = 50;

/** Closed 19-key schema required in primary `config/settings.md` (CPS-003). */
export const REQUIRED_SETTINGS_KEYS = Object.freeze([
  'brand.ascii',
  'brand.tagline',
  'brand.website',
  'developer.author',
  'developer.license',
  'developer.organization',
  'developer.role',
  'document.classification',
  'document.date_format',
  'document.id_prefix',
  'document.review_cycle_months',
  'document.timestamp_format',
  'host.alias',
  'host.timezone',
  'maintainer.actor',
  'maintainer.id',
  'maintainer.name',
  'maintainer.role',
  'organization',
]);
const REQUIRED_SETTINGS_KEY_SET = new Set(REQUIRED_SETTINGS_KEYS);

const MARKDOWN_PROFILES = Object.freeze({
  default: 'markdownlint.jsonc',
  readme: 'markdownlint-readme.jsonc',
});

const SPECS_CATALOG_HEADER = Object.freeze(['family', 'type', 'title', 'path', 'summary']);
const SPECS_CATALOG_HEADER_LINE = SPECS_CATALOG_HEADER.join(',');

const EXTERNAL_STANDARD_PREFIXES = new Set([
  'AES', 'ANSI', 'ASCII', 'BCP', 'CIS', 'CVE', 'CWE', 'DOC', 'EXAMPLE', 'FIPS',
  'HTTP', 'HTTPS', 'IEC', 'IEEE', 'ISO', 'LATIN', 'MIME', 'NIST', 'PEP', 'PKCS',
  'POSIX', 'PSR', 'RFC', 'RSA', 'SHA', 'SHA1', 'SHA2', 'SHA3', 'SPDX', 'SSH',
  'TLS', 'UTF', 'UTF8', 'UTF16', 'UTF32', 'WCAG',
]);

const BODY_RULE_ID_RE = /\b([A-Z]{2,6}\d?|[A-Z]\d)-(\d{2,4})\b/g;
const BODY_RULE_DEF_RE =
  /^(?:\|\s*`?([A-Z]{2,6}\d?|[A-Z]\d)-\d{2,4}`?(?:\s[^|]*)?\||\s*(?:-|\d+\.)\s+\*\*`?([A-Z]{2,6}\d?|[A-Z]\d)-\d{2,4}`?| {0,3}#{2,6}\s+(?:.*[\s`])?([A-Z]{2,6}\d?|[A-Z]\d)-\d{2,4}`?)/;
const EXCLUDED_HEADING_RE =
  /^(?:examples?|references?|illustrations?)\b|\breferences$|\b(?:normative|informative|external|related|cross)[\s-]+references?\b/i;
const MARKDOWNLINT_DIRECTIVE_RE =
  /<!--\s*markdownlint-(?:disable|enable|configure-file|capture|restore)\b/i;

const OCTAL_MODE_RE = /^06[04]0$/;
const DIR_SEGMENT_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+){0,3}$/;
const DOC_BASENAME_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+){1,3}\.md$/;
const TOPIC_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const JSON_NUMBER_RE = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/;

const NATIVE_SURFACE_BASENAMES = new Set([
  'PLAN.md',
]);

const REPO_ROOT_META_FILES = new Set([
  'README.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'LICENSE.md',
]);

const REQUIRED_FRONTMATTER_KEYS = Object.freeze([
  'title',
  'description',
  'topics',
  'use_when',
]);
const OPTIONAL_FRONTMATTER_KEYS = Object.freeze([
  ...REQUIRED_FRONTMATTER_KEYS,
  'not_for',
]);

const CATALOG_HEADER = Object.freeze(['domain', 'title', 'path', 'summary']);
const CATALOG_HEADER_LINE = CATALOG_HEADER.join(',');

const TEMPLATE_DELIM_RE = /(?:\{\{|\}\}|\{%|%\})/;
const SPEC_ID_RE = /\b[A-Z][A-Z0-9-]*@[a-z][a-z0-9-]*\b/;
const INTERNAL_RULE_ID_RE =
  /(?!\b(?:SHA|AES|UTF|ISO|IEC|IEEE|RFC|TLS|SSH|RSA|ANSI|NIST|FIPS|CVE|CWE)-)\b(?:[A-Z]{2,6}\d?-\d{2,4}|[A-Z]\d-\d{3}|MD\d{3})\b/;
const VERSION_STRING_RE =
  /\bv\d+(?:\.\d+)*\b|\b\d+\.\d+(?:\.\d+)?(?:-[0-9A-Za-z.-]+)?\b|\b(?:version|edition|revision)\s+\d+(?:\.\d+)*\b/i;
const HASH_FULL_RE = /\b[0-9a-f]{40,64}\b/i;
const HASH_PREFIXED_RE = /\b(?:sha(?:256|512|1)?|commit|git)[:@\s]+[0-9a-f]{7,64}\b/i;
const HASH_SHORT_RE = /\b(?=[0-9a-f]{7,39}\b)(?=.*\d)(?=.*[a-f])[0-9a-f]{7,39}\b/;
const HOME_PATH_RE = /\$HOME\b|\$\{HOME\}|~\/|%USERPROFILE%/;
const ABS_UNIX_PATH_RE =
  /(?:^|[\s("'`])\/(?:home|etc|var|usr|opt|tmp|run|srv|root|proc|sys|dev|bin|sbin|lib|mnt|media)\b|(?:^|[\s("'`])\/[A-Za-z0-9._-]+\/[A-Za-z0-9._/-]+/;
const REL_PATH_PREFIX_RE = /(?:^|[\s("'`])\.\.?\/[A-Za-z0-9._-]+/;
const WIN_PATH_RE = /\b[A-Za-z]:\\/;
const NUMBERED_DIR_RE = /\b\d{2}-[a-z][a-z0-9-]*\/?/;
const TRAILING_SLASH_DIR_RE = /(?:^|[\s("'`])[a-z0-9._-]+\/(?=[\s,.;:)"'`]|$)/;
const FILENAME_EXT_RE =
  /\b[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\.(?:md|yaml|yml|json|jsonc|csv|toml|xml|mjs|cjs|ts|tsx|py|sh|bash|txt|lock|ini|cfg|conf|patch|log)\b|\B\.[a-z0-9_-]+\.(?:jsonc|json|yaml|yml|md)\b/i;
const LOWERCASE_JS_FILENAME_RE = /\b[a-z][a-z0-9_-]*\.js\b/;

/**
 * Structured CLI error with deterministic exit status (`1` validation/missing,
 * `2` usage/filesystem/symlink/prerequisite failure).
 */
export class CliError extends Error {
  /**
   * @param {number} exitCode
   * @param {string} message
   * @param {string[]} [details]
   */
  constructor(exitCode, message, details = []) {
    super(message);
    this.name = 'CliError';
    this.exitCode = exitCode;
    this.details = details;
  }
}

/**
 * Returns `fs.lstatSync` metadata or `null` when the entry does not exist.
 * @param {string} targetPath
 * @returns {fs.Stats | null}
 */
function lstatOrNull(targetPath) {
  try {
    return fs.lstatSync(targetPath);
  } catch (err) {
    if (err && typeof err === 'object' && err.code === 'ENOENT') {
      return null;
    }
    const reason = err instanceof Error ? err.message : String(err);
    throw new CliError(2, `Filesystem stat failed for ${targetPath}: ${reason}`);
  }
}

/**
 * Verifies a path exists as a non-symlink directory.
 * @param {string} dirPath
 * @param {string} label
 * @returns {string}
 */
function assertRealDirectory(dirPath, label) {
  const resolved = path.resolve(dirPath);
  const st = lstatOrNull(resolved);
  if (st === null) {
    throw new CliError(2, `${label} does not exist: ${resolved}`);
  }
  if (st.isSymbolicLink()) {
    throw new CliError(2, `${label} must not be a symlink: ${resolved}`);
  }
  if (!st.isDirectory()) {
    throw new CliError(2, `${label} must be a directory: ${resolved}`);
  }
  return resolved;
}

/**
 * Verifies a path exists as a non-symlink regular file.
 * @param {string} filePath
 * @param {string} label
 * @returns {string}
 */
function assertRealFile(filePath, label) {
  const resolved = path.resolve(filePath);
  const st = lstatOrNull(resolved);
  if (st === null) {
    throw new CliError(2, `${label} does not exist: ${resolved}`);
  }
  if (st.isSymbolicLink()) {
    throw new CliError(2, `${label} must not be a symlink: ${resolved}`);
  }
  if (!st.isFile()) {
    throw new CliError(2, `${label} must be a regular file: ${resolved}`);
  }
  return resolved;
}

/**
 * Verifies a path is not world-writable (`mode & 0o002 === 0`).
 * Accepts standard Debian user/group modes (`0700`/`0755`/`0775`, `0600`/`0644`/`0664`)
 * while rejecting insecure world-writable modes (`o+w`).
 * @param {string} targetPath
 * @param {string} label
 */
function assertNoWorldWrite(targetPath, label) {
  const resolved = path.resolve(targetPath);
  const st = lstatOrNull(resolved);
  if (st === null) {
    throw new CliError(2, `${label} does not exist: ${resolved}`);
  }
  if ((st.mode & 0o002) !== 0) {
    throw new CliError(
      2,
      `${label} must not be world-writable: ${resolved}`,
    );
  }
}

/**
 * Verifies `targetPath` is contained within `anchorDir` and that no path
 * segment under `anchorDir` is a symlink.
 * @param {string} anchorDir
 * @param {string} targetPath
 * @param {string} label
 * @param {boolean} [allowEqual]
 * @returns {string}
 */
function assertContainedNoSymlink(anchorDir, targetPath, label, allowEqual = false) {
  const base = path.resolve(anchorDir);
  const target = path.resolve(targetPath);
  const rel = path.relative(base, target);
  if (rel === '') {
    if (!allowEqual) {
      throw new CliError(2, `${label} must resolve inside ${base}: ${target}`);
    }
    return target;
  }
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new CliError(2, `${label} escapes containment root ${base}: ${target}`);
  }
  const parts = rel.split(path.sep);
  let cur = base;
  for (const part of parts) {
    cur = path.join(cur, part);
    const st = lstatOrNull(cur);
    if (st === null) {
      throw new CliError(2, `${label} does not exist: ${target}`);
    }
    if (st.isSymbolicLink()) {
      throw new CliError(2, `${label} traverses a symlink at ${cur}`);
    }
  }
  return target;
}

/**
 * Checks every path segment from the common ancestor of `originDir` and
 * `targetPath` down to `targetPath` to reject symlinked ancestors or targets.
 * @param {string} originDir
 * @param {string} targetPath
 * @param {string} label
 */
function assertNoSymlinkFromCommonAncestor(originDir, targetPath, label) {
  const originParts = path.resolve(originDir).split(path.sep);
  const targetParts = path.resolve(targetPath).split(path.sep);
  let commonLen = 0;
  while (
    commonLen < originParts.length &&
    commonLen < targetParts.length &&
    originParts[commonLen] === targetParts[commonLen]
  ) {
    commonLen += 1;
  }
  let cur = commonLen <= 1 ? path.sep : targetParts.slice(0, commonLen).join(path.sep);
  for (let i = commonLen; i < targetParts.length; i += 1) {
    cur = path.join(cur, targetParts[i]);
    const st = lstatOrNull(cur);
    if (st === null) {
      throw new CliError(2, `${label} does not exist: ${targetPath}`);
    }
    if (st.isSymbolicLink()) {
      throw new CliError(2, `${label} traverses a symlink at ${cur}`);
    }
  }
}

/**
 * Checks every path segment from the filesystem root down to `targetPath`
 * to reject symlinked ancestors or targets.
 * @param {string} targetPath
 * @param {string} label
 * @returns {string}
 */
function assertNoSymlinkPath(targetPath, label) {
  const resolved = path.resolve(targetPath);
  assertNoSymlinkFromCommonAncestor(path.parse(resolved).root, resolved, label);
  return resolved;
}

/**
 * Checks whether a value is a plain key-value object.
 * @param {unknown} value
 * @returns {boolean}
 */
function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Defines a data property without triggering prototype setters.
 * @param {Record<string, unknown>} target
 * @param {string} key
 * @param {unknown} value
 */
function setOwnProperty(target, key, value) {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  });
}

/**
 * Strict YAML 1.2 JSON-compatible subset parser.
 * Rejects CR, tabs, NUL, Unicode line separators, directives, multiple
 * documents, anchors, aliases, tags, merge keys, and duplicate mapping keys.
 */
export class StrictYamlParser {
  /**
   * Parses strict YAML text into plain JS values.
   * @param {string} text
   * @param {{allowDocumentStart?: boolean}} [options]
   * @returns {unknown}
   */
  static parse(text, options = {}) {
    const parser = new StrictYamlParser(text, options);
    return parser.parseDocument();
  }

  /**
   * @param {string} text
   * @param {{allowDocumentStart?: boolean}} [options]
   */
  constructor(text, options = {}) {
    this.text = text;
    this.allowDocumentStart = options.allowDocumentStart !== false;
    this.lines = [];
    this.index = 0;
  }

  /**
   * Validates raw text hygiene and parses a single YAML document.
   * @returns {unknown}
   */
  parseDocument() {
    this.validateRawCharacters(this.text);
    const normalized = this.text.endsWith('\n') ? this.text.slice(0, -1) : this.text;
    this.lines = normalized.length === 0 ? [] : normalized.split('\n');
    this.index = 0;

    this.skipIgnoredLines();
    if (this.index >= this.lines.length) {
      throw new Error('YAML input is empty.');
    }

    const firstLine = this.lines[this.index];
    if (firstLine.startsWith('%')) {
      throw new Error(`YAML directives are not allowed (line ${this.index + 1}).`);
    }
    if (this.isDocumentMarker(firstLine, '---')) {
      if (!this.allowDocumentStart) {
        throw new Error(`Unexpected document marker "---" (line ${this.index + 1}).`);
      }
      this.index += 1;
      this.skipIgnoredLines();
    }

    if (this.index >= this.lines.length) {
      throw new Error('YAML document contains no root value.');
    }
    const rootLine = this.lines[this.index];
    this.rejectDisallowedTopMarker(rootLine, this.index + 1);

    const rootIndent = this.countIndent(rootLine);
    const value = this.parseNode(rootIndent);

    this.skipIgnoredLines();
    if (this.index < this.lines.length) {
      const trailing = this.lines[this.index];
      if (this.isDocumentMarker(trailing, '...')) {
        this.index += 1;
        this.skipIgnoredLines();
        if (this.index < this.lines.length) {
          throw new Error(
            `Multiple YAML documents are not allowed (line ${this.index + 1}).`,
          );
        }
      } else if (this.isDocumentMarker(trailing, '---')) {
        throw new Error(
          `Multiple YAML documents are not allowed (line ${this.index + 1}).`,
        );
      } else {
        throw new Error(`Unexpected trailing YAML content (line ${this.index + 1}).`);
      }
    }
    return value;
  }

  /**
   * Rejects BOM, NUL, CR, tabs, Unicode line separators, and control bytes.
   * @param {string} raw
   */
  validateRawCharacters(raw) {
    if (raw.startsWith('\uFEFF')) {
      throw new Error('YAML input must not contain a UTF-8 BOM.');
    }
    for (let i = 0; i < raw.length; i += 1) {
      const code = raw.charCodeAt(i);
      if (code === 0x00) {
        throw new Error('YAML input must not contain NUL bytes.');
      }
      if (code === 0x0d) {
        throw new Error('YAML input must not contain CR line endings.');
      }
      if (code === 0x09) {
        throw new Error('YAML input must not contain tab characters.');
      }
      if (code === 0x85 || code === 0x2028 || code === 0x2029) {
        throw new Error(
          `YAML input must not contain Unicode line separator U+${code.toString(16).toUpperCase().padStart(4, '0')}.`,
        );
      }
      if ((code < 0x20 && code !== 0x0a) || (code >= 0x7f && code <= 0x9f)) {
        throw new Error(
          `YAML input contains disallowed control character U+${code.toString(16).toUpperCase().padStart(4, '0')}.`,
        );
      }
    }
  }

  /**
   * @param {string} line
   * @param {string} marker
   * @returns {boolean}
   */
  isDocumentMarker(line, marker) {
    if (!line.startsWith(marker)) {
      return false;
    }
    const rest = line.slice(marker.length);
    return rest === '' || /^ +(?:#.*)?$/.test(rest);
  }

  /**
   * @param {string} line
   * @param {number} lineNo
   */
  rejectDisallowedTopMarker(line, lineNo) {
    if (line.startsWith('%')) {
      throw new Error(`YAML directives are not allowed (line ${lineNo}).`);
    }
    if (this.isDocumentMarker(line, '---')) {
      throw new Error(`Multiple YAML documents are not allowed (line ${lineNo}).`);
    }
    if (this.isDocumentMarker(line, '...')) {
      throw new Error(`Unexpected document end marker (line ${lineNo}).`);
    }
  }

  /**
   * Advances past blank lines and full-line comments.
   */
  skipIgnoredLines() {
    while (this.index < this.lines.length) {
      const line = this.lines[this.index];
      if (/^ *(?:#.*)?$/.test(line)) {
        this.index += 1;
        continue;
      }
      break;
    }
  }

  /**
   * Counts leading ASCII spaces.
   * @param {string} line
   * @returns {number}
   */
  countIndent(line) {
    let i = 0;
    while (i < line.length && line[i] === ' ') {
      i += 1;
    }
    return i;
  }

  /**
   * Parses a mapping, sequence, or scalar node at `expectedIndent`.
   * @param {number} expectedIndent
   * @returns {unknown}
   */
  parseNode(expectedIndent) {
    const line = this.lines[this.index];
    const lineNo = this.index + 1;
    this.rejectDisallowedTopMarker(line, lineNo);
    const content = line.slice(expectedIndent);

    if (content === '-' || content.startsWith('- ')) {
      return this.parseSequence(expectedIndent);
    }
    if (this.isMappingLine(content)) {
      return this.parseMapping(expectedIndent);
    }
    this.index += 1;
    return this.parseInlineValue(content, lineNo);
  }

  /**
   * Parses a block sequence at `seqIndent`.
   * @param {number} seqIndent
   * @returns {unknown[]}
   */
  parseSequence(seqIndent) {
    const items = [];
    while (this.index < this.lines.length) {
      this.skipIgnoredLines();
      if (this.index >= this.lines.length) {
        break;
      }
      const line = this.lines[this.index];
      const lineNo = this.index + 1;
      if (this.isDocumentMarker(line, '---') || this.isDocumentMarker(line, '...')) {
        break;
      }
      if (line.startsWith('%')) {
        throw new Error(`YAML directives are not allowed (line ${lineNo}).`);
      }
      const indent = this.countIndent(line);
      if (indent < seqIndent) {
        break;
      }
      if (indent > seqIndent) {
        throw new Error(`Unexpected indentation in sequence (line ${lineNo}).`);
      }
      const content = line.slice(indent);
      if (!(content === '-' || content.startsWith('- '))) {
        break;
      }

      const afterDash = content.length === 1 ? '' : content.slice(2);
      const trimmedAfter = afterDash.trimStart();

      if (trimmedAfter === '' || trimmedAfter.startsWith('#')) {
        this.index += 1;
        this.skipIgnoredLines();
        if (this.index >= this.lines.length) {
          throw new Error(`Empty sequence entry is not allowed (line ${lineNo}).`);
        }
        const childIndent = this.countIndent(this.lines[this.index]);
        if (childIndent <= seqIndent) {
          throw new Error(`Empty sequence entry is not allowed (line ${lineNo}).`);
        }
        items.push(this.parseNode(childIndent));
        continue;
      }

      if (this.isBlockScalarHeader(trimmedAfter, lineNo)) {
        this.index += 1;
        items.push(this.parseBlockScalar(trimmedAfter, seqIndent, lineNo));
        continue;
      }

      if (this.isMappingLine(trimmedAfter)) {
        const inlineIndent = seqIndent + 2 + (afterDash.length - trimmedAfter.length);
        items.push(this.parseInlineMappingInSequence(trimmedAfter, inlineIndent, lineNo));
        continue;
      }

      this.index += 1;
      items.push(this.parseInlineValue(trimmedAfter, lineNo));
    }
    return items;
  }

  /**
   * Parses a mapping starting inline on a sequence `- key: val` line.
   * @param {string} firstContent
   * @param {number} mapIndent
   * @param {number} firstLineNo
   * @returns {Record<string, unknown>}
   */
  parseInlineMappingInSequence(firstContent, mapIndent, firstLineNo) {
    const obj = {};
    const seen = new Set();
    const firstEntry = this.splitMappingEntry(firstContent, firstLineNo);
    seen.add(firstEntry.key);
    this.index += 1;
    const firstValue = this.parseMappingValue(firstEntry.rest, mapIndent, firstLineNo);
    setOwnProperty(obj, firstEntry.key, firstValue);
    this.parseMappingEntriesInto(obj, seen, mapIndent);
    return obj;
  }

  /**
   * Parses a block mapping at `mapIndent`.
   * @param {number} mapIndent
   * @returns {Record<string, unknown>}
   */
  parseMapping(mapIndent) {
    const obj = {};
    const seen = new Set();
    this.parseMappingEntriesInto(obj, seen, mapIndent);
    return obj;
  }

  /**
   * Populates mapping entries at `mapIndent` into `obj`.
   * @param {Record<string, unknown>} obj
   * @param {Set<string>} seen
   * @param {number} mapIndent
   */
  parseMappingEntriesInto(obj, seen, mapIndent) {
    while (this.index < this.lines.length) {
      this.skipIgnoredLines();
      if (this.index >= this.lines.length) {
        break;
      }
      const line = this.lines[this.index];
      const lineNo = this.index + 1;
      if (this.isDocumentMarker(line, '---') || this.isDocumentMarker(line, '...')) {
        break;
      }
      if (line.startsWith('%')) {
        throw new Error(`YAML directives are not allowed (line ${lineNo}).`);
      }
      const indent = this.countIndent(line);
      if (indent < mapIndent) {
        break;
      }
      if (indent > mapIndent) {
        throw new Error(`Unexpected indentation in mapping (line ${lineNo}).`);
      }
      const content = line.slice(indent);
      if (content === '-' || content.startsWith('- ')) {
        break;
      }

      const entry = this.splitMappingEntry(content, lineNo);
      if (seen.has(entry.key)) {
        throw new Error(`Duplicate YAML key "${entry.key}" (line ${lineNo}).`);
      }
      seen.add(entry.key);
      this.index += 1;
      const val = this.parseMappingValue(entry.rest, mapIndent, lineNo);
      setOwnProperty(obj, entry.key, val);
    }
  }

  /**
   * Parses the value side of a `key: rest` mapping entry.
   * @param {string} rest
   * @param {number} parentIndent
   * @param {number} lineNo
   * @returns {unknown}
   */
  parseMappingValue(rest, parentIndent, lineNo) {
    const trimmed = rest.trimStart();
    if (trimmed === '' || trimmed.startsWith('#')) {
      this.skipIgnoredLines();
      if (this.index >= this.lines.length) {
        throw new Error(`Missing value for mapping key (line ${lineNo}).`);
      }
      const nextLine = this.lines[this.index];
      if (
        this.isDocumentMarker(nextLine, '---') ||
        this.isDocumentMarker(nextLine, '...')
      ) {
        throw new Error(`Missing value for mapping key (line ${lineNo}).`);
      }
      const nextIndent = this.countIndent(nextLine);
      const nextContent = nextLine.slice(nextIndent);
      if (nextIndent === parentIndent && (nextContent === '-' || nextContent.startsWith('- '))) {
        return this.parseSequence(nextIndent);
      }
      if (nextIndent <= parentIndent) {
        throw new Error(`Missing value for mapping key (line ${lineNo}).`);
      }
      return this.parseNode(nextIndent);
    }
    if (this.isBlockScalarHeader(trimmed, lineNo)) {
      return this.parseBlockScalar(trimmed, parentIndent, lineNo);
    }
    return this.parseInlineValue(trimmed, lineNo);
  }

  /**
   * Determines whether a trimmed line represents a mapping entry.
   * @param {string} content
   * @returns {boolean}
   */
  isMappingLine(content) {
    if (content.startsWith('"')) {
      const end = this.findDoubleQuotedEnd(content);
      if (end < 0) {
        return false;
      }
      let pos = end + 1;
      while (pos < content.length && content[pos] === ' ') {
        pos += 1;
      }
      return (
        content[pos] === ':' &&
        (pos + 1 === content.length || content[pos + 1] === ' ')
      );
    }
    if (content.startsWith("'")) {
      const end = this.findSingleQuotedEnd(content);
      if (end < 0) {
        return false;
      }
      let pos = end + 1;
      while (pos < content.length && content[pos] === ' ') {
        pos += 1;
      }
      return (
        content[pos] === ':' &&
        (pos + 1 === content.length || content[pos + 1] === ' ')
      );
    }
    if (
      content.startsWith('[') ||
      content.startsWith('{') ||
      content.startsWith('-')
    ) {
      return false;
    }
    for (let i = 0; i < content.length; i += 1) {
      if (content[i] === '#' && i > 0 && content[i - 1] === ' ') {
        return false;
      }
      if (content[i] === ':' && (i + 1 === content.length || content[i + 1] === ' ')) {
        return i > 0;
      }
    }
    return false;
  }

  /**
   * Splits a mapping line into `{key, rest}` and enforces strict key rules.
   * @param {string} content
   * @param {number} lineNo
   * @returns {{key: string, rest: string}}
   */
  splitMappingEntry(content, lineNo) {
    if (content.startsWith('?')) {
      throw new Error(`Explicit complex YAML keys are not allowed (line ${lineNo}).`);
    }
    if (content.startsWith('&') || content.startsWith('*') || content.startsWith('!')) {
      throw new Error(
        `YAML anchors, aliases, and tags are not allowed (line ${lineNo}).`,
      );
    }

    let key;
    let colonPos;

    if (content.startsWith('"')) {
      const end = this.findDoubleQuotedEnd(content);
      if (end < 0) {
        throw new Error(`Unterminated double-quoted key (line ${lineNo}).`);
      }
      key = this.decodeDoubleQuoted(content.slice(1, end), lineNo);
      colonPos = end + 1;
      while (colonPos < content.length && content[colonPos] === ' ') {
        colonPos += 1;
      }
      if (
        content[colonPos] !== ':' ||
        (colonPos + 1 < content.length && content[colonPos + 1] !== ' ')
      ) {
        throw new Error(`Expected ":" after mapping key (line ${lineNo}).`);
      }
    } else if (content.startsWith("'")) {
      const end = this.findSingleQuotedEnd(content);
      if (end < 0) {
        throw new Error(`Unterminated single-quoted key (line ${lineNo}).`);
      }
      key = content.slice(1, end).replace(/''/g, "'");
      colonPos = end + 1;
      while (colonPos < content.length && content[colonPos] === ' ') {
        colonPos += 1;
      }
      if (
        content[colonPos] !== ':' ||
        (colonPos + 1 < content.length && content[colonPos + 1] !== ' ')
      ) {
        throw new Error(`Expected ":" after mapping key (line ${lineNo}).`);
      }
    } else {
      colonPos = -1;
      for (let i = 0; i < content.length; i += 1) {
        if (content[i] === '#' && i > 0 && content[i - 1] === ' ') {
          break;
        }
        if (content[i] === ':' && (i + 1 === content.length || content[i + 1] === ' ')) {
          colonPos = i;
          break;
        }
      }
      if (colonPos <= 0) {
        throw new Error(`Invalid YAML mapping entry (line ${lineNo}).`);
      }
      key = content.slice(0, colonPos).trimEnd();
      if (
        key.length === 0 ||
        /^[&*!%@`?,[\]{}]/.test(key)
      ) {
        throw new Error(`Disallowed YAML mapping key "${key}" (line ${lineNo}).`);
      }
    }

    if (key === '<<') {
      throw new Error(`YAML merge keys ("<<") are not allowed (line ${lineNo}).`);
    }

    const rest = content.slice(colonPos + 1);
    return {key, rest};
  }

  /**
   * Checks whether `raw` is a supported block scalar header (`>`, `>-`, `|`, `|-`).
   * @param {string} raw
   * @param {number} lineNo
   * @returns {boolean}
   */
  isBlockScalarHeader(raw, lineNo) {
    if (!raw.startsWith('>') && !raw.startsWith('|')) {
      return false;
    }
    if (/^[>|]-?(?: +(?:#.*)?)?$/.test(raw)) {
      return true;
    }
    throw new Error(
      `Unsupported YAML block scalar header "${raw}" (line ${lineNo}).`,
    );
  }

  /**
   * Parses a YAML 1.2 block scalar (`>`, `>-`, `|`, `|-`).
   * @param {string} header
   * @param {number} parentIndent
   * @param {number} headerLineNo
   * @returns {string}
   */
  parseBlockScalar(header, parentIndent, headerLineNo) {
    const folded = header.startsWith('>');
    const strip = header.startsWith('>-') || header.startsWith('|-');
    const rawBlockLines = [];
    let maxLeadingBlankSpaces = 0;
    let blockIndent = -1;

    while (this.index < this.lines.length) {
      const line = this.lines[this.index];
      const indent = this.countIndent(line);
      const isBlank = indent === line.length;

      if (isBlank) {
        if (blockIndent === -1) {
          if (line.length > maxLeadingBlankSpaces) {
            maxLeadingBlankSpaces = line.length;
          }
          rawBlockLines.push('');
        } else if (line.length > blockIndent) {
          rawBlockLines.push(line.slice(blockIndent));
        } else {
          rawBlockLines.push('');
        }
        this.index += 1;
        continue;
      }

      if (blockIndent === -1) {
        if (indent <= parentIndent) {
          break;
        }
        blockIndent = indent;
        if (maxLeadingBlankSpaces > blockIndent) {
          throw new Error(
            `Leading blank line exceeds block scalar indentation (line ${headerLineNo}).`,
          );
        }
      } else if (indent < blockIndent) {
        break;
      }

      rawBlockLines.push(line.slice(blockIndent));
      this.index += 1;
    }

    let lastNonEmpty = rawBlockLines.length - 1;
    while (lastNonEmpty >= 0 && rawBlockLines[lastNonEmpty] === '') {
      lastNonEmpty -= 1;
    }
    if (lastNonEmpty < 0) {
      return '';
    }

    const contentLines = rawBlockLines.slice(0, lastNonEmpty + 1);
    let body;
    if (!folded) {
      body = contentLines.join('\n');
    } else {
      body = this.foldBlockLines(contentLines);
    }
    return strip ? body : `${body}\n`;
  }

  /**
   * Applies YAML 1.2 folded scalar line-break rules to block content lines.
   * @param {string[]} lines
   * @returns {string}
   */
  foldBlockLines(lines) {
    let out = '';
    let i = 0;
    let prevWasMoreIndented = false;

    while (i < lines.length) {
      let emptyCount = 0;
      while (i < lines.length && lines[i] === '') {
        emptyCount += 1;
        i += 1;
      }
      if (i >= lines.length) {
        break;
      }
      const line = lines[i];
      const isMoreIndented = line.startsWith(' ');

      if (out.length === 0) {
        if (emptyCount > 0) {
          out += '\n'.repeat(emptyCount);
        }
        out += line;
      } else if (emptyCount > 0) {
        if (prevWasMoreIndented || isMoreIndented) {
          out += '\n'.repeat(emptyCount + 1) + line;
        } else {
          out += '\n'.repeat(emptyCount) + line;
        }
      } else if (prevWasMoreIndented || isMoreIndented) {
        out += `\n${line}`;
      } else {
        out += ` ${line}`;
      }

      prevWasMoreIndented = isMoreIndented;
      i += 1;
    }
    return out;
  }

  /**
   * Parses an inline scalar or simple single-line flow collection.
   * @param {string} raw
   * @param {number} lineNo
   * @returns {unknown}
   */
  parseInlineValue(raw, lineNo) {
    if (raw.startsWith('&')) {
      throw new Error(`YAML anchors are not allowed (line ${lineNo}).`);
    }
    if (raw.startsWith('*')) {
      throw new Error(`YAML aliases are not allowed (line ${lineNo}).`);
    }
    if (raw.startsWith('!')) {
      throw new Error(`YAML tags are not allowed (line ${lineNo}).`);
    }

    if (raw.startsWith('"')) {
      const end = this.findDoubleQuotedEnd(raw);
      if (end < 0) {
        throw new Error(`Unterminated double-quoted scalar (line ${lineNo}).`);
      }
      const trailing = raw.slice(end + 1);
      if (trailing !== '' && !/^ +(?:#.*)?$/.test(trailing)) {
        throw new Error(`Unexpected text after double-quoted scalar (line ${lineNo}).`);
      }
      return this.decodeDoubleQuoted(raw.slice(1, end), lineNo);
    }

    if (raw.startsWith("'")) {
      const end = this.findSingleQuotedEnd(raw);
      if (end < 0) {
        throw new Error(`Unterminated single-quoted scalar (line ${lineNo}).`);
      }
      const trailing = raw.slice(end + 1);
      if (trailing !== '' && !/^ +(?:#.*)?$/.test(trailing)) {
        throw new Error(`Unexpected text after single-quoted scalar (line ${lineNo}).`);
      }
      return raw.slice(1, end).replace(/''/g, "'");
    }

    const stripped = this.stripInlineComment(raw).trimEnd();
    if (stripped === '[]') {
      return [];
    }
    if (stripped === '{}') {
      return {};
    }
    if (stripped.startsWith('[')) {
      return this.parseFlowSequence(stripped, lineNo);
    }
    if (stripped.startsWith('{')) {
      return this.parseFlowMapping(stripped, lineNo);
    }
    return this.parsePlainScalar(stripped, lineNo);
  }

  /**
   * Parses a single-line flow sequence such as `["a", "b"]`.
   * @param {string} raw
   * @param {number} lineNo
   * @returns {unknown[]}
   */
  parseFlowSequence(raw, lineNo) {
    if (!raw.endsWith(']')) {
      throw new Error(`Unterminated flow sequence (line ${lineNo}).`);
    }
    const inner = raw.slice(1, -1).trim();
    if (inner === '') {
      return [];
    }
    const parts = this.splitFlowTopLevel(inner, lineNo);
    return parts.map((part) => {
      const trimmed = part.trim();
      if (trimmed === '') {
        throw new Error(`Empty element in flow sequence (line ${lineNo}).`);
      }
      return this.parseInlineValue(trimmed, lineNo);
    });
  }

  /**
   * Parses a single-line flow mapping such as `{"a": 1}`.
   * @param {string} raw
   * @param {number} lineNo
   * @returns {Record<string, unknown>}
   */
  parseFlowMapping(raw, lineNo) {
    if (!raw.endsWith('}')) {
      throw new Error(`Unterminated flow mapping (line ${lineNo}).`);
    }
    const inner = raw.slice(1, -1).trim();
    if (inner === '') {
      return {};
    }
    const obj = {};
    const seen = new Set();
    const parts = this.splitFlowTopLevel(inner, lineNo);
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed === '') {
        throw new Error(`Empty entry in flow mapping (line ${lineNo}).`);
      }
      const entry = this.splitMappingEntry(trimmed, lineNo);
      if (seen.has(entry.key)) {
        throw new Error(`Duplicate YAML key "${entry.key}" (line ${lineNo}).`);
      }
      seen.add(entry.key);
      const valText = entry.rest.trim();
      if (valText === '') {
        throw new Error(`Missing value in flow mapping (line ${lineNo}).`);
      }
      setOwnProperty(obj, entry.key, this.parseInlineValue(valText, lineNo));
    }
    return obj;
  }

  /**
   * Splits comma-delimited flow collection elements outside quotes/brackets.
   * @param {string} text
   * @param {number} lineNo
   * @returns {string[]}
   */
  splitFlowTopLevel(text, lineNo) {
    const parts = [];
    let start = 0;
    let depth = 0;
    let inDouble = false;
    let inSingle = false;

    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (inDouble) {
        if (ch === '\\') {
          i += 1;
        } else if (ch === '"') {
          inDouble = false;
        }
      } else if (inSingle) {
        if (ch === "'") {
          if (text[i + 1] === "'") {
            i += 1;
          } else {
            inSingle = false;
          }
        }
      } else if (ch === '"') {
        inDouble = true;
      } else if (ch === "'") {
        inSingle = true;
      } else if (ch === '[' || ch === '{') {
        depth += 1;
      } else if (ch === ']' || ch === '}') {
        depth -= 1;
        if (depth < 0) {
          throw new Error(`Unmatched closing bracket in flow collection (line ${lineNo}).`);
        }
      } else if (ch === ',' && depth === 0) {
        parts.push(text.slice(start, i));
        start = i + 1;
      }
    }

    if (inDouble || inSingle || depth !== 0) {
      throw new Error(`Unterminated flow collection (line ${lineNo}).`);
    }
    parts.push(text.slice(start));
    return parts;
  }

  /**
   * Parses an unquoted YAML 1.2 JSON-compatible scalar.
   * @param {string} raw
   * @param {number} lineNo
   * @returns {string | number | boolean | null}
   */
  parsePlainScalar(raw, lineNo) {
    if (raw === '') {
      throw new Error(`Empty scalar value is not allowed (line ${lineNo}).`);
    }
    if (/^[&*!%@`?,[\]{}]/.test(raw)) {
      throw new Error(`Disallowed YAML indicator in scalar "${raw}" (line ${lineNo}).`);
    }
    if (raw === 'null') {
      return null;
    }
    if (raw === 'true') {
      return true;
    }
    if (raw === 'false') {
      return false;
    }
    if (
      raw === '~' ||
      raw === 'Null' ||
      raw === 'NULL' ||
      raw === 'True' ||
      raw === 'TRUE' ||
      raw === 'False' ||
      raw === 'FALSE' ||
      raw === '.inf' ||
      raw === '+.inf' ||
      raw === '-.inf' ||
      raw === '.nan'
    ) {
      throw new Error(
        `Non-JSON YAML scalar "${raw}" must be quoted or use lowercase JSON literals (line ${lineNo}).`,
      );
    }
    if (JSON_NUMBER_RE.test(raw)) {
      const num = Number(raw);
      if (!Number.isFinite(num)) {
        throw new Error(`Non-finite numeric scalar "${raw}" (line ${lineNo}).`);
      }
      return num;
    }
    return raw;
  }

  /**
   * Strips an inline comment starting with ` #` outside quoted strings.
   * @param {string} raw
   * @returns {string}
   */
  stripInlineComment(raw) {
    let inDouble = false;
    let inSingle = false;
    for (let i = 0; i < raw.length; i += 1) {
      const ch = raw[i];
      if (inDouble) {
        if (ch === '\\') {
          i += 1;
        } else if (ch === '"') {
          inDouble = false;
        }
      } else if (inSingle) {
        if (ch === "'") {
          if (raw[i + 1] === "'") {
            i += 1;
          } else {
            inSingle = false;
          }
        }
      } else if (ch === '"') {
        inDouble = true;
      } else if (ch === "'") {
        inSingle = true;
      } else if (ch === '#' && (i === 0 || raw[i - 1] === ' ')) {
        return raw.slice(0, i);
      }
    }
    return raw;
  }

  /**
   * Finds closing quote index for a double-quoted string starting at index 0.
   * @param {string} raw
   * @returns {number}
   */
  findDoubleQuotedEnd(raw) {
    for (let i = 1; i < raw.length; i += 1) {
      if (raw[i] === '\\') {
        i += 1;
        continue;
      }
      if (raw[i] === '"') {
        return i;
      }
    }
    return -1;
  }

  /**
   * Finds closing quote index for a single-quoted string starting at index 0.
   * @param {string} raw
   * @returns {number}
   */
  findSingleQuotedEnd(raw) {
    for (let i = 1; i < raw.length; i += 1) {
      if (raw[i] === "'") {
        if (raw[i + 1] === "'") {
          i += 1;
          continue;
        }
        return i;
      }
    }
    return -1;
  }

  /**
   * Decodes YAML 1.2 / JSON escape sequences inside a double-quoted scalar.
   * @param {string} content
   * @param {number} lineNo
   * @returns {string}
   */
  decodeDoubleQuoted(content, lineNo) {
    let out = '';
    for (let i = 0; i < content.length; i += 1) {
      const ch = content[i];
      if (ch !== '\\') {
        out += ch;
        continue;
      }
      i += 1;
      if (i >= content.length) {
        throw new Error(`Incomplete escape sequence (line ${lineNo}).`);
      }
      const esc = content[i];
      switch (esc) {
        case '"':
          out += '"';
          break;
        case '\\':
          out += '\\';
          break;
        case '/':
          out += '/';
          break;
        case '0':
          out += '\0';
          break;
        case 'a':
          out += '\x07';
          break;
        case 'b':
          out += '\b';
          break;
        case 't':
          out += '\t';
          break;
        case 'n':
          out += '\n';
          break;
        case 'v':
          out += '\v';
          break;
        case 'f':
          out += '\f';
          break;
        case 'r':
          out += '\r';
          break;
        case 'e':
          out += '\x1b';
          break;
        case ' ':
          out += ' ';
          break;
        case 'x': {
          const hex = content.slice(i + 1, i + 3);
          if (!/^[0-9a-fA-F]{2}$/.test(hex)) {
            throw new Error(`Invalid \\x escape sequence (line ${lineNo}).`);
          }
          out += String.fromCharCode(parseInt(hex, 16));
          i += 2;
          break;
        }
        case 'u': {
          const hex = content.slice(i + 1, i + 5);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
            throw new Error(`Invalid \\u escape sequence (line ${lineNo}).`);
          }
          out += String.fromCharCode(parseInt(hex, 16));
          i += 4;
          break;
        }
        case 'U': {
          const hex = content.slice(i + 1, i + 9);
          if (!/^[0-9a-fA-F]{8}$/.test(hex)) {
            throw new Error(`Invalid \\U escape sequence (line ${lineNo}).`);
          }
          const cp = parseInt(hex, 16);
          if (cp > 0x10ffff) {
            throw new Error(`Unicode code point out of range (line ${lineNo}).`);
          }
          out += String.fromCodePoint(cp);
          i += 8;
          break;
        }
        default:
          throw new Error(`Unsupported escape sequence "\\${esc}" (line ${lineNo}).`);
      }
    }
    return out;
  }
}

/**
 * Loads and validates the declarative Markdown settings file (`config/settings.md`),
 * optional workspace override, tracked/local license templates, and tracked/override
 * `markdownlint*.jsonc` policies without following symlinks or allowing world write.
 */
export class ControlPanel {
  /**
   * @param {{configDir?: string, workspaceDir?: string | null}} [options]
   */
  constructor(options = {}) {
    this.configDir = path.resolve(options.configDir || DEFAULT_CONFIG_DIR);
    this.workspaceDir =
      options.workspaceDir !== undefined && options.workspaceDir !== null
        ? path.resolve(options.workspaceDir)
        : null;
  }

  /**
   * Validates and resolves base `configDir`, `docCreatorRoot`, and optional
   * `workspaceRoot` without requiring `config/settings.md` to exist.
   * @param {{configDir?: string | null, workspaceDir?: string | null}} [options]
   * @returns {{configDir: string, docCreatorRoot: string, workspaceRoot: string | null}}
   */
  static resolveBaseContext(options = {}) {
    const rawConfigDir = path.resolve(options.configDir || DEFAULT_CONFIG_DIR);
    const resolvedConfigDir = assertRealDirectory(rawConfigDir, 'Config directory');
    assertNoSymlinkPath(resolvedConfigDir, 'Control Panel');
    assertNoWorldWrite(resolvedConfigDir, 'Config directory');

    let resolvedWorkspace = null;
    if (options.workspaceDir !== undefined && options.workspaceDir !== null) {
      resolvedWorkspace = assertRealDirectory(options.workspaceDir, 'Workspace directory');
      assertNoSymlinkPath(resolvedWorkspace, 'Workspace');
    }

    return {
      configDir: resolvedConfigDir,
      docCreatorRoot: path.dirname(resolvedConfigDir),
      workspaceRoot: resolvedWorkspace,
    };
  }

  /**
   * Resolves a `markdownlint*.jsonc` policy path without requiring `settings.md`,
   * always validating `--config-dir` and `--workspace` when provided.
   * @param {{
   *   configDir?: string | null,
   *   workspaceDir?: string | null,
   *   explicitPolicy?: string | null,
   *   profile?: 'default' | 'readme',
   * }} [options]
   * @returns {string | null}
   */
  static resolveMarkdownlintPolicy(options = {}) {
    const profile = options.profile || 'default';
    if (!Object.hasOwn(MARKDOWN_PROFILES, profile)) {
      throw new CliError(
        2,
        `Unsupported markdown profile "${profile}". Expected one of: ${Object.keys(MARKDOWN_PROFILES).join(', ')}.`,
      );
    }
    const base = ControlPanel.resolveBaseContext({
      configDir: options.configDir,
      workspaceDir: options.workspaceDir,
    });
    if (options.explicitPolicy !== undefined && options.explicitPolicy !== null) {
      return path.resolve(options.explicitPolicy);
    }
    const panel = new ControlPanel({
      configDir: base.configDir,
      workspaceDir: base.workspaceRoot,
    });
    return panel.locateDefaultMarkdownlintPolicy(
      base.configDir,
      base.workspaceRoot,
      MARKDOWN_PROFILES[profile],
    );
  }

  /**
   * Loads and validates `config/settings.md` plus optional workspace override.
   * Enforces the full 19-key schema on primary `settings.md`, rejects silent
   * fallbacks, and locks `baseReviewCycleMonths` / `authorityRole` to base host settings.
   * @returns {{
   *   settingsPath: string,
   *   authorityRole: string,
   *   reviewCycleMonths: number,
   *   baseReviewCycleMonths: number,
   *   effectiveReviewCycleMonths: number,
   *   settings: Map<string, string>,
   *   configDir: string,
   *   docCreatorRoot: string,
   *   workspaceRoot: string | null,
   *   overridePath: string | null,
   *   markdownlintPath: string | null,
   * }}
   */
  load() {
    const base = ControlPanel.resolveBaseContext({
      configDir: this.configDir,
      workspaceDir: this.workspaceDir,
    });
    const resolvedConfigDir = base.configDir;
    const resolvedWorkspace = base.workspaceRoot;

    const baseFile = assertContainedNoSymlink(
      resolvedConfigDir,
      path.join(resolvedConfigDir, 'settings.md'),
      'Declarative settings.md',
    );
    assertRealFile(baseFile, 'Declarative settings.md');
    const baseText = this.readAndValidateSettingsMarkdown(baseFile, 'Declarative settings.md');
    const baseParsed = ControlPanel.parseSettingsMarkdown(baseText, baseFile, false);

    this.validateOptionalLicensesDir(resolvedConfigDir);

    let overridePath = null;
    const mergedSettings = new Map(baseParsed.entries);
    let effectiveReviewCycleMonths = baseParsed.reviewCycleMonths;

    if (resolvedWorkspace !== null) {
      overridePath = this.locateWorkspaceFile(
        resolvedWorkspace,
        ['.agents', 'doc-creator', 'config', 'settings.md'],
        'Workspace override',
      );
      if (overridePath !== null && fs.realpathSync(overridePath) === fs.realpathSync(baseFile)) {
        overridePath = null;
      }
      if (overridePath !== null) {
        assertNoWorldWrite(path.dirname(overridePath), 'Workspace config directory');
        const overrideText = this.readAndValidateSettingsMarkdown(
          overridePath,
          'Workspace override settings.md',
        );
        const overrideParsed = ControlPanel.parseSettingsMarkdown(overrideText, overridePath, true);
        for (const [key, value] of overrideParsed.entries.entries()) {
          mergedSettings.set(key, value);
        }
        if (overrideParsed.reviewCycleMonths !== null) {
          effectiveReviewCycleMonths = overrideParsed.reviewCycleMonths;
        }
      }
    }

    const markdownlintPath = this.locateDefaultMarkdownlintPolicy(
      resolvedConfigDir,
      resolvedWorkspace,
      MARKDOWN_PROFILES.default,
    );

    return {
      settingsPath: baseFile,
      authorityRole: baseParsed.authorityRole,
      reviewCycleMonths: baseParsed.reviewCycleMonths,
      baseReviewCycleMonths: baseParsed.reviewCycleMonths,
      effectiveReviewCycleMonths,
      settings: mergedSettings,
      configDir: resolvedConfigDir,
      docCreatorRoot: base.docCreatorRoot,
      workspaceRoot: resolvedWorkspace,
      overridePath,
      markdownlintPath,
    };
  }

  /**
   * Returns the resolved optional `markdownlint.jsonc` policy path or `null`.
   * @param {ReturnType<ControlPanel['load']>} loaded
   * @returns {string | null}
   */
  static markdownlintPolicy(loaded) {
    return loaded.markdownlintPath;
  }

  /**
   * Strips one surrounding backtick pair when present.
   * @param {string} raw
   * @returns {string}
   */
  static unwrapBackticks(raw) {
    const trimmed = raw.trim();
    if (trimmed.length >= 2 && trimmed.startsWith('`') && trimmed.endsWith('`')) {
      return trimmed.slice(1, -1).trim();
    }
    return trimmed;
  }

  /**
   * Parses and validates declarative settings declared in GFM tables, lists, and
   * fenced `text`/`console` blocks (`brand.ascii`).
   * @param {string} text
   * @param {string} filePath
   * @param {boolean} isOverride
   * @returns {{entries: Map<string, string>, authorityRole: string | null, reviewCycleMonths: number | null}}
   */
  static parseSettingsMarkdown(text, filePath, isOverride) {
    const lines = text.endsWith('\n') ? text.slice(0, -1).split('\n') : text.split('\n');
    /** @type {Map<string, string>} */
    const entries = new Map();
    const violations = [];

    let inFence = false;
    let fenceChar = '';
    let fenceLen = 0;
    let expectingBrandAscii = false;
    let capturingBrandAscii = false;
    let brandAsciiLines = [];

    const recordKey = (key, value, lineNo) => {
      if (!REQUIRED_SETTINGS_KEY_SET.has(key)) {
        violations.push(`Line ${lineNo}: unknown settings key "${key}".`);
        return;
      }
      if (value.length === 0) {
        violations.push(`Line ${lineNo}: settings key "${key}" must have a non-empty value.`);
        return;
      }
      if (entries.has(key)) {
        violations.push(`Line ${lineNo}: duplicate settings key "${key}".`);
        return;
      }
      entries.set(key, value);
    };

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const lineNo = i + 1;

      const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
      if (inFence) {
        if (
          fenceMatch &&
          fenceMatch[1][0] === fenceChar &&
          fenceMatch[1].length >= fenceLen &&
          fenceMatch[2].trim() === ''
        ) {
          if (capturingBrandAscii) {
            const joined = brandAsciiLines.join('\n');
            if (joined.trim().length === 0) {
              violations.push(`Line ${lineNo}: "brand.ascii" fenced block must not be empty.`);
            } else {
              recordKey('brand.ascii', joined, lineNo);
            }
            capturingBrandAscii = false;
            brandAsciiLines = [];
          }
          inFence = false;
          fenceChar = '';
          fenceLen = 0;
        } else if (capturingBrandAscii) {
          brandAsciiLines.push(line);
        }
        continue;
      }

      if (fenceMatch) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
        fenceLen = fenceMatch[1].length;
        const lang = fenceMatch[2].trim().toLowerCase();
        if (expectingBrandAscii) {
          if (lang !== 'text' && lang !== 'console') {
            violations.push(
              `Line ${lineNo}: "brand.ascii" fenced block must use a "text" or "console" language tag.`,
            );
          } else {
            capturingBrandAscii = true;
            brandAsciiLines = [];
          }
          expectingBrandAscii = false;
        }
        continue;
      }

      if (/^#{2,6}\s+/.test(line)) {
        expectingBrandAscii = /\bbrand\.ascii\b/i.test(line);
        continue;
      }

      const trimmed = line.trim();
      if (trimmed.length === 0) {
        continue;
      }
      if (expectingBrandAscii) {
        expectingBrandAscii = false;
      }

      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        const inner = trimmed.slice(1, -1);
        const rawCells = inner.split('|');
        if (rawCells.length === 2) {
          const rawKey = rawCells[0].trim();
          const rawVal = rawCells[1].trim();
          if (/^:?-{3,}:?$/.test(rawKey) && /^:?-{3,}:?$/.test(rawVal)) {
            continue;
          }
          const key = ControlPanel.unwrapBackticks(rawKey);
          const value = ControlPanel.unwrapBackticks(rawVal);
          if (key.toLowerCase() === 'key' && value.toLowerCase() === 'value') {
            continue;
          }
          recordKey(key, value, lineNo);
          continue;
        }
      }

      const listMatch =
        /^\s*-\s+(?:\*\*`?([a-z][a-z0-9_.]*)`?:\*\*|`([a-z][a-z0-9_.]*)`:)\s*(.*)$/.exec(line);
      if (listMatch) {
        const key = (listMatch[1] || listMatch[2]).trim();
        const value = ControlPanel.unwrapBackticks(listMatch[3]);
        recordKey(key, value, lineNo);
      }
    }

    if (inFence) {
      violations.push('Settings file contains an unclosed fenced code block.');
    }

    let reviewCycleMonths = null;
    if (entries.has('document.review_cycle_months')) {
      const rawCycle = entries.get('document.review_cycle_months');
      if (!/^[1-9][0-9]*$/.test(rawCycle)) {
        violations.push(
          `"document.review_cycle_months" must be a positive integer (got "${rawCycle}").`,
        );
      } else {
        const parsed = Number.parseInt(rawCycle, 10);
        if (!Number.isSafeInteger(parsed) || parsed <= 0) {
          violations.push(
            `"document.review_cycle_months" must be a positive safe integer (got "${rawCycle}").`,
          );
        } else {
          reviewCycleMonths = parsed;
        }
      }
    }

    if (!isOverride) {
      for (const requiredKey of REQUIRED_SETTINGS_KEYS) {
        if (!entries.has(requiredKey)) {
          violations.push(`Missing required settings key "${requiredKey}".`);
        }
      }
    } else if (entries.size === 0 && violations.length === 0) {
      violations.push(
        'Workspace override settings.md must declare at least one valid setting key from the closed 19-key schema.',
      );
    }

    if (violations.length > 0) {
      throw new CliError(
        1,
        `Declarative settings validation failed (${filePath}):`,
        violations,
      );
    }

    return {
      entries,
      authorityRole: entries.get('maintainer.role') ?? null,
      reviewCycleMonths,
    };
  }

  /**
   * Validates optional `config/licenses/` entries without following symlinks.
   * @param {string} resolvedConfigDir
   */
  validateOptionalLicensesDir(resolvedConfigDir) {
    const licensesDir = path.join(resolvedConfigDir, 'licenses');
    const st = lstatOrNull(licensesDir);
    if (st === null) return;
    if (st.isSymbolicLink()) {
      throw new CliError(2, `Licenses directory must not be a symlink: ${licensesDir}`);
    }
    if (!st.isDirectory()) {
      throw new CliError(2, `Licenses path must be a directory: ${licensesDir}`);
    }
    assertNoWorldWrite(licensesDir, 'Licenses directory');
    for (const entry of fs.readdirSync(licensesDir)) {
      const entryPath = path.join(licensesDir, entry);
      const entrySt = lstatOrNull(entryPath);
      if (entrySt === null) continue;
      if (entrySt.isSymbolicLink()) {
        throw new CliError(2, `License template must not be a symlink: ${entryPath}`);
      }
      if (!entrySt.isFile()) {
        throw new CliError(2, `License template must be a regular file: ${entryPath}`);
      }
      assertNoWorldWrite(entryPath, `License template ${entry}`);
    }
  }

  /**
   * Locates a workspace-scoped file without following symlinks; returns `null` when absent.
   * @param {string} workspaceRoot
   * @param {string[]} segments
   * @param {string} label
   * @returns {string | null}
   */
  locateWorkspaceFile(workspaceRoot, segments, label) {
    let cur = workspaceRoot;
    for (let i = 0; i < segments.length; i += 1) {
      cur = path.join(cur, segments[i]);
      const st = lstatOrNull(cur);
      if (st === null) {
        return null;
      }
      if (st.isSymbolicLink()) {
        throw new CliError(2, `${label} traverses a symlink at ${cur}`);
      }
      const isLast = i === segments.length - 1;
      if (isLast && !st.isFile()) {
        throw new CliError(2, `${label} must be a regular file: ${cur}`);
      }
      if (!isLast && !st.isDirectory()) {
        throw new CliError(2, `${label} parent must be a directory: ${cur}`);
      }
    }
    return cur;
  }

  /**
   * Locates a `markdownlint*.jsonc` policy by convention (workspace override first,
   * then base `config/<fileName>`), rejecting symlinks.
   * @param {string} resolvedConfigDir
   * @param {string | null} resolvedWorkspace
   * @param {string} [fileName]
   * @returns {string | null}
   */
  locateDefaultMarkdownlintPolicy(
    resolvedConfigDir,
    resolvedWorkspace,
    fileName = MARKDOWN_PROFILES.default,
  ) {
    if (resolvedWorkspace !== null) {
      const wsPolicy = this.locateWorkspaceFile(
        resolvedWorkspace,
        ['.agents', 'doc-creator', 'config', fileName],
        `Workspace ${fileName}`,
      );
      if (wsPolicy !== null) {
        return wsPolicy;
      }
    }
    const basePolicy = path.join(resolvedConfigDir, fileName);
    const st = lstatOrNull(basePolicy);
    if (st === null) {
      return null;
    }
    if (st.isSymbolicLink()) {
      throw new CliError(2, `Markdownlint config must not be a symlink: ${basePolicy}`);
    }
    if (!st.isFile()) {
      throw new CliError(2, `Markdownlint config must be a regular file: ${basePolicy}`);
    }
    return basePolicy;
  }

  /**
   * Reads and validates a declarative `settings.md` file enforcing permissions, size,
   * UTF-8 LF hygiene, zero tabs, and absence of prohibited user-home literals.
   * @param {string} filePath
   * @param {string} label
   * @returns {string}
   */
  readAndValidateSettingsMarkdown(filePath, label) {
    assertNoWorldWrite(path.dirname(filePath), `${label} directory`);
    assertNoWorldWrite(filePath, label);
    let buf;
    try {
      buf = fs.readFileSync(filePath);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      throw new CliError(2, `Unable to read ${label} (${filePath}): ${reason}`);
    }
    if (buf.length === 0) {
      throw new CliError(1, `${label} is empty: ${filePath}`);
    }
    if (buf.length > MAX_FILE_BYTES) {
      throw new CliError(1, `${label} exceeds ${MAX_FILE_BYTES} bytes: ${filePath}`);
    }
    if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
      throw new CliError(1, `${label} must not contain a UTF-8 BOM: ${filePath}`);
    }
    if (buf.includes(0x00)) {
      throw new CliError(1, `${label} must not contain NUL bytes: ${filePath}`);
    }
    let text;
    try {
      text = UTF8_DECODER.decode(buf);
    } catch {
      throw new CliError(1, `${label} is not valid UTF-8: ${filePath}`);
    }
    if (text.includes('\r')) {
      throw new CliError(1, `${label} must use LF line endings only: ${filePath}`);
    }
    if (text.includes('\t')) {
      throw new CliError(1, `${label} must not contain literal tab characters: ${filePath}`);
    }
    if (HOME_PATH_RE.test(text) || /\/(?:home|root)\//.test(text)) {
      throw new CliError(1, `${label} contains prohibited home paths: ${filePath}`);
    }
    return text;
  }
}

/**
 * Resolves specification `{root, adapter, catalog}` targets from sibling
 * conventions or explicit CLI flags with fail-closed containment, full-ancestor
 * symlink rejection, and non-world-writable enforcement, and provides compact
 * `--find-spec` lookup without loading `CATALOG.json`.
 */
export class SpecResolver {
  /**
   * Resolves and verifies `{root, adapter, catalog}` from a resolved base context
   * and optional CLI overrides.
   * @param {{docCreatorRoot: string, workspaceRoot?: string | null}} baseContext
   * @param {{specsRoot?: string | null, specsAdapter?: string | null, specsCatalog?: string | null}} [overrides]
   * @returns {{root: string, adapter: string, catalog: string}}
   */
  static resolve(baseContext, overrides = {}) {
    const rootRaw = overrides.specsRoot || DEFAULT_SPECS_ROOT;
    const rootOwner =
      overrides.specsRoot && baseContext.workspaceRoot
        ? baseContext.workspaceRoot
        : baseContext.docCreatorRoot;
    const resolvedRoot = path.isAbsolute(rootRaw)
      ? path.resolve(rootRaw)
      : path.resolve(rootOwner, rootRaw);
    assertNoSymlinkPath(resolvedRoot, 'Specification root');
    assertRealDirectory(resolvedRoot, 'Specification root');
    assertNoWorldWrite(resolvedRoot, 'Specification root');

    const adapterRaw = overrides.specsAdapter || DEFAULT_SPECS_ADAPTER;
    let resolvedAdapter;
    if (path.isAbsolute(adapterRaw)) {
      resolvedAdapter = path.resolve(adapterRaw);
      assertNoSymlinkPath(resolvedAdapter, 'Specification adapter');
      assertRealFile(resolvedAdapter, 'Specification adapter');
    } else {
      resolvedAdapter = path.resolve(baseContext.docCreatorRoot, adapterRaw);
      assertNoSymlinkPath(baseContext.docCreatorRoot, 'doc-creator root');
      assertContainedNoSymlink(
        baseContext.docCreatorRoot,
        resolvedAdapter,
        'Specification adapter',
      );
      assertRealFile(resolvedAdapter, 'Specification adapter');
    }
    assertNoWorldWrite(path.dirname(resolvedAdapter), 'Specification adapter directory');
    assertNoWorldWrite(resolvedAdapter, 'Specification adapter');

    const catalogRaw = overrides.specsCatalog || DEFAULT_SPECS_CATALOG;
    if (path.isAbsolute(catalogRaw)) {
      throw new CliError(
        2,
        `Specification catalog must be relative to specification root: ${catalogRaw}`,
      );
    }
    const resolvedCatalog = path.resolve(resolvedRoot, catalogRaw);
    assertContainedNoSymlink(resolvedRoot, resolvedCatalog, 'Specification catalog');
    assertRealFile(resolvedCatalog, 'Specification catalog');
    assertNoWorldWrite(resolvedCatalog, 'Specification catalog');

    const catalogJsonPath = path.join(resolvedRoot, 'CATALOG.json');
    const catalogJsonSt = lstatOrNull(catalogJsonPath);
    if (catalogJsonSt !== null) {
      if (catalogJsonSt.isSymbolicLink()) {
        throw new CliError(2, `specifications CATALOG.json must not be a symlink: ${catalogJsonPath}`);
      }
      if (!catalogJsonSt.isFile()) {
        throw new CliError(2, `specifications CATALOG.json must be a regular file: ${catalogJsonPath}`);
      }
      assertNoWorldWrite(catalogJsonPath, 'specifications CATALOG.json');
    }

    return {
      root: resolvedRoot,
      adapter: resolvedAdapter,
      catalog: resolvedCatalog,
    };
  }

  /**
   * Reads only the leading YAML frontmatter (`---` to `---`) of a specification
   * file without loading the full specification body or `CATALOG.json`.
   * @param {string} specFilePath
   * @returns {{description: string | null, topics: string[], use_when: string[], not_for: string[]}}
   */
  static readSpecFrontmatter(specFilePath) {
    let text;
    try {
      const buf = fs.readFileSync(specFilePath);
      if (buf.length > MAX_FILE_BYTES) {
        throw new CliError(2, `Specification file exceeds size limit: ${specFilePath}`);
      }
      text = UTF8_DECODER.decode(buf);
    } catch (err) {
      if (err instanceof CliError) throw err;
      const reason = err instanceof Error ? err.message : String(err);
      throw new CliError(2, `Unable to read specification file (${specFilePath}): ${reason}`);
    }
    const normalized = text.replace(/\r\n/g, '\n');
    const lines = normalized.split('\n');
    if (lines[0] !== '---') {
      return {description: null, topics: [], use_when: [], not_for: []};
    }
    let endIdx = -1;
    for (let i = 1; i < lines.length; i += 1) {
      if (lines[i] === '---') {
        endIdx = i;
        break;
      }
    }
    if (endIdx < 0) {
      return {description: null, topics: [], use_when: [], not_for: []};
    }
    let parsed;
    try {
      parsed = StrictYamlParser.parse(`${lines.slice(1, endIdx).join('\n')}\n`, {
        allowDocumentStart: false,
      });
    } catch {
      return {description: null, topics: [], use_when: [], not_for: []};
    }
    if (!isPlainObject(parsed)) {
      return {description: null, topics: [], use_when: [], not_for: []};
    }
    const toStrings = (val) =>
      Array.isArray(val) ? val.filter((item) => typeof item === 'string') : [];
    return {
      description: typeof parsed.description === 'string' ? parsed.description.trim() : null,
      topics: toStrings(parsed.topics),
      use_when: toStrings(parsed.use_when),
      not_for: toStrings(parsed.not_for),
    };
  }

  /**
   * Queries Tier-1 `INDEX.csv` and reads only shortlisted `.spec.md` frontmatter
   * blocks so agents resolve specifications without loading ~240 KB `CATALOG.json`.
   * @param {{root: string, adapter: string, catalog: string}} resolved
   * @param {{id?: string | null, family?: string | null, query?: string | null, limit?: number}} [options]
   * @returns {{
   *   root: string,
   *   catalog: string,
   *   totalSpecs: number,
   *   matched: number,
   *   results: Array<{
   *     family: string,
   *     type: string,
   *     title: string,
   *     path: string,
   *     summary: string,
   *     topics: string[],
   *     use_when: string[],
   *     not_for: string[],
   *   }>,
   * }}
   */
  static findSpecs(resolved, options = {}) {
    const limit = options.limit ?? DEFAULT_FIND_SPEC_LIMIT;
    let buf;
    try {
      buf = fs.readFileSync(resolved.catalog);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      throw new CliError(2, `Unable to read specification catalog (${resolved.catalog}): ${reason}`);
    }
    if (buf.length === 0 || buf.length > MAX_FILE_BYTES) {
      throw new CliError(2, `Specification catalog size out of bounds: ${resolved.catalog}`);
    }
    if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
      throw new CliError(2, `Specification catalog must not contain a UTF-8 BOM: ${resolved.catalog}`);
    }
    if (buf.includes(0x00)) {
      throw new CliError(2, `Specification catalog must not contain NUL bytes: ${resolved.catalog}`);
    }
    let text;
    try {
      text = UTF8_DECODER.decode(buf);
    } catch {
      throw new CliError(2, `Specification catalog is not valid UTF-8: ${resolved.catalog}`);
    }

    const rawLines = text.replace(/\r\n/g, '\n').split('\n');
    while (rawLines.length > 0 && rawLines[rawLines.length - 1] === '') {
      rawLines.pop();
    }
    if (rawLines.length === 0 || rawLines[0] !== SPECS_CATALOG_HEADER_LINE) {
      throw new CliError(
        2,
        `Specification catalog header must equal "${SPECS_CATALOG_HEADER_LINE}": ${resolved.catalog}`,
      );
    }

    /** @type {Array<{family: string, type: string, title: string, path: string, summary: string}>} */
    const rows = [];
    for (let i = 1; i < rawLines.length; i += 1) {
      const line = rawLines[i];
      if (line.length === 0) continue;
      const fields = CatalogManager.parseCsvRecord(line);
      if (fields === null || fields.length !== SPECS_CATALOG_HEADER.length) {
        throw new CliError(
          2,
          `Malformed specification catalog row ${i + 1} in ${resolved.catalog}.`,
        );
      }
      rows.push({
        family: fields[0],
        type: fields[1],
        title: fields[2],
        path: fields[3],
        summary: fields[4],
      });
    }

    const idFilter = options.id ? options.id.trim().toLowerCase() : null;
    const familyFilter = options.family ? options.family.trim().toLowerCase() : null;
    const queryTokens = options.query
      ? options.query
          .trim()
          .toLowerCase()
          .split(/\s+/)
          .filter((tok) => tok.length > 0)
      : [];

    /** @type {Array<{row: typeof rows[number], score: number}>} */
    const scored = [];
    for (const row of rows) {
      const typeLower = row.type.toLowerCase();
      const familyLower = row.family.toLowerCase();
      if (idFilter !== null && typeLower !== idFilter) {
        continue;
      }
      if (familyFilter !== null && familyLower !== familyFilter) {
        continue;
      }
      let score = 0;
      if (idFilter !== null) {
        score += 100;
      }
      if (queryTokens.length > 0) {
        const titleLower = row.title.toLowerCase();
        const summaryLower = row.summary.toLowerCase();
        const pathLower = row.path.toLowerCase();
        const haystack = `${typeLower} ${titleLower} ${summaryLower} ${familyLower} ${pathLower}`;
        let allMatched = true;
        for (const tok of queryTokens) {
          if (!haystack.includes(tok)) {
            allMatched = false;
            break;
          }
          if (typeLower === tok) score += 40;
          else if (typeLower.includes(tok)) score += 20;
          if (titleLower.includes(tok)) score += 10;
          if (summaryLower.includes(tok)) score += 5;
          if (pathLower.includes(tok)) score += 3;
        }
        if (!allMatched) continue;
      }
      scored.push({row, score});
    }

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.row.type < b.row.type ? -1 : a.row.type > b.row.type ? 1 : 0;
    });

    const selected = scored.slice(0, limit);
    const results = selected.map(({row}) => {
      const specPath = path.resolve(resolved.root, row.path);
      assertContainedNoSymlink(resolved.root, specPath, `Specification ${row.type}`);
      assertRealFile(specPath, `Specification ${row.type}`);
      assertNoWorldWrite(specPath, `Specification ${row.type}`);
      const fm = SpecResolver.readSpecFrontmatter(specPath);
      return {
        family: row.family,
        type: row.type,
        title: row.title,
        path: row.path,
        summary: row.summary,
        topics: fm.topics,
        use_when: fm.use_when,
        not_for: fm.not_for,
      };
    });

    return {
      root: resolved.root,
      catalog: resolved.catalog,
      totalSpecs: rows.length,
      matched: scored.length,
      results,
    };
  }
}

/**
 * Determines whether `rootDir` is an operational dataset root by checking for a
 * regular non-symlink `INDEX.csv` whose header equals `domain,title,path,summary`
 * (avoiding hardcoded repo names and never misclassifying specification catalogs).
 * @param {string | null} rootDir
 * @returns {boolean}
 */
export function isOperationalDatasetRoot(rootDir) {
  if (rootDir === null) {
    return false;
  }
  const indexPath = path.join(rootDir, 'INDEX.csv');
  const indexSt = lstatOrNull(indexPath);
  if (indexSt === null || indexSt.isSymbolicLink() || !indexSt.isFile()) {
    return false;
  }
  let fd = null;
  try {
    fd = fs.openSync(indexPath, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    const probe = Buffer.alloc(64);
    const bytesRead = fs.readSync(fd, probe, 0, probe.length, 0);
    const head = probe.subarray(0, bytesRead).toString('utf8');
    const firstLine = head.split(/\r?\n/, 1)[0];
    return firstLine === CATALOG_HEADER_LINE;
  } catch {
    return false;
  } finally {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // Ignore close errors.
      }
    }
  }
}

/**
 * Generates a deterministic GitHub-style heading anchor slug matching MD051.
 * @param {string} rawTitle
 * @returns {string}
 */
export function slugifyHeading(rawTitle) {
  const plain = rawTitle
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__|\*|~~)/g, '')
    .trim()
    .toLowerCase();
  return plain
    .replace(/[^\p{L}\p{M}\p{N} _-]/gu, '')
    .replace(/ /g, '-');
}

/**
 * Option 2A Markdown validator: native zero-dependency structural, encoding,
 * Semantic-Discovery frontmatter, purity, fence, template, dataset isolation,
 * TOC, size-ceiling, and relative-link checks plus an optional fail-closed
 * `markdownlint-cli2` hook.
 */
export class DocumentValidator {
  /**
   * @param {{execPath?: string, envPath?: string, timeoutMs?: number}} [options]
   */
  constructor(options = {}) {
    this.execPath = options.execPath || process.execPath;
    this.envPath =
      options.envPath !== undefined ? options.envPath : process.env.PATH || '';
    this.timeoutMs = options.timeoutMs || DEFAULT_MARKDOWNLINT_TIMEOUT_MS;
    /** @type {Map<string, {relPaths: Set<string>, basenames: Map<string, Set<string>>, prefixOwners: Map<string, Set<string>>}>} */
    this.operationalInventoryCache = new Map();
  }

  /**
   * Walks up parent directories from `filePath` to find an operational dataset
   * root when `--dataset-mode` is passed without `--root`.
   * @param {string} filePath
   * @returns {string | null}
   */
  static inferOperationalRoot(filePath) {
    let cur = path.dirname(path.resolve(filePath));
    const fsRoot = path.parse(cur).root;
    while (true) {
      const st = lstatOrNull(cur);
      if (st === null || st.isSymbolicLink() || !st.isDirectory()) {
        return null;
      }
      if (isOperationalDatasetRoot(cur)) {
        return cur;
      }
      if (cur === fsRoot) {
        return null;
      }
      const next = path.dirname(cur);
      if (next === cur) {
        return null;
      }
      cur = next;
    }
  }

  /**
   * Compute visual column indentation (4-column tab stops) and stripped slice.
   * @param {string} line
   * @returns {{indent: number, rest: string}}
   */
  static measureIndent(line) {
    let col = 0;
    let idx = 0;
    while (idx < line.length) {
      const ch = line[idx];
      if (ch === ' ') {
        col += 1;
      } else if (ch === '\t') {
        col += 4 - (col % 4);
      } else {
        break;
      }
      idx += 1;
    }
    return {indent: col, rest: line.slice(idx)};
  }

  /**
   * Collects rule-ID prefixes locally defined inside a Markdown document body
   * (table column 1, bold list items, or headings outside fenced/indented code
   * blocks and reference/example sections).
   * @param {string[]} lines
   * @param {number} startIndex
   * @returns {Set<string>}
   */
  static extractLocalDefinedPrefixes(lines, startIndex) {
    const prefixes = new Set();
    for (const {raw} of DocumentValidator.operativeBodyLines(lines, startIndex)) {
      const dm = BODY_RULE_DEF_RE.exec(raw);
      const prefix = dm ? (dm[1] || dm[2] || dm[3]) : null;
      if (prefix && !EXTERNAL_STANDARD_PREFIXES.has(prefix)) {
        prefixes.add(prefix);
      }
    }
    return prefixes;
  }

  /** Iterate body lines outside fenced and indented code blocks, preserving source offsets. */
  static *bodyLineIndices(lines, startIndex) {
    let fenceChar = '';
    let fenceLen = 0;
    let fenceBaseIndent = 0;
    /** @type {number[]} */
    const listIndents = [];
    for (let i = startIndex; i < lines.length; i += 1) {
      const {indent, rest} = DocumentValidator.measureIndent(lines[i]);
      if (fenceChar !== '') {
        if (indent <= fenceBaseIndent + 3) {
          const closeMatch = rest.match(/^(`{3,}|~{3,})[ \t]*$/);
          if (closeMatch && closeMatch[1][0] === fenceChar && closeMatch[1].length >= fenceLen) {
            fenceChar = '';
            fenceLen = 0;
            fenceBaseIndent = 0;
          }
        }
        continue;
      }
      if (rest === '') {
        yield i;
        continue;
      }
      while (listIndents.length > 0 && indent < listIndents[listIndents.length - 1]) {
        listIndents.pop();
      }
      const baseIndent = listIndents.length > 0 ? listIndents[listIndents.length - 1] : 0;
      if (indent - baseIndent >= 4) {
        continue;
      }
      const openMatch = rest.match(/^(`{3,}|~{3,})(.*)$/);
      if (openMatch && (openMatch[1][0] === '~' || !openMatch[2].includes('`'))) {
        fenceChar = openMatch[1][0];
        fenceLen = openMatch[1].length;
        fenceBaseIndent = baseIndent;
        continue;
      }
      const listMatch = rest.match(/^([-+*]|\d{1,9}[.)])([ \t]+|$)/);
      if (listMatch) {
        const markerEnd = indent + listMatch[1].length;
        let contentCol = markerEnd;
        for (const ch of listMatch[2]) {
          contentCol += ch === '\t' ? 4 - (contentCol % 4) : 1;
        }
        const spacesAfter = contentCol - markerEnd;
        const contentIndent = spacesAfter === 0 || spacesAfter >= 5 ? markerEnd + 1 : contentCol;
        listIndents.push(contentIndent);
      }
      yield i;
    }
  }

  /** Yield operative body lines outside code blocks, excluded sections, and reference tables. */
  static *operativeBodyLines(lines, startIndex) {
    let excludedDepth = 0;
    let rollbackDepth = 0;
    let referenceTable = false;
    for (const i of DocumentValidator.bodyLineIndices(lines, startIndex)) {
      const raw = lines[i];
      const heading = /^ {0,3}(#{2,6})\s+(.+?)\s*$/.exec(raw);
      if (heading) {
        const depth = heading[1].length;
        if (depth <= excludedDepth) excludedDepth = 0;
        if (depth <= rollbackDepth) rollbackDepth = 0;
        if (!excludedDepth && EXCLUDED_HEADING_RE.test(heading[2])) {
          excludedDepth = depth;
        }
        if (/^rollback procedure$/i.test(heading[2])) rollbackDepth = depth;
      }
      if (excludedDepth) continue;
      const line = raw.trim();
      const cell = /^\|\s*([^|]+)\|/.exec(line);
      if (!cell) referenceTable = false;
      if (cell && /^\s*\|\s*:?-{3,}:?\s*\|/.test(lines[i + 1] ?? '')) {
        referenceTable = /\b(?:examples?|references?|referenced|related)\b/i.test(cell[1]);
      }
      if (referenceTable) continue;
      yield {i, raw, line, heading, cell, rollbackDepth};
    }
  }

  /** Yield declarations only, never mentions in prose, ranges or reference inventories. */
  static *definitions(lines, startIndex) {
    for (const {i, line, heading, cell, rollbackDepth} of DocumentValidator.operativeBodyLines(lines, startIndex)) {
      const lead = /^(?:(?:[-+*]|\d+\.)\s+)?\*\*(.+?)\*\*/.exec(line);
      const label = (cell?.[1] ?? heading?.[2] ?? lead?.[1] ?? '').trim();
      const match = /^(?:\*\*)?`?([A-Z]{2,6}\d?|[A-Z]\d)-(\d{2,3})`?(?:\*\*)?(?=$|[\s:.])/.exec(label);
      if (!match || EXTERNAL_STANDARD_PREFIXES.has(match[1])) continue;
      if (/^\s*(?:[-–—]|through|to)\s*`?(?:[A-Z]+\d?-)?\d{2,3}\b/.test(label.slice(match[0].length))) continue;
      const [, prefix, digits] = match;
      // Numbered rollback substeps are scoped to their enclosing procedure.
      const local = rollbackDepth > 0 && digits.length === 2 && /^\d+\.\s+/.test(line);
      yield {id: `${prefix}-${digits}`, prefix, line: i + 1, local};
    }
  }

  /**
   * Collects operational `.md` paths and defined rule-ID prefixes at depth >= 1
   * under `rootDir` for sibling cross-reference and foreign rule-ID detection.
   * @param {string} rootDir
   * @returns {{relPaths: Set<string>, basenames: Map<string, Set<string>>, prefixOwners: Map<string, Set<string>>}}
   */
  getOperationalInventory(rootDir) {
    const cached = this.operationalInventoryCache.get(rootDir);
    if (cached) {
      return cached;
    }
    const relPaths = new Set();
    const basenames = new Map();
    const prefixOwners = new Map();
    const walk = (currentDir, depth) => {
      let entries;
      try {
        entries = fs.readdirSync(currentDir, {withFileTypes: true});
      } catch {
        return;
      }
      for (const entry of entries) {
        if (depth === 0 && entry.name === '.git') {
          continue;
        }
        const fullPath = path.join(currentDir, entry.name);
        const st = lstatOrNull(fullPath);
        if (st === null || st.isSymbolicLink()) {
          continue;
        }
        if (st.isDirectory()) {
          walk(fullPath, depth + 1);
          continue;
        }
        if (depth >= 1 && st.isFile() && entry.name.toLowerCase().endsWith('.md')) {
          const relLower = path.relative(rootDir, fullPath).split(path.sep).join('/').toLowerCase();
          const baseLower = entry.name.toLowerCase();
          relPaths.add(relLower);
          let set = basenames.get(baseLower);
          if (!set) {
            set = new Set();
            basenames.set(baseLower, set);
          }
          set.add(relLower);
          try {
            const rawText = fs.readFileSync(fullPath, 'utf8');
            const docLines = rawText.replace(/\r/g, '').split('\n');
            let bodyStart = 0;
            if (docLines[0] === '---') {
              for (let idx = 1; idx < docLines.length; idx += 1) {
                if (docLines[idx] === '---') {
                  bodyStart = idx + 1;
                  break;
                }
              }
            }
            for (const prefix of DocumentValidator.extractLocalDefinedPrefixes(docLines, bodyStart)) {
              let owners = prefixOwners.get(prefix);
              if (!owners) {
                owners = new Set();
                prefixOwners.set(prefix, owners);
              }
              owners.add(relLower);
            }
          } catch {
            // Skip unreadable sibling files during inventory build.
          }
        }
      }
    };
    walk(rootDir, 0);
    const inventory = {relPaths, basenames, prefixOwners};
    this.operationalInventoryCache.set(rootDir, inventory);
    return inventory;
  }

  /**
   * Builds a combined operational inventory across one or more dataset roots.
   * @param {string[]} rootDirs
   * @returns {{relPaths: Set<string>, basenames: Map<string, Set<string>>, prefixOwners: Map<string, Set<string>>} | null}
   */
  getCombinedOperationalInventory(rootDirs) {
    const unique = [...new Set(rootDirs.filter(Boolean))];
    if (unique.length === 0) {
      return null;
    }
    if (unique.length === 1) {
      return this.getOperationalInventory(unique[0]);
    }
    const relPaths = new Set();
    const basenames = new Map();
    const prefixOwners = new Map();
    for (const dir of unique) {
      const inv = this.getOperationalInventory(dir);
      for (const rel of inv.relPaths) relPaths.add(rel);
      for (const [base, set] of inv.basenames.entries()) {
        let merged = basenames.get(base);
        if (!merged) {
          merged = new Set();
          basenames.set(base, merged);
        }
        for (const rel of set) merged.add(rel);
      }
      for (const [prefix, owners] of inv.prefixOwners.entries()) {
        let merged = prefixOwners.get(prefix);
        if (!merged) {
          merged = new Set();
          prefixOwners.set(prefix, merged);
        }
        for (const owner of owners) merged.add(owner);
      }
    }
    return {relPaths, basenames, prefixOwners};
  }

  /**
   * Validates one Markdown document natively and returns extracted metadata
   * plus any collected validation violations.
   * @param {string} filePath
   * @param {{rootDir?: string | null, operationalRootDir?: string | null, catalogMode?: boolean, datasetMode?: boolean}} [options]
   * @returns {{
   *   filePath: string,
   *   text: string | null,
   *   frontmatter: Record<string, unknown> | null,
   *   summary: string | null,
   *   violations: string[],
   * }}
   */
  validateNativeFile(filePath, options = {}) {
    const resolvedFile = assertRealFile(filePath, 'Document file');
    let resolvedRoot = null;
    if (options.rootDir !== undefined && options.rootDir !== null) {
      resolvedRoot = assertRealDirectory(options.rootDir, 'Root directory');
      assertContainedNoSymlink(resolvedRoot, resolvedFile, 'Document file');
    }
    let resolvedOperationalRoot = null;
    if (options.operationalRootDir !== undefined && options.operationalRootDir !== null) {
      resolvedOperationalRoot = assertRealDirectory(
        options.operationalRootDir,
        'Operational root directory',
      );
      assertNoSymlinkPath(resolvedOperationalRoot, 'Operational root directory');
    }

    const datasetMode =
      options.datasetMode === true ||
      options.catalogMode === true ||
      isOperationalDatasetRoot(resolvedRoot);

    const inventoryRoot =
      datasetMode && resolvedRoot === null
        ? DocumentValidator.inferOperationalRoot(resolvedFile)
        : resolvedRoot;

    const violations = [];
    const baseName = path.basename(resolvedFile);
    if (options.catalogMode) {
      if (!DOC_BASENAME_RE.test(baseName)) {
        violations.push(
          `Basename "${baseName}" must match ^[a-z][a-z0-9]*(?:-[a-z0-9]+){1,3}\\.md$.`,
        );
      }
    } else if (
      !DOC_BASENAME_RE.test(baseName) &&
      !NATIVE_SURFACE_BASENAMES.has(baseName)
    ) {
      violations.push(
        `Basename "${baseName}" must match kebab-case 2-4 segment .md grammar or an allowed native surface filename.`,
      );
    }

    let buf;
    try {
      buf = fs.readFileSync(resolvedFile);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      throw new CliError(2, `Unable to read document (${resolvedFile}): ${reason}`);
    }

    if (buf.length === 0) {
      violations.push('Document file is empty.');
      return {
        filePath: resolvedFile,
        text: null,
        frontmatter: null,
        summary: null,
        violations,
      };
    }
    if (buf.length > MAX_FILE_BYTES) {
      violations.push(
        `Document file exceeds maximum size of ${MAX_FILE_BYTES} bytes (${buf.length} bytes).`,
      );
      return {
        filePath: resolvedFile,
        text: null,
        frontmatter: null,
        summary: null,
        violations,
      };
    }
    if (datasetMode && buf.length > MAX_DATASET_DOC_BYTES) {
      violations.push(
        `Operational dataset document exceeds maximum size of ${MAX_DATASET_DOC_BYTES} bytes (${buf.length} bytes).`,
      );
    }

    if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
      violations.push('UTF-8 BOM is prohibited.');
    }
    if (buf.includes(0x00)) {
      violations.push('NUL bytes are prohibited.');
    }

    let text;
    try {
      text = UTF8_DECODER.decode(buf);
    } catch {
      violations.push('File is not valid UTF-8.');
      return {
        filePath: resolvedFile,
        text: null,
        frontmatter: null,
        summary: null,
        violations,
      };
    }

    if (text.includes('\t')) violations.push('Literal tabs are prohibited.');
    if (text.includes('\r')) {
      violations.push('CR line endings are prohibited; use LF only.');
    }
    if (!text.endsWith('\n')) {
      violations.push('Document must end with a single trailing LF.');
    } else if (text.endsWith('\n\n')) {
      violations.push('Document must end with exactly one trailing LF (no trailing blank lines).');
    }

    const lines = text.replace(/\r/g, '').split('\n');
    if (text.endsWith('\n')) {
      lines.pop();
    }

    const fmResult = this.parseAndValidateFrontmatter(lines, violations);
    const bodyStartIndex = fmResult.bodyStartIndex;
    this.validateBody(
      lines,
      bodyStartIndex,
      fmResult.frontmatter,
      resolvedFile,
      resolvedRoot,
      violations,
      {
        datasetMode,
        catalogMode: options.catalogMode === true,
        byteLength: buf.length,
        inventoryRoots: [inventoryRoot, resolvedOperationalRoot].filter(Boolean),
      },
    );

    return {
      filePath: resolvedFile,
      text,
      frontmatter: fmResult.frontmatter,
      summary: fmResult.summary,
      violations,
    };
  }

  /**
   * Validates a list of files using native checks and optional `markdownlint-cli2`.
   * @param {string[]} filePaths
   * @param {{rootDir?: string | null, operationalRootDir?: string | null, markdownlintConfigPath?: string | null, datasetMode?: boolean}} [options]
   * @returns {{
   *   results: Array<{filePath: string, violations: string[]}>,
   *   markdownlintStatus: string,
   *   hasViolations: boolean,
   * }}
   */
  validateBatch(filePaths, options = {}) {
    let resolvedPolicy = null;
    let linterBin = null;
    if (
      options.markdownlintConfigPath !== undefined &&
      options.markdownlintConfigPath !== null
    ) {
      resolvedPolicy = this.verifyMarkdownlintPolicy(options.markdownlintConfigPath);
      linterBin = this.locateMarkdownlintBinary();
    }

    const results = [];
    let hasViolations = false;
    let lintFailed = false;

    for (const filePath of filePaths) {
      const native = this.validateNativeFile(filePath, {
        rootDir: options.rootDir ?? null,
        operationalRootDir: options.operationalRootDir ?? null,
        datasetMode: options.datasetMode === true,
      });
      const violations = [...native.violations];

      if (resolvedPolicy !== null && linterBin !== null && native.text !== null) {
        const lintViolations = this.runMarkdownlint(
          linterBin,
          resolvedPolicy,
          native.text,
          native.filePath,
        );
        if (lintViolations.length > 0) {
          lintFailed = true;
          violations.push(...lintViolations);
        }
      }

      if (violations.length > 0) {
        hasViolations = true;
      }
      results.push({filePath: native.filePath, violations});
    }

    let markdownlintStatus = 'not-run (unconfigured)';
    if (resolvedPolicy !== null) {
      markdownlintStatus = lintFailed ? 'fail' : 'pass';
    }

    return {results, markdownlintStatus, hasViolations};
  }

  /**
   * Validates general workspace or native Markdown files (byte hygiene, zero tabs,
   * single trailing LF, frontmatter trailing whitespace, inline markdownlint
   * directives outside code blocks, unclosed fences, and mandatory fail-closed
   * `markdownlint-cli2` verification).
   * @param {string[]} filePaths
   * @param {{markdownlintConfigPath: string | null}} options
   * @returns {{
   *   results: Array<{filePath: string, violations: string[]}>,
   *   markdownlintStatus: string,
   *   hasViolations: boolean,
   * }}
   */
  validateMarkdownBatch(filePaths, options) {
    if (!options || !options.markdownlintConfigPath) {
      throw new CliError(
        2,
        'No active markdownlint policy resolved for --check-markdown.',
      );
    }
    const resolvedPolicy = this.verifyMarkdownlintPolicy(options.markdownlintConfigPath);
    const linterBin = this.locateMarkdownlintBinary();

    const results = [];
    let hasViolations = false;
    let lintFailed = false;

    for (const filePath of filePaths) {
      const resolvedFile = assertNoSymlinkPath(filePath, 'Markdown file');
      assertRealFile(resolvedFile, 'Markdown file');

      let buf;
      try {
        buf = fs.readFileSync(resolvedFile);
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        throw new CliError(2, `Unable to read Markdown file (${resolvedFile}): ${reason}`);
      }

      const violations = [];
      let text = null;
      if (buf.length === 0) {
        violations.push('Markdown file is empty.');
      } else if (buf.length > MAX_FILE_BYTES) {
        violations.push(
          `Markdown file exceeds maximum size of ${MAX_FILE_BYTES} bytes (${buf.length} bytes).`,
        );
      } else {
        if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
          violations.push('UTF-8 BOM is prohibited.');
        }
        if (buf.includes(0x00)) {
          violations.push('NUL bytes are prohibited.');
        }
        try {
          text = UTF8_DECODER.decode(buf);
        } catch {
          violations.push('File is not valid UTF-8.');
        }
      }

      if (text !== null) {
        if (text.includes('\r')) {
          violations.push('CR line endings are prohibited; use LF only.');
        }
        if (text.includes('\t')) {
          violations.push('Literal tabs are prohibited.');
        }
        if (!text.endsWith('\n')) {
          violations.push('Markdown file must end with a single trailing LF.');
        } else if (text.endsWith('\n\n')) {
          violations.push('Markdown file must end with exactly one trailing LF (no trailing blank lines).');
        }

        const lines = text.replace(/\r/g, '').split('\n');
        if (text.endsWith('\n')) {
          lines.pop();
        }

        let scanStart = 0;
        if (lines.length > 0 && /^--- *$/.test(lines[0])) {
          for (let i = 1; i < lines.length; i += 1) {
            if (/^(?:---|\.\.\.) *$/.test(lines[i])) {
              for (let j = 0; j <= i; j += 1) {
                if (/[ \t]+$/.test(lines[j])) {
                  violations.push(`Trailing whitespace in YAML frontmatter (line ${j + 1}).`);
                }
              }
              scanStart = i + 1;
              break;
            }
          }
        }

        let fenceChar = '';
        let fenceLen = 0;
        let fenceOpenLine = -1;
        for (let i = scanStart; i < lines.length; i += 1) {
          const line = lines[i];
          const lineNo = i + 1;
          if (fenceChar !== '') {
            const closeMatch = line.match(/^ {0,3}(`{3,}|~{3,})[ ]*$/);
            if (closeMatch && closeMatch[1][0] === fenceChar && closeMatch[1].length >= fenceLen) {
              fenceChar = '';
              fenceLen = 0;
              fenceOpenLine = -1;
            }
            continue;
          }
          const openMatch = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
          if (openMatch && (openMatch[1][0] === '~' || !openMatch[2].includes('`'))) {
            fenceChar = openMatch[1][0];
            fenceLen = openMatch[1].length;
            fenceOpenLine = lineNo;
            continue;
          }
          const stripped = this.stripInlineCodeSpans(line);
          if (MARKDOWNLINT_DIRECTIVE_RE.test(stripped)) {
            violations.push(`Inline markdownlint directive is prohibited (line ${lineNo}).`);
          }
        }
        if (fenceChar !== '') {
          violations.push(`Unclosed fenced code block opened at line ${fenceOpenLine}.`);
        }

        const lintViolations = this.runMarkdownlint(
          linterBin,
          resolvedPolicy,
          text,
          resolvedFile,
        );
        if (lintViolations.length > 0) {
          lintFailed = true;
          violations.push(...lintViolations);
        }
      }

      if (violations.length > 0) {
        hasViolations = true;
      }
      results.push({filePath: resolvedFile, violations});
    }

    return {
      results,
      markdownlintStatus: lintFailed ? 'fail' : 'pass',
      hasViolations,
    };
  }

  /**
   * Verifies the markdownlint policy file and all its ancestors contain zero
   * symlinks, are non-world-writable, regular, and readable.
   * @param {string} policyPath
   * @returns {string}
   */
  verifyMarkdownlintPolicy(policyPath) {
    const resolved = assertNoSymlinkPath(policyPath, 'Markdownlint config');
    assertRealFile(resolved, 'Markdownlint config');
    assertNoWorldWrite(path.dirname(resolved), 'Markdownlint config directory');
    assertNoWorldWrite(resolved, 'Markdownlint config');
    try {
      fs.accessSync(resolved, fs.constants.R_OK);
    } catch {
      throw new CliError(2, `Markdownlint config is not readable: ${resolved}`);
    }
    return resolved;
  }

  /**
   * Locates `markdownlint-cli2` beside `process.execPath` or on `PATH`.
   * @returns {string}
   */
  locateMarkdownlintBinary() {
    const candidates = [path.join(path.dirname(this.execPath), 'markdownlint-cli2')];
    for (const dir of this.envPath.split(path.delimiter)) {
      if (dir.length > 0) {
        candidates.push(path.join(dir, 'markdownlint-cli2'));
      }
    }
    for (const candidate of candidates) {
      try {
        const st = fs.statSync(candidate);
        if (st.isFile()) {
          fs.accessSync(candidate, fs.constants.X_OK);
          return candidate;
        }
      } catch {
        continue;
      }
    }
    throw new CliError(
      2,
      'Configured optional validator markdownlint-cli2 was not found beside Node.js or on PATH.',
    );
  }

  /**
   * Executes `markdownlint-cli2 --config <policy> --no-globs -` over stdin.
   * Fails closed with exit `2` on spawn/timeout/runtime/config errors; returns
   * lint diagnostic messages on exit `1`.
   * @param {string} binPath
   * @param {string} policyPath
   * @param {string} content
   * @param {string} displayPath
   * @returns {string[]}
   */
  runMarkdownlint(binPath, policyPath, content, displayPath) {
    let stdinFd = null;
    try {
      const fd = fs.openSync(
        displayPath,
        fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0),
      );
      try {
        if (fs.fstatSync(fd).isFile()) {
          stdinFd = fd;
        } else {
          fs.closeSync(fd);
        }
      } catch (err) {
        fs.closeSync(fd);
        throw err;
      }
    } catch {
      stdinFd = null;
    }

    let proc;
    try {
      const spawnOptions = {
        encoding: 'utf8',
        timeout: this.timeoutMs,
        maxBuffer: 4 * 1024 * 1024,
        shell: false,
        windowsHide: true,
      };
      if (stdinFd !== null) {
        spawnOptions.stdio = [stdinFd, 'pipe', 'pipe'];
      } else {
        spawnOptions.input = content;
      }
      proc = spawnSync(
        binPath,
        ['--config', policyPath, '--no-globs', '-'],
        spawnOptions,
      );
    } finally {
      if (stdinFd !== null) {
        fs.closeSync(stdinFd);
      }
    }

    if (proc.error) {
      throw new CliError(
        2,
        `markdownlint-cli2 execution failed for ${displayPath}: ${proc.error.message}`,
      );
    }
    if (proc.signal !== null) {
      throw new CliError(
        2,
        `markdownlint-cli2 terminated by signal ${proc.signal} for ${displayPath}.`,
      );
    }
    if (proc.status === null) {
      throw new CliError(
        2,
        `markdownlint-cli2 exited without a status code for ${displayPath}.`,
      );
    }
    if (proc.status === 0) {
      return [];
    }
    if (proc.status === 1) {
      const combined = `${proc.stderr || ''}\n${proc.stdout || ''}`.trim();
      if (combined.length === 0) {
        return ['markdownlint-cli2 reported lint violations.'];
      }
      return combined
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .map((line) => `markdownlint: ${line}`);
    }
    const detail = `${proc.stderr || ''}\n${proc.stdout || ''}`.trim();
    throw new CliError(
      2,
      `markdownlint-cli2 failed with exit ${proc.status} for ${displayPath}${detail ? `: ${detail}` : ''}`,
    );
  }

  /**
   * Parses and validates the 5-key Semantic-Discovery YAML frontmatter block.
   * @param {string[]} lines
   * @param {string[]} violations
   * @returns {{
   *   frontmatter: Record<string, unknown> | null,
   *   summary: string | null,
   *   bodyStartIndex: number,
   * }}
   */
  parseAndValidateFrontmatter(lines, violations) {
    if (lines.length === 0 || lines[0] !== '---') {
      violations.push('Document must start on line 1 with YAML frontmatter delimiter "---".');
      return {frontmatter: null, summary: null, bodyStartIndex: 0};
    }

    let endIndex = -1;
    for (let i = 1; i < lines.length; i += 1) {
      if (lines[i] === '---') {
        endIndex = i;
        break;
      }
    }
    if (endIndex < 0) {
      violations.push('YAML frontmatter block is missing closing "---" delimiter.');
      return {frontmatter: null, summary: null, bodyStartIndex: lines.length};
    }

    for (let i = 0; i <= endIndex; i += 1) {
      if (/[ \t]+$/.test(lines[i])) {
        violations.push(`Trailing whitespace in frontmatter (line ${i + 1}).`);
      }
    }

    const fmText = `${lines.slice(1, endIndex).join('\n')}\n`;
    let parsed;
    try {
      parsed = StrictYamlParser.parse(fmText, {allowDocumentStart: false});
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      violations.push(`Frontmatter YAML parse error: ${reason}`);
      return {frontmatter: null, summary: null, bodyStartIndex: endIndex + 1};
    }

    if (!isPlainObject(parsed)) {
      violations.push('Frontmatter must be a YAML mapping object.');
      return {frontmatter: null, summary: null, bodyStartIndex: endIndex + 1};
    }

    const keys = Object.keys(parsed);
    const matchesFour =
      keys.length === REQUIRED_FRONTMATTER_KEYS.length &&
      keys.every((k, idx) => k === REQUIRED_FRONTMATTER_KEYS[idx]);
    const matchesFive =
      keys.length === OPTIONAL_FRONTMATTER_KEYS.length &&
      keys.every((k, idx) => k === OPTIONAL_FRONTMATTER_KEYS[idx]);

    if (!matchesFour && !matchesFive) {
      violations.push(
        `Frontmatter keys must appear in exact order [title, description, topics, use_when] (with optional trailing not_for); got [${keys.join(', ')}].`,
      );
    }

    let summary = null;
    if (typeof parsed.title !== 'string') {
      violations.push('Frontmatter "title" must be a string.');
    } else {
      if (parsed.title !== parsed.title.trim() || parsed.title.includes('\n')) {
        violations.push('Frontmatter "title" must be a single trimmed line.');
      }
      if (parsed.title.length < 3 || parsed.title.length > 160) {
        violations.push(
          `Frontmatter "title" length must be 3-160 characters (got ${parsed.title.length}).`,
        );
      }
      this.checkSemanticPurity('title', parsed.title, violations);
    }

    if (typeof parsed.description !== 'string') {
      violations.push('Frontmatter "description" must be a string.');
    } else {
      const trimmedDesc = parsed.description.trim();
      const words = trimmedDesc.length === 0 ? [] : trimmedDesc.split(/\s+/);
      if (words.length < 60 || words.length > 140) {
        violations.push(
          `Frontmatter "description" must be 60-140 words (got ${words.length}).`,
        );
      }
      const leadMatch = trimmedDesc.match(/^(.+?)[.!?](?:\s+|$)/s);
      if (!leadMatch) {
        violations.push(
          'Frontmatter "description" must begin with a terminated leading sentence (8-22 words).',
        );
      } else {
        const leadSentence = leadMatch[1].trim().replace(/\s+/g, ' ');
        const leadWords = leadSentence.length === 0 ? [] : leadSentence.split(/\s+/);
        if (leadWords.length < 8 || leadWords.length > 22) {
          violations.push(
            `Frontmatter "description" leading sentence must be 8-22 words (got ${leadWords.length}).`,
          );
        }
        summary = leadSentence;
      }
      this.checkSemanticPurity('description', parsed.description, violations);
    }

    if (!Array.isArray(parsed.topics)) {
      violations.push('Frontmatter "topics" must be an array.');
    } else {
      if (parsed.topics.length < 3 || parsed.topics.length > 12) {
        violations.push(
          `Frontmatter "topics" must contain 3-12 items (got ${parsed.topics.length}).`,
        );
      }
      const seenTopics = new Set();
      for (let i = 0; i < parsed.topics.length; i += 1) {
        const item = parsed.topics[i];
        if (typeof item !== 'string') {
          violations.push(`Frontmatter "topics[${i}]" must be a string.`);
          continue;
        }
        if (item.length < 2 || item.length > 80 || !TOPIC_RE.test(item)) {
          violations.push(
            `Frontmatter "topics[${i}]" must be lowercase kebab-case 2-80 chars (got "${item}").`,
          );
        }
        if (seenTopics.has(item)) {
          violations.push(`Duplicate topic "${item}" in frontmatter "topics".`);
        }
        seenTopics.add(item);
        this.checkSemanticPurity(`topics[${i}]`, item, violations);
      }
    }

    this.validateStringListField(parsed.use_when, 'use_when', 2, 6, violations);
    if (Object.hasOwn(parsed, 'not_for')) {
      this.validateStringListField(parsed.not_for, 'not_for', 1, 5, violations);
    }

    return {
      frontmatter: parsed,
      summary,
      bodyStartIndex: endIndex + 1,
    };
  }

  /**
   * Validates `use_when` and conditional `not_for` string arrays.
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} minItems
   * @param {number} maxItems
   * @param {string[]} violations
   */
  validateStringListField(value, fieldName, minItems, maxItems, violations) {
    if (!Array.isArray(value)) {
      violations.push(`Frontmatter "${fieldName}" must be an array.`);
      return;
    }
    if (value.length < minItems || value.length > maxItems) {
      violations.push(
        `Frontmatter "${fieldName}" must contain ${minItems}-${maxItems} items (got ${value.length}).`,
      );
    }
    const seen = new Set();
    for (let i = 0; i < value.length; i += 1) {
      const item = value[i];
      if (typeof item !== 'string') {
        violations.push(`Frontmatter "${fieldName}[${i}]" must be a string.`);
        continue;
      }
      const trimmed = item.trim();
      if (trimmed !== item || item.includes('\n')) {
        violations.push(
          `Frontmatter "${fieldName}[${i}]" must be a single trimmed line.`,
        );
      }
      if (trimmed.length < 10) {
        violations.push(
          `Frontmatter "${fieldName}[${i}]" must be at least 10 characters.`,
        );
      }
      if (seen.has(trimmed)) {
        violations.push(`Duplicate entry in frontmatter "${fieldName}".`);
      }
      seen.add(trimmed);
      this.checkSemanticPurity(`${fieldName}[${i}]`, item, violations);
    }
  }

  /**
   * Enforces FM-02 semantic purity rules on a frontmatter string scalar.
   * @param {string} fieldName
   * @param {string} value
   * @param {string[]} violations
   */
  checkSemanticPurity(fieldName, value, violations) {
    if (TEMPLATE_DELIM_RE.test(value)) {
      violations.push(
        `Frontmatter "${fieldName}" contains unresolved template delimiters.`,
      );
    }
    if (SPEC_ID_RE.test(value) || INTERNAL_RULE_ID_RE.test(value)) {
      violations.push(
        `Frontmatter "${fieldName}" contains an internal specification or rule ID.`,
      );
    }
    if (VERSION_STRING_RE.test(value)) {
      violations.push(
        `Frontmatter "${fieldName}" contains a version string or edition number.`,
      );
    }
    if (
      HASH_FULL_RE.test(value) ||
      HASH_PREFIXED_RE.test(value) ||
      HASH_SHORT_RE.test(value)
    ) {
      violations.push(
        `Frontmatter "${fieldName}" contains a commit hash or cryptographic digest.`,
      );
    }
    if (
      HOME_PATH_RE.test(value) ||
      ABS_UNIX_PATH_RE.test(value) ||
      REL_PATH_PREFIX_RE.test(value) ||
      WIN_PATH_RE.test(value) ||
      NUMBERED_DIR_RE.test(value) ||
      TRAILING_SLASH_DIR_RE.test(value)
    ) {
      violations.push(
        `Frontmatter "${fieldName}" contains a filesystem path or directory token.`,
      );
    }
    if (FILENAME_EXT_RE.test(value) || LOWERCASE_JS_FILENAME_RE.test(value)) {
      violations.push(
        `Frontmatter "${fieldName}" contains a filename literal.`,
      );
    }
  }

  /**
   * Validates Markdown body rules: closed code fences, trailing spaces outside
   * code fences, single H1 matching frontmatter title, sibling duplicate heading
   * check (MD024 siblings_only), no unresolved template delimiters outside code,
   * dataset zero-cross-reference / foreign rule-ID prefix / `## Contents` TOC
   * rules (in operational dataset mode), or contained relative links (in Layer 1).
   * @param {string[]} lines
   * @param {number} startIndex
   * @param {Record<string, unknown> | null} frontmatter
   * @param {string} docPath
   * @param {string | null} rootDir
   * @param {string[]} violations
   * @param {{datasetMode?: boolean, catalogMode?: boolean, byteLength?: number, inventoryRoots?: string[]}} [options]
   */
  validateBody(lines, startIndex, frontmatter, docPath, rootDir, violations, options = {}) {
    const datasetMode = options.datasetMode === true;
    const catalogMode = options.catalogMode === true;
    const byteLength = options.byteLength ?? 0;
    const inventoryRoots = options.inventoryRoots ?? (rootDir !== null ? [rootDir] : []);
    const inventory =
      datasetMode && inventoryRoots.length > 0
        ? this.getCombinedOperationalInventory(inventoryRoots)
        : null;
    const effectiveRoot = rootDir ?? (inventoryRoots[0] || null);
    const selfRelLower =
      effectiveRoot !== null
        ? path.relative(effectiveRoot, docPath).split(path.sep).join('/').toLowerCase()
        : '';
    const selfBaseLower = path.basename(docPath).toLowerCase();
    const localDefPrefixes =
      datasetMode && !catalogMode
        ? DocumentValidator.extractLocalDefinedPrefixes(lines, startIndex)
        : new Set();

    let fenceChar = '';
    let fenceLen = 0;
    let fenceOpenLine = -1;
    let h1Count = 0;
    let firstH1Text = null;
    let specIdLineIndex = -1;
    /** @type {Map<number, Set<string>>} */
    const siblingHeadings = new Map();
    const slugCounts = new Map();
    /** @type {Array<{level: number, title: string, slug: string, lineNo: number, lineIndex: number}>} */
    const headingEntries = [];
    let tocHeadingIndex = -1;
    let inTocSection = false;
    /** @type {Array<{target: string, lineNo: number}>} */
    const tocLinks = [];
    /** @type {Array<{target: string, lineNo: number}>} */
    const bodyAnchorLinks = [];
    let previousLevel = 0;
    let paragraph = false;

    for (let i = startIndex; i < lines.length; i += 1) {
      const line = lines[i];
      const lineNo = i + 1;

      if (fenceChar !== '') {
        const closeMatch = line.match(/^ {0,3}(`{3,}|~{3,})[ ]*$/);
        if (
          closeMatch &&
          closeMatch[1][0] === fenceChar &&
          closeMatch[1].length >= fenceLen
        ) {
          if (closeMatch[1] !== '```') violations.push(`Use a triple-backtick closing fence (line ${lineNo}).`);
          if (/[ \t]+$/.test(line)) {
            violations.push(`Trailing whitespace on closing fence line (line ${lineNo}).`);
          }
          fenceChar = '';
          fenceLen = 0;
          fenceOpenLine = -1;
          continue;
        }
        if (datasetMode && line.includes('../')) {
          violations.push(
            `Path traversal "../" is prohibited inside fenced code blocks in operational dataset mode (line ${lineNo}).`,
          );
        }
        continue;
      }

      const openMatch = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
      if (openMatch) {
        const marker = openMatch[1];
        const info = openMatch[2];
        if (marker !== '```' || !/^\s*[A-Za-z0-9][\w.+#-]*\s*$/.test(info)) {
          violations.push(`Use triple backticks with a language identifier (line ${lineNo}).`);
        }
        paragraph = false;
        if (marker[0] === '~' || !info.includes('`')) {
          if (/[ \t]+$/.test(line)) {
            violations.push(`Trailing whitespace on fence line (line ${lineNo}).`);
          }
          fenceChar = marker[0];
          fenceLen = marker.length;
          fenceOpenLine = lineNo;
          continue;
        }
      }

      if (/[ \t]+$/.test(line)) {
        violations.push(`Trailing whitespace outside code fence (line ${lineNo}).`);
      }

      const heading = /^ {0,3}(#{1,6})(?: +|$)(.*)$/.exec(line);
      if (heading) {
        const level = heading[1].length;
        const title = heading[2].replace(/(?:^| +)#+ *$/, '').trim();
        const key = title.toLowerCase();
        if (level > previousLevel + 1) violations.push(`Skipped heading level (line ${lineNo}).`);
        for (let deeper = level + 1; deeper <= 6; deeper += 1) {
          siblingHeadings.delete(deeper);
        }
        let siblings = siblingHeadings.get(level);
        if (!siblings) {
          siblings = new Set();
          siblingHeadings.set(level, siblings);
        }
        if (siblings.has(key)) {
          violations.push(`Duplicate sibling heading "${title}" (line ${lineNo}).`);
        }
        if (/[.,;:!?]$/.test(title)) violations.push(`Heading ends in punctuation (line ${lineNo}).`);
        siblings.add(key);

        const baseSlug = slugifyHeading(title);
        const seenCount = slugCounts.get(baseSlug) || 0;
        const slug = seenCount === 0 ? baseSlug : `${baseSlug}-${seenCount}`;
        slugCounts.set(baseSlug, seenCount + 1);
        headingEntries.push({level, title, slug, lineNo, lineIndex: i});

        if (level === 2 && title === 'Contents') {
          if (tocHeadingIndex === -1) {
            tocHeadingIndex = i;
          }
          inTocSection = true;
        } else if (level <= 2 && inTocSection) {
          inTocSection = false;
        }

        if (level === 1 && ++h1Count === 1) {
          firstH1Text = title;
          if (previousLevel) violations.push(`H1 must precede lower-level headings (line ${lineNo}).`);
          let next = i + 1;
          while (next < lines.length && !lines[next].trim()) next += 1;
          if (!/^\*\*Specification ID:\*\* `[A-Z][A-Z0-9-]*@[a-z][a-z0-9-]*`\.$/.test(lines[next] || '')) {
            violations.push('Expected a Specification ID on the first nonblank line after H1.');
          } else {
            specIdLineIndex = next;
          }
        }
        previousLevel = level;
      }
      if (paragraph && /^ {0,3}(?:=+|-+) *$/.test(line)) {
        violations.push(`Setext headings are prohibited (line ${lineNo}).`);
      }
      paragraph = !heading && !!line.trim() && !/^ {0,3}(?:[-+*] +|>|\||[0-9]+[.)] +)/.test(line);
      const strippedCode = this.stripInlineCodeSpans(line);
      const isDatasetMapMarker =
        !datasetMode && (line === DATASET_MAP_BEGIN || line === DATASET_MAP_END);
      if (
        !isDatasetMapMarker &&
        /<(?:!--|!\[CDATA\[|![A-Z]|[?]|\/?[A-Za-z][\w-]*(?=[\s/>]))/.test(strippedCode)
      ) {
        violations.push(`Raw HTML is prohibited (line ${lineNo}).`);
      }
      if (TEMPLATE_DELIM_RE.test(strippedCode)) {
        violations.push(
          `Unresolved template delimiter outside code (line ${lineNo}).`,
        );
      }

      if (/<file:[^ >]*>/i.test(strippedCode)) violations.push(`Absolute file link (line ${lineNo}).`);
      let lineReportedTraversal = false;
      for (const target of this.extractLinkTargets(strippedCode)) {
        if (/^(?:\/|file:)/i.test(target)) {
          violations.push(`Absolute file link (line ${lineNo}).`);
        } else if (datasetMode) {
          if (inTocSection) {
            tocLinks.push({target, lineNo});
          }
          if (target.startsWith('#')) {
            if (!inTocSection) {
              bodyAnchorLinks.push({target, lineNo});
            }
          } else if (!/^(?:https?:\/\/|mailto:)/i.test(target)) {
            const cleanTarget = target.split('#')[0].split('?')[0];
            if (target.includes('../') || /(?:^|\/)\.\.(?:\/|$)/.test(cleanTarget)) {
              violations.push(
                `Path traversal link "${target}" is prohibited in operational dataset mode (line ${lineNo}).`,
              );
              lineReportedTraversal = true;
            } else if (/\.md$/i.test(cleanTarget)) {
              violations.push(
                `Cross-document Markdown link "${target}" is prohibited in operational dataset mode (line ${lineNo}).`,
              );
            } else {
              violations.push(
                `Relative file link "${target}" is prohibited in operational dataset mode (line ${lineNo}).`,
              );
            }
          }
        } else if (rootDir !== null) {
          this.validateRelativeLink(target, docPath, rootDir, lineNo, violations);
        }
      }

      if (datasetMode) {
        if (!lineReportedTraversal && line.includes('../')) {
          violations.push(
            `Path traversal "../" is prohibited in operational dataset mode (line ${lineNo}).`,
          );
        }
        if (inventory !== null) {
          const seenTokens = new Set();
          const mdMentionRe = /(?:[A-Za-z0-9._-]+\/)*([A-Za-z0-9._-]+\.md)\b/gi;
          let match;
          while ((match = mdMentionRe.exec(line)) !== null) {
            const prefix = line.slice(0, match.index);
            if (/https?:\/\/[^\s)"'`<>]*$/i.test(prefix)) {
              continue;
            }
            const fullToken = match[0];
            const baseToken = match[1];
            const fullLower = fullToken.toLowerCase();
            const baseLower = baseToken.toLowerCase();
            if (seenTokens.has(fullLower)) {
              continue;
            }
            let isSibling = false;
            if (inventory.relPaths.has(fullLower) && fullLower !== selfRelLower) {
              isSibling = true;
            } else if (inventory.basenames.has(baseLower)) {
              if (baseLower !== selfBaseLower) {
                isSibling = true;
              } else if (fullToken.includes('/') && !selfRelLower.endsWith(fullLower)) {
                isSibling = true;
              }
            }
            if (isSibling) {
              seenTokens.add(fullLower);
              violations.push(
                `Reference to sibling operational document "${fullToken}" is prohibited in operational dataset mode (line ${lineNo}).`,
              );
            }
          }
        }
        if (!catalogMode) {
          const seenForeignIds = new Set();
          BODY_RULE_ID_RE.lastIndex = 0;
          let idMatch;
          while ((idMatch = BODY_RULE_ID_RE.exec(line)) !== null) {
            const prefix = idMatch[1];
            const fullId = `${prefix}-${idMatch[2]}`;
            if (
              EXTERNAL_STANDARD_PREFIXES.has(prefix) ||
              localDefPrefixes.has(prefix) ||
              seenForeignIds.has(fullId)
            ) {
              continue;
            }
            const before = line.slice(0, idMatch.index);
            if (/https?:\/\/[^\s)"'`<>]*$/i.test(before)) {
              continue;
            }
            const ownedBySibling =
              inventory !== null &&
              inventory.prefixOwners.has(prefix) &&
              [...inventory.prefixOwners.get(prefix)].some((owner) => owner !== selfRelLower);
            if (ownedBySibling || localDefPrefixes.size > 0) {
              seenForeignIds.add(fullId);
              violations.push(
                `Foreign rule-ID prefix "${fullId}" is prohibited in operational dataset mode (line ${lineNo}).`,
              );
            }
          }
        }
      }
    }

    if (fenceChar !== '') {
      violations.push(`Unclosed fenced code block opened at line ${fenceOpenLine}.`);
    }

    if (h1Count === 0) {
      violations.push('Document body must contain exactly one ATX H1 heading matching frontmatter title.');
    } else if (h1Count > 1) {
      violations.push(`Document body must contain only one H1 heading (found ${h1Count}).`);
    } else if (
      frontmatter !== null &&
      typeof frontmatter.title === 'string' &&
      firstH1Text !== frontmatter.title
    ) {
      violations.push(
        `Document H1 "${firstH1Text}" does not match frontmatter title "${frontmatter.title}".`,
      );
    }

    if (datasetMode) {
      const allSlugs = new Set(headingEntries.map((h) => h.slug));
      const tocValidSlugs = new Set(
        headingEntries
          .filter((h) => (h.level === 2 || h.level === 3) && h.lineIndex !== tocHeadingIndex)
          .map((h) => h.slug),
      );
      const contentH2Entries = headingEntries.filter(
        (h) => h.level === 2 && h.lineIndex !== tocHeadingIndex,
      );
      const requiresToc =
        byteLength > DATASET_TOC_BYTE_THRESHOLD ||
        lines.length > DATASET_TOC_LINE_THRESHOLD;

      if (tocHeadingIndex === -1) {
        if (requiresToc) {
          violations.push(
            `Operational dataset document exceeds ${DATASET_TOC_BYTE_THRESHOLD} bytes or ${DATASET_TOC_LINE_THRESHOLD} lines (${byteLength} bytes, ${lines.length} lines) and requires a "## Contents" section immediately after Specification ID.`,
          );
        }
      } else {
        if (specIdLineIndex >= 0) {
          let firstAfterSpec = specIdLineIndex + 1;
          while (firstAfterSpec < lines.length && !lines[firstAfterSpec].trim()) {
            firstAfterSpec += 1;
          }
          if (firstAfterSpec !== tocHeadingIndex) {
            violations.push(
              `"## Contents" must appear immediately after the Specification ID line (found at line ${tocHeadingIndex + 1}).`,
            );
          }
        }
        if (tocLinks.length === 0) {
          violations.push(
            '"## Contents" section must contain at least one local #anchor link.',
          );
        }
        const coveredAnchors = new Set();
        for (const link of tocLinks) {
          if (!link.target.startsWith('#')) {
            violations.push(
              `"## Contents" link "${link.target}" must be a local #anchor target (line ${link.lineNo}).`,
            );
            continue;
          }
          const anchor = link.target.slice(1);
          if (!tocValidSlugs.has(anchor)) {
            violations.push(
              `"## Contents" anchor "${link.target}" does not match any H2/H3 heading in this document (line ${link.lineNo}).`,
            );
            continue;
          }
          coveredAnchors.add(anchor);
        }
        for (const h2 of contentH2Entries) {
          if (!coveredAnchors.has(h2.slug)) {
            violations.push(
              `"## Contents" is missing H2 section "${h2.title}" (#${h2.slug}).`,
            );
          }
        }
      }

      for (const link of bodyAnchorLinks) {
        const anchor = link.target.slice(1);
        if (!allSlugs.has(anchor)) {
          violations.push(
            `Broken local anchor link "${link.target}" (line ${link.lineNo}).`,
          );
        }
      }
    }
  }

  /**
   * Replaces CommonMark inline code spans with spaces while preserving line layout.
   * @param {string} line
   * @returns {string}
   */
  stripInlineCodeSpans(line) {
    let out = '';
    let i = 0;
    while (i < line.length) {
      if (line[i] !== '`') {
        out += line[i];
        i += 1;
        continue;
      }
      let tickCount = 0;
      while (i + tickCount < line.length && line[i + tickCount] === '`') {
        tickCount += 1;
      }
      const closer = '`'.repeat(tickCount);
      let search = i + tickCount;
      let closePos = -1;
      while (search < line.length) {
        const candidate = line.indexOf(closer, search);
        if (candidate < 0) {
          break;
        }
        const beforeOk = candidate === 0 || line[candidate - 1] !== '`';
        const afterPos = candidate + tickCount;
        const afterOk = afterPos >= line.length || line[afterPos] !== '`';
        if (beforeOk && afterOk) {
          closePos = candidate;
          break;
        }
        search = candidate + 1;
      }
      if (closePos >= 0) {
        out += ' '.repeat(closePos + tickCount - i);
        i = closePos + tickCount;
      } else {
        out += closer;
        i += tickCount;
      }
    }
    return out;
  }

  /**
   * Extracts inline link/image destinations and reference-link definitions from
   * a code-stripped Markdown line.
   * @param {string} line
   * @returns {string[]}
   */
  extractLinkTargets(line) {
    const targets = [];

    const refDefMatch = line.match(/^ {0,3}\[[^\]]+\]:\s*(.+)$/);
    if (refDefMatch) {
      const dest = this.parseDestinationToken(refDefMatch[1]);
      if (dest !== null) {
        targets.push(dest);
      }
      return targets;
    }

    let i = 0;
    while (i < line.length) {
      if (line[i] === '\\') {
        i += 2;
        continue;
      }
      if (line[i] === '[') {
        let depth = 1;
        let j = i + 1;
        while (j < line.length && depth > 0) {
          if (line[j] === '\\') {
            j += 2;
            continue;
          }
          if (line[j] === '[') {
            depth += 1;
          } else if (line[j] === ']') {
            depth -= 1;
          }
          j += 1;
        }
        if (depth === 0 && line[j] === '(') {
          let parenDepth = 1;
          let k = j + 1;
          while (k < line.length && parenDepth > 0) {
            if (line[k] === '\\') {
              k += 2;
              continue;
            }
            if (line[k] === '(') {
              parenDepth += 1;
            } else if (line[k] === ')') {
              parenDepth -= 1;
            }
            k += 1;
          }
          if (parenDepth === 0) {
            const rawInner = line.slice(j + 1, k - 1).trim();
            const dest = this.parseDestinationToken(rawInner);
            if (dest !== null) {
              targets.push(dest);
            }
            i = k;
            continue;
          }
        }
      }
      i += 1;
    }
    return targets;
  }

  /**
   * Parses the URL/path portion of a Markdown link destination.
   * @param {string} raw
   * @returns {string | null}
   */
  parseDestinationToken(raw) {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      return null;
    }
    if (trimmed.startsWith('<')) {
      const end = trimmed.indexOf('>');
      if (end > 1) {
        return trimmed.slice(1, end).trim();
      }
      return null;
    }
    const wsIndex = trimmed.search(/\s/);
    return wsIndex >= 0 ? trimmed.slice(0, wsIndex) : trimmed;
  }

  /**
   * Verifies a relative Markdown link resolves inside `rootDir` to an existing
   * non-symlink target.
   * @param {string} target
   * @param {string} docPath
   * @param {string} rootDir
   * @param {number} lineNo
   * @param {string[]} violations
   */
  validateRelativeLink(target, docPath, rootDir, lineNo, violations) {
    if (target.startsWith('#') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target)) {
      return;
    }
    const cleanTarget = target.split('#')[0].split('?')[0];
    if (cleanTarget.length === 0) {
      return;
    }
    let decoded;
    try {
      decoded = decodeURIComponent(cleanTarget);
    } catch {
      violations.push(
        `Malformed percent-encoding in relative link "${target}" (line ${lineNo}).`,
      );
      return;
    }

    const resolvedTarget = path.resolve(path.dirname(docPath), decoded);
    const relFromRoot = path.relative(rootDir, resolvedTarget);
    if (relFromRoot.startsWith('..') || path.isAbsolute(relFromRoot)) {
      violations.push(
        `Relative link "${target}" escapes root directory ${rootDir} (line ${lineNo}).`,
      );
      return;
    }

    const parts = relFromRoot === '' ? [] : relFromRoot.split(path.sep);
    let cur = rootDir;
    for (const part of parts) {
      cur = path.join(cur, part);
      const st = lstatOrNull(cur);
      if (st === null) {
        violations.push(
          `Broken relative link "${target}" (line ${lineNo}).`,
        );
        return;
      }
      if (st.isSymbolicLink()) {
        violations.push(
          `Relative link "${target}" traverses a symlink at ${cur} (line ${lineNo}).`,
        );
        return;
      }
    }
  }
}

/**
 * Generic RFC 4180 CRLF `INDEX.csv` catalog manager operating on any root
 * directory without hardcoded host operational domain lists or exemptions.
 */
export class CatalogManager {
  /**
   * @param {DocumentValidator} [validator]
   * @param {Function} [onDocument] Inspect validated leaves during a strict coherence scan.
   */
  constructor(validator = new DocumentValidator(), onDocument = undefined) {
    this.validator = validator;
    this.onDocument = onDocument;
  }

  /**
   * Verifies `<rootDir>/INDEX.csv` matches the live validated documents in
   * `rootDir`. Valid when `0` documents exist.
   * @param {string} rootDir
   * @returns {{count: number, indexPath: string}}
   */
  checkIndex(rootDir) {
    const resolvedRoot = assertRealDirectory(rootDir, 'Catalog root');
    const scan = this.scanRoot(resolvedRoot);
    const violations = [...scan.violations];

    const indexPath = path.join(resolvedRoot, 'INDEX.csv');
    const st = lstatOrNull(indexPath);
    if (st === null) {
      violations.push(`Missing catalog file: ${indexPath}`);
    } else if (st.isSymbolicLink()) {
      throw new CliError(2, `INDEX.csv must not be a symlink: ${indexPath}`);
    } else if (!st.isFile()) {
      throw new CliError(2, `INDEX.csv must be a regular file: ${indexPath}`);
    } else {
      assertNoWorldWrite(indexPath, 'INDEX.csv');
      let actualBuf;
      try {
        actualBuf = fs.readFileSync(indexPath);
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        throw new CliError(2, `Unable to read INDEX.csv (${indexPath}): ${reason}`);
      }
      const csvViolations = CatalogManager.validateCsvBuffer(actualBuf);
      violations.push(...csvViolations);

      if (violations.length === 0) {
        const expectedBuf = Buffer.from(CatalogManager.renderCsv(scan.rows), 'utf8');
        if (!actualBuf.equals(expectedBuf)) {
          violations.push(
            `INDEX.csv does not match live catalog state (${scan.rows.length} document(s)). Run --write-index --root ${resolvedRoot}.`,
          );
        }
      }
    }

    if (violations.length > 0) {
      throw new CliError(
        1,
        `Catalog verification failed for ${resolvedRoot}:`,
        violations,
      );
    }
    return {count: scan.rows.length, indexPath};
  }

  /**
   * Atomically generates and writes `<rootDir>/INDEX.csv` in RFC 4180 CRLF
   * format with mode `0600`.
   * @param {string} rootDir
   * @returns {{count: number, indexPath: string}}
   */
  writeIndex(rootDir) {
    const resolvedRoot = assertRealDirectory(rootDir, 'Catalog root');
    const indexPath = path.join(resolvedRoot, 'INDEX.csv');
    const existing = lstatOrNull(indexPath);
    if (existing !== null) {
      if (existing.isSymbolicLink()) {
        throw new CliError(2, `INDEX.csv must not be a symlink: ${indexPath}`);
      }
      if (!existing.isFile()) {
        throw new CliError(2, `INDEX.csv must be a regular file: ${indexPath}`);
      }
    }

    const scan = this.scanRoot(resolvedRoot);
    if (scan.violations.length > 0) {
      throw new CliError(
        1,
        `Cannot write INDEX.csv due to validation errors in ${resolvedRoot}:`,
        scan.violations,
      );
    }

    const payload = Buffer.from(CatalogManager.renderCsv(scan.rows), 'utf8');
    this.atomicWriteFile(resolvedRoot, indexPath, payload);
    return {count: scan.rows.length, indexPath};
  }

  /**
   * Scans `rootDir` recursively enforcing depth `1`-`3`, kebab-case directory
   * names, no root-level `.md` files, and zero symlinks.
   * @param {string} rootDir
   * @returns {{
   *   rows: Array<{domain: string, title: string, path: string, summary: string}>,
   *   violations: string[],
   * }}
   */
  scanRoot(rootDir) {
    const rows = [];
    const violations = [];
    this.walkDirectory(rootDir, rootDir, 0, rows, violations);
    rows.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    return {rows, violations};
  }

  /**
   * Recursive directory walker for `scanRoot`.
   * @param {string} rootDir
   * @param {string} currentDir
   * @param {number} depth
   * @param {Array<{domain: string, title: string, path: string, summary: string}>} rows
   * @param {string[]} violations
   */
  walkDirectory(rootDir, currentDir, depth, rows, violations) {
    let entries;
    try {
      entries = fs.readdirSync(currentDir, {withFileTypes: true});
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      throw new CliError(2, `Unable to read directory ${currentDir}: ${reason}`);
    }
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const st = lstatOrNull(fullPath);
      if (st === null) {
        if (this.onDocument) throw new CliError(2, `Catalog entry disappeared: ${fullPath}`);
        continue;
      }
      if (st.isSymbolicLink()) {
        throw new CliError(2, `Symlink prohibited inside catalog tree: ${fullPath}`);
      }
      if (this.onDocument) assertNoWorldWrite(fullPath, 'Dataset entry');

      if (depth === 0 && entry.name === 'INDEX.csv') {
        if (!st.isFile()) {
          violations.push(`INDEX.csv must be a regular file: ${fullPath}`);
        }
        continue;
      }

      if (depth === 0 && entry.name === '.git' && (st.isDirectory() || st.isFile())) {
        continue;
      }

      if (depth === 0 && REPO_ROOT_META_FILES.has(entry.name) && st.isFile()) {
        continue;
      }

      if (st.isDirectory()) {
        if (depth >= 3) {
          violations.push(
            `Directory exceeds maximum catalog depth of 3: ${path.relative(rootDir, fullPath)}`,
          );
          continue;
        }
        if (!DIR_SEGMENT_RE.test(entry.name)) {
          violations.push(
            `Directory segment "${entry.name}" must match ^[a-z][a-z0-9]*(?:-[a-z0-9]+){0,3}$ (${path.relative(rootDir, fullPath)}).`,
          );
          continue;
        }
        this.walkDirectory(rootDir, fullPath, depth + 1, rows, violations);
        continue;
      }

      if (!st.isFile()) {
        throw new CliError(2, `Non-regular file prohibited inside catalog tree: ${fullPath}`);
      }

      const relPosix = path.relative(rootDir, fullPath).split(path.sep).join('/');
      if (entry.name.toLowerCase().endsWith('.md')) {
        if (depth === 0) {
          violations.push(
            `Root-level Markdown file is prohibited in catalog root: ${relPosix}`,
          );
          continue;
        }
        const doc = this.validator.validateNativeFile(fullPath, {
          rootDir,
          catalogMode: true,
        });
        if (doc.violations.length > 0) {
          for (const msg of doc.violations) {
            violations.push(`${relPosix}: ${msg}`);
          }
          continue;
        }
        const domain = relPosix.split('/')[0];
        this.onDocument?.(relPosix, doc);
        rows.push({
          domain,
          title: String(doc.frontmatter.title),
          path: relPosix,
          summary: String(doc.summary),
        });
      } else if (depth >= 1) {
        violations.push(
          `Unexpected non-Markdown file inside catalog tree: ${relPosix}`,
        );
      }
    }
  }

  /**
   * Renders catalog rows into canonical RFC 4180 CRLF CSV using minimal quoting.
   * @param {Array<{domain: string, title: string, path: string, summary: string}>} rows
   * @returns {string}
   */
  static renderCsv(rows) {
    const lines = [CATALOG_HEADER_LINE];
    for (const row of rows) {
      lines.push(
        [
          CatalogManager.escapeCsvField(row.domain),
          CatalogManager.escapeCsvField(row.title),
          CatalogManager.escapeCsvField(row.path),
          CatalogManager.escapeCsvField(row.summary),
        ].join(','),
      );
    }
    return `${lines.join('\r\n')}\r\n`;
  }

  /**
   * Applies RFC 4180 minimal quoting (`QUOTE_MINIMAL`) to a single CSV field.
   * @param {string} value
   * @returns {string}
   */
  static escapeCsvField(value) {
    if (/[",\r\n]/.test(value)) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }

  /**
   * Validates raw bytes of an `INDEX.csv` file for UTF-8, strict CRLF, RFC 4180
   * field syntax, and exact 4-column header.
   * @param {Buffer} buffer
   * @returns {string[]}
   */
  static validateCsvBuffer(buffer) {
    const violations = [];
    if (buffer.length === 0) {
      violations.push('INDEX.csv is empty.');
      return violations;
    }
    if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
      violations.push('INDEX.csv must not contain a UTF-8 BOM.');
    }
    if (buffer.includes(0x00)) {
      violations.push('INDEX.csv must not contain NUL bytes.');
    }

    let text;
    try {
      text = UTF8_DECODER.decode(buffer);
    } catch {
      violations.push('INDEX.csv is not valid UTF-8.');
      return violations;
    }

    if (!text.endsWith('\r\n')) {
      violations.push('INDEX.csv must end with CRLF (\\r\\n).');
    }
    for (let i = 0; i < text.length; i += 1) {
      if (text[i] === '\r' && text[i + 1] !== '\n') {
        violations.push('INDEX.csv contains a bare CR without LF.');
        break;
      }
      if (text[i] === '\n' && (i === 0 || text[i - 1] !== '\r')) {
        violations.push('INDEX.csv contains a bare LF without CR.');
        break;
      }
    }
    if (violations.length > 0) {
      return violations;
    }

    const records = text.slice(0, -2).split('\r\n');
    if (records.length === 0 || records[0] !== CATALOG_HEADER_LINE) {
      violations.push(`INDEX.csv header must equal "${CATALOG_HEADER_LINE}".`);
      return violations;
    }

    for (let idx = 1; idx < records.length; idx += 1) {
      const line = records[idx];
      if (line.length === 0) {
        violations.push(`INDEX.csv contains an empty row (line ${idx + 1}).`);
        continue;
      }
      const parsed = CatalogManager.parseCsvRecord(line);
      if (parsed === null) {
        violations.push(`INDEX.csv has malformed RFC 4180 CSV syntax (line ${idx + 1}).`);
      } else if (parsed.length !== CATALOG_HEADER.length) {
        violations.push(
          `INDEX.csv row ${idx + 1} must have ${CATALOG_HEADER.length} columns (got ${parsed.length}).`,
        );
      }
    }
    return violations;
  }

  /**
   * Parses one single-line RFC 4180 CSV record or returns `null` on syntax error.
   * @param {string} line
   * @returns {string[] | null}
   */
  static parseCsvRecord(line) {
    const fields = [];
    let i = 0;
    while (i <= line.length) {
      if (line[i] === '"') {
        let field = '';
        i += 1;
        let closed = false;
        while (i < line.length) {
          if (line[i] === '"') {
            if (line[i + 1] === '"') {
              field += '"';
              i += 2;
              continue;
            }
            closed = true;
            i += 1;
            break;
          }
          field += line[i];
          i += 1;
        }
        if (!closed) {
          return null;
        }
        fields.push(field);
        if (i === line.length) {
          break;
        }
        if (line[i] !== ',') {
          return null;
        }
        i += 1;
        if (i === line.length) {
          fields.push('');
          break;
        }
      } else {
        let field = '';
        while (i < line.length && line[i] !== ',') {
          if (line[i] === '"') {
            return null;
          }
          field += line[i];
          i += 1;
        }
        fields.push(field);
        if (i === line.length) {
          break;
        }
        i += 1;
        if (i === line.length) {
          fields.push('');
          break;
        }
      }
    }
    return fields;
  }

  /**
   * Writes `payload` atomically with exclusive linking on creation or rename on replacement.
   * @param {string} dirPath
   * @param {string} targetPath
   * @param {Buffer} payload
   * @param {number} [mode]
   * @param {string | fs.BigIntStats} [publication] Existing document identity, 'create', or index 'replace'.
   */
  atomicWriteFile(dirPath, targetPath, payload, mode = 0o600, publication = 'replace') {
    const tmpName = `.doc-creator.tmp.${process.pid}.${randomBytes(6).toString('hex')}`;
    const tmpPath = path.join(dirPath, tmpName);
    const openFlags =
      fs.constants.O_WRONLY |
      fs.constants.O_CREAT |
      fs.constants.O_EXCL |
      (fs.constants.O_NOFOLLOW || 0);

    let fd = null;
    let ownsTemp = false;
    try {
      fd = fs.openSync(tmpPath, openFlags, 0o600);
      ownsTemp = true;
      let written = 0;
      while (written < payload.length) {
        const count = fs.writeSync(fd, payload, written, payload.length - written);
        if (count <= 0) {
          throw new Error('Short write while writing temporary file.');
        }
        written += count;
      }
      fs.fchmodSync(fd, mode);
      fs.fsyncSync(fd);
      fs.closeSync(fd);
      fd = null;

      if (publication === 'create') {
        fs.linkSync(tmpPath, targetPath);
        fs.unlinkSync(tmpPath);
      } else {
        if (publication !== 'replace') {
          const current = fs.lstatSync(targetPath, {bigint: true});
          if (current.dev !== publication.dev || current.ino !== publication.ino ||
              current.ctimeNs !== publication.ctimeNs) throw new CliError(2, 'Revision target changed.');
        }
        fs.renameSync(tmpPath, targetPath);
      }
      ownsTemp = false;

      try {
        const dirFd = fs.openSync(dirPath, fs.constants.O_RDONLY);
        try {
          fs.fsyncSync(dirFd);
        } finally {
          fs.closeSync(dirFd);
        }
      } catch {
        // Directory fsync is best-effort across filesystems.
      }
    } catch (err) {
      if (fd !== null) {
        try {
          fs.closeSync(fd);
        } catch {
          // Ignore close error during cleanup.
        }
      }
      if (ownsTemp) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {
          // Preserve the original write error.
        }
      }
      if (err instanceof CliError) {
        throw err;
      }
      const reason = err instanceof Error ? err.message : String(err);
      throw new CliError(2, `Atomic write failed for ${targetPath}: ${reason}`);
    }
  }
}

/**
 * Deterministic synthesizer and verifier for the Passive Compressed Dataset Map
 * embedded inside an agents hub file (`<!-- BEGIN DATASET MAP -->` ...
 * `<!-- END DATASET MAP -->`), enforcing 1:1 parity with `INDEX.csv` and the
 * `24,000`-byte hub ceiling.
 */
export class DatasetMapManager {
  /**
   * Parses and validates `<rootDir>/INDEX.csv` and returns its sorted dataset
   * relative paths.
   * @param {string} rootDir
   * @returns {{rootDir: string, indexPath: string, paths: string[]}}
   */
  static parseIndexPaths(rootDir) {
    const resolvedRoot = assertRealDirectory(rootDir, 'Dataset root');
    const indexPath = assertContainedNoSymlink(
      resolvedRoot,
      path.join(resolvedRoot, 'INDEX.csv'),
      'Dataset INDEX.csv',
    );
    assertRealFile(indexPath, 'Dataset INDEX.csv');
    assertNoWorldWrite(indexPath, 'Dataset INDEX.csv');

    let buf;
    try {
      buf = fs.readFileSync(indexPath);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      throw new CliError(2, `Unable to read INDEX.csv (${indexPath}): ${reason}`);
    }
    const csvViolations = CatalogManager.validateCsvBuffer(buf);
    if (csvViolations.length > 0) {
      throw new CliError(1, `Invalid INDEX.csv (${indexPath}):`, csvViolations);
    }

    const text = UTF8_DECODER.decode(buf);
    const records = text.slice(0, -2).split('\r\n');
    const paths = [];
    const seen = new Set();
    const violations = [];

    for (let idx = 1; idx < records.length; idx += 1) {
      const fields = CatalogManager.parseCsvRecord(records[idx]);
      if (fields === null || fields.length !== CATALOG_HEADER.length) {
        violations.push(`INDEX.csv row ${idx + 1} is malformed.`);
        continue;
      }
      const relPath = fields[2];
      if (
        !relPath ||
        relPath.startsWith('/') ||
        relPath.includes('..') ||
        !relPath.includes('/') ||
        !relPath.endsWith('.md')
      ) {
        violations.push(`INDEX.csv row ${idx + 1} has invalid dataset path "${relPath}".`);
        continue;
      }
      if (seen.has(relPath)) {
        violations.push(`INDEX.csv contains duplicate dataset path "${relPath}".`);
        continue;
      }
      seen.add(relPath);
      paths.push(relPath);
    }
    if (violations.length > 0) {
      throw new CliError(1, `Invalid dataset paths in ${indexPath}:`, violations);
    }
    paths.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    return {rootDir: resolvedRoot, indexPath, paths};
  }

  /**
   * Renders the deterministic delimited Passive Compressed Dataset Map block
   * in compact directory-grouped format (`|<dir>:{<file1>,<file2>}`).
   * @param {string[]} paths
   * @returns {{block: string, dirCount: number, entryCount: number}}
   */
  static renderMapBlock(paths) {
    /** @type {Map<string, string[]>} */
    const groups = new Map();
    for (const relPath of paths) {
      const slash = relPath.lastIndexOf('/');
      const dir = relPath.slice(0, slash);
      const file = relPath.slice(slash + 1);
      let list = groups.get(dir);
      if (!list) {
        list = [];
        groups.set(dir, list);
      }
      list.push(file);
    }
    const dirs = [...groups.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const mapLines = dirs.map((dir) => {
      const files = groups.get(dir).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      return `|${dir}:{${files.join(',')}}`;
    });
    const blockLines =
      mapLines.length > 0
        ? [DATASET_MAP_BEGIN, '', '```text', ...mapLines, '```', '', DATASET_MAP_END]
        : [DATASET_MAP_BEGIN, '', '```text', '```', '', DATASET_MAP_END];
    return {
      block: blockLines.join('\n'),
      dirCount: dirs.length,
      entryCount: paths.length,
    };
  }

  /**
   * Extracts dataset paths encoded inside an existing map block for drift reporting.
   * @param {string} blockText
   * @returns {Set<string>}
   */
  static extractPathsFromMapBlock(blockText) {
    const found = new Set();
    for (const line of blockText.split('\n')) {
      const match = /^\|([^:]+):\{([^}]*)\}$/.exec(line);
      if (!match) continue;
      const dir = match[1];
      const filesRaw = match[2].trim();
      if (!filesRaw) continue;
      for (const file of filesRaw.split(',')) {
        if (file.length > 0) {
          found.add(`${dir}/${file}`);
        }
      }
    }
    return found;
  }

  /**
   * Reads and validates an agents file as UTF-8 LF text without BOM/NUL/CR.
   * @param {string} filePath
   * @returns {{resolvedPath: string, buf: Buffer, text: string, lines: string[], stat: fs.BigIntStats}}
   */
  static readAgentsFile(filePath) {
    const resolvedPath = assertRealFile(filePath, 'Agents file');
    const stat = fs.lstatSync(resolvedPath, {bigint: true});
    let buf;
    try {
      buf = fs.readFileSync(resolvedPath);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      throw new CliError(2, `Unable to read agents file (${resolvedPath}): ${reason}`);
    }
    if (buf.length === 0) {
      throw new CliError(1, `Agents file is empty: ${resolvedPath}`);
    }
    if (buf.length > MAX_FILE_BYTES) {
      throw new CliError(1, `Agents file exceeds ${MAX_FILE_BYTES} bytes: ${resolvedPath}`);
    }
    if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
      throw new CliError(1, `Agents file must not contain a UTF-8 BOM: ${resolvedPath}`);
    }
    if (buf.includes(0x00)) {
      throw new CliError(1, `Agents file must not contain NUL bytes: ${resolvedPath}`);
    }
    let text;
    try {
      text = UTF8_DECODER.decode(buf);
    } catch {
      throw new CliError(1, `Agents file is not valid UTF-8: ${resolvedPath}`);
    }
    if (text.includes('\r')) {
      throw new CliError(1, `Agents file must use LF line endings only: ${resolvedPath}`);
    }
    const normalized = text.endsWith('\n') ? text.slice(0, -1) : text;
    const lines = normalized.length === 0 ? [] : normalized.split('\n');
    return {resolvedPath, buf, text, lines, stat};
  }

  /**
   * Locates the unique delimited dataset map marker pair inside `lines`.
   * @param {string[]} lines
   * @returns {{beginIndex: number, endIndex: number, error: string | null}}
   */
  static locateMapBlock(lines) {
    const beginIndices = [];
    const endIndices = [];
    for (let i = 0; i < lines.length; i += 1) {
      if (lines[i] === DATASET_MAP_BEGIN) {
        beginIndices.push(i);
      } else if (lines[i] === DATASET_MAP_END) {
        endIndices.push(i);
      }
    }
    if (beginIndices.length === 0 || endIndices.length === 0) {
      return {
        beginIndex: -1,
        endIndex: -1,
        error: `Missing required map delimiters "${DATASET_MAP_BEGIN}" and "${DATASET_MAP_END}".`,
      };
    }
    if (beginIndices.length > 1 || endIndices.length > 1) {
      return {
        beginIndex: -1,
        endIndex: -1,
        error: `Duplicate dataset map delimiters found (begin: ${beginIndices.length}, end: ${endIndices.length}).`,
      };
    }
    if (beginIndices[0] >= endIndices[0]) {
      return {
        beginIndex: -1,
        endIndex: -1,
        error: `Dataset map delimiter "${DATASET_MAP_BEGIN}" must precede "${DATASET_MAP_END}".`,
      };
    }
    return {beginIndex: beginIndices[0], endIndex: endIndices[0], error: null};
  }

  /**
   * Synthesizes and atomically writes the Passive Compressed Dataset Map into
   * `agentsFile` while enforcing the 24,000-byte ceiling.
   * @param {string} agentsFile
   * @param {string} rootDir
   * @returns {{agentsPath: string, entryCount: number, dirCount: number, bytes: number}}
   */
  writeMap(agentsFile, rootDir) {
    const fileData = DatasetMapManager.readAgentsFile(agentsFile);
    assertNoWorldWrite(path.dirname(fileData.resolvedPath), 'Agents file directory');
    assertNoWorldWrite(fileData.resolvedPath, 'Agents file');

    const indexData = DatasetMapManager.parseIndexPaths(rootDir);
    const rendered = DatasetMapManager.renderMapBlock(indexData.paths);
    const located = DatasetMapManager.locateMapBlock(fileData.lines);
    if (located.error !== null) {
      throw new CliError(1, `Cannot write dataset map into ${fileData.resolvedPath}:`, [located.error]);
    }

    const updatedLines = [
      ...fileData.lines.slice(0, located.beginIndex),
      ...rendered.block.split('\n'),
      ...fileData.lines.slice(located.endIndex + 1),
    ];
    const payload = Buffer.from(`${updatedLines.join('\n')}\n`, 'utf8');
    if (payload.length > MAX_AGENTS_MAP_FILE_BYTES) {
      throw new CliError(
        1,
        `Updated agents file exceeds maximum size of ${MAX_AGENTS_MAP_FILE_BYTES} bytes (${payload.length} bytes): ${fileData.resolvedPath}`,
      );
    }

    const existingMode = Number(fileData.stat.mode & 0o777n);
    new CatalogManager().atomicWriteFile(
      path.dirname(fileData.resolvedPath),
      fileData.resolvedPath,
      payload,
      existingMode,
      fileData.stat,
    );
    return {
      agentsPath: fileData.resolvedPath,
      entryCount: rendered.entryCount,
      dirCount: rendered.dirCount,
      bytes: payload.length,
    };
  }

  /**
   * Expands single-level brace expressions such as `dir/{a,b}.md` or `{a,b}.md`.
   * @param {string} expr
   * @returns {string[] | null}
   */
  static expandBracePath(expr) {
    const match = /^([^{}]*)\{([^{}]+)\}([^{}]*)$/.exec(expr);
    if (!match) return null;
    const prefix = match[1];
    const items = match[2].split(',').map((s) => s.trim()).filter(Boolean);
    const suffix = match[3];
    if (items.length === 0) return [];
    return items.map((item) => `${prefix}${item}${suffix}`);
  }

  /**
   * Validates every dataset path cited inside `## ... Dispatch` GFM tables
   * against `<dataset-root>/INDEX.csv` fail-closed.
   * @param {string[]} lines
   * @param {string[]} indexPaths
   * @param {string[]} violations
   */
  static validateDispatchPaths(lines, indexPaths, violations) {
    const expectedSet = new Set(indexPaths);
    const nativeMeta = new Set([
      'AGENTS.md', 'README.md', 'CHANGELOG.md', 'CONTRIBUTING.md',
      'SECURITY.md', 'SKILL.md', 'LICENSE.md', 'PLAN.md', 'INDEX.csv',
    ]);
    const externalPrefixes = [
      '<agents-root>/', '$HOME/', '$AGENTS_ROOT/', 'doc-creator/',
      'doc-specs/', 'doc-host-local/',
    ];

    let inFence = false;
    let fenceChar = '';
    let fenceLen = 0;
    let inDispatch = false;
    let dispatchLevel = 0;

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const lineNo = i + 1;

      const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
      if (inFence) {
        if (
          fenceMatch &&
          fenceMatch[1][0] === fenceChar &&
          fenceMatch[1].length >= fenceLen &&
          !fenceMatch[2].trim()
        ) {
          inFence = false;
          fenceChar = '';
          fenceLen = 0;
        }
        continue;
      }
      if (fenceMatch && (fenceMatch[1][0] === '~' || !fenceMatch[2].includes('`'))) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
        fenceLen = fenceMatch[1].length;
        continue;
      }

      const heading = /^(#{1,6})\s+(.+)$/.exec(line);
      if (heading) {
        const level = heading[1].length;
        const title = heading[2].trim();
        if ((level === 2 || level === 3) && /\bdispatch\b/i.test(title)) {
          inDispatch = true;
          dispatchLevel = level;
        } else if (inDispatch && level <= dispatchLevel) {
          inDispatch = false;
        }
        continue;
      }

      if (!inDispatch) continue;
      const trimmed = line.trim();
      if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) continue;

      const cells = trimmed.slice(1, -1).split('|').map((c) => c.trim());
      if (cells.length < 2) continue;
      if (cells.every((c) => /^:?-{3,}:?$/.test(c))) continue;
      if (/^task$/i.test(cells[0])) continue;

      let lastDir = '';
      let lastTemplatePrefix = '';
      /** @type {string[]} */
      const rowConcreteDirs = [];

      for (const cell of cells.slice(1)) {
        const codeRe = /`([^`]+)`/g;
        let m;
        while ((m = codeRe.exec(cell)) !== null) {
          let token = m[1].trim();
          if (!token || /\s/.test(token) || token.startsWith('--') || token.includes('@')) {
            continue;
          }
          if (externalPrefixes.some((p) => token.startsWith(p))) {
            continue;
          }
          if (token.startsWith('doc-operations/')) {
            token = token.slice('doc-operations/'.length);
          }
          if (token.includes('../')) {
            violations.push(`Dispatch table line ${lineNo}: path traversal "${token}" is prohibited.`);
            continue;
          }
          if (token.includes('<') && token.includes('>')) {
            const placeholderIdx = token.indexOf('<');
            const staticPrefix = token.slice(0, placeholderIdx);
            if (staticPrefix.endsWith('/')) {
              const hasMatch = indexPaths.some((p) => p.startsWith(staticPrefix));
              if (!hasMatch) {
                violations.push(
                  `Dispatch table line ${lineNo}: template prefix "${token}" matches zero paths in INDEX.csv.`,
                );
              }
              lastTemplatePrefix = staticPrefix;
              lastDir = '';
            }
            continue;
          }
          if (token.endsWith('/')) {
            const dir = token.slice(0, -1);
            if (!dir || dir.includes('/..')) continue;
            const hasMatch = indexPaths.some((p) => p.startsWith(`${dir}/`));
            if (!hasMatch) {
              violations.push(
                `Dispatch table line ${lineNo}: directory "${token}" matches zero paths in INDEX.csv.`,
              );
            }
            lastDir = dir;
            rowConcreteDirs.push(dir);
            continue;
          }

          const expanded = DatasetMapManager.expandBracePath(token);
          if (expanded !== null) {
            if (expanded.length === 0) {
              violations.push(`Dispatch table line ${lineNo}: empty brace expression "${token}".`);
              continue;
            }
            for (const item of expanded) {
              if (!item.endsWith('.md')) continue;
              let resolved = item;
              if (!item.includes('/')) {
                if (!lastDir) {
                  violations.push(
                    `Dispatch table line ${lineNo}: relative brace target "${item}" has no preceding directory.`,
                  );
                  continue;
                }
                resolved = `${lastDir}/${item}`;
              }
              if (!expectedSet.has(resolved)) {
                violations.push(
                  `Dispatch table line ${lineNo}: path "${resolved}" not found in INDEX.csv.`,
                );
              } else {
                const slash = resolved.lastIndexOf('/');
                if (slash > 0) {
                  lastDir = resolved.slice(0, slash);
                  lastTemplatePrefix = '';
                }
              }
            }
            continue;
          }

          if (token.endsWith('.md')) {
            if (nativeMeta.has(token)) continue;
            if (token.includes('/')) {
              if (!expectedSet.has(token)) {
                violations.push(
                  `Dispatch table line ${lineNo}: path "${token}" not found in INDEX.csv.`,
                );
              } else {
                lastDir = token.slice(0, token.lastIndexOf('/'));
                lastTemplatePrefix = '';
              }
            } else if (lastTemplatePrefix) {
              const suffix = `/${token}`;
              const matched = indexPaths.some(
                (p) =>
                  (p.startsWith(lastTemplatePrefix) && p.endsWith(suffix)) ||
                  rowConcreteDirs.some((d) => p === `${d}/${token}`),
              );
              if (!matched) {
                violations.push(
                  `Dispatch table line ${lineNo}: template target "${token}" matches zero paths under "${lastTemplatePrefix}" in INDEX.csv.`,
                );
              }
            } else if (lastDir) {
              const resolved = `${lastDir}/${token}`;
              if (!expectedSet.has(resolved)) {
                violations.push(
                  `Dispatch table line ${lineNo}: path "${resolved}" not found in INDEX.csv.`,
                );
              }
            } else {
              violations.push(
                `Dispatch table line ${lineNo}: bare Markdown filename "${token}" has no dataset directory prefix.`,
              );
            }
          }
        }
      }
    }
  }

  /**
   * Verifies that `agentsFile` is within the 24,000-byte ceiling, that its
   * Passive Compressed Dataset Map matches `<rootDir>/INDEX.csv` 1:1, and that
   * any Hub Composition Dispatch table cites strictly valid `INDEX.csv` paths.
   * @param {string} agentsFile
   * @param {string} rootDir
   * @returns {{agentsPath: string, entryCount: number, dirCount: number, bytes: number}}
   */
  checkMap(agentsFile, rootDir) {
    const fileData = DatasetMapManager.readAgentsFile(agentsFile);
    const indexData = DatasetMapManager.parseIndexPaths(rootDir);
    const rendered = DatasetMapManager.renderMapBlock(indexData.paths);
    const violations = [];

    if (fileData.buf.length > MAX_AGENTS_MAP_FILE_BYTES) {
      violations.push(
        `Agents file exceeds maximum size of ${MAX_AGENTS_MAP_FILE_BYTES} bytes (${fileData.buf.length} bytes).`,
      );
    }

    const located = DatasetMapManager.locateMapBlock(fileData.lines);
    if (located.error !== null) {
      violations.push(located.error);
    } else {
      const actualBlock = fileData.lines
        .slice(located.beginIndex, located.endIndex + 1)
        .join('\n');
      if (actualBlock !== rendered.block) {
        const expectedSet = new Set(indexData.paths);
        const actualSet = DatasetMapManager.extractPathsFromMapBlock(actualBlock);
        const missing = indexData.paths.filter((p) => !actualSet.has(p));
        const extra = [...actualSet].filter((p) => !expectedSet.has(p)).sort();
        if (missing.length > 0) {
          violations.push(`Dataset map is missing ${missing.length} INDEX.csv path(s): ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ', ...' : ''}.`);
        }
        if (extra.length > 0) {
          violations.push(`Dataset map has ${extra.length} stale path(s) absent from INDEX.csv: ${extra.slice(0, 5).join(', ')}${extra.length > 5 ? ', ...' : ''}.`);
        }
        violations.push(
          `Dataset map block does not match canonical INDEX.csv output (${rendered.entryCount} document(s)). Run --write-map ${fileData.resolvedPath} --root ${indexData.rootDir}.`,
        );
      }
    }

    DatasetMapManager.validateDispatchPaths(fileData.lines, indexData.paths, violations);

    if (violations.length > 0) {
      throw new CliError(
        1,
        `Dataset map verification failed for ${fileData.resolvedPath}:`,
        violations,
      );
    }
    return {
      agentsPath: fileData.resolvedPath,
      entryCount: rendered.entryCount,
      dirCount: rendered.dirCount,
      bytes: fileData.buf.length,
    };
  }

  /**
   * Validates structural, encoding, heading-hierarchy, duplicate-heading,
   * raw-HTML, fence-closure, keyed-item syntax, section key uniqueness,
   * zero-implicit-authority, and mapped-hub size-ceiling rules for native
   * `AGENTS.md` files under `AGENTS-MD@core` and `agents-md-standard`.
   * @param {string} agentsFile
   * @returns {{agentsPath: string, lines: number, bytes: number, violations: string[]}}
   */
  checkAgents(agentsFile) {
    const fileData = DatasetMapManager.readAgentsFile(agentsFile);
    const violations = [];
    const docValidator = new DocumentValidator();
    const isMappedHub =
      fileData.lines.includes(DATASET_MAP_BEGIN) || fileData.lines.includes(DATASET_MAP_END);

    if (isMappedHub && fileData.buf.length > MAX_AGENTS_MAP_FILE_BYTES) {
      violations.push(
        `Mapped agents hub exceeds maximum size of ${MAX_AGENTS_MAP_FILE_BYTES} bytes (${fileData.buf.length} bytes).`,
      );
    }
    if (!fileData.text.endsWith('\n') || fileData.text.endsWith('\n\n')) {
      violations.push('Agents file must end with exactly one trailing LF.');
    }
    if (fileData.lines[0] === '---') {
      violations.push(
        'Native AGENTS.md must not begin with YAML frontmatter; begin on line 1 with a GFM H1.',
      );
    }

    let inFence = false;
    let fenceChar = '';
    let fenceLen = 0;
    let fenceOpenLine = -1;
    let h1Count = 0;
    let prevHeadingLevel = 0;
    let currentSectionTitle = '(root)';
    let currentSectionKeys = new Set();
    let lastHeadingLine = -1;
    let sectionHasContent = true;
    /** @type {Map<number, Set<string>>} */
    const siblingHeadings = new Map();

    for (let i = 0; i < fileData.lines.length; i += 1) {
      const line = fileData.lines[i];
      const lineNo = i + 1;

      if (/\t/.test(line)) {
        violations.push(`Line ${lineNo}: literal tab characters are prohibited.`);
      }

      const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
      if (inFence) {
        if (
          fenceMatch &&
          fenceMatch[1][0] === fenceChar &&
          fenceMatch[1].length >= fenceLen &&
          !fenceMatch[2].trim()
        ) {
          if (/[ \t]+$/.test(line)) {
            violations.push(`Line ${lineNo}: trailing whitespace on closing fence line is prohibited.`);
          }
          inFence = false;
          fenceChar = '';
          fenceLen = 0;
          fenceOpenLine = -1;
        }
        sectionHasContent = true;
        continue;
      }

      if (fenceMatch && (fenceMatch[1][0] === '~' || !fenceMatch[2].includes('`'))) {
        if (/[ \t]+$/.test(line)) {
          violations.push(`Line ${lineNo}: trailing whitespace on fence line is prohibited.`);
        }
        inFence = true;
        fenceChar = fenceMatch[1][0];
        fenceLen = fenceMatch[1].length;
        fenceOpenLine = lineNo;
        sectionHasContent = true;
        continue;
      }

      if (/[ \t]+$/.test(line)) {
        violations.push(`Line ${lineNo}: trailing whitespace outside code blocks is prohibited.`);
      }

      if (line.trim().length === 0) {
        continue;
      }

      const strippedCode = docValidator.stripInlineCodeSpans(line);
      const isDatasetMapMarker = line === DATASET_MAP_BEGIN || line === DATASET_MAP_END;
      if (
        !isDatasetMapMarker &&
        /<(?:!--|!\[CDATA\[|![A-Z]|[?]|\/?[A-Za-z][\w-]*(?=[\s/>]))/.test(strippedCode)
      ) {
        violations.push(`Line ${lineNo}: raw HTML is prohibited.`);
      }

      const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line);
      if (headingMatch) {
        if (!sectionHasContent && lastHeadingLine !== -1) {
          violations.push(
            `Line ${lastHeadingLine}: heading "${currentSectionTitle}" has an empty section.`,
          );
        }
        const level = headingMatch[1].length;
        const headingTitle = headingMatch[2].replace(/(?:^| +)#+ *$/, '').trim();
        const headingKey = headingTitle.toLowerCase();
        if (level === 1) {
          h1Count += 1;
          if (lineNo !== 1) {
            violations.push(`Line ${lineNo}: native AGENTS.md H1 must appear on line 1.`);
          }
        } else if (prevHeadingLevel > 0 && level > prevHeadingLevel + 1) {
          violations.push(
            `Line ${lineNo}: skipped heading level from H${prevHeadingLevel} to H${level}.`,
          );
        }
        for (let deeper = level + 1; deeper <= 6; deeper += 1) {
          siblingHeadings.delete(deeper);
        }
        let siblings = siblingHeadings.get(level);
        if (!siblings) {
          siblings = new Set();
          siblingHeadings.set(level, siblings);
        }
        if (siblings.has(headingKey)) {
          violations.push(`Line ${lineNo}: duplicate sibling heading "${headingTitle}".`);
        }
        siblings.add(headingKey);

        prevHeadingLevel = level;
        currentSectionTitle = headingTitle;
        currentSectionKeys = new Set();
        lastHeadingLine = lineNo;
        sectionHasContent = false;
        continue;
      }

      sectionHasContent = true;

      const badBulletMatch = /^(\s*)([*+])\s+(.*)$/.exec(line);
      if (badBulletMatch) {
        violations.push(
          `Line ${lineNo}: unordered list marker "${badBulletMatch[2]}" is prohibited; use "- **Key:** Value" syntax.`,
        );
        continue;
      }

      const unorderedMatch = /^(\s*)-\s+(.*)$/.exec(line);
      if (unorderedMatch) {
        const body = unorderedMatch[2];
        const keyed = /^\*\*([^*]+):\*\*\s+(.+)$/.exec(body);
        if (!keyed) {
          violations.push(
            `Line ${lineNo}: unordered rule item must use "- **Key:** Value" syntax.`,
          );
        } else {
          const key = keyed[1].trim();
          if (currentSectionKeys.has(key)) {
            violations.push(
              `Line ${lineNo}: duplicate key "${key}" inside section "${currentSectionTitle}".`,
            );
          }
          currentSectionKeys.add(key);
        }
        continue;
      }

      const orderedMatch = /^(\s*)\d+\.\s+(.*)$/.exec(line);
      if (orderedMatch) {
        const body = orderedMatch[2].trim();
        if (body.length === 0) {
          violations.push(`Line ${lineNo}: ordered workflow step must have a nonempty action.`);
        } else if (/^\*\*[^*]+\*\*:/.test(body)) {
          violations.push(
            `Line ${lineNo}: keyed ordered step must place the colon inside bold markers (**Key:** Value).`,
          );
        }
      }
    }

    if (inFence) {
      violations.push(`Unclosed fenced code block opened at line ${fenceOpenLine}.`);
    }
    if (!sectionHasContent && lastHeadingLine !== -1) {
      violations.push(
        `Line ${lastHeadingLine}: heading "${currentSectionTitle}" has an empty section.`,
      );
    }
    if (h1Count !== 1) {
      violations.push(`Expected exactly 1 H1 heading, found ${h1Count}.`);
    }
    if (!/zero implicit|grants no implicit|confers no implicit/i.test(fileData.text)) {
      violations.push('Missing explicit zero-implicit-authority boundary declaration.');
    }

    return {
      agentsPath: fileData.resolvedPath,
      lines: fileData.lines.length,
      bytes: fileData.buf.length,
      violations,
    };
  }
}

/** Selects live structured blocks, ignoring examples nested inside other fences. */
function modeDecisions(blob, filename, workspace, destination) {
  const text = UTF8_DECODER.decode(blob);
  const recordName =
    /(?:^|[-_])(?:decision[-_](?:log|register|registry)|(?:deviation[-_])?waiver[-_]request|phase(?:[-_][\w-]+)?[-_]report)(?:[-_][\w-]+)?\.md$/i;
  const recordHeading =
    /^#{1,6} .*\b(?:decision (?:log|register|registry)|(?:deviation(?: and |\/|-)?)?waiver(?: request)?|phase(?: \d+)? report)\b/i;
  const recordSpecId =
    /^\*\*Specification ID:\*\* `(?:DECISION-(?:LOG|REGISTER|REGISTRY)|DEVIATION-WAIVER-REQUEST|PHASE-REPORT)@[a-z][a-z0-9-]*`\.$/;
  let isRecord = recordName.test(path.basename(filename));
  const blocks = [];
  let fence = '';
  let start = -1;
  const lines = text.split('\n');
  for (const [index, line] of lines.entries()) {
    if (!fence && (recordHeading.test(line) || recordSpecId.test(line))) isRecord = true;
    const match = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (!match) continue;
    if (!fence) {
      fence = match[1];
      if (line === '```doc-creator-exception') start = index + 1;
    } else if (match[1][0] === fence[0] && match[1].length >= fence.length && !match[2].trim()) {
      if (start !== -1) blocks.push(StrictYamlParser.parse(lines.slice(start, index).join('\n')));
      start = -1;
      fence = '';
    }
  }
  if (!isRecord) return [];
  if (start !== -1) throw new CliError(2, 'Unclosed exception block.');
  return blocks.filter((item) => isPlainObject(item) && typeof item.destination === 'string' &&
    item.destination !== '' && path.resolve(workspace, item.destination) === destination);
}

/** Verifies a unique, current mode decision in the owning workspace's committed records. */
function verifyModeException(loaded, record, destination) {
  const workspace = loaded.workspaceRoot;
  if (!workspace || !record) throw new CliError(2, 'Mode 0640 requires --workspace and --exception.');
  const file = assertContainedNoSymlink(workspace, path.resolve(workspace, record), 'Exception record');
  assertRealFile(file, 'Exception record');
  if (path.extname(file) !== '.md' || fs.statSync(file).size > MAX_FILE_BYTES) {
    throw new CliError(2, 'Expected a Markdown decision log, registry, waiver request, or phase report within the size limit.');
  }
  const runGit = (args, cwd) => {
    const result = spawnSync('git', args, {
      cwd, timeout: 5000, maxBuffer: MAX_FILE_BYTES, stdio: ['ignore', 'pipe', 'pipe'],
      env: {PATH: process.env.PATH, GIT_NO_REPLACE_OBJECTS: '1', GIT_NO_LAZY_FETCH: '1'},
    });
    if (result.error || result.status !== 0) throw new CliError(2, 'Unable to verify the committed exception record.');
    return result.stdout;
  };
  const gitTopLevel = runGit(['rev-parse', '--show-toplevel'], workspace).toString().trimEnd();
  assertRealDirectory(gitTopLevel, 'Git repository root');
  assertContainedNoSymlink(gitTopLevel, workspace, 'Workspace', true);
  const git = (args) => runGit(args, gitTopLevel);
  const gitRelative = path.relative(gitTopLevel, file).split(path.sep).join('/');
  const head = git(['rev-parse', '--verify', 'HEAD']).toString().trimEnd();
  const committed = git(['cat-file', 'blob', `${head}:${gitRelative}`]);
  if (!committed.equals(fs.readFileSync(file)) || !committed.equals(git(['cat-file', 'blob', `:${gitRelative}`]))) {
    throw new CliError(2, 'Exception evidence differs from the committed record.');
  }
  const matches = modeDecisions(committed, gitRelative, workspace, destination);
  if (matches.length !== 1) throw new CliError(2, 'Expected one decision for this exact destination.');
  const records = git(['grep', '--no-textconv', '--threads=1', '-lz', '-e', '^```doc-creator-exception$', head, '--', '*.md']);
  for (const ref of UTF8_DECODER.decode(records).split('\0')) {
    if (!ref || ref === `${head}:${gitRelative}`) continue;
    if (modeDecisions(git(['cat-file', 'blob', ref]), ref.slice(head.length + 1), workspace, destination).length) {
      throw new CliError(2, 'Multiple committed records decide this destination.');
    }
  }
  const decision = matches[0];
  const {approved_on: issued, expires_on: expires} = decision;
  const validDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  const today = new Date().toISOString().slice(0, 10);
  if (Object.keys(decision).length !== 9 || decision.status !== 'approved' || decision.criterion !== 'CPS-003' ||
      decision.approver !== loaded.authorityRole || decision.mode !== '0640' ||
      typeof decision.rationale !== 'string' || !decision.rationale.trim() ||
      typeof decision.controls !== 'string' || !decision.controls.trim() ||
      !validDate(issued) || !validDate(expires) || issued > today || expires <= today) {
    throw new CliError(2, 'The decision lacks current, applicable authority approval.');
  }
  const limit = new Date(issued);
  const day = limit.getUTCDate();
  limit.setUTCDate(1);
  limit.setUTCMonth(limit.getUTCMonth() + loaded.baseReviewCycleMonths);
  const last = new Date(limit);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  limit.setUTCDate(Math.min(day, last.getUTCDate()));
  if (!Number.isFinite(limit.getTime()) || Date.parse(expires) > limit.getTime()) {
    throw new CliError(2, 'Exception validity exceeds the configured base review period.');
  }
}

/** Reads at most one document and verifies UTF-8 before any destination mutation. */
function readDocumentInput() {
  const buffer = Buffer.alloc(MAX_FILE_BYTES + 1);
  let length = 0;
  while (length < buffer.length) {
    const count = fs.readSync(0, buffer, length, buffer.length - length, null);
    if (!count) break;
    length += count;
  }
  if (length > MAX_FILE_BYTES) throw new CliError(1, 'Document input exceeds the size limit.');
  const payload = buffer.subarray(0, length);
  try {
    UTF8_DECODER.decode(payload);
  } catch {
    throw new CliError(1, 'Document input must be valid UTF-8.');
  }
  return payload;
}

/**
 * Writes a document atomically inside `root`, pinning directories via Linux
 * `/proc/self/fd` when available or falling back to portable segment-by-segment
 * non-symlink directory traversal and atomic publish on non-Linux systems.
 * @param {ReturnType<CliRunner['parseArgs']>} parsed
 * @param {ReturnType<ControlPanel['load']>} loaded
 * @param {{forcePortable?: boolean, inputBuffer?: Buffer}} [options]
 */
export function writeDocument(parsed, loaded, options = {}) {
  const root = assertRealDirectory(parsed.rootDir || loaded.workspaceRoot, 'Document root');
  assertNoSymlinkPath(root, 'Document root');
  const target = path.resolve(root, parsed.files[0]);
  const relative = path.relative(root, target);
  if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
    throw new CliError(2, 'Document destination must be inside the authorized root.');
  }
  const existing = parsed.revise ? fs.lstatSync(assertContainedNoSymlink(root, target, 'Revision target'), {bigint: true}) : null;
  if (existing && !existing.isFile()) throw new CliError(2, 'Revision requires an existing regular file.');
  const payload = options.inputBuffer ?? readDocumentInput();
  const mode = parsed.fileMode || DEFAULT_OUTPUT_MODE;
  if (!OCTAL_MODE_RE.test(mode)) throw new CliError(2, '--mode must be 0600 or 0640.');
  if (mode === '0640') verifyModeException(loaded, parsed.exception, target);
  else if (parsed.exception !== null) throw new CliError(2, '--exception applies only to mode 0640.');

  const useProcSelfFd =
    options.forcePortable !== true &&
    process.platform === 'linux' &&
    fs.existsSync('/proc/self/fd');

  if (useProcSelfFd) {
    const flags = fs.constants.O_RDONLY | fs.constants.O_DIRECTORY | fs.constants.O_NOFOLLOW;
    const components = target.split(path.sep).filter(Boolean);
    const name = components.pop();
    let fd = fs.openSync(path.parse(root).root, flags);
    try {
      const rootDepth = root.split(path.sep).filter(Boolean).length;
      for (const [depth, part] of components.entries()) {
        const child = path.join('/proc/self/fd', String(fd), part);
        let next;
        try {
          next = fs.openSync(child, flags);
        } catch (err) {
          if (err.code !== 'ENOENT' || parsed.revise || depth < rootDepth) throw err;
          try {
            fs.mkdirSync(child, {mode: 0o700});
          } catch (createError) {
            if (createError.code !== 'EEXIST') throw createError;
          }
          next = fs.openSync(child, flags);
        }
        fs.closeSync(fd);
        fd = next;
      }
      const dir = path.join('/proc/self/fd', String(fd));
      const file = path.join(dir, name);
      new CatalogManager().atomicWriteFile(dir, file, payload, Number.parseInt(mode, 8), parsed.revise ? existing : 'create');
    } finally {
      fs.closeSync(fd);
    }
    return;
  }

  const relParts = relative.split(path.sep);
  relParts.pop();
  let cur = root;
  for (const part of relParts) {
    cur = path.join(cur, part);
    const st = lstatOrNull(cur);
    if (st === null) {
      if (parsed.revise) {
        throw new CliError(2, `Revision parent directory does not exist: ${cur}`);
      }
      fs.mkdirSync(cur, {mode: 0o700});
      const createdSt = lstatOrNull(cur);
      if (createdSt === null || createdSt.isSymbolicLink() || !createdSt.isDirectory()) {
        throw new CliError(2, `Failed to create real parent directory: ${cur}`);
      }
    } else if (st.isSymbolicLink()) {
      throw new CliError(2, `Document destination traverses a symlink at ${cur}`);
    } else if (!st.isDirectory()) {
      throw new CliError(2, `Document parent must be a directory: ${cur}`);
    }
  }
  const targetDir = assertContainedNoSymlink(root, path.dirname(target), 'Document parent', true);
  if (!parsed.revise) {
    const existingDest = lstatOrNull(target);
    if (existingDest !== null) {
      if (existingDest.isSymbolicLink()) {
        throw new CliError(2, `Document destination must not be a symlink: ${target}`);
      }
      throw new CliError(2, `Document destination already exists (use --revise to update): ${target}`);
    }
  }
  new CatalogManager().atomicWriteFile(
    targetDir,
    target,
    payload,
    Number.parseInt(mode, 8),
    parsed.revise ? existing : 'create',
  );
}

/** One invocation owns the policy, definition indexes and returned diagnostics. */
class CoherenceCheck {
  constructor() {
    this.options = new Map();
    this.forbidden = new Set();
    this.domains = null;
    this.threshold = 0.6;
    this.documents = [];
    this.ids = new Map();
    this.titles = new Map();
    this.summaries = new Map();
    this.series = new Map();
    this.diagnostics = [];
    this.sharedDomainSeries = [];
    this.overlaps = [];
  }

  /** Validate singleton options at the CLI boundary. */
  setOption(flag, value) {
    if (flag === '--forbid-relpath') {
      const parts = value.split('/');
      const name = parts.pop();
      if (parts.length < 1 || parts.length > 3 || !parts.every((part) => DIR_SEGMENT_RE.test(part)) ||
          !DOC_BASENAME_RE.test(name) || this.forbidden.has(value)) {
        throw new CliError(2, `Invalid or repeated ${flag}: ${value}`);
      }
      this.forbidden.add(value);
      return;
    }
    if (this.options.has(flag)) throw new CliError(2, `Duplicate ${flag}.`);
    if (flag === '--allowed-domains') {
      const domains = value.split(',');
      this.domains = new Set(domains);
      if (domains.length !== this.domains.size || !domains.every((domain) => DIR_SEGMENT_RE.test(domain))) {
        throw new CliError(2, 'Expected comma-separated unique domain names.');
      }
    } else if (flag === '--overlap-threshold') {
      const threshold = Number(value);
      if (!/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) ||
          !Number.isFinite(threshold) || threshold <= 0 || threshold > 1) {
        throw new CliError(2, 'Expected a finite decimal threshold in (0, 1].');
      }
      this.threshold = threshold;
    } else if (flag === '--format' && value !== 'text' && value !== 'json') {
      throw new CliError(2, 'Expected --format text or json.');
    }
    this.options.set(flag, value);
  }

  /** Resolve every segment before any inventory or map read. */
  static checkedPath(input, label) {
    if (input.split(path.sep).includes('..')) throw new CliError(2, `Traversal in ${label}.`);
    const resolved = assertNoSymlinkPath(input, label);
    for (let part = resolved; part !== path.dirname(part); part = path.dirname(part)) {
      assertNoWorldWrite(part, label);
    }
    return resolved;
  }

  /** Keep the first occurrence as a stable witness for every duplicate. */
  register(index, value, location, code) {
    const first = index.get(value);
    if (first) {
      this.diagnostics.push({code, locations: [first, location], value});
    } else {
      index.set(value, location);
    }
  }

  inspect(dataset, relative, doc) {
    const lines = doc.text.split('\n');
    const location = (line) => ({dataset, line, path: relative});
    const field = (name) => lines.findIndex((line) => line.startsWith(name + ':')) + 1;
    if (dataset === 'root') {
      const domain = relative.split('/')[0];
      if (this.domains && !this.domains.has(domain)) {
        this.diagnostics.push({code: 'disallowed-domain', locations: [location(1)], value: domain});
      }
      if (this.forbidden.has(relative)) {
        this.diagnostics.push({code: 'forbidden-path', locations: [location(1)], value: relative});
      }
    }
    const normalize = (value) => value.trim().toLowerCase().replace(/\s+/g, ' ');
    this.register(this.titles, normalize(doc.frontmatter.title), location(field('title')), 'duplicate-title');
    this.register(this.summaries, normalize(doc.summary), location(field('description')), 'duplicate-summary');

    const localIds = new Map();
    const start = lines.indexOf('---', 1) + 1;
    for (const {id, prefix, line, local} of DocumentValidator.definitions(lines, start)) {
      const here = location(line);
      this.register(local ? localIds : this.ids, id, here, 'duplicate-id');
      if (local) continue;
      const key = dataset + ':' + prefix;
      if (!this.series.has(key)) this.series.set(key, {owners: new Map(), ids: new Set(), disjoint: true});
      const series = this.series.get(key);
      if (series.ids.has(id)) series.disjoint = false;
      series.ids.add(id);
      if (!series.owners.has(relative)) series.owners.set(relative, here);
    }

    const topics = new Set(doc.frontmatter.topics);
    const excluded = Boolean(doc.frontmatter.not_for?.length);
    const here = location(field('topics'));
    for (const other of this.documents) {
      let common = 0;
      for (const topic of topics) if (other.topics.has(topic)) common += 1;
      const value = common / (topics.size + other.topics.size - common);
      if (value < this.threshold) continue;
      const locations = [other.location, here];
      if (excluded && other.excluded) {
        this.overlaps.push({code: 'bounded-overlap', locations, value});
      } else {
        this.diagnostics.push({code: 'unbounded-overlap', locations, value});
      }
    }
    this.documents.push({topics, excluded, location: here});
  }

  scan(dataset, root) {
    const manager = new CatalogManager(new DocumentValidator(),
      (relative, doc) => this.inspect(dataset, relative, doc));
    const {rows, violations} = manager.scanRoot(assertRealDirectory(root, 'Dataset root'));
    if (violations.length || !rows.length) {
      throw new CliError(2, `Invalid or empty ${dataset} dataset: ${root}`, violations);
    }
  }

  check(rootDir) {
    const root = CoherenceCheck.checkedPath(rootDir, 'Dataset root');
    this.scan('root', root);
    if (this.options.has('--peer-root')) {
      const peer = CoherenceCheck.checkedPath(this.options.get('--peer-root'), 'Peer root');
      if (root === peer || root.startsWith(peer + path.sep) || peer.startsWith(root + path.sep)) {
        throw new CliError(2, 'Dataset and peer roots must be disjoint.');
      }
      this.scan('peer', peer);
    }
    for (const [key, {owners, disjoint}] of this.series) {
      if (owners.size < 2) continue;
      const value = key.split(':')[1];
      const locations = [...owners.values()];
      const domains = new Set([...owners.keys()].map((name) => name.split('/')[0]));
      if (domains.size > 1) {
        this.diagnostics.push({code: 'cross-domain-prefix', locations, value});
      } else if (disjoint) {
        this.sharedDomainSeries.push({code: 'shared-domain-series', locations, value});
      }
    }
    if (this.options.has('--hub')) {
      const hub = CoherenceCheck.checkedPath(this.options.get('--hub'), 'Hub file');
      try {
        new CatalogManager().checkIndex(root);
        new DatasetMapManager().checkMap(hub, root);
      } catch (err) {
        if (!(err instanceof CliError) || err.exitCode !== 1) throw err;
        for (const value of err.details.length ? err.details : [err.message]) {
          this.diagnostics.push({code: 'hub-mismatch', locations: [], value});
        }
      }
    }
    const sortRecords = (records) => records.sort((a, b) => {
      const left = JSON.stringify(a);
      const right = JSON.stringify(b);
      return left < right ? -1 : left > right ? 1 : 0;
    });
    return {
      diagnostics: sortRecords(this.diagnostics),
      documents: this.documents.length,
      overlaps: sortRecords(this.overlaps),
      sharedDomainSeries: sortRecords(this.sharedDomainSeries),
    };
  }
}

/**
 * CLI argument parser and command dispatcher.
 */
export class CliRunner {
  /**
   * @param {{
   *   stdout?: (chunk: string) => void,
   *   stderr?: (chunk: string) => void,
   *   validatorOptions?: {execPath?: string, envPath?: string, timeoutMs?: number},
   * }} [io]
   */
  constructor(io = {}) {
    this.stdout = io.stdout || ((chunk) => process.stdout.write(chunk));
    this.stderr = io.stderr || ((chunk) => process.stderr.write(chunk));
    this.validatorOptions = io.validatorOptions || {};
  }

  /**
   * Returns concise CLI help text.
   * @returns {string}
   */
  static helpText() {
    return [
      `doc-creator v${VERSION} — Layer-1 Document Generator CLI`,
      '',
      'Usage:',
      '  node doc-creator.node.mjs --help | -h',
      '  node doc-creator.node.mjs --version | -V',
      '  node doc-creator.node.mjs --check-config [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]',
      '  node doc-creator.node.mjs --resolve-specs [--config-dir <dir>] [--workspace <dir>] [--specs-root <dir>] [--specs-adapter <file>] [--specs-catalog <relpath>]',
      '  node doc-creator.node.mjs --find-spec [--id <spec-id>] [--family <family>] [--query <text>] [--limit <n>] [--config-dir <dir>] [--workspace <dir>] [--specs-root <dir>] [--specs-adapter <file>] [--specs-catalog <relpath>] [<query...>]',
      '    Query Tier-1 specification INDEX.csv and read only shortlisted .spec.md frontmatter without loading CATALOG.json.',
      '  node doc-creator.node.mjs --check-doc <file...> [--root <dir>] [--operational-root <dir>] [--dataset-mode] [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]',
      '    Enforces operational dataset rules (zero cross-references, foreign rule-ID prefix bans, ## Contents TOC above 10 KiB or 80 lines, 30 KiB ceiling)',
      '    automatically when --root contains an operational INDEX.csv (domain,title,path,summary) or when --dataset-mode is set.',
      '  node doc-creator.node.mjs --check-markdown <file...> [--profile <default|readme>] [--config-dir <dir>] [--workspace <dir>] [--markdownlint-config <path>]',
      '    Validate general or native Markdown files (byte hygiene, zero tabs, single LF, frontmatter whitespace, inline markdownlint directive scan, fail-closed markdownlint-cli2).',
      '  node doc-creator.node.mjs --write-doc <dest> [--root <dir>] [--config-dir <dir>] [--workspace <dir>] [--mode <0600|0640>] [--revise] [--exception <record>]',
      '    Read UTF-8 stdin. Relative destinations use --root or the explicit workspace. --revise selects an existing file.',
      '    For --mode 0640, supply a committed Markdown decision log, registry, waiver request, or phase report inside --workspace.',
      '    Use a doc-creator-exception fenced YAML block: criterion (CPS-003), status (approved), approver (base maintainer.role),',
      '    mode ("0640"), destination (workspace-relative or absolute), rationale, controls, approved_on and expires_on (UTC YYYY-MM-DD, exclusive expiry).',
      '  node doc-creator.node.mjs --check-index --root <dir>',
      '  node doc-creator.node.mjs --check-coherence --root <dir> [--peer-root <dir>] [--hub <agents-file>]',
      '    [--allowed-domains <csv>] [--forbid-relpath <relpath>]... [--overlap-threshold <number>] [--format text|json]',
      '    Check declared IDs, domain ownership, titles, opening summaries and topic boundaries (default threshold 0.60).',
      '    Domain and path restrictions apply only to the primary root. --hub checks the live index, map and dispatch.',
      '  node doc-creator.node.mjs --write-index --root <dir>',
      '  node doc-creator.node.mjs --check-agents <agents-file...>',
      '    Validate native AGENTS.md encoding, line-1 H1 without YAML frontmatter, heading hierarchy, duplicate sibling headings,',
      '    raw HTML bans, closed code fences, zero tabs, "- **Key:** Value" syntax, section key uniqueness, zero-implicit-authority clause, and 24,000-byte ceiling on mapped hubs.',
      '  node doc-creator.node.mjs --check-map <agents-file> --root <dataset-root>',
      '  node doc-creator.node.mjs --write-map <agents-file> --root <dataset-root>',
      '    Synthesize or verify the delimited Passive Compressed Dataset Map (<!-- BEGIN DATASET MAP --> ... <!-- END DATASET MAP -->)',
      '    against <dataset-root>/INDEX.csv and verify Hub Composition Dispatch paths fail-closed within the 24,000-byte hub ceiling.',
      '',
      'Exit codes:',
      '  0  Success',
      '  1  Validation violation',
      '  2  Usage error, symlink/filesystem/prerequisite failure, or unavailable configured validator',
      '',
    ].join('\n');
  }

  /**
   * Executes the CLI against `argv` (without `node` and script path) and
   * returns the deterministic exit code (`0`, `1`, or `2`).
   * @param {string[]} argv
   * @returns {number}
   */
  run(argv) {
    try {
      const parsed = this.parseArgs(argv);
      return this.dispatch(parsed);
    } catch (err) {
      if (err instanceof CliError) {
        this.stderr(`ERROR: ${err.message}\n`);
        for (const detail of err.details) {
          this.stderr(`  - ${detail}\n`);
        }
        return err.exitCode;
      }
      const message = err instanceof Error ? err.message : String(err);
      this.stderr(`ERROR: ${message}\n`);
      return 2;
    }
  }

  /**
   * Parses CLI flags and enforces mutually exclusive modes and required values.
   * @param {string[]} argv
   * @returns {{
   *   mode: string,
   *   revise: boolean,
   *   datasetMode: boolean,
   *   exception: string | null,
   *   fileMode: string | null,
   *   profile: string | null,
   *   specId: string | null,
   *   specFamily: string | null,
   *   specQuery: string | null,
   *   limit: number | null,
   *   configDir: string | null,
   *   workspaceDir: string | null,
   *   rootDir: string | null,
   *   operationalRootDir: string | null,
   *   markdownlintConfig: string | null,
   *   specsRoot: string | null,
   *   specsAdapter: string | null,
   *   specsCatalog: string | null,
   *   coherence: CoherenceCheck | null,
   *   files: string[],
   * }}
   */
  parseArgs(argv) {
    if (!Array.isArray(argv) || argv.length === 0) {
      throw new CliError(
        2,
        'No arguments provided. Use --help for usage.',
      );
    }

    let mode = null;
    let revise = false;
    let datasetMode = false;
    let exception = null;
    let fileMode = null;
    let profile = null;
    let specId = null;
    let specFamily = null;
    let specQuery = null;
    let limit = null;
    let configDir = null;
    let workspaceDir = null;
    let rootDir = null;
    let operationalRootDir = null;
    let markdownlintConfig = null;
    let specsRoot = null;
    let specsAdapter = null;
    let specsCatalog = null;
    let coherence = null;
    const files = [];
    let endOfOptions = false;

    const setMode = (nextMode) => {
      if (mode !== null) {
        throw new CliError(
          2,
          `Conflicting command modes: --${mode} and --${nextMode}.`,
        );
      }
      mode = nextMode;
    };

    const requireOptionValue = (flag, idx) => {
      if (idx + 1 >= argv.length) {
        throw new CliError(2, `Missing value for option ${flag}.`);
      }
      const val = argv[idx + 1];
      if (val.length === 0 || val.startsWith('-')) {
        throw new CliError(2, `Invalid value "${val}" for option ${flag}.`);
      }
      return val;
    };

    for (let i = 0; i < argv.length; i += 1) {
      const arg = argv[i];
      if (endOfOptions) {
        files.push(arg);
        continue;
      }
      if (arg === '--') {
        endOfOptions = true;
        continue;
      }

      switch (arg) {
        case '--help':
        case '-h':
          setMode('help');
          break;
        case '--version':
        case '-V':
          setMode('version');
          break;
        case '--check-config':
          setMode('check-config');
          break;
        case '--resolve-specs':
          setMode('resolve-specs');
          break;
        case '--find-spec':
          setMode('find-spec');
          break;
        case '--check-doc':
          setMode('check-doc');
          break;
        case '--check-markdown':
          setMode('check-markdown');
          break;
        case '--write-doc':
          setMode('write-doc');
          files.push(requireOptionValue(arg, i));
          i += 1;
          break;
        case '--revise':
          if (revise) throw new CliError(2, 'Duplicate --revise.');
          revise = true;
          break;
        case '--exception':
          if (exception !== null) throw new CliError(2, 'Duplicate --exception.');
          exception = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--mode':
          if (fileMode !== null) throw new CliError(2, 'Duplicate --mode.');
          fileMode = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--profile':
          if (profile !== null) throw new CliError(2, 'Duplicate --profile.');
          profile = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--id':
          if (specId !== null) throw new CliError(2, 'Duplicate --id.');
          specId = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--family':
          if (specFamily !== null) throw new CliError(2, 'Duplicate --family.');
          specFamily = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--query':
          if (specQuery !== null) throw new CliError(2, 'Duplicate --query.');
          specQuery = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--limit': {
          if (limit !== null) throw new CliError(2, 'Duplicate --limit.');
          const rawLimit = requireOptionValue(arg, i);
          if (!/^[1-9][0-9]*$/.test(rawLimit)) {
            throw new CliError(2, `Invalid --limit value "${rawLimit}": expected positive integer 1-${MAX_FIND_SPEC_LIMIT}.`);
          }
          const parsedLimit = Number.parseInt(rawLimit, 10);
          if (parsedLimit < 1 || parsedLimit > MAX_FIND_SPEC_LIMIT) {
            throw new CliError(2, `Out-of-range --limit value ${parsedLimit}: expected 1-${MAX_FIND_SPEC_LIMIT}.`);
          }
          limit = parsedLimit;
          i += 1;
          break;
        }
        case '--specs-root':
          if (specsRoot !== null) throw new CliError(2, 'Duplicate --specs-root.');
          specsRoot = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--specs-adapter':
          if (specsAdapter !== null) throw new CliError(2, 'Duplicate --specs-adapter.');
          specsAdapter = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--specs-catalog':
          if (specsCatalog !== null) throw new CliError(2, 'Duplicate --specs-catalog.');
          specsCatalog = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--check-index':
          setMode('check-index');
          break;
        case '--check-coherence':
          setMode('check-coherence');
          coherence ??= new CoherenceCheck();
          break;
        case '--peer-root':
        case '--hub':
        case '--allowed-domains':
        case '--forbid-relpath':
        case '--overlap-threshold':
        case '--format':
          coherence ??= new CoherenceCheck();
          coherence.setOption(arg, requireOptionValue(arg, i));
          i += 1;
          break;
        case '--write-index':
          setMode('write-index');
          break;
        case '--check-agents':
          setMode('check-agents');
          break;
        case '--check-map':
          setMode('check-map');
          break;
        case '--write-map':
          setMode('write-map');
          break;
        case '--dataset-mode':
          if (datasetMode) throw new CliError(2, 'Duplicate --dataset-mode.');
          datasetMode = true;
          break;
        case '--config-dir':
          if (configDir !== null) {
            throw new CliError(2, 'Option --config-dir may only be provided once.');
          }
          configDir = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--workspace':
          if (workspaceDir !== null) {
            throw new CliError(2, 'Option --workspace may only be provided once.');
          }
          workspaceDir = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--root':
          if (rootDir !== null) {
            throw new CliError(2, 'Option --root may only be provided once.');
          }
          rootDir = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--operational-root':
          if (operationalRootDir !== null) {
            throw new CliError(2, 'Option --operational-root may only be provided once.');
          }
          operationalRootDir = requireOptionValue(arg, i);
          i += 1;
          break;
        case '--markdownlint-config':
          if (markdownlintConfig !== null) {
            throw new CliError(
              2,
              'Option --markdownlint-config may only be provided once.',
            );
          }
          markdownlintConfig = requireOptionValue(arg, i);
          i += 1;
          break;
        default:
          if (arg.startsWith('-')) {
            throw new CliError(2, `Unknown option: ${arg}`);
          }
          files.push(arg);
          break;
      }
    }

    if (mode === null) {
      throw new CliError(2, 'No command mode specified. Use --help for usage.');
    }

    const parsed = {
      mode,
      revise,
      datasetMode,
      exception,
      fileMode,
      profile,
      specId,
      specFamily,
      specQuery,
      limit,
      configDir,
      workspaceDir,
      rootDir,
      operationalRootDir,
      markdownlintConfig,
      specsRoot,
      specsAdapter,
      specsCatalog,
      coherence,
      files,
    };
    this.validateModeOptions(parsed);
    return parsed;
  }

  /**
   * Rejects disallowed or missing option combinations per mode.
   * @param {ReturnType<CliRunner['parseArgs']>} parsed
   */
  validateModeOptions(parsed) {
    if (parsed.coherence && parsed.mode !== 'check-coherence') {
      throw new CliError(2, 'Coherence options require --check-coherence.');
    }
    if ((parsed.revise || parsed.exception !== null || parsed.fileMode !== null) && parsed.mode !== 'write-doc') {
      throw new CliError(2, '--mode, --revise, and --exception require --write-doc.');
    }
    if ((parsed.datasetMode || parsed.operationalRootDir !== null) && parsed.mode !== 'check-doc') {
      throw new CliError(2, '--dataset-mode and --operational-root require --check-doc.');
    }
    if (parsed.profile !== null && parsed.mode !== 'check-markdown') {
      throw new CliError(2, '--profile requires --check-markdown.');
    }
    if (parsed.profile !== null && !Object.hasOwn(MARKDOWN_PROFILES, parsed.profile)) {
      throw new CliError(
        2,
        `Invalid --profile "${parsed.profile}": expected one of ${Object.keys(MARKDOWN_PROFILES).join(', ')}.`,
      );
    }
    if ((parsed.specId !== null || parsed.specFamily !== null || parsed.specQuery !== null || parsed.limit !== null) &&
        parsed.mode !== 'find-spec') {
      throw new CliError(2, '--id, --family, --query, and --limit require --find-spec.');
    }
    if ((parsed.specsRoot !== null || parsed.specsAdapter !== null || parsed.specsCatalog !== null) &&
        parsed.mode !== 'resolve-specs' && parsed.mode !== 'find-spec') {
      throw new CliError(2, '--specs-root, --specs-adapter, and --specs-catalog require --resolve-specs or --find-spec.');
    }
    const rejectExtras = (allowed) => {
      if (!allowed.configDir && parsed.configDir !== null) {
        throw new CliError(2, `--config-dir is not valid with --${parsed.mode}.`);
      }
      if (!allowed.workspaceDir && parsed.workspaceDir !== null) {
        throw new CliError(2, `--workspace is not valid with --${parsed.mode}.`);
      }
      if (!allowed.rootDir && parsed.rootDir !== null) {
        throw new CliError(2, `--root is not valid with --${parsed.mode}.`);
      }
      if (!allowed.markdownlintConfig && parsed.markdownlintConfig !== null) {
        throw new CliError(
          2,
          `--markdownlint-config is not valid with --${parsed.mode}.`,
        );
      }
      if (!allowed.files && parsed.files.length > 0) {
        throw new CliError(
          2,
          `Unexpected positional arguments for --${parsed.mode}: ${parsed.files.join(', ')}`,
        );
      }
    };

    switch (parsed.mode) {
      case 'help':
      case 'version':
        rejectExtras({});
        break;
      case 'check-config':
        rejectExtras({configDir: true, workspaceDir: true, markdownlintConfig: true});
        break;
      case 'resolve-specs':
        rejectExtras({configDir: true, workspaceDir: true});
        break;
      case 'find-spec':
        rejectExtras({configDir: true, workspaceDir: true, files: true});
        if (
          parsed.specId === null &&
          parsed.specFamily === null &&
          parsed.specQuery === null &&
          parsed.files.length === 0
        ) {
          throw new CliError(
            2,
            '--find-spec requires --id <spec-id>, --family <family>, --query <text>, or positional query terms.',
          );
        }
        break;
      case 'write-doc':
        rejectExtras({configDir: true, workspaceDir: true, rootDir: true, files: true});
        if (parsed.files.length !== 1 || !(parsed.rootDir || parsed.workspaceDir)) {
          throw new CliError(2, '--write-doc requires one destination and --root or --workspace.');
        }
        break;
      case 'check-doc':
        rejectExtras({
          configDir: true,
          workspaceDir: true,
          rootDir: true,
          markdownlintConfig: true,
          files: true,
        });
        if (parsed.files.length === 0) {
          throw new CliError(2, '--check-doc requires at least one <file> argument.');
        }
        break;
      case 'check-markdown':
        rejectExtras({
          configDir: true,
          workspaceDir: true,
          markdownlintConfig: true,
          files: true,
        });
        if (parsed.files.length === 0) {
          throw new CliError(2, '--check-markdown requires at least one <file> argument.');
        }
        break;
      case 'check-coherence':
      case 'check-index':
      case 'write-index':
        rejectExtras({rootDir: true});
        if (parsed.rootDir === null) {
          throw new CliError(2, `--${parsed.mode} requires --root <dir>.`);
        }
        break;
      case 'check-agents':
        rejectExtras({files: true});
        if (parsed.files.length === 0) {
          throw new CliError(2, '--check-agents requires at least one <agents-file> argument.');
        }
        break;
      case 'check-map':
      case 'write-map':
        rejectExtras({rootDir: true, files: true});
        if (parsed.files.length !== 1 || parsed.rootDir === null) {
          throw new CliError(2, `--${parsed.mode} requires one <agents-file> and --root <dataset-root>.`);
        }
        break;
      default:
        throw new CliError(2, `Unsupported mode: ${parsed.mode}`);
    }
  }

  /**
   * Dispatches a parsed CLI request.
   * @param {ReturnType<CliRunner['parseArgs']>} parsed
   * @returns {number}
   */
  dispatch(parsed) {
    switch (parsed.mode) {
      case 'help':
        this.stdout(CliRunner.helpText());
        return 0;

      case 'version':
        this.stdout(`${VERSION}\n`);
        return 0;

      case 'check-config': {
        const panel = new ControlPanel({
          configDir: parsed.configDir || undefined,
          workspaceDir: parsed.workspaceDir,
        });
        const loaded = panel.load();
        const policy = parsed.markdownlintConfig !== null
          ? path.resolve(parsed.markdownlintConfig)
          : ControlPanel.markdownlintPolicy(loaded);
        const validator = new DocumentValidator(this.validatorOptions);
        if (policy !== null) {
          validator.verifyMarkdownlintPolicy(policy);
          validator.locateMarkdownlintBinary();
        }
        const readmePolicy = panel.locateDefaultMarkdownlintPolicy(
          loaded.configDir,
          loaded.workspaceRoot,
          MARKDOWN_PROFILES.readme,
        );
        if (readmePolicy !== null) {
          validator.verifyMarkdownlintPolicy(readmePolicy);
          validator.locateMarkdownlintBinary();
        }
        const suffix =
          loaded.overridePath !== null
            ? ` (with workspace override ${loaded.overridePath})`
            : '';
        this.stdout(`OK: Declarative settings valid (${loaded.configDir})${suffix}\n`);
        return 0;
      }

      case 'resolve-specs': {
        const base = ControlPanel.resolveBaseContext({
          configDir: parsed.configDir,
          workspaceDir: parsed.workspaceDir,
        });
        const resolved = SpecResolver.resolve(base, {
          specsRoot: parsed.specsRoot,
          specsAdapter: parsed.specsAdapter,
          specsCatalog: parsed.specsCatalog,
        });
        this.stdout(`${JSON.stringify(resolved, null, 2)}\n`);
        return 0;
      }

      case 'find-spec': {
        const base = ControlPanel.resolveBaseContext({
          configDir: parsed.configDir,
          workspaceDir: parsed.workspaceDir,
        });
        const resolved = SpecResolver.resolve(base, {
          specsRoot: parsed.specsRoot,
          specsAdapter: parsed.specsAdapter,
          specsCatalog: parsed.specsCatalog,
        });
        const combinedQuery = [parsed.specQuery, ...parsed.files].filter(Boolean).join(' ').trim();
        const found = SpecResolver.findSpecs(resolved, {
          id: parsed.specId,
          family: parsed.specFamily,
          query: combinedQuery || null,
          limit: parsed.limit ?? DEFAULT_FIND_SPEC_LIMIT,
        });
        this.stdout(`${JSON.stringify(found, null, 2)}\n`);
        return 0;
      }

      case 'write-doc': {
        const panel = new ControlPanel({configDir: parsed.configDir || undefined, workspaceDir: parsed.workspaceDir});
        writeDocument(parsed, panel.load());
        return 0;
      }

      case 'check-doc': {
        const policyPath = ControlPanel.resolveMarkdownlintPolicy({
          configDir: parsed.configDir,
          workspaceDir: parsed.workspaceDir,
          explicitPolicy: parsed.markdownlintConfig,
          profile: 'default',
        });

        const validator = new DocumentValidator(this.validatorOptions);
        const batch = validator.validateBatch(parsed.files, {
          rootDir: parsed.rootDir,
          operationalRootDir: parsed.operationalRootDir,
          markdownlintConfigPath: policyPath,
          datasetMode: parsed.datasetMode,
        });

        for (const res of batch.results) {
          if (res.violations.length === 0) {
            this.stdout(`OK: ${res.filePath}\n`);
          } else {
            this.stderr(`FAIL: ${res.filePath}\n`);
            for (const msg of res.violations) {
              this.stderr(`  - ${msg}\n`);
            }
          }
        }

        const summary = `Checked ${batch.results.length} document(s): ${batch.hasViolations ? 'fail' : 'pass'} (markdownlint: ${batch.markdownlintStatus})\n`;
        if (batch.hasViolations) {
          this.stderr(summary);
          return 1;
        }
        this.stdout(summary);
        return 0;
      }

      case 'check-markdown': {
        const activeProfile = /** @type {'default' | 'readme'} */ (parsed.profile || 'default');
        const policyPath = ControlPanel.resolveMarkdownlintPolicy({
          configDir: parsed.configDir,
          workspaceDir: parsed.workspaceDir,
          explicitPolicy: parsed.markdownlintConfig,
          profile: activeProfile,
        });

        const validator = new DocumentValidator(this.validatorOptions);
        const batch = validator.validateMarkdownBatch(parsed.files, {
          markdownlintConfigPath: policyPath,
        });

        for (const res of batch.results) {
          if (res.violations.length === 0) {
            this.stdout(`OK: ${res.filePath}\n`);
          } else {
            this.stderr(`FAIL: ${res.filePath}\n`);
            for (const msg of res.violations) {
              this.stderr(`  - ${msg}\n`);
            }
          }
        }

        const summary = `Checked ${batch.results.length} markdown file(s): ${batch.hasViolations ? 'fail' : 'pass'} (profile: ${activeProfile}, markdownlint: ${batch.markdownlintStatus})\n`;
        if (batch.hasViolations) {
          this.stderr(summary);
          return 1;
        }
        this.stdout(summary);
        return 0;
      }

      case 'check-index': {
        const manager = new CatalogManager(new DocumentValidator(this.validatorOptions));
        const res = manager.checkIndex(parsed.rootDir);
        this.stdout(`${res.count} document(s) verified\n`);
        return 0;
      }

      case 'write-index': {
        const manager = new CatalogManager(new DocumentValidator(this.validatorOptions));
        const res = manager.writeIndex(parsed.rootDir);
        this.stdout(`${res.count} document(s) indexed\n`);
        return 0;
      }

      case 'check-agents': {
        const manager = new DatasetMapManager();
        let hasViolations = false;
        for (const fileArg of parsed.files) {
          const res = manager.checkAgents(fileArg);
          if (res.violations.length === 0) {
            this.stdout(
              `OK: ${res.agentsPath} (${res.lines} lines, ${res.bytes} bytes)\n`,
            );
          } else {
            hasViolations = true;
            this.stderr(`FAIL: ${res.agentsPath}\n`);
            for (const msg of res.violations) {
              this.stderr(`  - ${msg}\n`);
            }
          }
        }
        const summary = `Checked ${parsed.files.length} agents file(s): ${hasViolations ? 'fail' : 'pass'}\n`;
        if (hasViolations) {
          this.stderr(summary);
          return 1;
        }
        this.stdout(summary);
        return 0;
      }

      case 'check-coherence': {
        const result = parsed.coherence.check(parsed.rootDir);
        if (parsed.coherence.options.get('--format') === 'json') {
          this.stdout(JSON.stringify(result) + '\n');
        } else {
          for (const {code, locations, value} of result.diagnostics) {
            const at = locations.map((item) => `${item.dataset}/${item.path}:${item.line}`);
            this.stderr(`${code}: ${value} ${at.join(' and ')}\n`);
          }
          this.stdout(`Coherence: ${result.documents} document(s), ${result.diagnostics.length} violation(s), ` +
            `${result.sharedDomainSeries.length} shared series, ${result.overlaps.length} bounded overlap(s).\n`);
        }
        return result.diagnostics.length ? 1 : 0;
      }

      case 'check-map': {
        const manager = new DatasetMapManager();
        const res = manager.checkMap(parsed.files[0], parsed.rootDir);
        this.stdout(
          `OK: Dataset map verified (${res.entryCount} document(s), ${res.dirCount} directory group(s), ${res.bytes} bytes) in ${res.agentsPath}\n`,
        );
        return 0;
      }

      case 'write-map': {
        const manager = new DatasetMapManager();
        const res = manager.writeMap(parsed.files[0], parsed.rootDir);
        this.stdout(
          `OK: Wrote dataset map (${res.entryCount} document(s), ${res.dirCount} directory group(s), ${res.bytes} bytes) to ${res.agentsPath}\n`,
        );
        return 0;
      }

      default:
        throw new CliError(2, `Unsupported mode: ${parsed.mode}`);
    }
  }
}

/**
 * Checks whether this ESM module was invoked directly as the Node process entry.
 * @returns {boolean}
 */
function isDirectEntrypoint() {
  if (!process.argv[1]) {
    return false;
  }
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(SCRIPT_FILE);
  } catch {
    return path.resolve(process.argv[1]) === SCRIPT_FILE;
  }
}

if (isDirectEntrypoint()) {
  const runner = new CliRunner();
  process.exitCode = runner.run(process.argv.slice(2));
}
