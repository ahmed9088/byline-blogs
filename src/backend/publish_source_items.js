import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import {
  buildPublicSourcePost,
  formatSourceAttribution,
  validatePublishableSourceItem,
} from './source_library/publisher.js';

dotenv.config();

const APPROVED_SOURCE_TYPES = ['common_pile_news', 'wikimedia', 'rss'];
const CATEGORY_BY_SOURCE = {
  common_pile_news: 'news-geopolitics',
  rss: 'news-geopolitics',
  wikimedia: 'systems-engineering',
};
const BATCH_SIZE = 25;

const parseArguments = (args) => {
  const options = { confirmPublish: false, expectedCount: null, help: false };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--confirm-publish') {
      options.confirmPublish = true;
      continue;
    }
    if (args[index] === '--help' || args[index] === '-h') {
      options.help = true;
      continue;
    }
    if (args[index] === '--expected-count') {
      const count = Number(args[index + 1]);
      if (!Number.isSafeInteger(count) || count < 1) {
        throw new Error('--expected-count must be a positive integer.');
      }
      options.expectedCount = count;
      index += 1;
      continue;
    }
    throw new Error(`Unknown option: ${args[index]}`);
  }

  if (options.confirmPublish && options.expectedCount === null) {
    throw new Error('Publishing requires --expected-count so the approved scope is explicit.');
  }
  return options;
};

const showHelp = () => {
  console.log(`Licensed source publisher

Preview only by default. Publishing requires both --confirm-publish and --expected-count.
Only validated, licensed full-text records are published; metadata-only OpenAlex records are excluded.

Usage:
  npm run publish:source-items
  npm run publish:source-items -- --confirm-publish --expected-count 135`);
};

const getSupabaseClient = () => {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the private environment.');
  }
  return createClient(url, serviceRoleKey, { auth: { persistSession: false } });
};

const decodeHtml = (value) =>
  String(value || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(parseInt(code, 10)))
    .trim();

const authorFromHtml = (html) => {
  const candidates = [];
  const addAuthor = (value) => {
    const author = decodeHtml(value).replace(/\s+/g, ' ').trim();
    if (author && !/^(360info|global voices|wikipedia|staff|admin)$/i.test(author)) {
      candidates.push(author);
    }
  };

  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = Object.fromEntries(
      [...match[0].matchAll(/([a-z_:.-]+)\s*=\s*(["'])(.*?)\2/gi)]
        .map((attribute) => [attribute[1].toLowerCase(), attribute[3]])
    );
    const field = `${attributes.name || ''} ${attributes.property || ''} ${attributes.itemprop || ''}`;
    if (/author|creator/i.test(field)) addAuthor(attributes.content);
  }

  const visitJsonLd = (value) => {
    if (Array.isArray(value)) {
      value.forEach(visitJsonLd);
      return;
    }
    if (!value || typeof value !== 'object') return;

    const authors = Array.isArray(value.author) ? value.author : value.author ? [value.author] : [];
    for (const author of authors) {
      if (typeof author === 'string') addAuthor(author);
      else if (author?.name) addAuthor(author.name);
    }
    Object.values(value).forEach((child) => {
      if (child && typeof child === 'object') visitJsonLd(child);
    });
  };

  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      visitJsonLd(JSON.parse(match[1]));
    } catch {
      continue;
    }
  }

  return candidates.find(Boolean) || null;
};

const fetchOriginalAuthor = async (item) => {
  if (item.source_type === 'wikimedia') return 'Wikipedia contributors';
  const response = await fetch(item.source_url, {
    headers: { 'user-agent': 'BylinesSourcePublisher/1.0 (https://www.bylines.dev/contact)' },
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Could not verify the original author for source item ${item.id} (HTTP ${response.status}).`);
  }
  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > 5_000_000) {
    throw new Error(`Original source page for item ${item.id} exceeded the author-check size limit.`);
  }
  const author = authorFromHtml(await response.text());
  if (!author) {
    throw new Error(`Could not verify the original author for source item ${item.id}; no posts were published.`);
  }
  return author;
};

const readSourceItems = async (supabase) => {
  const { data, error } = await supabase
    .from('source_items')
    .select('*')
    .in('source_type', APPROVED_SOURCE_TYPES)
    .eq('review_status', 'unreviewed')
    .eq('reuse_type', 'licensed_content')
    .not('content_text', 'is', null)
    .order('source_type')
    .order('title');

  if (error) throw error;
  return data || [];
};

const readCategoriesAndAuthors = async (supabase) => {
  const [categoriesResult, authorsResult] = await Promise.all([
    supabase
      .from('categories')
      .select('id,slug')
      .in('slug', [...new Set(Object.values(CATEGORY_BY_SOURCE))]),
    supabase
      .from('users')
      .select('id,name,role')
      .eq('role', 'Author')
      .order('name'),
  ]);
  if (categoriesResult.error) throw categoriesResult.error;
  if (authorsResult.error) throw authorsResult.error;

  const categoryIds = new Map((categoriesResult.data || []).map(({ id, slug }) => [slug, id]));
  const missingCategories = [...new Set(Object.values(CATEGORY_BY_SOURCE))]
    .filter((slug) => !categoryIds.has(slug));
  if (missingCategories.length > 0) {
    throw new Error(`Required categories are missing: ${missingCategories.join(', ')}. No posts were published.`);
  }

  const authors = (authorsResult.data || []).filter((author) => author.name);
  if (authors.length < 2) {
    throw new Error('The selected mixed republisher byline requires at least two existing Author accounts.');
  }
  return { categoryIds, authors };
};

const prepareItems = async (supabase, sourceItems, authors, categoryIds, publishedAt, persistMetadata) => {
  const prepared = [];
  const sourceAuthorUpdates = [];
  let recoveredAuthorCount = 0;

  for (const sourceItem of sourceItems) {
    validatePublishableSourceItem(sourceItem, { requireAuthor: false });
    let item = sourceItem;
    if (!item.author?.trim()) {
      item = { ...item, author: await fetchOriginalAuthor(item) };
      recoveredAuthorCount += 1;
    }
    validatePublishableSourceItem(item);
    item = { ...item, attribution: formatSourceAttribution(item) };

    if (!sourceItem.author?.trim()) {
      sourceAuthorUpdates.push({ id: item.id, author: item.author, attribution: item.attribution });
    }

    const categorySlug = CATEGORY_BY_SOURCE[item.source_type];
    const author = authors[prepared.length % authors.length];
    const post = buildPublicSourcePost(item, {
      authorId: author.id,
      categoryId: categoryIds.get(categorySlug),
      publishedAt,
    });
    prepared.push({ item, post, authorName: author.name });
  }

  const uniqueSlugs = new Set(prepared.map(({ post }) => post.slug));
  if (uniqueSlugs.size !== prepared.length) {
    throw new Error('Generated source-post slugs are not unique; no posts were published.');
  }
  if (persistMetadata) {
    for (const update of sourceAuthorUpdates) {
      const { data, error } = await supabase
        .from('source_items')
        .update({ author: update.author, attribution: update.attribution })
        .eq('id', update.id)
        .eq('review_status', 'unreviewed')
        .select('id')
        .single();
      if (error) throw error;
      if (!data) throw new Error(`Could not save verified author attribution for source item ${update.id}.`);
    }
  }
  return { prepared, recoveredAuthorCount };
};

const findExistingPosts = async (supabase, prepared) => {
  const existingBySlug = new Map();
  const slugs = prepared.map(({ post }) => post.slug);
  for (let start = 0; start < slugs.length; start += 50) {
    const { data, error } = await supabase
      .from('posts')
      .select('slug,status,seo')
      .in('slug', slugs.slice(start, start + 50));
    if (error) throw error;
    for (const post of data || []) existingBySlug.set(post.slug, post);
  }

  for (const { item, post } of prepared) {
    const existing = existingBySlug.get(post.slug);
    if (
      existing &&
      (existing.seo?.sourceItemId !== item.id || existing.status !== 'published')
    ) {
      throw new Error(`Slug conflict for source item ${item.id}; no new posts were published.`);
    }
  }
  return existingBySlug;
};

const verifyPublishedPosts = async (supabase, prepared) => {
  const postsBySlug = new Map();
  const slugs = prepared.map(({ post }) => post.slug);
  for (let start = 0; start < slugs.length; start += 50) {
    const { data, error } = await supabase
      .from('posts')
      .select('slug,status,seo')
      .in('slug', slugs.slice(start, start + 50));
    if (error) throw error;
    for (const post of data || []) postsBySlug.set(post.slug, post);
  }

  for (const { item, post } of prepared) {
    const saved = postsBySlug.get(post.slug);
    if (!saved || saved.status !== 'published' || saved.seo?.sourceItemId !== item.id) {
      throw new Error(`Public post verification failed for source item ${item.id}.`);
    }
  }
};

const printSummary = (prepared, recoveredAuthorCount) => {
  const bySource = {};
  const byAuthor = {};
  let referenceBriefs = 0;
  for (const { item, post, authorName } of prepared) {
    bySource[item.source_type] = (bySource[item.source_type] || 0) + 1;
    byAuthor[authorName] = (byAuthor[authorName] || 0) + 1;
    if (post.seo.sourceFormat === 'reference_brief') referenceBriefs += 1;
  }
  console.log(`Validated ${prepared.length} licensed source items.`);
  console.log(`By source: ${JSON.stringify(bySource)}`);
  console.log(`Republisher rotation: ${JSON.stringify(Object.values(byAuthor).sort((a, b) => b - a))} posts per Author account.`);
  console.log(`Short Wikimedia reference briefs: ${referenceBriefs}.`);
  console.log(`Original authors verified from source pages: ${recoveredAuthorCount}.`);
};

const main = async () => {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    showHelp();
    return;
  }
  const supabase = getSupabaseClient();
  const sourceItems = await readSourceItems(supabase);

  if (options.confirmPublish && sourceItems.length !== options.expectedCount) {
    throw new Error(`Expected ${options.expectedCount} unreviewed licensed items, found ${sourceItems.length}; no posts were published.`);
  }
  if (sourceItems.length === 0) {
    console.log('No unreviewed licensed full-text source items are available.');
    return;
  }

  const { categoryIds, authors } = await readCategoriesAndAuthors(supabase);
  const publishedAt = new Date().toISOString();
  const { prepared, recoveredAuthorCount } = await prepareItems(
    supabase,
    sourceItems,
    authors,
    categoryIds,
    publishedAt,
    options.confirmPublish
  );
  const existingBySlug = await findExistingPosts(supabase, prepared);
  printSummary(prepared, recoveredAuthorCount);

  if (!options.confirmPublish) {
    console.log('Preview only; no public posts or review statuses were changed.');
    return;
  }

  const newPosts = prepared
    .filter(({ post }) => !existingBySlug.has(post.slug))
    .map(({ post }) => post);
  let written = 0;
  for (let start = 0; start < newPosts.length; start += BATCH_SIZE) {
    const batch = newPosts.slice(start, start + BATCH_SIZE);
    const { data, error } = await supabase
      .from('posts')
      .upsert(batch, { onConflict: 'slug', ignoreDuplicates: true })
      .select('slug');
    if (error) {
      throw new Error(`Stopped after ${written} post writes. Earlier batches may already be public; rerun safely after resolving: ${error.message}`);
    }
    written += data?.length || 0;
    console.log(`Published or confirmed ${Math.min(start + batch.length, newPosts.length)}/${newPosts.length} new posts.`);
  }

  await verifyPublishedPosts(supabase, prepared);
  const sourceIds = prepared.map(({ item }) => item.id);
  const { data: approvedItems, error: approvalError } = await supabase
    .from('source_items')
    .update({ review_status: 'approved' })
    .in('id', sourceIds)
    .eq('review_status', 'unreviewed')
    .select('id');
  if (approvalError) throw approvalError;
  if ((approvedItems || []).length !== sourceIds.length) {
    throw new Error(`Verified posts, but only ${approvedItems?.length || 0}/${sourceIds.length} source records were marked approved.`);
  }

  console.log(`Published ${prepared.length} licensed source posts; all are publicly visible and source records are approved.`);
  console.log('OpenAlex metadata-only records were not published.');
};

main().catch((error) => {
  console.error(`[Source Publisher] ${error.message}`);
  process.exitCode = 1;
});
