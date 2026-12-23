const CREATIVE_COMMONS_BY_3 = 'https://creativecommons.org/licenses/by/3.0/';
const CREATIVE_COMMONS_BY_4 = 'https://creativecommons.org/licenses/by/4.0/';
const CREATIVE_COMMONS_BY_SA_4 = 'https://creativecommons.org/licenses/by-sa/4.0/';
const GLOBAL_VOICES_RIGHTS_URL = 'https://globalvoices.org/about/global-voices-attribution-policy/';

const safeHttpsUrl = (value) => {
  try {
    const url = new URL(String(value || '').trim());
    return url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
};

const hostIsWithin = (value, domain) => {
  const url = safeHttpsUrl(value);
  return Boolean(url && (url.hostname === domain || url.hostname.endsWith(`.${domain}`)));
};

const escapeHtml = (value) =>
  String(value || '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);

export const getSourcePublisher = (item) => {
  if (item.source_type === 'common_pile_news') return '360info';
  if (item.source_type === 'wikimedia') return 'Wikipedia';
  if (item.source_type === 'rss' && item.metadata?.feed_name === 'Global Voices') return 'Global Voices';
  throw new Error(`Unsupported source publisher for ${item.source_type || 'unknown source'}.`);
};

export const validatePublishableSourceItem = (item, { requireAuthor = true } = {}) => {
  const errors = [];
  const sourceUrl = safeHttpsUrl(item?.source_url);
  const licenseUrl = safeHttpsUrl(item?.license_url);

  if (!item?.id || !item.title?.trim()) errors.push('a source ID and title are required');
  if (!sourceUrl) errors.push('the source URL must use HTTPS');
  if (!licenseUrl) errors.push('the license URL must use HTTPS');
  if (!item?.content_text?.trim()) errors.push('licensed source text is required');
  if (!item?.attribution?.trim()) errors.push('stored attribution is required');
  if (item?.review_status !== 'unreviewed') errors.push('the source item must still be unreviewed');
  if (item?.reuse_type !== 'licensed_content') errors.push('metadata-only records cannot be published as articles');
  if (requireAuthor && !item?.author?.trim()) errors.push('the original author is required');

  if (item?.source_type === 'common_pile_news') {
    if (
      item.metadata?.source !== 'news-360info' ||
      item.license_name !== 'CC BY 4.0' ||
      item.license_url !== CREATIVE_COMMONS_BY_4 ||
      !hostIsWithin(item.source_url, '360info.org')
    ) {
      errors.push('360info source, domain, and CC BY 4.0 terms must all match');
    }
  } else if (item?.source_type === 'wikimedia') {
    const isShareAlike =
      item.license_name === 'Creative Commons Attribution-Share Alike 4.0' &&
      /^https:\/\/creativecommons\.org\/licenses\/by-sa\/4\.0(?:\/deed(?:\.[a-z]+)?)?\/?$/i.test(item.license_url || '');
    const revisionUrl = safeHttpsUrl(item.metadata?.revision_url);
    if (
      !isShareAlike ||
      item.metadata?.language !== 'en' ||
      !hostIsWithin(item.source_url, 'wikipedia.org') ||
      !revisionUrl ||
      !revisionUrl.searchParams.has('oldid') ||
      !item.attribution?.includes('Wikipedia contributors')
    ) {
      errors.push('Wikipedia revision attribution and CC BY-SA 4.0 terms must be complete');
    }
  } else if (item?.source_type === 'rss') {
    if (
      item.metadata?.feed_name !== 'Global Voices' ||
      item.metadata?.rights_url !== GLOBAL_VOICES_RIGHTS_URL ||
      item.license_name !== 'CC BY 3.0' ||
      item.license_url !== CREATIVE_COMMONS_BY_3 ||
      !hostIsWithin(item.source_url, 'globalvoices.org')
    ) {
      errors.push('Global Voices source, domain, and CC BY 3.0 terms must all match');
    }
  } else {
    errors.push('only the approved Common Pile, Wikimedia, and Global Voices sources may be published');
  }

  if (errors.length > 0) {
    throw new Error(`Source item ${item?.id || '(unknown)'} is not publishable: ${errors.join('; ')}.`);
  }

  return {
    publisher: getSourcePublisher(item),
    sourceUrl: sourceUrl.toString(),
    licenseUrl: licenseUrl.toString(),
  };
};

export const formatSourceAttribution = (item) => {
  const author = item.author.trim();
  if (item.source_type === 'common_pile_news') {
    return `Written by ${author}. “${item.title}.” Originally published under Creative Commons by 360info. Source: ${item.source_url}. ${item.license_name}: ${item.license_url}. Text reproduced with formatting changes only.`;
  }
  if (item.source_type === 'rss') {
    const publishedDate = item.published_at ? ` on ${new Date(item.published_at).toISOString().slice(0, 10)}` : '';
    return `This story by ${author} originally appeared on Global Voices${publishedDate}. Source: ${item.source_url}. ${item.license_name}: ${item.license_url}. Text formatting was simplified for this page.`;
  }
  const revisionUrl = item.metadata.revision_url;
  return `Wikipedia contributors, “${item.title},” revision ${revisionUrl}. ${item.license_name}: ${item.license_url}. Text reproduced with formatting changes only.`;
};

const sourceTextForPost = (item) => {
  const lines = String(item.content_text || '').replace(/\r\n?/g, '\n').trim().split('\n');
  if (
    item.source_type === 'common_pile_news' &&
    lines[0]?.trim().toLocaleLowerCase() === item.title.trim().toLocaleLowerCase()
  ) {
    lines.shift();
  }
  return lines.join('\n').trim();
};

const textSummary = (item) => {
  const text = sourceTextForPost(item).replace(/\s+/g, ' ').trim();
  if (text.length <= 180) return text || item.title.slice(0, 180);
  const clipped = text.slice(0, 177);
  const wordBoundary = clipped.lastIndexOf(' ');
  return `${clipped.slice(0, wordBoundary > 0 ? wordBoundary : clipped.length)}...`;
};

const renderSourceText = (item) => {
  const text = sourceTextForPost(item);
  return text
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
    .join('\n');
};

const sourceDate = (item) => {
  const value = item.published_at || item.metadata?.revision_timestamp;
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : new Date(timestamp).toISOString();
};

export const makeSourcePostSlug = (item) => {
  const titleSlug = item.title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
  const idSuffix = String(item.id).replace(/[^a-z0-9]/gi, '').toLowerCase();
  const sourceSlug = item.source_type.replace(/_/g, '-');
  return `licensed-source-${sourceSlug}-${titleSlug || 'article'}-${idSuffix}`;
};

export const buildPublicSourcePost = (item, { authorId, categoryId, publishedAt }) => {
  const { publisher, sourceUrl, licenseUrl } = validatePublishableSourceItem(item);
  const sourceAuthor = item.author.trim();
  const sourceText = sourceTextForPost(item);
  if (!sourceText) throw new Error(`Source item ${item.id} has no publishable text after removing its title.`);
  const wordCount = sourceText.split(/\s+/).filter(Boolean).length;
  const isReferenceBrief = wordCount < 100;
  const attribution = formatSourceAttribution(item);
  const canonicalSource = item.source_type === 'wikimedia'
    ? item.metadata.revision_url
    : sourceUrl;
  const sourceDateValue = sourceDate(item);
  const sourceDateMarkup = sourceDateValue
    ? ` on ${escapeHtml(sourceDateValue.slice(0, 10))}`
    : '';
  const briefMarkup = isReferenceBrief
    ? '<p><strong>Reference brief:</strong> This is a short, attributed encyclopedia extract. Visit the original source for full context.</p>'
    : '';
  const shareAlikeMarkup = licenseUrl.includes('/by-sa/')
    ? `<p>The reproduced source text is offered under the same ${escapeHtml(item.license_name)} license. This license notice applies to the source text, not to Bylines branding or site design.</p>`
    : '<p>The reproduced source text remains available under its linked license; reuse must follow that license’s terms.</p>';
  const publisherMarkup = item.source_type === 'common_pile_news'
    ? `<p>Written by ${escapeHtml(sourceAuthor)}. “${escapeHtml(item.title)}.” Originally published under Creative Commons by 360info.</p>`
    : item.source_type === 'rss'
      ? `<p>This story by ${escapeHtml(sourceAuthor)} originally appeared on <a href="${escapeHtml(sourceUrl)}" rel="noopener noreferrer">Global Voices</a>${sourceDateMarkup}.</p>`
      : `<p>Wikipedia contributors, “${escapeHtml(item.title)},” <a href="${escapeHtml(canonicalSource)}" rel="noopener noreferrer">revision history</a>.</p>`;

  const content = [
    '<section class="licensed-source-credit">',
    '<h2>Source and license</h2>',
    '<p><strong>Licensed source reprint.</strong> The wording below comes from the cited source. Formatting has been adjusted for this page; no source images or other media have been copied.</p>',
    publisherMarkup,
    `<p><strong>Original source:</strong> <a href="${escapeHtml(canonicalSource)}" rel="noopener noreferrer">${escapeHtml(item.title)}</a></p>`,
    `<p><strong>Attribution:</strong> ${escapeHtml(attribution)}</p>`,
    `<p><strong>License:</strong> <a rel="license noopener noreferrer" href="${escapeHtml(licenseUrl)}">${escapeHtml(item.license_name)}</a>.</p>`,
    shareAlikeMarkup,
    '</section>',
    briefMarkup,
    '<section class="licensed-source-text">',
    renderSourceText(item),
    '</section>',
  ].filter(Boolean).join('\n');

  return {
    title: item.title.trim(),
    slug: makeSourcePostSlug(item),
    content,
    summary: textSummary(item),
    featured_image: '',
    author_id: authorId,
    category_id: categoryId,
    status: 'published',
    is_featured: false,
    is_sticky: false,
    is_premium: false,
    published_at: publishedAt,
    reading_time: `${Math.max(1, Math.ceil(wordCount / 200))} min read`,
    seo: {
      metaTitle: item.title.trim().slice(0, 70),
      metaDescription: textSummary(item),
      sourceItemId: item.id,
      sourceType: item.source_type,
      sourceAuthor,
      sourcePublisher: publisher,
      sourceUrl,
      licenseName: item.license_name,
      licenseUrl,
      sourcePublishedAt: sourceDateValue,
      sourceFormat: isReferenceBrief ? 'reference_brief' : 'licensed_reprint',
    },
  };
};
