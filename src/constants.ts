// ─── Shared constants ────────────────────────────────────────────────────────
// Single place to update branch, base URLs and warnings
// when upstream sources change.
//
// RULE: do not duplicate these constants in loaders.
// If a source changes structure, update only the corresponding loader.
// If a branch or base URL changes, update here.

// Single source of truth for the example resolution chain shown in tool
// descriptions (tokens_resolve, tokens_list_component_vars) — was duplicated
// as two independently-hand-written strings, easy to drift apart.
export const EXAMPLE_CHAIN =
  '--bsi-accordion-body-padding-x → --bsi-spacing-m → $it-spacing-m → $it-spacing-6x → 24px'

  
// ─── Beta warning ────────────────────────────────────────────────────────────
// Used in ping (index.ts) and in meta.warnings for tools exposing data from
// beta sources (CSS tokens, Dev Kit Italia).
//
// Beta sources:  #3 BSI custom_properties.json, #4 BSI root.scss, #7 Dev Kit index, #8 Dev Kit stories, #9 Dev Kit props
// Stable sources: #1 #2 BSI markup/status, #5 Designers YAML, #6 DTI, #10 GitHub Issues

export const BETA_WARNING =
  'BSI 3.x and DevKit are in beta. ' +
  'There may be a few breaking changes before stable release.'

// ─── Server instructions ─────────────────────────────────────────────────────
// Sent to clients at connection time (initialize and server/discover). Clients
// with tool search use this text to decide when to look for Filo's tools, and
// some cut it at a fixed length: keep the essentials first. The description, the
// data rules and the disclaimer follow the README: change them together.

export const SERVER_INSTRUCTIONS =
  'Filo is an unofficial MCP server providing AI assistants with structured access to Italy\'s Design System resources (Design System .italia): ' +
  'Bootstrap Italia (BSI) components and HTML markup, Dev Kit Italia web components (it-*) and props, CSS tokens with resolved values, ' +
  'per-component usage guidelines, accessibility status and related GitHub issues. ' +
  'Use these tools whenever a task involves building, reviewing or choosing UI for Italian public administration websites and services, ' +
  'or mentions Bootstrap Italia, Dev Kit Italia, Designers Italia, --bsi-* or --it-* variables, or it-* elements. ' +
  'Look things up here instead of relying on memory: names, markup and tokens change between versions.\n\n' +
  'Where to start:\n' +
  '- Find a component: dsi_search_components (Italian or English names) or dsi_list_components.\n' +
  '- Bootstrap Italia HTML: bsi_list_component_variants, then bsi_get_component_markup.\n' +
  '- Web components: devkit_list_component_variants, devkit_get_component_markup, devkit_list_component_props.\n' +
  '- CSS variables and design tokens: tokens_search, tokens_resolve, tokens_list_component_vars, tokens_find_components.\n' +
  '- When and how to use a component, accessibility: docs_get_component_guide.\n' +
  '- Library status and open issues: bsi_list_components_by_status, github_get_component_issues.\n\n' +
  'Bootstrap Italia markup and Dev Kit Italia web components are two separate implementations: do not mix their attributes. ' +
  'If information is not present in the responses, say so explicitly: never invent names or values. ' +
  'When composing elements, clearly indicate what comes from Filo and what is your own inference. ' +
  'Include the source versions and official documentation URL returned by the tools.\n\n' +
  'Unofficial & experimental personal project: data is provided as-is and may be outdated or incomplete.'

// ─── Bootstrap Italia — sources #1 #2 #3 #4 ─────────────────────────────────

/** Active branch with structured token APIs — not present in 2.x */
export const BSI_BRANCH = '3.x'

const BSI_RAW_BASE =
  `https://raw.githubusercontent.com/italia/bootstrap-italia/${BSI_BRANCH}`

/** List of ~55 components with status, accessibility, known issues */
export const BSI_STATUS_URL =
  `${BSI_RAW_BASE}/api/components_status.json`

/** Per-component CSS tokens --bsi-* with semantic descriptions ⚠️ beta */
export const BSI_CUSTOM_PROPERTIES_URL =
  `${BSI_RAW_BASE}/api/custom_properties.json`


/** HTML markup variants per component — subfolder varies by category */
export const BSI_COMPONENT_URL = (subfolder: string, slug: string): string =>
  `${BSI_RAW_BASE}/api/${subfolder}/${slug}.json`

/** Default subfolder for components without a bsiDocUrl */
export const BSI_COMPONENT_DEFAULT_SUBFOLDER = 'componenti'

// Extracts API subfolder from BSI doc URL
// "https://italia.github.io/bootstrap-italia/docs/menu-di-navigazione/footer/"
// → "menu-di-navigazione"
export function subfolderFromDocUrl(bsiDocUrl: string): string {
  const match = bsiDocUrl.match(/\/docs\/([^/]+)\/[^/]+\/?$/)
  return match?.[1] ?? BSI_COMPONENT_DEFAULT_SUBFOLDER
}

/** Bridge --bsi-* → --it-* (required for valueResolved) */
export const BSI_ROOT_SCSS_URL =
  `${BSI_RAW_BASE}/src/scss/base/_root.scss`

/** BSI version for meta.versions.bootstrapItalia */
export const BSI_PACKAGE_JSON_URL =
  `${BSI_RAW_BASE}/package.json`

/**
 * Bootstrap Italia component docs base URL
 * TODO: update to stable v3 docs URL when available
 * (currently preview only, redirects to v2 — URL may change)
 */
export const BSI_DOC_BASE =
  'https://italia.github.io/bootstrap-italia/docs/componenti'

// ─── Designers Italia — sources #5 + part of #11 ─────────────────────────────

const DESIGNERS_RAW_BASE =
  'https://raw.githubusercontent.com/italia/designers.italia.it/main'

/** Usage guidelines, accessibility, editorial status, when/how to use */
export const DESIGNERS_COMPONENT_URL = (slug: string): string =>
  `${DESIGNERS_RAW_BASE}/src/data/content/design-system/componenti/${slug}.yaml`

/** Nav YAML — DS versions + verified component URLs + foundations[] */
export const DESIGNERS_DSNAV_URL =
  `${DESIGNERS_RAW_BASE}/src/data/dsnav.yaml`

/** Site base URL — to build absolute URLs from relative nav entries */
export const DESIGNERS_SITE_BASE = 'https://designers.italia.it'

// ─── Design Tokens Italia — source #6 ───────────────────────────────────────

/** Global --it-* tokens with concrete values (for valueResolved) */
export const DTI_VARIABLES_SCSS_URL =
  'https://raw.githubusercontent.com/italia/design-tokens-italia/main/dist/scss/_variables.scss'

// ─── Dev Kit Italia — sources #7 #8 #9 + part of #11 ────────────────────────────

const DEVKIT_RAW_BASE =
  'https://raw.githubusercontent.com/italia/dev-kit-italia/main'

/**
 * Storybook index: status tags, Italian variants, importPath → exact stories.ts path ⚠️ beta
 * GitHub Pages URL — not raw GitHub
 */
export const DEVKIT_INDEX_URL =
  'https://italia.github.io/dev-kit-italia/index.json'

/** Storybook base URL — to build /docs/{id} links */
export const DEVKIT_STORYBOOK_BASE =
  'https://italia.github.io/dev-kit-italia'

/**
 * Component stories — path from importPath in index.json ⚠️ beta
 * Always use importPath from loader, do not assume pattern from name.
 * importPath has "./" prefix — removed here.
 */
export const DEVKIT_STORIES_URL = (importPath: string): string =>
  `${DEVKIT_RAW_BASE}/${importPath.replace(/^\.\//, '')}`

/**
 * Dev Kit version for meta.versions.devKitItalia
 * NOTE: root package.json has "version": "0.0.0" (monorepo workspace) — do not use it.
 */
export const DEVKIT_PACKAGE_JSON_URL =
  `${DEVKIT_RAW_BASE}/packages/dev-kit-italia/package.json`

// ─── Snapshot branch — data-fetched ──────────────────────────────────────────
// Loaders read from here instead of upstream live sources.
// Populated nightly by upstream-snapshot workflow.
// Only GitHub Issues remain live at runtime.

const DATA_FETCHED_RAW_BASE =
  'https://raw.githubusercontent.com/fupete/design-system-italia-mcp/data-fetched'

export const SNAPSHOT_BSI_STATUS_URL =
  `${DATA_FETCHED_RAW_BASE}/bsi/components-status.json`

export const SNAPSHOT_BSI_COMPONENT_URL = (slug: string): string =>
  `${DATA_FETCHED_RAW_BASE}/bsi/components/${slug}.json`

export const SNAPSHOT_BSI_CUSTOM_PROPERTIES_URL =
  `${DATA_FETCHED_RAW_BASE}/bsi/custom-properties.json`

export const SNAPSHOT_BSI_ROOT_SCSS_URL =
  `${DATA_FETCHED_RAW_BASE}/bsi/root.scss`

export const SNAPSHOT_DTI_VARIABLES_SCSS_URL =
  `${DATA_FETCHED_RAW_BASE}/design-tokens/variables.scss`

export const DTI_PACKAGE_JSON_URL =
  'https://raw.githubusercontent.com/italia/design-tokens-italia/main/package.json'

export const SNAPSHOT_DEVKIT_INDEX_URL =
  `${DATA_FETCHED_RAW_BASE}/devkit/index.json`

export const SNAPSHOT_DEVKIT_PROPS_URL = (slug: string): string =>
  `${DATA_FETCHED_RAW_BASE}/devkit/props/${slug}.json`

export const SNAPSHOT_DEVKIT_STORY_URL = (slug: string): string =>
  `${DATA_FETCHED_RAW_BASE}/devkit/stories/${slug}.json`

export const SNAPSHOT_DESIGNERS_COMPONENT_URL = (slug: string): string =>
  `${DATA_FETCHED_RAW_BASE}/designers/components/${slug}.json`

export const SNAPSHOT_DSNAV_URL =
  `${DATA_FETCHED_RAW_BASE}/dsnav.json`

export const SNAPSHOT_META_URL =
  `${DATA_FETCHED_RAW_BASE}/snapshot-meta.json`

// ─── GitHub REST API ─────────────────────────────────────────────

/** Issues search endpoint */
export const GITHUB_SEARCH_ISSUES_URL =
  'https://api.github.com/search/issues'

/** Canary: Dev Kit stories file count in data-fetched branch
*  Note: requires GITHUB_TOKEN for reliable rate limits (60/h without, 5000/h with) */
export const GITHUB_CONTENTS_DEVKIT_STORIES_URL =
  'https://api.github.com/repos/fupete/design-system-italia-mcp/contents/devkit/stories?ref=data-fetched'

/**
 * Monitored repos for issues
 * Order: main → kit → dependencies
 */
export const GITHUB_WATCHED_REPOS = [
  'italia/bootstrap-italia',
  'italia/design-ui-kit',
  'italia/dev-kit-italia',
  'italia/design-tokens-italia',
] as const