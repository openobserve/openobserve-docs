/**
 * The site is served from https://openobserve.ai/docs, configured as Next's
 * `basePath`.
 *
 * Two different rules follow from that, and mixing them up produces `/docs/docs/...`:
 *
 *  - **Links** are rendered through `next/link`, which prepends `basePath`
 *    itself. Internal hrefs must therefore be site-root relative (`/getting-started`).
 *  - **Images** are rendered as plain `<img>` tags, which get no such treatment.
 *    Their `src` must include the prefix (`/docs/images/foo.png`).
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_DOCS_BASE_PATH || '/docs';

/**
 * Where the docs live on openobserve.ai. Every canonical, sitemap and
 * structured-data URL uses this, never `BASE_PATH`, so a preview build still
 * points search engines at production.
 */
export const CANONICAL_BASE_PATH = '/docs';

/**
 * A PR preview build, served from `/docs/pr-<n>` on the preview host (set by
 * .github/workflows/deploy-docs-preview.yaml). Previews are marked `noindex`
 * so search engines never list them.
 */
export const IS_PREVIEW = BASE_PATH !== CANONICAL_BASE_PATH;

export const SITE_URL = 'https://openobserve.ai';

/**
 * Card shown when a docs page is shared. Reuses the marketing site's existing
 * social image so docs links look the same as every other openobserve.ai link;
 * the MkDocs site had no og:image at all.
 */
export const SOCIAL_IMAGE = {
  url: `${SITE_URL}/o2-seo-image.png`,
  width: 1200,
  height: 630,
  alt: 'OpenObserve logo',
};

/**
 * Who the docs are written by: the OpenObserve team, not individual authors.
 * Emitted as `article:author` / `<meta name="author">` and as the TechArticle
 * `author`. The URL is the marketing site's About page (its canonical form).
 */
export const DOCS_AUTHOR = {
  name: 'OpenObserve',
  url: `${SITE_URL}/about/`,
};

/** Canonical absolute URL for a page URL such as `/getting-started`. */
export function absoluteUrl(pageUrl: string): string {
  const path = pageUrl === '/' ? '/' : pageUrl.replace(/\/$/, '') + '/';
  return `${SITE_URL}${CANONICAL_BASE_PATH}${path === '/' ? '/' : path}`;
}

/**
 * Absolute URL of a page's published Markdown source, e.g.
 * `overview/guiding-principles.md`.
 *
 * Absolute rather than root-relative on purpose: Next resolves `alternates`
 * against `metadataBase`, which already ends in `/docs`, so a `/docs/...` value
 * would come out as `/docs/docs/...`.
 */
export function markdownUrl(docPath: string): string {
  return `${SITE_URL}${CANONICAL_BASE_PATH}/${docPath.replace(/^\//, '')}`;
}
