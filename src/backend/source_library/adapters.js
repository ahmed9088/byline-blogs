import { XMLParser } from 'fast-xml-parser';

const COMMON_PILE_DATASET = 'common-pile/news_filtered';
const COMMON_PILE_DATASET_URL = `https://huggingface.co/datasets/${COMMON_PILE_DATASET}`;
const OPENALEX_LICENSE_URL = 'https://creativecommons.org/publicdomain/zero/1.0/';
const COMMON_PILE_LICENSES = new Map([
  ['by/3.0', { name: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' }],
  ['by/4.0', { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }],
  ['by-sa/3.0', { name: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/' }],
  ['by-sa/4.0', { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' }],
]);

const rssParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  parseTagValue: false,
  trimValues: true,
});

const textValue = (value) => {
  if (Array.isArray(value)) return textValue(value[0]);
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
  if (value && typeof value === 'object') return textValue(value['#text'] ?? value['@_href'] ?? '');
  return '';
};

const safeHttpsUrl = (value) => {
  try {
    const url = new URL(String(value || '').trim());
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
};

const asDate = (value) => {
  const timestamp = Date.parse(String(value || '').replace(/^Published on\s+/i, ''));
  return Number.isNaN(timestamp) ? null : new Date(timestamp).toISOString();
};

const clip = (value, max = 100000) => String(value || '').trim().slice(0, max);

const decodeCodePoint = (value, radix) => {
  const point = parseInt(value, radix);
  if (!Number.isInteger(point) || point < 0 || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) {
    return ' ';
  }
  return String.fromCodePoint(point);
};

export const normalizeCommonPileLicense = (value) => {
  const licenseUrl = String(value || '').match(/https?:\/\/creativecommons\.org\/licenses\/[^)\s]+/i)?.[0];
  if (!licenseUrl) return null;

  const match = licenseUrl.match(/creativecommons\.org\/licenses\/(by(?:-sa)?)\/(3\.0|4\.0)\/?/i);
  if (!match) return null;

  return COMMON_PILE_LICENSES.get(`${match[1].toLowerCase()}/${match[2]}`) || null;
};

export const normalizeCommonPileRow = (row) => {
  const license = normalizeCommonPileLicense(row?.metadata?.license);
  const sourceUrl = safeHttpsUrl(row?.metadata?.url);
  const contentText = clip(row?.text);
  if (!license || !sourceUrl || !contentText) return null;

  const title = contentText.split(/\r?\n/, 1)[0].trim().slice(0, 500);
  if (!title) return null;

  const author = clip(row.metadata.author, 500) || null;
  const sourceName = clip(row.source, 200) || 'Common Pile News';
  const attributionParts = [
    author ? `By ${author}` : null,
    `originally published at ${sourceUrl}`,
    `Common Pile source: ${sourceName}`,
    license.name,
  ].filter(Boolean);

  return {
    source_type: 'common_pile_news',
    source_key: `${sourceName}:${clip(row.id, 200)}`,
    title,
    summary: null,
    source_url: sourceUrl,
    author,
    published_at: asDate(row.created),
    license_name: license.name,
    license_url: license.url,
    attribution: attributionParts.join('; '),
    reuse_type: 'licensed_content',
    content_text: contentText,
    review_status: 'unreviewed',
    metadata: {
      dataset: COMMON_PILE_DATASET,
      dataset_url: COMMON_PILE_DATASET_URL,
      source: sourceName,
      provenance: clip(row.metadata.provenance, 1000),
      added: clip(row.added, 100),
      source_record_id: clip(row.id, 200),
    },
  };
};

export const normalizeOpenAlexWork = (work) => {
  const openAlexUrl = safeHttpsUrl(work?.id);
  const title = clip(work?.title, 500);
  if (!openAlexUrl || !title) return null;

  const authors = (work.authorships || [])
    .map(({ author }) => clip(author?.display_name, 300))
    .filter(Boolean);
  const doi = safeHttpsUrl(work.doi);
  const sourceUrl = doi || openAlexUrl;

  return {
    source_type: 'openalex',
    source_key: openAlexUrl,
    title,
    summary: null,
    source_url: sourceUrl,
    author: authors.join(', ').slice(0, 2000) || null,
    published_at: asDate(work.publication_date),
    license_name: 'CC0 1.0 (OpenAlex metadata)',
    license_url: OPENALEX_LICENSE_URL,
    attribution: `OpenAlex metadata (CC0 1.0); original work: ${openAlexUrl}`,
    reuse_type: 'metadata_only',
    content_text: null,
    review_status: 'unreviewed',
    metadata: {
      openalex_id: openAlexUrl,
      doi: doi || null,
      publication_year: Number.isInteger(work.publication_year) ? work.publication_year : null,
      authorships: work.authorships || [],
      primary_location: work.primary_location || null,
      open_access: work.open_access || null,
      type: work.type || null,
      topics: work.topics || [],
      cited_by_count: Number.isInteger(work.cited_by_count) ? work.cited_by_count : 0,
      ids: work.ids || {},
    },
  };
};

export const normalizeWikimediaLicense = (rightsInfo) => {
  const url = safeHttpsUrl(rightsInfo?.url);
  const name = clip(rightsInfo?.text, 200);
  if (!url || !name) return null;

  const version = url.match(/creativecommons\.org\/licenses\/by-sa\/(3\.0|4\.0)/i)?.[1];
  if (!version) return null;

  return { name, url };
};

export const normalizeWikimediaPage = (page, { language, license }) => {
  const sourceUrl = safeHttpsUrl(page?.fullurl);
  const title = clip(page?.title, 500);
  const contentText = clip(page?.extract);
  const revision = page?.revisions?.[0];
  const revisionId = revision?.revid ?? page?.lastrevid;
  if (!sourceUrl || !title || !contentText || !page?.pageid || !revisionId) return null;

  const revisionUrl = new URL(sourceUrl);
  revisionUrl.searchParams.set('oldid', String(revisionId));

  return {
    source_type: 'wikimedia',
    source_key: `${language}:${page.pageid}:${revisionId}`,
    title,
    summary: contentText.slice(0, 1000),
    source_url: sourceUrl,
    author: 'Wikipedia contributors',
    published_at: asDate(revision?.timestamp),
    license_name: license.name,
    license_url: license.url,
    attribution: `Wikipedia contributors, “${title},” ${revisionUrl.toString()}, ${license.name}. Changes, if any, must be indicated.`,
    reuse_type: 'licensed_content',
    content_text: contentText,
    review_status: 'unreviewed',
    metadata: {
      language,
      page_id: page.pageid,
      revision_id: revisionId,
      revision_url: revisionUrl.toString(),
      revision_timestamp: revision?.timestamp || null,
    },
  };
};

export const validateRssFeedConfig = (feed, index = 0) => {
  const label = feed?.name || `RSS feed ${index + 1}`;
  if (!feed || !clip(feed.name, 200)) throw new Error(`${label}: a feed name is required.`);
  if (!safeHttpsUrl(feed.url)) throw new Error(`${label}: the feed URL must use HTTPS.`);
  if (!clip(feed.license, 200) || !safeHttpsUrl(feed.licenseUrl)) {
    throw new Error(`${label}: specify the feed license and its HTTPS license URL.`);
  }
  if (!safeHttpsUrl(feed.rightsUrl)) {
    throw new Error(`${label}: specify an HTTPS page documenting the feed's reuse terms.`);
  }
  if (!clip(feed.attribution, 1000)) {
    throw new Error(`${label}: specify how the original publisher and author must be credited.`);
  }
  if (
    feed.allowsCommercialUse !== true ||
    feed.allowsRedistribution !== true ||
    feed.allowsDerivatives !== true
  ) {
    throw new Error(`${label}: only feeds explicitly cleared for commercial reuse, redistribution, and derivatives can be imported.`);
  }

  return {
    ...feed,
    name: clip(feed.name, 200),
    url: safeHttpsUrl(feed.url),
    license: clip(feed.license, 200),
    licenseUrl: safeHttpsUrl(feed.licenseUrl),
    rightsUrl: safeHttpsUrl(feed.rightsUrl),
    attribution: clip(feed.attribution, 1000),
  };
};

const htmlToText = (value) =>
  clip(value)
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => decodeCodePoint(code, 16))
    .replace(/&#(\d+);/g, (_, code) => decodeCodePoint(code, 10))
    .replace(/&(nbsp|#160);/gi, ' ')
    .replace(/&(amp|lt|gt|quot|apos);/gi, (_, entity) => ({
      amp: '&',
      lt: '<',
      gt: '>',
      quot: '"',
      apos: "'",
    })[entity.toLowerCase()])
    .replace(/\s+/g, ' ')
    .trim();

const atomLink = (value) => {
  const links = Array.isArray(value) ? value : [value];
  const alternate = links.find((item) => item?.['@_rel'] === 'alternate') || links[0];
  return textValue(alternate);
};

const normalizeRssItem = (item, feed) => {
  const title = htmlToText(textValue(item?.title)).slice(0, 500);
  const sourceUrl = safeHttpsUrl(textValue(item?.link) || atomLink(item?.link));
  const guid = textValue(item?.guid) || textValue(item?.id) || sourceUrl;
  const rawContent =
    item?.['content:encoded'] ??
    item?.content ??
    item?.description ??
    item?.summary;
  const contentText = htmlToText(textValue(rawContent));
  if (!title || !sourceUrl || !guid || !contentText) return null;

  const author =
    htmlToText(textValue(item?.['dc:creator'])) ||
    htmlToText(textValue(item?.author?.name)) ||
    htmlToText(textValue(item?.author)) ||
    null;

  return {
    source_type: 'rss',
    source_key: `${feed.url}|${guid}`.slice(0, 1000),
    title,
    summary: contentText.slice(0, 1000),
    source_url: sourceUrl,
    author: author ? clip(author, 500) : null,
    published_at: asDate(textValue(item?.pubDate) || textValue(item?.published) || textValue(item?.updated)),
    license_name: feed.license,
    license_url: feed.licenseUrl,
    attribution: `${author || feed.name}; ${sourceUrl}; ${feed.attribution}; ${feed.license}`,
    reuse_type: 'licensed_content',
    content_text: contentText,
    review_status: 'unreviewed',
    metadata: {
      feed_name: feed.name,
      feed_url: feed.url,
      rights_url: feed.rightsUrl,
      guid: clip(guid, 1000),
      categories: (Array.isArray(item?.category) ? item.category : [item?.category])
        .map(textValue)
        .filter(Boolean)
        .slice(0, 30),
    },
  };
};

export const parseRssFeed = (xml, feed) => {
  const checkedFeed = validateRssFeedConfig(feed);
  const parsed = rssParser.parse(xml);
  const entries = parsed?.rss?.channel?.item ?? parsed?.feed?.entry ?? [];
  const items = Array.isArray(entries) ? entries : [entries];
  return items.map((item) => normalizeRssItem(item, checkedFeed)).filter(Boolean);
};

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const fetchResponse = async (url, headers = {}) => {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    let response;
    try {
      response = await fetch(url, { headers, signal: controller.signal });
    } finally {
      clearTimeout(timeout);
    }

    if (response.ok) return response;
    if (![429, 502, 503, 504].includes(response.status) || attempt === 3) {
      throw new Error(`Source request failed with HTTP ${response.status}.`);
    }

    const retryAfter = Number(response.headers.get('retry-after'));
    await delay(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 1000 * (attempt + 1));
  }

  throw new Error('Source request failed after retries.');
};

const fetchJson = async (url, headers) => (await fetchResponse(url, headers)).json();

export async function* fetchCommonPileItems({ limit, offset = 0 }) {
  let cursor = offset;
  let yielded = 0;
  while (yielded < limit) {
    const length = Math.min(100, limit - yielded);
    const url = new URL('https://datasets-server.huggingface.co/rows');
    url.searchParams.set('dataset', COMMON_PILE_DATASET);
    url.searchParams.set('config', 'default');
    url.searchParams.set('split', 'train');
    url.searchParams.set('offset', String(cursor));
    url.searchParams.set('length', String(length));

    const response = await fetchJson(url, { 'User-Agent': 'BylinesSourceLibrary/1.0' });
    const rows = response.rows || [];
    for (const entry of rows) {
      const item = normalizeCommonPileRow(entry.row);
      if (!item) continue;
      yield item;
      yielded += 1;
      if (yielded >= limit) break;
    }

    cursor += rows.length;
    if (rows.length < length) break;
    await delay(150);
  }
}

export async function* fetchOpenAlexItems({ limit, query, apiKey }) {
  let cursor = '*';
  let yielded = 0;
  while (yielded < limit && cursor) {
    const url = new URL('https://api.openalex.org/works');
    url.searchParams.set('search', query);
    url.searchParams.set('per_page', String(Math.min(100, limit - yielded)));
    url.searchParams.set('cursor', cursor);
    url.searchParams.set('select', [
      'id',
      'doi',
      'title',
      'publication_year',
      'publication_date',
      'authorships',
      'primary_location',
      'open_access',
      'type',
      'topics',
      'cited_by_count',
      'ids',
    ].join(','));
    if (apiKey) url.searchParams.set('api_key', apiKey);

    const response = await fetchJson(url);
    const results = response.results || [];
    for (const work of results) {
      const item = normalizeOpenAlexWork(work);
      if (!item) continue;
      yield item;
      yielded += 1;
      if (yielded >= limit) break;
    }

    cursor = response.meta?.next_cursor || null;
    if (results.length === 0 || !cursor) break;
    await delay(apiKey ? 45 : 120);
  }
}

export async function* fetchWikimediaItems({ limit, query, language, userAgent }) {
  if (!/^[a-z][a-z0-9-]{1,11}$/i.test(language)) {
    throw new Error('Wikimedia language must be a valid Wikipedia language subdomain, such as "en".');
  }
  if (!userAgent || userAgent.length < 8 || /you@example\.com/i.test(userAgent)) {
    throw new Error('Set WIKIMEDIA_USER_AGENT to an identifiable app name and contact address.');
  }

  const apiUrl = `https://${language}.wikipedia.org/w/api.php`;
  const headers = { 'User-Agent': userAgent, Accept: 'application/json' };
  const rightsUrl = new URL(apiUrl);
  rightsUrl.search = new URLSearchParams({
    action: 'query',
    meta: 'siteinfo',
    siprop: 'rightsinfo',
    format: 'json',
  }).toString();
  const rightsResponse = await fetchJson(rightsUrl, headers);
  const license = normalizeWikimediaLicense(rightsResponse.query?.rightsinfo);
  if (!license) {
    throw new Error(`The ${language} Wikipedia license is not a supported CC BY-SA 3.0/4.0 license; no content was imported.`);
  }

  const searchUrl = new URL(apiUrl);
  searchUrl.search = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: query,
    gsrlimit: String(Math.min(50, limit)),
    gsrnamespace: '0',
    prop: 'info|extracts',
    exintro: '1',
    explaintext: '1',
    inprop: 'url',
    format: 'json',
    formatversion: '2',
  }).toString();
  const searchResponse = await fetchJson(searchUrl, headers);

  for (const page of searchResponse.query?.pages || []) {
    const item = normalizeWikimediaPage(page, { language, license });
    if (item) yield item;
  }
}

export async function* fetchRssItems({ feeds, limit, userAgent }) {
  if (!Array.isArray(feeds) || feeds.length === 0) {
    throw new Error('Configure at least one licensed feed in LICENSED_RSS_FEEDS before importing RSS items.');
  }
  const checkedFeeds = feeds.map(validateRssFeedConfig);

  let yielded = 0;
  for (const feed of checkedFeeds) {
    const response = await fetchResponse(feed.url, {
      'User-Agent': userAgent || 'BylinesSourceLibrary/1.0',
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
    });
    const items = parseRssFeed(await response.text(), feed);
    for (const item of items) {
      yield item;
      yielded += 1;
      if (yielded >= limit) return;
    }
  }
}
